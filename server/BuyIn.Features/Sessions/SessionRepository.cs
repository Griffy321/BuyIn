// #~#~ TODO: build the session repository (Python original: server/buyin/features/sessions/session_repository.py)
// Every database query for sessions lives here. Session.cs and SessionPlayer.cs are already built.
//
// Follow the pattern in PlayerRepository.cs (write that one first):
//   namespace BuyIn.Features.SessionRepository
//   public static class SessionData   (matches PlayerData; nameof(SessionData) is the log resource,
//                                       the same as Python's _RESOURCE = "SessionData")
//
// Constants (one place the names live, public so Program.cs can use DbName when it runs sessions.sql):
//   DbName                 = "BuyInSession.db"
//   SessionTableName       = "Sessions"
//   SessionPlayerTableName = "SessionPlayers"
// Both tables are in one file so SessionPlayers.SessionId can reference Sessions. The schema is
// BuyIn.Data/Schemas/sessions.sql.
//
// Every method has the same shape as your GetPlayerInfo: try { using connection, using command,
// parameters with "$Name", run it, log } catch (Exception exception) { Logger.Error(...); throw; }.
// The Python file has the SQL and the exact log messages for each one.
//
// C# for the Python bits you'll need:
//   .fetchone() is not None    readCommand.ExecuteScalar() != null    (no reader needed for "exists" checks)
//   result.rowcount == 1       ExecuteNonQuery() returns the number of rows changed, so == 1
//   a column that can be null  reader.IsDBNull(ordinal) ? null : reader.GetString(ordinal)
//   bool(row[3])               reader.GetBoolean(ordinal)   (works on SQLite's 0/1 INTEGER)
//   a nullable value to save   command.Parameters.AddWithValue("$CashOut", (object?)value ?? DBNull.Value)
//   datetime.isoformat()       dateTime.ToString("o")
//   datetime.fromisoformat()   DateTime.Parse(text, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal)
//                              (needs using System.Globalization;). This reads both Python's
//                              "...+00:00" rows and C#'s "...Z" ones, and gives you back a UTC DateTime.
//   IsSettled = False          use IsSettled = 0, which is what the other queries use
//
// Methods. "Active" means IsSettled = 0:
//
//   bool SessionExists(string sessionId)
//     is there an active Sessions row with that SessionId
//
//   bool SessionPlayerExists(string sessionPlayerId)
//     is there an active SessionPlayers row with that SessionPlayerId
//
//   Session? GetSessionInfo(string sessionId)
//     select SessionId, HostPlayerId, InitializedAt, IsSettled, EndedAt. Build a new Session(hostPlayerId, sessionId),
//     then set InitializedAt, IsSettled and EndedAt (EndedAt is null until the session is settled). null if no row.
//
//   SessionPlayer? GetSessionPlayerInfo(string sessionPlayerId)
//     select all nine SessionPlayers columns. new SessionPlayer(playerId, sessionId, buyin, sessionPlayerId),
//     then set JoinedAt, Status, IsSettled, CashOut, LeftAt. JoinedAt, Status, CashOut and LeftAt can
//     all be null. null if no row.
//
//   bool PlayerCurrentlyInSession(string playerId)
//     is there a SessionPlayers row for that PlayerId where (LeftAt is null or IsSettled = 0)
//
//   Session? SaveSession(Session session)
//     insert SessionId, HostPlayerId, InitializedAt into Sessions (IsSettled has a default, EndedAt stays null).
//     1 row changed -> log and return session; otherwise warn and return null.
//
//   SessionPlayer? SaveSessionPlayer(SessionPlayer sessionPlayer)
//     insert SessionPlayerId, SessionId, PlayerId, Buyin, JoinedAt into SessionPlayers.
//     1 row changed -> return sessionPlayer; otherwise null.
//
//   Session? EndSession(Session session)
//     if session.EndedAt is null (SettleSession wasn't called) -> warn and return null before touching the db.
//     update Sessions set IsSettled = 1, EndedAt where it's active and SessionId matches.
//     1 row changed -> return session; otherwise warn "No active session to end" and return null.
//
//   SessionPlayer? EndSessionPlayer(SessionPlayer sessionPlayer)
//     if sessionPlayer.LeftAt is null (SetCashedOut wasn't called) -> warn and return null.
//     update SessionPlayers set IsSettled = 1, CashOut, LeftAt where it's active and SessionPlayerId matches.
//     1 row changed -> return sessionPlayer; otherwise null.
