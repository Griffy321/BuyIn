namespace BuyIn.Api.Sessions
{
    using BuyIn.Api.Requests;
    using BuyIn.Features.PlayerRepository;
    using BuyIn.Features.Session;
    using BuyIn.Features.SessionPlayer;
    using BuyIn.Features.SessionRepository;

    // #~#~ TODO: GET /sessions/{sessionId} so the app can see who's at the table. The host needs every player's
    // #~#~   sessionPlayerId to build the /end request. Return { sessionId, isSettled, cashInPlay, players: [ { sessionPlayerId, firstName, buyin } ] }
    // #~#~   using SessionData.GetSessionInfo + SessionData.GetActiveSessionPlayers, plus a PlayerData lookup for each name.
    // #~#~   Send names, not playerIds: playerId is the long-lived ID tied to a person, so don't hand it out to the whole table.
    // #~#~ TODO (later, before anyone outside friends uses it): authentication with a secret token.
    // #~#~   1. POST /players also returns a token; the app saves it with the playerId in playerStorage.
    // #~#~   2. Every request sends "Authorization: Bearer <token>"; the server finds the player from the token instead of trusting a playerId in the body.
    // #~#~   3. Permission checks: only the host can call /end, only players at the table can GET the session, you can only join as yourself.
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

            // Cashes out every player and ends the session in one call
            app.MapPost("/sessions/{sessionId}/end", (string sessionId, EndSessionRequest request) =>
            {
                if (request.Players is null || request.Players.Count == 0)
                {
                    return Results.Problem(detail: "Send a cash out for every player in the session", statusCode: StatusCodes.Status400BadRequest);
                }
                foreach (PlayerCashOut playerCashOut in request.Players)
                {
                    if (playerCashOut.CashOut < 0)
                    {
                        return Results.Problem(detail: $"Cash out for {playerCashOut.SessionPlayerId} can't be negative", statusCode: StatusCodes.Status400BadRequest);
                    }
                }

                try
                {
                    Session? session = SessionData.GetSessionInfo(sessionId);
                    if (session is null || session.IsSettled)
                    {
                        return Results.Problem(detail: $"No active session with ID {sessionId}", statusCode: StatusCodes.Status404NotFound);
                    }

                    // Load the players into the session so we can work out CashInPlay
                    List<SessionPlayer> sessionPlayers = SessionData.GetActiveSessionPlayers(sessionId);
                    foreach (SessionPlayer sessionPlayer in sessionPlayers)
                    {
                        if (!session.AddPlayer(sessionPlayer))
                        {
                            return Results.Problem(detail: "Couldn't load the session's players", statusCode: StatusCodes.Status500InternalServerError);
                        }
                    }

                    var cashOutsByPlayerId = new Dictionary<string, int>();
                    foreach (PlayerCashOut playerCashOut in request.Players)
                    {
                        SessionPlayer? sessionPlayer = sessionPlayers.Find(player => player.SessionPlayerId == playerCashOut.SessionPlayerId);
                        if (sessionPlayer is null)
                        {
                            return Results.Problem(detail: $"{playerCashOut.SessionPlayerId} isn't an active player in session {sessionId}", statusCode: StatusCodes.Status400BadRequest);
                        }
                        if (!cashOutsByPlayerId.TryAdd(sessionPlayer.PlayerId, playerCashOut.CashOut))
                        {
                            return Results.Problem(detail: $"{playerCashOut.SessionPlayerId} is in the request more than once", statusCode: StatusCodes.Status400BadRequest);
                        }
                    }

                    // SettleSession checks the cash outs and sets CashOut
                    try
                    {
                        if (!session.SettleSession(cashOutsByPlayerId))
                        {
                            return Results.Problem(detail: "Every player in the session needs a cash out", statusCode: StatusCodes.Status400BadRequest);
                        }
                    }
                    catch (InvalidOperationException exception)
                    {
                        return Results.Problem(detail: exception.Message, statusCode: StatusCodes.Status400BadRequest); // e.g. "Cashouts total 90 but there is 100 in play"
                    }

                    if (SessionData.SettleSession(session, sessionPlayers) is not null)
                    {
                        return Results.Ok(new EndSessionResponse(sessionId, session.EndedAt!.Value));
                    }
                    return Results.Problem(detail: "Couldn't end the session", statusCode: StatusCodes.Status409Conflict); // someone else settled it first
                }
                catch
                {
                    return Results.Problem(detail: "Couldn't end the session", statusCode: StatusCodes.Status500InternalServerError);
                }
            });

        }
    }
}
