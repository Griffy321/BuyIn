// #~#~ TODO: write the generic insert (Python original: git show main:server/buyin/data/write.py)
// Saves any object as a new row, one column per property. Program.cs uses it to save a new Player.
//
// Names the rest of the code already uses (keep them, or rename those places too):
//   namespace BuyIn.Data.Write           Program.cs has "using BuyIn.Data.Write;"
//   public static class Insert           Program.cs calls Insert.WriteRecord(PlayerData.DbName, PlayerData.TableName, player)
//
// Log with Logger and resource: nameof(Insert), the same as Python's _RESOURCE = "Insert".
//
// What to write:
//
//   Dictionary<string, object?> GetMetaData(object record)
//     maps each public property's name to its value on this record, e.g. PlayerId -> "2b92d2...".
//     The property names are the column names (Player's properties match the Players columns exactly).
//     Look up: reflection, GetType().GetProperties(), PropertyInfo.GetValue.
//
//   bool WriteRecord(string dbName, string tableName, object record)
//     - get the column names and values with GetMetaData
//     - build "insert into {tableName} (columns...) values (placeholders...)" with one parameter per column.
//       Use parameters for the values, never paste them into the SQL (look up SQL injection). Only the table and
//       column names go into the string, and those come from your code, not from the user.
//     - a null value has to be sent as DBNull.Value, not null
//     - open the connection with Setup.CreateConnection
//     - return true if it ran; if anything throws, log a Warning "Failed to write record" with the tableName
//       and return false
