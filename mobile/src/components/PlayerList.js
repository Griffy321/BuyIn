import { StyleSheet, Text, View } from 'react-native';
import { formatPence } from '../format';
import { colors, radius, spacing } from '../theme';
import Chip from './Chip';

// Everyone at the table and what they bought in for. `meId` highlights this phone's player.
// `players` are from GET /sessions/{id}; anyone already cashed out is left off.
export default function PlayerList({ players, meId, theme }) {
  const seated = players.filter((player) => player.cashOut === null);
  const panel = theme ? { backgroundColor: theme.panel, borderColor: 'transparent' } : null;
  const text = theme ? { color: theme.text } : null;
  const subtle = theme ? { color: theme.subtle } : null;

  return (
    <View style={[styles.card, panel]}>
      <Text style={[styles.heading, subtle]}>
        {seated.length === 1 ? '1 player at the table' : `${seated.length} players at the table`}
      </Text>
      {seated.map((player) => (
        <View key={player.sessionPlayerId} style={styles.row}>
          <Chip color={player.sessionPlayerId === meId ? colors.green : colors.blue} size={28}>
            <Text style={styles.initial}>{player.firstName?.[0]?.toUpperCase() ?? '?'}</Text>
          </Chip>
          <Text style={[styles.name, text]} numberOfLines={1}>
            {player.firstName}
            {player.sessionPlayerId === meId ? ' (you)' : ''}
          </Text>
          <Text style={[styles.amount, text]}>{formatPence(player.buyin)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 10,
  },
  heading: { color: colors.muted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  initial: { color: colors.white, fontSize: 12, fontWeight: '800' },
  name: { flex: 1, color: colors.black, fontSize: 16, fontWeight: '700' },
  amount: { color: colors.black, fontSize: 16, fontWeight: '800' },
});
