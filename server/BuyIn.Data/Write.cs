namespace BuyIn.Data.Write
{
    using System.Reflection;
    using BuyIn.Data.Config;
    using BuyIn.Tools.Log;

    // Saves any object as a new row, one column per property
    public static class Insert
    {
        public static Dictionary<string, object?> GetMetaData(object record)
        {
            var columnValues = new Dictionary<string, object?>();
            foreach (PropertyInfo property in record.GetType().GetProperties(BindingFlags.Public | BindingFlags.Instance))
            {
                columnValues[property.Name] = property.GetValue(record);
            }
            return columnValues;
        }

        public static bool WriteRecord(string dbName, string tableName, object record)
        {
            Dictionary<string, object?> columnValues = GetMetaData(record);
            string columnNames = string.Join(", ", columnValues.Keys);
            string placeholders = string.Join(", ", columnValues.Keys.Select(columnName => "$" + columnName));

            try
            {
                using var connection = Setup.CreateConnection(dbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    insert into {tableName} ({columnNames})
                    values ({placeholders})
                    """;
                foreach (var (columnName, value) in columnValues)
                {
                    command.Parameters.AddWithValue("$" + columnName, value ?? DBNull.Value);
                }
                command.ExecuteNonQuery();
                return true;
            }
            catch (Exception exception)
            {
                Logger.Warn(body: "Failed to write record", resource: nameof(Insert), attributes: new() { ["tableName"] = tableName }, exception: exception);
                return false;
            }
        }
    }
}
