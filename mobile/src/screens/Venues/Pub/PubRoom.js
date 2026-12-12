import { useMemo } from 'react';
import * as THREE from 'three';
import { brickTexture, FLOOR_Y, grainTexture, woodTexture } from '../kit';
import { ball, box, cylinder, mergeParts, pixelWords } from './mergeParts';
import { carpetTexture, landscapeTexture, mirrorTexture, shipTexture, wallpaperTexture } from './pubTextures';

// The room: everything here stands still, so it is joined into a handful of meshes.
// From your seat you face +z, and +x is on your LEFT. The back wall is at z = BACK_WALL.

export const BACK_WALL = 4;
export const SIDE_WALL = 2.7;
export const CEILING = 2.5;

// The fireplace is on the left of the back wall, the bar in the middle, the darts on the right.
export const FIRE = { x: 1.8, y: -0.42, z: 3.42 };
export const DARTBOARD = { x: -1.62, y: 1.42, z: BACK_WALL - 0.05, radius: 0.2 };
export const SCOREBOARD = { x: -2.25, y: 1.45 };
export const BAR_TOP = 0.355;
export const PUMP_Z = 2.7;

const OAK = '#5C3A22';
const DARK_OAK = '#3E2414';
const BAR_TOP_COLOUR = '#2C150B';
const BRASS = '#C9973E';
const PEWTER = '#9C9A92';
const BRICK = '#8A4632';
const STONE = '#6B625A';

// Dark oak panelling to waist height all round, beams across the ceiling, the bar counter and
// the back bar, the fireplace's beam and mantel, and the picture frames.
function woodParts() {
  const parts = [];
  const dadoTop = 0.15;
  const panelHeight = dadoTop - FLOOR_Y;
  // Back wall panelling, with an upright every 0.45 m and a rail along the top.
  parts.push({ geometry: box(SIDE_WALL * 2, panelHeight, 0.04), position: [0, FLOOR_Y + panelHeight / 2, BACK_WALL - 0.02], color: DARK_OAK });
  for (let x = -SIDE_WALL; x <= SIDE_WALL; x += 0.45) {
    parts.push({ geometry: box(0.05, panelHeight, 0.03), position: [x, FLOOR_Y + panelHeight / 2, BACK_WALL - 0.045], color: OAK });
  }
  parts.push({ geometry: box(SIDE_WALL * 2, 0.06, 0.07), position: [0, dadoTop, BACK_WALL - 0.04], color: OAK });
  // The same down both side walls.
  [-1, 1].forEach((side) => {
    parts.push({ geometry: box(0.04, panelHeight, 8), position: [side * (SIDE_WALL - 0.02), FLOOR_Y + panelHeight / 2, 0], color: DARK_OAK });
    parts.push({ geometry: box(0.07, 0.06, 8), position: [side * (SIDE_WALL - 0.04), dadoTop, 0], color: OAK });
    // A picture rail high up.
    parts.push({ geometry: box(0.04, 0.04, 8), position: [side * (SIDE_WALL - 0.03), 1.95, 0], color: OAK });
  });
  parts.push({ geometry: box(SIDE_WALL * 2, 0.04, 0.05), position: [0, 1.98, BACK_WALL - 0.03], color: OAK });

  // Beams across the low ceiling, the one over the bar with tankards hanging from it.
  [-0.6, 0.9, 2.65].forEach((z) => {
    parts.push({ geometry: box(SIDE_WALL * 2, 0.18, 0.2), position: [0, CEILING - 0.09, z], color: DARK_OAK });
  });

  // The bar counter: a panelled front and a thick, dark top.
  parts.push({ geometry: box(2.1, BAR_TOP - FLOOR_Y, 0.45), position: [0, (BAR_TOP + FLOOR_Y) / 2, 2.82], color: OAK });
  for (let x = -0.9; x <= 0.91; x += 0.3) {
    parts.push({ geometry: box(0.22, 0.7, 0.03), position: [x, -0.3, 2.59], color: DARK_OAK });
  }
  parts.push({ geometry: box(2.24, 0.05, 0.56), position: [0, BAR_TOP - 0.02, 2.8], color: BAR_TOP_COLOUR });

  // The back bar: a cupboard, shelves either side of a mirror, uprights and a cornice.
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

  // The fireplace's oak beam, the mantel shelf and a clock on it.
  parts.push({ geometry: box(1.12, 0.16, 0.22), position: [FIRE.x, 0.25, FIRE.z - 0.07], color: DARK_OAK });
  parts.push({ geometry: box(1.25, 0.05, 0.28), position: [FIRE.x, 0.355, FIRE.z - 0.07], color: OAK });
  parts.push({ geometry: box(0.17, 0.22, 0.1), position: [FIRE.x, 0.49, FIRE.z - 0.02], color: DARK_OAK });

  // Frames: the landscape over the fire, the ship over the dartboard.
  parts.push({ geometry: box(0.74, 0.56, 0.03), position: [FIRE.x, 0.98, FIRE.z + 0.015], color: BRASS });
  parts.push({ geometry: box(0.5, 0.38, 0.03), position: [DARTBOARD.x, 2.14, BACK_WALL - 0.05], color: BRASS });
  // The dartboard's cabinet, its doors swung open.
  parts.push({ geometry: box(0.56, 0.56, 0.04), position: [DARTBOARD.x, DARTBOARD.y, BACK_WALL - 0.02], color: OAK });
  [-1, 1].forEach((side) => {
    parts.push({
      geometry: box(0.28, 0.56, 0.025),
      position: [DARTBOARD.x + side * 0.4, DARTBOARD.y, BACK_WALL - 0.08],
      rotation: [0, side * -0.45, 0],
      color: OAK,
    });
  });
  // A chalk scoreboard's frame.
  parts.push({ geometry: box(0.3, 0.4, 0.03), position: [SCOREBOARD.x, SCOREBOARD.y, BACK_WALL - 0.03], color: OAK });
  return parts;
}

// Brass, pewter, stone, soot and everything else that isn't wood or brick.
function plainParts() {
  const parts = [];
  // Brass foot rail along the bottom of the bar.
  parts.push({ geometry: cylinder(0.025, 0.025, 2.1, 6), position: [0, -0.62, 2.5], rotation: [0, 0, Math.PI / 2], color: BRASS });
  // Beer pumps: brass base, a tall wooden handle with a pump clip, and a swan-neck spout.
  // The pump at x = -0.62 is drawn by PubLife, because someone is pulling a pint on it.
  const clips = ['#D9A23A', '#1F4E8C', '#B3262C'];
  [-0.28, 0.28, 0.62].forEach((x, index) => {
    parts.push({ geometry: cylinder(0.035, 0.045, 0.1, 6), position: [x, BAR_TOP + 0.05, PUMP_Z], color: BRASS });
    parts.push({ geometry: cylinder(0.018, 0.026, 0.3, 6), position: [x, BAR_TOP + 0.25, PUMP_Z], color: '#2A1209' });
    parts.push({ geometry: ball(0.03), position: [x, BAR_TOP + 0.41, PUMP_Z], color: '#2A1209' });
    parts.push({ geometry: box(0.08, 0.1, 0.012), position: [x, BAR_TOP + 0.27, PUMP_Z - 0.03], color: clips[index] });
    parts.push({ geometry: cylinder(0.01, 0.01, 0.1, 4), position: [x, BAR_TOP + 0.08, PUMP_Z - 0.06], rotation: [0.9, 0, 0], color: BRASS });
  });
  // Brass drip trays on the bar.
  parts.push({ geometry: box(1.6, 0.012, 0.12), position: [0, BAR_TOP + 0.006, PUMP_Z - 0.1], color: BRASS });

  // Pewter tankards hanging from the beam over the bar.
  for (let x = -1.05; x <= 1.06; x += 0.21) {
    const y = CEILING - 0.28 - Math.abs(Math.sin(x * 9)) * 0.02;
    parts.push({ geometry: cylinder(0.008, 0.008, 0.08, 3), position: [x, CEILING - 0.2, 2.62], color: '#3A3A3A' });
    parts.push({ geometry: cylinder(0.045, 0.05, 0.11, 7), position: [x, y, 2.62], rotation: [Math.PI, 0, 0], color: PEWTER });
    parts.push({ geometry: box(0.015, 0.07, 0.04), position: [x + 0.055, y, 2.62], color: PEWTER });
  }

  // The fireplace: sooty back, brick cheeks, a raised stone hearth, the grate and logs.
  parts.push({ geometry: box(0.8, 0.72, 0.02), position: [FIRE.x, -0.17, FIRE.z + 0.06], color: '#140B07' });
  [-1, 1].forEach((side) => {
    parts.push({ geometry: box(0.14, 0.72, 0.2), position: [FIRE.x + side * 0.47, -0.17, FIRE.z - 0.04], color: BRICK });
  });
  parts.push({ geometry: box(1.3, 0.3, 0.6), position: [FIRE.x, FLOOR_Y + 0.15, FIRE.z - 0.18], color: STONE });
  parts.push({ geometry: box(0.52, 0.05, 0.22), position: [FIRE.x, FIRE.y - 0.06, FIRE.z], color: '#1A1714' });
  [
    [0, 0, 0.2],
    [0.04, 0.06, -0.3],
    [-0.06, 0.05, 0.5],
  ].forEach(([dx, dy, turn]) => {
    parts.push({ geometry: cylinder(0.045, 0.05, 0.44, 6), position: [FIRE.x + dx, FIRE.y + dy, FIRE.z], rotation: [0, turn, Math.PI / 2], color: '#4A2A16' });
  });
  // On the mantel: brass candlesticks and a pair of china dogs.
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
  // Horse brasses on leather straps either side of the picture.
  [-0.48, 0.48].forEach((offset) => {
    parts.push({ geometry: box(0.06, 0.62, 0.01), position: [FIRE.x + offset, 1.0, FIRE.z + 0.02], color: '#3A1C10' });
    [1.2, 0.98, 0.76].forEach((y) => {
      parts.push({ geometry: cylinder(0.042, 0.042, 0.012, 8), position: [FIRE.x + offset, y, FIRE.z + 0.005], rotation: [Math.PI / 2, 0, 0], color: BRASS });
    });
  });

  // The dartboard's black surround, and the blackboard for the scores.
  parts.push({
    geometry: cylinder(DARTBOARD.radius + 0.025, DARTBOARD.radius + 0.025, 0.04, 12),
    position: [DARTBOARD.x, DARTBOARD.y, DARTBOARD.z + 0.01],
    rotation: [Math.PI / 2, 0, 0],
    color: '#151313',
  });
  parts.push({ geometry: box(0.25, 0.35, 0.02), position: [SCOREBOARD.x, SCOREBOARD.y, BACK_WALL - 0.045], color: '#1C2420' });
  // Chalk marks: two columns of scores, the older ones crossed off.
  for (let row = 0; row < 6; row++) {
    const y = SCOREBOARD.y + 0.13 - row * 0.05;
    parts.push({ geometry: box(0.06 + (row % 3) * 0.015, 0.012, 0.005), position: [SCOREBOARD.x + 0.055, y, BACK_WALL - 0.058], color: '#D8D8CC' });
    parts.push({ geometry: box(0.05, 0.012, 0.005), position: [SCOREBOARD.x - 0.06, y, BACK_WALL - 0.058], color: '#D8D8CC' });
  }
  // A brass picture light over the dartboard, so the players can see what they're aiming at.
  parts.push({ geometry: box(0.4, 0.05, 0.12), position: [DARTBOARD.x, DARTBOARD.y + 0.34, BACK_WALL - 0.1], color: BRASS });
  parts.push({ geometry: box(0.03, 0.03, 0.1), position: [DARTBOARD.x, DARTBOARD.y + 0.36, BACK_WALL - 0.04], color: BRASS });

  // The pub's name over the bar in gold letters.
  const { pixels, columns } = pixelWords('THE RED LION');
  const cell = 0.03;
  pixels.forEach(([column, row]) => {
    parts.push({
      geometry: box(cell * 0.9, cell * 0.9, 0.012),
      position: [-(column - (columns - 1) / 2) * cell, 2.18 - row * cell, BACK_WALL - 0.075],
      color: '#E8B44A',
    });
  });
  // A little brass bracket for the last-orders bell (the bell itself swings, in PubLife).
  parts.push({ geometry: box(0.03, 0.03, 0.18), position: [0.72, 1.76, BACK_WALL - 0.26], color: BRASS });
  return parts;
}

// Things that give off light, so they ignore the lamps: strip lights under the shelves, the
// clock face and the candle flames.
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

// Rows of bottles on the back-bar shelves, and upside-down optics under the cornice.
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
      const height = 0.12 + ((pick * 37) % 7) * 0.012;
      addBottle(x, shelf, BACK_WALL - 0.12, height, nextColour(), false);
    }
  });
  // Optics: bottles hung neck-down with a little silver measure under each.
  for (let x = -0.85; x <= 0.86; x += 0.17) {
    if (Math.abs(Math.abs(x) - 0.34) < 0.06) continue;
    addBottle(x, 1.79, BACK_WALL - 0.1, 0.16, nextColour(), true);
    parts.push({ geometry: cylinder(0.02, 0.016, 0.05, 6), position: [x, 1.49, BACK_WALL - 0.1], color: '#D8D8D8' });
  }
  // Glasses lined up on the top shelf.
  for (let x = -0.9; x <= 0.9; x += 0.1) {
    if (Math.abs(Math.abs(x) - 0.34) < 0.06) continue;
    parts.push({ geometry: cylinder(0.035, 0.028, 0.1, 6), position: [x, 1.405, BACK_WALL - 0.12], color: '#BFD2D0' });
  }
  return parts;
}

function useRoomGeometry() {
  return useMemo(() => {
    // The wallpaper: the back wall and both side walls, from the panelling up to the ceiling.
    const paperHeight = CEILING - 0.15;
    const paper = mergeParts([
      { geometry: new THREE.PlaneGeometry(SIDE_WALL * 2, paperHeight), position: [0, 0.15 + paperHeight / 2, BACK_WALL], rotation: [0, Math.PI, 0] },
      { geometry: new THREE.PlaneGeometry(8, paperHeight), position: [SIDE_WALL, 0.15 + paperHeight / 2, 0], rotation: [0, -Math.PI / 2, 0] },
      { geometry: new THREE.PlaneGeometry(8, paperHeight), position: [-SIDE_WALL, 0.15 + paperHeight / 2, 0], rotation: [0, Math.PI / 2, 0] },
    ]);
    return {
      paper,
      wood: mergeParts(woodParts()),
      plain: mergeParts(plainParts()),
      glow: mergeParts(glowParts()),
      bottles: mergeParts(bottleParts()),
    };
  }, []);
}

function useRoomTextures() {
  return useMemo(
    () => ({
      carpet: carpetTexture(),
      paper: wallpaperTexture(),
      wood: woodTexture({ size: 128, rings: 7, shade: 0.45 }),
      grain: grainTexture({ size: 64, scale: 8, shade: 0.3 }),
      brick: brickTexture({ size: 128, rows: 10, columns: 3, repeat: [1.5, 3] }),
      plaster: grainTexture({ size: 64, scale: 4, shade: 0.25, seed: 7, repeat: [4, 4] }),
      landscape: landscapeTexture(),
      ship: shipTexture(),
      mirror: mirrorTexture(),
    }),
    []
  );
}

export default function PubRoom() {
  const geometry = useRoomGeometry();
  const textures = useRoomTextures();
  const chimneyHeight = CEILING - FLOOR_Y;

  return (
    <group>
      {/* Carpet, ceiling and walls. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]}>
        <planeGeometry args={[SIDE_WALL * 2, 8]} />
        <meshLambertMaterial map={textures.carpet} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, CEILING, 0]}>
        <planeGeometry args={[SIDE_WALL * 2, 8]} />
        <meshLambertMaterial color="#B39A6E" map={textures.plaster} />
      </mesh>
      <mesh geometry={geometry.paper}>
        <meshLambertMaterial map={textures.paper} vertexColors />
      </mesh>
      {/* The chimney breast, in brick, standing out from the wall. */}
      <mesh position={[FIRE.x, FLOOR_Y + chimneyHeight / 2, BACK_WALL - 0.25]}>
        <boxGeometry args={[1.1, chimneyHeight, 0.5]} />
        <meshLambertMaterial color={BRICK} map={textures.brick} flatShading />
      </mesh>
      <mesh geometry={geometry.wood}>
        <meshLambertMaterial map={textures.wood} vertexColors flatShading />
      </mesh>
      <mesh geometry={geometry.plain}>
        <meshLambertMaterial map={textures.grain} vertexColors flatShading />
      </mesh>
      <mesh geometry={geometry.bottles}>
        <meshLambertMaterial vertexColors flatShading emissive="#2A1606" />
      </mesh>
      <mesh geometry={geometry.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
      {/* The tarnished mirror behind the bottles. */}
      <mesh position={[0, 1.08, BACK_WALL - 0.03]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.0, 1.4]} />
        <meshBasicMaterial map={textures.mirror} />
      </mesh>
      {/* Paintings. */}
      <mesh position={[FIRE.x, 0.98, FIRE.z - 0.01]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.64, 0.46]} />
        <meshLambertMaterial map={textures.landscape} />
      </mesh>
      <mesh position={[DARTBOARD.x, 2.14, BACK_WALL - 0.07]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.42, 0.3]} />
        <meshLambertMaterial map={textures.ship} />
      </mesh>
    </group>
  );
}
