namespace BuyIn.Features.PlayerRepository
{
    using BuyIn.Data.Config;
    using BuyIn.Features.Player;
    using BuyIn.Tools.Log;

    // Every database query for players
    public static class PlayerData
    {
        public const string DbName = "BuyInPlayer.db";
        public const string TableName = "Players";

        public static Player? GetPlayerInfo(string playerId)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select PlayerFirstName, PlayerLastName, PlayerId from {TableName} where PlayerId = $playerId
                    """;
                command.Parameters.AddWithValue("$playerId", playerId);

                using var reader = command.ExecuteReader();
                if (reader.Read())
                {
                    string firstName = reader.GetString(reader.GetOrdinal("PlayerFirstName"));
                    string lastName = reader.GetString(reader.GetOrdinal("PlayerLastName"));
                    string foundPlayerId = reader.GetString(reader.GetOrdinal("PlayerId"));
                    return new Player(firstName, lastName, foundPlayerId);
                }
                Logger.Info(body: "Player not found", resource: nameof(PlayerData), attributes: new() { ["playerId"] = playerId });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to read player", resource: nameof(PlayerData), attributes: new() { ["playerId"] = playerId, ["tableName"] = TableName }, exception: exception);
                throw;
            }
        }

        public static bool PlayerExists(string playerId)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    select PlayerId from {TableName} where PlayerId = $playerId
                    """;
                command.Parameters.AddWithValue("$playerId", playerId);

                if (command.ExecuteScalar() is not null)
                {
                    return true;
                }
                Logger.Info(body: "Player not found", resource: nameof(PlayerData), attributes: new() { ["playerId"] = playerId });
                return false;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to read player", resource: nameof(PlayerData), attributes: new() { ["playerId"] = playerId, ["tableName"] = TableName }, exception: exception);
                throw;
            }
        }

        public static Player? SavePlayer(Player player)
        {
            try
            {
                using var connection = Setup.CreateConnection(DbName);
                using var command = connection.CreateCommand();
                command.CommandText = $"""
                    insert into {TableName}(PlayerId, PlayerFirstName, PlayerLastName)
                    values($PlayerId, $PlayerFirstName, $PlayerLastName)
                    """;
                command.Parameters.AddWithValue("$PlayerId", player.PlayerId);
                command.Parameters.AddWithValue("$PlayerFirstName", player.PlayerFirstName);
                command.Parameters.AddWithValue("$PlayerLastName", player.PlayerLastName);

                int rowCount = command.ExecuteNonQuery();
                if (rowCount == 1)
                {
                    Logger.Info(body: "Player saved", resource: nameof(PlayerData), attributes: new() { ["playerId"] = player.PlayerId });
                    return player;
                }
                Logger.Warn(body: "Player insert didn't write a row", resource: nameof(PlayerData), attributes: new() { ["playerId"] = player.PlayerId, ["rowCount"] = rowCount });
                return null;
            }
            catch (Exception exception)
            {
                Logger.Error(body: "Failed to save player", resource: nameof(PlayerData), attributes: new() { ["playerId"] = player.PlayerId, ["tableName"] = TableName }, exception: exception);
                throw;
            }
        }
    }
}
