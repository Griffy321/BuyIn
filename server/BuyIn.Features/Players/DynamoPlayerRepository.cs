namespace BuyIn.Features.PlayerRepository
{
    using Amazon.DynamoDBv2.Model;
    using BuyIn.Data.DynamoConfig;
    using BuyIn.Features.Player;
    using BuyIn.Tools.Log;

    // Every DynamoDB query for players. Replaces PlayerData (PlayerRepository.cs) once it works.
    //
    // The table: DynamoDBSetup.PlayerTable. Key: PlayerId (string).
    // Each player is one item: PlayerId, PlayerFirstName, PlayerLastName, all stored as strings (S).
    //
    // Every SDK call is async, so each method here returns a Task. When you write a body,
    // add `async` to the method and `await` the SDK call.
    public static class DynamoPlayerData
    {
        /// <summary>
        /// Loads one player by their id. Replaces PlayerData.GetPlayerInfo.
        /// </summary>
        /// <remarks>
        /// SDK: Client.GetItemAsync with a GetItemRequest (TableName, Key).
        /// The Key is a dictionary with one entry: "PlayerId" -> an AttributeValue holding the id as a string.
        /// If nothing matches, the response's Item is empty (check IsItemSet or Item.Count), not an exception.
        /// </remarks>
        /// <param name="playerId">The player to load.</param>
        /// <returns>The player, or null if there is no player with that id.</returns>
        public static Task<Player?> GetPlayerInfoAsync(string playerId)
        {
            throw new NotImplementedException();
        }

        /// <summary>
        /// Checks whether a player exists. Replaces PlayerData.PlayerExists.
        /// </summary>
        /// <remarks>
        /// SDK: the same GetItemAsync call as GetPlayerInfoAsync. You only need to know whether an item came back.
        /// Optional: set ProjectionExpression = "PlayerId" so DynamoDB only sends back the key.
        /// Or call GetPlayerInfoAsync and check for null: shorter, and just as cheap for a table this small.
        /// </remarks>
        /// <param name="playerId">The player to look for.</param>
        /// <returns>True if the player exists.</returns>
        public static Task<bool> PlayerExistsAsync(string playerId)
        {
            throw new NotImplementedException();
        }

        /// <summary>
        /// Saves a new player. Replaces PlayerData.SavePlayer.
        /// </summary>
        /// <remarks>
        /// SDK: Client.PutItemAsync with a PutItemRequest (TableName, Item, ConditionExpression).
        /// PutItem overwrites an existing item with the same key, unlike a SQL insert. To stop that, set
        /// ConditionExpression = "attribute_not_exists(PlayerId)": the save then only happens if the id is new.
        /// If the condition fails, the SDK throws ConditionalCheckFailedException. Catch that one,
        /// log a Warn and return null, like the old "insert didn't write a row" case. Let other exceptions
        /// reach the general catch (Logger.Error, then throw), as PlayerData does.
        /// </remarks>
        /// <param name="player">The player to save.</param>
        /// <returns>The saved player, or null if a player with that id already exists.</returns>
        public static Task<Player?> SavePlayerAsync(Player player)
        {
            throw new NotImplementedException();
        }

        /// <summary>
        /// Turns a Player into a DynamoDB item, for SavePlayerAsync.
        /// </summary>
        /// <remarks>
        /// Each property becomes one entry: the attribute name -> new AttributeValue { S = the value }.
        /// </remarks>
        private static Dictionary<string, AttributeValue> ToItem(Player player)
        {
            throw new NotImplementedException();
        }

        /// <summary>
        /// Turns a DynamoDB item back into a Player, for GetPlayerInfoAsync. Does the job the
        /// SqliteDataReader code did in PlayerData.
        /// </summary>
        /// <remarks>
        /// Read each string with item["AttributeName"].S, then call the Player constructor.
        /// </remarks>
        private static Player FromItem(Dictionary<string, AttributeValue> item)
        {
            throw new NotImplementedException();
        }
    }
}
