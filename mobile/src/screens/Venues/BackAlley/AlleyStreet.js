import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FLOOR_Y, useFrame } from '../kit';
import { Batch, barBetween, randomAt } from './alleyParts';

// The alley itself: brick walls either side, wet tarmac, the fire escape, dumpster, bins,
// pipes, wires overhead and the lit street at the far end.

// The walls are this far either side of the table. From your seat +x is on your LEFT.
export const WALL_X = 1.95;
// Where the steaming manhole cover is, as [x, z].
export const MANHOLE = [0.62, 5.6];
const WALL_HEIGHT = 6.5;
const WALL_START_Z = -4;
const WALL_END_Z = 14;
const WALL_LENGTH = WALL_END_Z - WALL_START_Z;

// A brick wall that gets darker and wetter towards the ground, with sooty patches.
// The darkening is painted onto the corners of the wall's faces so it doesn't repeat like the
// brick texture does.
function BrickWall({ side, map }) {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(WALL_LENGTH, WALL_HEIGHT, 18, 7);
    const positions = plane.getAttribute('position');
    const shades = new Float32Array(positions.count * 3);
    for (let vertex = 0; vertex < positions.count; vertex++) {
      const along = positions.getX(vertex);
      const height = positions.getY(vertex) / WALL_HEIGHT + 0.5;
      const wetBottom = 0.55 + Math.min(height, 0.4) * 1.1;
      const soot = 0.75 + randomAt(vertex * 3.1 + side) * 0.3;
      // Fades into the dark at the very top, so the walls melt into the night sky.
      const top = height > 0.8 ? 1 - (height - 0.8) * 2.5 : 1;
      const shade = Math.min(1, wetBottom * soot * top) * (along > 7 ? 0.8 : 1);
      shades.set([shade, shade, shade * 1.05], vertex * 3);
    }
    plane.setAttribute('color', new THREE.BufferAttribute(shades, 3));
    return plane;
  }, [side]);

  return (
    <mesh
      geometry={geometry}
      position={[side * WALL_X, FLOOR_Y + WALL_HEIGHT / 2, WALL_START_Z + WALL_LENGTH / 2]}
      rotation={[0, -side * (Math.PI / 2), 0]}
    >
      <meshLambertMaterial map={map} vertexColors color="#C9B8B0" />
    </mesh>
  );
}

// The wet ground, with shiny puddles that catch the moving lights.
function Ground({ textures }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, WALL_START_Z + WALL_LENGTH / 2]}>
        <planeGeometry args={[WALL_X * 2, WALL_LENGTH]} />
        <meshLambertMaterial map={textures.tarmac} color="#8A93A6" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.004, WALL_START_Z + WALL_LENGTH / 2]}>
        <planeGeometry args={[WALL_X * 2, WALL_LENGTH]} />
        <meshStandardMaterial
          map={textures.puddle}
          color="#1A2438"
          roughness={0.08}
          metalness={0.4}
          alphaTest={0.5}
        />
      </mesh>
      {/* The street across the end of the alley. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.01, WALL_END_Z + 6]}>
        <planeGeometry args={[30, 12]} />
        <meshLambertMaterial color="#2A3040" />
      </mesh>
    </group>
  );
}

// Lit windows in the building across the street, glowing through the rain and fog.
function FarBuilding() {
  const windows = useMemo(() => {
    const pieces = [];
    for (let floor = 0; floor < 9; floor++) {
      for (let column = 0; column < 9; column++) {
        const seed = floor * 9 + column;
        if (randomAt(seed) < 0.45) continue;
        const warm = randomAt(seed + 100) > 0.3;
        pieces.push({
          position: [(column - 4) * 0.8, 0.6 + floor * 0.85, 0],
          size: [0.32, 0.46, 0.02],
          color: warm ? '#7A5530' : '#34506E',
        });
      }
    }
    return pieces;
  }, []);

  return (
    <group position={[0, FLOOR_Y, WALL_END_Z + 9]}>
      <mesh position={[0, 5, -0.05]}>
        <planeGeometry args={[14, 10]} />
        <meshBasicMaterial color="#121726" />
      </mesh>
      <Batch pieces={windows} glow />
    </group>
  );
}

// The rusty fire escape bolted to the right-hand wall: two landings, railings, a stair between
// them and a drop ladder hanging down.
function fireEscapePieces() {
  const wall = -WALL_X;
  const edge = -1.35;
  const nearZ = 0.7;
  const farZ = 3.7;
  const pieces = [];
  [1.9, 3.9].forEach((level) => {
    pieces.push({ position: [(wall + edge) / 2, level, (nearZ + farZ) / 2], size: [0.6, 0.04, farZ - nearZ] });
    pieces.push(barBetween([edge, level + 0.85, nearZ], [edge, level + 0.85, farZ], 0.035));
    pieces.push(barBetween([edge, level + 0.4, nearZ], [edge, level + 0.4, farZ], 0.02));
    [nearZ, farZ].forEach((endZ) => {
      pieces.push(barBetween([wall, level + 0.85, endZ], [edge, level + 0.85, endZ], 0.035));
      pieces.push(barBetween([(wall + edge) / 2, level, endZ], [(wall + edge) / 2, level + 0.85, endZ], 0.02));
    });
    for (let z = nearZ; z <= farZ + 0.01; z += 0.25) {
      pieces.push(barBetween([edge, level, z], [edge, level + 0.85, z], 0.018));
    }
    [1.0, 2.2, 3.4].forEach((z) => pieces.push(barBetween([wall, level - 0.55, z], [edge, level, z], 0.04)));
  });
  // The stair climbing from the lower landing to the upper one.
  [-1.82, -1.52].forEach((x) => pieces.push(barBetween([x, 1.9, 3.45], [x, 3.9, 1.25], 0.04)));
  for (let step = 1; step < 10; step++) {
    const along = step / 10;
    pieces.push({ position: [-1.67, 1.9 + along * 2, 3.45 - along * 2.2], size: [0.3, 0.02, 0.12] });
  }
  // The drop ladder, hanging below the landing.
  [-1.75, -1.5].forEach((x) => pieces.push(barBetween([x, 1.9, nearZ + 0.08], [x, 0.55, nearZ + 0.08], 0.03)));
  for (let rung = 0; rung < 5; rung++) {
    pieces.push({ position: [-1.625, 0.7 + rung * 0.26, nearZ + 0.08], size: [0.25, 0.02, 0.02] });
  }
  return pieces;
}

// Pipes along both walls and the cables strung across overhead.
function pipePieces() {
  const pipes = [
    barBetween([WALL_X - 0.06, 0.4, -1], [WALL_X - 0.06, 0.4, 13], 0.09),
    barBetween([WALL_X - 0.06, 3.1, 1], [WALL_X - 0.06, 3.1, 13], 0.07),
    barBetween([WALL_X - 0.06, FLOOR_Y, 6.3], [WALL_X - 0.06, 5.6, 6.3], 0.1),
    barBetween([-WALL_X + 0.06, FLOOR_Y, 4.05], [-WALL_X + 0.06, 5.6, 4.05], 0.1),
    barBetween([-WALL_X + 0.06, 1.1, 6], [-WALL_X + 0.06, 1.1, 13], 0.08),
  ];
  return pipes;
}

function cablePieces() {
  const cables = [];
  // [z, height, sag]: the first is the cable the bulb hangs from.
  [
    [0.72, 2.95, 0.18],
    [4.2, 4.3, 0.35],
    [6.8, 4.9, 0.3],
    [9.8, 4.4, 0.4],
    [12, 5.1, 0.25],
  ].forEach(([z, height, sag]) => {
    cables.push(barBetween([WALL_X, height, z], [0, height - sag, z + 0.1], 0.016));
    cables.push(barBetween([0, height - sag, z + 0.1], [-WALL_X, height + 0.1, z], 0.016));
  });
  return cables;
}

// The dumpster, a stack of crates, trash cans and bags, all pushed against the walls.
function dumpsterPieces() {
  const x = -1.5;
  const z = 5.2;
  const bottom = FLOOR_Y + 0.12;
  return [
    { position: [x, bottom + 0.45, z], size: [0.85, 0.9, 1.7] },
    { position: [x + 0.03, bottom + 0.97, z], size: [0.95, 0.05, 1.78], rotation: [0, 0, 0.12], color: '#7C8F86' },
    { position: [x + 0.44, bottom + 0.45, z - 0.5], size: [0.05, 0.85, 0.08], color: '#8F9A95' },
    { position: [x + 0.44, bottom + 0.45, z + 0.5], size: [0.05, 0.85, 0.08], color: '#8F9A95' },
    { position: [x + 0.44, bottom + 0.8, z], size: [0.06, 0.07, 1.74], color: '#8F9A95' },
    { position: [x + 0.3, FLOOR_Y + 0.06, z - 0.7], size: [0.1, 0.12, 0.1], color: '#333333' },
    { position: [x + 0.3, FLOOR_Y + 0.06, z + 0.7], size: [0.1, 0.12, 0.1], color: '#333333' },
  ];
}

function crateStackPieces() {
  return [
    { position: [1.55, FLOOR_Y + 0.28, 2.7], size: [0.56, 0.56, 0.56], rotation: [0, 0.1, 0] },
    { position: [1.5, FLOOR_Y + 0.28, 3.32], size: [0.56, 0.56, 0.56], rotation: [0, -0.15, 0] },
    { position: [1.55, FLOOR_Y + 0.84, 2.95], size: [0.56, 0.56, 0.56], rotation: [0, 0.35, 0] },
    { position: [-1.6, FLOOR_Y + 0.25, 6.6], size: [0.5, 0.5, 0.5], rotation: [0, 0.2, 0] },
  ];
}

function binPieces() {
  return [
    { position: [1.6, FLOOR_Y + 0.38, 4.25], size: [0.5, 0.76, 0.5] },
    { position: [1.6, FLOOR_Y + 0.79, 4.25], size: [0.56, 0.05, 0.56], color: '#9AA0A6' },
    // A can knocked over on its side.
    { position: [1.25, FLOOR_Y + 0.25, 5.25], size: [0.5, 0.76, 0.5], rotation: [Math.PI / 2, 0, 0.9] },
    { position: [MANHOLE[0], FLOOR_Y + 0.012, MANHOLE[1]], size: [0.74, 0.025, 0.74], color: '#55504C' },
  ];
}

function bagPieces() {
  return [
    { position: [-1.05, FLOOR_Y + 0.2, 4.55], size: [0.5, 0.42, 0.46], rotation: [0.2, 0.5, 0] },
    { position: [-1.0, FLOOR_Y + 0.17, 6.15], size: [0.44, 0.36, 0.5], rotation: [0, 1.2, 0.3] },
    { position: [1.15, FLOOR_Y + 0.15, 6.3], size: [0.4, 0.32, 0.38], rotation: [0.4, 0.2, 0] },
    { position: [1.4, FLOOR_Y + 0.18, 6.6], size: [0.48, 0.38, 0.44], rotation: [0, 2.1, 0] },
  ];
}

// Windows in the walls: dark frames, some with a warm lamp behind, one lit by a flickering TV.
const WINDOWS = [
  { x: -WALL_X + 0.02, y: 2.8, z: 2.2, glass: '#6E4A2C' },
  { x: -WALL_X + 0.02, y: 2.4, z: 8.3, glass: '#2F4E7A', tv: true },
  { x: WALL_X - 0.02, y: 2.3, z: 7.4, glass: '#1E2430' },
  { x: WALL_X - 0.02, y: 4.2, z: 4.8, glass: '#7A5630' },
  { x: -WALL_X + 0.02, y: 4.6, z: 9.8, glass: '#1E2430' },
];

// Which way is "out of the wall" for something on the wall at x.
function inwards(x) {
  return x > 0 ? -1 : 1;
}

// All the frames, bars and the back door are one draw, and all the glass another.
function windowPieces() {
  const frames = [];
  const glass = [];
  WINDOWS.forEach((pane) => {
    const out = inwards(pane.x);
    frames.push({ position: [pane.x, pane.y, pane.z], size: [0.03, 1.1, 0.8], color: '#17171A' });
    if (!pane.tv) glass.push({ position: [pane.x + out * 0.01, pane.y, pane.z], size: [0.03, 0.96, 0.66], color: pane.glass });
    [-0.17, 0, 0.17].forEach((across) => {
      frames.push({ position: [pane.x + out * 0.035, pane.y, pane.z + across], size: [0.02, 0.98, 0.025], color: '#202024' });
    });
  });
  // The steel back door of the bar, its handle, and the little lamp above it.
  frames.push({ position: [WALL_X - 0.03, FLOOR_Y + 0.95, 5.9], size: [0.06, 1.9, 0.95], color: '#3A4148' });
  frames.push({ position: [WALL_X - 0.06, FLOOR_Y + 0.95, 5.58], size: [0.04, 0.05, 0.12], color: '#9A9A9A' });
  glass.push({ position: [WALL_X - 0.08, FLOOR_Y + 2.1, 5.9], size: [0.12, 0.1, 0.18], color: '#F1C27A' });
  return { frames, glass };
}

function Windows() {
  const tvGlass = useRef(null);
  const pieces = useMemo(() => windowPieces(), []);
  const tv = WINDOWS.find((pane) => pane.tv);

  // The TV's light jumps between colours and brightness as the picture changes.
  useFrame(({ clock }) => {
    const scene = Math.floor(clock.elapsedTime * 3);
    const brightness = 0.45 + randomAt(scene) * 0.55;
    tvGlass.current.color.setRGB(0.25 * brightness, 0.45 * brightness, 0.85 * brightness);
  });

  return (
    <group>
      <Batch pieces={pieces.frames} />
      <Batch pieces={pieces.glass} glow />
      <mesh position={[tv.x + inwards(tv.x) * 0.01, tv.y, tv.z]}>
        <boxGeometry args={[0.03, 0.96, 0.66]} />
        <meshBasicMaterial ref={tvGlass} color={tv.glass} />
      </mesh>
    </group>
  );
}

// A big spade sprayed on the wall. You see the wall side on, so it's painted extra wide to
// look the right shape from your seat.
function Graffiti({ textures }) {
  return (
    <mesh position={[-WALL_X + 0.015, 1.3, 5.6]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[3.2, 1.2]} />
      <meshLambertMaterial map={textures.spade} transparent alphaTest={0.5} />
    </mesh>
  );
}

export default function AlleyStreet({ textures }) {
  const pieces = useMemo(
    () => ({
      fireEscape: fireEscapePieces(),
      pipes: pipePieces(),
      cables: cablePieces(),
      dumpster: dumpsterPieces(),
      crates: crateStackPieces(),
      bins: binPieces(),
      bags: bagPieces(),
    }),
    []
  );

  return (
    <group>
      <BrickWall side={1} map={textures.brick} />
      <BrickWall side={-1} map={textures.brick} />
      <Ground textures={textures} />
      <FarBuilding />
      <Windows />
      <Graffiti textures={textures} />
      <Batch pieces={pieces.fireEscape} color="#6B5A52" map={textures.rust} />
      <Batch pieces={pieces.pipes} shape="cylinder" color="#5E6266" map={textures.rust} />
      <Batch pieces={pieces.cables} shape="cylinder" color="#0E0E10" />
      <Batch pieces={pieces.dumpster} color="#3E6B55" map={textures.rust} />
      <Batch pieces={pieces.crates} map={textures.crate} color="#C9B49A" />
      <Batch pieces={pieces.bins} shape="cylinder" color="#7D848A" map={textures.rust} />
      <Batch pieces={pieces.bags} shape="lump" color="#1C1E22" shiny />
    </group>
  );
}
