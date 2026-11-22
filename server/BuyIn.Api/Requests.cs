// #~#~ TODO: request and response records (Python original: server/buyin/api/requests.py)
// The shapes of the JSON that comes in and goes out, so they live in one place like they did in Python.
//
// 1. Move these three from the bottom of Program.cs into here, inside a namespace (e.g. BuyIn.Api.Requests):
//      CreatePlayerRequest(string FirstName, string LastName)
//      CreatePlayerResponse(string PlayerId)
//      PlayerResponse(string PlayerId, string FirstName, string LastName)
//
// 2. Add the session ones:
//      CreateSessionRequest(string PlayerId, int Buyin)          body of POST /sessions
//      CreateSessionPlayerRequest(string PlayerId, int Buyin)    body of POST /sessions/{sessionId}/players
//      a response record for { sessionId, sessionPlayerId }      both session endpoints return this
//
// You don't need anything like Python's CamelModel: minimal API matches incoming JSON names
// case-insensitively and writes PascalCase properties out as camelCase by default.
//
// Python's Field(gt=0) on buyin made FastAPI reject a buy-in of 0 or less with a 422 for you. Minimal
// API doesn't do that by default. Pick one:
//   - check it yourself at the top of the endpoint: if (request.Buyin <= 0) return Results.Problem(..., statusCode: 400)
//   - or look up "minimal API validation .NET 10": builder.Services.AddValidation() plus [Range(1, int.MaxValue)]
//     on the record parameter.
