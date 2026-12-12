// A tiny 5 by 7 pixel alphabet, just the letters the alley's neon signs need. '#' is a lit
// pixel. There are no fonts on the phone, so lettering is built from these.
export const LETTERS = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
};

export const LETTER_COLUMNS = 5;
export const LETTER_ROWS = 7;

// The lit pixels of a word as [column, row] pairs, with row 0 at the top. `stacked` puts the
// letters one above another, like a tall hotel sign, instead of side by side.
// Returns one list of pixels per letter, so single letters can be lit separately.
export function wordPixels(word, { stacked = false, letterGap = 1 } = {}) {
  return [...word].map((letter, letterIndex) => {
    const pixels = [];
    LETTERS[letter].forEach((row, rowIndex) => {
      [...row].forEach((pixel, columnIndex) => {
        if (pixel !== '#') return;
        const column = stacked ? columnIndex : letterIndex * (LETTER_COLUMNS + letterGap) + columnIndex;
        const rowFromTop = stacked ? letterIndex * (LETTER_ROWS + letterGap) + rowIndex : rowIndex;
        pixels.push([column, rowFromTop]);
      });
    });
    return pixels;
  });
}
