import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { forgetGame, saveGame } from './storage/gameStorage';

// Shares who's using the phone and the game they're in with every screen.
//   player: { playerId, firstName, lastName }
//   game:   the saved game (see storage/gameStorage.js), or null when not in one
const GameContext = createContext(null);

export function GameProvider({ player, initialGame, children }) {
  const [game, setGame] = useState(initialGame);

  // Saved to the phone first, so the game survives the app being closed straight away.
  const startGame = useCallback(async (newGame) => {
    await saveGame(newGame);
    setGame(newGame);
  }, []);

  const leaveGame = useCallback(async () => {
    try {
      await forgetGame();
    } finally {
      setGame(null);
    }
  }, []);

  const value = useMemo(() => ({ player, game, startGame, leaveGame }), [player, game, startGame, leaveGame]);
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  return useContext(GameContext);
}
