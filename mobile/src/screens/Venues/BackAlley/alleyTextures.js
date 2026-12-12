import { fractalNoise, paintTexture, puffTexture, valueNoise, woodTexture, grainTexture } from '../kit';

// Every texture in the alley, painted pixel by pixel once when the scene opens.
// They are small (64 or 128 pixels) so building them is quick on a phone.

function clamp(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function mix(from, to, amount) {
  return from.map((channel, index) => channel + (to[index] - channel) * amount);
}

// Old bricks in a mix of reds and soot browns, with dark mortar and rain streaks running down.
function wetBrickTexture() {
  const rows = 16;
  const columns = 4;
  const brickColours = [
    [122, 58, 44],
    [96, 46, 38],
    [138, 74, 52],
    [70, 44, 40],
    [108, 64, 50],
  ];
  return paintTexture(
    128,
    (u, v) => {
      const row = Math.floor(v * rows);
      const across = u * columns + (row % 2) * 0.5;
      const inRow = v * rows - row;
      const inBrick = across - Math.floor(across);
      const mortar = inRow < 0.12 || inBrick < 0.04;
      const pick = valueNoise(Math.floor(across) % columns, row, 7) * brickColours.length;
      const grit = fractalNoise(u, v, { scale: 10, octaves: 3, seed: 5 });
      // Dark streaks where rain runs down the wall, in columns.
      const streak = valueNoise(u * 24, 0.5, 11, 24) * fractalNoise(u, v, { scale: 3, seed: 12 });
      let colour = mortar ? [52, 50, 54] : brickColours[Math.floor(pick) % brickColours.length];
      colour = colour.map((channel) => channel * (0.7 + grit * 0.5));
      colour = mix(colour, [30, 32, 40], Math.min(1, streak * 0.9));
      return colour.map(clamp);
    },
    { repeat: [9, 3] }
  );
}

// Wet black tarmac with gravel specks and a few cracks.
function tarmacTexture() {
  return paintTexture(
    128,
    (u, v) => {
      const patch = fractalNoise(u, v, { scale: 4, seed: 21 });
      const speck = valueNoise(u * 64, v * 64, 22, 64);
      const crack = Math.abs(fractalNoise(u, v, { scale: 3, octaves: 3, seed: 23 }) - 0.5) < 0.012;
      let level = 46 + patch * 40 + (speck > 0.82 ? 30 : 0);
      if (crack) level = 18;
      return [clamp(level * 0.92), clamp(level * 0.95), clamp(level * 1.05)];
    },
    { repeat: [2, 9] }
  );
}

// Where the puddles are: clear everywhere except blotchy pools.
function puddleTexture() {
  return paintTexture(
    128,
    (u, v) => {
      const pool = fractalNoise(u, v, { scale: 3, octaves: 3, seed: 31 });
      return [255, 255, 255, pool > 0.56 ? 255 : 0];
    },
    { repeat: [1, 3] }
  );
}

// Tired green felt: worn pale patches, ring stains from glasses and a few cigarette burns.
function stainedFeltTexture() {
  const rings = [
    [0.3, 0.32, 0.07],
    [0.62, 0.7, 0.06],
    [0.78, 0.28, 0.08],
    [0.2, 0.75, 0.05],
  ];
  const burns = [
    [0.45, 0.2],
    [0.7, 0.55],
    [0.15, 0.5],
    [0.55, 0.85],
  ];
  return paintTexture(
    128,
    (u, v) => {
      const worn = fractalNoise(u, v, { scale: 3, seed: 41 });
      const fibre = valueNoise(u * 128, v * 128, 42, 128);
      let colour = mix([30, 78, 48], [70, 104, 70], Math.max(0, worn - 0.45) * 1.8);
      colour = colour.map((channel) => channel * (0.88 + fibre * 0.2));
      rings.forEach(([x, y, radius]) => {
        const distance = Math.hypot(u - x, v - y);
        if (Math.abs(distance - radius) < 0.008) colour = mix(colour, [58, 44, 24], 0.55);
      });
      burns.forEach(([x, y]) => {
        const distance = Math.hypot(u - x, v - y);
        if (distance < 0.012) colour = [12, 10, 8];
        else if (distance < 0.024) colour = mix(colour, [70, 50, 24], 0.6);
      });
      return colour.map(clamp);
    },
    { repeat: [0.45, 0.45] }
  );
}

// Cracked oxblood vinyl with strips of grey gaffer tape holding it together.
function tapedRailTexture() {
  return paintTexture(
    128,
    (u, v) => {
      const crease = fractalNoise(u, v, { scale: 6, seed: 51 });
      const tape = (u > 0.1 && u < 0.2) || (u > 0.62 && u < 0.7);
      if (tape) {
        const level = 150 + crease * 40;
        return [clamp(level), clamp(level), clamp(level * 1.04)];
      }
      const level = 70 + crease * 60;
      return [clamp(level * 1.5), clamp(level * 0.62), clamp(level * 0.55)];
    },
    { repeat: [1.2, 1.2] }
  );
}

// Rough crate planks: grain, dark gaps between boards and nail heads.
function crateTexture() {
  return paintTexture(
    128,
    (u, v) => {
      const boards = 4;
      const inBoard = (v * boards) % 1;
      const board = Math.floor(v * boards);
      const grain = fractalNoise(u * 0.25 + board * 0.3, v, { scale: 8, octaves: 3, seed: 61 + board });
      const gap = inBoard < 0.05;
      const nail = (u < 0.06 || u > 0.94) && Math.abs(inBoard - 0.5) < 0.06;
      let colour = mix([120, 88, 56], [170, 130, 84], grain);
      if (gap) colour = [30, 22, 16];
      if (nail) colour = [40, 40, 44];
      return colour.map(clamp);
    }
  );
}

// Painted metal eaten by rust: orange-brown blotches over a grey base, tinted by the material.
function rustTexture() {
  return paintTexture(
    128,
    (u, v) => {
      const rust = fractalNoise(u, v, { scale: 5, seed: 71 });
      const pit = valueNoise(u * 48, v * 48, 72, 48);
      let colour = [190, 190, 190];
      if (rust > 0.52) colour = mix([150, 86, 50], [96, 52, 32], pit);
      return colour.map((channel) => channel * (0.8 + pit * 0.25)).map(clamp);
    }
  );
}

// A green banknote face for the cash bundles: a pale border and a darker oval in the middle.
function banknoteTexture() {
  return paintTexture(
    64,
    (u, v) => {
      const border = u < 0.08 || u > 0.92 || v < 0.12 || v > 0.88;
      const oval = Math.hypot((u - 0.5) * 1.4, v - 0.5) < 0.25;
      if (border) return [196, 214, 176];
      if (oval) return [70, 110, 72];
      return [128, 166, 112];
    }
  );
}

// A big spade sprayed in red, for the other wall.
function spadeTexture() {
  return paintTexture(
    64,
    (u, v) => {
      const x = u - 0.5;
      const y = v - 0.45;
      const leftLobe = Math.hypot(x + 0.14, y + 0.02) < 0.17;
      const rightLobe = Math.hypot(x - 0.14, y + 0.02) < 0.17;
      const point = y > -0.05 && Math.abs(x) < (0.4 - y) * 0.75 && y < 0.38;
      const stem = y < -0.1 && y > -0.36 && Math.abs(x) < 0.03 + (-0.1 - y) * 0.35;
      const inside = leftLobe || rightLobe || point || stem;
      return inside ? [196, 36, 52, 255] : [0, 0, 0, 0];
    },
    { pixelated: true }
  );
}

export function makeAlleyTextures() {
  return {
    brick: wetBrickTexture(),
    tarmac: tarmacTexture(),
    puddle: puddleTexture(),
    felt: stainedFeltTexture(),
    rail: tapedRailTexture(),
    plywood: woodTexture({ size: 128, rings: 7, shade: 0.45, seed: 9, repeat: [1, 1] }),
    crate: crateTexture(),
    rust: rustTexture(),
    fabric: grainTexture({ size: 64, scale: 16, shade: 0.3, seed: 13 }),
    banknote: banknoteTexture(),
    spade: spadeTexture(),
    puff: puffTexture({ size: 64, softness: 0.7, seed: 17 }),
    glow: puffTexture({ size: 64, softness: 0, seed: 18 }),
  };
}
