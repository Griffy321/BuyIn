import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DEALER_SEAT, easeInOut, easeOut, HEAD, HEAD_RADIUS, HOP_TIME, SEATS, useFrame } from '../kit';
import { mergeParts, part, triangle } from './build';

// The casino's guests. This is a copy of the kit's Mannequin with three changes:
//  - the head and hands can be a different colour from the clothes (bare porcelain "skin"),
//  - every static piece, outfit included, is welded into one mesh to keep draws low,
//  - the right arm can lift its drink in a toast when your chips land.

const SHOULDER_RIGHT = [-0.19, 0.06, 0.02];
// The torso is turned a twelfth of a turn so a flat face points forward, which gives the
// shirt fronts and waistcoats something flat to sit on.
const TORSO_TURN = Math.PI / 6;
const TORSO = { top: 0.21, bottom: 0.13, height: 0.32, y: -0.03 };

// How far forward the flat front of the chest is at height y, so things can sit on it.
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
  return {
    position: start.add(end).multiplyScalar(0.5).toArray(),
    quaternion: rotation.toArray(),
    length: direction.length(),
  };
}

// One arm as parts, measured from `origin` so the right arm can swing about its shoulder.
function armParts(side, { sleeves, skin, handReach, handHeight, origin = [0, 0, 0] }) {
  const shift = (point) => point.map((value, axis) => value - origin[axis]);
  const shoulder = shift([side * 0.19, 0.06, 0.02]);
  const elbow = shift([side * 0.25, -0.2, 0.17]);
  const hand = shift([side * 0.15, handHeight, handReach]);
  const upper = limb(shoulder, elbow);
  const lower = limb(elbow, hand);
  return [
    part(new THREE.CylinderGeometry(0.05, 0.05, upper.length, 5), {
      color: sleeves,
      position: upper.position,
      quaternion: upper.quaternion,
    }),
    part(new THREE.CylinderGeometry(0.042, 0.042, lower.length, 5), {
      color: sleeves,
      position: lower.position,
      quaternion: lower.quaternion,
    }),
    part(new THREE.IcosahedronGeometry(0.05, 0), {
      color: skin,
      position: hand,
    }),
  ];
}

// --- Outfit pieces. Each returns parts in the mannequin's own space (head centre at HEAD). ---

const atHead = (x, y, z) => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z];

export function bowTie(color = '#0E0E10', y = 0.125) {
  const z = chestFront(y) + 0.012;
  return [
    part(new THREE.ConeGeometry(0.026, 0.045, 4), {
      color,
      position: [0.024, y, z],
      rotation: [0, 0, Math.PI / 2],
    }),
    part(new THREE.ConeGeometry(0.026, 0.045, 4), {
      color,
      position: [-0.024, y, z],
      rotation: [0, 0, -Math.PI / 2],
    }),
    part(new THREE.BoxGeometry(0.018, 0.018, 0.018), {
      color,
      position: [0, y, z],
    }),
  ];
}

// A white shirt front in a V down the chest, a collar round the neck and a bow tie.
export function tuxedo({ shirt = '#F3EFE6', tie = '#0E0E10', lapel = '#2A2A30', pocket } = {}) {
  const top = 0.13;
  const bottom = -0.1;
  const parts = [
    part(triangle([-0.06, top, chestFront(top)], [0, bottom, chestFront(bottom)], [0.06, top, chestFront(top)]), {
      color: shirt,
    }),
    // Satin lapels either side of the shirt.
    part(
      triangle(
        [-0.06, top, chestFront(top) - 0.001],
        [-0.1, top, chestFront(top) - 0.002],
        [-0.005, bottom - 0.02, chestFront(bottom - 0.02) - 0.001],
      ),
      { color: lapel },
    ),
    part(
      triangle(
        [0.1, top, chestFront(top) - 0.002],
        [0.06, top, chestFront(top) - 0.001],
        [0.005, bottom - 0.02, chestFront(bottom - 0.02) - 0.001],
      ),
      { color: lapel },
    ),
    part(new THREE.CylinderGeometry(0.075, 0.08, 0.02, 6), {
      color: shirt,
      position: [0, 0.135, 0],
    }),
    ...bowTie(tie),
  ];
  if (pocket) {
    parts.push(
      part(new THREE.BoxGeometry(0.04, 0.025, 0.01), {
        color: pocket,
        position: [0.1, 0.07, chestFront(0.07)],
      }),
    );
  }
  return parts;
}

// A string of pearls resting round the base of the neck.
export function pearls(color = '#F6F0E2', count = 11) {
  return Array.from({ length: count }, (_, bead) => {
    const angle = (bead / count) * Math.PI * 2;
    const front = Math.cos(angle) > 0 ? 1 : 0;
    return part(new THREE.IcosahedronGeometry(0.017, 0), {
      color,
      position: [Math.sin(angle) * 0.08, 0.142 - front * Math.cos(angle) * 0.02, Math.cos(angle) * 0.085],
    });
  });
}

// Hair swept up into a bun at the back of the head.
export function hairBun(color = '#2B1A12') {
  return [
    part(new THREE.IcosahedronGeometry(HEAD_RADIUS * 1.06, 0), {
      color,
      position: atHead(0, 0.02, -0.03),
    }),
    part(new THREE.IcosahedronGeometry(0.07, 0), {
      color,
      position: atHead(0, 0.08, -0.12),
    }),
  ];
}

// A little sparkling tiara of crystal points.
export function tiara(color = '#E9F2FF') {
  return [-0.06, -0.03, 0, 0.03, 0.06].map((x, point) =>
    part(new THREE.ConeGeometry(0.012, point === 2 ? 0.06 : 0.035, 4), {
      color,
      position: atHead(x, 0.13 + (point === 2 ? 0.01 : 0), 0.06 - Math.abs(x) * 0.6),
    }),
  );
}

export function earrings(color = '#F2D16B') {
  return [-1, 1].map((side) =>
    part(new THREE.OctahedronGeometry(0.02, 0), {
      color,
      position: atHead(side * 0.13, -0.05, 0.0),
    }),
  );
}

export function topHat(color = '#0D0D10', band = '#7A1424') {
  return [
    part(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 8), {
      color,
      position: atHead(0, 0.1, 0),
    }),
    part(new THREE.CylinderGeometry(0.1, 0.095, 0.2, 8), {
      color,
      position: atHead(0, 0.2, 0),
    }),
    part(new THREE.CylinderGeometry(0.102, 0.1, 0.035, 8), {
      color: band,
      position: atHead(0, 0.125, 0),
    }),
  ];
}

// Wraparound dark glasses, for the big spender who doesn't want you reading his eyes.
export function sunglasses(color = '#08080A', rim = '#D6A84A') {
  return [
    part(new THREE.BoxGeometry(0.22, 0.045, 0.04), {
      color,
      position: atHead(0, 0.02, 0.105),
    }),
    part(new THREE.BoxGeometry(0.23, 0.01, 0.045), {
      color: rim,
      position: atHead(0, 0.046, 0.105),
    }),
  ];
}

// Things the right hand holds swing with the arm but stay upright, so drinks don't spill.
function useToast({ motion, phase, toast, arm, held }) {
  useFrame(() => {
    if (!toast) return;
    const since = motion.current.time - motion.current.hopAt - 0.1 - phase * 0.07;
    let raise = 0;
    if (since > 0 && since < 0.35) raise = easeOut(since / 0.35);
    else if (since >= 0.35 && since < 1.4) raise = 1;
    else if (since >= 1.4 && since < 2) raise = 1 - easeInOut((since - 1.4) / 0.6);
    // A little "cheers" clink at the top of the lift.
    const clink = since > 0.35 && since < 0.75 ? Math.sin((since - 0.35) * Math.PI * 5) * 0.08 : 0;
    const angle = -1.05 * raise + clink;
    arm.current.rotation.x = angle;
    held.current.rotation.x = -angle;
  });
}

// A faceless, faceted guest. Faces along its own +z with its hands on the rail.
//   suit     – colour of the body and clothes
//   sleeves  – colour of the arms (skin for a bare-armed gown); defaults to suit
//   skin     – colour of the head, neck and hands
//   outfit   – parts (from tuxedo(), pearls()...) welded onto the upper body
//   handProps – elements held in the right hand (a drink), kept upright
//   toast    – lift the right hand in a toast when your chips land
export function Guest({
  position,
  facing,
  motion,
  phase = 0,
  suit,
  sleeves,
  skin = '#ECE6DC',
  map,
  outfit = [],
  handProps,
  toast = false,
  handReach = 0.36,
  handHeight = -0.17,
  flare = 0,
}) {
  const group = useRef(null);
  const upper = useRef(null);
  const arm = useRef(null);
  const held = useRef(null);

  const geometries = useMemo(() => {
    const armColours = {
      sleeves: sleeves ?? suit,
      skin,
      handReach,
      handHeight,
    };
    return {
      lower: mergeParts([
        part(new THREE.CylinderGeometry(0.13, 0.15 + flare, 0.55, 6), {
          color: suit,
          position: [0, -0.35, 0],
        }),
      ]),
      upper: mergeParts([
        part(new THREE.CylinderGeometry(TORSO.top, TORSO.bottom, TORSO.height, 6), {
          color: suit,
          position: [0, TORSO.y, 0],
          rotation: [0, TORSO_TURN, 0],
        }),
        part(new THREE.CylinderGeometry(0.045, 0.06, 0.1, 5), {
          color: skin,
          position: [0, 0.17, 0],
        }),
        part(new THREE.IcosahedronGeometry(HEAD_RADIUS, 0), {
          color: skin,
          position: HEAD,
        }),
        ...armParts(1, armColours),
        ...outfit,
      ]),
      arm: mergeParts(armParts(-1, { ...armColours, origin: SHOULDER_RIGHT })),
    };
    // The outfit is fixed for a guest's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    group.current.rotation.y = facing;
  }, [facing]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    // Breathes gently, glances about a little, and hops once your chips land.
    const hopProgress = (motion.current.time - motion.current.hopAt - phase * 0.06) / HOP_TIME;
    const hop = hopProgress > 0 && hopProgress < 1 ? Math.sin(Math.PI * hopProgress) * 0.07 : 0;
    upper.current.position.y = Math.sin(time * 1.3 + phase) * 0.012 + hop;
    upper.current.rotation.y = Math.sin(time * 0.35 + phase * 1.7) * 0.07;
  });

  useToast({ motion, phase, toast, arm, held });

  const material = <meshLambertMaterial vertexColors map={map ?? null} flatShading />;
  const handOffset = [-0.15 - SHOULDER_RIGHT[0], handHeight - SHOULDER_RIGHT[1], handReach - SHOULDER_RIGHT[2]];

  return (
    <group ref={group} position={position} scale={0.85}>
      <mesh geometry={geometries.lower}>{material}</mesh>
      <group ref={upper}>
        <mesh geometry={geometries.upper}>{material}</mesh>
        <group ref={arm} position={SHOULDER_RIGHT}>
          <mesh geometry={geometries.arm}>{material}</mesh>
          <group position={handOffset}>
            <group ref={held}>{handProps}</group>
          </group>
        </group>
      </group>
    </group>
  );
}

// The dealer and the five other players, placed like the kit's People.
export function Guests({ motion, dealer, players, map }) {
  return (
    <>
      {dealer ? (
        <Guest
          position={[DEALER_SEAT.x, 0.27, DEALER_SEAT.z]}
          facing={Math.PI}
          motion={motion}
          handReach={0.4}
          handHeight={-0.27}
          map={map}
          {...dealer}
        />
      ) : null}
      {SEATS.map((seat, index) =>
        players[index] ? (
          <Guest
            key={index}
            position={[seat.x, 0.27, seat.z]}
            facing={seat.facing ?? Math.atan2(-seat.x, -seat.z)}
            phase={index + 1}
            motion={motion}
            map={map}
            {...players[index]}
          />
        ) : null,
      )}
    </>
  );
}
