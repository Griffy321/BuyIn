import { fractalNoise, paintTexture } from '../kit';

// The pub's own painted textures. Each is built once, pixel by pixel, with no image files.

function mix(from, to, amount) {
  return from.map((channel, index) => channel + (to[index] - channel) * amount);
}

function shade(colour, amount) {
  return colour.map((channel) => Math.max(0, Math.min(255, Math.round(channel * amount))));
}

// A busy old pub carpet: deep red with gold diamonds and teal flowers, worn in patches.
export function carpetTexture() {
  const red = [112, 24, 26];
  const gold = [196, 146, 58];
  const teal = [32, 92, 86];
  const darkGreen = [36, 58, 34];
  return paintTexture(
    128,
    (u, v) => {
      const tileU = (u * 4) % 1;
      const tileV = (v * 4) % 1;
      const dx = tileU - 0.5;
      const dy = tileV - 0.5;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);
      let colour = red;
      if (Math.abs(Math.abs(dx) + Math.abs(dy) - 0.5) < 0.045) colour = gold;
      else if (distance < 0.09) colour = gold;
      else if (distance < 0.15) colour = teal;
      else if (distance < 0.3 && Math.cos(angle * 4) > 0.55) colour = darkGreen;
      const wear = fractalNoise(u, v, { scale: 5, seed: 21 });
      return shade(colour, 0.45 + wear * 0.35);
    },
    { repeat: [7, 10] }
  );
}

// Victorian bottle-green wallpaper with faded gold damask flowers, yellowed by years of smoke.
export function wallpaperTexture() {
  const green = [38, 66, 46];
  const gold = [150, 128, 70];
  return paintTexture(
    128,
    (u, v) => {
      // Two columns of flowers, with every other row shifted half a column.
      const row = Math.floor(v * 3);
      const tileU = (u * 2 + (row % 2) * 0.5) % 1;
      const tileV = (v * 3) % 1;
      const dx = (tileU - 0.5) * 1.6;
      const dy = tileV - 0.5;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);
      const petal = 0.22 + 0.12 * Math.cos(angle * 3 + Math.PI / 2);
      const flower = distance < petal && distance > 0.05;
      const stripe = Math.abs((u * 8) % 1 - 0.5) < 0.04;
      const age = fractalNoise(u, v, { scale: 4, seed: 33 });
      const colour = flower ? mix(green, gold, 0.55) : stripe ? mix(green, gold, 0.25) : green;
      return shade(mix(colour, [90, 76, 40], age * 0.25), 0.8 + age * 0.35);
    },
    { repeat: [3, 2] }
  );
}

// Green baize that has seen some nights: bald patches, a couple of burns and the rings left by
// wet pint glasses. Covers the whole felt once (see the felt's repeat in PubScene).
export function wornFeltTexture() {
  const rings = [
    [0.3, 0.38, 0.024],
    [0.33, 0.4, 0.024],
    [0.7, 0.62, 0.025],
    [0.62, 0.3, 0.024],
    [0.18, 0.6, 0.023],
    [0.82, 0.45, 0.025],
    [0.5, 0.68, 0.024],
    [0.25, 0.45, 0.024],
  ];
  const burns = [
    [0.42, 0.33, 0.01],
    [0.76, 0.56, 0.008],
  ];
  return paintTexture(256, (u, v) => {
    const nap = fractalNoise(u, v, { scale: 24, octaves: 2, seed: 41 });
    const patch = fractalNoise(u, v, { scale: 4, octaves: 3, seed: 42 });
    let colour = [30, 104, 58];
    colour = shade(colour, 0.85 + nap * 0.3);
    if (patch > 0.6) colour = mix(colour, [96, 128, 78], (patch - 0.6) * 1.6);
    rings.forEach(([ringU, ringV, radius]) => {
      const distance = Math.hypot(u - ringU, v - ringV);
      const edge = Math.abs(distance - radius);
      if (edge < 0.006) colour = mix(colour, [70, 60, 24], 0.5 * (1 - edge / 0.006));
    });
    burns.forEach(([burnU, burnV, radius]) => {
      if (Math.hypot(u - burnU, v - burnV) < radius) colour = [26, 20, 14];
    });
    return colour;
  });
}

// Cracked oxblood leather for the padded rail. Light, so the material colour does the tinting.
export function leatherTexture() {
  return paintTexture(
    128,
    (u, v) => {
      const grain = fractalNoise(u, v, { scale: 16, octaves: 3, seed: 51 });
      const crease = Math.abs(fractalNoise(u, v, { scale: 6, octaves: 2, seed: 52 }) - 0.5);
      const value = 0.7 + grain * 0.3 - (crease < 0.02 ? 0.25 : 0);
      const level = Math.round(255 * value);
      return [level, level, level];
    },
    { repeat: [3, 3] }
  );
}

// A herringbone tweed, light grey so each mannequin's colour tints it.
export function tweedTexture() {
  return paintTexture(
    64,
    (u, v) => {
      const column = Math.floor(u * 16);
      const slope = column % 2 === 0 ? 1 : -1;
      const weave = ((u * 16 + slope * v * 32) % 1 + 1) % 1 < 0.5 ? 1 : 0;
      const fleck = fractalNoise(u, v, { scale: 16, octaves: 2, seed: 61 });
      const level = Math.round(255 * (0.78 + weave * 0.12 + fleck * 0.12));
      return [level, level, level];
    },
    { repeat: [2, 2] }
  );
}

// A dartboard, for a circle: black and cream segments, red and green rings, a black number ring.
export function dartboardTexture() {
  const black = [26, 24, 22];
  const cream = [226, 212, 176];
  const red = [190, 34, 30];
  const green = [24, 120, 60];
  return paintTexture(128, (u, v) => {
    const dx = u - 0.5;
    const dy = v - 0.5;
    const radius = Math.sqrt(dx * dx + dy * dy) * 2;
    const angle = Math.atan2(dy, dx) + Math.PI + Math.PI / 20;
    const segment = Math.floor(angle / ((Math.PI * 2) / 20)) % 20;
    const even = segment % 2 === 0;
    if (radius < 0.05) return red;
    if (radius < 0.1) return green;
    if (radius > 0.8) {
      const tick = Math.abs((angle / ((Math.PI * 2) / 20)) % 1 - 0.5) < 0.12 && radius > 0.86 && radius < 0.93;
      return tick ? [200, 200, 200] : black;
    }
    const isRing = (radius > 0.46 && radius < 0.52) || (radius > 0.73 && radius < 0.8);
    if (isRing) return even ? red : green;
    return even ? black : cream;
  });
}

// One reel of the fruit machine: cherries, a lemon, a BAR and a bell, one above the other.
export function reelTexture() {
  return paintTexture(
    32,
    (u, v) => {
      const symbol = Math.floor(v * 4);
      const x = u;
      const y = (v * 4) % 1;
      const cream = [245, 236, 214];
      if (y < 0.04) return [120, 110, 96];
      if (symbol === 0) {
        if (Math.hypot(x - 0.35, y - 0.35) < 0.15 || Math.hypot(x - 0.65, y - 0.4) < 0.15) return [214, 30, 40];
        if (Math.abs(x - 0.5 - (y - 0.75) * 0.5) < 0.06 && y > 0.5) return [40, 140, 50];
        return cream;
      }
      if (symbol === 1) {
        return ((x - 0.5) / 0.38) ** 2 + ((y - 0.5) / 0.26) ** 2 < 1 ? [250, 214, 40] : cream;
      }
      if (symbol === 2) {
        return Math.abs(x - 0.5) < 0.38 && Math.abs(y - 0.5) < 0.14 ? [30, 30, 36] : cream;
      }
      const bellWidth = 0.12 + (1 - y) * 0.25;
      const isBell = (y > 0.25 && y < 0.72 && Math.abs(x - 0.5) < bellWidth) || Math.hypot(x - 0.5, y - 0.18) < 0.07;
      return isBell ? [232, 170, 40] : cream;
    },
    { pixelated: true, repeat: [1, 0.75] }
  );
}

// A smoky old oil painting of hills at sunset, for over the fireplace.
export function landscapeTexture() {
  return paintTexture(64, (u, v) => {
    // v runs from the bottom of the picture (0) to the top (1).
    const varnish = fractalNoise(u, v, { scale: 6, seed: 71 });
    let colour;
    const farHill = 0.5 + Math.sin(u * 7 + 1) * 0.06;
    const nearHill = 0.32 + Math.sin(u * 4 + 2.5) * 0.08;
    if (v < nearHill) colour = [52, 74, 34];
    else if (v < farHill) colour = [84, 96, 58];
    else if (Math.hypot(u - 0.7, v - 0.62) < 0.07) colour = [250, 200, 110];
    else colour = mix([214, 140, 70], [70, 80, 110], (v - 0.5) * 2);
    return shade(mix(colour, [70, 50, 20], 0.25), 0.75 + varnish * 0.35);
  });
}

// A sailing ship on a grey-green sea, for over the dartboard.
export function shipTexture() {
  return paintTexture(64, (u, v) => {
    const varnish = fractalNoise(u, v, { scale: 6, seed: 81 });
    let colour = mix([120, 130, 128], [176, 170, 150], v);
    const wave = 0.3 + Math.sin(u * 30) * 0.015;
    if (v < wave) colour = mix([40, 70, 72], [70, 96, 90], v * 3);
    const hull = v > 0.26 && v < 0.36 && Math.abs(u - 0.5) < 0.2 - (0.36 - v) * 1.2;
    const sail = (Math.abs(u - 0.42) < 0.05 + (0.75 - v) * 0.15 && v > 0.4 && v < 0.75) ||
      (Math.abs(u - 0.6) < 0.04 + (0.7 - v) * 0.14 && v > 0.42 && v < 0.7);
    if (hull) colour = [70, 42, 26];
    if (sail) colour = [222, 210, 184];
    return shade(mix(colour, [70, 50, 20], 0.2), 0.75 + varnish * 0.35);
  });
}

// A soft brass-and-glass sheen for the mirror behind the bar.
export function mirrorTexture() {
  return paintTexture(64, (u, v) => {
    const sheen = Math.abs(Math.sin((u + v) * 5)) * 0.25;
    const tarnish = fractalNoise(u, v, { scale: 5, seed: 91 });
    return shade([150, 110, 64], 0.55 + sheen + tarnish * 0.3);
  });
}
