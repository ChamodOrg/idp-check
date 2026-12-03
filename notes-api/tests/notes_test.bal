import ballerina/crypto;
import ballerina/http;
import ballerina/io;
import ballerina/jwt;
import ballerina/lang.array;
import ballerina/os;
import ballerina/test;
import ballerina/time;

const string TEST_ISSUER = "test-gateway";
const string TEST_HEADER = "x-jwt-assertion";
const string KEY_PATH = "tests/resources/test-key.pem";
const string CERT_PATH = "tests/resources/test-cert.pem";
const string OTHER_KEY_PATH = "tests/resources/other-key.pem";

// The assertion env trio must be set before the interceptor is built, which is at service attach.
final () envReady = check setupAssertionEnv();

function setupAssertionEnv() returns error? {
    string cert = check io:fileReadString(CERT_PATH);
    check os:setEnv("GATEWAY_ASSERTION_CERTIFICATE", cert);
    check os:setEnv("GATEWAY_ASSERTION_ISSUER", TEST_ISSUER);
    check os:setEnv("GATEWAY_ASSERTION_HEADER", TEST_HEADER);
}

class MemoryStore {
    *NoteStore;
    Note[] notes = [];

    function insertNote(string body, string authorId, string authorName) returns Note|error {
        Note note = {id: string `n${self.notes.length()}`, body, authorId, authorName,
            createdAt: time:utcToString(time:utcNow())};
        self.notes.unshift(note);
        return note;
    }

    function listByAuthor(string authorId, int 'limit, int offset) returns [Note[], int]|error {
        Note[] mine = from Note n in self.notes
            where n.authorId == authorId
            select n;
        int end = int:min(offset + 'limit, mine.length());
        Note[] page = offset >= mine.length() ? [] : mine.slice(offset, end);
        return [page, mine.length()];
    }

    function listAll(int 'limit, int offset) returns [Note[], int]|error {
        int end = int:min(offset + 'limit, self.notes.length());
        Note[] page = offset >= self.notes.length() ? [] : self.notes.slice(offset, end);
        return [page, self.notes.length()];
    }
}

final MemoryStore memory = new;

listener http:Listener testEp = new (9091);

service http:InterceptableService /api on testEp {
    public function createInterceptors() returns AssertionInterceptor => new;

    resource function get me/notes(http:RequestContext ctx, int 'limit = 20, int offset = 0)
            returns NoteList|ErrorUnauthorized|http:InternalServerError {
        return listMyNotes(memory, ctx, 'limit, offset);
    }

    resource function get notes(int 'limit = 20, int offset = 0)
            returns NoteList|http:InternalServerError {
        return listNotes(memory, 'limit, offset);
    }

    resource function post me/notes(http:RequestContext ctx, @http:Payload NoteInput payload)
            returns Note|ErrorBadRequest|ErrorUnauthorized|http:InternalServerError {
        return createNote(memory, ctx, payload);
    }

    resource function get open() returns string {
        return "ok";
    }
}

final http:Client api = check new ("http://localhost:9091/api");

function mint(string keyPath, string sub, string username) returns string|error {
    crypto:PrivateKey key = check crypto:decodeRsaPrivateKeyFromKeyFile(keyPath);
    jwt:IssuerConfig config = {
        issuer: TEST_ISSUER,
        username: sub,
        expTime: 300,
        customClaims: {"username": username, "scope": "notes:create notes:read"},
        signatureConfig: {algorithm: jwt:RS256, config: key}
    };
    return jwt:issue(config);
}

function b64url(string text) returns string {
    string std = array:toBase64(text.toBytes());
    return re `=+$`.replace(re `/`.replaceAll(re `\+`.replaceAll(std, "-"), "_"), "");
}

function tamper(string token, string sub) returns string {
    string[] parts = re `\.`.split(token);
    string payload = string `{"sub":"${sub}","iss":"${TEST_ISSUER}","exp":4102444800,"username":"x","scope":"notes:create"}`;
    return parts[0] + "." + b64url(payload) + "." + parts[2];
}

function post(string token, json body) returns http:Response|error {
    return api->post("/me/notes", body, {[TEST_HEADER]: token});
}

@test:Config {}
function validAssertionCreatesAndListsOwn() returns error? {
    string alice = check mint(KEY_PATH, "alice-id", "alice");
    string bob = check mint(KEY_PATH, "bob-id", "bob");
    // authorId in the body must be ignored
    http:Response created = check post(alice, {body: "hello", authorId: "bob-id"});
    test:assertEquals(created.statusCode, 201);
    Note note = check (check created.getJsonPayload()).fromJsonWithType();
    test:assertEquals(note.authorId, "alice-id");
    test:assertEquals(note.authorName, "alice");
    http:Response bobCreated = check post(bob, {body: "bob's note"});
    test:assertEquals(bobCreated.statusCode, 201);
    _ = check post(alice, {body: "second"});

    NoteList list = check api->get("/me/notes?limit=1", {[TEST_HEADER]: alice});
    test:assertEquals(list.count, 2);
    test:assertEquals(list.data.length(), 1);
    test:assertEquals(list.data[0].body, "second");
    test:assertEquals(list?.next, "/me/notes?limit=1&offset=1");
    test:assertEquals(list?.previous, ());
    NoteList all = check api->get("/me/notes", {[TEST_HEADER]: alice});
    foreach Note n in all.data {
        test:assertEquals(n.authorId, "alice-id");
    }
}

@test:Config {}
function wrongKeyIs401() returns error? {
    string token = check mint(OTHER_KEY_PATH, "alice-id", "alice");
    http:Response res = check api->get("/me/notes", {[TEST_HEADER]: token});
    test:assertEquals(res.statusCode, 401);
}

@test:Config {}
function tamperedPayloadIs401() returns error? {
    string token = tamper(check mint(KEY_PATH, "alice-id", "alice"), "bob-id");
    http:Response res = check api->get("/me/notes", {[TEST_HEADER]: token});
    test:assertEquals(res.statusCode, 401);
}

@test:Config {}
function noAssertionIs401OnMeAnd200OnOpen() returns error? {
    http:Response res = check api->get("/me/notes");
    test:assertEquals(res.statusCode, 401);
    http:Response open = check api->get("/open");
    test:assertEquals(open.statusCode, 200);
}

@test:Config {}
function emptyBodyIs400WithErrorSchema() returns error? {
    string alice = check mint(KEY_PATH, "alice-id", "alice");
    foreach string text in ["", "   \n\t"] {
        http:Response res = check post(alice, {body: text});
        test:assertEquals(res.statusCode, 400);
        Error err = check (check res.getJsonPayload()).fromJsonWithType();
        test:assertEquals(err.code, 400);
    }
}

@test:Config {dependsOn: [validAssertionCreatesAndListsOwn]}
function adminListsAllNotesNewestFirst() returns error? {
    string admin = check mint(KEY_PATH, "admin-id", "admin");
    NoteList list = check api->get("/notes", {[TEST_HEADER]: admin});
    test:assertEquals(list.count, memory.notes.length());
    test:assertTrue(list.count >= 3);
    test:assertEquals(list.data[0].body, "second");
    boolean sawAlice = false;
    boolean sawBob = false;
    foreach Note n in list.data {
        sawAlice = sawAlice || (n.authorId == "alice-id" && n.authorName == "alice");
        sawBob = sawBob || (n.authorId == "bob-id" && n.authorName == "bob");
    }
    test:assertTrue(sawAlice && sawBob);
    NoteList page = check api->get("/notes?limit=1&offset=1", {[TEST_HEADER]: admin});
    test:assertEquals(page.data.length(), 1);
    test:assertEquals(page?.next, "/notes?limit=1&offset=2");
    test:assertEquals(page?.previous, "/notes?limit=1&offset=0");
}

@test:Config {}
function noEditOrDeleteOnNotes() returns error? {
    string admin = check mint(KEY_PATH, "admin-id", "admin");
    http:Response del = check api->delete("/notes/n0", headers = {[TEST_HEADER]: admin});
    test:assertEquals(del.statusCode, 404);
    http:Response put = check api->put("/notes/n0", {body: "x"}, {[TEST_HEADER]: admin});
    test:assertEquals(put.statusCode, 404);
}
