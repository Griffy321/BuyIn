// The banner's 3D table, built from the same pieces as the app's venues: the kit's table and
// chips (mobile/src/screens/Venues/kit) and the casino's dressed guests (Venues/Casino).
// The app's versions are React components that animate; these are plain three.js copies,
// posed still for a photo. If a venue piece changes shape, copy the change here.

import * as THREE from '../../../mobile/node_modules/three/build/three.module.js';

// --- mobile/src/theme.js ---
const colors = {
  white: '#FFFFFF',
  red: '#D93636',
  green: '#15924F',
  blue: '#2468DB',
  black: '#17191C',
  inactive: '#A9B0BA',
};
const chipOrder = [colors.white, colors.red, colors.green, colors.blue, colors.black];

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

// --- kit/textures.js ---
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
function paintTexture(size, paint, { repeat = [1, 1] } = {}) {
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
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}
function grainTexture({ size = 128, scale = 6, shade = 0.35, seed = 1, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
      const value = Math.round(255 * (1 - shade * (1 - fractalNoise(u, v, { scale, seed }))));
      return [value, value, value];
    },
    { repeat },
  );
}
function woodTexture({ size = 128, rings = 10, shade = 0.4, seed = 2, repeat } = {}) {
  return paintTexture(
    size,
    (u, v) => {
      const wobble = fractalNoise(u, v, { scale: 3, seed }) * 2.2;
      const ring = Math.abs(Math.sin((v * rings + wobble) * Math.PI));
      const fleck = fractalNoise(u, v, { scale: 16, octaves: 2, seed: seed + 9 });
      const value = Math.round(255 * (1 - shade * (0.55 * ring ** 3 + 0.45 * (1 - fleck))));
      return [value, value, value];
    },
    { repeat },
  );
}

// --- Casino/build.js ---
function part(geometry, { color = '#FFFFFF', position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, quaternion } = {}) {
  const shaped = geometry.index ? geometry.toNonIndexed() : geometry;
  const turn = quaternion
    ? new THREE.Quaternion(...quaternion)
    : new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
  const size = Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale);
  shaped.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position), turn, size));
  const tint = new THREE.Color(color);
  const count = shaped.getAttribute('position').count;
  const paint = new Float32Array(count * 3);
  for (let vertex = 0; vertex < count; vertex++) paint.set([tint.r, tint.g, tint.b], vertex * 3);
  shaped.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  return shaped;
}
function mergeParts(parts) {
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
function triangle(first, second, third) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...first, ...second, ...third]), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
  geometry.computeVertexNormals();
  return geometry;
}

// --- kit/Table.js ---
function edgePoints(inset, startX = 0) {
  const radius = HALF_WIDTH - inset;
  const points = [new THREE.Vector2(startX, radius)];
  const END_STEPS = 14;
  for (let step = 0; step <= END_STEPS; step++) {
    const angle = Math.PI / 2 - (Math.PI * step) / END_STEPS;
    points.push(new THREE.Vector2(STRAIGHT_HALF + radius * Math.cos(angle), radius * Math.sin(angle)));
  }
  for (let step = 0; step <= END_STEPS; step++) {
    const angle = -Math.PI / 2 - (Math.PI * step) / END_STEPS;
    points.push(new THREE.Vector2(-STRAIGHT_HALF + radius * Math.cos(angle), radius * Math.sin(angle)));
  }
  if (startX > 0) points.push(new THREE.Vector2(-startX, radius));
  return points;
}
function railOutline(outerInset, innerInset, gapHalf) {
  return [...edgePoints(outerInset, gapHalf), ...edgePoints(innerInset, gapHalf).reverse()];
}
function slabGeometry(points, thickness, hole, rounding = 0) {
  const shape = new THREE.Shape(points);
  if (hole) shape.holes.push(new THREE.Path(hole));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness - rounding * 2,
    bevelEnabled: rounding > 0,
    bevelThickness: rounding,
    bevelSize: rounding,
    bevelSegments: 2,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, -rounding, 0);
  return geometry;
}
function lambert(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
}
function mesh(geometry, material, { position = [0, 0, 0], rotation = [0, 0, 0], cast = true, receive = true } = {}) {
  const made = new THREE.Mesh(geometry, material);
  made.position.set(...position);
  made.rotation.set(...rotation);
  made.castShadow = cast;
  made.receiveShadow = receive;
  return made;
}
function table(look) {
  const group = new THREE.Group();
  const add = (geometry, color, map, y) => group.add(mesh(geometry, lambert(color, { map: map ?? null }), { position: [0, y, 0] }));
  add(slabGeometry(edgePoints(0.015), BODY_THICKNESS, null, 0.015), look.body, look.bodyMap, 0);
  add(slabGeometry(edgePoints(0.07), 0.06), look.apron, look.bodyMap, -BODY_THICKNESS);
  add(slabGeometry(edgePoints(RAIL_WIDTH + 0.05), FELT_TOP), look.felt, look.feltMap, FELT_TOP);
  add(slabGeometry(edgePoints(RAIL_WIDTH - 0.01), RACETRACK_TOP, edgePoints(RAIL_WIDTH + 0.06)), look.racetrack, look.racetrackMap, RACETRACK_TOP);
  add(
    slabGeometry(railOutline(0.03, RAIL_WIDTH - 0.03, DEALER_GAP_HALF + 0.03), RAIL_HEIGHT, null, 0.03),
    look.rail,
    look.railMap,
    RAIL_HEIGHT,
  );
  group.add(mesh(new THREE.CylinderGeometry(0.4, 0.62, 0.58, 8), lambert(look.base), { position: [0, -0.51, 0] }));
  return group;
}

// --- kit/Felt.js: the BuyIn logo in squares, the card spots and the deck ---
const LOGO_LETTERS = {
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.', '.....', '.....'],
  u: ['.....', '.....', '#...#', '#...#', '#...#', '#...#', '.####', '.....', '.....'],
  y: ['.....', '.....', '#...#', '#...#', '#...#', '#...#', '.####', '....#', '.###.'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####', '.....', '.....'],
  n: ['.....', '.....', '####.', '#...#', '#...#', '#...#', '#...#', '.....', '.....'],
};
function feltDressing({ logoColor, logoOpacity, spotColor, spotOpacity, deckBack }) {
  const group = new THREE.Group();
  const cells = [];
  const columns = 5 * 6 - 1;
  [...'BuyIn'].forEach((letter, letterIndex) => {
    LOGO_LETTERS[letter].forEach((row, rowIndex) => {
      [...row].forEach((pixel, columnIndex) => {
        if (pixel !== '#') return;
        const column = letterIndex * 6 + columnIndex;
        cells.push([-(column - (columns - 1) / 2) * 0.03, -0.185 - (rowIndex + 0.5) * 0.026]);
      });
    });
  });
  const logo = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.03, 0.026),
    new THREE.MeshBasicMaterial({ color: logoColor, transparent: true, opacity: logoOpacity, depthWrite: false }),
    cells.length,
  );
  const matrix = new THREE.Matrix4();
  cells.forEach(([x, z], index) => {
    matrix.makeRotationX(-Math.PI / 2).setPosition(x, 0.002, z);
    logo.setMatrixAt(index, matrix);
  });
  group.add(logo);
  [-0.5, -0.25, 0, 0.25, 0.5].forEach((x) => {
    group.add(
      mesh(new THREE.PlaneGeometry(0.21, 0.3), new THREE.MeshBasicMaterial({ color: spotColor, transparent: true, opacity: spotOpacity }), {
        position: [x, 0.002, -0.02],
        rotation: [-Math.PI / 2, 0, 0],
        cast: false,
      }),
    );
  });
  // The deck sits off to the dealer's side, so it doesn't hide the middle guest's chips.
  group.add(mesh(new THREE.BoxGeometry(0.15, 0.05, 0.21), lambert(colors.white), { position: [0.3, 0.025, 0.2], rotation: [0, 0.35, 0] }));
  group.add(mesh(new THREE.BoxGeometry(0.125, 0.002, 0.185), new THREE.MeshBasicMaterial({ color: deckBack }), { position: [0.3, 0.051, 0.2], rotation: [0, 0.35, 0] }));
  return group;
}

// --- Casino/CasinoProps.js: the gold betting line on the felt and the gilding on the rail ---
function feltLine({ inset = 0.11, width = 0.012, color = '#D2A64A' } = {}) {
  const radius = HALF_WIDTH - RAIL_WIDTH - 0.05 - inset;
  const stadium = (size) => {
    const points = [];
    const STEPS = 16;
    for (let step = 0; step <= STEPS; step++) {
      const angle = Math.PI / 2 - (Math.PI * step) / STEPS;
      points.push(new THREE.Vector2(STRAIGHT_HALF + size * Math.cos(angle), size * Math.sin(angle)));
    }
    for (let step = 0; step <= STEPS; step++) {
      const angle = -Math.PI / 2 - (Math.PI * step) / STEPS;
      points.push(new THREE.Vector2(-STRAIGHT_HALF + size * Math.cos(angle), size * Math.sin(angle)));
    }
    return points;
  };
  const shape = new THREE.Shape(stadium(radius));
  shape.holes.push(new THREE.Path(stadium(radius - width)));
  const flat = new THREE.ShapeGeometry(shape);
  flat.rotateX(Math.PI / 2);
  return mesh(flat, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), { position: [0, 0.0015, 0], cast: false });
}
function ovalPoints(radius, startX = 0) {
  const points = [[startX, radius]];
  const STEPS = 20;
  for (let step = 0; step <= STEPS; step++) {
    const angle = Math.PI / 2 - (Math.PI * step) / STEPS;
    points.push([STRAIGHT_HALF + radius * Math.cos(angle), radius * Math.sin(angle)]);
  }
  for (let step = 0; step <= STEPS; step++) {
    const angle = -Math.PI / 2 - (Math.PI * step) / STEPS;
    points.push([-STRAIGHT_HALF + radius * Math.cos(angle), radius * Math.sin(angle)]);
  }
  points.push([-startX, radius]);
  return points;
}
function ribbon(first, second) {
  const positions = [];
  for (let index = 0; index < first.length - 1; index++) {
    const a = first[index], b = first[index + 1], c = second[index], d = second[index + 1];
    positions.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  return geometry;
}
function tableGilding(color = '#D4A64C') {
  const onRail = (radius) => ovalPoints(radius, DEALER_GAP_HALF + 0.05).map(([x, z]) => [x, RAIL_HEIGHT + 0.001, z]);
  const round = (y) => ovalPoints(HALF_WIDTH + 0.004).map(([x, z]) => [x, y, z]);
  const group = new THREE.Group();
  group.add(mesh(ribbon(onRail(HALF_WIDTH - 0.07), onRail(HALF_WIDTH - 0.085)), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), { cast: false }));
  group.add(mesh(ribbon(round(-0.03), round(-0.06)), lambert(color, { emissive: '#3A2408', side: THREE.DoubleSide }), { cast: false }));
  return group;
}

// --- kit/Chips.js ---
const CHIP_SIDES = 24;
function chipGeometry(hex) {
  const geometry = new THREE.CylinderGeometry(CHIP_RADIUS, CHIP_RADIUS, CHIP_HEIGHT, CHIP_SIDES, 1).toNonIndexed();
  geometry.computeVertexNormals();
  const base = new THREE.Color(hex);
  const mark = new THREE.Color(hex === colors.white ? colors.inactive : colors.white);
  const count = geometry.getAttribute('position').count;
  const paint = new Float32Array(count * 3);
  for (let vertex = 0; vertex < count; vertex++) {
    const side = Math.floor(vertex / 6);
    const color = side < CHIP_SIDES && side % 4 === 0 ? mark : base;
    paint.set([color.r, color.g, color.b], vertex * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  return geometry;
}
// A repeatable random stream (Casino/build.js makeRandom), so the stacks' wobble is the same every render.
function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
const random = makeRandom(7);
// A neat stack: `count` chips of ONE colour at x, z with a little wobble, like the app's stackPlacements.
function stackPlacements(count, x, z, wobble = 0.004) {
  return Array.from({ length: count }, (_, position) => [
    x + (random() - 0.5) * wobble,
    CHIP_HEIGHT * (position + 0.5),
    z + (random() - 0.5) * wobble,
    random() * Math.PI * 2,
  ]);
}
function chips(byColour) {
  const group = new THREE.Group();
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Euler();
  byColour.forEach((placements, colour) => {
    if (!placements.length) return;
    const instanced = new THREE.InstancedMesh(
      chipGeometry(chipOrder[colour]),
      new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      placements.length,
    );
    placements.forEach(([x, y, z, spin], index) => {
      turn.set(0, spin, 0);
      matrix.makeRotationFromEuler(turn).setPosition(x, y, z);
      instanced.setMatrixAt(index, matrix);
    });
    instanced.castShadow = true;
    instanced.receiveShadow = true;
    group.add(instanced);
  });
  return group;
}
// --- Casino/CasinoPeople.js ---
const HEAD = [0, 0.32, 0];
const HEAD_RADIUS = 0.13;
const SHOULDER_RIGHT = [-0.19, 0.06, 0.02];
const TORSO_TURN = Math.PI / 6;
const TORSO = { top: 0.21, bottom: 0.13, height: 0.32, y: -0.03 };
function chestFront(y) {
  const bottom = TORSO.y - TORSO.height / 2;
  const radius = TORSO.bottom + ((TORSO.top - TORSO.bottom) * (y - bottom)) / TORSO.height;
  return radius * Math.cos(Math.PI / 6) + 0.004;
}
function limb(from, to) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return { position: start.add(end).multiplyScalar(0.5).toArray(), quaternion: rotation.toArray(), length: direction.length() };
}
function armParts(side, { sleeves, skin, handReach, handHeight, origin = [0, 0, 0] }) {
  const shift = (point) => point.map((value, axis) => value - origin[axis]);
  const shoulder = shift([side * 0.19, 0.06, 0.02]);
  const elbow = shift([side * 0.25, -0.2, 0.17]);
  const hand = shift([side * 0.15, handHeight, handReach]);
  const upper = limb(shoulder, elbow);
  const lower = limb(elbow, hand);
  return [
    part(new THREE.CylinderGeometry(0.05, 0.05, upper.length, 5), { color: sleeves, position: upper.position, quaternion: upper.quaternion }),
    part(new THREE.CylinderGeometry(0.042, 0.042, lower.length, 5), { color: sleeves, position: lower.position, quaternion: lower.quaternion }),
    part(new THREE.IcosahedronGeometry(0.05, 0), { color: skin, position: hand }),
  ];
}
const atHead = (x, y, z) => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z];
function bowTie(color = '#0E0E10', y = 0.125) {
  const z = chestFront(y) + 0.012;
  return [
    part(new THREE.ConeGeometry(0.026, 0.045, 4), { color, position: [0.024, y, z], rotation: [0, 0, Math.PI / 2] }),
    part(new THREE.ConeGeometry(0.026, 0.045, 4), { color, position: [-0.024, y, z], rotation: [0, 0, -Math.PI / 2] }),
    part(new THREE.BoxGeometry(0.018, 0.018, 0.018), { color, position: [0, y, z] }),
  ];
}
function tuxedo({ shirt = '#F3EFE6', tie = '#0E0E10', lapel = '#2A2A30', pocket } = {}) {
  const top = 0.13;
  const bottom = -0.1;
  const parts = [
    part(triangle([-0.06, top, chestFront(top)], [0, bottom, chestFront(bottom)], [0.06, top, chestFront(top)]), { color: shirt }),
    part(triangle([-0.06, top, chestFront(top) - 0.001], [-0.1, top, chestFront(top) - 0.002], [-0.005, bottom - 0.02, chestFront(bottom - 0.02) - 0.001]), { color: lapel }),
    part(triangle([0.1, top, chestFront(top) - 0.002], [0.06, top, chestFront(top) - 0.001], [0.005, bottom - 0.02, chestFront(bottom - 0.02) - 0.001]), { color: lapel }),
    part(new THREE.CylinderGeometry(0.075, 0.08, 0.02, 6), { color: shirt, position: [0, 0.135, 0] }),
    ...bowTie(tie),
  ];
  if (pocket) parts.push(part(new THREE.BoxGeometry(0.04, 0.025, 0.01), { color: pocket, position: [0.1, 0.07, chestFront(0.07)] }));
  return parts;
}
function pearls(color = '#F6F0E2', count = 11) {
  return Array.from({ length: count }, (_, bead) => {
    const angle = (bead / count) * Math.PI * 2;
    const front = Math.cos(angle) > 0 ? 1 : 0;
    return part(new THREE.IcosahedronGeometry(0.017, 0), {
      color,
      position: [Math.sin(angle) * 0.08, 0.142 - front * Math.cos(angle) * 0.02, Math.cos(angle) * 0.085],
    });
  });
}
function hairBun(color = '#2B1A12') {
  return [
    part(new THREE.IcosahedronGeometry(HEAD_RADIUS * 1.06, 0), { color, position: atHead(0, 0.02, -0.03) }),
    part(new THREE.IcosahedronGeometry(0.07, 0), { color, position: atHead(0, 0.08, -0.12) }),
  ];
}
function tiara(color = '#E9F2FF') {
  return [-0.06, -0.03, 0, 0.03, 0.06].map((x, point) =>
    part(new THREE.ConeGeometry(0.012, point === 2 ? 0.06 : 0.035, 4), {
      color,
      position: atHead(x, 0.13 + (point === 2 ? 0.01 : 0), 0.06 - Math.abs(x) * 0.6),
    }),
  );
}
function earrings(color = '#F2D16B') {
  return [-1, 1].map((side) => part(new THREE.OctahedronGeometry(0.02, 0), { color, position: atHead(side * 0.13, -0.05, 0.0) }));
}
function topHat(color = '#0D0D10', band = '#7A1424') {
  return [
    part(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 8), { color, position: atHead(0, 0.1, 0) }),
    part(new THREE.CylinderGeometry(0.1, 0.095, 0.2, 8), { color, position: atHead(0, 0.2, 0) }),
    part(new THREE.CylinderGeometry(0.102, 0.1, 0.035, 8), { color: band, position: atHead(0, 0.125, 0) }),
  ];
}

// --- Casino/CasinoProps.js: the drinks ---
const GLASS = '#DDEBFF';
const CHAMPAGNE = '#F3D27A';
const glass = (opacity) =>
  new THREE.MeshLambertMaterial({ color: GLASS, emissive: '#2A3442', transparent: true, opacity: opacity + 0.12, depthWrite: false, flatShading: true });
function flute() {
  const group = new THREE.Group();
  const add = (geometry, material, y) => group.add(mesh(geometry, material, { position: [0, y, 0], cast: false }));
  add(new THREE.CylinderGeometry(0.026, 0.028, 0.004, 8), glass(0.45), 0.002);
  add(new THREE.CylinderGeometry(0.004, 0.004, 0.075, 4), glass(0.45), 0.04);
  add(new THREE.CylinderGeometry(0.018, 0.011, 0.04, 7), lambert(CHAMPAGNE, { emissive: '#5A3E08' }), 0.087);
  add(new THREE.CylinderGeometry(0.024, 0.012, 0.115, 7, 1, true), glass(0.28), 0.125);
  add(new THREE.CylinderGeometry(0.021, 0.0175, 0.016, 7), lambert(CHAMPAGNE, { emissive: '#6A4A10' }), 0.115);
  return group;
}
function martini() {
  const group = new THREE.Group();
  group.add(mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.004, 8), glass(0.45), { position: [0, 0.002, 0], cast: false }));
  group.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.075, 4), glass(0.45), { position: [0, 0.04, 0], cast: false }));
  group.add(mesh(new THREE.ConeGeometry(0.058, 0.055, 8, 1, true), glass(0.3), { position: [0, 0.1, 0], rotation: [Math.PI, 0, 0], cast: false }));
  group.add(
    mesh(new THREE.ConeGeometry(0.048, 0.044, 8), lambert('#E7EDCF', { transparent: true, opacity: 0.75 }), {
      position: [0, 0.097, 0],
      rotation: [Math.PI, 0, 0],
      cast: false,
    }),
  );
  group.add(mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.09, 4), new THREE.MeshBasicMaterial({ color: '#D9B25A' }), { position: [0.014, 0.104, 0], rotation: [0, 0, 0.5], cast: false }));
  group.add(mesh(new THREE.IcosahedronGeometry(0.011, 0), lambert('#5F7D22'), { position: [0.008, 0.095, 0], cast: false }));
  return group;
}

// A seated, dressed guest (CasinoPeople's Guest), posed. `raise` lifts the right arm in a toast:
// 0 is resting on the rail, 1 is glass up.
function guest({ position, facing, suit, sleeves, skin = '#ECE6DC', map, outfit = [], held, raise = 0, flare = 0, lean = 0, turnHead = 0 }) {
  const handReach = 0.36;
  const handHeight = -0.17;
  const armColours = { sleeves: sleeves ?? suit, skin, handReach, handHeight };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, map: map ?? null, flatShading: true });

  const root = new THREE.Group();
  root.position.set(...position);
  root.rotation.y = facing;
  root.scale.setScalar(0.85);

  const lower = mergeParts([part(new THREE.CylinderGeometry(0.13, 0.15 + flare, 0.55, 6), { color: suit, position: [0, -0.35, 0] })]);
  root.add(mesh(lower, material));

  const upper = new THREE.Group();
  upper.rotation.y = turnHead;
  upper.rotation.x = lean;
  root.add(upper);
  upper.add(
    mesh(
      mergeParts([
        part(new THREE.CylinderGeometry(TORSO.top, TORSO.bottom, TORSO.height, 6), { color: suit, position: [0, TORSO.y, 0], rotation: [0, TORSO_TURN, 0] }),
        part(new THREE.CylinderGeometry(0.045, 0.06, 0.1, 5), { color: skin, position: [0, 0.17, 0] }),
        part(new THREE.IcosahedronGeometry(HEAD_RADIUS, 0), { color: skin, position: HEAD }),
        ...armParts(1, armColours),
        ...outfit,
      ]),
      material,
    ),
  );

  const arm = new THREE.Group();
  arm.position.set(...SHOULDER_RIGHT);
  const angle = -1.05 * raise;
  arm.rotation.x = angle;
  upper.add(arm);
  arm.add(mesh(mergeParts(armParts(-1, { ...armColours, origin: SHOULDER_RIGHT })), material));
  if (held) {
    const hand = new THREE.Group();
    hand.position.set(-0.15 - SHOULDER_RIGHT[0], handHeight - SHOULDER_RIGHT[1], handReach - SHOULDER_RIGHT[2]);
    const upright = new THREE.Group();
    upright.rotation.x = -angle;
    upright.add(held);
    hand.add(upright);
    arm.add(hand);
  }
  return root;
}

// ---------------------------------------------------------------------------------------------
// The banner's scene: three guests in the chip colours on the far side of the table, each with
// the app's starting stack in front of them, and your buy-in in a neat row in the foreground.

const SKIN = '#EDE7DD';
const GOLD = '#E2B95A';

export function buildScene() {
  const scene = new THREE.Scene();

  // A bright, white "Superhot" room: soft sky light, one warm key light casting shadows, a cool fill.
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#C5CDD8', 1.9));
  const key = new THREE.DirectionalLight('#FFF3E2', 2.4);
  key.position.set(1.6, 4.2, -2.4);
  key.target.position.set(0, 0, 0.4);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.left = -2.6;
  key.shadow.camera.right = 2.6;
  key.shadow.camera.top = 2.6;
  key.shadow.camera.bottom = -2.6;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  key.shadow.radius = 4;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#DCE8FF', 0.7);
  fill.position.set(-3, 1.5, -1);
  scene.add(fill);

  // The floor only shows shadows, so the room stays the banner's own pale backdrop.
  const floor = mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: '#2A3442', opacity: 0.22 }), {
    position: [0, FLOOR_Y, 0],
    rotation: [-Math.PI / 2, 0, 0],
    cast: false,
  });
  scene.add(floor);

  scene.add(
    table({
      felt: '#128046',
      rail: '#1E1F24',
      racetrack: '#C99A43',
      body: '#6B3A1E',
      apron: '#3E2313',
      base: '#3E2313',
      feltMap: grainTexture({ size: 128, scale: 32, shade: 0.22, seed: 3, repeat: [2, 2] }),
      railMap: grainTexture({ size: 64, scale: 10, shade: 0.3, seed: 8 }),
      racetrackMap: grainTexture({ size: 64, scale: 20, shade: 0.3, seed: 6, repeat: [3, 3] }),
      bodyMap: woodTexture({ size: 128, rings: 12, shade: 0.45, repeat: [1.5, 1.5] }),
    }),
  );

  const onFelt = new THREE.Group();
  onFelt.position.y = FELT_TOP;
  scene.add(onFelt);
  scene.add(tableGilding());
  onFelt.add(feltLine());
  onFelt.add(feltDressing({ logoColor: GOLD, logoOpacity: 0.55, spotColor: GOLD, spotOpacity: 0.2, deckBack: colors.red }));

  // Chips: each guest's stacks, one colour per stack. The near side of the felt is left clear so the
  // gold BuyIn logo shows.
  const byColour = chipOrder.map(() => []);
  const guestSpots = [
    { x: 0.52, z: 0.44 },
    { x: 0, z: 0.5 },
    { x: -0.52, z: 0.44 },
  ];
  // In front of each guest, one tidy row in chip order (white on the left, black on the right as you
  // look at it), each stack a little shorter than the last. From +x to -x is left to right from your seat.
  const GUEST_STACK_COUNTS = [14, 12, 10, 8, 6];
  guestSpots.forEach(({ x, z }) => {
    GUEST_STACK_COUNTS.forEach((count, colour) => {
      byColour[colour].push(...stackPlacements(count, x - (colour - 2) * 0.104, z, 0.003));
    });
  });
  onFelt.add(chips(byColour));

  const guestMap = grainTexture({ size: 64, scale: 8, shade: 0.16, seed: 14 });
  const seat = (x, z) => ({ position: [x, 0.27, z], facing: Math.atan2(-x, -z) });

  // From your seat +x is on your LEFT, so the blue guest at +x sits on the left of the picture.
  // Blue: a lady in blue velvet, pearls and a diamond tiara, martini in hand.
  scene.add(
    guest({
      ...seat(0.74, 1.12),
      suit: colors.blue,
      sleeves: SKIN,
      skin: SKIN,
      flare: 0.08,
      map: guestMap,
      outfit: [...pearls('#F6F0E2', 9), ...hairBun('#C9A15A'), ...tiara()],
      held: martini(),
      raise: 0.55,
      turnHead: -0.12,
    }),
  );
  // Red, in the middle: a lady in a red gown with pearls and gold earrings, raising her champagne.
  scene.add(
    guest({
      ...seat(0, 1.18),
      suit: colors.red,
      sleeves: SKIN,
      skin: SKIN,
      flare: 0.08,
      map: guestMap,
      outfit: [...pearls(), ...hairBun('#2B1A12'), ...earrings()],
      held: flute(),
      raise: 1,
    }),
  );
  // Green: a gentleman in a green dinner jacket, white tie and a top hat with a red band.
  scene.add(
    guest({
      ...seat(-0.74, 1.12),
      suit: colors.green,
      skin: SKIN,
      map: guestMap,
      outfit: [...tuxedo({ lapel: '#0C5F33', pocket: '#F3EFE6' }), ...topHat('#141418', colors.red)],
      held: flute(),
      raise: 0.8,
      turnHead: 0.12,
    }),
  );

  return scene;
}
