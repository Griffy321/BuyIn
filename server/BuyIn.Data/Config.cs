// #~#~ TODO: write the database setup (Python original: git show main:server/buyin/data/config.py)
// Everything about finding, creating and connecting to the SQLite files.
//
// Names the rest of the code already uses (keep them, or rename those places too):
//   namespace BuyIn.Data.Config          PlayerRepository.cs and Program.cs have "using BuyIn.Data.Config;"
//   public static class Setup            Program.cs calls Setup.CreateTable, PlayerRepository.cs calls Setup.CreateConnection
//
// The NuGet package is already in BuyIn.csproj: Microsoft.Data.Sqlite (SqliteConnection, SqliteCommand).
// Log with Logger (using BuyIn.Tools.Log;) and resource: nameof(Setup), the same as Python's _RESOURCE = "Setup".
//
// Where the files live:
//   The databases go in a "Database" folder on the Desktop, e.g. Desktop\Database\BuyInPlayer.db.
//   Python had paths.py for the Desktop because of OneDrive; in C#, Environment.GetFolderPath(Environment.SpecialFolder.Desktop)
//   already gets it right. Your existing .db files from testing are already there.
//
// What to write:
//
//   (private) get a database's full path from its name
//     the Database folder + dbName
//
//   (private) validate a database name
//     the name must end in ".db". If it doesn't: log a Warning "Database name must end with .db" with the
//     dbName, then throw (Python raised ValueError; ArgumentException fits in C#).
//
//   bool CreateDB(string dbName)
//     validate the name. If the file doesn't exist, make the Database folder (if needed) and an empty file,
//     log "Database file created" and return true. If it already exists, log "Database file already exists"
//     and return true. If making it fails, log an Error "Failed to create database file" and return false.
//
//   SqliteConnection CreateConnection(string dbName)
//     validate the name, then open and return a connection. The caller closes it ("using var connection = ...",
//     like PlayerRepository.cs does).
//     - open it read/write only, so a missing file is an error instead of SQLite quietly making a new empty one
//       (look up the "Mode" keyword for Microsoft.Data.Sqlite connection strings)
//     - turn foreign keys on, or SQLite ignores the REFERENCES in sessions.sql. Python ran "PRAGMA foreign_keys = ON";
//       Microsoft.Data.Sqlite also has a connection string keyword for it
//     - log "Opening database connection" before and "Database connection opened" after.
//       If it fails, log an Error "Failed to open database connection" and rethrow so the caller knows.
//
//   bool CreateTable(string dbName, string tableName, Type recordType, string primaryKey)
//     builds a table from a class: one column per public property, named the same as the property, with the
//     primaryKey property marked PRIMARY KEY. Program.cs uses it to make the Players table from the Player class.
//     Run "CREATE TABLE IF NOT EXISTS ..." so it's safe on every startup.
//     Log "Table ready" and return true, or log an Error "Failed to create table" and return false.
//     Look up: reflection, Type.GetProperties().
//
//   bool RunSchema(string dbName, string schemaFileName)
//     runs a .sql file from BuyIn.Data/Schemas against the database. Program.cs needs it on startup for sessions.sql.
//     - call CreateDB first, because the read/write connection can't open a file that doesn't exist yet
//     - the .sql file isn't copied next to the built app by default, so look up CopyToOutputDirectory for the
//       .csproj (or embedded resources) and AppContext.BaseDirectory to find it at runtime
//     - the file has several statements; check that a single command will run them all
//     - log "Schema applied", or an Error "Failed to apply schema" and return false
//
//   (private) map a C# type to a SQLite column type
//     int, long, bool -> INTEGER; double, float -> REAL; everything else -> TEXT.
//     Treat int? the same as int (look up Nullable.GetUnderlyingType).
//
// Side note: in both the old C# and the Python, CreateTable didn't call CreateDB, so on a fresh PC with no
// BuyInPlayer.db the Players table couldn't be made. Worth deciding whether it should.
