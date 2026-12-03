import ballerina/log;
import ballerina/sql;
import ballerina/uuid;
import ballerinax/postgresql;
import ballerinax/postgresql.driver as _;

function orDefault(string value, string fallback) returns string => value == "" ? fallback : value;

function dbPortNumber() returns int {
    int|error port = int:fromString(orDefault(dbPort, "5432"));
    if port is error {
        log:printWarn("NOTES_DB_PORT is not a number, using 5432");
        return 5432;
    }
    return port;
}

// Storage seam: the handlers depend on this, so they run without a database.
public type NoteStore object {
    function insertNote(string body, string authorId, string authorName) returns Note|error;
    function listByAuthor(string authorId, int 'limit, int offset) returns [Note[], int]|error;
    function listAll(int 'limit, int offset) returns [Note[], int]|error;
};

type NoteRow record {|
    string id;
    string body;
    @sql:Column {name: "author_id"}
    string authorId;
    @sql:Column {name: "author_name"}
    string authorName;
    @sql:Column {name: "created_at"}
    string createdAt;
|};

class PgNoteStore {
    *NoteStore;
    private final postgresql:Client db;

    function init() returns error? {
        self.db = check new (
            host = orDefault(dbHost, "localhost"),
            username = orDefault(dbUser, "postgres"),
            password = dbPassword,
            database = orDefault(dbName, "notes"),
            port = dbPortNumber()
        );
        sql:ExecutionResult _ = check self.db->execute(`
            CREATE TABLE IF NOT EXISTS notes (
                id TEXT PRIMARY KEY,
                body TEXT NOT NULL,
                author_id TEXT NOT NULL,
                author_name TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )`);
        sql:ExecutionResult _ = check self.db->execute(
            `CREATE INDEX IF NOT EXISTS notes_author_created_idx ON notes (author_id, created_at DESC)`);
        sql:ExecutionResult _ = check self.db->execute(
            `CREATE INDEX IF NOT EXISTS notes_created_idx ON notes (created_at DESC)`);
    }

    function insertNote(string body, string authorId, string authorName) returns Note|error {
        string noteId = uuid:createType4AsString();
        sql:ParameterizedQuery insertQuery = `INSERT INTO notes (id, body, author_id, author_name)
            VALUES (${noteId}, ${body}, ${authorId}, ${authorName})
            RETURNING id, body, author_id, author_name, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at`;
        NoteRow row = check self.db->queryRow(insertQuery);
        return row;
    }

    function listByAuthor(string authorId, int 'limit, int offset) returns [Note[], int]|error {
        int total = check self.db->queryRow(`SELECT COUNT(*) FROM notes WHERE author_id = ${authorId}`);
        sql:ParameterizedQuery listQuery = `SELECT id, body, author_id, author_name, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at
            FROM notes WHERE author_id = ${authorId} ORDER BY created_at DESC, id DESC LIMIT ${'limit} OFFSET ${offset}`;
        stream<NoteRow, sql:Error?> rows = self.db->query(listQuery);
        Note[] notes = check from NoteRow row in rows
            select row;
        return [notes, total];
    }

    function listAll(int 'limit, int offset) returns [Note[], int]|error {
        int total = check self.db->queryRow(`SELECT COUNT(*) FROM notes`);
        sql:ParameterizedQuery listQuery = `SELECT id, body, author_id, author_name, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at
            FROM notes ORDER BY created_at DESC, id DESC LIMIT ${'limit} OFFSET ${offset}`;
        stream<NoteRow, sql:Error?> rows = self.db->query(listQuery);
        Note[] notes = check from NoteRow row in rows
            select row;
        return [notes, total];
    }
}

// Connects on first use, so the process (and its tests) start without a database.
class LazyNoteStore {
    *NoteStore;
    private NoteStore? inner = ();

    private function delegate() returns NoteStore|error {
        lock {
            NoteStore? current = self.inner;
            if current is NoteStore {
                return current;
            }
            PgNoteStore created = check new;
            self.inner = created;
            return created;
        }
    }

    function insertNote(string body, string authorId, string authorName) returns Note|error {
        NoteStore store = check self.delegate();
        return store.insertNote(body, authorId, authorName);
    }

    function listByAuthor(string authorId, int 'limit, int offset) returns [Note[], int]|error {
        NoteStore store = check self.delegate();
        return store.listByAuthor(authorId, 'limit, offset);
    }

    function listAll(int 'limit, int offset) returns [Note[], int]|error {
        NoteStore store = check self.delegate();
        return store.listAll('limit, offset);
    }
}
