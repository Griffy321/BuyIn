import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  DROP_STAGGER,
  DROP_START,
  DROP_TIME,
  FIRST_CONTACT,
  useFrame,
  YOUR_LEFT_SPOT,
  YOUR_RIGHT_SPOT,
} from '../kit';
import { ball, box, cylinder, mergeParts } from './mergeParts';

// Pints, beer mats, a packet of crisps and the deck. Everything here sits on the felt, so place
// it inside the group at y = FELT_TOP (except the held pints, which go in a hand).

export const PINT_HEIGHT = 0.2;
const PINT_TOP = 0.062;
const PINT_BOTTOM = 0.05;
const BEER_TOP = 0.057;
const BEER_BOTTOM = 0.045;
const BEER_FULL = 0.17;
const FOAM_DEPTH = 0.028;

export const BEERS = {
  bitter: { beer: '#A8561A', foam: '#F3E6C8' },
  stout: { beer: '#1A0E0A', foam: '#EADBB8' },
  lager: { beer: '#E3A92A', foam: '#FFF8E6' },
  cider: { beer: '#D8B04A', foam: '#FBF3DA' },
};

// One glass shape for every pint: tapered, open at the top, with a thick base.
function glassGeometry() {
  const geometry = new THREE.CylinderGeometry(PINT_TOP, PINT_BOTTOM, PINT_HEIGHT, 8, 1, true);
  geometry.translate(0, PINT_HEIGHT / 2, 0);
  return geometry;
}

function GlassMaterial() {
  return <meshLambertMaterial color="#DCEFF2" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} />;
}

// The beer and its head joined into one shape, with its base at y = 0. `fill` is 0 to 1.
export function pintGeometry(kind, fill = 1) {
  const height = BEER_FULL * fill;
  return mergeParts([
    { geometry: cylinder(BEER_TOP, BEER_BOTTOM, height, 8), position: [0, 0.012 + height / 2, 0], color: kind.beer },
    {
      geometry: cylinder(BEER_TOP + 0.002, BEER_TOP, FOAM_DEPTH * (0.4 + fill * 0.6), 8),
      position: [0, 0.012 + height + FOAM_DEPTH * 0.3, 0],
      color: kind.foam,
    },
    { geometry: cylinder(PINT_BOTTOM, PINT_BOTTOM, 0.012, 8), position: [0, 0.006, 0], color: '#C8DADC' },
  ]);
}

// A pint held in a mannequin's hand. Its base is at the group's origin.
export function HeldPint({ kind }) {
  const beer = useMemo(() => pintGeometry(kind, 0.8), [kind]);
  const glass = useMemo(() => glassGeometry(), []);
  return (
    <>
      <mesh geometry={beer}>
        <meshLambertMaterial vertexColors flatShading />
      </mesh>
      <mesh geometry={glass}>
        <GlassMaterial />
      </mesh>
    </>
  );
}

// The drinks already on the table, beside the other players. [x, z, kind, fill].
const TABLE_PINTS = [
  [-1.02, 0.02, BEERS.stout, 0.55],
  [-0.92, -0.5, BEERS.lager, 0.85],
  [0.36, 0.6, BEERS.bitter, 0.08],
];
const YOUR_PINT = { x: YOUR_LEFT_SPOT.x, z: YOUR_LEFT_SPOT.z, kind: BEERS.bitter, fill: 0.95 };

// Bubbles rising through the beer: lots in your pint, a few in the others.
function makeBubbles() {
  const pints = [{ ...YOUR_PINT, count: 22 }, ...TABLE_PINTS.map(([x, z, kind, fill]) => ({ x, z, kind, fill, count: 6 }))];
  const bubbles = [];
  pints.forEach((pint) => {
    if (pint.fill < 0.2) return;
    for (let bubble = 0; bubble < pint.count; bubble++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.sqrt(Math.random()) * BEER_BOTTOM * 0.8;
      bubbles.push({
        x: pint.x + Math.cos(angle) * distance,
        z: pint.z + Math.sin(angle) * distance,
        height: BEER_FULL * pint.fill - 0.01,
        speed: 0.25 + Math.random() * 0.35,
        start: Math.random(),
        size: 0.6 + Math.random() * 0.6,
      });
    }
  });
  return bubbles;
}

function Bubbles() {
  const mesh = useRef(null);
  const bubbles = useMemo(() => makeBubbles(), []);
  const matrix = useMemo(() => new THREE.Matrix4(), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    bubbles.forEach((bubble, index) => {
      // Each bubble loops from the bottom of the glass to the head, wobbling a little as it goes.
      const rise = (time * bubble.speed + bubble.start) % 1;
      const wobble = Math.sin(time * 9 + index) * 0.002;
      const scale = bubble.size * (0.6 + rise * 0.6);
      matrix.makeScale(scale, scale, scale);
      matrix.setPosition(bubble.x + wobble, 0.016 + rise * bubble.height, bubble.z);
      mesh.current.setMatrixAt(index, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, bubbles.length]} frustumCulled={false}>
      <icosahedronGeometry args={[0.007, 0]} />
      <meshBasicMaterial color="#FFF4D0" />
    </instancedMesh>
  );
}

// Your own pint, which sloshes every time one of your chip piles thumps onto the table.
function YourPint({ motion }) {
  const beer = useRef(null);
  const geometry = useMemo(() => pintGeometry(YOUR_PINT.kind, YOUR_PINT.fill), []);
  const glass = useMemo(() => glassGeometry(), []);

  useFrame(() => {
    const time = motion.current.time;
    let slosh = 0;
    for (let pile = 0; pile < 6; pile++) {
      const landedAt = DROP_START + pile * DROP_STAGGER + DROP_TIME * FIRST_CONTACT;
      const since = time - landedAt;
      if (since > 0 && since < 1) slosh += Math.sin(since * 34) * Math.exp(-since * 5) * 0.06;
    }
    beer.current.rotation.z = slosh;
    beer.current.rotation.x = slosh * 0.6;
    beer.current.scale.y = 1 + slosh * 0.4;
  });

  return (
    <group position={[YOUR_PINT.x, 0.008, YOUR_PINT.z]}>
      <mesh ref={beer} geometry={geometry}>
        <meshLambertMaterial vertexColors flatShading transparent opacity={0.82} />
      </mesh>
      <mesh geometry={glass}>
        <GlassMaterial />
      </mesh>
    </group>
  );
}

// The other pints on the table: all their beer is one draw, all their heads another and all
// their glasses a third.
function OtherPints() {
  const beers = useRef(null);
  const heads = useRef(null);
  const glasses = useRef(null);
  const shapes = useMemo(() => {
    const beer = cylinder(BEER_TOP, BEER_BOTTOM, BEER_FULL, 8);
    beer.translate(0, BEER_FULL / 2 + 0.012, 0);
    const head = cylinder(BEER_TOP + 0.002, BEER_TOP, FOAM_DEPTH * 0.7, 8);
    return { beer, head, glass: glassGeometry() };
  }, []);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    const tint = new THREE.Color();
    TABLE_PINTS.forEach(([x, z, kind, fill], index) => {
      // The beer is squashed to show how much is left, and its head sits on top of what's left.
      matrix.makeScale(1, fill, 1);
      matrix.setPosition(x, 0.008, z);
      beers.current.setMatrixAt(index, matrix);
      beers.current.setColorAt(index, tint.set(kind.beer));
      matrix.makeScale(1, fill < 0.2 ? 0.3 : 1, 1);
      matrix.setPosition(x, 0.02 + BEER_FULL * fill + 0.008, z);
      heads.current.setMatrixAt(index, matrix);
      heads.current.setColorAt(index, tint.set(kind.foam));
      matrix.makeScale(1, 1, 1);
      matrix.setPosition(x, 0.008, z);
      glasses.current.setMatrixAt(index, matrix);
    });
    [beers, heads, glasses].forEach((mesh) => {
      mesh.current.instanceMatrix.needsUpdate = true;
      if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    });
  }, []);

  return (
    <>
      <instancedMesh ref={beers} args={[shapes.beer, undefined, TABLE_PINTS.length]}>
        <meshLambertMaterial flatShading transparent opacity={0.85} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[shapes.head, undefined, TABLE_PINTS.length]}>
        <meshLambertMaterial flatShading />
      </instancedMesh>
      <instancedMesh ref={glasses} args={[shapes.glass, undefined, TABLE_PINTS.length]}>
        <GlassMaterial />
      </instancedMesh>
    </>
  );
}

// Beer mats under the pints, a packet of crisps (with a few escapees) and the deck of cards.
function TableClutter() {
  const geometry = useMemo(() => {
    const parts = [];
    const mats = [
      [YOUR_PINT.x, YOUR_PINT.z, '#B3262C', 0.3],
      ...TABLE_PINTS.map(([x, z], index) => [x, z, index % 2 ? '#1F4E8C' : '#E6D7B0', index * 0.7]),
    ];
    mats.forEach(([x, z, color, turn]) => {
      parts.push({ geometry: box(0.13, 0.005, 0.13), position: [x, 0.004, z], rotation: [0, turn, 0], color });
      parts.push({ geometry: box(0.09, 0.006, 0.03), position: [x, 0.005, z], rotation: [0, turn, 0], color: '#F4EDE0' });
    });
    // A packet of ready salted, puffed up like a pillow, with its crimped silver ends.
    const crisps = [YOUR_RIGHT_SPOT.x, 0.03, YOUR_RIGHT_SPOT.z];
    parts.push({ geometry: new THREE.OctahedronGeometry(1, 0), position: crisps, rotation: [0, 0.5, 0], scale: [0.085, 0.028, 0.12], color: '#2A63C8' });
    parts.push({ geometry: box(0.15, 0.012, 0.035), position: [crisps[0] - 0.02, 0.03, crisps[2] + 0.02], rotation: [0, 0.5, 0], color: '#D93A2E' });
    [
      [0.1, 0.06],
      [0.13, -0.02],
      [0.07, 0.11],
      [-0.08, 0.1],
    ].forEach(([dx, dz], index) => {
      parts.push({
        geometry: ball(0.018, 0),
        position: [crisps[0] + dx, 0.006, crisps[2] + dz],
        rotation: [index, index * 2, 0],
        scale: [1, 0.3, 0.8],
        color: '#F2C14E',
      });
    });
    // The deck in front of the dealer, its back the colour of the pub's carpet.
    parts.push({ geometry: box(0.15, 0.05, 0.21), position: [0, 0.025, 0.3], color: '#F4EFE4' });
    parts.push({ geometry: box(0.126, 0.003, 0.186), position: [0, 0.051, 0.3], color: '#7A1E22' });
    return mergeParts(parts);
  }, []);

  return (
    <mesh geometry={geometry}>
      <meshLambertMaterial vertexColors flatShading />
    </mesh>
  );
}

export function TableDrinks({ motion }) {
  return (
    <>
      <TableClutter />
      <OtherPints />
      <Bubbles />
      <YourPint motion={motion} />
    </>
  );
}
