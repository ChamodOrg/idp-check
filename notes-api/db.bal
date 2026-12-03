import ballerina/log;
import ballerina/sql;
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

final postgresql:Client dbClient = check new (
    host = orDefault(dbHost, "localhost"),
    username = orDefault(dbUser, "postgres"),
    password = dbPassword,
    database = orDefault(dbName, "notes"),
    port = dbPortNumber()
);

function initDb() returns error? {
    sql:ExecutionResult _ = check dbClient->execute(`
        CREATE TABLE IF NOT EXISTS notes (
            id TEXT PRIMARY KEY,
            body TEXT NOT NULL,
            author_id TEXT NOT NULL,
            author_name TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`);
    sql:ExecutionResult _ = check dbClient->execute(
        `CREATE INDEX IF NOT EXISTS notes_author_created_idx ON notes (author_id, created_at DESC)`);
    sql:ExecutionResult _ = check dbClient->execute(
        `CREATE INDEX IF NOT EXISTS notes_created_idx ON notes (created_at DESC)`);
}

// Runs before the listener starts; a failure stops the service.
final () dbReady = check initDb();
