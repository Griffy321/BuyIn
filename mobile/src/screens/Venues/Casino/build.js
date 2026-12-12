import * as THREE from 'three';
import { fractalNoise, paintTexture } from '../kit';

// Helpers for building the casino cheaply. Lots of small static pieces (a column's base, its
// shaft, its capital...) are painted with their own colour and then welded into ONE mesh, so the
// phone draws them all in a single go instead of one draw per piece.

// Moves, turns and colours a primitive so it can be welded together with others.
// rotation is [x, y, z] in radians; scale is one number or [x, y, z].
export function part(
  geometry,
  { color = '#FFFFFF', position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, quaternion } = {},
) {
  const shaped = geometry.index ? geometry.toNonIndexed() : geometry;
  const turn = quaternion
    ? new THREE.Quaternion(...quaternion)
    : new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
  const size = Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale);
  shaped.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position), turn, size));

  const tint = new THREE.Color(color);
  const count = shaped.getAttribute('position').count;
  const paint = new Float32Array(count * 3);
  for (let vertex = 0; vertex < count; vertex++) {
    paint.set([tint.r, tint.g, tint.b], vertex * 3);
  }
  shaped.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  return shaped;
}

// Welds a list of parts into one geometry. Use it with a material that has `vertexColors`.
export function mergeParts(parts) {
  const total = parts.reduce((sum, piece) => sum + piece.getAttribute('position').count, 0);
  const merged = new THREE.BufferGeometry();
  [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['color', 3],
  ].forEach(([name, itemSize]) => {
    const values = new Float32Array(total * itemSize);
    let offset = 0;
    parts.forEach((piece) => {
      const attribute = piece.getAttribute(name);
      if (attribute) values.set(attribute.array, offset * itemSize);
      offset += piece.getAttribute('position').count;
    });
    merged.setAttribute(name, new THREE.BufferAttribute(values, itemSize));
  });
  merged.computeBoundingSphere();
  return merged;
}

// One flat triangle facing whoever sees its corners go anticlockwise.
export function triangle(first, second, third) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...first, ...second, ...third]), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
  geometry.computeVertexNormals();
  return geometry;
}

// --- Textures. All painted on the CPU once, small, and tinted by the material colour. ---

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

// White marble with grey veins winding through it.
export function marbleTexture({ size = 128, seed = 11, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
      const warp = fractalNoise(u, v, { scale: 3, seed });
      const vein = Math.abs(Math.sin((u * 2 + v * 3 + warp * 5) * Math.PI));
      const thinVein = (1 - vein) ** 12;
      const cloud = fractalNoise(u, v, { scale: 5, seed: seed + 3 });
      const value = 1 - 0.55 * thinVein - 0.18 * (1 - cloud);
      return [clampByte(255 * value), clampByte(250 * value), clampByte(242 * value)];
    },
    { repeat },
  );
}

// Art-deco wallpaper: rows of gold fans on a dark wine background. Painted in full colour, so
// use it on a white material.
export function decoTexture({ size = 128, repeat } = {}) {
  const gold = [150, 112, 52];
  const wine = [34, 9, 16];
  return paintTexture(
    size,
    (u, v) => {
      // Two rows of fans per tile, the second shifted half a fan along.
      const row = v < 0.5 ? 0 : 1;
      const localU = (u + row * 0.5) % 1;
      const localV = (v - row * 0.5) * 2;
      const dx = localU - 0.5;
      const dy = localV * 0.5;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);
      const rayIndex = (angle / Math.PI) * 9;
      const onRay = distance < 0.46 && distance > 0.1 && Math.abs(rayIndex - Math.round(rayIndex)) < 0.05;
      const onArc = Math.abs(distance - 0.48) < 0.014 || Math.abs(distance - 0.3) < 0.009;
      const speck = fractalNoise(u, v, { scale: 8, octaves: 3, seed: 21 });
      if (onRay || onArc) {
        const shine = 0.8 + speck * 0.4;
        return gold.map((channel) => clampByte(channel * shine));
      }
      const shade = 0.75 + speck * 0.5;
      return wine.map((channel) => clampByte(channel * shade));
    },
    { repeat },
  );
}

// A loud casino carpet: deep red with a gold diamond lattice and little rosettes.
export function carpetTexture({ size = 128, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
      const cellU = (u * 4) % 1;
      const cellV = (v * 4) % 1;
      const diamond = Math.abs(cellU - 0.5) + Math.abs(cellV - 0.5);
      const lattice = Math.abs(diamond - 0.5) < 0.05;
      const rosette = diamond < 0.14;
      const fuzz = fractalNoise(u, v, { scale: 16, octaves: 2, seed: 31 });
      if (lattice) return [clampByte(170 * (0.8 + fuzz * 0.4)), clampByte(120 * (0.8 + fuzz * 0.4)), 40];
      if (rosette) return [clampByte(30 + fuzz * 20), clampByte(60 + fuzz * 30), clampByte(52 + fuzz * 20)];
      return [
        clampByte(95 * (0.7 + fuzz * 0.6)),
        clampByte(16 * (0.7 + fuzz * 0.6)),
        clampByte(26 * (0.7 + fuzz * 0.6)),
      ];
    },
    { repeat },
  );
}

// Plush velvet: soft blotches with fine vertical pile lines.
export function velvetTexture({ size = 128, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
      const blotch = fractalNoise(u, v, { scale: 4, seed: 41 });
      const pile = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 24);
      const value = 0.55 + blotch * 0.35 + pile * 0.1;
      const level = clampByte(255 * value);
      return [level, level, level];
    },
    { repeat },
  );
}

// Slot machine reel: a strip of symbols (cherries, gold bars, red sevens, bells) on white.
export function reelTexture({ size = 64 } = {}) {
  const symbols = [
    [220, 30, 50],
    [230, 175, 40],
    [40, 90, 210],
    [30, 160, 80],
  ];
  return paintTexture(
    size,
    (u, v) => {
      const slot = Math.floor(v * symbols.length);
      const inSlotV = v * symbols.length - slot;
      const dx = u - 0.5;
      const dy = inSlotV - 0.5;
      const isSymbol = slot % 2 === 0 ? dx * dx + dy * dy < 0.07 : Math.abs(dx) < 0.3 && Math.abs(dy) < 0.16;
      const divider = inSlotV < 0.04;
      if (divider) return [150, 150, 150];
      return isSymbol ? symbols[slot] : [250, 246, 236];
    },
    { pixelated: true },
  );
}

// A coffered ceiling: dark sunken panels framed by gold beams, with a gold rosette in each.
export function cofferTexture({ size = 64, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
      const edge = Math.min(u, v, 1 - u, 1 - v);
      const dx = u - 0.5;
      const dy = v - 0.5;
      const rosette = Math.sqrt(dx * dx + dy * dy) < 0.08;
      const fuzz = fractalNoise(u, v, { scale: 4, octaves: 2, seed: 51 });
      if (edge < 0.06) return [clampByte(150 + fuzz * 40), clampByte(108 + fuzz * 30), 45];
      if (edge < 0.11) return [20, 8, 10];
      if (rosette) return [170, 125, 55];
      return [clampByte(42 + fuzz * 14), clampByte(14 + fuzz * 6), clampByte(20 + fuzz * 8)];
    },
    { repeat },
  );
}

// A repeatable stream of random numbers between 0 and 1 (the same seed gives the same
// sequence), so scattered things land in the same places every time the scene is built.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
