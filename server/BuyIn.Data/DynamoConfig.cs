namespace BuyIn.Data.DynamoConfig 
{
    using BuyIn.Tools.Log;
    using Amazon.DynamoDBv2;

    // Everything to do with connecting to the dynamo db 
    public static class DynamoDBSetup
    {
        public static readonly AmazonDynamoDBClient Client = new AmazonDynamoDBClient();
        public static string PlayerTable
        {
            get 
            {
                string? value = Environment.GetEnvironmentVariable("PLAYERS_TABLE");
                if (string.IsNullOrEmpty(value))
                {
                    Logger.Error(body: "Environment variable is not set", resource: nameof(DynamoDBSetup), attributes: new() { ["variableName"] = "PLAYERS_TABLE" });
                    throw new InvalidOperationException("PLAYERS_TABLE environment variable is not set");
                }
                return value;
            }
        }
        public static string SessionTable
        {
            get
            {
                string? value = Environment.GetEnvironmentVariable("SESSIONS_TABLE");
                if (string.IsNullOrEmpty(value))
                {
                    Logger.Error(body: "Environment variable is not set", resource: nameof(DynamoDBSetup), attributes: new() { ["variableName"] = "SESSIONS_TABLE" });
                    throw new InvalidOperationException("SESSIONS_TABLE environment variable is not set");
                }
                return value;
            }
        }
        public static string SessionPlayerTable
        {
            get
            {
                string? value = Environment.GetEnvironmentVariable("SESSION_PLAYERS_TABLE");
                if (string.IsNullOrEmpty(value))
                {
                    Logger.Error(body: "Environment variable is not set", resource: nameof(DynamoDBSetup), attributes: new() { ["variableName"] = "SESSION_PLAYERS_TABLE" });
                    throw new InvalidOperationException("SESSION_PLAYERS_TABLE environment variable is not set");
                }
                return value;
            }
        }
        public static string SessionPlayerByPlayerIndex
        {
            get
            {
                string? value = Environment.GetEnvironmentVariable("SESSION_PLAYERS_BY_PLAYER_INDEX");
                if (string.IsNullOrEmpty(value))
                {
                    Logger.Error(body: "Environment variable is not set", resource: nameof(DynamoDBSetup), attributes: new() { ["variableName"] = "SESSION_PLAYERS_BY_PLAYER_INDEX" });
                    throw new InvalidOperationException("SESSION_PLAYERS_BY_PLAYER_INDEX environment variable is not set");
                }
                return value;
            }
        }
    }
}