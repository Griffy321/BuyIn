// The banner's 3D scene: a poker game in The Red Lion, the pub venue from the app
// (mobile/src/screens/Venues/Pub). The room, the fire, the lamps, the bar, the regulars and the
// pints are plain three.js copies of the app's pieces, posed still for a photo. The app's versions
// are React components that animate. If a pub piece changes shape, copy the change here.
//
// From your seat you face +z, and +x is on your LEFT. The back wall is at z = BACK_WALL.

import * as THREE from '../../../mobile/node_modules/three/build/three.module.js';

// --- mobile/src/theme.js ---
const colors = { white: '#FFFFFF', red: '#D93636', green: '#15924F', blue: '#2468DB', black: '#17191C', inactive: '#A9B0BA' };

// --- kit/layout.js ---
const HALF_LENGTH = 1.35;
const HALF_WIDTH = 0.85;
const STRAIGHT_HALF = HALF_LENGTH - HALF_WIDTH;
const DEALER_GAP_HALF = 0.22;
const RAIL_WIDTH = 0.19;
const FELT_TOP = 0.006;
const RACETRACK_TOP = 0.012;
const RAIL_HEIGHT = 0.11;
const BODY_THICKNESS = 0.16;
const FLOOR_Y = -0.8;
const CHIP_RADIUS = 0.055;
const CHIP_HEIGHT = 0.016;
const HEAD = [0, 0.32, 0];
const HEAD_RADIUS = 0.13;

// --- Pub/PubRoom.js ---
const BACK_WALL = 4;
const SIDE_WALL = 2.7;
const CEILING = 2.5;
const FIRE = { x: 1.8, y: -0.42, z: 3.42 };
const DARTBOARD = { x: -1.62, y: 1.42, z: BACK_WALL - 0.05, radius: 0.2 };
const SCOREBOARD = { x: -2.25, y: 1.45 };
const BAR_TOP = 0.355;
const PUMP_Z = 2.7;

// =============================================================================================
// Textures (kit/textures.js and Pub/pubTextures.js), painted pixel by pixel, no image files.

function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
const smooth = (t) => t * t * (3 - 2 * t);
function valueNoise(x, y, seed = 0, period = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const wrap = (value) => (period > 0 ? ((value % period) + period) % period : value);
  const tx = smooth(x - x0);
  const ty = smooth(y - y0);
  const a = hash(wrap(x0), wrap(y0), seed);
  const b = hash(wrap(x0 + 1), wrap(y0), seed);
  const c = hash(wrap(x0), wrap(y0 + 1), seed);
  const d = hash(wrap(x0 + 1), wrap(y0 + 1), seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
function fractalNoise(u, v, { scale = 4, octaves = 4, seed = 0 } = {}) {
  let total = 0;
  let amplitude = 0.5;
  let frequency = scale;
  let weight = 0;
  for (let octave = 0; octave < octaves; octave++) {
    total += valueNoise(u * frequency, v * frequency, seed + octave, frequency) * amplitude;
    weight += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return total / weight;
}
function paintTexture(size, paint, { repeat = [1, 1], pixelated = false } = {}) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a = 255] = paint(x / size, y / size);
      data.set([r, g, b, a], (y * size + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (pixelated) {
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
  } else {
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
  }
  texture.needsUpdate = true;
  return texture;
}
function grainTexture({ size = 128, scale = 6, shade = 0.35, seed = 1, repeat } = {}) {
  return paintTexture(size, (u, v) => {
    const value = Math.round(255 * (1 - shade * (1 - fractalNoise(u, v, { scale, seed }))));
    return [value, value, value];
  }, { repeat });
}
function woodTexture({ size = 128, rings = 10, shade = 0.4, seed = 2, repeat } = {}) {
  return paintTexture(size, (u, v) => {
    const wobble = fractalNoise(u, v, { scale: 3, seed }) * 2.2;
    const ring = Math.abs(Math.sin((v * rings + wobble) * Math.PI));
    const fleck = fractalNoise(u, v, { scale: 16, octaves: 2, seed: seed + 9 });
    const value = Math.round(255 * (1 - shade * (0.55 * ring ** 3 + 0.45 * (1 - fleck))));
    return [value, value, value];
  }, { repeat });
}
function brickTexture({ size = 128, rows = 8, columns = 4, shade = 0.45, seed = 3, repeat } = {}) {
  return paintTexture(size, (u, v) => {
    const row = Math.floor(v * rows);
    const across = u * columns + (row % 2) * 0.5;
    const inRowV = v * rows - row;
    const inBrickU = across - Math.floor(across);
    const mortar = inRowV < 0.1 || inBrickU < 0.05;
    const brick = hash(Math.floor(across) % columns, row, seed);
    const grit = fractalNoise(u, v, { scale: 12, octaves: 3, seed });
    const value = mortar ? 0.35 + grit * 0.1 : 1 - shade * (0.5 * brick + 0.5 * (1 - grit));
    const level = Math.round(255 * value);
    return [level, level, level];
  }, { repeat });
}
function puffTexture({ size = 64, softness = 0.6, seed = 4 } = {}) {
  return paintTexture(size, (u, v) => {
    const distance = Math.hypot(u - 0.5, v - 0.5) * 2;
    const wisp = fractalNoise(u, v, { scale: 3, octaves: 3, seed });
    const edge = Math.max(0, 1 - distance - (wisp - 0.5) * softness);
    return [255, 255, 255, Math.round(255 * Math.min(1, edge ** 1.6 * (0.5 + wisp)))];
  });
}

const mix = (from, to, amount) => from.map((channel, index) => channel + (to[index] - channel) * amount);
const shadeRgb = (colour, amount) => colour.map((channel) => Math.max(0, Math.min(255, Math.round(channel * amount))));

function carpetTexture() {
  const red = [112, 24, 26], gold = [196, 146, 58], teal = [32, 92, 86], darkGreen = [36, 58, 34];
  return paintTexture(128, (u, v) => {
    const dx = ((u * 4) % 1) - 0.5;
    const dy = ((v * 4) % 1) - 0.5;
    const distance = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    let colour = red;
    if (Math.abs(Math.abs(dx) + Math.abs(dy) - 0.5) < 0.045) colour = gold;
    else if (distance < 0.09) colour = gold;
    else if (distance < 0.15) colour = teal;
    else if (distance < 0.3 && Math.cos(angle * 4) > 0.55) colour = darkGreen;
    return shadeRgb(colour, 0.45 + fractalNoise(u, v, { scale: 5, seed: 21 }) * 0.35);
  }, { repeat: [7, 10] });
}
function wallpaperTexture() {
  const green = [38, 66, 46], gold = [150, 128, 70];
  return paintTexture(128, (u, v) => {
    const row = Math.floor(v * 3);
    const dx = (((u * 2 + (row % 2) * 0.5) % 1) - 0.5) * 1.6;
    const dy = ((v * 3) % 1) - 0.5;
    const distance = Math.hypot(dx, dy);
    const petal = 0.22 + 0.12 * Math.cos(Math.atan2(dy, dx) * 3 + Math.PI / 2);
    const flower = distance < petal && distance > 0.05;
    const stripe = Math.abs(((u * 8) % 1) - 0.5) < 0.04;
    const age = fractalNoise(u, v, { scale: 4, seed: 33 });
    const colour = flower ? mix(green, gold, 0.55) : stripe ? mix(green, gold, 0.25) : green;
    return shadeRgb(mix(colour, [90, 76, 40], age * 0.25), 0.8 + age * 0.35);
  }, { repeat: [3, 2] });
}
function wornFeltTexture() {
  const rings = [[0.3, 0.38, 0.024], [0.33, 0.4, 0.024], [0.7, 0.62, 0.025], [0.62, 0.3, 0.024], [0.18, 0.6, 0.023], [0.82, 0.45, 0.025], [0.5, 0.68, 0.024], [0.25, 0.45, 0.024]];
  const burns = [[0.42, 0.33, 0.01], [0.76, 0.56, 0.008]];
  return paintTexture(256, (u, v) => {
    const nap = fractalNoise(u, v, { scale: 24, octaves: 2, seed: 41 });
    const patch = fractalNoise(u, v, { scale: 4, octaves: 3, seed: 42 });
    let colour = shadeRgb([30, 104, 58], 0.85 + nap * 0.3);
    if (patch > 0.6) colour = mix(colour, [96, 128, 78], (patch - 0.6) * 1.6);
    rings.forEach(([ringU, ringV, radius]) => {
      const edge = Math.abs(Math.hypot(u - ringU, v - ringV) - radius);
      if (edge < 0.006) colour = mix(colour, [70, 60, 24], 0.5 * (1 - edge / 0.006));
    });
    burns.forEach(([burnU, burnV, radius]) => {
      if (Math.hypot(u - burnU, v - burnV) < radius) colour = [26, 20, 14];
    });
    return colour;
  });
}
function leatherTexture() {
  return paintTexture(128, (u, v) => {
    const grain = fractalNoise(u, v, { scale: 16, octaves: 3, seed: 51 });
    const crease = Math.abs(fractalNoise(u, v, { scale: 6, octaves: 2, seed: 52 }) - 0.5);
    const level = Math.round(255 * (0.7 + grain * 0.3 - (crease < 0.02 ? 0.25 : 0)));
    return [level, level, level];
  }, { repeat: [3, 3] });
}
function tweedTexture() {
  return paintTexture(64, (u, v) => {
    const slope = Math.floor(u * 16) % 2 === 0 ? 1 : -1;
    const weave = (((u * 16 + slope * v * 32) % 1) + 1) % 1 < 0.5 ? 1 : 0;
    const fleck = fractalNoise(u, v, { scale: 16, octaves: 2, seed: 61 });
    const level = Math.round(255 * (0.78 + weave * 0.12 + fleck * 0.12));
    return [level, level, level];
  }, { repeat: [2, 2] });
}
function dartboardTexture() {
  const black = [26, 24, 22], cream = [226, 212, 176], red = [190, 34, 30], green = [24, 120, 60];
  return paintTexture(128, (u, v) => {
    const radius = Math.hypot(u - 0.5, v - 0.5) * 2;
    const angle = Math.atan2(v - 0.5, u - 0.5) + Math.PI + Math.PI / 20;
    const even = (Math.floor(angle / ((Math.PI * 2) / 20)) % 20) % 2 === 0;
    if (radius < 0.05) return red;
    if (radius < 0.1) return green;
    if (radius > 0.8) {
      const tick = Math.abs(((angle / ((Math.PI * 2) / 20)) % 1) - 0.5) < 0.12 && radius > 0.86 && radius < 0.93;
      return tick ? [200, 200, 200] : black;
    }
    if ((radius > 0.46 && radius < 0.52) || (radius > 0.73 && radius < 0.8)) return even ? red : green;
    return even ? black : cream;
  });
}
function reelTexture() {
  return paintTexture(32, (u, v) => {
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
    if (symbol === 1) return ((x - 0.5) / 0.38) ** 2 + ((y - 0.5) / 0.26) ** 2 < 1 ? [250, 214, 40] : cream;
    if (symbol === 2) return Math.abs(x - 0.5) < 0.38 && Math.abs(y - 0.5) < 0.14 ? [30, 30, 36] : cream;
    const bellWidth = 0.12 + (1 - y) * 0.25;
    const isBell = (y > 0.25 && y < 0.72 && Math.abs(x - 0.5) < bellWidth) || Math.hypot(x - 0.5, y - 0.18) < 0.07;
    return isBell ? [232, 170, 40] : cream;
  }, { pixelated: true, repeat: [1, 0.25] });
}
function landscapeTexture() {
  return paintTexture(64, (u, v) => {
    const varnish = fractalNoise(u, v, { scale: 6, seed: 71 });
    let colour;
    if (v < 0.32 + Math.sin(u * 4 + 2.5) * 0.08) colour = [52, 74, 34];
    else if (v < 0.5 + Math.sin(u * 7 + 1) * 0.06) colour = [84, 96, 58];
    else if (Math.hypot(u - 0.7, v - 0.62) < 0.07) colour = [250, 200, 110];
    else colour = mix([214, 140, 70], [70, 80, 110], (v - 0.5) * 2);
    return shadeRgb(mix(colour, [70, 50, 20], 0.25), 0.75 + varnish * 0.35);
  });
}
function shipTexture() {
  return paintTexture(64, (u, v) => {
    const varnish = fractalNoise(u, v, { scale: 6, seed: 81 });
    let colour = mix([120, 130, 128], [176, 170, 150], v);
    if (v < 0.3 + Math.sin(u * 30) * 0.015) colour = mix([40, 70, 72], [70, 96, 90], v * 3);
    const hull = v > 0.26 && v < 0.36 && Math.abs(u - 0.5) < 0.2 - (0.36 - v) * 1.2;
    const sail = (Math.abs(u - 0.42) < 0.05 + (0.75 - v) * 0.15 && v > 0.4 && v < 0.75) || (Math.abs(u - 0.6) < 0.04 + (0.7 - v) * 0.14 && v > 0.42 && v < 0.7);
    if (hull) colour = [70, 42, 26];
    if (sail) colour = [222, 210, 184];
    return shadeRgb(mix(colour, [70, 50, 20], 0.2), 0.75 + varnish * 0.35);
  });
}
function mirrorTexture() {
  return paintTexture(64, (u, v) => {
    const sheen = Math.abs(Math.sin((u + v) * 5)) * 0.25;
    return shadeRgb([150, 110, 64], 0.55 + sheen + fractalNoise(u, v, { scale: 5, seed: 91 }) * 0.3);
  });
}

// =============================================================================================
// Pub/mergeParts.js: many small pieces welded into one mesh, each keeping its own colour.

function mergeParts(parts) {
  const pieces = parts.map((part) => {
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    const scale = part.scale ?? 1;
    const turn = part.quaternion
      ? new THREE.Quaternion(...part.quaternion)
      : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(part.rotation ?? [0, 0, 0])));
    geometry.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...(part.position ?? [0, 0, 0])),
        turn,
        Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale),
      ),
    );
    return { geometry, color: new THREE.Color(part.color ?? '#FFFFFF') };
  });
  const total = pieces.reduce((sum, piece) => sum + piece.geometry.getAttribute('position').count, 0);
  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);
  const colours = new Float32Array(total * 3);
  let offset = 0;
  pieces.forEach(({ geometry, color }) => {
    const count = geometry.getAttribute('position').count;
    positions.set(geometry.getAttribute('position').array, offset * 3);
    if (geometry.getAttribute('normal')) normals.set(geometry.getAttribute('normal').array, offset * 3);
    if (geometry.getAttribute('uv')) uvs.set(geometry.getAttribute('uv').array, offset * 2);
    for (let vertex = 0; vertex < count; vertex++) colours.set([color.r, color.g, color.b], (offset + vertex) * 3);
    offset += count;
  });
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  merged.computeBoundingSphere();
  return merged;
}
const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
const cylinder = (top, bottom, height, sides = 6) => new THREE.CylinderGeometry(top, bottom, height, sides, 1);
const ball = (radius, detail = 0) => new THREE.IcosahedronGeometry(radius, detail);

const LETTERS = {
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};
function pixelWords(text) {
  const pixels = [];
  [...text].forEach((letter, letterIndex) => {
    LETTERS[letter].forEach((row, rowIndex) => {
      [...row].forEach((pixel, columnIndex) => {
        if (pixel === '#') pixels.push([letterIndex * 6 + columnIndex, rowIndex]);
      });
    });
  });
  return { pixels, columns: text.length * 6 - 1 };
}

// A mesh with sensible defaults. Only the table, people, chips and dog cast shadows.
function mesh(geometry, material, { position = [0, 0, 0], rotation = [0, 0, 0], scale, cast = false, receive = true } = {}) {
  const made = new THREE.Mesh(geometry, material);
  made.position.set(...position);
  made.rotation.set(...rotation);
  if (scale !== undefined) {
    if (Array.isArray(scale)) made.scale.set(...scale);
    else made.scale.setScalar(scale);
  }
  made.castShadow = cast;
  made.receiveShadow = receive;
  return made;
}
const lambert = (options) => new THREE.MeshLambertMaterial({ flatShading: true, ...options });
const coloured = (options = {}) => lambert({ vertexColors: true, ...options });
function glow(texture, color, size, opacity, position) {
  return mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: texture, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    { position, receive: false },
  );
}

// =============================================================================================
// The room (Pub/PubRoom.js).

const OAK = '#5C3A22';
const DARK_OAK = '#3E2414';
const BAR_TOP_COLOUR = '#2C150B';
const BRASS = '#C9973E';
const PEWTER = '#9C9A92';
const BRICK = '#8A4632';
const STONE = '#6B625A';

function woodParts() {
  const parts = [];
  const dadoTop = 0.15;
  const panelHeight = dadoTop - FLOOR_Y;
  parts.push({ geometry: box(SIDE_WALL * 2, panelHeight, 0.04), position: [0, FLOOR_Y + panelHeight / 2, BACK_WALL - 0.02], color: DARK_OAK });
  for (let x = -SIDE_WALL; x <= SIDE_WALL; x += 0.45) {
    parts.push({ geometry: box(0.05, panelHeight, 0.03), position: [x, FLOOR_Y + panelHeight / 2, BACK_WALL - 0.045], color: OAK });
  }
  parts.push({ geometry: box(SIDE_WALL * 2, 0.06, 0.07), position: [0, dadoTop, BACK_WALL - 0.04], color: OAK });
  [-1, 1].forEach((side) => {
    parts.push({ geometry: box(0.04, panelHeight, 8), position: [side * (SIDE_WALL - 0.02), FLOOR_Y + panelHeight / 2, 0], color: DARK_OAK });
    parts.push({ geometry: box(0.07, 0.06, 8), position: [side * (SIDE_WALL - 0.04), dadoTop, 0], color: OAK });
    parts.push({ geometry: box(0.04, 0.04, 8), position: [side * (SIDE_WALL - 0.03), 1.95, 0], color: OAK });
  });
  parts.push({ geometry: box(SIDE_WALL * 2, 0.04, 0.05), position: [0, 1.98, BACK_WALL - 0.03], color: OAK });
  [-0.6, 0.9, 2.65].forEach((z) => {
    parts.push({ geometry: box(SIDE_WALL * 2, 0.18, 0.2), position: [0, CEILING - 0.09, z], color: DARK_OAK });
  });
  parts.push({ geometry: box(2.1, BAR_TOP - FLOOR_Y, 0.45), position: [0, (BAR_TOP + FLOOR_Y) / 2, 2.82], color: OAK });
  for (let x = -0.9; x <= 0.91; x += 0.3) {
    parts.push({ geometry: box(0.22, 0.7, 0.03), position: [x, -0.3, 2.59], color: DARK_OAK });
  }
  parts.push({ geometry: box(2.24, 0.05, 0.56), position: [0, BAR_TOP - 0.02, 2.8], color: BAR_TOP_COLOUR });
  parts.push({ geometry: box(2.1, 1.1, 0.45), position: [0, -0.25, BACK_WALL - 0.24], color: OAK });
  parts.push({ geometry: box(2.2, 0.04, 0.5), position: [0, 0.32, BACK_WALL - 0.25], color: BAR_TOP_COLOUR });
  [0.62, 0.98, 1.34].forEach((y) => {
    parts.push({ geometry: box(2.0, 0.03, 0.24), position: [0, y, BACK_WALL - 0.13], color: DARK_OAK });
  });
  [-1.02, -0.34, 0.34, 1.02].forEach((x) => {
    parts.push({ geometry: box(0.07, 1.5, 0.26), position: [x, 1.08, BACK_WALL - 0.13], color: OAK });
  });
  parts.push({ geometry: box(2.3, 0.1, 0.34), position: [0, 1.85, BACK_WALL - 0.17], color: DARK_OAK });
  parts.push({ geometry: box(2.36, 0.34, 0.05), position: [0, 2.08, BACK_WALL - 0.04], color: DARK_OAK });
  parts.push({ geometry: box(1.12, 0.16, 0.22), position: [FIRE.x, 0.25, FIRE.z - 0.07], color: DARK_OAK });
  parts.push({ geometry: box(1.25, 0.05, 0.28), position: [FIRE.x, 0.355, FIRE.z - 0.07], color: OAK });
  parts.push({ geometry: box(0.17, 0.22, 0.1), position: [FIRE.x, 0.49, FIRE.z - 0.02], color: DARK_OAK });
  parts.push({ geometry: box(0.74, 0.56, 0.03), position: [FIRE.x, 0.98, FIRE.z + 0.015], color: BRASS });
  parts.push({ geometry: box(0.5, 0.38, 0.03), position: [DARTBOARD.x, 2.14, BACK_WALL - 0.05], color: BRASS });
  parts.push({ geometry: box(0.56, 0.56, 0.04), position: [DARTBOARD.x, DARTBOARD.y, BACK_WALL - 0.02], color: OAK });
  [-1, 1].forEach((side) => {
    parts.push({ geometry: box(0.28, 0.56, 0.025), position: [DARTBOARD.x + side * 0.4, DARTBOARD.y, BACK_WALL - 0.08], rotation: [0, side * -0.45, 0], color: OAK });
  });
  parts.push({ geometry: box(0.3, 0.4, 0.03), position: [SCOREBOARD.x, SCOREBOARD.y, BACK_WALL - 0.03], color: OAK });
  return parts;
}

function plainParts() {
  const parts = [];
  parts.push({ geometry: cylinder(0.025, 0.025, 2.1, 6), position: [0, -0.62, 2.5], rotation: [0, 0, Math.PI / 2], color: BRASS });
  const clips = ['#2F7A45', '#D9A23A', '#1F4E8C', '#B3262C'];
  [-0.62, -0.28, 0.28, 0.62].forEach((x, index) => {
    parts.push({ geometry: cylinder(0.035, 0.045, 0.1, 6), position: [x, BAR_TOP + 0.05, PUMP_Z], color: BRASS });
    parts.push({ geometry: cylinder(0.018, 0.026, 0.3, 6), position: [x, BAR_TOP + 0.25, PUMP_Z], color: '#2A1209' });
    parts.push({ geometry: ball(0.03), position: [x, BAR_TOP + 0.41, PUMP_Z], color: '#2A1209' });
    parts.push({ geometry: box(0.08, 0.1, 0.012), position: [x, BAR_TOP + 0.27, PUMP_Z - 0.03], color: clips[index] });
    parts.push({ geometry: cylinder(0.01, 0.01, 0.1, 4), position: [x, BAR_TOP + 0.08, PUMP_Z - 0.06], rotation: [0.9, 0, 0], color: BRASS });
  });
  parts.push({ geometry: box(1.6, 0.012, 0.12), position: [0, BAR_TOP + 0.006, PUMP_Z - 0.1], color: BRASS });
  for (let x = -1.05; x <= 1.06; x += 0.21) {
    const y = CEILING - 0.28 - Math.abs(Math.sin(x * 9)) * 0.02;
    parts.push({ geometry: cylinder(0.008, 0.008, 0.08, 3), position: [x, CEILING - 0.2, 2.62], color: '#3A3A3A' });
    parts.push({ geometry: cylinder(0.045, 0.05, 0.11, 7), position: [x, y, 2.62], rotation: [Math.PI, 0, 0], color: PEWTER });
    parts.push({ geometry: box(0.015, 0.07, 0.04), position: [x + 0.055, y, 2.62], color: PEWTER });
  }
  parts.push({ geometry: box(0.8, 0.72, 0.02), position: [FIRE.x, -0.17, FIRE.z + 0.06], color: '#140B07' });
  [-1, 1].forEach((side) => {
    parts.push({ geometry: box(0.14, 0.72, 0.2), position: [FIRE.x + side * 0.47, -0.17, FIRE.z - 0.04], color: BRICK });
  });
  parts.push({ geometry: box(1.3, 0.3, 0.6), position: [FIRE.x, FLOOR_Y + 0.15, FIRE.z - 0.18], color: STONE });
  parts.push({ geometry: box(0.52, 0.05, 0.22), position: [FIRE.x, FIRE.y - 0.06, FIRE.z], color: '#1A1714' });
  [[0, 0, 0.2], [0.04, 0.06, -0.3], [-0.06, 0.05, 0.5]].forEach(([dx, dy, turn]) => {
    parts.push({ geometry: cylinder(0.045, 0.05, 0.44, 6), position: [FIRE.x + dx, FIRE.y + dy, FIRE.z], rotation: [0, turn, Math.PI / 2], color: '#4A2A16' });
  });
  [-0.45, 0.45].forEach((offset) => {
    parts.push({ geometry: cylinder(0.018, 0.04, 0.14, 6), position: [FIRE.x + offset, 0.45, FIRE.z - 0.05], color: BRASS });
    parts.push({ geometry: cylinder(0.014, 0.014, 0.09, 5), position: [FIRE.x + offset, 0.56, FIRE.z - 0.05], color: '#F2E8D0' });
  });
  [-0.25, 0.25].forEach((offset) => {
    const x = FIRE.x + offset;
    parts.push({ geometry: ball(0.045), position: [x, 0.42, FIRE.z - 0.05], scale: [0.8, 1.2, 0.8], color: '#F0EDE6' });
    parts.push({ geometry: ball(0.03), position: [x, 0.5, FIRE.z - 0.08], color: '#F0EDE6' });
    parts.push({ geometry: ball(0.012), position: [x + Math.sign(offset) * 0.025, 0.5, FIRE.z - 0.09], color: '#C25B2A' });
  });
  [-0.48, 0.48].forEach((offset) => {
    parts.push({ geometry: box(0.06, 0.62, 0.01), position: [FIRE.x + offset, 1.0, FIRE.z + 0.02], color: '#3A1C10' });
    [1.2, 0.98, 0.76].forEach((y) => {
      parts.push({ geometry: cylinder(0.042, 0.042, 0.012, 8), position: [FIRE.x + offset, y, FIRE.z + 0.005], rotation: [Math.PI / 2, 0, 0], color: BRASS });
    });
  });
  parts.push({ geometry: cylinder(DARTBOARD.radius + 0.025, DARTBOARD.radius + 0.025, 0.04, 12), position: [DARTBOARD.x, DARTBOARD.y, DARTBOARD.z + 0.01], rotation: [Math.PI / 2, 0, 0], color: '#151313' });
  parts.push({ geometry: box(0.25, 0.35, 0.02), position: [SCOREBOARD.x, SCOREBOARD.y, BACK_WALL - 0.045], color: '#1C2420' });
  for (let row = 0; row < 6; row++) {
    const y = SCOREBOARD.y + 0.13 - row * 0.05;
    parts.push({ geometry: box(0.06 + (row % 3) * 0.015, 0.012, 0.005), position: [SCOREBOARD.x + 0.055, y, BACK_WALL - 0.058], color: '#D8D8CC' });
    parts.push({ geometry: box(0.05, 0.012, 0.005), position: [SCOREBOARD.x - 0.06, y, BACK_WALL - 0.058], color: '#D8D8CC' });
  }
  parts.push({ geometry: box(0.4, 0.05, 0.12), position: [DARTBOARD.x, DARTBOARD.y + 0.34, BACK_WALL - 0.1], color: BRASS });
  parts.push({ geometry: box(0.03, 0.03, 0.1), position: [DARTBOARD.x, DARTBOARD.y + 0.36, BACK_WALL - 0.04], color: BRASS });
  const { pixels, columns } = pixelWords('THE RED LION');
  pixels.forEach(([column, row]) => {
    parts.push({ geometry: box(0.027, 0.027, 0.012), position: [-(column - (columns - 1) / 2) * 0.03, 2.18 - row * 0.03, BACK_WALL - 0.075], color: '#E8B44A' });
  });
  parts.push({ geometry: box(0.03, 0.03, 0.18), position: [0.72, 1.76, BACK_WALL - 0.26], color: BRASS });
  return parts;
}

function glowParts() {
  const parts = [];
  [0.6, 0.96, 1.32, 1.785].forEach((y) => {
    parts.push({ geometry: box(1.9, 0.012, 0.02), position: [0, y, BACK_WALL - 0.04 - (y > 1.5 ? 0.2 : 0.18)], color: '#FFD9A0' });
  });
  parts.push({ geometry: cylinder(0.06, 0.06, 0.01, 10), position: [FIRE.x, 0.51, FIRE.z - 0.075], rotation: [Math.PI / 2, 0, 0], color: '#F4E6C4' });
  parts.push({ geometry: box(0.36, 0.008, 0.08), position: [DARTBOARD.x, DARTBOARD.y + 0.313, BACK_WALL - 0.1], color: '#FFE6B0' });
  [-0.45, 0.45].forEach((offset) => {
    parts.push({ geometry: ball(0.016), position: [FIRE.x + offset, 0.625, FIRE.z - 0.05], scale: [1, 1.8, 1], color: '#FFC85A' });
  });
  return parts;
}

function bottleParts() {
  const parts = [];
  const glassColours = ['#2F6B3A', '#A8631D', '#C9D6CB', '#2A4F8A', '#5A2E14', '#8A1F25', '#D2A84A'];
  let pick = 0;
  const nextColour = () => glassColours[(pick++ * 5) % glassColours.length];
  const addBottle = (x, y, z, height, color, upsideDown) => {
    const direction = upsideDown ? -1 : 1;
    parts.push({ geometry: cylinder(0.03, 0.03, height, 6), position: [x, y + (direction * height) / 2, z], color });
    parts.push({ geometry: cylinder(0.012, 0.03, 0.04, 6), position: [x, y + direction * (height + 0.02), z], rotation: [upsideDown ? Math.PI : 0, 0, 0], color });
    parts.push({ geometry: cylinder(0.011, 0.011, 0.05, 5), position: [x, y + direction * (height + 0.06), z], color });
  };
  [0.635, 0.995].forEach((shelf) => {
    for (let x = -0.95; x <= 0.95; x += 0.082) {
      if (Math.abs(Math.abs(x) - 0.34) < 0.05 || Math.abs(x) > 0.96) continue;
      addBottle(x, shelf, BACK_WALL - 0.12, 0.12 + ((pick * 37) % 7) * 0.012, nextColour(), false);
    }
  });
  for (let x = -0.85; x <= 0.86; x += 0.17) {
    if (Math.abs(Math.abs(x) - 0.34) < 0.06) continue;
    addBottle(x, 1.79, BACK_WALL - 0.1, 0.16, nextColour(), true);
    parts.push({ geometry: cylinder(0.02, 0.016, 0.05, 6), position: [x, 1.49, BACK_WALL - 0.1], color: '#D8D8D8' });
  }
  for (let x = -0.9; x <= 0.9; x += 0.1) {
    if (Math.abs(Math.abs(x) - 0.34) < 0.06) continue;
    parts.push({ geometry: cylinder(0.035, 0.028, 0.1, 6), position: [x, 1.405, BACK_WALL - 0.12], color: '#BFD2D0' });
  }
  return parts;
}

function pubRoom() {
  const room = new THREE.Group();
  const paperHeight = CEILING - 0.15;
  room.add(mesh(new THREE.PlaneGeometry(SIDE_WALL * 2, 8), new THREE.MeshLambertMaterial({ map: carpetTexture() }), { position: [0, FLOOR_Y, 0], rotation: [-Math.PI / 2, 0, 0] }));
  room.add(
    mesh(new THREE.PlaneGeometry(SIDE_WALL * 2, 8), new THREE.MeshLambertMaterial({ color: '#B39A6E', map: grainTexture({ size: 64, scale: 4, shade: 0.25, seed: 7, repeat: [4, 4] }) }), {
      position: [0, CEILING, 0],
      rotation: [Math.PI / 2, 0, 0],
    }),
  );
  room.add(
    mesh(
      mergeParts([
        { geometry: new THREE.PlaneGeometry(SIDE_WALL * 2, paperHeight), position: [0, 0.15 + paperHeight / 2, BACK_WALL], rotation: [0, Math.PI, 0] },
        { geometry: new THREE.PlaneGeometry(8, paperHeight), position: [SIDE_WALL, 0.15 + paperHeight / 2, 0], rotation: [0, -Math.PI / 2, 0] },
        { geometry: new THREE.PlaneGeometry(8, paperHeight), position: [-SIDE_WALL, 0.15 + paperHeight / 2, 0], rotation: [0, Math.PI / 2, 0] },
      ]),
      new THREE.MeshLambertMaterial({ map: wallpaperTexture(), vertexColors: true }),
    ),
  );
  const chimneyHeight = CEILING - FLOOR_Y;
  room.add(mesh(box(1.1, chimneyHeight, 0.5), lambert({ color: BRICK, map: brickTexture({ size: 128, rows: 10, columns: 3, repeat: [1.5, 3] }) }), { position: [FIRE.x, FLOOR_Y + chimneyHeight / 2, BACK_WALL - 0.25] }));
  room.add(mesh(mergeParts(woodParts()), coloured({ map: woodTexture({ size: 128, rings: 7, shade: 0.45 }) })));
  room.add(mesh(mergeParts(plainParts()), coloured({ map: grainTexture({ size: 64, scale: 8, shade: 0.3 }) })));
  room.add(mesh(mergeParts(bottleParts()), coloured({ emissive: '#2A1606' })));
  room.add(mesh(mergeParts(glowParts()), new THREE.MeshBasicMaterial({ vertexColors: true })));
  room.add(mesh(new THREE.PlaneGeometry(2.0, 1.4), new THREE.MeshBasicMaterial({ map: mirrorTexture() }), { position: [0, 1.08, BACK_WALL - 0.03], rotation: [0, Math.PI, 0] }));
  room.add(mesh(new THREE.PlaneGeometry(0.64, 0.46), new THREE.MeshLambertMaterial({ map: landscapeTexture() }), { position: [FIRE.x, 0.98, FIRE.z - 0.01], rotation: [0, Math.PI, 0] }));
  room.add(mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshLambertMaterial({ map: shipTexture() }), { position: [DARTBOARD.x, 2.14, BACK_WALL - 0.07], rotation: [0, Math.PI, 0] }));
  return room;
}

// =============================================================================================
// The things that move in the app (Pub/PubLife.js), caught mid-moment.

const FLAMES = [
  [-0.16, 0.02, 0.26, 0.09, '#FF5A14'], [-0.05, -0.02, 0.36, 0.11, '#FF6A1A'], [0.08, 0.01, 0.32, 0.1, '#FF5A14'], [0.18, 0.03, 0.22, 0.08, '#FF7A22'],
  [-0.1, -0.04, 0.22, 0.07, '#FFB52E'], [0.03, -0.05, 0.27, 0.08, '#FFC23A'], [0.13, -0.04, 0.17, 0.06, '#FFB52E'], [-0.02, -0.07, 0.16, 0.05, '#FFE58A'],
];
function fire(glowTexture) {
  const group = new THREE.Group();
  const flameShape = new THREE.ConeGeometry(0.5, 1, 4, 1).translate(0, 0.5, 0);
  FLAMES.forEach(([sideways, forwards, height, width, colour], index) => {
    group.add(
      mesh(flameShape, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }), {
        position: [FIRE.x + sideways, FIRE.y + 0.02, FIRE.z + forwards - 0.02],
        rotation: [0, index * 1.3, Math.sin(index * 2) * 0.1],
        scale: [width, height * 1.05, width],
        receive: false,
      }),
    );
  });
  for (let index = 0; index < 7; index++) {
    const rise = (index * 0.37) % 1;
    group.add(
      mesh(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#FFB040' }), {
        position: [FIRE.x + Math.sin(index * 12.9) * 0.15, FIRE.y + 0.05 + rise * 0.6, FIRE.z - 0.05],
        rotation: [index, index * 2, 0],
        scale: (1 - rise) * 0.012,
        receive: false,
      }),
    );
  }
  group.add(glow(glowTexture, '#FF7A2A', 1.3, 0.55, [FIRE.x, FIRE.y + 0.18, FIRE.z - 0.12]));
  const light = new THREE.PointLight('#FF8A3A', 3.8, 5, 1.4);
  light.position.set(FIRE.x - 0.1, FIRE.y + 0.35, FIRE.z - 0.6);
  group.add(light);
  return group;
}

const CORD = 1.1; // a little longer than the app's, so the shades hang in shot
function pendantLamp(x, z, swing, glowTexture) {
  const holder = new THREE.Group();
  holder.position.set(x, CEILING, z);
  const swinging = new THREE.Group();
  swinging.rotation.z = swing;
  holder.add(swinging);
  swinging.add(
    mesh(
      mergeParts([
        { geometry: cylinder(0.007, 0.007, CORD, 4), position: [0, -CORD / 2, 0], color: '#1A1A1A' },
        { geometry: cylinder(0.03, 0.05, 0.05, 6), position: [0, -CORD - 0.02, 0], color: '#B08A3E' },
        { geometry: new THREE.CylinderGeometry(0.05, 0.23, 0.15, 8, 1, true), position: [0, -CORD - 0.1, 0], color: '#1F5A3A' },
        { geometry: new THREE.CylinderGeometry(0.045, 0.222, 0.148, 8, 1, true), position: [0, -CORD - 0.1, 0], color: '#F3E7CC' },
      ]),
      coloured({ side: THREE.DoubleSide }),
      { receive: false },
    ),
  );
  swinging.add(mesh(ball(0.045), new THREE.MeshBasicMaterial({ color: '#FFF2C8' }), { position: [0, -CORD - 0.12, 0], receive: false }));
  swinging.add(
    mesh(new THREE.CylinderGeometry(0.2, 0.75, 1.4, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#FFC77A', transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), {
      position: [0, -CORD - 0.85, 0],
      receive: false,
    }),
  );
  swinging.add(glow(glowTexture, '#FFC070', 0.7, 0.55, [0, -CORD - 0.15, -0.05]));
  const light = new THREE.PointLight('#FFC98A', 2.6, 4, 1.3);
  light.position.set(0, -CORD - 0.2, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.002;
  light.shadow.radius = 3;
  swinging.add(light);
  return holder;
}

const PUFFS = [
  { x: 0.8, y: 1.5, z: 2.2, size: 2.4, phase: 0 }, { x: -0.9, y: 1.2, z: 2.6, size: 2.8, phase: 2 }, { x: 0.1, y: 1.9, z: 1.6, size: 2.2, phase: 4 },
  { x: -1.6, y: 1.7, z: 3.2, size: 2.0, phase: 1 }, { x: 1.7, y: 1.1, z: 3.0, size: 2.0, phase: 3 }, { x: 0, y: 0.9, z: 3.3, size: 2.6, phase: 5 },
];
function haze(texture) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ map: texture, color: '#D9A878', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide });
  PUFFS.forEach((puff) => {
    group.add(mesh(new THREE.PlaneGeometry(1, 1), material, { position: [puff.x + Math.sin(puff.phase) * 0.6, puff.y, puff.z], rotation: [0, 0, puff.phase], scale: [puff.size, puff.size * 0.6, 1], receive: false }));
  });
  return group;
}

function darts() {
  const group = new THREE.Group();
  const boardZ = DARTBOARD.z - 0.025;
  group.add(mesh(new THREE.CircleGeometry(DARTBOARD.radius, 20), new THREE.MeshBasicMaterial({ map: dartboardTexture(), color: '#E0D2B8' }), { position: [DARTBOARD.x, DARTBOARD.y, boardZ], rotation: [0, Math.PI, 0] }));
  const shape = mergeParts([
    { geometry: cylinder(0.002, 0.006, 0.05, 4), position: [0, 0, 0.075], rotation: [Math.PI / 2, 0, 0], color: '#D8D8D8' },
    { geometry: cylinder(0.009, 0.009, 0.06, 6), position: [0, 0, 0.025], rotation: [Math.PI / 2, 0, 0], color: '#6E6A62' },
    { geometry: cylinder(0.004, 0.004, 0.05, 4), position: [0, 0, -0.03], rotation: [Math.PI / 2, 0, 0], color: '#1A1A1A' },
    { geometry: box(0.05, 0.003, 0.045), position: [0, 0, -0.06], color: '#C8202A' },
    { geometry: box(0.003, 0.05, 0.045), position: [0, 0, -0.06], color: '#F2F2F2' },
  ]);
  const thrownFrom = new THREE.Vector3(-2.4, 1.35, 0.4);
  [[0.02, 0.05], [-0.07, -0.01], [0.03, -0.1]].forEach(([dx, dy]) => {
    const target = new THREE.Vector3(DARTBOARD.x + dx, DARTBOARD.y + dy, boardZ);
    const dart = mesh(shape, coloured());
    dart.position.copy(thrownFrom).sub(target).setLength(0.07).add(target);
    dart.lookAt(target);
    group.add(dart);
  });
  return group;
}

const MACHINE_WIDTH = 0.56;
const MACHINE_FRONT = -0.225;
function fruitMachine(glowTexture) {
  const group = new THREE.Group();
  group.position.set(-1.86, FLOOR_Y, 3.5);
  group.rotation.y = -0.26;
  group.add(
    mesh(
      mergeParts([
        { geometry: box(MACHINE_WIDTH, 1.55, 0.45), position: [0, 0.775, 0], color: '#3B1F73' },
        { geometry: box(0.03, 1.9, 0.47), position: [-MACHINE_WIDTH / 2, 0.95, 0], color: '#C8C8D0' },
        { geometry: box(0.03, 1.9, 0.47), position: [MACHINE_WIDTH / 2, 0.95, 0], color: '#C8C8D0' },
        { geometry: box(0.48, 0.3, 0.02), position: [0, 1.15, MACHINE_FRONT - 0.01], color: '#121016' },
        { geometry: box(0.52, 0.05, 0.16), position: [0, 0.94, MACHINE_FRONT - 0.06], rotation: [0.4, 0, 0], color: '#1E1A26' },
        { geometry: box(0.3, 0.08, 0.08), position: [0, 0.35, MACHINE_FRONT - 0.03], color: '#C8C8D0' },
      ]),
      coloured({ map: grainTexture({ size: 64, scale: 8, shade: 0.25, seed: 5 }) }),
    ),
  );
  const { pixels, columns } = pixelWords('WIN');
  group.add(
    mesh(
      mergeParts([
        { geometry: box(MACHINE_WIDTH - 0.02, 0.3, 0.43), position: [0, 1.71, 0], color: '#C8282E' },
        ...pixels.map(([column, row]) => ({ geometry: box(0.025, 0.025, 0.01), position: [-(column - (columns - 1) / 2) * 0.028, 1.8 - row * 0.028, MACHINE_FRONT - 0.003], color: '#FFE45A' })),
        ...['#FF3B30', '#FFD60A', '#34C759', '#0A84FF'].map((color, index) => ({ geometry: box(0.06, 0.02, 0.04), position: [-0.18 + index * 0.12, 0.965, MACHINE_FRONT - 0.09], rotation: [0.4, 0, 0], color })),
      ]),
      new THREE.MeshBasicMaterial({ vertexColors: true }),
    ),
  );
  // Three cherries in a row: a little win.
  [0, 1, 2].forEach((index) => {
    group.add(mesh(new THREE.PlaneGeometry(0.13, 0.24), new THREE.MeshBasicMaterial({ map: reelTexture() }), { position: [(index - 1) * 0.145, 1.15, MACHINE_FRONT - 0.022], rotation: [0, Math.PI, 0] }));
  });
  for (let index = 0; index < 12; index++) {
    const across = (index % 6) / 5 - 0.5;
    group.add(mesh(ball(0.018), new THREE.MeshBasicMaterial({ color: index % 3 === 0 ? '#FFF3A0' : '#5A2A10' }), { position: [across * (MACHINE_WIDTH - 0.06), index < 6 ? 1.85 : 1.58, MACHINE_FRONT - 0.01] }));
  }
  group.add(glow(glowTexture, '#FF6040', 1.2, 0.32, [0, 1.5, MACHINE_FRONT - 0.15]));
  // The pub cat, asleep on the warm roof.
  const ginger = '#D9822B';
  const pale = '#F2D2A4';
  group.add(
    mesh(
      mergeParts([
        { geometry: ball(0.1), position: [0, 0.06, 0], scale: [1.45, 0.65, 1], color: ginger },
        { geometry: ball(0.07), position: [-0.04, 0.05, -0.07], scale: [1.2, 0.6, 0.6], color: pale },
        { geometry: ball(0.06), position: [-0.13, 0.07, -0.06], color: ginger },
        { geometry: ball(0.03), position: [-0.17, 0.05, -0.09], color: pale },
        { geometry: new THREE.ConeGeometry(0.022, 0.05, 4), position: [-0.12, 0.13, -0.03], rotation: [0, 0, 0.3], color: ginger },
        { geometry: new THREE.ConeGeometry(0.022, 0.05, 4), position: [-0.15, 0.13, -0.09], rotation: [0, 0, 0.3], color: ginger },
        ...[-0.06, 0, 0.06].map((x) => ({ geometry: box(0.025, 0.02, 0.16), position: [x, 0.115, 0], color: '#A85A1A' })),
        { geometry: cylinder(0.016, 0.02, 0.22, 5), position: [0.15, -0.07, 0.05], rotation: [0, 0, 0.2], color: ginger },
        { geometry: ball(0.018), position: [0.17, -0.18, 0.05], color: '#A85A1A' },
      ]),
      coloured(),
      { position: [0.02, 1.86, 0.02], rotation: [0, 0.4, 0], scale: 1.4 },
    ),
  );
  return group;
}

function lastOrdersBell() {
  return mesh(
    mergeParts([
      { geometry: cylinder(0.006, 0.006, 0.06, 4), position: [0, -0.03, 0], color: '#3A2A1A' },
      { geometry: cylinder(0.025, 0.065, 0.09, 8), position: [0, -0.1, 0], color: '#D8A43E' },
      { geometry: ball(0.018), position: [0, -0.155, 0], color: '#8A6420' },
    ]),
    coloured(),
    { position: [0.72, 1.76, BACK_WALL - 0.34] },
  );
}

// =============================================================================================
// The table (kit/Table.js) dressed as the pub's: worn baize, oxblood leather rail, old oak.

function edgePoints(inset, startX = 0) {
  const radius = HALF_WIDTH - inset;
  const points = [new THREE.Vector2(startX, radius)];
  for (let step = 0; step <= 14; step++) {
    const angle = Math.PI / 2 - (Math.PI * step) / 14;
    points.push(new THREE.Vector2(STRAIGHT_HALF + radius * Math.cos(angle), radius * Math.sin(angle)));
  }
  for (let step = 0; step <= 14; step++) {
    const angle = -Math.PI / 2 - (Math.PI * step) / 14;
    points.push(new THREE.Vector2(-STRAIGHT_HALF + radius * Math.cos(angle), radius * Math.sin(angle)));
  }
  if (startX > 0) points.push(new THREE.Vector2(-startX, radius));
  return points;
}
function slabGeometry(points, thickness, hole, rounding = 0) {
  const shape = new THREE.Shape(points);
  if (hole) shape.holes.push(new THREE.Path(hole));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness - rounding * 2, bevelEnabled: rounding > 0, bevelThickness: rounding, bevelSize: rounding, bevelSegments: 2 });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, -rounding, 0);
  return geometry;
}
function pubTable() {
  const group = new THREE.Group();
  const feltMap = wornFeltTexture();
  feltMap.repeat.set(0.4, 0.4);
  feltMap.offset.set(0.5, 0.5);
  const add = (geometry, color, map, y) => group.add(mesh(geometry, lambert({ color, map: map ?? null }), { position: [0, y, 0], cast: true }));
  const bodyMap = woodTexture({ size: 128, rings: 8, seed: 13, repeat: [1, 1] });
  add(slabGeometry(edgePoints(0.015), BODY_THICKNESS, null, 0.015), '#5A3520', bodyMap, 0);
  add(slabGeometry(edgePoints(0.07), 0.06), '#3E2414', bodyMap, -BODY_THICKNESS);
  add(slabGeometry(edgePoints(RAIL_WIDTH + 0.05), FELT_TOP), '#FFFFFF', feltMap, FELT_TOP);
  add(slabGeometry(edgePoints(RAIL_WIDTH - 0.01), RACETRACK_TOP, edgePoints(RAIL_WIDTH + 0.06)), '#6B4226', woodTexture({ size: 128, rings: 14, seed: 12, repeat: [1.5, 1.5] }), RACETRACK_TOP);
  add(
    slabGeometry([...edgePoints(0.03, DEALER_GAP_HALF + 0.03), ...edgePoints(RAIL_WIDTH - 0.03, DEALER_GAP_HALF + 0.03).reverse()], RAIL_HEIGHT, null, 0.03),
    '#6A2219',
    leatherTexture(),
    RAIL_HEIGHT,
  );
  group.add(mesh(new THREE.CylinderGeometry(0.4, 0.62, 0.58, 8), lambert({ color: '#2A2220' }), { position: [0, -0.51, 0] }));
  return group;
}

// =============================================================================================
// Chips (kit/Chips.js): one colour per stack.

const chipOrder = [colors.white, colors.red, colors.green, colors.blue, colors.black];
function chipGeometry(hex) {
  const geometry = new THREE.CylinderGeometry(CHIP_RADIUS, CHIP_RADIUS, CHIP_HEIGHT, 24, 1).toNonIndexed();
  geometry.computeVertexNormals();
  const base = new THREE.Color(hex);
  const mark = new THREE.Color(hex === colors.white ? colors.inactive : colors.white);
  const count = geometry.getAttribute('position').count;
  const paint = new Float32Array(count * 3);
  for (let vertex = 0; vertex < count; vertex++) {
    const side = Math.floor(vertex / 6);
    const color = side < 24 && side % 4 === 0 ? mark : base;
    paint.set([color.r, color.g, color.b], vertex * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  return geometry;
}
function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
// stacks: [{ colour, x, z, count }]. Every colour's chips are one instanced mesh.
function chips(stacks) {
  const random = makeRandom(7);
  const group = new THREE.Group();
  const matrix = new THREE.Matrix4();
  chipOrder.forEach((hex) => {
    const placements = [];
    stacks.filter((stack) => stack.colour === hex).forEach(({ x, z, count }) => {
      for (let position = 0; position < count; position++) {
        placements.push([x + (random() - 0.5) * 0.003, CHIP_HEIGHT * (position + 0.5), z + (random() - 0.5) * 0.003, random() * Math.PI * 2]);
      }
    });
    if (!placements.length) return;
    const instanced = new THREE.InstancedMesh(chipGeometry(hex), coloured(), placements.length);
    placements.forEach(([x, y, z, spin], index) => {
      matrix.makeRotationY(spin).setPosition(x, y, z);
      instanced.setMatrixAt(index, matrix);
    });
    instanced.castShadow = true;
    instanced.receiveShadow = true;
    group.add(instanced);
  });
  return group;
}

// =============================================================================================
// Pints (Pub/PubDrinks.js).

const BEERS = {
  bitter: { beer: '#A8561A', foam: '#F3E6C8' },
  stout: { beer: '#1A0E0A', foam: '#EADBB8' },
  lager: { beer: '#E3A92A', foam: '#FFF8E6' },
  cider: { beer: '#D8B04A', foam: '#FBF3DA' },
};
const glassMaterial = () => new THREE.MeshLambertMaterial({ color: '#DCEFF2', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
function pint(kind, fill = 0.85) {
  const group = new THREE.Group();
  const height = 0.17 * fill;
  group.add(
    mesh(
      mergeParts([
        { geometry: cylinder(0.057, 0.045, height, 8), position: [0, 0.012 + height / 2, 0], color: kind.beer },
        { geometry: cylinder(0.059, 0.057, 0.028 * (0.4 + fill * 0.6), 8), position: [0, 0.012 + height + 0.0084, 0], color: kind.foam },
        { geometry: cylinder(0.05, 0.05, 0.012, 8), position: [0, 0.006, 0], color: '#C8DADC' },
      ]),
      coloured(),
      { cast: true },
    ),
  );
  group.add(mesh(new THREE.CylinderGeometry(0.062, 0.05, 0.2, 8, 1, true).translate(0, 0.1, 0), glassMaterial(), { receive: false }));
  return group;
}

// =============================================================================================
// The regulars (Pub/PubPeople.js): tweed-textured mannequins with hats, hair and scarves, the
// right arm on a shoulder joint so it can lift a pint.

const RIGHT_SHOULDER = [-0.19, 0.06, 0.02];
const LEFT_SHOULDER = [0.19, 0.06, 0.02];
function limb(from, to, radius, color) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return { geometry: cylinder(radius, radius, direction.length(), 5), position: start.add(end).multiplyScalar(0.5).toArray(), quaternion: turn.toArray(), color };
}
const torsoFront = (y) => 0.13 + ((y + 0.19) / 0.32) * 0.08;

function outfitParts({ hat, hatColor, trimColor, hair, scarf, waistcoat, shirt, glasses, moustache, beard }) {
  const parts = [];
  const top = HEAD[1];
  if (hat === 'flatCap') {
    parts.push({ geometry: cylinder(0.13, 0.142, 0.06, 7), position: [0, top + 0.085, -0.008], rotation: [0.14, 0, 0], color: hatColor });
    parts.push({ geometry: box(0.2, 0.018, 0.1), position: [0, top + 0.07, 0.125], rotation: [0.28, 0, 0], color: hatColor });
  }
  if (hat === 'bobble') {
    parts.push({ geometry: cylinder(0.085, 0.138, 0.13, 7), position: [0, top + 0.1, 0], color: hatColor });
    parts.push({ geometry: cylinder(0.142, 0.142, 0.045, 7), position: [0, top + 0.05, 0], color: trimColor });
    parts.push({ geometry: ball(0.048), position: [0, top + 0.19, 0], color: trimColor });
  }
  if (hat === 'porkPie') {
    parts.push({ geometry: cylinder(0.2, 0.2, 0.016, 8), position: [0, top + 0.075, 0], color: hatColor });
    parts.push({ geometry: cylinder(0.11, 0.122, 0.085, 8), position: [0, top + 0.125, 0], color: hatColor });
    parts.push({ geometry: cylinder(0.124, 0.124, 0.022, 8), position: [0, top + 0.095, 0], color: trimColor });
  }
  if (hair) {
    parts.push({ geometry: ball(HEAD_RADIUS + 0.008), position: [0, top + 0.03, -0.035], color: hair });
    parts.push({ geometry: ball(0.065), position: [0, top + 0.1, -0.12], color: hair });
  }
  if (scarf) {
    parts.push({ geometry: new THREE.TorusGeometry(0.085, 0.038, 4, 7), position: [0, 0.15, 0], rotation: [Math.PI / 2, 0, 0], color: scarf[0] });
    [0.07, 0.11].forEach((across, tail) => {
      for (let stripe = 0; stripe < 4; stripe++) {
        const y = 0.1 - stripe * 0.055 - tail * 0.03;
        parts.push({ geometry: box(0.065, 0.055, 0.025), position: [across, y, torsoFront(y) - 0.57 * across + 0.02], rotation: [-0.25, -0.5, 0], color: stripe % 2 === 0 ? scarf[0] : scarf[1] });
      }
    });
  }
  if (waistcoat) {
    parts.push({ geometry: cylinder(0.218, 0.137, 0.3, 6), position: [0, -0.035, 0], color: waistcoat });
    parts.push({ geometry: box(0.07, 0.15, 0.02), position: [0, 0.05, torsoFront(0.05) + 0.012], rotation: [-0.24, 0, 0], color: shirt });
    [-0.05, -0.11].forEach((y) => parts.push({ geometry: ball(0.014), position: [0, y, torsoFront(y) + 0.012], color: '#D8A93A' }));
  }
  // New for the banner: round glasses, a moustache and a beard, in the same faceted style.
  if (glasses) {
    [-1, 1].forEach((side) => {
      parts.push({ geometry: new THREE.TorusGeometry(0.032, 0.007, 4, 8), position: [side * 0.045, top + 0.02, 0.118], color: glasses });
    });
    parts.push({ geometry: box(0.03, 0.008, 0.008), position: [0, top + 0.025, 0.125], color: glasses });
  }
  if (moustache) {
    [-1, 1].forEach((side) => {
      parts.push({ geometry: box(0.06, 0.022, 0.03), position: [side * 0.032, top - 0.045, 0.118], rotation: [0, -side * 0.35, side * 0.25], color: moustache });
    });
  }
  if (beard) {
    parts.push({ geometry: ball(0.085), position: [0, top - 0.075, 0.06], scale: [1.15, 0.9, 0.85], color: beard });
  }
  return parts;
}

// One regular, posed. `lift` raises the pint arm (radians), `toward` swings it in towards the
// middle of the table, `reach` stretches the forearm out a little further for the clink.
function regular({ position, facing, color, legs, skin = SKIN, outfit = {}, drink, lift = 0, reach = 0, toward = 0, material }) {
  const handReach = 0.44;
  const handHeight = -0.2;
  const root = new THREE.Group();
  root.position.set(...position);
  root.rotation.y = facing;
  root.scale.setScalar(0.85);
  const leftElbow = [0.25, -0.2, 0.17];
  const leftHand = [0.15, -0.17, 0.36];
  root.add(
    mesh(
      mergeParts([
        { geometry: cylinder(0.13, 0.15, 0.55, 6), position: [0, -0.35, 0], color: legs ?? color },
        { geometry: cylinder(0.21, 0.13, 0.32, 6), position: [0, -0.03, 0], color },
        { geometry: cylinder(0.045, 0.06, 0.1, 5), position: [0, 0.17, 0], color: skin },
        { geometry: ball(HEAD_RADIUS), position: HEAD, color: skin },
        limb(LEFT_SHOULDER, leftElbow, 0.05, color),
        limb(leftElbow, leftHand, 0.042, color),
        { geometry: ball(0.05), position: leftHand, color: skin },
        ...outfitParts(outfit),
      ]),
      material,
      { cast: true },
    ),
  );
  const arm = new THREE.Group();
  arm.position.set(...RIGHT_SHOULDER);
  arm.rotation.order = 'YXZ';
  arm.rotation.y = toward;
  arm.rotation.x = -lift;
  root.add(arm);
  const relative = (point) => point.map((value, axis) => value - RIGHT_SHOULDER[axis]);
  const elbow = relative([-0.25, -0.2, 0.17]);
  const hand = relative([-0.15, handHeight, handReach + reach * 0.12]);
  arm.add(mesh(mergeParts([limb([0, 0, 0], elbow, 0.05, color), limb(elbow, hand, 0.042, color), { geometry: ball(0.05), position: hand, color: skin }]), material, { cast: true }));
  if (drink) {
    // Kept upright as the arm swings, like the app's held pints.
    const held = new THREE.Group();
    held.position.set(hand[0] + 0.02, hand[1] - 0.12, hand[2] + 0.06);
    held.rotation.x = lift;
    held.scale.setScalar(1 / 0.85);
    held.add(pint(drink, 0.8));
    arm.add(held);
  }
  return root;
}

// =============================================================================================
// The pub dog: a golden retriever who has pulled up a stool and joined the game. One paw on
// the table, a pint up for the cheers, mouth open and tongue out. New for the banner, built
// like the pub cat: faceted balls and cylinders welded into one mesh.
//
// The dog faces +z, and +x is the side nearest the camera. The origin is the top of the stool.

const DOG_SCALE = 1.15;

function dog({ pawOnTable, drink }) {
  const gold = '#C98B3C';
  const light = '#E2B36E';
  const dark = '#8A5620';
  const nose = '#1B1412';
  const group = new THREE.Group();

  const shoulder = (side) => [side * 0.08, 0.42, 0.07];
  const tableElbow = [0.11, 0.3, 0.24];
  const drinkElbow = [-0.18, 0.36, 0.16];
  const drinkPaw = [-0.16, 0.6, 0.2];
  group.add(
    mesh(
      mergeParts([
        // Sat up straight: haunches on the stool, back upright.
        { geometry: ball(0.17, 1), position: [0, 0.14, -0.06], scale: [1.05, 0.85, 1.1], color: gold },
        { geometry: ball(0.15, 1), position: [0, 0.34, 0.02], scale: [0.95, 1.35, 0.9], color: gold },
        { geometry: ball(0.11, 1), position: [0, 0.34, 0.1], scale: [0.85, 1.25, 0.6], color: light },
        // Back legs, with the hind paws dangling off the front of the stool.
        ...[-1, 1].flatMap((side) => [
          { geometry: ball(0.07), position: [side * 0.13, 0.09, 0.04], scale: [0.8, 0.85, 1.4], color: gold },
          { geometry: ball(0.045), position: [side * 0.09, -0.03, 0.17], scale: [1, 0.6, 1.3], color: light },
        ]),
        // Tail hanging down off the back of the stool.
        { geometry: cylinder(0.022, 0.04, 0.26, 5), position: [0.04, 0.0, -0.22], rotation: [0.35, 0, 0.25], color: gold },
        // Neck, red collar and brass tag.
        { geometry: cylinder(0.08, 0.1, 0.14, 6), position: [0, 0.52, 0.05], rotation: [0.3, 0, 0], color: gold },
        { geometry: new THREE.TorusGeometry(0.088, 0.016, 4, 10), position: [0, 0.49, 0.06], rotation: [Math.PI / 2 - 0.3, 0, 0], color: '#B3262C' },
        { geometry: cylinder(0.02, 0.02, 0.006, 8), position: [0, 0.43, 0.145], rotation: [Math.PI / 2 - 0.2, 0, 0], color: BRASS },
        // One front leg resting on the table, paw flat on the rail.
        limb(shoulder(1), tableElbow, 0.04, gold),
        limb(tableElbow, pawOnTable, 0.036, gold),
        { geometry: ball(0.048), position: pawOnTable, scale: [1.1, 0.6, 1.35], color: light },
        // The other raised, holding up a pint.
        limb(shoulder(-1), drinkElbow, 0.04, gold),
        limb(drinkElbow, drinkPaw, 0.036, gold),
        { geometry: ball(0.048), position: drinkPaw, scale: [1.1, 1.2, 1], color: light },
      ]),
      coloured(),
      { cast: true },
    ),
  );

  // The head, turned to the camera and tipped up, mid-pant.
  group.add(
    mesh(
      mergeParts([
        { geometry: ball(0.11, 1), position: [0, 0, 0], scale: [1, 0.95, 1.05], color: gold },
        // Upper jaw and nose.
        { geometry: cylinder(0.048, 0.064, 0.12, 6), position: [0, -0.005, 0.11], rotation: [Math.PI / 2 - 0.12, 0, 0], color: light },
        { geometry: ball(0.027), position: [0, 0.012, 0.175], color: nose },
        // Mouth wide open: the inside, then the dropped lower jaw.
        { geometry: box(0.07, 0.04, 0.09), position: [0, -0.055, 0.1], rotation: [0.2, 0, 0], color: '#5A1F24' },
        { geometry: box(0.075, 0.022, 0.11), position: [0, -0.085, 0.1], rotation: [0.38, 0, 0], color: light },
        // A long pink tongue lolling out over the lower jaw.
        { geometry: box(0.048, 0.012, 0.1), position: [0, -0.09, 0.15], rotation: [0.75, 0, 0], color: '#E86F86' },
        { geometry: ball(0.026), position: [0, -0.125, 0.185], scale: [1, 0.45, 1.1], color: '#E86F86' },
        // Eyes with a little shine, and eyebrows raised.
        ...[-1, 1].flatMap((side) => [
          { geometry: ball(0.017), position: [side * 0.045, 0.035, 0.088], color: nose },
          { geometry: ball(0.006), position: [side * 0.041, 0.042, 0.103], color: '#FFFFFF' },
          { geometry: box(0.035, 0.01, 0.012), position: [side * 0.046, 0.065, 0.09], rotation: [0, 0, side * -0.3], color: dark },
        ]),
        // Floppy ears.
        ...[-1, 1].map((side) => ({ geometry: ball(0.06), position: [side * 0.1, -0.03, -0.02], scale: [0.45, 1.25, 0.9], rotation: [0, 0, side * 0.25], color: dark })),
      ]),
      coloured(),
      { position: [0, 0.62, 0.08], rotation: [-0.22, 0.3, 0.12], cast: true },
    ),
  );

  // The pint, gripped against the raised paw, kept real size whatever the dog's scale.
  const held = pint(drink, 0.7);
  held.position.set(drinkPaw[0] - 0.055, drinkPaw[1] - 0.11, drinkPaw[2] + 0.02);
  held.rotation.z = 0.12;
  held.scale.setScalar(1 / DOG_SCALE);
  group.add(held);
  return group;
}

// =============================================================================================
// The banner's scene.

const SKIN = '#EFE6D6';

export function buildScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#140B06');
  scene.fog = new THREE.Fog('#140B06', 7, 16);

  // The pub's own lighting (PubScene.js), plus a soft fill from your side so faces read.
  scene.add(new THREE.HemisphereLight('#FFD2A0', '#3A2214', 1.0));
  const barGlow = new THREE.PointLight('#FFC27A', 2.2, 3.5, 1.4);
  barGlow.position.set(0, 1.3, BACK_WALL - 0.7);
  scene.add(barGlow);
  const fillLight = new THREE.DirectionalLight('#FFE2BC', 0.55);
  fillLight.position.set(0.6, 1.6, -3);
  scene.add(fillLight);

  const glowTexture = puffTexture({ size: 64, softness: 0.4 });
  scene.add(pubRoom());
  scene.add(fire(glowTexture));
  scene.add(pendantLamp(0.62, 0.3, 0.02, glowTexture));
  scene.add(pendantLamp(-0.62, 0.3, -0.015, glowTexture));
  scene.add(haze(glowTexture));
  scene.add(darts());
  scene.add(fruitMachine(glowTexture));
  scene.add(lastOrdersBell());
  scene.add(pubTable());

  // On the felt: chips as separate stacks, one colour each and all the same height, plus the
  // deck, a hand of cards, beer mats and a packet of crisps.
  const onFelt = new THREE.Group();
  onFelt.position.y = FELT_TOP;
  scene.add(onFelt);
  // Each regular has their own five stacks, one per chip colour in chip order (white to black,
  // left to right as you look), stepping down from the tallest white to the shortest black.
  const STACK_HEIGHTS = [10, 8, 6, 4, 2];
  const SPACING = 0.113;
  const rows = [
    { seat: [0.78, 1.1], centre: [0.6, 0.43] },
    { seat: [0, 1.2], centre: [0, 0.53] },
    { seat: [-0.78, 1.1], centre: [-0.6, 0.43] },
  ];
  const stacks = rows.flatMap(({ seat, centre }) => {
    // Along the row: square to the line from the stacks to the player, pointing to your left (+x).
    const towardPlayer = new THREE.Vector2(seat[0] - centre[0], seat[1] - centre[1]).normalize();
    const along = new THREE.Vector2(towardPlayer.y, -towardPlayer.x);
    return chipOrder.map((colour, index) => {
      const offset = (2 - index) * SPACING;
      return { colour, x: centre[0] + along.x * offset, z: centre[1] + along.y * offset, count: STACK_HEIGHTS[index] };
    });
  });
  onFelt.add(chips(stacks));
  onFelt.add(
    mesh(
      mergeParts([
        { geometry: box(0.15, 0.05, 0.21), position: [0.36, 0.025, 0.16], rotation: [0, 0.3, 0], color: '#F4EFE4' },
        { geometry: box(0.126, 0.003, 0.186), position: [0.36, 0.051, 0.16], rotation: [0, 0.3, 0], color: '#7A1E22' },
        ...[-0.2, 0.05].map((turn, index) => ({ geometry: box(0.07, 0.003, 0.1), position: [-0.05 + index * 0.03, 0.004 + index * 0.003, -0.42], rotation: [0, turn, 0], color: '#7A1E22' })),
        { geometry: box(0.13, 0.005, 0.13), position: [-1.0, 0.004, 0.0], rotation: [0, 0.5, 0], color: '#E6D7B0' },
        { geometry: box(0.13, 0.005, 0.13), position: [1.02, 0.004, 0.5], rotation: [0, 0.2, 0], color: '#1F4E8C' },
        { geometry: new THREE.OctahedronGeometry(1, 0), position: [-0.42, 0.03, -0.5], rotation: [0, 0.5, 0], scale: [0.085, 0.028, 0.12], color: '#2A63C8' },
        { geometry: box(0.15, 0.012, 0.035), position: [-0.44, 0.03, -0.48], rotation: [0, 0.5, 0], color: '#D93A2E' },
        ...[[0.1, 0.06], [0.13, -0.02], [0.07, 0.11], [-0.08, 0.1]].map(([dx, dz], index) => ({
          geometry: ball(0.018, 0), position: [-0.42 + dx, 0.006, -0.5 + dz], rotation: [index, index * 2, 0], scale: [1, 0.3, 0.8], color: '#F2C14E',
        })),
      ]),
      coloured(),
      { cast: true },
    ),
  );
  const leftPint = pint(BEERS.lager, 0.45);
  leftPint.position.set(1.02, 0.008, 0.5);
  onFelt.add(leftPint);

  // Two lads and a lass in the chip colours, glasses up for a cheers, on the far side.
  const fabric = coloured({ map: tweedTexture() });
  const seat = (x, z) => ({ position: [x, 0.27, z], facing: Math.atan2(-x, -z) });
  scene.add(
    regular({
      ...seat(0.78, 1.1),
      color: colors.blue,
      legs: '#2E2E36',
      outfit: { hat: 'flatCap', hatColor: '#6E5B44', moustache: '#4A2E1A', scarf: ['#E2C044', '#20335E'] },
      drink: BEERS.bitter,
      lift: 0.95,
      toward: 0.95,
      reach: 0.8,
      material: fabric,
    }),
  );
  scene.add(
    regular({
      ...seat(0, 1.2),
      color: colors.red,
      legs: '#2B2321',
      outfit: { hair: '#6B3A1E' },
      drink: BEERS.cider,
      lift: 0.85,
      toward: 0.6,
      reach: 0.8,
      material: fabric,
    }),
  );
  scene.add(
    regular({
      ...seat(-0.78, 1.1),
      color: colors.green,
      legs: '#3B3328',
      outfit: { hat: 'porkPie', hatColor: '#3C3A38', trimColor: '#7A1E22', beard: '#5A3A22', glasses: '#1A1A1A' },
      drink: BEERS.stout,
      lift: 0.95,
      toward: -0.1,
      reach: 0.8,
      material: fabric,
    }),
  );

  // The dog, pulled up on a bar stool at the end of the table, side-on to the game and
  // turned a little to the camera.
  const STOOL = { x: -1.45, z: 0.75, top: -0.16 };
  const DOG_FACING = 2.36;
  scene.add(
    mesh(
      mergeParts([
        { geometry: cylinder(0.2, 0.19, 0.05, 10), position: [0, STOOL.top - 0.025, 0], color: '#6A2219' },
        { geometry: cylinder(0.2, 0.2, 0.03, 10), position: [0, STOOL.top - 0.065, 0], color: DARK_OAK },
        ...[0, 1, 2, 3].map((leg) => {
          const angle = Math.PI / 4 + (leg * Math.PI) / 2;
          return { geometry: cylinder(0.022, 0.028, STOOL.top - FLOOR_Y, 5), position: [Math.cos(angle) * 0.13, (STOOL.top + FLOOR_Y) / 2 - 0.04, Math.sin(angle) * 0.13], rotation: [Math.sin(angle) * 0.1, 0, -Math.cos(angle) * 0.1], color: OAK };
        }),
        { geometry: new THREE.TorusGeometry(0.15, 0.012, 4, 10), position: [0, -0.5, 0], rotation: [Math.PI / 2, 0, 0], color: BRASS },
      ]),
      coloured({ map: woodTexture({ size: 64, rings: 6, seed: 19 }) }),
      { position: [STOOL.x, 0, STOOL.z], cast: true },
    ),
  );
  const dogY = STOOL.top - 0.01;
  // The table paw rests on top of the leather rail, in the dog's own (scaled) coordinates.
  const railTop = (RAIL_HEIGHT - dogY) / DOG_SCALE + 0.02;
  const pubDog = dog({ pawOnTable: [0.1, railTop, 0.4], drink: BEERS.bitter });
  pubDog.position.set(STOOL.x, dogY, STOOL.z);
  pubDog.rotation.y = DOG_FACING;
  pubDog.scale.setScalar(DOG_SCALE);
  scene.add(pubDog);

  return scene;
}
