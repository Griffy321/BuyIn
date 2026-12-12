import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { chipOrder, colors } from '../../../theme';
import { useFrame } from '../../BuyIn/Canvas3D';
import { bounceOut } from './motion';
import {
  CHIP_HEIGHT,
  CHIP_RADIUS,
  DROP_HEIGHT,
  DROP_STAGGER,
  DROP_START,
  DROP_TIME,
  FIRST_CONTACT,
  SEATS,
  YOUR_PILE_SPACING,
  YOUR_PILE_Z,
} from './layout';

// Chips sit on the felt: place these inside a group at y = FELT_TOP.

const CHIP_SIDES = 24;
// Every other player has the same realistic starting stack, in two rows.
const PLAYER_STACKS = [
  { colour: 0, count: 15, across: -1, row: 0 },
  { colour: 1, count: 15, across: 0, row: 0 },
  { colour: 2, count: 10, across: 1, row: 0 },
  { colour: 3, count: 10, across: -0.5, row: 1 },
  { colour: 4, count: 5, across: 0.5, row: 1 },
];
const STACK_SPACING = 0.118;

// A chip with white marks painted around its rim, built from coloured faces, with no images.
function chipGeometry(hex) {
  const geometry = new THREE.CylinderGeometry(CHIP_RADIUS, CHIP_RADIUS, CHIP_HEIGHT, CHIP_SIDES, 1).toNonIndexed();
  geometry.computeVertexNormals();
  const base = new THREE.Color(hex);
  const mark = new THREE.Color(hex === colors.white ? colors.inactive : colors.white);
  const count = geometry.getAttribute('position').count;
  const paint = new Float32Array(count * 3);
  const verticesPerSide = 6;
  for (let vertex = 0; vertex < count; vertex++) {
    const side = Math.floor(vertex / verticesPerSide);
    const isRim = side < CHIP_SIDES;
    const color = isRim && side % 4 === 0 ? mark : base;
    paint.set([color.r, color.g, color.b], vertex * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  return geometry;
}

// Every chip of a colour is one draw for the phone, which is what makes hundreds of them cheap.
// Each placement is [x, y, z, spin].
export function ChipsOfColour({ hex, placements }) {
  const mesh = useRef(null);
  const geometry = useMemo(() => chipGeometry(hex), [hex]);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Euler();
    placements.forEach(([x, y, z, spin], index) => {
      turn.set(0, spin, 0);
      matrix.makeRotationFromEuler(turn);
      matrix.setPosition(x, y, z);
      mesh.current.setMatrixAt(index, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, placements.length]}>
      <meshLambertMaterial vertexColors flatShading />
    </instancedMesh>
  );
}

// A neat stack: `count` chips at x, z with a little wobble.
export function stackPlacements(count, x, z, wobble = 0.004) {
  return Array.from({ length: count }, (_, position) => [
    x + (Math.random() - 0.5) * wobble,
    CHIP_HEIGHT * (position + 0.5),
    z + (Math.random() - 0.5) * wobble,
    Math.random() * Math.PI * 2,
  ]);
}

function dealChips(seats) {
  const byColour = chipOrder.map(() => []);
  seats.forEach((seat) => {
    const length = Math.hypot(seat.stackX, seat.stackZ);
    const outX = seat.stackX / length;
    const outZ = seat.stackZ / length;
    PLAYER_STACKS.forEach(({ colour, count, across, row }) => {
      const sideways = across * STACK_SPACING;
      const outwards = (row - 0.5) * STACK_SPACING;
      byColour[colour].push(
        ...stackPlacements(
          count,
          seat.stackX + outZ * sideways + outX * outwards,
          seat.stackZ - outX * sideways + outZ * outwards
        )
      );
    });
  });
  return byColour;
}

// The other players' stacks. Pass `seats` to leave some seats empty.
export function TableChips({ seats = SEATS }) {
  const byColour = useMemo(() => dealChips(seats), [seats]);
  return byColour.map((placements, colour) =>
    placements.length > 0 ? (
      <ChipsOfColour key={chipOrder[colour]} hex={chipOrder[colour]} placements={placements} />
    ) : null
  );
}

// One colour of your buy-in, which falls and bounces into place.
function YourPile({ hex, count, x, delay, motion, onLand }) {
  const group = useRef(null);
  const landed = useRef(false);
  const [placements] = useState(() => stackPlacements(count, x, YOUR_PILE_Z));

  useFrame(() => {
    const progress = (motion.current.time - delay) / DROP_TIME;
    group.current.visible = progress > 0;
    if (progress <= 0) return;
    group.current.position.y = DROP_HEIGHT * (1 - bounceOut(Math.min(progress, 1)));
    if (!landed.current && progress >= FIRST_CONTACT) {
      landed.current = true;
      onLand?.();
    }
  });

  return (
    <group ref={group} visible={false}>
      <ChipsOfColour hex={hex} placements={placements} />
    </group>
  );
}

// Your buy-in: one pile per colour, dropping in one after another once the sit-down starts.
export function YourPiles({ piles, motion, onPileLand }) {
  if (!piles) return null;
  return piles.map((pile, index) => (
    <YourPile
      key={pile.color}
      hex={pile.color}
      count={pile.count}
      x={-(index - (piles.length - 1) / 2) * YOUR_PILE_SPACING}
      delay={DROP_START + index * DROP_STAGGER}
      motion={motion}
      onLand={() => onPileLand?.(index === piles.length - 1)}
    />
  ));
}
