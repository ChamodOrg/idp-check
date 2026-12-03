import ballerina/os;

// Platform-injected via the notes-db envBindings; empty when unset, defaults applied in db.bal.
configurable string dbHost = os:getEnv("NOTES_DB_HOST");
configurable string dbPort = os:getEnv("NOTES_DB_PORT");
configurable string dbUser = os:getEnv("NOTES_DB_USER");
configurable string dbPassword = os:getEnv("NOTES_DB_PASSWORD");
configurable string dbName = os:getEnv("NOTES_DB_DBNAME");
