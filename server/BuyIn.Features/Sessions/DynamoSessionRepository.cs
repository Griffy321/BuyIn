namespace BuyIn.Features.DynamoSessionRepository
{

    using Amazon.DynamoDBv2.Model;
    using BuyIn.Data.DynamoConfig;
    using BuyIn.Features.Session;
    using BuyIn.Features.SessionPlayer;
    using BuyIn.Features.DynamoPlayerRepository;
    using BuyIn.Tools.Log;
    using System.Globalization;

    public static class DynamoSessionData
    {

        public static bool Holder()
        {
            try
            {
                
            }
            catch (Exception exception)
            {
                
            }
            return true;
        }

        public static async Task<bool> SessionExistsAsync(string sessionId, CancellationToken cancellationToken = default)
        {
            try
            {
                GetItemRequest request = new GetItemRequest
                {
                    TableName = DynamoDBSetup.SessionTable,
                    Key = new Dictionary<string, AttributeValue>
                    {
                        ["SessionId"] = new AttributeValue{S = sessionId}
                    },
                    ConsistentRead = true
                };

                GetItemResponse response = await DynamoDBSetup.Client.GetItemAsync(request, cancellationToken);
                if (response.Item == null || response.Item.Count == 0)
                {
                    Logger.Info(body: "Session not found", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId });
                    return false;
                }
                if (response.Item["IsSettled"].BOOL == true)
                {
                    Logger.Info(body: "Session is already settled", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId });
                    return false;
                }
                Logger.Info(body: "Session is active", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId });
                return true;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to check if session is active", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId, ["tableName"] = DynamoDBSetup.SessionTable }, exception: exception);
                throw;
            }
        }

        public static async Task<Session?> GetSessionInfoAsync(string sessionId, CancellationToken cancellationToken = default)
        {
            try
            {
                GetItemRequest request = new GetItemRequest
                {
                    TableName = DynamoDBSetup.SessionTable,
                    Key = new Dictionary<string, AttributeValue>
                    {
                        ["SessionId"] = new AttributeValue{S = sessionId}
                    },
                    ConsistentRead = true
                };

                GetItemResponse response = await DynamoDBSetup.Client.GetItemAsync(request, cancellationToken);
                if (response.Item == null || response.Item.Count == 0)
                {
                    Logger.Info(body: "Session not found", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId });
                    return null;
                }
                Session session = SessionFromItem(response.Item);
                Logger.Info(body: "Session loaded", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId });
                return session;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to load session", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId, ["tableName"] = DynamoDBSetup.SessionTable }, exception: exception);
                throw new ArgumentException("Failed to load session.");
            }
        }

        /// <summary>
        /// Every player in the session who hasn't been settled yet. Replaces SessionData.GetActiveSessionPlayers.
        /// </summary>
        /// <remarks>
        /// SDK: Client.QueryAsync on the session player table.
        /// KeyConditionExpression = "SessionId = :sessionId", with ":sessionId" in ExpressionAttributeValues.
        /// To skip settled players, add FilterExpression = "IsSettled = :false" (and ":false" -> BOOL false).
        /// Turn each item in response.Items into a SessionPlayer with FromSessionPlayerItem.
        /// A Query returns at most 1 MB per call; a poker night is far smaller, so one call is enough.
        /// </remarks>
        /// <param name="sessionId">The session whose players to load.</param>
        /// <returns>The active players. An empty list if there are none.</returns>
        // TODO: GetActiveSessionPlayersAsync(string sessionId), returns Task<List<SessionPlayer>>
        public static async Task<List<SessionPlayer>> GetActiveSessionPlayersAsync(string sessionId)
        {
            
        }

        /// <summary>
        /// Every player in the session, settled or not. Replaces SessionData.GetAllSessionPlayers.
        /// </summary>
        /// <remarks>
        /// SDK: the same QueryAsync as GetActiveSessionPlayersAsync, without the FilterExpression.
        /// </remarks>
        /// <param name="sessionId">The session whose players to load.</param>
        /// <returns>All of the session's players. An empty list if there are none.</returns>
        // TODO: GetAllSessionPlayersAsync(string sessionId), returns Task<List<SessionPlayer>>
        public static async Task<List<SessionPlayer>> GetAllSessionPlayersAsync(string sessionId)
        {
            
        }

        /// <summary>
        /// Checks whether a player is in a game right now, in any session. Replaces SessionData.PlayerCurrentlyInSession.
        /// </summary>
        /// <remarks>
        /// SDK: Client.QueryAsync on the session player table with IndexName = DynamoDBSetup.SessionPlayerByPlayerIndex.
        /// KeyConditionExpression = "PlayerId = :playerId". That finds every session row for the player.
        /// Then keep only the active ones. The old SQL used "(LeftAt is null or IsSettled = 0)": in DynamoDB,
        /// "LeftAt is null" is attribute_not_exists(LeftAt), so something like
        /// FilterExpression = "attribute_not_exists(LeftAt) OR IsSettled = :false".
        /// </remarks>
        /// <param name="playerId">The player to check.</param>
        /// <returns>True if the player has an active row in any session.</returns>
        // TODO: PlayerCurrentlyInSessionAsync(string playerId), returns Task<bool>
        public static async Task<bool> PlayerCurrentlyInSessionAsync(string playerId)
        {
            
        }

        /// <summary>
        /// Saves a new session. Replaces SessionData.SaveSession.
        /// </summary>
        /// <remarks>
        /// SDK: Client.PutItemAsync on the session table.
        /// Item: SessionId, HostPlayerId, InitializedAt, and IsSettled = false. Leave EndedAt out.
        /// The old code didn't write IsSettled because SQLite gave it a default. DynamoDB has no defaults,
        /// so write it here, or SessionExistsAsync won't find IsSettled to check.
        /// ConditionExpression = "attribute_not_exists(SessionId)" so an existing session is never overwritten.
        /// </remarks>
        /// <param name="session">The session to save.</param>
        /// <returns>The saved session, or null if a session with that id already exists.</returns>
        // TODO: SaveSessionAsync(Session session), returns Task<Session?>
        public static async Task<Session?> SaveSessionAsync(Session session)
        {
            
        }

        /// <summary>
        /// Saves a player joining a session. Replaces SessionData.SaveSessionPlayer.
        /// </summary>
        /// <remarks>
        /// SDK: Client.PutItemAsync on the session player table, with ToSessionPlayerItem for the Item.
        /// Write IsSettled = false for the same reason as in SaveSessionAsync.
        /// ConditionExpression = "attribute_not_exists(SessionPlayerId)".
        /// </remarks>
        /// <param name="sessionPlayer">The session player to save.</param>
        /// <returns>The saved session player, or null if one with that id already exists.</returns>
        // TODO: SaveSessionPlayerAsync(SessionPlayer sessionPlayer), returns Task<SessionPlayer?>
        public static async Task<SessionPlayer?> SaveSessionPlayerAsync(SessionPlayer sessionPlayer)
        {
            
        }

        /// <summary>
        /// Saves a settled session and every player's cash-out, all or nothing. Replaces SessionData.SettleSession.
        /// </summary>
        /// <remarks>
        /// SDK: Client.TransactWriteItemsAsync. It does the job of the SQLite transaction: if any part fails,
        /// nothing is saved.
        /// TransactItems is a list with one TransactWriteItem per write, each holding an Update:
        ///   - one per player: Key = SessionId + SessionPlayerId,
        ///     UpdateExpression = "SET IsSettled = :true, CashOut = :cashOut, LeftAt = :leftAt",
        ///     ConditionExpression = "IsSettled = :false" (same as the old "and IsSettled = 0")
        ///   - one for the session: Key = SessionId, "SET IsSettled = :true, EndedAt = :endedAt",
        ///     with the same condition
        /// If any condition fails, the SDK throws TransactionCanceledException and nothing is written.
        /// Limit: 100 writes per transaction, far more than a poker table needs.
        /// Keep the "EndedAt is null" check at the top, as in SettleSession.
        /// </remarks>
        /// <param name="session">The session, already settled in memory by session.SettleSession(...).</param>
        /// <param name="sessionPlayers">The players being settled, each with CashOut and LeftAt set.</param>
        /// <returns>The session, or null if it or any player was already settled.</returns>
        // TODO: SettleSessionAsync(Session session, List<SessionPlayer> sessionPlayers), returns Task<Session?>
        public static async Task<Session?> SettleSessionAsync(Session session, List<SessionPlayer> sessionPlayers)
        {
            
        }

        /// <summary>
        /// Saves one player's cash-out. Replaces SessionData.EndSessionPlayer.
        /// No endpoint uses it yet: you'll need it for "cash out a single player" (the other objective in tasks.md).
        /// </summary>
        /// <remarks>
        /// SDK: Client.UpdateItemAsync on the session player table. Key = SessionId + SessionPlayerId, so you
        /// need both ids; the old SQL only used SessionPlayerId.
        /// UpdateExpression and ConditionExpression are the same as one player's update in SettleSessionAsync.
        /// Keep the "LeftAt is null" check at the top, as in EndSessionPlayer.
        /// </remarks>
        /// <param name="sessionPlayer">The session player, with CashOut and LeftAt set.</param>
        /// <returns>The session player, or null if they were already settled.</returns>
        // TODO: EndSessionPlayerAsync(SessionPlayer sessionPlayer), returns Task<SessionPlayer?>
        public static async Task<SessionPlayer?> EndSessionPlayerAsync(SessionPlayer sessionPlayer)
        {
            
        }

        private static Dictionary<string, AttributeValue> SessionToItem(Session session)
        {
            var item = new Dictionary<string, AttributeValue>();
            item["SessionId"] = new AttributeValue{S = session.SessionId};
            item["HostPlayerId"] = new AttributeValue{S = session.HostPlayerId};
            item["InitializedAt"] = new AttributeValue{S = session.InitializedAt.ToString("o")};
            item["IsSettled"] = new AttributeValue{BOOL = session.IsSettled};
            // No nulls in DynamoDB, EndedAt is left out until the session is settled
            if (session.EndedAt is not null)
            {
                item["EndedAt"] = new AttributeValue{S = session.EndedAt.Value.ToString("o")};
            }

            return item;
        }

        private static Session SessionFromItem(Dictionary<string, AttributeValue> item)
        {
            Session session = new Session
            (
                item["HostPlayerId"].S,
                item["SessionId"].S
            );
            session.InitializedAt = item.TryGetValue("InitializedAt", out AttributeValue? InitializedAtValue) ? DateTime.Parse(InitializedAtValue.S, null, DateTimeStyles.RoundtripKind) : DateTime.UtcNow; //#~#~ I Know this is not ideal... probably gonna bite me at some point
            session.IsSettled = item.TryGetValue("IsSettled", out AttributeValue? IsSettledValue) ? IsSettledValue.BOOL == true : false;
            session.EndedAt = item.TryGetValue("EndedAt", out AttributeValue? EndedAtValue) ? DateTime.Parse(EndedAtValue.S, null, DateTimeStyles.RoundtripKind) : null;
            return session;
        }

        private static Dictionary<string, AttributeValue> SessionPlayerToItem(SessionPlayer sessionPlayer)
        {
            var item = new Dictionary<string, AttributeValue>();
            item["SessionId"] = new AttributeValue{S = sessionPlayer.SessionId};
            item["SessionPlayerId"] = new AttributeValue{S = sessionPlayer.SessionPlayerId};
            item["PlayerId"] = new AttributeValue{S = sessionPlayer.PlayerId};
            item["Buyin"] = new AttributeValue{N = sessionPlayer.Buyin.ToString()};
            item["IsSettled"] = new AttributeValue{BOOL = sessionPlayer.IsSettled};
            // each of these is only added once it has a value - no nulls in db
            if (sessionPlayer.JoinedAt is not null)
            {
                item["JoinedAt"] = new AttributeValue{S = sessionPlayer.JoinedAt.Value.ToString("o")};
            }
            if (sessionPlayer.Status is not null)
            {
                item["Status"] = new AttributeValue{S = sessionPlayer.Status};
            }
            if (sessionPlayer.CashOut is not null)
            {
                item["CashOut"] = new AttributeValue{N = sessionPlayer.CashOut.Value.ToString()};
            }
            if (sessionPlayer.LeftAt is not null)
            {
                item["LeftAt"] = new AttributeValue{S = sessionPlayer.LeftAt.Value.ToString("o")};
            }

            return item;
        }

        private static SessionPlayer SessionPlayerFromItem(Dictionary<string, AttributeValue> item)
        {
            SessionPlayer sessionPlayer = new SessionPlayer
            (
                item["PlayerId"].S,
                item["SessionId"].S,
                int.Parse(item["Buyin"].N),
                item["SessionPlayerId"].S
            );
            sessionPlayer.JoinedAt = item.TryGetValue("JoinedAt", out AttributeValue? JoinedAtValue) ? DateTime.Parse(JoinedAtValue.S, null, DateTimeStyles.RoundtripKind) : null;
            sessionPlayer.Status = item.TryGetValue("Status", out AttributeValue? StatusValue) ? StatusValue.S : null;
            sessionPlayer.IsSettled = item.TryGetValue("IsSettled", out AttributeValue? IsSettledValue) ? IsSettledValue.BOOL == true : false;
            sessionPlayer.CashOut = item.TryGetValue("CashOut", out AttributeValue? CashOutValue) ? int.Parse(CashOutValue.N) : null;
            sessionPlayer.LeftAt = item.TryGetValue("LeftAt", out AttributeValue? LeftAtValue) ? DateTime.Parse(LeftAtValue.S, null, DateTimeStyles.RoundtripKind) : null;
            return sessionPlayer;
        }
    }    
}
