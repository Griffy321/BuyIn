namespace BuyIn.Data.Reader
{
    using Microsoft.Data.Sqlite;

    // Helpers for reading values out of a SqliteDataReader
    public static class ReaderExtensions
    {
        // Reads a column that can be NULL in the database. Use a nullable type for numbers and dates,
        // e.g. ReadNullable<int?>, or an empty column comes back as 0 instead of null.
        public static TValue? ReadNullable<TValue>(this SqliteDataReader reader, string columnName)
        {
            int ordinal = reader.GetOrdinal(columnName);
            return reader.IsDBNull(ordinal) ? default : reader.GetFieldValue<TValue>(ordinal);
        }
    }
}
