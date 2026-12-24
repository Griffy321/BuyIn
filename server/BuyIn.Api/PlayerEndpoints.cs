namespace BuyIn.Api.Players
{
    using BuyIn.Api.Requests;
    using BuyIn.Features.Player;
    using BuyIn.Features.DynamoPlayerRepository;

    public static class PlayerEndpoints
    {
        public static void MapPlayerEndpoints(this WebApplication app)
        {
            app.MapPost("/players", async (CreatePlayerRequest request, CancellationToken cancellationToken) =>
            {
                if (String.IsNullOrWhiteSpace(request.FirstName) || String.IsNullOrWhiteSpace(request.LastName))
                {
                    return Results.Problem(detail: "Please provide both first and last name", statusCode: StatusCodes.Status400BadRequest);
                }
                try
                {
                    var player = new Player(request.FirstName, request.LastName);
                    if (await DynamoPlayerData.SavePlayerAsync(player, cancellationToken) is not null)
                    {
                        return Results.Ok(new CreatePlayerResponse(player.PlayerId));
                    }
                }
                catch
                {
                }
                return Results.Problem(detail: "Couldn't save the player", statusCode: StatusCodes.Status500InternalServerError);
            });

            app.MapGet("/players/{playerId}", async (string playerId, CancellationToken cancellationToken) =>
            {
                try
                {
                    var data = await DynamoPlayerData.GetPlayerInfoAsync(playerId, cancellationToken);
                    if (data is not null)
                    {
                        return Results.Ok(new PlayerResponse(data.PlayerId, data.PlayerFirstName, data.PlayerLastName));
                    }
                    else
                    {
                        return Results.Problem(
                            detail: $"No player with id {playerId}.",
                            statusCode: StatusCodes.Status404NotFound,
                            title: "Player not found"
                        );
                    }
                }
                catch
                {
                    return Results.Problem(
                        detail: "Failed to read the player.",
                        statusCode: StatusCodes.Status500InternalServerError,
                        title: "Server error"
                    );
                }
            });
        }
    }
}
