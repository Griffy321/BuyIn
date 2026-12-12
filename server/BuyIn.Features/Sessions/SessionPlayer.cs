namespace BuyIn.Features.SessionPlayer
{
    using BuyIn.Tools.RandomStr;

    /// <summary>
    /// The purpose of this class is to hold the attributes of each player in the session, e.g. their buyins, when they joined (UTC), if they have cashed out etc.
    /// Each player when joining a session will have one of these instances created
    /// </summary>
    public class SessionPlayer
    {
        public string SessionPlayerId { get; }
        public string SessionId { get; }
        public string PlayerId { get; }
        public Dictionary<string, List<int>> Chips { get; } = new Dictionary<string, List<int>>();
        public int Buyin { get; }

        public DateTime? JoinedAt { get; set; } = DateTime.UtcNow;
        public string? Status { get; set; } // want to try and show this in the top corner of the app like an "On Air" sign but with the users game status
        public bool IsSettled { get; set; } = false;
        public int? CashOut { get; set; }
        public DateTime? LeftAt { get; set; }

        public SessionPlayer(string playerId, string sessionId, int buyin, string? sessionPlayerId = null)
        {
            if (String.IsNullOrWhiteSpace(sessionPlayerId))
            {
                this.SessionPlayerId = RandomString.GenerateUID();
            }
            else
            {
                this.SessionPlayerId = sessionPlayerId;
            }
            this.SessionId = sessionId;
            this.PlayerId = playerId;
            this.Buyin = buyin;
        }

        /// <summary>
        /// Updates the players status in the session
        /// </summary>
        public void UpdateStatus()
        {

        }

        public bool SetCashedOut(int amount)
        {
            if (CashOut is null && !IsSettled && LeftAt is null)
            {
                CashOut = amount;
                IsSettled = true;
                LeftAt = DateTime.UtcNow;
                return true;
            }
            return false;
        }
    }
}
