// #~#~ TODO: session endpoints (Python original: server/buyin/api/sessions.py)
// Same pattern as PlayerEndpoints.cs: a static class with MapSessionEndpoints(this WebApplication app),
// called from Program.cs. Needs PlayerData.PlayerExists, Session, SessionPlayer and SessionData built first.
// Wrap each endpoint body in try/catch like GET /players does; the repository already logs the exception.
//
// POST /sessions   body: CreateSessionRequest { playerId, buyin }
// Makes a new session with the player as host and saves both.
//   1. buyin <= 0                                     -> 400 (see the note in Requests.cs)
//   2. !PlayerData.PlayerExists(playerId)             -> 404 "No player with ID {playerId}"
//   3. SessionData.PlayerCurrentlyInSession(playerId) -> 409 "Player {playerId} is already in an active session"
//   4. var session = new Session(playerId)
//      var sessionPlayer = new SessionPlayer(playerId, session.SessionId, buyin)
//   5. !session.AddHost(sessionPlayer)                -> 500 "Couldn't add the host"
//   6. SaveSession(session) not null, then SaveSessionPlayer(sessionPlayer) not null
//                                                     -> 200 { sessionId, sessionPlayerId }
//      either returns null                            -> 500 "Couldn't save the session"
//   catch                                             -> 500 "Internal server error"
//
// POST /sessions/{sessionId}/players   body: CreateSessionPlayerRequest { playerId, buyin }
// Adds a player to an existing session. sessionId comes from the route, like playerId in GET /players/{playerId}.
//   1. buyin <= 0                                     -> 400
//   2. player doesn't exist                           -> 404 "No player with ID {playerId}"
//   3. player already in a session                   -> 409 "Player {playerId} is already in an active session"
//   4. !SessionData.SessionExists(sessionId)          -> 404 "No active session with ID {sessionId}"
//   5. new SessionPlayer(playerId, sessionId, buyin), SaveSessionPlayer(...)
//      not null                                       -> 200 { sessionId, sessionPlayerId }
//      null                                           -> 500 "Couldn't save the session player"
//   catch                                             -> 500 "Couldn't save the session player"
//
// Not built in Python yet either (from session-tasks.md in the repo root): leave session/cash out,
// cashing out one player, and cashing out a whole session.
