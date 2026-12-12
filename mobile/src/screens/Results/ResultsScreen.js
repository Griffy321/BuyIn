import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSession } from '../../api/sessions';
import Chip from '../../components/Chip';
import { formatPence, formatPencePnL } from '../../format';
import { useGame } from '../../gameContext';
import { goHome } from '../../navigation';
import { colors, pnlColor, radius, spacing } from '../../theme';

// How the game went for everyone, biggest winner first. Opening this also clears the finished
// game from the phone, so Games offers Host and Join again.
// route.params: { sessionId }
export default function ResultsScreen({ navigation, route }) {
  const { sessionId } = route.params;
  const { game, leaveGame } = useGame();
  const [meId] = useState(game?.sessionPlayerId);
  const [session, setSession] = useState(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (game?.sessionId === sessionId) leaveGame();
  }, [game?.sessionId, sessionId, leaveGame]);

  const load = useCallback(async () => {
    setProblem('');
    try {
      setSession(await getSession(sessionId));
    } catch (error) {
      setProblem(error.message);
    }
  }, [sessionId]);

  useEffect(() => {
    load();
  }, [load]);

  const results = session
    ? session.players
        .map((player) => ({ ...player, result: (player.cashOut ?? 0) - player.buyin }))
        .sort((first, second) => second.result - first.result)
    : [];
  const me = results.find((player) => player.sessionPlayerId === meId);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Game over</Text>

        {me ? (
          <View style={styles.myResult}>
            <Text style={styles.myLabel}>
              {me.result > 0 ? 'You won' : me.result < 0 ? 'You lost' : 'You broke even'}
            </Text>
            <Text style={[styles.myValue, { color: pnlColor(me.result) }]}>{formatPencePnL(me.result)}</Text>
            <Text style={styles.myDetail}>
              In for {formatPence(me.buyin)}, out with {formatPence(me.cashOut ?? 0)}
            </Text>
          </View>
        ) : null}

        {session ? (
          <View style={styles.card}>
            {results.map((player, index) => (
              <View key={player.sessionPlayerId} style={styles.row}>
                <Chip color={index === 0 && player.result > 0 ? colors.green : colors.blue} size={28}>
                  <Text style={styles.position}>{index + 1}</Text>
                </Chip>
                <View style={styles.rowName}>
                  <Text style={styles.name} numberOfLines={1}>
                    {player.firstName}
                    {player.sessionPlayerId === meId ? ' (you)' : ''}
                  </Text>
                  <Text style={styles.detail}>
                    {formatPence(player.buyin)} → {formatPence(player.cashOut ?? 0)}
                  </Text>
                </View>
                <Text style={[styles.result, { color: pnlColor(player.result) }]}>{formatPencePnL(player.result)}</Text>
              </View>
            ))}
          </View>
        ) : problem ? (
          <View style={styles.problemBox}>
            <Text style={styles.problem}>Couldn't load the results: {problem}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={load}
              style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <ActivityIndicator color={colors.green} />
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={() => goHome(navigation)}
          style={({ pressed }) => [styles.done, pressed && styles.pressed]}
        >
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  pressed: { opacity: 0.7 },
  title: { color: colors.black, fontSize: 30, fontWeight: '800', textAlign: 'center', marginTop: spacing.sm },
  myResult: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  myLabel: { color: colors.muted, fontSize: 14, fontWeight: '700', textTransform: 'uppercase' },
  myValue: { fontSize: 40, fontWeight: '900' },
  myDetail: { color: colors.muted, fontSize: 14 },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  position: { color: colors.white, fontSize: 12, fontWeight: '800' },
  rowName: { flex: 1 },
  name: { color: colors.black, fontSize: 16, fontWeight: '700' },
  detail: { color: colors.muted, fontSize: 12 },
  result: { fontSize: 16, fontWeight: '800' },
  problemBox: { alignItems: 'center', gap: spacing.sm },
  problem: { color: colors.red, fontSize: 14, textAlign: 'center' },
  retry: { backgroundColor: colors.green, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: spacing.lg },
  retryText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  footer: { paddingHorizontal: spacing.md, paddingVertical: 12 },
  done: { alignItems: 'center', paddingVertical: 15, backgroundColor: colors.green, borderRadius: radius.md },
  doneText: { color: colors.white, fontSize: 17, fontWeight: '800' },
});
