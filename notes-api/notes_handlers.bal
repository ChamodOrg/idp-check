import ballerina/http;
import ballerina/log;

NoteStore noteStore = new LazyNoteStore();

const int MAX_LIMIT = 100;

function unauthorized() returns ErrorUnauthorized => {body: {code: 401, message: "Unauthorized", description: "No verified caller on this request"}};

function authorName(GatewayCaller caller) returns string {
    string name = caller.username.trim();
    return name == "" ? caller.userId : name;
}

function createNote(NoteStore store, http:RequestContext ctx, NoteInput payload)
        returns Note|ErrorBadRequest|ErrorUnauthorized|http:InternalServerError {
    GatewayCaller|http:Unauthorized caller = requireGatewayCaller(ctx);
    if caller !is GatewayCaller {
        return unauthorized();
    }
    if payload.body.trim() == "" {
        ErrorBadRequest bad = {body: {code: 400, message: "Bad Request", description: "The note body must not be empty"}};
        return bad;
    }
    Note|error saved = store.insertNote(payload.body, caller.userId, authorName(caller));
    if saved is error {
        log:printError("createMyNote failed", 'error = saved);
        return http:INTERNAL_SERVER_ERROR;
    }
    return saved;
}

function pageLink(int 'limit, int offset) returns string => string `/me/notes?limit=${'limit}&offset=${offset}`;

function listNotes(NoteStore store, http:RequestContext ctx, int 'limit, int offset)
        returns NoteList|ErrorUnauthorized|http:InternalServerError {
    GatewayCaller|http:Unauthorized caller = requireGatewayCaller(ctx);
    if caller !is GatewayCaller {
        return unauthorized();
    }
    int pageSize = 'limit < 1 ? 1 : ('limit > MAX_LIMIT ? MAX_LIMIT : 'limit);
    int startAt = offset < 0 ? 0 : offset;
    [Note[], int]|error page = store.listByAuthor(caller.userId, pageSize, startAt);
    if page is error {
        log:printError("listMyNotes failed", 'error = page);
        return http:INTERNAL_SERVER_ERROR;
    }
    Note[] notes = page[0];
    int total = page[1];
    string? next = startAt + pageSize < total ? pageLink(pageSize, startAt + pageSize) : ();
    string? previous = startAt > 0 ? pageLink(pageSize, startAt - pageSize < 0 ? 0 : startAt - pageSize) : ();
    return {count: total, next, previous, data: notes};
}
