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
    public record PlayerCashOut(string SessionPlayerId, int CashOut);
    public record EndSessionRequest(List<PlayerCashOut> Players); // one entry for every player still in the session
    public record EndSessionResponse(string SessionId, DateTime EndedAt);
    public record SessionPlayerInfo(string SessionPlayerId, string FirstName, int Buyin, int? CashOut);
    public record SessionInfoResponse(string SessionId, bool IsSettled, int CashInPlay, List<SessionPlayerInfo> Players);
}
