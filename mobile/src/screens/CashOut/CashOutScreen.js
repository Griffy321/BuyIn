import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { endSession } from '../../api/sessions';
import Chip from '../../components/Chip';
import { formatPence, formatPencePnL } from '../../format';
import { useGame } from '../../gameContext';
import { formatChipValue, stackPence } from '../../gameSetup';
import { useSession } from '../../hooks/useSession';
import { goToResults } from '../../navigation';
import { chipName, colors, pnlColor, radius, spacing } from '../../theme';

const MAX_DIGITS = 4;

// Text box contents → a chip count. Blank counts as no chips.
function toCount(text) {
  const count = parseInt(text, 10);
  return Number.isNaN(count) ? 0 : count;
}

function PlayerCount({ player, chips, texts, onChangeText }) {
  const counts = chips.map((_, index) => toCount(texts?.[index] ?? ''));
  const total = stackPence(chips, counts);
  const difference = total - player.buyin;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardName}>
          <Text style={styles.name} numberOfLines={1}>{player.firstName}</Text>
          <Text style={styles.buyin}>In for {formatPence(player.buyin)}</Text>
        </View>
        <View style={styles.cardTotal}>
          <Text style={styles.total}>{formatPence(total)}</Text>
          <Text style={[styles.difference, { color: pnlColor(difference) }]}>{formatPencePnL(difference)}</Text>
        </View>
      </View>

      <View style={styles.chipRow}>
        {chips.map((chip, index) => (
          <View key={chip.color} style={styles.chipCell}>
            <Chip color={chip.color} size={26} />
            <Text style={styles.chipValue}>{formatChipValue(chip.value)}</Text>
            <TextInput
              accessibilityLabel={`${player.firstName}'s ${chipName(chip.color)} chips`}
              keyboardType="number-pad"
              maxLength={MAX_DIGITS}
              onChangeText={(text) => onChangeText(index, text.replace(/[^0-9]/g, ''))}
              placeholder="0"
              placeholderTextColor={colors.inactive}
              selectTextOnFocus
              style={styles.countInput}
              value={texts?.[index] ?? ''}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

// The host counts each player's chips, colour by colour. The game can only end once every chip
// on the table is accounted for, because the server checks the cash outs add up to the cash in play.
export default function CashOutScreen({ navigation }) {
  const { game } = useGame();
  const { session } = useSession(game?.sessionId);
  // { [sessionPlayerId]: ['3', '', '12', ...] }, one text per chip colour
  const [countTexts, setCountTexts] = useState({});
  const [sending, setSending] = useState(false);

  if (!game) return null;

  const chips = game.chips;
  const seated = session ? session.players.filter((player) => player.cashOut === null) : [];

  const cashOuts = seated.map((player) => {
    const counts = chips.map((_, index) => toCount(countTexts[player.sessionPlayerId]?.[index] ?? ''));
    return { sessionPlayerId: player.sessionPlayerId, cashOut: stackPence(chips, counts) };
  });
  const counted = cashOuts.reduce((total, entry) => total + entry.cashOut, 0);
  const inPlay = seated.reduce((total, player) => total + player.buyin, 0);
  const left = inPlay - counted;
  const balanced = session !== null && left === 0;

  function changeCount(sessionPlayerId, index, text) {
    setCountTexts((current) => {
      const texts = [...(current[sessionPlayerId] ?? chips.map(() => ''))];
      texts[index] = text;
      return { ...current, [sessionPlayerId]: texts };
    });
  }

  async function sendCashOuts() {
    setSending(true);
    try {
      await endSession(game.sessionId, cashOuts);
      goToResults(navigation, game.sessionId);
    } catch (error) {
      setSending(false);
      Alert.alert("Couldn't end the game", error.message);
    }
  }

  function confirmEnd() {
    Alert.alert('End the game?', 'Everyone is cashed out with these amounts. This can’t be undone.', [
      { text: 'Keep counting', style: 'cancel' },
      { text: 'End game', style: 'destructive', onPress: sendCashOuts },
    ]);
  }

  let status;
  if (left > 0) status = `${formatPence(left)} still to count`;
  else if (left < 0) status = `${formatPence(-left)} too much counted`;
  else status = 'Every chip is counted';

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => navigation.goBack()}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.back}>‹ Back to the game</Text>
          </Pressable>
          <Text style={styles.title}>Cash everyone out</Text>
          <Text style={styles.subtitle}>Count each player's chips by colour. Leave a box blank for none.</Text>

          {session ? (
            seated.map((player) => (
              <PlayerCount
                key={player.sessionPlayerId}
                player={player}
                chips={chips}
                texts={countTexts[player.sessionPlayerId]}
                onChangeText={(index, text) => changeCount(player.sessionPlayerId, index, text)}
              />
            ))
          ) : (
            <ActivityIndicator color={colors.green} />
          )}
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <Text style={styles.footerLabel}>
              Counted {formatPence(counted)} of {formatPence(inPlay)}
            </Text>
            <Text style={[styles.footerStatus, { color: balanced ? colors.green : colors.red }]}>{status}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={!balanced || sending}
            onPress={confirmEnd}
            style={({ pressed }) => [styles.end, !balanced && styles.endDisabled, pressed && styles.pressed]}
          >
            {sending ? <ActivityIndicator color={colors.white} /> : <Text style={styles.endText}>End game</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.sm },
  pressed: { opacity: 0.7 },
  back: { color: colors.blue, fontSize: 16, fontWeight: '700', marginBottom: spacing.xs },
  title: { color: colors.black, fontSize: 26, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 14, marginBottom: spacing.xs },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 12,
    gap: 10,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardName: { flex: 1 },
  name: { color: colors.black, fontSize: 17, fontWeight: '800' },
  buyin: { color: colors.muted, fontSize: 13 },
  cardTotal: { alignItems: 'flex-end' },
  total: { color: colors.black, fontSize: 18, fontWeight: '800' },
  difference: { fontSize: 13, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  // Five of these fit on one line of a 360-wide phone.
  chipCell: { width: 52, alignItems: 'center', gap: 2 },
  chipValue: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  countInput: {
    width: 48,
    height: 38,
    padding: 0,
    textAlign: 'center',
    color: colors.black,
    fontSize: 16,
    fontWeight: '700',
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderTopColor: colors.border,
    borderTopWidth: 1,
  },
  footerRow: { gap: 2 },
  footerLabel: { color: colors.black, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  footerStatus: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  end: { alignItems: 'center', paddingVertical: 15, backgroundColor: colors.red, borderRadius: radius.md },
  endDisabled: { backgroundColor: colors.inactive },
  endText: { color: colors.white, fontSize: 17, fontWeight: '800' },
});
