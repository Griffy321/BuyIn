import * as THREE from 'three';

// Textures are painted pixel by pixel into a DataTexture, because phones have no <canvas> to
// draw on and image files would need loading. This works the same on phones and in the browser.
// Keep sizes small and powers of two (64, 128, 256): each one is built once, on the CPU.

// A repeatable pseudo-random number for a whole-number grid point, between 0 and 1.
function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

// Smooth noise between 0 and 1. `period` makes it wrap so the texture tiles without seams.
export function valueNoise(x, y, seed = 0, period = 0) {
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

// Layered noise: big soft blotches with finer detail on top. u and v run 0 to 1 across the
// texture, and `scale` is how many blotches fit across it. Tiles seamlessly.
export function fractalNoise(u, v, { scale = 4, octaves = 4, seed = 0 } = {}) {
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

// Builds a texture from a painter function. `paint(u, v)` returns [r, g, b] or [r, g, b, a],
// each 0 to 255, for the point u, v (each 0 to 1).
export function paintTexture(size, paint, { repeat = [1, 1], pixelated = false } = {}) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a = 255] = paint(x / size, y / size);
      const offset = (y * size + x) * 4;
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = b;
      data[offset + 3] = a;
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

// A light grey grain to use as a material's `map`. The material's own `color` tints it, so
// one grain can texture anything: shade 0 to 1 is how dark the darkest specks get.
export function grainTexture({ size = 128, scale = 6, shade = 0.35, seed = 1, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
      const n = fractalNoise(u, v, { scale, seed });
      const value = Math.round(255 * (1 - shade * (1 - n)));
      return [value, value, value];
    },
    { repeat }
  );
}

// Wood grain running along u, light grey so the material colour tints it.
export function woodTexture({ size = 128, rings = 10, shade = 0.4, seed = 2, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
      const wobble = fractalNoise(u, v, { scale: 3, seed }) * 2.2;
      const ring = Math.abs(Math.sin((v * rings + wobble) * Math.PI));
      const fleck = fractalNoise(u, v, { scale: 16, octaves: 2, seed: seed + 9 });
      const value = Math.round(255 * (1 - shade * (0.55 * ring ** 3 + 0.45 * (1 - fleck))));
      return [value, value, value];
    },
    { repeat }
  );
}

// Bricks with darker mortar. `rows` bricks tall, each row offset by half a brick.
export function brickTexture({ size = 128, rows = 8, columns = 4, shade = 0.45, seed = 3, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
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
    },
    { repeat }
  );
}

// A soft round puff that fades to clear at its edge, for smoke, steam, haze or glow sprites.
// Use it on a transparent material with depthWrite={false}.
export function puffTexture({ size = 64, softness = 0.6, seed = 4 } = {}) {
  return paintTexture(size, (u, v) => {
    const dx = u - 0.5;
    const dy = v - 0.5;
    const distance = Math.sqrt(dx * dx + dy * dy) * 2;
    const wisp = fractalNoise(u, v, { scale: 3, octaves: 3, seed });
    const edge = Math.max(0, 1 - distance - (wisp - 0.5) * softness);
    const alpha = Math.round(255 * Math.min(1, edge ** 1.6 * (0.5 + wisp)));
    return [255, 255, 255, alpha];
  });
}
