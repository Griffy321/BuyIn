namespace BuyIn.Api.Sessions
{
    using BuyIn.Api.Requests;
    using BuyIn.Features.Player;
    using BuyIn.Features.DynamoPlayerRepository;
    using BuyIn.Features.Session;
    using BuyIn.Features.SessionPlayer;
    using BuyIn.Features.DynamoSessionRepository;
    using BuyIn.Tools.Log;

    // #~#~ TODO (later, before anyone outside friends uses it): authentication with a secret token.
    // #~#~   1. POST /players also returns a token; the app saves it with the playerId in playerStorage.
    // #~#~   2. Every request sends "Authorization: Bearer <token>"; the server finds the player from the token instead of trusting a playerId in the body.
    // #~#~   3. Permission checks: only the host can call /end, only players at the table can GET the session, you can only join as yourself.
    // #~#~ TODO: store the host's chips on the session. Right now the app puts them in the QR code (mobile/src/invite.js),
    // #~#~   so you can only join by scanning. Plan:
    // #~#~   1. POST /sessions takes a list of chips, e.g. "chips": [{ "color": "#D93636", "value": 50 }] (value in pence, like Buyin).
    // #~#~   2. Save them (a SessionChips table keyed on SessionId, or a column on Sessions).
    // #~#~   3. GET /sessions/{sessionId} returns them, so the app only needs the sessionId to join (and a typed join code becomes possible).
    // #~#~   Then tell me and I'll switch the app over to read chips from the server.
    public static class SessionEndpoints
    {
        public static void MapSessionEndpoints(this WebApplication app)
        {
            // Makes a new session with the player as host and saves both
            app.MapPost("/sessions", async (CreateSessionRequest request, CancellationToken cancellationToken) =>
            {
                if (request.Buyin <= 0)
                {
                    return Results.Problem(detail: "Buy-in must be more than 0", statusCode: StatusCodes.Status400BadRequest);
                }
                try
                {
                    if (!await DynamoPlayerData.PlayerExistsAsync(request.PlayerId, cancellationToken))
                    {
                        return Results.Problem(detail: $"No player with ID {request.PlayerId}", statusCode: StatusCodes.Status404NotFound);
                    }
                    if (await DynamoSessionData.PlayerCurrentlyInSessionAsync(request.PlayerId, cancellationToken))
                    {
                        return Results.Problem(detail: $"Player {request.PlayerId} is already in an active session", statusCode: StatusCodes.Status409Conflict);
                    }

                    var session = new Session(request.PlayerId);
                    var sessionPlayer = new SessionPlayer(request.PlayerId, session.SessionId, request.Buyin);
                    if (!session.AddHost(sessionPlayer))
                    {
                        return Results.Problem(detail: "Couldn't add the host", statusCode: StatusCodes.Status500InternalServerError);
                    }

                    if (await DynamoSessionData.SaveSessionAsync(session, cancellationToken) is not null && await DynamoSessionData.SaveSessionPlayerAsync(sessionPlayer, cancellationToken) is not null)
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
            app.MapPost("/sessions/{sessionId}/players", async (string sessionId, CreateSessionPlayerRequest request, CancellationToken cancellationToken) =>
            {
                if (request.Buyin <= 0)
                {
                    return Results.Problem(detail: "Buy-in must be more than 0", statusCode: StatusCodes.Status400BadRequest);
                }
                try
                {
                    if (!await DynamoPlayerData.PlayerExistsAsync(request.PlayerId, cancellationToken))
                    {
                        return Results.Problem(detail: $"No player with ID {request.PlayerId}", statusCode: StatusCodes.Status404NotFound);
                    }
                    if (await DynamoSessionData.PlayerCurrentlyInSessionAsync(request.PlayerId, cancellationToken))
                    {
                        return Results.Problem(detail: $"Player {request.PlayerId} is already in an active session", statusCode: StatusCodes.Status409Conflict);
                    }
                    if (!await DynamoSessionData.SessionExistsAsync(sessionId, cancellationToken))
                    {
                        return Results.Problem(detail: $"No active session with ID {sessionId}", statusCode: StatusCodes.Status404NotFound);
                    }

                    var sessionPlayer = new SessionPlayer(request.PlayerId, sessionId, request.Buyin);
                    if (await DynamoSessionData.SaveSessionPlayerAsync(sessionPlayer, cancellationToken) is not null)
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
            app.MapPost("/sessions/{sessionId}/end", async (string sessionId, EndSessionRequest request, CancellationToken cancellationToken) =>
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
                    Session? session = await DynamoSessionData.GetSessionInfoAsync(sessionId, cancellationToken);
                    if (session is null || session.IsSettled)
                    {
                        return Results.Problem(detail: $"No active session with ID {sessionId}", statusCode: StatusCodes.Status404NotFound);
                    }

                    // Load the players into the session so we can work out CashInPlay
                    List<SessionPlayer> sessionPlayers = await DynamoSessionData.GetActiveSessionPlayersAsync(sessionId, cancellationToken);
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

                    if (await DynamoSessionData.SettleSessionAsync(session, sessionPlayers, cancellationToken) is not null)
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

            app.MapGet("/sessions/{sessionId}", async (string sessionId, CancellationToken cancellationToken) =>
            {
                try
                {
                    Session? session = await DynamoSessionData.GetSessionInfoAsync(sessionId, cancellationToken);
                    if (session is null)
                    {
                        return Results.Problem(detail: "Couldn't fetch the session details", statusCode: StatusCodes.Status404NotFound);
                    }
                    List<SessionPlayer> sessionPlayers = await DynamoSessionData.GetAllSessionPlayersAsync(sessionId, cancellationToken);

                    // loop over all the sessionPlayers
                    List<SessionPlayerInfo> sessionPlayerInfo = new List<SessionPlayerInfo>();
                    foreach (SessionPlayer sessionPlayer in sessionPlayers)
                    {
                        Player? player = await DynamoPlayerData.GetPlayerInfoAsync(sessionPlayer.PlayerId, cancellationToken);
                        if (player is null)
                        {
                            // The playerId goes in the log, not the response, so it isn't sent to the app
                            Logger.Error(body: "Session player has no matching player", resource: nameof(SessionEndpoints), attributes: new() { ["sessionId"] = sessionId, ["sessionPlayerId"] = sessionPlayer.SessionPlayerId, ["playerId"] = sessionPlayer.PlayerId });
                            return Results.Problem(detail: "Couldn't fetch the player details", statusCode: StatusCodes.Status500InternalServerError);
                        }
                        sessionPlayerInfo.Add(new SessionPlayerInfo(sessionPlayer.SessionPlayerId, player.PlayerFirstName, sessionPlayer.Buyin, sessionPlayer.CashOut));
                    }
                    int cashInPlay = sessionPlayers.Sum(sessionPlayer => sessionPlayer.Buyin);
                    var response = new SessionInfoResponse(session.SessionId, session.IsSettled, cashInPlay, sessionPlayerInfo);
                    return Results.Ok(response);
                }
                catch
                {
                    return Results.Problem(detail: "Couldn't fetch the session details", statusCode: StatusCodes.Status500InternalServerError);
                }

            });
        }
    }
}
