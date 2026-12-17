import { DEFAULT_CHIPS, chipPence, stackPence, formatChipValue, parseChipValue } from '../gameSetup';
import { formatPence, formatPencePnL } from '../format';

// Every amount sent to the server is pence, so these are the sums that decide what people owe.

describe('chipPence', () => {
  it('turns a chip value in pounds into whole pence', () => {
    expect(chipPence({ value: 0.25 })).toBe(25);
    expect(chipPence({ value: 5 })).toBe(500);
  });

  it('rounds away floating point noise', () => {
    expect(chipPence({ value: 0.1 + 0.2 })).toBe(30);
  });
});

describe('stackPence', () => {
  it('adds up a pile of chips', () => {
    // 3 x 25p + 1 x 50p + 0 x £1 + 2 x £2 + 1 x £5
    expect(stackPence(DEFAULT_CHIPS, [3, 1, 0, 2, 1])).toBe(1025);
  });

  it('treats missing counts as zero', () => {
    expect(stackPence(DEFAULT_CHIPS, [4])).toBe(100);
    expect(stackPence(DEFAULT_CHIPS, [])).toBe(0);
  });
});

describe('parseChipValue', () => {
  it('accepts amounts in pounds with up to 2 decimal places', () => {
    expect(parseChipValue('5')).toBe(5);
    expect(parseChipValue(' 0.25 ')).toBe(0.25);
    expect(parseChipValue('.5')).toBe(0.5);
  });

  it('rejects anything that is not a usable amount', () => {
    expect(parseChipValue('')).toBeNull();
    expect(parseChipValue('0')).toBeNull();
    expect(parseChipValue('-1')).toBeNull();
    expect(parseChipValue('1.234')).toBeNull();
    expect(parseChipValue('£1')).toBeNull();
    expect(parseChipValue('abc')).toBeNull();
  });
});

describe('formatChipValue', () => {
  it('shows whole pounds without decimals and the rest with 2', () => {
    expect(formatChipValue(5)).toBe('£5');
    expect(formatChipValue(0.5)).toBe('£0.50');
  });
});

describe('formatPence', () => {
  it('shows pence as pounds with thousands separators', () => {
    expect(formatPence(2050)).toBe('£20.50');
    expect(formatPence(123456)).toBe('£1,234.56');
    expect(formatPence(0)).toBe('£0.00');
    expect(formatPence(-400)).toBe('-£4.00');
  });
});

describe('formatPencePnL', () => {
  it('always shows the sign of a profit or loss', () => {
    expect(formatPencePnL(1250)).toBe('+£12.50');
    expect(formatPencePnL(-400)).toBe('-£4.00');
    expect(formatPencePnL(0)).toBe('£0.00');
  });
});
