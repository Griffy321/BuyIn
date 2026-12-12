import { useEffect } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import Chip from '../../components/Chip';
import PlayerList from '../../components/PlayerList';
import { formatPence } from '../../format';
import { useGame } from '../../gameContext';
import { formatChipValue } from '../../gameSetup';
import { useSession } from '../../hooks/useSession';
import { makeInvite } from '../../invite';
import { goHome, goToResults } from '../../navigation';
import { colors, radius, spacing } from '../../theme';
import { venueInfo } from '../Venues/venueInfo';

// The host's home for the whole game: the QR code friends scan to join, who's at the table,
// and the button to end the game and cash everyone out.
export default function HostLobbyScreen({ navigation }) {
  const { game, leaveGame } = useGame();
  const { session, problem, missing } = useSession(game?.sessionId);
  const venue = venueInfo(game?.venueId);

  useEffect(() => {
    if (session?.isSettled) goToResults(navigation, game.sessionId);
  }, [session?.isSettled, navigation, game?.sessionId]);

  useEffect(() => {
    if (!missing) return;
    Alert.alert('Game not found', "The server doesn't have this game any more, so it's been cleared from your phone.");
    leaveGame().then(() => goHome(navigation));
  }, [missing, leaveGame, navigation]);

  if (!game) return null;

  const seatedCount = session ? session.players.filter((player) => player.cashOut === null).length : 0;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : goHome(navigation))}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.back}>‹ Home</Text>
          </Pressable>
          <Text style={[styles.venue, { backgroundColor: venue.theme.background, color: venue.theme.accent }]}>
            {venue.name}
          </Text>
        </View>

        <Text style={styles.title}>You're hosting</Text>
        <Text style={styles.subtitle}>Friends scan this from Games → Join a game</Text>

        <View style={styles.qrCard}>
          <QRCode value={makeInvite(game)} size={200} ecl="M" />
        </View>

        <View style={styles.chips}>
          {game.chips.map((chip) => (
            <View key={chip.color} style={styles.chipItem}>
              <Chip color={chip.color} size={34} />
              <Text style={styles.chipValue}>{formatChipValue(chip.value)}</Text>
            </View>
          ))}
        </View>

        {session ? (
          <>
            <View style={styles.pot}>
              <Text style={styles.potLabel}>Cash in play</Text>
              <Text style={styles.potValue}>{formatPence(session.cashInPlay)}</Text>
            </View>
            <PlayerList players={session.players} meId={game.sessionPlayerId} />
          </>
        ) : (
          <ActivityIndicator color={colors.green} />
        )}
        {problem ? <Text style={styles.problem}>Can't reach the server: {problem}</Text> : null}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          disabled={!session}
          onPress={() => navigation.navigate('CashOut')}
          style={({ pressed }) => [styles.end, pressed && styles.pressed]}
        >
          <Text style={styles.endText}>
            {seatedCount > 1 ? 'End game and cash out' : 'End game'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { alignItems: 'center', padding: spacing.md, gap: 12 },
  topRow: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { color: colors.blue, fontSize: 16, fontWeight: '700' },
  venue: {
    fontSize: 13,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  title: { color: colors.black, fontSize: 26, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: -8, textAlign: 'center' },
  qrCard: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  chipItem: { alignItems: 'center', gap: 2 },
  chipValue: { color: colors.black, fontSize: 12, fontWeight: '700' },
  pot: { alignItems: 'center' },
  potLabel: { color: colors.muted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  potValue: { color: colors.black, fontSize: 30, fontWeight: '800' },
  problem: { color: colors.red, fontSize: 13, textAlign: 'center' },
  footer: { paddingHorizontal: spacing.md, paddingVertical: 12 },
  end: {
    alignItems: 'center',
    paddingVertical: 15,
    backgroundColor: colors.white,
    borderColor: colors.red,
    borderWidth: 2,
    borderRadius: radius.md,
  },
  pressed: { opacity: 0.7 },
  endText: { color: colors.red, fontSize: 16, fontWeight: '800' },
});
