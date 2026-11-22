// #~#~ TODO: player endpoints (Python original: server/buyin/api/players.py)
// Python used an APIRouter per file so main.py stayed short. The minimal API version is a static class
// with an extension method that Program.cs calls. Look up "organize minimal API endpoints extension method"
// and MapGroup. Rough shape:
//
//   namespace BuyIn.Api.Players   (your choice)
//   public static class PlayerEndpoints
//   {
//       public static void MapPlayerEndpoints(this WebApplication app)
//       {
//           app.MapPost("/players", ...);
//           app.MapGet("/players/{playerId}", ...);
//       }
//   }
//
// Then Program.cs needs only one line: app.MapPlayerEndpoints();
//
// POST /players
//   Move the lambda from Program.cs. Python added one thing your C# didn't have yet:
//   - if FirstName or LastName is blank (String.IsNullOrWhiteSpace) -> 400 "Please provide both first and last name"
//     before making the Player. The mobile app shows this message on the Create Player screen.
//   - save fails -> 500 "Couldn't save the player"
//   - success -> { playerId }
//
// GET /players/{playerId}
//   Move it from Program.cs unchanged. It already does what Python did:
//   - not found -> 404 "No player with ID {playerId}"   (the app forgets its saved id on a 404, so keep the status)
//   - exception -> 500
//   - success -> { playerId, firstName, lastName }
//
// Python's problem(...) helper is Results.Problem(detail: ..., statusCode: ...). If you leave out title,
// ASP.NET fills it in from the status code ("Not Found" etc.), which is what Python's problem() did.
