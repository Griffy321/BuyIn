namespace BuyIn.Features.Session
{
    using BuyIn.Features.SessionPlayer;
    using BuyIn.Tools.Log;
    using BuyIn.Tools.RandomStr;

    /// <summary>
    /// The object that all the players join to play a game
    /// </summary>
    public class Session
    {
        public string SessionId { get; }
        public string HostPlayerId { get; }
        public SessionPlayer? HostPlayer { get; private set; }
        public List<SessionPlayer> SessionPlayers { get; } = new List<SessionPlayer>();
        public int CashInPlay { get; private set; } = 0;

        public DateTime InitializedAt { get; set; } = DateTime.UtcNow;
        public bool IsSettled { get; set; } = false;
        public DateTime? EndedAt { get; set; }

        public Session(string hostPlayerId, string? sessionId = null)
        {
            if (String.IsNullOrWhiteSpace(sessionId))
            {
                this.SessionId = RandomString.GenerateSecureUID();
            }
            else
            {
                this.SessionId = sessionId;
            }
            this.HostPlayerId = hostPlayerId;
            Logger.Info(body: "Session created", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId });
        }

        public SessionPlayer? FindPlayer(string playerId)
        {
            foreach (SessionPlayer player in SessionPlayers)
            {
                if (player.PlayerId == playerId)
                {
                    return player;
                }
            }
            return null;
        }

        public bool AddHost(SessionPlayer player)
        {
            if (HostPlayer is not null)
            {
                Logger.Warn(body: "Session already has a host", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["playerId"] = player.PlayerId });
                return false;
            }
            if (HostPlayerId != player.PlayerId) // the session was made for a different host
            {
                Logger.Warn(body: "Player is not this session's host", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["hostPlayerId"] = HostPlayerId, ["playerId"] = player.PlayerId });
                return false;
            }
            bool added = AddPlayer(player);
            if (added)
            {
                HostPlayer = player;
                Logger.Info(body: "Host added to session", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["playerId"] = player.PlayerId });
            }
            return added;
        }

        public bool AddPlayer(SessionPlayer player)
        {
            if (player.SessionId != SessionId)
            {
                Logger.Warn(body: "Player belongs to a different session", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["playerSessionId"] = player.SessionId, ["playerId"] = player.PlayerId });
                return false;
            }
            if (FindPlayer(player.PlayerId) is not null)
            {
                Logger.Warn(body: "Player is already in the session", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["playerId"] = player.PlayerId });
                return false;
            }
            SessionPlayers.Add(player);
            CashInPlay += player.Buyin;
            Logger.Info(body: "Player joined session", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["playerId"] = player.PlayerId, ["buyin"] = player.Buyin });
            return true;
        }

        public bool RemovePlayer(string playerId, int cashout)
        {
            SessionPlayer? player = FindPlayer(playerId);
            if (player is null)
            {
                Logger.Warn(body: "Tried to remove a player who isn't in the session", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["playerId"] = playerId });
                return false;
            }
            if (!player.SetCashedOut(cashout))
            {
                Logger.Warn(body: "Player has already cashed out", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["playerId"] = playerId });
                return false;
            }
            CashInPlay -= cashout;
            SessionPlayers.Remove(player);
            Logger.Info(body: "Player cashed out of session", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["playerId"] = playerId, ["cashout"] = cashout });
            return true;
        }

        /// <summary>
        /// playerCashouts maps each PlayerId still in the session to the amount they're cashing out
        /// </summary>
        public bool SettleSession(Dictionary<string, int> playerCashouts)
        {
            HashSet<string> playerIdsInSession = SessionPlayers.Select(player => player.PlayerId).ToHashSet();
            if (!playerIdsInSession.SetEquals(playerCashouts.Keys))
            {
                Logger.Warn(body: "Cashouts don't match the players in the session", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId });
                return false;
            }

            int totalCashout = playerCashouts.Values.Sum();
            if (totalCashout != CashInPlay)
            {
                throw new InvalidOperationException($"Cashouts total {totalCashout} but there is {CashInPlay} in play");
            }

            foreach (KeyValuePair<string, int> playerCashout in playerCashouts)
            {
                RemovePlayer(playerCashout.Key, playerCashout.Value);
            }
            EndedAt = DateTime.UtcNow;
            IsSettled = true;
            Logger.Info(body: "Session settled", resource: nameof(Session), attributes: new() { ["sessionId"] = SessionId, ["totalCashout"] = totalCashout });
            return true;
        }
    }
}
