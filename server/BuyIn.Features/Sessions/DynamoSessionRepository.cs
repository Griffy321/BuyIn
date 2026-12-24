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

        public static async Task<List<SessionPlayer>> GetActiveSessionPlayersAsync(string sessionId, CancellationToken cancellationToken = default)
        {
            try
            {
                QueryRequest request = new QueryRequest
                {
                    TableName = DynamoDBSetup.SessionPlayerTable,
                    KeyConditionExpression = "SessionId = :sessionId",
                    ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                    {
                        [":sessionId"] = new AttributeValue{S = sessionId},
                        [":false"] = new AttributeValue{BOOL = false}
                    },
                    FilterExpression = "IsSettled = :false"
                };

                QueryResponse response = await DynamoDBSetup.Client.QueryAsync(request, cancellationToken);
                var activeSessionPlayers = new List<SessionPlayer>();
                if (response.Items == null || response.Items.Count == 0)
                {
                    Logger.Info(body: "No active players in this session", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId });
                    return activeSessionPlayers;
                }
                foreach (var item in response.Items)
                {
                    activeSessionPlayers.Add(SessionPlayerFromItem(item));
                }
                Logger.Info(body: "Active session players loaded", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId, ["playerCount"] = activeSessionPlayers.Count });
                return activeSessionPlayers;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to load active session players", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId, ["tableName"] = DynamoDBSetup.SessionPlayerTable }, exception: exception);
                throw;
            }
        }

        public static async Task<List<SessionPlayer>> GetAllSessionPlayersAsync(string sessionId, CancellationToken cancellationToken = default)
        {
            try
            {
                QueryRequest request = new QueryRequest
                {
                    TableName = DynamoDBSetup.SessionPlayerTable,
                    KeyConditionExpression = "SessionId = :sessionId",
                    ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                    {
                        [":sessionId"] = new AttributeValue{S = sessionId}
                    }
                };

                QueryResponse response = await DynamoDBSetup.Client.QueryAsync(request, cancellationToken);
                var sessionPlayers = new List<SessionPlayer>();
                if (response.Items == null || response.Items.Count == 0)
                {
                    Logger.Info(body: "No players in this session", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId });
                    return sessionPlayers;
                }
                foreach (var item in response.Items)
                {
                    sessionPlayers.Add(SessionPlayerFromItem(item));
                }
                Logger.Info(body: "Session players loaded", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId, ["playerCount"] = sessionPlayers.Count });
                return sessionPlayers;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to load session players", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = sessionId, ["tableName"] = DynamoDBSetup.SessionPlayerTable }, exception: exception);
                throw;
            }
        }

        public static async Task<bool> PlayerCurrentlyInSessionAsync(string playerId, CancellationToken cancellationToken = default)
        {
            try
            {
                QueryRequest request = new QueryRequest
                {
                    TableName = DynamoDBSetup.SessionPlayerTable,
                    IndexName = DynamoDBSetup.SessionPlayerByPlayerIndex,
                    KeyConditionExpression = "PlayerId = :playerId",
                    ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                    {
                        [":playerId"] = new AttributeValue{ S = playerId},
                        [":false"] = new AttributeValue{ BOOL = false }
                    },
                    FilterExpression = "attribute_not_exists(LeftAt) OR IsSettled = :false"
                };

                QueryResponse response = await DynamoDBSetup.Client.QueryAsync(request, cancellationToken);

                if (response.Items == null || response.Items.Count == 0)
                {
                    Logger.Info(body: "Player is not in an active session", resource: nameof(DynamoSessionData), attributes: new() { ["playerId"] = playerId });
                    return false;
                }
                if (response.Items.Count > 0)
                {
                    Logger.Info(body: "Player is in an active session", resource: nameof(DynamoSessionData), attributes: new() { ["playerId"] = playerId });
                    return true;
                }
                Logger.Info(body: "Player is not in an active session", resource: nameof(DynamoSessionData), attributes: new() { ["playerId"] = playerId });
                return false;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to check if player is in an active session", resource: nameof(DynamoSessionData), attributes: new() { ["playerId"] = playerId, ["tableName"] = DynamoDBSetup.SessionPlayerTable }, exception: exception);
                throw;
            }
        }

        public static async Task<Session?> SaveSessionAsync(Session session, CancellationToken cancellationToken = default)
        {
            try
            {
                PutItemRequest request = new PutItemRequest
                {
                    TableName = DynamoDBSetup.SessionTable,
                    Item = SessionToItem(session),
                    ConditionExpression = "attribute_not_exists(SessionId)"
                };
                await DynamoDBSetup.Client.PutItemAsync(request, cancellationToken);
                Logger.Info(body: "Session saved", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId });
                return session;
            }
            catch (ConditionalCheckFailedException)
            {
                Logger.Warn(body: "Session already exists, nothing saved", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to save session", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId, ["tableName"] = DynamoDBSetup.SessionTable }, exception: exception);
                throw new Exception("Failed to make the write", exception);
            }
        }

        public static async Task<SessionPlayer?> SaveSessionPlayerAsync(SessionPlayer sessionPlayer, CancellationToken cancellationToken = default)
        {
            try
            {
                PutItemRequest request = new PutItemRequest
                {
                    TableName = DynamoDBSetup.SessionPlayerTable,
                    Item = SessionPlayerToItem(sessionPlayer),
                    ConditionExpression = "attribute_not_exists(SessionPlayerId)"
                };
                await DynamoDBSetup.Client.PutItemAsync(request, cancellationToken);
                Logger.Info(body: "Session player saved", resource: nameof(DynamoSessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId });
                return sessionPlayer;
            }
            catch (ConditionalCheckFailedException)
            {
                Logger.Warn(body: "Session player already exists, nothing saved", resource: nameof(DynamoSessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to save session player", resource: nameof(DynamoSessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["tableName"] = DynamoDBSetup.SessionPlayerTable }, exception: exception);
                throw new Exception("Failed to make the write", exception);
            }
        }

        public static async Task<Session?> SettleSessionAsync(Session session, List<SessionPlayer> sessionPlayers, CancellationToken cancellationToken = default)
        {
            if (session.EndedAt is null)
            {
                Logger.Warn(body: "Tried to save a session that hasn't been settled", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId });
                return null;
            }

            // DynamoDB can't SET a value to null, so every player needs a CashOut and LeftAt before we build the writes
            foreach (SessionPlayer sessionPlayer in sessionPlayers)
            {
                if (sessionPlayer.CashOut is null || sessionPlayer.LeftAt is null)
                {
                    Logger.Warn(body: "Tried to settle a session player who hasn't cashed out", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId, ["sessionPlayerId"] = sessionPlayer.SessionPlayerId });
                    return null;
                }
            }

            try
            {
                var transactItems = new List<TransactWriteItem>();
                // One update per player. The condition is the old "and IsSettled = 0"
                foreach (SessionPlayer sessionPlayer in sessionPlayers)
                {
                    transactItems.Add(new TransactWriteItem
                    {
                        Update = new Update
                        {
                            TableName = DynamoDBSetup.SessionPlayerTable,
                            Key = new Dictionary<string, AttributeValue>
                            {
                                ["SessionId"] = new AttributeValue{S = sessionPlayer.SessionId},
                                ["SessionPlayerId"] = new AttributeValue{S = sessionPlayer.SessionPlayerId}
                            },
                            UpdateExpression = "SET IsSettled = :true, CashOut = :cashOut, LeftAt = :leftAt",
                            ConditionExpression = "IsSettled = :false",
                            ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                            {
                                [":true"] = new AttributeValue{BOOL = true},
                                [":false"] = new AttributeValue{BOOL = false},
                                [":cashOut"] = new AttributeValue{N = sessionPlayer.CashOut!.Value.ToString()},
                                [":leftAt"] = new AttributeValue{S = sessionPlayer.LeftAt!.Value.ToString("o")}
                            }
                        }
                    });
                }

                // And one update for the session itself
                transactItems.Add(new TransactWriteItem
                {
                    Update = new Update
                    {
                        TableName = DynamoDBSetup.SessionTable,
                        Key = new Dictionary<string, AttributeValue>
                        {
                            ["SessionId"] = new AttributeValue{S = session.SessionId}
                        },
                        UpdateExpression = "SET IsSettled = :true, EndedAt = :endedAt",
                        ConditionExpression = "IsSettled = :false",
                        ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                        {
                            [":true"] = new AttributeValue{BOOL = true},
                            [":false"] = new AttributeValue{BOOL = false},
                            [":endedAt"] = new AttributeValue{S = session.EndedAt.Value.ToString("o")}
                        }
                    }
                });

                TransactWriteItemsRequest request = new TransactWriteItemsRequest
                {
                    TransactItems = transactItems
                };
                await DynamoDBSetup.Client.TransactWriteItemsAsync(request, cancellationToken);
                Logger.Info(body: "Session settled", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId, ["playerCount"] = sessionPlayers.Count });
                return session;
            }
            catch (TransactionCanceledException exception)
            {
                // CancellationReasons has one entry per write, in the same order as transactItems.
                // "ConditionalCheckFailed" means that row was already settled (or doesn't exist).
                bool alreadySettled = exception.CancellationReasons?.Any(reason => reason.Code == "ConditionalCheckFailed") == true;
                if (!alreadySettled)
                {
                    Logger.Error(body: "Failed to settle session", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId }, exception: exception);
                    throw;
                }
                Logger.Warn(body: "Session or a session player was already settled, nothing saved", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to settle session", resource: nameof(DynamoSessionData), attributes: new() { ["sessionId"] = session.SessionId }, exception: exception);
                throw;
            }
        }

        public static async Task<SessionPlayer?> EndSessionPlayerAsync(SessionPlayer sessionPlayer, CancellationToken cancellationToken = default)
        {
            if (sessionPlayer.LeftAt is null || sessionPlayer.CashOut is null)
            {
                Logger.Warn(body: "Tried to end a session player who hasn't cashed out", resource: nameof(DynamoSessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId });
                return null;
            }

            try
            {
                UpdateItemRequest request = new UpdateItemRequest
                {
                    TableName = DynamoDBSetup.SessionPlayerTable,
                    Key = new Dictionary<string, AttributeValue>
                    {
                        ["SessionId"] = new AttributeValue{S = sessionPlayer.SessionId},
                        ["SessionPlayerId"] = new AttributeValue{S = sessionPlayer.SessionPlayerId}
                    },
                    UpdateExpression = "SET IsSettled = :true, CashOut = :cashOut, LeftAt = :leftAt",
                    ConditionExpression = "IsSettled = :false",
                    ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                    {
                        [":true"] = new AttributeValue{BOOL = true},
                        [":false"] = new AttributeValue{BOOL = false},
                        [":cashOut"] = new AttributeValue{N = sessionPlayer.CashOut.Value.ToString()},
                        [":leftAt"] = new AttributeValue{S = sessionPlayer.LeftAt.Value.ToString("o")}
                    }
                };
                await DynamoDBSetup.Client.UpdateItemAsync(request, cancellationToken);
                Logger.Info(body: "Session player ended", resource: nameof(DynamoSessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["sessionId"] = sessionPlayer.SessionId, ["cashOut"] = sessionPlayer.CashOut });
                return sessionPlayer;
            }
            catch (ConditionalCheckFailedException)
            {
                Logger.Warn(body: "No active session player to end", resource: nameof(DynamoSessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["sessionId"] = sessionPlayer.SessionId });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to end session player", resource: nameof(DynamoSessionData), attributes: new() { ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["tableName"] = DynamoDBSetup.SessionPlayerTable }, exception: exception);
                throw;
            }
        }

        private static Dictionary<string, AttributeValue> SessionToItem(Session session)
        {
            var item = new Dictionary<string, AttributeValue>();
            item["SessionId"] = new AttributeValue{S = session.SessionId};
            item["HostPlayerId"] = new AttributeValue{S = session.HostPlayerId};
            item["InitializedAt"] = new AttributeValue{S = session.InitializedAt.ToString("o")};
            item["IsSettled"] = new AttributeValue{BOOL = session.IsSettled};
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
