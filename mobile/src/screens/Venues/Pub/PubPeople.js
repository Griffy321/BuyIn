import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DEALER_SEAT, easeInOut, easeOut, HEAD, HEAD_RADIUS, HOP_TIME, SEATS, useFrame } from '../kit';
import { BEERS, HeldPint } from './PubDrinks';
import { ball, box, cylinder, mergeParts } from './mergeParts';

// The regulars. This is a copy of the kit's Mannequin with two changes:
//  - each body (with its hat, scarf or waistcoat) is joined into one mesh, so a whole person
//    costs the phone two draws instead of a dozen
//  - the right arm hangs from the shoulder, so it can lift a pint for a sip or a "cheers!"

const RIGHT_SHOULDER = [-0.19, 0.06, 0.02];
const LEFT_SHOULDER = [0.19, 0.06, 0.02];

// A cylinder running from one point to another, like an upper arm from shoulder to elbow.
function limb(from, to, radius, color) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return {
    geometry: cylinder(radius, radius, direction.length(), 5),
    position: start.add(end).multiplyScalar(0.5).toArray(),
    quaternion: turn.toArray(),
    color,
  };
}

// How far from the middle of the body the front of the hexagonal torso is, at height y.
function torsoFront(y) {
  return 0.13 + ((y + 0.19) / 0.32) * 0.08;
}

// Hats, hair, scarves and waistcoats, built around the head and chest.
function outfitParts({ hat, hatColor, trimColor, hair, scarf, waistcoat, shirt }) {
  const parts = [];
  const top = HEAD[1];
  if (hat === 'flatCap') {
    parts.push({ geometry: cylinder(0.13, 0.142, 0.06, 7), position: [0, top + 0.085, -0.008], rotation: [0.14, 0, 0], color: hatColor });
    parts.push({ geometry: box(0.2, 0.018, 0.1), position: [0, top + 0.07, 0.125], rotation: [0.28, 0, 0], color: hatColor });
  }
  if (hat === 'bobble') {
    parts.push({ geometry: cylinder(0.085, 0.138, 0.13, 7), position: [0, top + 0.1, 0], color: hatColor });
    parts.push({ geometry: cylinder(0.142, 0.142, 0.045, 7), position: [0, top + 0.05, 0], color: trimColor });
    parts.push({ geometry: ball(0.048), position: [0, top + 0.19, 0], color: trimColor });
  }
  if (hat === 'porkPie') {
    parts.push({ geometry: cylinder(0.2, 0.2, 0.016, 8), position: [0, top + 0.075, 0], color: hatColor });
    parts.push({ geometry: cylinder(0.11, 0.122, 0.085, 8), position: [0, top + 0.125, 0], color: hatColor });
    parts.push({ geometry: cylinder(0.124, 0.124, 0.022, 8), position: [0, top + 0.095, 0], color: trimColor });
  }
  if (hair) {
    // Hair over the back and top of the head, leaving the blank face showing, and a bun.
    parts.push({ geometry: ball(HEAD_RADIUS + 0.008), position: [0, top + 0.03, -0.035], color: hair });
    parts.push({ geometry: ball(0.065), position: [0, top + 0.1, -0.12], color: hair });
  }
  if (scarf) {
    // Wrapped round the neck, with two stripy ends hanging down the chest.
    parts.push({ geometry: new THREE.TorusGeometry(0.085, 0.038, 4, 7), position: [0, 0.15, 0], rotation: [Math.PI / 2, 0, 0], color: scarf[0] });
    [0.07, 0.11].forEach((across, tail) => {
      for (let stripe = 0; stripe < 4; stripe++) {
        const y = 0.1 - stripe * 0.055 - tail * 0.03;
        parts.push({
          geometry: box(0.065, 0.055, 0.025),
          position: [across, y, torsoFront(y) - 0.57 * across + 0.02],
          rotation: [-0.25, -0.5, 0],
          color: stripe % 2 === 0 ? scarf[0] : scarf[1],
        });
      }
    });
  }
  if (waistcoat) {
    // A waistcoat over a white shirt, with a bow tie and brass buttons.
    parts.push({ geometry: cylinder(0.218, 0.137, 0.3, 6), position: [0, -0.035, 0], color: waistcoat });
    parts.push({ geometry: box(0.07, 0.15, 0.02), position: [0, 0.05, torsoFront(0.05) + 0.012], rotation: [-0.24, 0, 0], color: shirt });
    parts.push({ geometry: box(0.05, 0.03, 0.03), position: [-0.025, 0.12, torsoFront(0.12) + 0.01], rotation: [0, 0, 0.5], color: '#7A1E22' });
    parts.push({ geometry: box(0.05, 0.03, 0.03), position: [0.025, 0.12, torsoFront(0.12) + 0.01], rotation: [0, 0, -0.5], color: '#7A1E22' });
    [-0.05, -0.11].forEach((y) => {
      parts.push({ geometry: ball(0.014), position: [0, y, torsoFront(y) + 0.012], color: '#D8A93A' });
    });
  }
  return parts;
}

// The body: legs, torso, neck, head, the left arm and whatever they're wearing.
function bodyGeometry({ color, legs, handReach, handHeight, outfit }) {
  const leftElbow = [0.25, -0.2, 0.17];
  const leftHand = [0.15, handHeight, handReach];
  return mergeParts([
    { geometry: cylinder(0.13, 0.15, 0.55, 6), position: [0, -0.35, 0], color: legs ?? color },
    { geometry: cylinder(0.21, 0.13, 0.32, 6), position: [0, -0.03, 0], color },
    { geometry: cylinder(0.045, 0.06, 0.1, 5), position: [0, 0.17, 0], color },
    { geometry: ball(HEAD_RADIUS), position: HEAD, color },
    limb(LEFT_SHOULDER, leftElbow, 0.05, color),
    limb(leftElbow, leftHand, 0.042, color),
    { geometry: ball(0.05), position: leftHand, color },
    ...outfitParts(outfit),
  ]);
}

// The right arm, measured from the shoulder so it can swing up from there.
function rightArmGeometry({ color, handReach, handHeight }) {
  const relative = (point) => point.map((value, axis) => value - RIGHT_SHOULDER[axis]);
  const elbow = relative([-0.25, -0.2, 0.17]);
  const hand = relative([-0.15, handHeight, handReach]);
  return mergeParts([
    limb([0, 0, 0], elbow, 0.05, color),
    limb(elbow, hand, 0.042, color),
    { geometry: ball(0.05), position: hand, color },
  ]);
}

// How high the pint arm is raised, 0 (resting) to 1, and how far the glass tips towards them.
// A "cheers!" when your chips land, and now and then a quiet sip.
function armPose(cheersTime, sipTime) {
  if (cheersTime > 0 && cheersTime < 2.1) {
    let lift = 1;
    if (cheersTime < 0.35) lift = easeOut(cheersTime / 0.35);
    else if (cheersTime > 1.6) lift = 1 - easeInOut((cheersTime - 1.6) / 0.5);
    // A little clink once the glasses are up.
    const clink = cheersTime > 0.35 && cheersTime < 1.0 ? Math.sin((cheersTime - 0.35) * 30) * Math.exp(-(cheersTime - 0.35) * 6) : 0;
    return { lift: lift * 1.15 + clink * 0.12, tip: 0 };
  }
  if (sipTime > 0 && sipTime < 2.4) {
    let lift = 1;
    if (sipTime < 0.6) lift = easeInOut(sipTime / 0.6);
    else if (sipTime > 1.8) lift = 1 - easeInOut((sipTime - 1.8) / 0.6);
    return { lift: lift * 1.55, tip: lift * 0.7 };
  }
  return { lift: 0, tip: 0 };
}

const SIP_EVERY = 9;

function PubMannequin({ position, facing, motion, material, phase = 0, handReach = 0.36, handHeight = -0.17, color, legs, outfit = {}, pint }) {
  const whole = useRef(null);
  const body = useRef(null);
  const arm = useRef(null);
  const glass = useRef(null);
  const shape = { color, legs, handReach, handHeight, outfit };
  // A person's shape never changes once they've sat down.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bodyShape = useMemo(() => bodyGeometry(shape), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const armShape = useMemo(() => rightArmGeometry(shape), []);
  // Where the held pint sits: in front of the hand, its base just below it.
  const pintAt = [-0.15 - RIGHT_SHOULDER[0] + 0.02, handHeight - RIGHT_SHOULDER[1] - 0.12, handReach - RIGHT_SHOULDER[2] + 0.06];

  useLayoutEffect(() => {
    whole.current.rotation.y = facing;
  }, [facing]);

  useFrame(({ clock }) => {
    const { time, hopAt } = motion.current;
    // Breathes gently, with a little hop once your chips land, like the kit's mannequins.
    const hopProgress = (time - hopAt - phase * 0.06) / HOP_TIME;
    const hop = hopProgress > 0 && hopProgress < 1 ? Math.sin(Math.PI * hopProgress) * 0.07 : 0;
    body.current.position.y = Math.sin(clock.elapsedTime * 1.3 + phase) * 0.012 + hop;
    if (!pint) return;
    const sipTime = ((clock.elapsedTime + phase * 3.1) % SIP_EVERY) - 4;
    const { lift, tip } = armPose(time - hopAt - 0.1 - phase * 0.07, sipTime);
    arm.current.rotation.x = -lift;
    // Keep the glass upright as the arm swings, except when tipping it to drink.
    glass.current.rotation.x = lift - tip;
  });

  return (
    <group ref={whole} position={position} scale={0.85}>
      <group ref={body}>
        <mesh geometry={bodyShape} material={material} />
        <group ref={arm} position={RIGHT_SHOULDER}>
          <mesh geometry={armShape} material={material} />
          {pint ? (
            <group ref={glass} position={pintAt} scale={1 / 0.85}>
              <HeldPint kind={pint} />
            </group>
          ) : null}
        </group>
      </group>
    </group>
  );
}

// Who's in tonight. One entry per kit SEATS place, plus the landlady dealing.
const LANDLADY = {
  color: '#F1E8D8',
  legs: '#2B2321',
  outfit: { hair: '#6B3A1E', waistcoat: '#5E1F24', shirt: '#FFFFFF' },
};
const REGULARS = [
  { color: '#C0582C', legs: '#3A3A44', outfit: { hat: 'flatCap', hatColor: '#6E5B44' } },
  {
    color: '#2F5D9C',
    legs: '#2E2E36',
    outfit: { hat: 'bobble', hatColor: '#7A1E2E', trimColor: '#8FC1E3', scarf: ['#7A1E2E', '#8FC1E3'] },
    pint: BEERS.bitter,
  },
  { color: '#4F7A3A', legs: '#3B3328', outfit: { hat: 'flatCap', hatColor: '#8A7356' }, pint: BEERS.stout },
  { color: '#D9A23A', legs: '#3A3A44', outfit: { hat: 'porkPie', hatColor: '#3C3A38', trimColor: '#7A1E22' }, pint: BEERS.lager },
  { color: '#8E3F7E', legs: '#2E2E36', outfit: { scarf: ['#E2C044', '#20335E'] } },
];

export function Regulars({ motion, material }) {
  return (
    <>
      <PubMannequin
        position={[DEALER_SEAT.x, 0.27, DEALER_SEAT.z]}
        facing={Math.PI}
        motion={motion}
        material={material}
        handReach={0.4}
        handHeight={-0.27}
        {...LANDLADY}
      />
      {SEATS.map((seat, index) => {
        const regular = REGULARS[index];
        return (
          <PubMannequin
            key={index}
            position={[seat.x, 0.27, seat.z]}
            facing={seat.facing ?? Math.atan2(-seat.x, -seat.z)}
            phase={index + 1}
            motion={motion}
            material={material}
            handReach={regular.pint ? 0.44 : 0.36}
            handHeight={regular.pint ? -0.2 : -0.17}
            {...regular}
          />
        );
      })}
    </>
  );
}
