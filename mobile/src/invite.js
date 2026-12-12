import { chipPence } from './gameSetup';

// What's inside the host's QR code. The server doesn't store the chips yet, so the QR carries
// them along with the session ID, plus the venue so everyone sits down in the same place.
//
//   { app: 'buyin', v: 1, s: sessionId, venue: 'pub', c: [['D93636', 50], ...] }
//
// Chip colours lose their '#' and values are pence, to keep the code small and easy to scan.

export function makeInvite({ sessionId, venueId, chips }) {
  return JSON.stringify({
    app: 'buyin',
    v: 1,
    s: sessionId,
    venue: venueId,
    c: chips.map((chip) => [chip.color.replace('#', ''), chipPence(chip)]),
  });
}

// Turns a scanned QR code back into { sessionId, venueId, chips }, or null if it isn't a
// BuyIn invite (e.g. someone scanned a menu).
export function readInvite(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || data.app !== 'buyin' || typeof data.s !== 'string' || !Array.isArray(data.c)) {
    return null;
  }

  const chips = [];
  for (const entry of data.c) {
    if (!Array.isArray(entry) || typeof entry[0] !== 'string' || !Number.isInteger(entry[1]) || entry[1] <= 0) {
      return null;
    }
    chips.push({ color: `#${entry[0]}`, value: entry[1] / 100 });
  }
  if (chips.length === 0) return null;

  return { sessionId: data.s, venueId: typeof data.venue === 'string' ? data.venue : null, chips };
}
