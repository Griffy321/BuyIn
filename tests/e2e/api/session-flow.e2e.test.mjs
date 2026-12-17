// End-to-end tests: API. Plays a whole game through the real endpoints, sending exactly
// what the app sends (mobile/src/api/*.js). Needs the server running.
//
//   node --test "tests/e2e/**/*.e2e.test.mjs"                                       (server on localhost:5000)
//   BUYIN_API_URL=http://localhost:5055 node --test "tests/e2e/**/*.e2e.test.mjs"   (somewhere else)
//
// It creates real players and a session, so run it against a test database, not your real one.
// CI runs it against a fresh server on every pull request (.github/workflows/ci.yml).

import { describe, test, before } from 'node:test';
import assert from 'node:assert/strict';

const baseUrl = process.env.BUYIN_API_URL ?? 'http://localhost:5000';

async function call(path, body) {
  const response = await fetch(baseUrl + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

async function createPlayer(firstName) {
  const created = await call('/players', { firstName, lastName: 'Test' });
  assert.equal(created.status, 200, `creating ${firstName}: ${JSON.stringify(created.body)}`);
  assert.ok(created.body.playerId);
  return created.body.playerId;
}

// Waits for the server to come up (CI starts it just before this runs).
before(async () => {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      await fetch(baseUrl + '/players/ping');
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`No server at ${baseUrl}`);
});

describe('Players API', () => {
  test('creates a player and reads it back', async () => {
    const playerId = await createPlayer('Reader');
    const read = await call(`/players/${playerId}`);
    assert.equal(read.status, 200);
    assert.equal(read.body.firstName, 'Reader');
  });
});

describe('Sessions API', () => {
  test('plays a full game: host, join, cash out, results', async () => {
    const hostId = await createPlayer('Host');
    const friendId = await createPlayer('Friend');

    // Host starts a game with £20.50
    const created = await call('/sessions', { playerId: hostId, buyin: 2050 });
    assert.equal(created.status, 200, JSON.stringify(created.body));
    const { sessionId, sessionPlayerId: hostSeat } = created.body;

    // Friend scans the QR code and buys in for £10
    const joined = await call(`/sessions/${sessionId}/players`, { playerId: friendId, buyin: 1000 });
    assert.equal(joined.status, 200, JSON.stringify(joined.body));
    const friendSeat = joined.body.sessionPlayerId;

    // Scanning again is refused: they're already in a game
    const joinedAgain = await call(`/sessions/${sessionId}/players`, { playerId: friendId, buyin: 1000 });
    assert.equal(joinedAgain.status, 409);

    // Host's lobby sees both players and £30.50 in play
    const lobby = await call(`/sessions/${sessionId}`);
    assert.equal(lobby.status, 200);
    assert.equal(lobby.body.isSettled, false);
    assert.equal(lobby.body.cashInPlay, 3050);
    assert.deepEqual(lobby.body.players.map((player) => player.buyin).sort(), [1000, 2050]);

    // Cash-outs that don't add up to the money in play are refused
    const unbalanced = await call(`/sessions/${sessionId}/end`, {
      players: [
        { sessionPlayerId: hostSeat, cashOut: 100 },
        { sessionPlayerId: friendSeat, cashOut: 100 },
      ],
    });
    assert.equal(unbalanced.status, 400);

    // Friend wins £15.25 off the host
    const ended = await call(`/sessions/${sessionId}/end`, {
      players: [
        { sessionPlayerId: hostSeat, cashOut: 525 },
        { sessionPlayerId: friendSeat, cashOut: 2525 },
      ],
    });
    assert.equal(ended.status, 200, JSON.stringify(ended.body));

    // Results screen
    const results = await call(`/sessions/${sessionId}`);
    assert.equal(results.status, 200);
    assert.equal(results.body.isSettled, true);
    const cashOuts = Object.fromEntries(results.body.players.map((player) => [player.sessionPlayerId, player.cashOut]));
    assert.equal(cashOuts[hostSeat], 525);
    assert.equal(cashOuts[friendSeat], 2525);

    // Nobody can join a finished game
    const lateJoin = await call(`/sessions/${sessionId}/players`, { playerId: hostId, buyin: 1000 });
    assert.equal(lateJoin.status, 404);
  });

  test('returns 404 for an unknown session', async () => {
    const missing = await call('/sessions/does-not-exist');
    assert.equal(missing.status, 404);
  });
});
