import { colors } from './theme';

// Chips are { color, value }, where value is in pounds (e.g. 0.25) because that's what the host
// types and what the chip stacks show. Anything sent to the server is converted to pence first.
export const DEFAULT_CHIPS = [
  { color: colors.white, value: 0.25 },
  { color: colors.red, value: 0.5 },
  { color: colors.green, value: 1 },
  { color: colors.blue, value: 2 },
  { color: colors.black, value: 5 },
];

export function chipPence(chip) {
  return Math.round(chip.value * 100);
}

// What a pile of chips is worth in pence. `counts[i]` is how many of `chips[i]` there are.
export function stackPence(chips, counts) {
  return chips.reduce((total, chip, index) => total + (counts[index] ?? 0) * chipPence(chip), 0);
}

export function formatChipValue(value) {
  return Number.isInteger(value) ? `£${value}` : `£${value.toFixed(2)}`;
}

// Turns what the host typed into pounds, or null if it isn't a usable amount.
export function parseChipValue(text) {
  const trimmed = text.trim();
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value > 0 ? value : null;
}
