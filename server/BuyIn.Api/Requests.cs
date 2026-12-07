namespace BuyIn.Api.Requests
{
    // The shapes of the JSON that comes in and goes out.

    // Players
    public record CreatePlayerRequest(string FirstName, string LastName);
    public record CreatePlayerResponse(string PlayerId);
    public record PlayerResponse(string PlayerId, string FirstName, string LastName);

    // Sessions
    public record CreateSessionRequest(string PlayerId, int Buyin);
    public record CreateSessionPlayerRequest(string PlayerId, int Buyin);
    public record SessionPlayerResponse(string SessionId, string SessionPlayerId); // both session endpoints return this
}
