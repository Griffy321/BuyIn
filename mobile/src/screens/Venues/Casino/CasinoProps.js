import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  DEALER_GAP_HALF,
  HALF_WIDTH,
  puffTexture,
  RAIL_HEIGHT,
  RAIL_WIDTH,
  STRAIGHT_HALF,
  useFrame,
  YOUR_PILE_Z,
} from '../kit';
import { makeRandom } from './build';

// The drinks, the cigar and the little celebrations on and around the table.

const GLASS = '#DDEBFF';
const CHAMPAGNE = '#F3D27A';

// Clear glass: see-through and never hiding what's behind it.
function Glass({ opacity = 0.3 }) {
  return (
    <meshLambertMaterial
      color={GLASS}
      emissive="#2A3442"
      transparent
      opacity={opacity + 0.12}
      depthWrite={false}
      flatShading
    />
  );
}

// Tiny bubbles rising through a drink, looping forever. All bubbles are one draw.
function Bubbles({ count = 8, radius, bottom, top, speed = 0.09 }) {
  const mesh = useRef(null);
  const bubbles = useMemo(() => {
    const random = makeRandom(101);
    return Array.from({ length: count }, () => ({
      angle: random() * Math.PI * 2,
      spread: random() * radius,
      offset: random(),
      wobble: random() * Math.PI * 2,
    }));
  }, [count, radius]);
  const matrix = useMemo(() => new THREE.Matrix4(), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    bubbles.forEach((bubble, index) => {
      const rise = (time * speed) / (top - bottom) + bubble.offset;
      const height = bottom + (rise % 1) * (top - bottom);
      const sway = Math.sin(time * 6 + bubble.wobble) * 0.002;
      matrix.makeTranslation(
        Math.cos(bubble.angle) * bubble.spread + sway,
        height,
        Math.sin(bubble.angle) * bubble.spread,
      );
      mesh.current.setMatrixAt(index, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <icosahedronGeometry args={[0.0032, 0]} />
      <meshBasicMaterial color="#FFF8E0" />
    </instancedMesh>
  );
}

// A tall champagne flute with bubbles streaming up. Stands on its base at y = 0.
export function Flute({ position = [0, 0, 0], scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.002, 0]}>
        <cylinderGeometry args={[0.026, 0.028, 0.004, 8]} />
        <Glass opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.075, 4]} />
        <Glass opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.087, 0]}>
        <cylinderGeometry args={[0.018, 0.011, 0.04, 7]} />
        <meshLambertMaterial color={CHAMPAGNE} emissive="#5A3E08" flatShading />
      </mesh>
      <mesh position={[0, 0.125, 0]}>
        <cylinderGeometry args={[0.024, 0.012, 0.115, 7, 1, true]} />
        <Glass opacity={0.28} />
      </mesh>
      <mesh position={[0, 0.115, 0]}>
        <cylinderGeometry args={[0.021, 0.0175, 0.016, 7]} />
        <meshLambertMaterial color={CHAMPAGNE} emissive="#6A4A10" flatShading />
      </mesh>
      <Bubbles radius={0.012} bottom={0.07} top={0.122} />
    </group>
  );
}

// A martini: a cone glass with a green olive on a pick, the olive slowly circling the drink.
export function Martini({ position = [0, 0, 0], scale = 1 }) {
  const olive = useRef(null);
  useFrame(({ clock }) => {
    const time = clock.elapsedTime * 0.6;
    olive.current.rotation.y = time;
  });
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.002, 0]}>
        <cylinderGeometry args={[0.03, 0.032, 0.004, 8]} />
        <Glass opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.075, 4]} />
        <Glass opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.1, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.058, 0.055, 8, 1, true]} />
        <Glass opacity={0.3} />
      </mesh>
      <mesh position={[0, 0.097, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.048, 0.044, 8]} />
        <meshLambertMaterial color="#E7EDCF" transparent opacity={0.75} flatShading />
      </mesh>
      <group ref={olive} position={[0, 0.1, 0]}>
        <mesh position={[0.014, 0.004, 0]} rotation={[0, 0, 0.5]}>
          <cylinderGeometry args={[0.0018, 0.0018, 0.09, 4]} />
          <meshBasicMaterial color="#D9B25A" />
        </mesh>
        <mesh position={[0.008, -0.005, 0]}>
          <icosahedronGeometry args={[0.011, 0]} />
          <meshLambertMaterial color="#5F7D22" flatShading />
        </mesh>
      </group>
    </group>
  );
}

// A heavy whisky tumbler with ice cubes bobbing in the amber.
export function Tumbler({ position = [0, 0, 0], scale = 1 }) {
  const ice = useRef(null);
  const cubes = useMemo(
    () => [
      [0.009, 0.0, 0.6],
      [-0.01, 0.006, 2.1],
      [0.0, -0.011, 4.0],
    ],
    [],
  );
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const turn = useMemo(() => new THREE.Euler(), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    cubes.forEach(([x, z, phase], index) => {
      turn.set(0.3 + Math.sin(time * 0.9 + phase) * 0.15, time * 0.2 + phase, 0.2);
      matrix.makeRotationFromEuler(turn);
      matrix.setPosition(x, 0.042 + Math.sin(time * 1.4 + phase) * 0.002, z);
      ice.current.setMatrixAt(index, matrix);
    });
    ice.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.026, 0]}>
        <cylinderGeometry args={[0.031, 0.028, 0.034, 7]} />
        <meshLambertMaterial color="#B8631C" emissive="#3A1404" transparent opacity={0.92} flatShading />
      </mesh>
      <instancedMesh ref={ice} args={[undefined, undefined, cubes.length]} frustumCulled={false}>
        <boxGeometry args={[0.02, 0.02, 0.02]} />
        <meshLambertMaterial color="#F2FAFF" transparent opacity={0.8} flatShading />
      </instancedMesh>
      <mesh position={[0, 0.035, 0]}>
        <cylinderGeometry args={[0.036, 0.033, 0.07, 7]} />
        <Glass opacity={0.25} />
      </mesh>
    </group>
  );
}

const SMOKE_PUFFS = 12;
const SMOKE_LIFE = 3.2;

// A cigar resting in a crystal ashtray, its tip glowing and a thin ribbon of smoke curling up.
export function CigarAshtray({ position = [0, 0, 0], rotation = 0 }) {
  const ember = useRef(null);
  const smoke = useRef(null);
  const puff = useMemo(() => puffTexture({ size: 64, softness: 0.8, seed: 7 }), []);
  const helpers = useMemo(
    () => ({
      matrix: new THREE.Matrix4(),
      place: new THREE.Vector3(),
      size: new THREE.Vector3(),
      turn: new THREE.Quaternion(),
      parentTurn: new THREE.Quaternion(),
      colour: new THREE.Color(),
      emberColour: new THREE.Color(),
    }),
    [],
  );
  // The tip of the cigar, in the ashtray's own space.
  const tip = [0.07, 0.03, 0];

  useFrame(({ clock, camera }) => {
    const time = clock.elapsedTime;
    const { matrix, place, size, turn, parentTurn, colour, emberColour } = helpers;
    // The ember breathes brighter and dimmer.
    const glow = 0.6 + 0.4 * Math.sin(time * 2.2) ** 2;
    emberColour.setRGB(1 * glow + 0.3, 0.35 * glow, 0.05);
    ember.current.material.color.copy(emberColour);

    // Puffs face the camera: undo the ashtray's own turn, then copy the camera's.
    smoke.current.parent.getWorldQuaternion(parentTurn).invert();
    turn.copy(parentTurn).multiply(camera.quaternion);
    for (let index = 0; index < SMOKE_PUFFS; index++) {
      const life = (((time / SMOKE_LIFE + index / SMOKE_PUFFS) % 1) + 1) % 1;
      const height = life * 0.75;
      const curl = Math.sin(time * 0.7 + life * 5) * 0.06 * life + Math.sin(life * 9 + index) * 0.02 * life;
      place.set(tip[0] + curl, tip[1] + height, tip[2] + Math.cos(time * 0.5 + life * 4) * 0.04 * life);
      const grow = 0.03 + life * 0.22;
      size.set(grow, grow, grow);
      matrix.compose(place, turn, size);
      smoke.current.setMatrixAt(index, matrix);
      // Smoke is drawn by adding light, so a darker colour simply fades it out.
      const fade = Math.sin(Math.PI * Math.min(1, life * 1.2)) * 0.32;
      colour.setRGB(fade, fade * 0.95, fade * 0.9);
      smoke.current.setColorAt(index, colour);
    }
    smoke.current.instanceMatrix.needsUpdate = true;
    smoke.current.instanceColor.needsUpdate = true;
  });

  useLayoutEffect(() => {
    // instanceColor only exists once a colour has been set.
    smoke.current.setColorAt(0, new THREE.Color('#000000'));
  }, []);

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.065, 0.06, 0.024, 6]} />
        <meshLambertMaterial color="#CFE4FF" transparent opacity={0.5} depthWrite={false} flatShading />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.004, 6]} />
        <meshLambertMaterial color="#5C5853" flatShading />
      </mesh>
      <mesh position={[0.01, 0.03, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]}>
        <cylinderGeometry args={[0.009, 0.009, 0.12, 6]} />
        <meshLambertMaterial color="#5A341C" flatShading />
      </mesh>
      <mesh position={[-0.02, 0.026, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]}>
        <cylinderGeometry args={[0.0095, 0.0095, 0.015, 6]} />
        <meshBasicMaterial color="#D4A63E" />
      </mesh>
      <mesh ref={ember} position={tip} rotation={[0, 0, Math.PI / 2 - 0.15]}>
        <cylinderGeometry args={[0.0092, 0.0092, 0.008, 6]} />
        <meshBasicMaterial color="#FF6A1A" />
      </mesh>
      <instancedMesh ref={smoke} args={[undefined, undefined, SMOKE_PUFFS]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={puff} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </instancedMesh>
    </group>
  );
}

const SPARKLES = 56;
const SPARKLE_TIME = 1.6;

// A burst of golden sparkles that leaps up from your chips the moment they land.
export function GoldBurst({ motion }) {
  const mesh = useRef(null);
  const sparks = useMemo(() => {
    const random = makeRandom(202);
    return Array.from({ length: SPARKLES }, (_, index) => {
      const angle = (index / SPARKLES) * Math.PI * 2 + random() * 0.3;
      const speed = 0.35 + random() * 0.55;
      return {
        startX: (random() - 0.5) * 0.5,
        velocityX: Math.cos(angle) * speed * 0.38,
        velocityY: 0.9 + random() * 0.7,
        velocityZ: Math.sin(angle) * speed * 0.3,
        spin: random() * 10,
        delay: random() * 0.12,
      };
    });
  }, []);
  const helpers = useMemo(
    () => ({
      matrix: new THREE.Matrix4(),
      turn: new THREE.Euler(),
      colour: new THREE.Color(),
      size: new THREE.Vector3(),
    }),
    [],
  );

  useLayoutEffect(() => {
    mesh.current.setColorAt(0, new THREE.Color('#000000'));
  }, []);

  useFrame(() => {
    const { matrix, turn, colour, size } = helpers;
    const since = motion.current.time - motion.current.hopAt;
    const active = since > 0 && since < SPARKLE_TIME + 0.2;
    mesh.current.visible = active;
    if (!active) return;
    sparks.forEach((spark, index) => {
      const time = Math.max(0, since - spark.delay);
      const life = Math.min(1, time / SPARKLE_TIME);
      const x = spark.startX + spark.velocityX * time;
      const y = 0.05 + spark.velocityY * time - 1.9 * time * time;
      const z = YOUR_PILE_Z + spark.velocityZ * time;
      turn.set(spark.spin * time, spark.spin * time * 1.3, 0);
      matrix.makeRotationFromEuler(turn);
      const shrink = (1 - life) * (0.8 + 0.4 * Math.sin(time * 30 + spark.spin));
      matrix.scale(size.set(shrink, shrink, shrink));
      matrix.setPosition(x, Math.max(0.01, y), z);
      mesh.current.setMatrixAt(index, matrix);
      // Flickers between deep gold and pale gold as it tumbles.
      const twinkle = 0.5 + 0.5 * Math.sin(time * 40 + spark.spin * 3);
      colour.setRGB(1, 0.66 + 0.26 * twinkle, 0.16 + 0.5 * twinkle);
      mesh.current.setColorAt(index, colour);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, SPARKLES]} visible={false} frustumCulled={false}>
      <octahedronGeometry args={[0.026, 0]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

// A thin gold line inset round the felt, like the betting line on a real casino table.
export function FeltLine({ inset = 0.11, width = 0.012, color = '#D2A64A' }) {
  const geometry = useMemo(() => {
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
    return flat;
  }, [inset, width]);

  return (
    <mesh geometry={geometry} position={[0, 0.0015, 0]}>
      <meshBasicMaterial color={color} side={THREE.DoubleSide} />
    </mesh>
  );
}

// Points round the table's oval at `radius` from the middle of each round end, seen from above
// (x, z). Starts on the far straight at x = startX and finishes at -startX, so 0 goes all round.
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

// A ribbon following two matching outlines: each corner of `first` joins the same corner of
// `second`. Both are lists of [x, y, z].
function ribbon(first, second) {
  const positions = [];
  for (let index = 0; index < first.length - 1; index++) {
    const a = first[index];
    const b = first[index + 1];
    const c = second[index];
    const d = second[index + 1];
    positions.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Gold inlay on the black rail, and a gold band round the edge of the table's wooden body.
// Place these in the table's own space (y = 0 is the top of its body), not on the felt.
export function TableGilding({ color = '#D4A64C' }) {
  const geometries = useMemo(() => {
    const onRail = (radius) => ovalPoints(radius, DEALER_GAP_HALF + 0.05).map(([x, z]) => [x, RAIL_HEIGHT + 0.001, z]);
    const round = (y) => ovalPoints(HALF_WIDTH + 0.004).map(([x, z]) => [x, y, z]);
    return {
      inlay: ribbon(onRail(HALF_WIDTH - 0.07), onRail(HALF_WIDTH - 0.085)),
      band: ribbon(round(-0.03), round(-0.06)),
    };
  }, []);

  return (
    <group>
      <mesh geometry={geometries.inlay}>
        <meshBasicMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometries.band}>
        <meshLambertMaterial color={color} emissive="#3A2408" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
