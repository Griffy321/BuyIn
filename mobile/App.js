import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from './src/api/client';
import { getPlayer } from './src/api/players';
import Chip from './src/components/Chip';
import { GameProvider } from './src/gameContext';
import BuyInScreen from './src/screens/BuyIn/BuyInScreen';
import CashOutScreen from './src/screens/CashOut/CashOutScreen';
import CreatePlayerScreen from './src/screens/CreatePlayer/CreatePlayerScreen';
import GamesScreen from './src/screens/Games/GamesScreen';
import HomeScreen from './src/screens/Home/HomeScreen';
import HostLobbyScreen from './src/screens/HostLobby/HostLobbyScreen';
import HostSetupScreen from './src/screens/HostSetup/HostSetupScreen';
import JoinScanScreen from './src/screens/JoinScan/JoinScanScreen';
import ResultsScreen from './src/screens/Results/ResultsScreen';
import SeatScreen from './src/screens/Seat/SeatScreen';
import { forgetGame, getSavedGame } from './src/storage/gameStorage';
import { forgetPlayerId, getPlayerId } from './src/storage/playerStorage';
import { colors, radius, spacing } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.background },
};

function tabChip(activeColor) {
  return ({ focused, size }) => <Chip color={focused ? activeColor : colors.inactive} size={size} />;
}

function Tabs({ player, isNewPlayer, onForget }) {
  // Grows with the phone's bottom inset so labels clear Android's navigation buttons.
  const { bottom } = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.black,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 66 + bottom,
          paddingTop: 6,
          paddingBottom: 8 + bottom,
        },
        tabBarLabelStyle: { fontWeight: '700' },
      }}
    >
      <Tab.Screen name="Home" options={{ tabBarIcon: tabChip(colors.blue) }}>
        {() => <HomeScreen player={player} isNewPlayer={isNewPlayer} onForget={onForget} />}
      </Tab.Screen>
      <Tab.Screen name="Games" component={GamesScreen} options={{ tabBarIcon: tabChip(colors.red) }} />
    </Tab.Navigator>
  );
}

// Where the app opens. If this phone was mid-game when it closed, it goes straight back to the table.
function initialNavigationState(game) {
  if (!game) return undefined;
  return {
    index: 1,
    routes: [{ name: 'Tabs' }, { name: game.role === 'host' ? 'HostLobby' : 'Seat' }],
  };
}

// On launch, works out who's using this phone:
//   no saved ID                          → Create player (first time)
//   saved ID, server knows it            → Home (returning player)
//   saved ID, server says 404            → forget the ID, then Create player
//                                          (e.g. the database was reset)
//   saved ID, server can't be reached    → offline screen with Retry. The ID is kept,
//                                          because the player probably still exists.
export default function App() {
  // 'loading' | 'ready' | 'offline' | 'storageError'
  const [status, setStatus] = useState('loading');
  const [player, setPlayer] = useState(null);
  const [savedGame, setSavedGame] = useState(null);
  const [isNewPlayer, setIsNewPlayer] = useState(false);
  const [offlineMessage, setOfflineMessage] = useState('');

  const loadSavedPlayer = useCallback(async () => {
    setStatus('loading');

    let savedId;
    try {
      savedId = await getPlayerId();
    } catch {
      setStatus('storageError');
      return;
    }

    if (!savedId) {
      setPlayer(null);
      setStatus('ready');
      return;
    }

    try {
      const savedPlayer = await getPlayer(savedId);
      setSavedGame(await getSavedGame().catch(() => null));
      setPlayer(savedPlayer);
      setIsNewPlayer(false);
      setStatus('ready');
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await forgetGame().catch(() => {});
        await forgetPlayerId();
        setPlayer(null);
        setStatus('ready');
      } else {
        setOfflineMessage(error.message);
        setStatus('offline');
      }
    }
  }, []);

  useEffect(() => {
    loadSavedPlayer();
  }, [loadSavedPlayer]);

  function handleCreated(newPlayer) {
    setSavedGame(null);
    setPlayer(newPlayer);
    setIsNewPlayer(true);
  }

  async function handleForget() {
    await forgetGame();
    await forgetPlayerId();
    setSavedGame(null);
    setPlayer(null);
  }

  let screen;
  if (status === 'loading') {
    screen = (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.green} size="large" />
      </View>
    );
  } else if (status === 'storageError') {
    screen = (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Couldn't read saved data on this phone.</Text>
      </View>
    );
  } else if (status === 'offline') {
    screen = (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Can't reach BuyIn right now</Text>
        <Text style={styles.errorText}>{offlineMessage}</Text>
        <Text style={styles.hint}>
          Check the server is running on the PC and the phone is on the same Wi-Fi.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={loadSavedPlayer}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  } else if (player) {
    // Keyed on the player so forgetting them starts the navigation and game state afresh.
    screen = (
      <GameProvider key={player.playerId} player={player} initialGame={savedGame}>
        <NavigationContainer theme={navigationTheme} initialState={initialNavigationState(savedGame)}>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Tabs">
              {() => <Tabs player={player} isNewPlayer={isNewPlayer} onForget={handleForget} />}
            </Stack.Screen>
            <Stack.Screen name="HostSetup" component={HostSetupScreen} />
            <Stack.Screen name="JoinScan" component={JoinScanScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="BuyIn" component={BuyInScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="HostLobby" component={HostLobbyScreen} />
            <Stack.Screen name="Seat" component={SeatScreen} />
            <Stack.Screen name="CashOut" component={CashOutScreen} />
            <Stack.Screen name="Results" component={ResultsScreen} options={{ gestureEnabled: false }} />
          </Stack.Navigator>
        </NavigationContainer>
      </GameProvider>
    );
  } else {
    screen = <CreatePlayerScreen onCreated={handleCreated} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {screen}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  errorTitle: { color: colors.red, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  errorText: { color: colors.black, fontSize: 14, textAlign: 'center' },
  hint: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  retryButton: {
    marginTop: spacing.md,
    backgroundColor: colors.green,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.xl,
  },
  pressed: { opacity: 0.7 },
  retryText: { color: colors.white, fontSize: 16, fontWeight: '800' },
});
