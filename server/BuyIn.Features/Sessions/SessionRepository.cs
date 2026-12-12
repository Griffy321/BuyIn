namespace BuyIn.Features.SessionRepository
{
    using BuyIn.Data.Config;
    using BuyIn.Data.Reader;
    using BuyIn.Features.Session;
    using BuyIn.Features.SessionPlayer;
    using BuyIn.Tools.Log;
    using Microsoft.Data.Sqlite;

    // Every database query for sessions. "Active" means IsSettled = 0
    public static class SessionData
    {
        public const string DbName = "BuyInSession.db";
        public const string SessionTableName = "Sessions";
        public const string SessionPlayerTableName = "SessionPlayers";

        public static bool SessionExists(string sessionId)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select
                        SessionId
                    from
                        {SessionTableName}
                    where
                        1 = 1
                        and IsSettled = 0
                        and SessionId = $SessionId
                    """;
                command.Parameters.AddWithValue("$SessionId", sessionId);

                bool found = command.ExecuteScalar() is not null;
                Logger.Info(body: "Checked if session is active", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId, ["found"] = found });
                return found;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to check if session is active", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId }, exception: exception);
                throw;
            }
        }

        public static bool SessionPlayerExists(string sessionPlayerId)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select
                        SessionPlayerId
                    from
                        {SessionPlayerTableName}
                    where
                        1 = 1
                        and IsSettled = 0
                        and SessionPlayerId = $SessionPlayerId
                    """;
                command.Parameters.AddWithValue("$SessionPlayerId", sessionPlayerId);

                bool found = command.ExecuteScalar() is not null;
                Logger.Info(body: "Checked if session player is active", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayerId, ["found"] = found });
                return found;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to check if session player is active", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayerId }, exception: exception);
                throw;
            }
        }

        public static Session? GetSessionInfo(string sessionId)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select
                        SessionId,
                        HostPlayerId,
                        InitializedAt,
                        IsSettled,
                        EndedAt
                    from
                        {SessionTableName}
                    where
                        1 = 1
                        and SessionId = $SessionId
                    """;
                command.Parameters.AddWithValue("$SessionId", sessionId);

                using var reader = command.ExecuteReader();
                if (reader.Read())
                {
                    var session = new Session(reader.GetString(reader.GetOrdinal("HostPlayerId")), reader.GetString(reader.GetOrdinal("SessionId")));
                    session.InitializedAt = reader.GetFieldValue<DateTime>(reader.GetOrdinal("InitializedAt"));
                    session.IsSettled = reader.GetBoolean(reader.GetOrdinal("IsSettled"));
                    session.EndedAt = reader.ReadNullable<DateTime?>("EndedAt"); // null until the session is settled

                    Logger.Info(body: "Session loaded", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId });
                    return session;
                }
                Logger.Info(body: "Session not found", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to load session", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId }, exception: exception);
                throw;
            }
        }

        public static SessionPlayer? GetSessionPlayerInfo(string sessionPlayerId)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select
                        SessionPlayerId,
                        SessionId,
                        PlayerId,
                        Buyin,
                        JoinedAt,
                        Status,
                        IsSettled,
                        CashOut,
                        LeftAt
                    from
                        {SessionPlayerTableName}
                    where
                        1 = 1
                        and SessionPlayerId = $SessionPlayerId
                    """;
                command.Parameters.AddWithValue("$SessionPlayerId", sessionPlayerId);

                using var reader = command.ExecuteReader();
                if (reader.Read())
                {
                    SessionPlayer sessionPlayer = ReadSessionPlayer(reader);
                    Logger.Info(body: "Session player loaded", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayerId });
                    return sessionPlayer;
                }
                Logger.Info(body: "Session player not found", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayerId });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to load session player", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayerId }, exception: exception);
                throw;
            }
        }

        // Every player in the session who hasn't been settled yet
        public static List<SessionPlayer> GetActiveSessionPlayers(string sessionId)
        {
            var sessionPlayers = new List<SessionPlayer>();
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select
                        SessionPlayerId,
                        SessionId,
                        PlayerId,
                        Buyin,
                        JoinedAt,
                        Status,
                        IsSettled,
                        CashOut,
                        LeftAt
                    from
                        {SessionPlayerTableName}
                    where
                        1 = 1
                        and IsSettled = 0
                        and SessionId = $SessionId
                    """;
                command.Parameters.AddWithValue("$SessionId", sessionId);

                using var reader = command.ExecuteReader();
                while (reader.Read())
                {
                    sessionPlayers.Add(ReadSessionPlayer(reader));
                }

                Logger.Info(body: "Active session players loaded", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId, ["playerCount"] = sessionPlayers.Count });
                return sessionPlayers;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to load active session players", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId }, exception: exception);
                throw;
            }
        }

        // Every player in the session regardless of if their settled
        public static List<SessionPlayer> GetAllSessionPlayers(string sessionId)
        {
            var sessionPlayers = new List<SessionPlayer>();
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select
                        SessionPlayerId,
                        SessionId,
                        PlayerId,
                        Buyin,
                        JoinedAt,
                        Status,
                        IsSettled,
                        CashOut,
                        LeftAt
                    from
                        {SessionPlayerTableName}
                    where
                        1 = 1
                        and SessionId = $SessionId
                    """;
                command.Parameters.AddWithValue("$SessionId", sessionId);

                using var reader = command.ExecuteReader();
                while (reader.Read())
                {
                    sessionPlayers.Add(ReadSessionPlayer(reader));
                }

                Logger.Info(body: "Session players loaded", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId, ["playerCount"] = sessionPlayers.Count });
                return sessionPlayers;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to load session players", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionId }, exception: exception);
                throw;
            }
        }


        // Builds a SessionPlayer from the row the reader is on. The query must select every SessionPlayers column
        private static SessionPlayer ReadSessionPlayer(SqliteDataReader reader)
        {
            var sessionPlayer = new SessionPlayer(
                reader.GetString(reader.GetOrdinal("PlayerId")),
                reader.GetString(reader.GetOrdinal("SessionId")),
                reader.GetInt32(reader.GetOrdinal("Buyin")),
                reader.GetString(reader.GetOrdinal("SessionPlayerId"))
            );

            // JoinedAt, Status, CashOut and LeftAt can all be null
            sessionPlayer.JoinedAt = reader.ReadNullable<DateTime?>("JoinedAt");
            sessionPlayer.Status = reader.ReadNullable<string>("Status");
            sessionPlayer.IsSettled = reader.GetBoolean(reader.GetOrdinal("IsSettled"));
            sessionPlayer.CashOut = reader.ReadNullable<int?>("CashOut");
            sessionPlayer.LeftAt = reader.ReadNullable<DateTime?>("LeftAt");
            return sessionPlayer;
        }

        public static bool PlayerCurrentlyInSession(string playerId)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select
                        PlayerId
                    from
                        {SessionPlayerTableName}
                    where
                        1 = 1
                        and (LeftAt is null or IsSettled = 0)
                        and PlayerId = $PlayerId
                    """;
                command.Parameters.AddWithValue("$PlayerId", playerId);

                bool found = command.ExecuteScalar() is not null;
                Logger.Info(body: "Checked if player is in an active session", resource: nameof(SessionData), attributes: new() { ["playerId"] = playerId, ["found"] = found });
                return found;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to check if player is in an active session", resource: nameof(SessionData), attributes: new() { ["playerId"] = playerId }, exception: exception);
                throw;
            }
        }

        public static Session? SaveSession(Session session)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    insert into {SessionTableName}(SessionId, HostPlayerId, InitializedAt)
                    values($SessionId, $HostPlayerId, $InitializedAt)
                    """;
                command.Parameters.AddWithValue("$SessionId", session.SessionId);
                command.Parameters.AddWithValue("$HostPlayerId", session.HostPlayerId);
                command.Parameters.AddWithValue("$InitializedAt", session.InitializedAt.ToString("o"));

                int rowCount = command.ExecuteNonQuery();
                if (rowCount == 1)
                {
                    Logger.Info(body: "Session saved", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId, ["hostPlayerId"] = session.HostPlayerId });
                    return session;
                }
                Logger.Warn(body: "Session insert didn't write a row", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId, ["hostPlayerId"] = session.HostPlayerId, ["rowCount"] = rowCount });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to save session", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId, ["hostPlayerId"] = session.HostPlayerId }, exception: exception);
                throw;
            }
        }

        public static SessionPlayer? SaveSessionPlayer(SessionPlayer sessionPlayer)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                // IsSettled defaults to 0, and Status, CashOut and LeftAt stay null until the player's status changes or they cash out
                command.CommandText = $"""
                    insert into {SessionPlayerTableName}(SessionPlayerId, SessionId, PlayerId, Buyin, JoinedAt)
                    values($SessionPlayerId, $SessionId, $PlayerId, $Buyin, $JoinedAt)
                    """;
                command.Parameters.AddWithValue("$SessionPlayerId", sessionPlayer.SessionPlayerId);
                command.Parameters.AddWithValue("$SessionId", sessionPlayer.SessionId);
                command.Parameters.AddWithValue("$PlayerId", sessionPlayer.PlayerId);
                command.Parameters.AddWithValue("$Buyin", sessionPlayer.Buyin);
                command.Parameters.AddWithValue("$JoinedAt", (object?)sessionPlayer.JoinedAt?.ToString("o") ?? DBNull.Value);

                int rowCount = command.ExecuteNonQuery();
                if (rowCount == 1)
                {
                    Logger.Info(body: "Session player saved", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["sessionId"] = sessionPlayer.SessionId, ["playerId"] = sessionPlayer.PlayerId, ["buyin"] = sessionPlayer.Buyin });
                    return sessionPlayer;
                }
                Logger.Warn(body: "Session player insert didn't write a row", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionPlayer.SessionId, ["playerId"] = sessionPlayer.PlayerId, ["rowCount"] = rowCount });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to save session player", resource: nameof(SessionData), attributes: new() { ["sessionId"] = sessionPlayer.SessionId, ["playerId"] = sessionPlayer.PlayerId }, exception: exception);
                throw;
            }
        }

        // Uses the EndedAt set on the object by session.SettleSession(...)
        public static Session? EndSession(Session session)
        {
            if (session.EndedAt is null)
            {
                Logger.Warn(body: "Tried to end a session that hasn't been settled", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId });
                return null;
            }

            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    update {SessionTableName}
                    set
                        IsSettled = 1,
                        EndedAt = $EndedAt
                    where
                        1 = 1
                        and IsSettled = 0
                        and SessionId = $SessionId
                    """;
                command.Parameters.AddWithValue("$SessionId", session.SessionId);
                command.Parameters.AddWithValue("$EndedAt", session.EndedAt.Value.ToString("o"));

                int rowCount = command.ExecuteNonQuery();
                if (rowCount == 1)
                {
                    Logger.Info(body: "Session ended", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId });
                    return session;
                }
                Logger.Warn(body: "No active session to end", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId, ["rowCount"] = rowCount });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to end session", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId }, exception: exception);
                throw;
            }
        }

        public static SessionPlayer? EndSessionPlayer(SessionPlayer sessionPlayer)
        {
            if (sessionPlayer.LeftAt is null)
            {
                Logger.Warn(body: "Tried to end a session player who hasn't cashed out", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId });
                return null;
            }

            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    update {SessionPlayerTableName}
                    set
                        IsSettled = 1,
                        CashOut = $CashOut,
                        LeftAt = $LeftAt
                    where
                        1 = 1
                        and IsSettled = 0
                        and SessionPlayerId = $SessionPlayerId
                    """;
                command.Parameters.AddWithValue("$SessionPlayerId", sessionPlayer.SessionPlayerId);
                command.Parameters.AddWithValue("$CashOut", (object?)sessionPlayer.CashOut ?? DBNull.Value);
                command.Parameters.AddWithValue("$LeftAt", sessionPlayer.LeftAt.Value.ToString("o"));

                int rowCount = command.ExecuteNonQuery();
                if (rowCount == 1)
                {
                    Logger.Info(body: "Session player ended", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["sessionId"] = sessionPlayer.SessionId, ["cashOut"] = sessionPlayer.CashOut });
                    return sessionPlayer;
                }
                Logger.Warn(body: "No active session player to end", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["rowCount"] = rowCount });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to end session player", resource: nameof(SessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId }, exception: exception);
                throw;
            }
        }

        public static Session? SettleSession(Session session, List<SessionPlayer> sessionPlayers)
        {
            if (session.EndedAt is null)
            {
                Logger.Warn(body: "Tried to save a session that hasn't been settled", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId });
                return null;
            }

            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var transaction = connection.BeginTransaction();

                foreach (SessionPlayer sessionPlayer in sessionPlayers)
                {
                    using var playerCommand = connection.CreateCommand();
                    playerCommand.Transaction = transaction;
                    playerCommand.CommandText = $"""
                        update {SessionPlayerTableName}
                        set
                            IsSettled = 1,
                            CashOut = $CashOut,
                            LeftAt = $LeftAt
                        where
                            1 = 1
                            and IsSettled = 0
                            and SessionPlayerId = $SessionPlayerId
                        """;
                    playerCommand.Parameters.AddWithValue("$SessionPlayerId", sessionPlayer.SessionPlayerId);
                    playerCommand.Parameters.AddWithValue("$CashOut", (object?)sessionPlayer.CashOut ?? DBNull.Value);
                    playerCommand.Parameters.AddWithValue("$LeftAt", (object?)sessionPlayer.LeftAt?.ToString("o") ?? DBNull.Value);

                    int playerRowCount = playerCommand.ExecuteNonQuery();
                    if (playerRowCount != 1)
                    {
                        Logger.Warn(body: "Session player was already settled, nothing saved", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId, ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["rowCount"] = playerRowCount });
                        return null;
                    }
                }

                using var sessionCommand = connection.CreateCommand();
                sessionCommand.Transaction = transaction;
                sessionCommand.CommandText = $"""
                    update {SessionTableName}
                    set
                        IsSettled = 1,
                        EndedAt = $EndedAt
                    where
                        1 = 1
                        and IsSettled = 0
                        and SessionId = $SessionId
                    """;
                sessionCommand.Parameters.AddWithValue("$SessionId", session.SessionId);
                sessionCommand.Parameters.AddWithValue("$EndedAt", session.EndedAt.Value.ToString("o"));

                int sessionRowCount = sessionCommand.ExecuteNonQuery();
                if (sessionRowCount != 1)
                {
                    Logger.Warn(body: "Session was already settled, nothing saved", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId, ["rowCount"] = sessionRowCount });
                    return null;
                }

                transaction.Commit();
                Logger.Info(body: "Session settled and saved", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId, ["playerCount"] = sessionPlayers.Count });
                return session;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to save settled session", resource: nameof(SessionData), attributes: new() { ["sessionId"] = session.SessionId }, exception: exception);
                throw;
            }
        }
    }
}
