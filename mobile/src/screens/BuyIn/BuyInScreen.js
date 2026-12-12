import * as Haptics from 'expo-haptics';
import { Component, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '../../api/client';
import { createSession, joinSession } from '../../api/sessions';
import { SIDE_CHIP_HEIGHT } from '../../components/SideChip';
import { formatPence } from '../../format';
import { useGame } from '../../gameContext';
import { stackPence } from '../../gameSetup';
import { goToTable } from '../../navigation';
import { colors, radius, spacing } from '../../theme';
import ChipColumn, { COLUMN_LABEL_HEIGHT, MAX_CHIPS } from './ChipColumn';

const useNativeDriver = Platform.OS !== 'web';

const MAX_PITCH = 10;
const MIN_PITCH = 3;
const STACK_HEADROOM = 30;
const SIDE_PADDING = spacing.md;
const MIN_COLUMN_WIDTH = 52;
const MAX_COLUMN_WIDTH = 64;
const SCROLLING_COLUMN_WIDTH = 60;

const SLIDE_MS = 420;
const FADE_STACKS_MS = 180;
// If the 3D scene never reports back, the player still gets their confirmation and a way out.
const FINISH_FALLBACK_MS = 6000;

function measure(ref) {
  return new Promise((resolve) => {
    if (!ref) resolve(null);
    else ref.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

// Loads the 3D table for the venue this game is set in.
function loadTable(venueId) {
  try {
    const table = require('./TableCanvas');
    return { Canvas: table.default, venue: table.venueById(venueId) };
  } catch {
    return null;
  }
}

// Turns a failed create or join into something the player can act on.
function buyInProblem(error, role) {
  if (error instanceof ApiError && error.status === 409) {
    return "The server says you're already in a game. Finish that one first.";
  }
  if (error instanceof ApiError && error.status === 404 && role === 'player') {
    return 'That game has finished or no longer exists.';
  }
  return error.message;
}

// A problem drawing the table shouldn't stop someone from finishing their buy-in.
class TableErrors extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Set your stack by dragging chips up each column, then buy in. Used by the host (which makes
// the game on the server) and by players joining from a QR code (which adds them to it).
// The server call happens first; only once it succeeds do your chips slide onto the table.
//
// route.params: { role: 'host' | 'player', chips, venueId, sessionId (players only),
//                 tableNames (players only: who's already sitting there) }
export default function BuyInScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { role, chips, venueId, sessionId, tableNames } = route.params;
  const { player, startGame } = useGame();

  const [table] = useState(() => loadTable(venueId));
  const TableCanvas = table?.Canvas;
  const [counts, setCounts] = useState(() => chips.map(() => 0));
  const [phase, setPhase] = useState('setting'); // setting, then sending, then buying, then done
  const [stackArea, setStackArea] = useState({ width: 0, height: 0 });
  const [piles, setPiles] = useState(null);

  const regionRefs = useRef([]);
  const finished = useRef(false);
  const fallbackTimer = useRef(null);

  const mergeX = useRef(chips.map(() => new Animated.Value(0))).current;
  const columnOpacity = useRef(new Animated.Value(1)).current;
  const pageOpacity = useRef(new Animated.Value(1)).current;
  const finishOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => () => clearTimeout(fallbackTimer.current), []);

  // Once the server has your buy-in there's no going back to change it.
  useEffect(() => {
    if (phase === 'setting') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [phase]);

  const onChangeCount = useCallback((index, next) => {
    setCounts((current) => current.map((count, i) => (i === index ? next : count)));
  }, []);

  const totalPence = stackPence(chips, counts);
  const hasChips = counts.some((count) => count > 0);

  // Fits five columns on the screen. Beyond what fits, the stacks scroll sideways instead.
  const available = stackArea.width;
  const fits = available === 0 || available / chips.length >= MIN_COLUMN_WIDTH;
  const columnWidth = fits
    ? Math.min(MAX_COLUMN_WIDTH, available / chips.length || MAX_COLUMN_WIDTH)
    : SCROLLING_COLUMN_WIDTH;

  // Sized so a full stack of 30 always fits, even on a short phone.
  const room = stackArea.height - COLUMN_LABEL_HEIGHT - STACK_HEADROOM - SIDE_CHIP_HEIGHT;
  const pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, room / (MAX_CHIPS - 1) || MAX_PITCH));

  // A light tap as each pile lands, and a stronger one for the last.
  const onPileLand = useCallback((isLast) => {
    const feedback = isLast
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    feedback.catch(() => {});
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    clearTimeout(fallbackTimer.current);
    Animated.timing(finishOpacity, {
      toValue: 1,
      duration: 280,
      useNativeDriver,
    }).start(() => setPhase('done'));
  }, [finishOpacity]);

  async function buyIn() {
    if (phase !== 'setting' || !hasChips) return;
    setPhase('sending');

    try {
      const response =
        role === 'host'
          ? await createSession(player.playerId, totalPence)
          : await joinSession(sessionId, player.playerId, totalPence);
      await startGame({
        sessionId: response.sessionId,
        sessionPlayerId: response.sessionPlayerId,
        role,
        buyin: totalPence,
        venueId: table?.venue?.id ?? venueId,
        chips,
      });
    } catch (error) {
      setPhase('setting');
      Alert.alert("Couldn't buy in", buyInProblem(error, role));
      return;
    }

    setPhase('buying');

    const regions = await Promise.all(chips.map((_, index) => measure(regionRefs.current[index])));

    // Each colour you bought keeps its own pile, with exactly the chips you picked.
    const filled = chips
      .map((chip, index) => ({ color: chip.color, count: counts[index], index }))
      .filter((stack) => stack.count > 0);
    setPiles(filled);
    fallbackTimer.current = setTimeout(finish, FINISH_FALLBACK_MS);

    // The stacks slide together and fade as the page clears to reveal the table behind it.
    const middle = regions.reduce((total, r) => total + r.x + r.width / 2, 0) / regions.length;
    const gap = columnWidth * 0.82;
    Animated.parallel([
      ...filled.map((pile, position) => {
        const region = regions[pile.index];
        return Animated.timing(mergeX[pile.index], {
          toValue:
            middle + (position - (filled.length - 1) / 2) * gap - (region.x + region.width / 2),
          duration: SLIDE_MS,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver,
        });
      }),
      Animated.timing(pageOpacity, { toValue: 0, duration: 300, useNativeDriver }),
      Animated.sequence([
        Animated.delay(SLIDE_MS - 100),
        Animated.timing(columnOpacity, { toValue: 0, duration: FADE_STACKS_MS, useNativeDriver }),
      ]),
    ]).start();

    if (!TableCanvas) finish();
  }

  const columns = chips.map((chip, index) => (
    <ChipColumn
      key={chip.color}
      ref={(element) => {
        regionRefs.current[index] = element;
      }}
      chip={chip}
      index={index}
      count={counts[index]}
      pitch={pitch}
      width={columnWidth}
      locked={phase !== 'setting'}
      mergeX={mergeX[index]}
      columnOpacity={columnOpacity}
      labelOpacity={pageOpacity}
      onChangeCount={onChangeCount}
    />
  ));

  return (
    <View style={styles.screen}>
      {TableCanvas ? (
        <TableErrors>
          <TableCanvas
            venue={table.venue}
            live={piles !== null}
            piles={piles}
            onPileLand={onPileLand}
            onSettled={finish}
          />
        </TableErrors>
      ) : null}

      {/* Covers the table while you set your stack, then fades away to reveal it. */}
      <Animated.View pointerEvents="none" style={[styles.backdrop, { opacity: pageOpacity }]} />

      <View
        pointerEvents={phase === 'setting' ? 'box-none' : 'none'}
        style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        <Animated.View style={[styles.header, { opacity: pageOpacity }]}>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Text style={styles.back}>‹ Back</Text>
          </Pressable>
          <Text style={styles.title}>Set your stack</Text>
          {role === 'player' && tableNames?.length ? (
            <Text style={styles.joining} numberOfLines={1}>
              Joining {tableNames.join(', ')}
            </Text>
          ) : null}
          <Text style={styles.total}>{formatPence(totalPence)}</Text>
        </Animated.View>

        <View
          style={styles.stackArea}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setStackArea({ width: width - SIDE_PADDING * 2, height });
          }}
        >
          {stackArea.height > 0 ? (
            fits ? (
              <View style={styles.columns}>{columns}</View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollColumns}
              >
                {columns}
              </ScrollView>
            )
          ) : null}

          {hasChips ? null : (
            <View pointerEvents="none" style={styles.hintWrap}>
              <Text style={styles.hint}>Slide up to add chips</Text>
            </View>
          )}
        </View>

        <Animated.View style={[styles.footer, { opacity: pageOpacity }]}>
          <Pressable
            accessibilityRole="button"
            disabled={!hasChips || phase !== 'setting'}
            onPress={buyIn}
            style={({ pressed }) => [
              styles.buyIn,
              !hasChips && styles.buyInDisabled,
              pressed && styles.pressed,
            ]}
          >
            {phase === 'sending' ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.buyInText}>
                {hasChips ? `Buy in ${formatPence(totalPence)}` : 'Buy in'}
              </Text>
            )}
          </Pressable>
        </Animated.View>
      </View>

      {piles ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[styles.finishText, { top: insets.top + spacing.sm, opacity: finishOpacity }]}
          >
            <Text style={styles.finishTitle}>You're in!</Text>
            <Text style={styles.finishTotal}>{formatPence(totalPence)}</Text>
          </Animated.View>
          {table?.venue ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.venuePanel,
                { top: insets.top + spacing.sm + 56, opacity: finishOpacity, backgroundColor: table.venue.theme.panel },
              ]}
            >
              <Text style={[styles.venueName, { color: table.venue.theme.text }]}>{table.venue.name}</Text>
              <Text style={[styles.venueTagline, { color: table.venue.theme.subtle }]}>{table.venue.tagline}</Text>
            </Animated.View>
          ) : null}

          <Animated.View
            pointerEvents={phase === 'done' ? 'auto' : 'none'}
            style={[
              styles.leaveWrap,
              { paddingBottom: insets.bottom + spacing.sm, opacity: finishOpacity },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => goToTable(navigation, role)}
              style={({ pressed }) => [styles.continue, pressed && styles.pressed]}
            >
              <Text style={styles.continueText}>
                {role === 'host' ? 'Invite your friends' : 'Take your seat'}
              </Text>
            </Pressable>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Stops dragging from highlighting the page's text in the browser preview.
  screen: { flex: 1, backgroundColor: colors.background, userSelect: 'none' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.background },
  page: { flex: 1 },
  pressed: { opacity: 0.7 },
  header: { alignItems: 'center', paddingHorizontal: SIDE_PADDING, paddingTop: spacing.md },
  backButton: { alignSelf: 'flex-start', marginBottom: spacing.xs },
  back: { color: colors.blue, fontSize: 16, fontWeight: '700' },
  title: { color: colors.black, fontSize: 28, fontWeight: '800', textAlign: 'center' },
  joining: { color: colors.muted, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  total: { color: colors.black, fontSize: 36, fontWeight: '800', textAlign: 'center', marginTop: 2 },
  stackArea: { flex: 1, marginTop: spacing.sm },
  columns: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: SIDE_PADDING,
  },
  scrollColumns: { flexGrow: 1, paddingHorizontal: SIDE_PADDING },
  hintWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '45%',
    alignItems: 'center',
  },
  hint: { color: colors.muted, fontSize: 16, fontWeight: '600' },
  footer: { paddingHorizontal: spacing.md, paddingVertical: 12 },
  buyIn: {
    alignItems: 'center',
    paddingVertical: 15,
    backgroundColor: colors.green,
    borderRadius: radius.md,
  },
  buyInDisabled: { backgroundColor: colors.inactive },
  buyInText: { color: colors.white, fontSize: 17, fontWeight: '800' },
  // On its own background, because the lamp's cord hangs behind it.
  finishText: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  finishTitle: { color: colors.black, fontSize: 24, fontWeight: '800' },
  finishTotal: { color: colors.black, fontSize: 28, fontWeight: '800' },
  leaveWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.md },
  continue: {
    alignItems: 'center',
    paddingVertical: 15,
    backgroundColor: colors.green,
    borderRadius: radius.md,
  },
  continueText: { color: colors.white, fontSize: 17, fontWeight: '800' },
  venuePanel: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  venueName: { fontSize: 18, fontWeight: '900', textAlign: 'center' },
  venueTagline: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
