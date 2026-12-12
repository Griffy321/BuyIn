import * as SecureStore from 'expo-secure-store';

// Remembers the game this phone is in, so closing the app mid-game drops you straight back
// at the table. The server can't yet tell the app which game a player is in, so this is the only
// record of it on the phone.
//
// A saved game looks like:
//   { sessionId, sessionPlayerId, role: 'host' | 'player', buyin (pence), venueId,
//     chips: [{ color, value (pounds) }] }

const GAME_KEY = 'activeGame';

export async function getSavedGame() {
  const text = await SecureStore.getItemAsync(GAME_KEY);
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function saveGame(game) {
  return SecureStore.setItemAsync(GAME_KEY, JSON.stringify(game));
}

export function forgetGame() {
  return SecureStore.deleteItemAsync(GAME_KEY);
}
