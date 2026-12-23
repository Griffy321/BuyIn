namespace BuyIn.Features.DynamoPlayerRepository
{
    using Amazon.DynamoDBv2.Model;
    using BuyIn.Data.DynamoConfig;
    using BuyIn.Features.Player;
    using BuyIn.Tools.Log;

    public static class DynamoPlayerData
    {

        public static async Task<Player?> GetPlayerInfoAsync(string playerId, CancellationToken cancellationToken = default)
        {
            try
            {
                var request = new GetItemRequest
                {
                    TableName = DynamoDBSetup.PlayerTable,
                    Key = new Dictionary<string, AttributeValue>
                    {
                        ["PlayerId"] = new AttributeValue{S = playerId}
                    },
                    ConsistentRead = true
                };

                GetItemResponse response = await DynamoDBSetup.Client.GetItemAsync(request, cancellationToken); 

                if (response.Item == null || response.Item.Count == 0)
                {
                    Logger.Info(body: "Player not found", resource: nameof(DynamoPlayerData), attributes: new() { ["playerId"] = playerId });
                    return null;
                }

                Player player = FromItem(response.Item);
                return player;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to read player", resource: nameof(DynamoPlayerData), attributes: new() { ["playerId"] = playerId, ["tableName"] = DynamoDBSetup.PlayerTable }, exception: exception);
                throw new InvalidDataException("table not found", exception);
            }
        }

        public static async Task<bool> PlayerExistsAsync(string playerId, CancellationToken cancellationToken = default)
        {
            try
            {
                var request = new GetItemRequest
                {
                    TableName = DynamoDBSetup.PlayerTable,
                    Key = new Dictionary<string, AttributeValue>
                    {
                        ["PlayerId"] = new AttributeValue{S = playerId}
                    },
                    ConsistentRead = true
                };

                GetItemResponse response = await DynamoDBSetup.Client.GetItemAsync(request, cancellationToken);

                if (response.Item != null && response.Item.Count > 0)
                {
                    return true;
                }
                Logger.Info(body: "Player not found", resource: nameof(DynamoPlayerData), attributes: new() { ["playerId"] = playerId });
                return false;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to read player", resource: nameof(DynamoPlayerData), attributes: new() { ["playerId"] = playerId, ["tableName"] = DynamoDBSetup.PlayerTable }, exception: exception);
                throw new InvalidDataException("User not fetched", exception);
            }
        }

        public static async Task<Player?> SavePlayerAsync(Player player, CancellationToken cancellationToken = default)
        {
            try
            {
                var record = ToRecord(player);
                var request = new PutItemRequest
                {
                    TableName = DynamoDBSetup.PlayerTable,
                    Item = record,
                    ConditionExpression = "attribute_not_exists(PlayerId)"
                };
                
                await DynamoDBSetup.Client.PutItemAsync(request, cancellationToken);
                Logger.Info(body: "Player saved", resource: nameof(DynamoPlayerData), attributes: new() { ["playerId"] = player.PlayerId });
                return player;
            }
            catch (ConditionalCheckFailedException)
            {
                Logger.Warn(body: "Player already exists, nothing saved", resource: nameof(DynamoPlayerData), attributes: new() { ["playerId"] = player.PlayerId });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to save player", resource: nameof(DynamoPlayerData), attributes: new() { ["playerId"] = player.PlayerId, ["tableName"] = DynamoDBSetup.PlayerTable }, exception: exception);
                throw new Exception("Failed to make the write", exception);
            }
        }

        private static Dictionary<string, AttributeValue> ToRecord(Player player)
        {
            Dictionary<string, AttributeValue> record = new Dictionary<string, AttributeValue>
            {
                { "PlayerId", new AttributeValue { S = player.PlayerId } },
                { "PlayerFirstName", new AttributeValue { S = player.PlayerFirstName } },
                { "PlayerLastName", new AttributeValue { S = player.PlayerLastName } }
            };

            return record;
        }

        private static Player FromItem(Dictionary<string, AttributeValue> item)
        {
            var playerId = item["PlayerId"].S;
            var firstName = item["PlayerFirstName"].S;
            var lastName = item["PlayerLastName"].S;
            
            return new Player(firstName, lastName, playerId);
        }

    }
}
