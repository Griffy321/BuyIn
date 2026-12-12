import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '../../BuyIn/Canvas3D';
import { DEALER_SEAT, HOP_TIME, SEATS } from './layout';

function limb(from, to) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const rotation = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.clone().normalize()
  );
  return {
    position: start.add(end).multiplyScalar(0.5).toArray(),
    quaternion: rotation.toArray(),
    length: direction.length(),
  };
}

// The head's centre and the hands, in the mannequin's own space (before its 0.85 scale),
// so accessories can be placed on them: a hat at HEAD + [0, 0.12, 0], a cigar near the mouth.
export const HEAD = [0, 0.32, 0];
export const HEAD_RADIUS = 0.13;

// A faceless, faceted figure in the style of Superhot. It faces along its own +z and rests
// its hands on the rail. Only the colour differs between players, unless you give it more:
//   map        – a texture for its material (tinted by color)
//   headwear   – elements drawn on/around the head, moving with the breathing
//   torsoWear  – elements drawn on the upper body (ties, scarves, necklaces)
//   handProps  – elements held in the right hand, placed at the hand
export function Mannequin({
  position,
  color,
  map,
  facing,
  motion,
  phase = 0,
  handReach = 0.36,
  handHeight = -0.17,
  headwear,
  torsoWear,
  handProps,
}) {
  const group = useRef(null);
  const upper = useRef(null);

  const arms = useMemo(() => {
    const parts = [];
    [-1, 1].forEach((side) => {
      const shoulder = [side * 0.19, 0.06, 0.02];
      const elbow = [side * 0.25, -0.2, 0.17];
      const hand = [side * 0.15, handHeight, handReach];
      parts.push({ ...limb(shoulder, elbow), radius: 0.05, key: `upper${side}` });
      parts.push({ ...limb(elbow, hand), radius: 0.042, key: `lower${side}` });
      parts.push({ hand, key: `hand${side}` });
    });
    return parts;
  }, [handHeight, handReach]);

  useLayoutEffect(() => {
    group.current.rotation.y = facing;
  }, [facing]);

  useFrame(({ clock }) => {
    // Breathes gently, with a little hop once your chips land.
    const hopProgress = (motion.current.time - motion.current.hopAt - phase * 0.06) / HOP_TIME;
    const hop = hopProgress > 0 && hopProgress < 1 ? Math.sin(Math.PI * hopProgress) * 0.07 : 0;
    upper.current.position.y = Math.sin(clock.elapsedTime * 1.3 + phase) * 0.012 + hop;
  });

  const material = <meshLambertMaterial color={color} map={map ?? null} flatShading />;

  return (
    <group ref={group} position={position} scale={0.85}>
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[0.13, 0.15, 0.55, 6]} />
        {material}
      </mesh>
      <group ref={upper}>
        <mesh position={[0, -0.03, 0]}>
          <cylinderGeometry args={[0.21, 0.13, 0.32, 6]} />
          {material}
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <cylinderGeometry args={[0.045, 0.06, 0.1, 5]} />
          {material}
        </mesh>
        <mesh position={HEAD}>
          <icosahedronGeometry args={[HEAD_RADIUS, 0]} />
          {material}
        </mesh>
        {headwear ? <group position={HEAD}>{headwear}</group> : null}
        {torsoWear}
        {arms.map((part) =>
          part.hand ? (
            <mesh key={part.key} position={part.hand}>
              <icosahedronGeometry args={[0.05, 0]} />
              {material}
            </mesh>
          ) : (
            <mesh key={part.key} position={part.position} quaternion={part.quaternion}>
              <cylinderGeometry args={[part.radius, part.radius, part.length, 5]} />
              {material}
            </mesh>
          )
        )}
        {handProps ? <group position={[-0.15, handHeight, handReach]}>{handProps}</group> : null}
      </group>
    </group>
  );
}

// The dealer plus the five other players. `players` is one entry per SEATS place:
// { color, map, headwear, torsoWear, handProps }, or null to leave that seat empty.
// `dealer` is the same, or null for no dealer.
export function People({ motion, dealer, players }) {
  return (
    <>
      {dealer ? (
        <Mannequin
          position={[DEALER_SEAT.x, 0.27, DEALER_SEAT.z]}
          facing={Math.PI}
          motion={motion}
          handReach={0.4}
          handHeight={-0.27}
          {...dealer}
        />
      ) : null}
      {SEATS.map((seat, index) =>
        players[index] ? (
          <Mannequin
            key={index}
            position={[seat.x, 0.27, seat.z]}
            facing={seat.facing ?? Math.atan2(-seat.x, -seat.z)}
            phase={index + 1}
            motion={motion}
            {...players[index]}
          />
        ) : null
      )}
    </>
  );
}
