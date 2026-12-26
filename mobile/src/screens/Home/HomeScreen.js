import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Card from '../../components/Card';
import Chip from '../../components/Chip';
import GamesPlayedCard from '../../components/GamesPlayedCard';
import PnLChart from '../../components/PnLChart';
import SpinningChip from '../../components/SpinningChip';
import { chipOrder, colors, spacing } from '../../theme';

// The player's home: greeting, lifetime P&L chart, games played.
//
// `player` is { playerId, firstName, lastName } from GET /players/{id} (or from the create screen).
// `isNewPlayer` is true straight after creating a player, so the greeting can say welcome
// instead of welcome back.
//
// TODO once the server can return a player's games: pass the real list in here. Until then
// every player has no games, so the chart shows its empty state and the count is 0.
export default function HomeScreen({ player, isNewPlayer }) {
  const games = [];
  const runningTotals = toRunningTotals(games);

  const firstName = player.firstName || 'there';
  const initial = player.firstName ? player.firstName[0].toUpperCase() : '?';

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <SpinningChip label={initial} />
          <View style={styles.headerText}>
            <Text style={styles.greeting} numberOfLines={1}>
              {isNewPlayer ? `Welcome, ${firstName}!` : `Hey ${firstName}!`}
            </Text>
            <Text style={styles.subtitle}>
              {isNewPlayer ? "You're all set. Pull up a chair" : 'Good to see you back at the table'}
            </Text>
          </View>
        </View>

        <Card>
          <PnLChart totals={runningTotals} />
        </Card>

        <GamesPlayedCard count={games.length} />

        <View style={styles.chipRow}>
          {chipOrder.map((color) => (
            <Chip key={color} color={color} size={44} />
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// Your total after each game, oldest first, which is what the chart draws.
function toRunningTotals(games) {
  let total = 0;
  return games.map((game) => (total += game.profit));
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  headerText: { flex: 1 },
  greeting: { color: colors.black, fontSize: 26, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: 2 },
  chipRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: 'auto',
    paddingTop: spacing.md,
  },
});
