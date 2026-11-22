// #~#~ TODO: build the player repository (Python original: git show main:server/buyin/features/players/player_repository.py)
// Every database query for players lives here. Write BuyIn.Data/Config.cs first; this uses Setup.CreateConnection.
//
// Names the rest of the code already uses (keep them, or rename those places too):
//   namespace BuyIn.Features.PlayerRepository   Program.cs has "using BuyIn.Features.PlayerRepository;"
//   public static class PlayerData              Program.cs uses PlayerData.DbName, PlayerData.TableName and
//                                               PlayerData.GetPlayerInfo; nameof(PlayerData) is the log resource,
//                                               the same as Python's _RESOURCE = "PlayerData"
// You'll need: using BuyIn.Data.Config; using BuyIn.Features.Player; using BuyIn.Tools.Log;
//
// Constants (the one place the player db and table names live; public so Program.cs can use them too):
//   DbName    = "BuyInPlayer.db"
//   TableName = "Players"
// The Players table is made on startup from the Player class (Setup.CreateTable in Program.cs), so its
// columns are Player's property names: PlayerFirstName, PlayerLastName, PlayerId.
//
// The shape every method here (and in SessionRepository.cs) follows:
//   try
//     open a connection with Setup.CreateConnection(DbName), and make a command from it.
//       Put "using var" in front of both so they're closed when the method ends, even if it throws.
//     set the command's CommandText to the SQL. Use a $"""...""" raw string so the SQL can go over several
//       lines and {TableName} can go in it.
//     add each value as a parameter (command.Parameters.AddWithValue("$playerId", playerId)) and write
//       $playerId in the SQL. Never paste the value itself into the SQL string (look up SQL injection).
//     run it, log what happened, return
//   catch (Exception exception)
//     Logger.Error(...) with the exception, then a plain "throw;" so the endpoint still finds out it failed.
//     (Plain throw; keeps the original stack trace; "throw exception;" would reset it.)
// The Python file has the SQL and the exact log messages for both methods.
//
// Methods:
//
//   Player? GetPlayerInfo(string playerId)
//     select PlayerFirstName, PlayerLastName, PlayerId for that PlayerId.
//     - this needs a reader (command.ExecuteReader()), because you want several columns back. reader.Read()
//       is true if there was a row. Get each column with reader.GetString(reader.GetOrdinal("PlayerFirstName")).
//     - row -> return new Player(firstName, lastName, playerId)
//     - no row -> log "Player not found" (Info) with the playerId and return null.
//       GET /players/{playerId} turns that null into the 404 the app relies on.
//     - catch -> log "Failed to read player" (Error) with the playerId and tableName, then throw;
//
//   bool PlayerExists(string playerId)
//     the session endpoints use it to check the player is real before they join or host a session.
//     - only select PlayerId
//     - no reader needed: command.ExecuteScalar() returns the first column of the first row, or null when
//       there's no row. So the answer is just "is it not null".
//     - no row -> log "Player not found" (Info) and return false
//     - catch -> log "Failed to read player" (Error) and throw;, the same as GetPlayerInfo
