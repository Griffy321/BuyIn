import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

export const SIDE_CHIP_HEIGHT = 12;
const MARK_POSITIONS = [12, 45, 78];

// One chip seen edge-on, as it looks in a real stack, with white marks around the rim.
// Real chips never sit perfectly lined up, so `seed` turns each one slightly differently.
function SideChip({ color, width, seed = 0, height = SIDE_CHIP_HEIGHT }) {
  const isWhite = color === colors.white;
  const markColor = isWhite ? colors.border : colors.white;
  const turn = ((seed * 7) % 5 - 2) * 4;

  return (
    <View
      style={[
        styles.chip,
        { width, height, borderRadius: height / 4, backgroundColor: color },
        isWhite && styles.whiteChip,
      ]}
    >
      {MARK_POSITIONS.map((position) => (
        <View
          key={position}
          style={[styles.mark, { left: `${position + turn}%`, backgroundColor: markColor }]}
        />
      ))}
      <View style={[styles.shade, { height: height / 6 }]} />
    </View>
  );
}

export default memo(SideChip);

const styles = StyleSheet.create({
  chip: {
    borderColor: 'rgba(0,0,0,0.28)',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  whiteChip: { borderColor: colors.inactive },
  mark: { position: 'absolute', top: 0, bottom: 0, width: '10%' },
  // A slightly darker bottom edge so neighbouring chips read as separate chips.
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
});
