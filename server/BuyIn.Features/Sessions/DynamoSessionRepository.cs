namespace BuyIn.Features.SessionRepository
{
    using Amazon.DynamoDBv2.Model;
    using BuyIn.Data.DynamoConfig;
    using BuyIn.Features.Session;
    using BuyIn.Features.SessionPlayer;
    using BuyIn.Tools.Log;

    // Every DynamoDB query for sessions. Replaces SessionData (SessionRepository.cs) once it works.
    // "Active" still means IsSettled is false.
    //
    // Tables (see infra/template.yaml):
    //   DynamoDBSetup.SessionTable        key: SessionId
    //     attributes: SessionId (S), HostPlayerId (S), InitializedAt (S), IsSettled (BOOL), EndedAt (S)
    //   DynamoDBSetup.SessionPlayerTable  key: SessionId (partition) + SessionPlayerId (sort)
    //     attributes: SessionPlayerId (S), SessionId (S), PlayerId (S), Buyin (N), JoinedAt (S),
    //                 Status (S), IsSettled (BOOL), CashOut (N), LeftAt (S)
    //   DynamoDBSetup.SessionPlayerByPlayerIndex: an index on the session players table, keyed by PlayerId
    //
    // How values are stored:
    //   - Strings: new AttributeValue { S = ... }
    //   - Numbers: new AttributeValue { N = number.ToString() }. N is a string even though it's a number;
    //     read it back with int.Parse(item["Buyin"].N)
    //   - Bools:   new AttributeValue { BOOL = true }
    //   - Dates:   strings in the same "o" format the SQLite code used: date.ToString("o"), and
    //     DateTime.Parse(text, null, System.Globalization.DateTimeStyles.RoundtripKind) to read back
    //   - No nulls: if a value is null (EndedAt, CashOut, LeftAt, Status before they're set), leave the
    //     attribute out of the item. When reading, use item.TryGetValue(...) and treat "missing" as null.
    //
    // Conditions that fail throw ConditionalCheckFailedException (single writes) or
    // TransactionCanceledException (TransactWriteItems). Catch those, log a Warn and return null, like the
    // old "rowCount != 1" cases. Other exceptions: Logger.Error, then throw, as SessionData does.
    public static class DynamoSessionData
    {
        /// <summary>
        /// Checks whether a session exists and is still active. Replaces SessionData.SessionExists.
        /// </summary>
        /// <remarks>
        /// SDK: Client.GetItemAsync on the session table, Key = SessionId.
        /// GetItem can't filter, so load the item and check its IsSettled yourself: active means an item
        /// came back and item["IsSettled"].BOOL is false.
        /// </remarks>
        /// <param name="sessionId">The session to look for.</param>
        /// <returns>True if the session exists and isn't settled.</returns>
        public static Task<bool> SessionExistsAsync(string sessionId)
        {
            throw new NotImplementedException();
        }

        /// <summary>
        /// Loads one session (without its players). Replaces SessionData.GetSessionInfo.
        /// </summary>
        /// <remarks>
        /// SDK: Client.GetItemAsync on the session table, Key = SessionId.
        /// Build the Session the same way GetSessionInfo does: the constructor, then InitializedAt,
        /// IsSettled and EndedAt. EndedAt is missing from the item until the session is settled.
        /// </remarks>
        /// <param name="sessionId">The session to load.</param>
        /// <returns>The session, or null if there is no session with that id.</returns>
        public static Task<Session?> GetSessionInfoAsync(string sessionId)
        {
            throw new NotImplementedException();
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
        public static Task<List<SessionPlayer>> GetActiveSessionPlayersAsync(string sessionId)
        {
            throw new NotImplementedException();
        }

        /// <summary>
        /// Every player in the session, settled or not. Replaces SessionData.GetAllSessionPlayers.
        /// </summary>
        /// <remarks>
        /// SDK: the same QueryAsync as GetActiveSessionPlayersAsync, without the FilterExpression.
        /// </remarks>
        /// <param name="sessionId">The session whose players to load.</param>
        /// <returns>All of the session's players. An empty list if there are none.</returns>
        public static Task<List<SessionPlayer>> GetAllSessionPlayersAsync(string sessionId)
        {
            throw new NotImplementedException();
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
        public static Task<bool> PlayerCurrentlyInSessionAsync(string playerId)
        {
            throw new NotImplementedException();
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
        public static Task<Session?> SaveSessionAsync(Session session)
        {
            throw new NotImplementedException();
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
        public static Task<SessionPlayer?> SaveSessionPlayerAsync(SessionPlayer sessionPlayer)
        {
            throw new NotImplementedException();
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
        public static Task<Session?> SettleSessionAsync(Session session, List<SessionPlayer> sessionPlayers)
        {
            throw new NotImplementedException();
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
        public static Task<SessionPlayer?> EndSessionPlayerAsync(SessionPlayer sessionPlayer)
        {
            throw new NotImplementedException();
        }

        /// <summary>
        /// Turns a SessionPlayer into a DynamoDB item, for SaveSessionPlayerAsync.
        /// </summary>
        /// <remarks>
        /// Always add: SessionPlayerId, SessionId, PlayerId, Buyin (N), IsSettled (BOOL).
        /// Only add JoinedAt, Status, CashOut and LeftAt when they aren't null (no nulls in DynamoDB).
        /// Chips isn't stored yet; that's the chips TODO in SessionEndpoints.cs.
        /// </remarks>
        private static Dictionary<string, AttributeValue> ToSessionPlayerItem(SessionPlayer sessionPlayer)
        {
            throw new NotImplementedException();
        }

        /// <summary>
        /// Turns a DynamoDB item back into a SessionPlayer. Does the job ReadSessionPlayer did for SQLite.
        /// </summary>
        /// <remarks>
        /// Constructor first (PlayerId, SessionId, Buyin, SessionPlayerId), then the optional properties.
        /// For each optional attribute, item.TryGetValue("CashOut", out AttributeValue? cashOut) tells you
        /// whether it's there; if it isn't, leave the property null.
        /// </remarks>
        private static SessionPlayer FromSessionPlayerItem(Dictionary<string, AttributeValue> item)
        {
            throw new NotImplementedException();
        }
    }
}
