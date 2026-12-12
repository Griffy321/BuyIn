import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DEALER_SEAT, HEAD, HEAD_RADIUS, HOP_TIME, SEATS, easeInOut, useFrame } from '../kit';
import { mergeParts } from './alleyParts';

// The alley's players: a copy of the kit's Mannequin that can also turn its head to stare at
// you, and reach its right hand across to something on the table, here a revolver.

const SCALE = 0.85;
// The right arm's elbow and resting hand, in the mannequin's own space (see the kit's People).
const RIGHT_ELBOW = [-0.25, -0.2, 0.17];

function limb(from, to) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return {
    position: start.add(end).multiplyScalar(0.5).toArray(),
    quaternion: rotation.toArray(),
    length: direction.length(),
  };
}

// Keeps an angle between -PI and PI, so a head turns the short way round.
function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

// Where a point in a seated mannequin's own space ends up in the world, so props can be put
// exactly where a hand will reach.
export function seatPointToWorld(seatPosition, facing, localPoint) {
  return new THREE.Vector3(...localPoint)
    .multiplyScalar(SCALE)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), facing)
    .add(new THREE.Vector3(...seatPosition));
}

// How far the reaching hand swings round from its elbow (and dips down onto the table), and
// where it ends up.
export const REACH_ANGLE = -0.65;
export const REACH_DIP = 0;
export function reachedHand(handReach, handHeight) {
  const hand = new THREE.Vector3(-0.15, handHeight, handReach).sub(new THREE.Vector3(...RIGHT_ELBOW));
  hand.applyEuler(new THREE.Euler(REACH_DIP, REACH_ANGLE, 0));
  return hand.add(new THREE.Vector3(...RIGHT_ELBOW)).toArray();
}

function AlleyMannequin({
  position,
  color,
  map,
  shiny = false,
  facing,
  motion,
  phase = 0,
  handReach = 0.36,
  handHeight = -0.17,
  headwear,
  torsoWear,
  handProps,
  // How long the head stays turned towards you after your chips land; Infinity never looks away.
  stareFor = 2.8,
  reaches = false,
}) {
  const group = useRef(null);
  const upper = useRef(null);
  const head = useRef(null);
  const forearm = useRef(null);

  // The body is built as four solid pieces, each one draw: the hips and legs, the upper body
  // (which breathes and hops), the head (which turns) and the right forearm (which reaches).
  const bodies = useMemo(() => {
    const hand = (side) => [side * 0.15, handHeight, handReach];
    const leftElbow = [0.25, -0.2, 0.17];
    const leftUpper = limb([0.19, 0.06, 0.02], leftElbow);
    const leftLower = limb(leftElbow, hand(1));
    const rightUpper = limb([-0.19, 0.06, 0.02], RIGHT_ELBOW);
    // The right forearm is built relative to the elbow, so it can swing round it.
    const rightHand = new THREE.Vector3(...hand(-1)).sub(new THREE.Vector3(...RIGHT_ELBOW)).toArray();
    const rightLower = limb([0, 0, 0], rightHand);
    const armPiece = (part, radius) => ({
      geometry: new THREE.CylinderGeometry(radius, radius, part.length, 5),
      position: part.position,
      quaternion: part.quaternion,
    });
    return {
      rightHand,
      legs: mergeParts([{ geometry: new THREE.CylinderGeometry(0.13, 0.15, 0.55, 6), position: [0, -0.35, 0] }]),
      upper: mergeParts([
        { geometry: new THREE.CylinderGeometry(0.21, 0.13, 0.32, 6), position: [0, -0.03, 0] },
        { geometry: new THREE.CylinderGeometry(0.045, 0.06, 0.1, 5), position: [0, 0.17, 0] },
        armPiece(leftUpper, 0.05),
        armPiece(leftLower, 0.042),
        armPiece(rightUpper, 0.05),
        { geometry: new THREE.IcosahedronGeometry(0.05, 0), position: hand(1) },
      ]),
      head: new THREE.IcosahedronGeometry(HEAD_RADIUS, 0),
      forearm: mergeParts([
        armPiece(rightLower, 0.042),
        { geometry: new THREE.IcosahedronGeometry(0.05, 0), position: rightHand },
      ]),
    };
  }, [handHeight, handReach]);

  useLayoutEffect(() => {
    group.current.rotation.y = facing;
  }, [facing]);

  useFrame(({ clock, camera }) => {
    const time = clock.elapsedTime;
    const sinceLanding = motion.current.time - motion.current.hopAt;

    // Breathes gently, with a little hop once your chips land.
    const hopProgress = (sinceLanding - phase * 0.06) / HOP_TIME;
    const hop = hopProgress > 0 && hopProgress < 1 ? Math.sin(Math.PI * hopProgress) * 0.07 : 0;
    upper.current.position.y = Math.sin(time * 1.3 + phase) * 0.012 + hop;

    // Heads drift about idly, then snap round to stare at you when your chips land.
    const idle = Math.sin(time * 0.35 + phase * 2.1) * 0.3;
    const towardsYou = wrapAngle(Math.atan2(camera.position.x - position[0], camera.position.z - position[2]) - facing);
    const stare = Math.max(-1.35, Math.min(1.35, towardsYou));
    let look = 0;
    if (sinceLanding > 0) {
      const turnIn = Math.min(1, (sinceLanding - phase * 0.08) / 0.25);
      const turnBack = Math.min(1, Math.max(0, (sinceLanding - stareFor) / 1.2));
      look = Math.max(0, turnIn) * (1 - turnBack);
    }
    head.current.rotation.y = idle * (1 - look) + stare * look;
    head.current.rotation.x = look * 0.12;

    // Slides the right hand onto the gun and leaves it there.
    if (forearm.current) {
      const reach = reaches && sinceLanding > 0.35 ? easeInOut(Math.min(1, (sinceLanding - 0.35) / 0.7)) : 0;
      forearm.current.rotation.set(REACH_DIP * reach, REACH_ANGLE * reach, 0);
    }
  });

  const material = shiny ? (
    <meshStandardMaterial color={color} map={map ?? null} roughness={0.45} metalness={0.15} flatShading />
  ) : (
    <meshLambertMaterial color={color} map={map ?? null} flatShading />
  );

  return (
    <group ref={group} position={position} scale={SCALE}>
      <mesh geometry={bodies.legs}>{material}</mesh>
      <group ref={upper}>
        <mesh geometry={bodies.upper}>{material}</mesh>
        <group ref={head} position={HEAD}>
          <mesh geometry={bodies.head}>{material}</mesh>
          {headwear}
        </group>
        {torsoWear}
        <group ref={forearm} position={RIGHT_ELBOW}>
          <mesh geometry={bodies.forearm}>{material}</mesh>
          {handProps ? <group position={bodies.rightHand}>{handProps}</group> : null}
        </group>
      </group>
    </group>
  );
}

// The dealer plus the five other players, in SEATS order, like the kit's People.
export function seatFacing(seat) {
  return seat.facing ?? Math.atan2(-seat.x, -seat.z);
}

export const DEALER_POSITION = [DEALER_SEAT.x, 0.27, DEALER_SEAT.z];
// The dealer leans in with his hands flat on the felt.
export const DEALER_HANDS = { handReach: 0.4, handHeight: -0.27 };

export function AlleyPeople({ motion, dealer, players }) {
  return (
    <>
      {dealer ? (
        <AlleyMannequin
          position={DEALER_POSITION}
          facing={Math.PI}
          motion={motion}
          {...DEALER_HANDS}
          stareFor={Infinity}
          {...dealer}
        />
      ) : null}
      {SEATS.map((seat, index) =>
        players[index] ? (
          <AlleyMannequin
            key={index}
            position={[seat.x, 0.27, seat.z]}
            facing={seatFacing(seat)}
            phase={index + 1}
            motion={motion}
            {...players[index]}
          />
        ) : null
      )}
    </>
  );
}
