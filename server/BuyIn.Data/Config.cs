namespace BuyIn.Data.Config
{
    using System.Reflection;
    using Microsoft.Data.Sqlite;
    using BuyIn.Tools.Log;

    // Everything to do with connecting to the db files
    public static class Setup
    {
        private static readonly string _databaseFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Desktop), "Database");
        private static readonly string _schemaFolder = Path.Combine(AppContext.BaseDirectory, "BuyIn.Data", "Schemas");

        private static string GetDatabasePath(string dbName)
        {
            return Path.Combine(_databaseFolder, dbName);
        }

        private static void ValidateDatabaseName(string dbName)
        {
            if (!dbName.EndsWith(".db"))
            {
                Logger.Warn(body: "Database name must end with .db", resource: nameof(Setup), attributes: new() { ["dbName"] = dbName });
                throw new ArgumentException("dbName must end with .db", nameof(dbName));
            }
        }

        public static bool CreateDB(string dbName)
        {
            ValidateDatabaseName(dbName);
            string databasePath = GetDatabasePath(dbName);
            if (File.Exists(databasePath))
            {
                Logger.Info(body: "Database file already exists", resource: nameof(Setup), attributes: new() { ["path"] = databasePath });
                return true;
            }
            try
            {
                Directory.CreateDirectory(_databaseFolder); // does nothing if the folder is already there
                File.Create(databasePath).Dispose(); // Dispose closes the file so SQLite can open it
                Logger.Info(body: "Database file created", resource: nameof(Setup), attributes: new() { ["path"] = databasePath });
                return true;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to create database file", resource: nameof(Setup), attributes: new() { ["path"] = databasePath }, exception: exception);
                return false;
            }
        }

        public static SqliteConnection CreateConnection(string dbName)
        {
            ValidateDatabaseName(dbName);
            string connectionString = new SqliteConnectionStringBuilder
            {
                DataSource = GetDatabasePath(dbName),
                Mode = SqliteOpenMode.ReadWrite,
                ForeignKeys = true,
            }.ToString();

            Logger.Info(body: "Opening database connection", resource: nameof(Setup), attributes: new() { ["connectionString"] = connectionString });
            var connection = new SqliteConnection(connectionString);
            try
            {
                connection.Open();
                Logger.Info(body: "Database connection opened", resource: nameof(Setup));
                return connection;
            }
            catch (Exception exception)
            {
                connection.Dispose();
                Logger.Error(body: "Failed to open database connection", resource: nameof(Setup), attributes: new() { ["connectionString"] = connectionString }, exception: exception);
                throw;
            }
        }

        public static bool CreateTable(string dbName, string tableName, Type recordType, string primaryKey)
        {
            if (!CreateDB(dbName)) 
            {
                return false;
            }

            var columns = new List<string>();
            foreach (PropertyInfo property in recordType.GetProperties(BindingFlags.Public | BindingFlags.Instance))
            {
                string column = $"{property.Name} {GetSqlType(property.PropertyType)}";
                if (property.Name == primaryKey)
                {
                    column += " PRIMARY KEY";
                }
                columns.Add(column);
            }

            try
            {
                using var connection = CreateConnection(dbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"CREATE TABLE IF NOT EXISTS {tableName} ({string.Join(", ", columns)})";
                command.ExecuteNonQuery();
                Logger.Info(body: "Table ready", resource: nameof(Setup), attributes: new() { ["dbName"] = dbName, ["tableName"] = tableName });
                return true;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to create table", resource: nameof(Setup), attributes: new() { ["dbName"] = dbName, ["tableName"] = tableName }, exception: exception);
                return false;
            }
        }

        public static bool RunSchema(string dbName, string schemaFileName)
        {
            if (!CreateDB(dbName))
            {
                return false;
            }
            string schemaPath = Path.Combine(_schemaFolder, schemaFileName);
            try
            {
                string schemaSql = File.ReadAllText(schemaPath);
                using var connection = CreateConnection(dbName);
                using var command = connection.CreateCommand();
                command.CommandText = schemaSql;
                command.ExecuteNonQuery();
                Logger.Info(body: "Schema applied", resource: nameof(Setup), attributes: new() { ["dbName"] = dbName, ["schemaFile"] = schemaFileName });
                return true;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to apply schema", resource: nameof(Setup), attributes: new() { ["dbName"] = dbName, ["schemaFile"] = schemaFileName }, exception: exception);
                return false;
            }
        }

        private static string GetSqlType(Type type)
        {
            Type underlyingType = Nullable.GetUnderlyingType(type) ?? type; // int? -> int
            if (underlyingType == typeof(int) || underlyingType == typeof(long) || underlyingType == typeof(bool))
            {
                return "INTEGER";
            }
            if (underlyingType == typeof(double) || underlyingType == typeof(float))
            {
                return "REAL";
            }
            return "TEXT";
        }
    }
}
