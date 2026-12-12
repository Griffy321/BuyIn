import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { ApiError } from '../api/client';
import { getSession } from '../api/sessions';

const POLL_MS = 3000;

// Keeps a game's details fresh by asking the server every few seconds while the screen is open.
// The server can't push updates to phones, so this is how everyone sees new players arrive and
// notices when the host ends the game.
//
// Returns { session, problem, missing, refresh }:
//   session  the latest GET /sessions/{id} reply, or null before the first one arrives
//   problem  why the last request failed (e.g. Wi-Fi dropped), or '' when it worked
//   missing  true if the server says the game doesn't exist (e.g. the database was reset)
export function useSession(sessionId) {
  const [session, setSession] = useState(null);
  const [problem, setProblem] = useState('');
  const [missing, setMissing] = useState(false);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (!sessionId || inFlight.current) return;
    inFlight.current = true;
    try {
      setSession(await getSession(sessionId));
      setProblem('');
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setMissing(true);
      } else {
        setProblem(error.message);
      }
    } finally {
      inFlight.current = false;
    }
  }, [sessionId]);

  useFocusEffect(
    useCallback(() => {
      refresh();
      const timer = setInterval(refresh, POLL_MS);
      return () => clearInterval(timer);
    }, [refresh])
  );

  return { session, problem, missing, refresh };
}
