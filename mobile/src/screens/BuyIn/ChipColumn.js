import * as Haptics from 'expo-haptics';
import { forwardRef, memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import SideChip from '../../components/SideChip';
import { formatChipValue } from '../../gameSetup';
import { chipName, colors, spacing } from '../../theme';

export const MAX_CHIPS = 30;
export const COLUMN_LABEL_HEIGHT = 52;

const useNativeDriver = Platform.OS !== 'web';
const MAX_FLYING_CHIPS = 6;

function tick() {
  Haptics.selectionAsync().catch(() => {});
}

// A chip that has just landed: it falls from above and bounces onto the stack.
function DroppingChip({ color, width, bottom, seed }) {
  const fall = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fall, {
      toValue: 1,
      duration: 260,
      easing: Easing.bounce,
      useNativeDriver,
    }).start();
  }, [fall]);

  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [-44, 0] });
  return (
    <Animated.View style={[styles.chip, { bottom, transform: [{ translateY }] }]}>
      <SideChip color={color} width={width} seed={seed} />
    </Animated.View>
  );
}

// A chip that has just been removed: it spins up and off the stack, then disappears.
function FlyingChip({ color, width, bottom, seed, direction, onDone }) {
  const flight = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(flight, {
      toValue: 1,
      duration: 340,
      easing: Easing.out(Easing.quad),
      useNativeDriver,
    }).start(onDone);
    // onDone only needs to be the one from the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flight]);

  const transform = [
    { translateX: flight.interpolate({ inputRange: [0, 1], outputRange: [0, direction * 46] }) },
    { translateY: flight.interpolate({ inputRange: [0, 1], outputRange: [0, -84] }) },
    {
      rotate: flight.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', `${direction * 75}deg`],
      }),
    },
  ];
  const opacity = flight.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 1, 0] });

  return (
    <Animated.View pointerEvents="none" style={[styles.chip, { bottom, opacity, transform }]}>
      <SideChip color={color} width={width} seed={seed} />
    </Animated.View>
  );
}

// One draggable stack. Dragging up adds chips and dragging down removes them, one at a time,
// with the top of the stack following your finger.
const ChipColumn = forwardRef(function ChipColumn(
  { chip, index, count, pitch, width, locked, mergeX, columnOpacity, labelOpacity, onChangeCount },
  regionRef
) {
  const [flying, setFlying] = useState([]);
  const previousCount = useRef(count);
  const nextFlyingId = useRef(0);

  // The drag handlers are only created once, so they read the latest values from here.
  const latest = useRef({});
  latest.current = { count, pitch, index, locked, onChangeCount };
  const dragStart = useRef(0);

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        !latest.current.locked && Math.abs(gesture.dy) > 4 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderGrant: () => {
        dragStart.current = latest.current.count;
      },
      onPanResponderMove: (_, gesture) => {
        const { count: current, pitch: step, index: column, onChangeCount: change } = latest.current;
        const moved = Math.round(-gesture.dy / step);
        const next = Math.min(Math.max(dragStart.current + moved, 0), MAX_CHIPS);
        if (next !== current) change(column, next);
      },
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  useEffect(() => {
    const previous = previousCount.current;
    previousCount.current = count;
    if (count === previous) return;
    tick();

    if (count < previous) {
      const launched = [];
      for (let position = previous - 1; position >= count; position--) {
        nextFlyingId.current += 1;
        launched.push({
          id: nextFlyingId.current,
          position,
          direction: nextFlyingId.current % 2 === 0 ? 1 : -1,
        });
      }
      setFlying((current) => [...current, ...launched].slice(-MAX_FLYING_CHIPS));
    }
  }, [count]);

  const chips = [];
  for (let position = 0; position < count; position++) {
    chips.push(
      <DroppingChip
        key={position}
        color={chip.color}
        width={width - 8}
        bottom={position * pitch}
        seed={position}
      />
    );
  }

  const name = chipName(chip.color);

  return (
    <Animated.View
      {...responder.panHandlers}
      testID={`stack-${name}`}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`${name} chips, worth ${formatChipValue(chip.value)} each`}
      accessibilityValue={{ text: `${count} chips` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        const change = event.nativeEvent.actionName === 'increment' ? 1 : -1;
        const next = Math.min(Math.max(count + change, 0), MAX_CHIPS);
        if (next !== count) onChangeCount(index, next);
      }}
      style={[
        styles.column,
        { width, zIndex: flying.length > 0 ? 10 : 1, transform: [{ translateX: mergeX }] },
      ]}
    >
      <Animated.View
        ref={regionRef}
        collapsable={false}
        style={[styles.region, { opacity: columnOpacity }]}
      >
        {chips}
        {flying.map((chipInFlight) => (
          <FlyingChip
            key={chipInFlight.id}
            color={chip.color}
            width={width - 8}
            bottom={chipInFlight.position * pitch}
            seed={chipInFlight.position}
            direction={chipInFlight.direction}
            onDone={() =>
              setFlying((current) => current.filter((other) => other.id !== chipInFlight.id))
            }
          />
        ))}
      </Animated.View>

      <Animated.View style={[styles.labels, { opacity: labelOpacity }]}>
        <Text style={styles.count}>{count}</Text>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {formatChipValue(chip.value)}
        </Text>
      </Animated.View>
    </Animated.View>
  );
});

export default memo(ChipColumn);

const styles = StyleSheet.create({
  column: { height: '100%', alignItems: 'center' },
  region: { flex: 1, alignSelf: 'stretch', alignItems: 'center' },
  chip: { position: 'absolute' },
  labels: {
    height: COLUMN_LABEL_HEIGHT,
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopColor: colors.inactive,
    borderTopWidth: 1,
  },
  count: { color: colors.black, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  value: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: 1 },
});
