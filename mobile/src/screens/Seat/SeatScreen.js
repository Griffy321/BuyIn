import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerList from '../../components/PlayerList';
import { formatPence } from '../../format';
import { useGame } from '../../gameContext';
import { useSession } from '../../hooks/useSession';
import { goHome, goToResults } from '../../navigation';
import { spacing } from '../../theme';
import { venueInfo } from '../Venues/venueInfo';

// A player's seat while the game runs, dressed in the venue's colours. It checks the server
// every few seconds, and moves on to the results by itself when the host ends the game.
export default function SeatScreen({ navigation }) {
  const { game, leaveGame } = useGame();
  const { session, problem, missing } = useSession(game?.sessionId);
  const venue = venueInfo(game?.venueId);
  const theme = venue.theme;

  useEffect(() => {
    if (session?.isSettled) goToResults(navigation, game.sessionId);
  }, [session?.isSettled, navigation, game?.sessionId]);

  useEffect(() => {
    if (!missing) return;
    Alert.alert('Game not found', "The server doesn't have this game any more, so it's been cleared from your phone.");
    leaveGame().then(() => goHome(navigation));
  }, [missing, leaveGame, navigation]);

  if (!game) return null;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : goHome(navigation))}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Text style={[styles.back, { color: theme.accent }]}>‹ Home</Text>
        </Pressable>

        <View style={styles.header}>
          <Text style={[styles.venueName, { color: theme.text }]}>{venue.name}</Text>
          <Text style={[styles.tagline, { color: theme.subtle }]}>{venue.tagline}</Text>
        </View>

        <View style={[styles.stack, { backgroundColor: theme.panel, borderColor: theme.accent }]}>
          <Text style={[styles.stackLabel, { color: theme.subtle }]}>You're in for</Text>
          <Text style={[styles.stackValue, { color: theme.accent }]}>{formatPence(game.buyin)}</Text>
        </View>

        {session ? (
          <>
            <Text style={[styles.pot, { color: theme.text }]}>
              {formatPence(session.cashInPlay)} on the table
            </Text>
            <PlayerList players={session.players} meId={game.sessionPlayerId} theme={theme} />
          </>
        ) : (
          <ActivityIndicator color={theme.accent} />
        )}

        <View style={[styles.info, { backgroundColor: theme.panel }]}>
          <Text style={[styles.infoText, { color: theme.subtle }]}>
            When the game ends, the host counts everyone's chips and your result shows up here.
          </Text>
          <Text style={[styles.infoText, { color: theme.subtle }]}>
            Heading off early? Leave your chips with the host and they'll cash you out at the end.
          </Text>
        </View>

        {problem ? <Text style={styles.problem}>Can't reach the server: {problem}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md },
  backButton: { alignSelf: 'flex-start' },
  back: { fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.7 },
  header: { alignItems: 'center' },
  venueName: { fontSize: 28, fontWeight: '900', textAlign: 'center', letterSpacing: 0.5 },
  tagline: { fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  stack: { alignItems: 'center', paddingVertical: spacing.md, borderRadius: 18, borderWidth: 2 },
  stackLabel: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  stackValue: { fontSize: 40, fontWeight: '900' },
  pot: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  info: { borderRadius: 14, padding: spacing.md, gap: spacing.sm },
  infoText: { fontSize: 14, lineHeight: 20 },
  problem: { color: '#FF8A8A', fontSize: 13, textAlign: 'center' },
});
