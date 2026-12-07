namespace BuyIn.Api.Sessions
{
    using BuyIn.Api.Requests;
    using BuyIn.Features.PlayerRepository;
    using BuyIn.Features.Session;
    using BuyIn.Features.SessionPlayer;
    using BuyIn.Features.SessionRepository;

    // #~#~ TODO: leave session / cash out, cashing out one player, and cashing out a whole session
    public static class SessionEndpoints
    {
        public static void MapSessionEndpoints(this WebApplication app)
        {
            // Makes a new session with the player as host and saves both
            app.MapPost("/sessions", (CreateSessionRequest request) =>
            {
                if (request.Buyin <= 0)
                {
                    return Results.Problem(detail: "Buy-in must be more than 0", statusCode: StatusCodes.Status400BadRequest);
                }
                try
                {
                    if (!PlayerData.PlayerExists(request.PlayerId))
                    {
                        return Results.Problem(detail: $"No player with ID {request.PlayerId}", statusCode: StatusCodes.Status404NotFound);
                    }
                    if (SessionData.PlayerCurrentlyInSession(request.PlayerId))
                    {
                        return Results.Problem(detail: $"Player {request.PlayerId} is already in an active session", statusCode: StatusCodes.Status409Conflict);
                    }

                    var session = new Session(request.PlayerId);
                    var sessionPlayer = new SessionPlayer(request.PlayerId, session.SessionId, request.Buyin);
                    if (!session.AddHost(sessionPlayer))
                    {
                        return Results.Problem(detail: "Couldn't add the host", statusCode: StatusCodes.Status500InternalServerError);
                    }

                    if (SessionData.SaveSession(session) is not null && SessionData.SaveSessionPlayer(sessionPlayer) is not null)
                    {
                        return Results.Ok(new SessionPlayerResponse(session.SessionId, sessionPlayer.SessionPlayerId));
                    }
                    return Results.Problem(detail: "Couldn't save the session", statusCode: StatusCodes.Status500InternalServerError);
                }
                catch
                {
                    return Results.Problem(detail: "Internal server error", statusCode: StatusCodes.Status500InternalServerError);
                }
            });

            // Adds a player to an existing session
            app.MapPost("/sessions/{sessionId}/players", (string sessionId, CreateSessionPlayerRequest request) =>
            {
                if (request.Buyin <= 0)
                {
                    return Results.Problem(detail: "Buy-in must be more than 0", statusCode: StatusCodes.Status400BadRequest);
                }
                try
                {
                    if (!PlayerData.PlayerExists(request.PlayerId))
                    {
                        return Results.Problem(detail: $"No player with ID {request.PlayerId}", statusCode: StatusCodes.Status404NotFound);
                    }
                    if (SessionData.PlayerCurrentlyInSession(request.PlayerId))
                    {
                        return Results.Problem(detail: $"Player {request.PlayerId} is already in an active session", statusCode: StatusCodes.Status409Conflict);
                    }
                    if (!SessionData.SessionExists(sessionId))
                    {
                        return Results.Problem(detail: $"No active session with ID {sessionId}", statusCode: StatusCodes.Status404NotFound);
                    }

                    var sessionPlayer = new SessionPlayer(request.PlayerId, sessionId, request.Buyin);
                    if (SessionData.SaveSessionPlayer(sessionPlayer) is not null)
                    {
                        return Results.Ok(new SessionPlayerResponse(sessionId, sessionPlayer.SessionPlayerId));
                    }
                    return Results.Problem(detail: "Couldn't save the session player", statusCode: StatusCodes.Status500InternalServerError);
                }
                catch
                {
                    return Results.Problem(detail: "Couldn't save the session player", statusCode: StatusCodes.Status500InternalServerError);
                }
            });
        }
    }
}
