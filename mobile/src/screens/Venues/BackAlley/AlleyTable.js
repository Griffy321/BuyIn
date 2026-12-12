import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FELT_TOP, FLOOR_Y, Table, YOUR_LEFT_SPOT, YOUR_RIGHT_SPOT, useFrame } from '../kit';
import { Batch } from './alleyParts';
import { DEALER_HANDS, DEALER_POSITION, reachedHand, seatPointToWorld } from './AlleyPeople';

// The makeshift table: an old poker top on a pile of crates, with a stained sheet of felt
// hanging off the front, and everything the players have dumped on it.

// Your seat, roughly where the camera ends up.
const YOUR_SEAT_Z = -2.3;

// The dealer keeps a revolver by his right hand, and slides his hand onto it when you sit down.
// It lies where his hand will end up, grip under his palm and barrel pointing at your seat.
function gunSpot() {
  const hand = seatPointToWorld(DEALER_POSITION, Math.PI, reachedHand(DEALER_HANDS.handReach, DEALER_HANDS.handHeight));
  const towardsYou = new THREE.Vector2(0 - hand.x, YOUR_SEAT_Z - hand.z).normalize();
  return {
    x: hand.x + towardsYou.x * 0.07,
    z: hand.z + towardsYou.y * 0.07,
    turn: Math.atan2(-towardsYou.y, towardsYou.x),
  };
}


export const ASHTRAY_SPOT = { x: 0.45, z: -0.2 };

export function MakeshiftTable({ textures }) {
  const look = useMemo(
    () => ({
      felt: '#E2E2E2',
      feltMap: textures.felt,
      rail: '#C8B8B0',
      railMap: textures.rail,
      racetrack: '#8E7050',
      racetrackMap: textures.plywood,
      body: '#6E5640',
      apron: '#4A3A2C',
      bodyMap: textures.plywood,
      base: '#000000',
    }),
    [textures]
  );

  const crates = useMemo(
    () => [
      { position: [0.72, FLOOR_Y + 0.29, 0.05], size: [0.58, 0.58, 0.58], rotation: [0, 0.12, 0] },
      { position: [-0.74, FLOOR_Y + 0.29, -0.05], size: [0.58, 0.58, 0.58], rotation: [0, -0.2, 0] },
      { position: [0, FLOOR_Y + 0.29, 0.3], size: [0.58, 0.58, 0.58], rotation: [0, 0.6, 0] },
    ],
    []
  );

  return (
    <group>
      <Table look={look} hideBase />
      <Batch pieces={crates} map={textures.crate} color="#B8A288" />
      {/* The felt sheet thrown over the top, hanging down in front of you, with a tear in it. */}
      <mesh position={[0, -0.13, -0.875]} rotation={[0.06, 0, 0]}>
        <boxGeometry args={[1.5, 0.28, 0.012]} />
        <meshLambertMaterial color="#FFFFFF" emissive="#0E2416" map={textures.felt} flatShading />
      </mesh>
      <mesh position={[0.38, -0.19, -0.885]} rotation={[0.06, 0, 0.5]}>
        <boxGeometry args={[0.04, 0.15, 0.012]} />
        <meshBasicMaterial color="#0C0B0A" />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Things on the felt. These go inside the group at y = FELT_TOP.

function Revolver({ x, z, turn }) {
  const metal = <meshStandardMaterial color="#9AA2AE" roughness={0.3} metalness={0.45} flatShading />;
  return (
    // Built standing up, side on, then laid down on its side.
    <group position={[x, 0.045, z]} rotation={[0, turn, 0]} scale={1.6}>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.1, 0.045, 0.026]} />
          {metal}
        </mesh>
        <mesh position={[0.005, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.05, 6]} />
          {metal}
        </mesh>
        <mesh position={[0.11, 0.012, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.011, 0.011, 0.14, 6]} />
          {metal}
        </mesh>
        <mesh position={[-0.065, -0.05, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.04, 0.09, 0.024]} />
          <meshLambertMaterial color="#6A3A20" flatShading />
        </mesh>
        <mesh position={[-0.01, -0.035, 0]}>
          <boxGeometry args={[0.04, 0.01, 0.01]} />
          {metal}
        </mesh>
      </group>
    </group>
  );
}

function Switchblade({ x, z, turn }) {
  return (
    <group position={[x, 0.007, z]} rotation={[0, turn, 0]}>
      <mesh>
        <boxGeometry args={[0.11, 0.013, 0.026]} />
        <meshStandardMaterial color="#1C1C20" roughness={0.35} metalness={0.2} flatShading />
      </mesh>
      <mesh position={[0.06, 0, 0]}>
        <boxGeometry args={[0.012, 0.015, 0.03]} />
        <meshStandardMaterial color="#C8A040" roughness={0.3} metalness={0.6} />
      </mesh>
      {/* The blade, tapering to a point. */}
      <mesh position={[0.115, 0, 0.002]}>
        <boxGeometry args={[0.1, 0.004, 0.02]} />
        <meshStandardMaterial color="#DCE3EA" roughness={0.15} metalness={0.6} />
      </mesh>
      <mesh position={[0.172, 0, -0.002]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.02, 0.004, 0.02]} />
        <meshStandardMaterial color="#DCE3EA" roughness={0.15} metalness={0.6} />
      </mesh>
    </group>
  );
}

// Bundles of notes held with red rubber bands, piled up in the pot, and one in front of you.
function cashPieces() {
  const bundles = [
    [0.0, 0.2, 0.3],
    [0.05, 0.16, -0.4],
    [-0.04, 0.24, 1.2],
    [0.01, 0.19, 0.1, 1],
    [0.03, 0.22, -0.2, 1],
    [-0.02, 0.2, 0.8, 2],
    [YOUR_RIGHT_SPOT.x, YOUR_RIGHT_SPOT.z, 0.4],
  ];
  const notes = [];
  const bands = [];
  bundles.forEach(([x, z, turn, layer = 0]) => {
    const y = 0.012 + layer * 0.024;
    notes.push({ position: [x, y, z], size: [0.16, 0.024, 0.07], rotation: [0, turn, 0] });
    bands.push({ position: [x, y, z], size: [0.018, 0.027, 0.074], rotation: [0, turn, 0] });
  });
  // Loose notes spilling out of the pot.
  [
    [0.15, 0.12, 0.9],
    [-0.14, 0.26, -0.6],
    [0.1, 0.3, 2.1],
  ].forEach(([x, z, turn]) => notes.push({ position: [x, 0.002, z], size: [0.15, 0.002, 0.065], rotation: [0, turn, 0] }));
  return { notes, bands };
}

// The flop, face up, and the deck in front of the dealer.
function cardPieces() {
  const cards = [];
  const pips = [];
  [
    [0.21, '#C8202E'],
    [0, '#18181C'],
    [-0.21, '#C8202E'],
  ].forEach(([x, pip], index) => {
    const turn = (index - 1) * 0.06;
    cards.push({ position: [x, 0.003, -0.08], size: [0.13, 0.003, 0.18], rotation: [0, turn, 0] });
    pips.push({ position: [x, 0.006, -0.08], size: [0.04, 0.002, 0.04], rotation: [0, turn + Math.PI / 4, 0], color: pip });
  });
  cards.push({ position: [-0.26, 0.025, 0.34], size: [0.13, 0.045, 0.18], rotation: [0, 0.3, 0] });
  return { cards, pips };
}

// A cigarette whose tip glows brighter and dimmer as if someone just had a drag.
export function Ember({ position, size = 0.009 }) {
  const material = useRef(null);
  const colour = useMemo(() => new THREE.Color('#FF5A1A'), []);
  useFrame(({ clock }) => {
    const glow = 0.55 + Math.max(0, Math.sin(clock.elapsedTime * 1.3 + position[0] * 9)) * 0.45;
    material.current.color.copy(colour).multiplyScalar(glow);
  });
  return (
    <mesh position={position}>
      <boxGeometry args={[size, size, size]} />
      <meshBasicMaterial ref={material} color="#FF5A1A" fog={false} />
    </mesh>
  );
}

function Ashtray({ x, z }) {
  const butts = useMemo(
    () =>
      [
        [0.02, 0.01, 0.3],
        [-0.025, -0.01, 1.4],
        [0.0, 0.03, 2.2],
        [-0.01, -0.03, 0.9],
        [0.03, -0.02, 2.8],
        [-0.035, 0.02, 1.9],
      ].map(([dx, dz, turn], index) => ({
        position: [dx, 0.03 + (index % 2) * 0.008, dz],
        size: [0.012, 0.045, 0.012],
        rotation: [Math.PI / 2, turn, 0.2],
        color: index % 3 === 0 ? '#C98A4A' : '#E8E2D4',
      })),
    []
  );
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.013, 0]}>
        <cylinderGeometry args={[0.075, 0.068, 0.026, 8]} />
        <meshStandardMaterial color="#3A4A52" roughness={0.2} metalness={0.2} flatShading />
      </mesh>
      <mesh position={[0, 0.027, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.002, 8]} />
        <meshLambertMaterial color="#2A2624" />
      </mesh>
      <Batch pieces={butts} shape="cylinder" />
      {/* The one still burning, balanced on the rim. */}
      <mesh position={[0.08, 0.03, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]}>
        <cylinderGeometry args={[0.006, 0.006, 0.07, 5]} />
        <meshLambertMaterial color="#F0ECE2" />
      </mesh>
      <Ember position={[0.116, 0.035, 0]} />
    </group>
  );
}

function WhiskyBottle({ x, z }) {
  return (
    <group position={[x, 0, z]} rotation={[0, 0.4, 0]}>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.2, 8]} />
        <meshStandardMaterial color="#C8701E" roughness={0.15} metalness={0.1} transparent opacity={0.85} flatShading />
      </mesh>
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.057, 0.057, 0.08, 8]} />
        <meshLambertMaterial color="#E4D3A8" flatShading />
      </mesh>
      <mesh position={[0, 0.225, 0]}>
        <cylinderGeometry args={[0.02, 0.055, 0.05, 8]} />
        <meshStandardMaterial color="#C8701E" roughness={0.15} transparent opacity={0.85} flatShading />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.018, 0.02, 0.07, 6]} />
        <meshStandardMaterial color="#C8701E" roughness={0.15} transparent opacity={0.85} flatShading />
      </mesh>
      <mesh position={[0, 0.322, 0]}>
        <cylinderGeometry args={[0.021, 0.021, 0.02, 6]} />
        <meshLambertMaterial color="#1A1A1A" flatShading />
      </mesh>
    </group>
  );
}

// Shot glasses: all the whisky in them is one draw and all the glass another.
const SHOT_GLASSES = [
  { x: -0.62, z: 0.02, full: 0.6 },
  { x: 0.3, z: 0.52, full: 0.3 },
  { x: YOUR_LEFT_SPOT.x, z: YOUR_LEFT_SPOT.z, full: 0.8 },
];

function ShotGlasses() {
  const pieces = useMemo(
    () => ({
      whisky: SHOT_GLASSES.map(({ x, z, full }) => ({ position: [x, 0.03 * full, z], size: [0.042, 0.06 * full, 0.042] })),
      glass: SHOT_GLASSES.map(({ x, z }) => ({ position: [x, 0.032, z], size: [0.054, 0.064, 0.054] })),
    }),
    []
  );
  return (
    <group>
      <Batch pieces={pieces.whisky} shape="cylinder" color="#B8661C" emissive="#3A1A04" />
      <Batch pieces={pieces.glass} shape="cylinder" color="#D8ECF4" shiny opacity={0.3} />
    </group>
  );
}

export function TableClutter({ textures }) {
  const gun = useMemo(() => gunSpot(), []);
  const cash = useMemo(() => cashPieces(), []);
  const cards = useMemo(() => cardPieces(), []);

  return (
    <group>
      <Batch pieces={cash.notes} map={textures.banknote} color="#D8E8CC" />
      <Batch pieces={cash.bands} color="#C23A2E" />
      <Batch pieces={cards.cards} color="#ECE8DE" />
      <Batch pieces={cards.pips} />
      <Revolver x={gun.x} z={gun.z} turn={gun.turn} />
      <Switchblade x={-0.36} z={-0.2} turn={0.5} />
      <Ashtray x={ASHTRAY_SPOT.x} z={ASHTRAY_SPOT.z} />
      <WhiskyBottle x={-0.84} z={-0.06} />
      <ShotGlasses />
    </group>
  );
}

// Where the ashtray's cigarette smoke starts, in the world, for the smoke puffs.
export const ASHTRAY_SMOKE = [ASHTRAY_SPOT.x + 0.116, FELT_TOP + 0.05, ASHTRAY_SPOT.z];
