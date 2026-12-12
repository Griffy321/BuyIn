import { request } from './client';

// One function per session endpoint. Keep these in step with the request/response records in
// server/BuyIn.Api/Requests.cs and the endpoints in server/BuyIn.Api/SessionEndpoints.cs.
// Every amount (buyin, cashOut, cashInPlay) is in pence.

// POST /sessions  { playerId, buyin }  →  { sessionId, sessionPlayerId }
// Makes a new game with this player as the host. 409 if they're already in a game.
export function createSession(playerId, buyin) {
  return request('/sessions', {
    method: 'POST',
    body: JSON.stringify({ playerId, buyin }),
  });
}

// POST /sessions/{sessionId}/players  { playerId, buyin }  →  { sessionId, sessionPlayerId }
// 404 if the game has ended or doesn't exist, 409 if the player is already in a game.
export function joinSession(sessionId, playerId, buyin) {
  return request(`/sessions/${encodeURIComponent(sessionId)}/players`, {
    method: 'POST',
    body: JSON.stringify({ playerId, buyin }),
  });
}

// GET /sessions/{sessionId}
//   →  { sessionId, isSettled, cashInPlay, players: [{ sessionPlayerId, firstName, buyin, cashOut }] }
// `players` includes anyone who has already cashed out (their cashOut isn't null).
export function getSession(sessionId) {
  return request(`/sessions/${encodeURIComponent(sessionId)}`);
}

// POST /sessions/{sessionId}/end  { players: [{ sessionPlayerId, cashOut }] }  →  { sessionId, endedAt }
// Needs a cash out for every player still at the table, and they must add up to the cash in play.
export function endSession(sessionId, cashOuts) {
  return request(`/sessions/${encodeURIComponent(sessionId)}/end`, {
    method: 'POST',
    body: JSON.stringify({ players: cashOuts }),
  });
}
