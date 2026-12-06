namespace BuyIn.Features.SessionRepository
{
    using System.Globalization;
    using BuyIn.Data.Config;
    using BuyIn.Features.Session;
    using BuyIn.Features.SessionPlayer;
    using BuyIn.Tools.Log;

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
                    session.InitializedAt = ParseDateTime(reader.GetString(reader.GetOrdinal("InitializedAt")));
                    session.IsSettled = reader.GetBoolean(reader.GetOrdinal("IsSettled"));

                    int endedAtOrdinal = reader.GetOrdinal("EndedAt"); // null until the session is settled
                    session.EndedAt = reader.IsDBNull(endedAtOrdinal) ? null : ParseDateTime(reader.GetString(endedAtOrdinal));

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
                    var sessionPlayer = new SessionPlayer(
                        reader.GetString(reader.GetOrdinal("PlayerId")),
                        reader.GetString(reader.GetOrdinal("SessionId")),
                        reader.GetInt32(reader.GetOrdinal("Buyin")),
                        reader.GetString(reader.GetOrdinal("SessionPlayerId"))
                    );

                    // JoinedAt, Status, CashOut and LeftAt can all be null
                    int joinedAtOrdinal = reader.GetOrdinal("JoinedAt");
                    int statusOrdinal = reader.GetOrdinal("Status");
                    int cashOutOrdinal = reader.GetOrdinal("CashOut");
                    int leftAtOrdinal = reader.GetOrdinal("LeftAt");
                    sessionPlayer.JoinedAt = reader.IsDBNull(joinedAtOrdinal) ? null : ParseDateTime(reader.GetString(joinedAtOrdinal));
                    sessionPlayer.Status = reader.IsDBNull(statusOrdinal) ? null : reader.GetString(statusOrdinal);
                    sessionPlayer.IsSettled = reader.GetBoolean(reader.GetOrdinal("IsSettled"));
                    sessionPlayer.CashOut = reader.IsDBNull(cashOutOrdinal) ? null : reader.GetInt32(cashOutOrdinal);
                    sessionPlayer.LeftAt = reader.IsDBNull(leftAtOrdinal) ? null : ParseDateTime(reader.GetString(leftAtOrdinal));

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

        // Uses the CashOut and LeftAt set on the object by sessionPlayer.SetCashedOut(...)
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

        private static DateTime ParseDateTime(string text)
        {
            return DateTime.Parse(text, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal);
        }
    }
}
