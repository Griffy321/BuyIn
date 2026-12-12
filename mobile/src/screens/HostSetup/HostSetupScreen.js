import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Chip from '../../components/Chip';
import { DEFAULT_CHIPS, parseChipValue } from '../../gameSetup';
import { randomVenueId } from '../Venues/venueInfo';
import { chipName, chipPalette, colors, radius, spacing } from '../../theme';

function valueToText(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function ChipRow({ row, isPicking, availableColors, canRemove, onTogglePicker, onPickColor, onChangeValue, onRemove }) {
  const name = chipName(row.color);
  const showError = row.valueText !== '' && parseChipValue(row.valueText) === null;

  return (
    <View style={styles.rowCard}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Change colour of ${name} chip`}
          hitSlop={6}
          onPress={onTogglePicker}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Chip color={row.color} size={44} />
        </Pressable>
        <Text style={styles.chipName}>{name}</Text>
        <View style={[styles.valueBox, showError && styles.valueBoxError]}>
          <Text style={styles.pound}>£</Text>
          <TextInput
            accessibilityLabel={`Value of ${name} chip in pounds`}
            keyboardType="decimal-pad"
            maxLength={7}
            onChangeText={onChangeValue}
            placeholder="0.00"
            placeholderTextColor={colors.inactive}
            selectTextOnFocus
            style={styles.valueInput}
            value={row.valueText}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name} chip`}
          disabled={!canRemove}
          hitSlop={8}
          onPress={onRemove}
          style={[styles.remove, !canRemove && styles.removeHidden]}
        >
          <Text style={styles.removeText}>×</Text>
        </Pressable>
      </View>

      {isPicking ? (
        <View style={styles.picker}>
          {availableColors.length === 0 ? (
            <Text style={styles.pickerEmpty}>Every colour is already in use</Text>
          ) : (
            availableColors.map((option) => (
              <Pressable
                key={option.hex}
                accessibilityRole="button"
                accessibilityLabel={`Use ${option.name}`}
                hitSlop={4}
                onPress={() => onPickColor(option.hex)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Chip color={option.hex} size={38} />
              </Pressable>
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}

// Step 1 of hosting: say what each chip on your table is worth. Next comes your own buy-in,
// and the game is only made on the server once you've bought in.
export default function HostSetupScreen({ navigation }) {
  const nextId = useRef(DEFAULT_CHIPS.length);
  const [rows, setRows] = useState(() =>
    DEFAULT_CHIPS.map((chip, index) => ({ id: index, color: chip.color, valueText: valueToText(chip.value) }))
  );
  const [pickingId, setPickingId] = useState(null);

  const usedColors = rows.map((row) => row.color);
  const availableColors = chipPalette.filter((option) => !usedColors.includes(option.hex));
  const allValid = rows.every((row) => parseChipValue(row.valueText) !== null);

  const updateRow = (id, change) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...change } : row)));

  function addChip() {
    const id = nextId.current++;
    setRows((current) => [...current, { id, color: availableColors[0].hex, valueText: '' }]);
    setPickingId(null);
  }

  function startGame() {
    const chips = rows.map((row) => ({ color: row.color, value: parseChipValue(row.valueText) }));
    navigation.navigate('BuyIn', { role: 'host', chips, venueId: randomVenueId() });
  }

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
            <Text style={styles.back}>‹ Games</Text>
          </Pressable>
          <Text style={styles.title}>Set up your chips</Text>
          <Text style={styles.subtitle}>Match the chips on your table. Tap a chip to change its colour.</Text>

          {rows.map((row) => (
            <ChipRow
              key={row.id}
              row={row}
              isPicking={pickingId === row.id}
              availableColors={availableColors}
              canRemove={rows.length > 1}
              onTogglePicker={() => setPickingId(pickingId === row.id ? null : row.id)}
              onPickColor={(hex) => {
                updateRow(row.id, { color: hex });
                setPickingId(null);
              }}
              onChangeValue={(valueText) => updateRow(row.id, { valueText })}
              onRemove={() => {
                setRows((current) => current.filter((other) => other.id !== row.id));
                setPickingId(null);
              }}
            />
          ))}

          {availableColors.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={addChip}
              style={({ pressed }) => [styles.addChip, pressed && styles.pressed]}
            >
              <Text style={styles.addChipText}>+ Add a chip</Text>
            </Pressable>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          {allValid ? null : <Text style={styles.hint}>Give every chip a value above £0</Text>}
          <Pressable
            accessibilityRole="button"
            disabled={!allValid}
            onPress={startGame}
            style={({ pressed }) => [
              styles.start,
              !allValid && styles.startDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.startText}>Next: your buy-in</Text>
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
  title: { color: colors.black, fontSize: 28, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 14, marginBottom: spacing.sm },
  rowCard: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chipName: { flex: 1, color: colors.black, fontSize: 16, fontWeight: '700' },
  valueBox: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 92,
    height: 44,
    paddingHorizontal: 10,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  valueBoxError: { borderColor: colors.red },
  pound: { color: colors.muted, fontSize: 16, fontWeight: '700', marginRight: 2 },
  valueInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    color: colors.black,
    fontSize: 16,
    fontWeight: '700',
  },
  remove: { width: 24, height: 44, alignItems: 'center', justifyContent: 'center' },
  removeHidden: { opacity: 0 },
  removeText: { color: colors.muted, fontSize: 24, lineHeight: 28 },
  picker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: spacing.sm,
    borderTopColor: colors.border,
    borderTopWidth: 1,
  },
  pickerEmpty: { color: colors.muted, fontSize: 14 },
  addChip: {
    alignItems: 'center',
    paddingVertical: 14,
    borderColor: colors.blue,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  addChipText: { color: colors.blue, fontSize: 15, fontWeight: '700' },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderTopColor: colors.border,
    borderTopWidth: 1,
  },
  hint: { color: colors.red, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  start: {
    alignItems: 'center',
    paddingVertical: 15,
    backgroundColor: colors.green,
    borderRadius: radius.md,
  },
  startDisabled: { backgroundColor: colors.inactive },
  startText: { color: colors.white, fontSize: 17, fontWeight: '800' },
});
