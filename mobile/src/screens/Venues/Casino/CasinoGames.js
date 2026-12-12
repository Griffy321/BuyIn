import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FLOOR_Y, puffTexture, useFrame, woodTexture } from '../kit';
import { makeRandom, mergeParts, part, reelTexture } from './build';

// The showpieces around the room: a crystal chandelier, a spinning roulette wheel and a bank
// of slot machines with chasing lights.

const GOLD = '#C99A43';
const BRIGHT_GOLD = '#E8C470';
// Where you end up sitting, so the far-off pieces can turn to face you.
const SEAT = { x: 0, z: -2.3 };

function faceTheSeat(x, z) {
  return Math.atan2(SEAT.x - x, SEAT.z - z);
}

// ---------------------------------------------------------------- Chandelier

const RING_OUTER = 0.52;
const RING_INNER = 0.31;

// Every crystal's resting spot (x, y, z, stretch) in the chandelier's own space.
function crystalSpots() {
  const spots = [];
  for (let index = 0; index < 24; index++) {
    const angle = (index / 24) * Math.PI * 2;
    spots.push([Math.cos(angle) * RING_OUTER, -0.06, Math.sin(angle) * RING_OUTER, 1.7]);
    if (index % 2 === 0) spots.push([Math.cos(angle) * RING_OUTER, -0.15, Math.sin(angle) * RING_OUTER, 1.3]);
  }
  for (let index = 0; index < 14; index++) {
    const angle = (index / 14) * Math.PI * 2 + 0.2;
    spots.push([Math.cos(angle) * RING_INNER, 0.1, Math.sin(angle) * RING_INNER, 1.6]);
  }
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2;
    spots.push([Math.cos(angle) * 0.13, index % 2 ? -0.2 : -0.3, Math.sin(angle) * 0.13, 1.8]);
  }
  spots.push([0, -0.42, 0, 2.6]);
  return spots;
}

function candleSpots() {
  const spots = [];
  for (let index = 0; index < 10; index++) {
    const angle = (index / 10) * Math.PI * 2;
    spots.push([Math.cos(angle) * RING_OUTER, 0.09, Math.sin(angle) * RING_OUTER]);
  }
  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * Math.PI * 2 + 0.5;
    spots.push([Math.cos(angle) * RING_INNER, 0.25, Math.sin(angle) * RING_INNER]);
  }
  return spots;
}

// A tiered crystal chandelier that turns slowly; its crystals twinkle, and it flares up when
// your chips land. `light` is the point light hanging under it, which flares too.
export function Chandelier({ position, motion, light }) {
  const spin = useRef(null);
  const crystals = useRef(null);
  const candles = useRef(null);
  const glow = useRef(null);

  const crystalPlaces = useMemo(() => crystalSpots(), []);
  const candlePlaces = useMemo(() => candleSpots(), []);
  const twinkles = useMemo(() => {
    const random = makeRandom(505);
    return crystalPlaces.map(() => ({
      phase: random() * 100,
      rate: 0.25 + random() * 0.35,
    }));
  }, [crystalPlaces]);
  const frame = useMemo(() => {
    const parts = [
      part(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 4), {
        color: GOLD,
        position: [0, 1.45, 0],
      }),
      part(new THREE.CylinderGeometry(0.035, 0.03, 0.62, 6), {
        color: GOLD,
        position: [0, 0.0, 0],
      }),
      part(new THREE.OctahedronGeometry(0.07, 0), {
        color: BRIGHT_GOLD,
        position: [0, 0.3, 0],
      }),
      part(new THREE.TorusGeometry(RING_OUTER, 0.02, 4, 20), {
        color: GOLD,
        rotation: [Math.PI / 2, 0, 0],
      }),
      part(new THREE.TorusGeometry(RING_INNER, 0.016, 4, 14), {
        color: GOLD,
        position: [0, 0.16, 0],
        rotation: [Math.PI / 2, 0, 0],
      }),
      part(new THREE.ConeGeometry(0.12, 0.14, 8), {
        color: BRIGHT_GOLD,
        position: [0, -0.06, 0],
        rotation: [Math.PI, 0, 0],
      }),
    ];
    candleSpots().forEach(([x, y, z]) => {
      // A gold cup holding each candle bulb, with an arm back to the stem.
      parts.push(
        part(new THREE.CylinderGeometry(0.028, 0.016, 0.04, 6), {
          color: BRIGHT_GOLD,
          position: [x, y - 0.05, z],
        }),
      );
      parts.push(
        part(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 4), {
          color: '#F4ECDC',
          position: [x, y - 0.02, z],
        }),
      );
    });
    for (let arm = 0; arm < 10; arm++) {
      const angle = (arm / 10) * Math.PI * 2;
      const middle = RING_OUTER / 2;
      parts.push(
        part(new THREE.CylinderGeometry(0.01, 0.01, RING_OUTER, 4), {
          color: GOLD,
          position: [Math.cos(angle) * middle, 0.02, Math.sin(angle) * middle],
          rotation: [0, -angle, Math.PI / 2],
        }),
      );
    }
    return mergeParts(parts);
  }, []);
  const puff = useMemo(() => puffTexture({ size: 64, softness: 0.2, seed: 9 }), []);
  const helpers = useMemo(
    () => ({
      matrix: new THREE.Matrix4(),
      colour: new THREE.Color(),
      size: new THREE.Vector3(),
    }),
    [],
  );

  useLayoutEffect(() => {
    const { matrix, colour } = helpers;
    crystalPlaces.forEach(([x, y, z, stretch], index) => {
      matrix.makeScale(1, stretch, 1);
      matrix.setPosition(x, y, z);
      crystals.current.setMatrixAt(index, matrix);
      crystals.current.setColorAt(index, colour.set('#000000'));
    });
    candlePlaces.forEach(([x, y, z], index) => {
      matrix.makeTranslation(x, y, z);
      candles.current.setMatrixAt(index, matrix);
    });
    crystals.current.instanceMatrix.needsUpdate = true;
    candles.current.instanceMatrix.needsUpdate = true;
  }, [crystalPlaces, candlePlaces, helpers]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const { colour } = helpers;
    spin.current.rotation.y = time * 0.09;

    // A bright flare when your chips land, fading over a second and a half.
    const sinceHop = motion.current.time - motion.current.hopAt;
    const flare = sinceHop > 0 && sinceHop < 1.5 ? (1 - sinceHop / 1.5) ** 2 : 0;

    twinkles.forEach((twinkle, index) => {
      // Mostly a soft shimmer, with a sharp glint every few seconds.
      const cycle = (time * twinkle.rate + twinkle.phase) % 1;
      const glint = cycle < 0.06 ? Math.sin((cycle / 0.06) * Math.PI) * 1.4 : 0;
      const shimmer = 0.55 + 0.2 * Math.sin(time * 3 + twinkle.phase);
      const level = shimmer + glint + flare * 1.2;
      colour.setRGB(level * 0.92, level * 0.97, level * 1.05);
      crystals.current.setColorAt(index, colour);
    });
    crystals.current.instanceColor.needsUpdate = true;

    const glowSize = 2.3 + Math.sin(time * 1.7) * 0.05 + flare * 1.2;
    glow.current.scale.set(glowSize, glowSize, glowSize);
    glow.current.material.opacity = 0.55 + flare * 0.45;
    if (light.current) light.current.intensity = 7 + Math.sin(time * 5.1) * 0.25 + flare * 14;
  });

  return (
    <group position={position}>
      <mesh ref={glow} position={[0, 0.02, 0.35]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={puff}
          color="#FFB956"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
      <group ref={spin}>
        <mesh geometry={frame}>
          <meshLambertMaterial vertexColors emissive="#4A300C" flatShading />
        </mesh>
        <instancedMesh ref={crystals} args={[undefined, undefined, crystalPlaces.length]} frustumCulled={false}>
          <octahedronGeometry args={[0.03, 0]} />
          <meshBasicMaterial />
        </instancedMesh>
        <instancedMesh ref={candles} args={[undefined, undefined, candlePlaces.length]} frustumCulled={false}>
          <icosahedronGeometry args={[0.024, 0]} />
          <meshBasicMaterial color="#FFE3A0" />
        </instancedMesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------- Roulette

const POCKETS = 37;

// The wheel's numbered ring: alternating red and black pockets with one green zero.
function pocketRingGeometry() {
  const geometry = new THREE.CylinderGeometry(0.3, 0.28, 0.035, POCKETS, 1).toNonIndexed();
  const count = geometry.getAttribute('position').count;
  const paint = new Float32Array(count * 3);
  const red = new THREE.Color('#B3121F');
  const black = new THREE.Color('#141214');
  const green = new THREE.Color('#0F7A3A');
  const sideVertices = POCKETS * 6;
  for (let vertex = 0; vertex < count; vertex++) {
    // The sides come first (6 corners per pocket), then each cap (3 corners per pocket).
    const pocket = vertex < sideVertices ? Math.floor(vertex / 6) : Math.floor((vertex - sideVertices) / 3) % POCKETS;
    const colour = pocket === 0 ? green : pocket % 2 ? red : black;
    paint.set([colour.r, colour.g, colour.b], vertex * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  return geometry;
}

// A roulette wheel on a gilded stand, tipped towards you so you can see it spin. The ball
// circles the other way, spirals in and drops into a pocket, then it all starts again.
export function Roulette({ position }) {
  const wheel = useRef(null);
  const ball = useRef(null);
  const pieces = useMemo(() => {
    const stand = mergeParts([
      part(new THREE.CylinderGeometry(0.16, 0.26, 0.08, 8), {
        color: GOLD,
        position: [0, 0.04, 0],
      }),
      part(new THREE.CylinderGeometry(0.06, 0.09, 1.0, 8), {
        color: GOLD,
        position: [0, 0.55, 0],
      }),
      part(new THREE.CylinderGeometry(0.2, 0.08, 0.14, 8), {
        color: BRIGHT_GOLD,
        position: [0, 1.1, 0],
      }),
    ]);
    const bowl = mergeParts([
      part(new THREE.CylinderGeometry(0.44, 0.32, 0.12, 12), {
        color: '#4A1A0E',
        position: [0, -0.06, 0],
      }),
      part(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 12), {
        color: GOLD,
        position: [0, 0.005, 0],
      }),
      part(new THREE.CylinderGeometry(0.36, 0.36, 0.012, 24), {
        color: '#2C0E08',
        position: [0, 0.012, 0],
      }),
    ]);
    const head = mergeParts([
      part(new THREE.ConeGeometry(0.19, 0.07, 12), {
        color: BRIGHT_GOLD,
        position: [0, 0.055, 0],
      }),
      part(new THREE.CylinderGeometry(0.018, 0.024, 0.1, 6), {
        color: GOLD,
        position: [0, 0.1, 0],
      }),
      part(new THREE.BoxGeometry(0.22, 0.014, 0.014), {
        color: GOLD,
        position: [0, 0.13, 0],
      }),
      part(new THREE.BoxGeometry(0.014, 0.014, 0.22), {
        color: GOLD,
        position: [0, 0.13, 0],
      }),
      // Gold frets between the pockets.
      ...Array.from({ length: 12 }, (_, fret) =>
        part(new THREE.BoxGeometry(0.1, 0.012, 0.006), {
          color: BRIGHT_GOLD,
          position: [Math.cos((fret / 12) * Math.PI * 2) * 0.24, 0.04, Math.sin((fret / 12) * Math.PI * 2) * 0.24],
          rotation: [0, -(fret / 12) * Math.PI * 2, 0],
        }),
      ),
    ]);
    return { stand, bowl, head, ring: pocketRingGeometry() };
  }, []);
  const wood = useMemo(() => woodTexture({ size: 128, rings: 8, repeat: [2, 1] }), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const wheelAngle = time * 1.3;
    wheel.current.rotation.y = wheelAngle;
    // Each 7-second round: the ball races round the rim, slows and spirals in, then rides
    // along in its pocket.
    const round = time % 7;
    let ballAngle;
    let ballRadius;
    let ballHeight = 0.04;
    if (round < 4.5) {
      const slow = round / 4.5;
      ballAngle = -(round * 9 - slow * slow * 9);
      ballRadius = 0.35 - Math.max(0, slow - 0.75) * 0.16;
      ballHeight = 0.04 + Math.abs(Math.sin(round * 7)) * 0.006 * slow;
    } else {
      ballAngle = -(4.5 * 9 - 9) + wheelAngle - 4.5 * 1.3;
      ballRadius = 0.29;
      ballHeight = 0.045;
    }
    ball.current.position.set(Math.cos(ballAngle) * ballRadius, ballHeight, Math.sin(ballAngle) * ballRadius);
  });

  return (
    <group position={position} rotation={[0, faceTheSeat(position[0], position[2]), 0]}>
      <mesh geometry={pieces.stand}>
        <meshLambertMaterial vertexColors emissive="#2A1A06" flatShading />
      </mesh>
      <group position={[0, 1.2, 0]} rotation={[0.62, 0, 0]}>
        <mesh geometry={pieces.bowl}>
          <meshLambertMaterial vertexColors map={wood} flatShading />
        </mesh>
        <group ref={wheel}>
          <mesh geometry={pieces.ring} position={[0, 0.02, 0]}>
            <meshLambertMaterial vertexColors emissive="#160404" flatShading />
          </mesh>
          <mesh geometry={pieces.head}>
            <meshLambertMaterial vertexColors emissive="#3A2408" flatShading />
          </mesh>
        </group>
        <mesh ref={ball}>
          <icosahedronGeometry args={[0.02, 1]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------- Slot machines

const MACHINE_WIDTH = 0.44;
const REELS_PER_MACHINE = 3;
const REEL_Y = 1.32;
const MARQUEE_Y = 1.78;
const SCREEN_COLOURS = ['#FF3D7F', '#FFC23D', '#3DD6FF'];

// Spots for the chasing bulbs on one machine, in the machine's own space: round the marquee
// and down both front edges of the cabinet.
function machineBulbSpots() {
  const spots = [];
  const halfWidth = MACHINE_WIDTH / 2 + 0.005;
  const front = 0.2;
  for (let step = 0; step <= 6; step++) {
    const x = -halfWidth + (step / 6) * halfWidth * 2;
    spots.push([x, MARQUEE_Y + 0.13, front]);
  }
  for (let step = 0; step <= 6; step++) {
    const x = halfWidth - (step / 6) * halfWidth * 2;
    spots.push([x, MARQUEE_Y - 0.13, front]);
  }
  for (let step = 0; step < 6; step++) {
    const y = 0.95 + step * 0.12;
    spots.push([halfWidth, y, front - 0.03], [-halfWidth, y, front - 0.03]);
  }
  return spots;
}

// A bank of three slot machines: lacquered cabinets, spinning reels, glowing panels and
// chasing bulbs. When your chips land, they all hit the jackpot at once.
export function SlotBank({ machines, motion }) {
  const reels = useRef(null);
  const bulbs = useRef(null);
  const bulbSpots = useMemo(() => machineBulbSpots(), []);

  const pieces = useMemo(() => {
    const cabinets = [];
    const panels = [];
    machines.forEach(([x, z], machineIndex) => {
      const turn = faceTheSeat(x, z);
      const place = (localX, localY, localZ) => {
        const cos = Math.cos(turn);
        const sin = Math.sin(turn);
        return [x + localX * cos + localZ * sin, FLOOR_Y + localY, z - localX * sin + localZ * cos];
      };
      const piece = (geometry, color, [localX, localY, localZ], tilt = 0) =>
        part(geometry, {
          color,
          position: place(localX, localY, localZ),
          rotation: [tilt, turn, 0, 'YXZ'],
        });
      const screen = SCREEN_COLOURS[machineIndex % SCREEN_COLOURS.length];
      cabinets.push(
        piece(new THREE.BoxGeometry(MACHINE_WIDTH, 0.82, 0.46), '#4C0B15', [0, 0.41, 0]),
        piece(new THREE.BoxGeometry(MACHINE_WIDTH + 0.02, 0.04, 0.48), GOLD, [0, 0.84, 0]),
        piece(new THREE.BoxGeometry(MACHINE_WIDTH, 0.12, 0.2), '#22070C', [0, 0.92, 0.12], -0.5),
        piece(new THREE.BoxGeometry(MACHINE_WIDTH, 0.78, 0.32), '#4C0B15', [0, 1.25, -0.06]),
        piece(new THREE.BoxGeometry(MACHINE_WIDTH + 0.02, 0.32, 0.34), '#1A0508', [0, MARQUEE_Y, -0.05]),
        piece(new THREE.BoxGeometry(MACHINE_WIDTH + 0.03, 0.03, 0.36), GOLD, [0, MARQUEE_Y + 0.17, -0.05]),
        // The lever on the side, with its red knob.
        piece(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), '#D8D8DC', [MACHINE_WIDTH / 2 + 0.04, 1.35, 0.0]),
        piece(new THREE.IcosahedronGeometry(0.035, 0), '#D01428', [MACHINE_WIDTH / 2 + 0.04, 1.52, 0.0]),
      );
      panels.push(
        // The reel window's dark backing, the bright marquee and the glowing belly panel.
        piece(new THREE.PlaneGeometry(0.36, 0.2), '#0A0A16', [0, REEL_Y, 0.105]),
        piece(new THREE.PlaneGeometry(0.38, 0.2), screen, [0, MARQUEE_Y, 0.125]),
        piece(new THREE.PlaneGeometry(0.3, 0.06), '#FFF2C0', [0, MARQUEE_Y, 0.128]),
        piece(new THREE.PlaneGeometry(0.32, 0.3), '#2A0A30', [0, 0.5, 0.235]),
        piece(new THREE.PlaneGeometry(0.22, 0.2), screen, [0, 0.5, 0.237]),
      );
    });
    return { cabinets: mergeParts(cabinets), panels: mergeParts(panels) };
  }, [machines]);

  const textures = useMemo(
    () => ({
      reel: reelTexture(),
      wood: woodTexture({ size: 64, rings: 6, shade: 0.25 }),
    }),
    [],
  );
  const helpers = useMemo(
    () => ({
      matrix: new THREE.Matrix4(),
      local: new THREE.Matrix4(),
      turn: new THREE.Euler(),
      colour: new THREE.Color(),
      placeOf: machines.map(([x, z]) =>
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, FLOOR_Y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, faceTheSeat(x, z), 0)),
          new THREE.Vector3(1, 1, 1),
        ),
      ),
    }),
    [machines],
  );

  useLayoutEffect(() => {
    const { matrix, local, placeOf, colour } = helpers;
    machines.forEach((_, machineIndex) => {
      bulbSpots.forEach(([x, y, z], spotIndex) => {
        local.makeTranslation(x, y, z);
        matrix.multiplyMatrices(placeOf[machineIndex], local);
        const index = machineIndex * bulbSpots.length + spotIndex;
        bulbs.current.setMatrixAt(index, matrix);
        bulbs.current.setColorAt(index, colour.set('#000000'));
      });
    });
    bulbs.current.instanceMatrix.needsUpdate = true;
  }, [machines, bulbSpots, helpers]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const { matrix, local, turn, placeOf, colour } = helpers;
    const sinceHop = motion.current.time - motion.current.hopAt;
    const jackpot = sinceHop > 0 && sinceHop < 2.2;

    machines.forEach((_, machineIndex) => {
      // Each machine plays its own 5-second game: the reels spin, then stop one by one.
      const game = (time + machineIndex * 1.7) % 5;
      for (let reel = 0; reel < REELS_PER_MACHINE; reel++) {
        const stopsAt = 1.6 + reel * 0.45;
        const symbol = Math.floor((time + machineIndex * 1.7) / 5) * 3 + reel * 7 + machineIndex;
        // During a jackpot every reel lands on the same symbol.
        const resting = ((jackpot ? 1 : symbol % 4) / 4) * Math.PI * 2 + Math.PI / 4;
        const angle = game < stopsAt && !jackpot ? time * 16 + reel : resting;
        turn.set(angle, 0, Math.PI / 2);
        local.makeRotationFromEuler(turn);
        local.setPosition((reel - 1) * 0.115, REEL_Y, 0.04);
        matrix.multiplyMatrices(placeOf[machineIndex], local);
        reels.current.setMatrixAt(machineIndex * REELS_PER_MACHINE + reel, matrix);
      }
      bulbSpots.forEach((_, spotIndex) => {
        let level;
        if (jackpot) level = Math.floor(sinceHop * 10 + spotIndex) % 2 ? 1.5 : 0.2;
        else {
          const chase = (((spotIndex - time * 12 + machineIndex * 3) % 4) + 4) % 4;
          level = chase < 1.3 ? 1.3 : 0.3;
        }
        colour.setRGB(level, level * 0.85, level * 0.5);
        bulbs.current.setColorAt(machineIndex * bulbSpots.length + spotIndex, colour);
      });
    });
    reels.current.instanceMatrix.needsUpdate = true;
    bulbs.current.instanceMatrix.needsUpdate = true;
    bulbs.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={pieces.cabinets}>
        <meshLambertMaterial vertexColors map={textures.wood} emissive="#1A0306" flatShading />
      </mesh>
      <mesh geometry={pieces.panels}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <instancedMesh
        ref={reels}
        args={[undefined, undefined, machines.length * REELS_PER_MACHINE]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.07, 0.07, 0.1, 12]} />
        <meshBasicMaterial map={textures.reel} />
      </instancedMesh>
      <instancedMesh
        ref={bulbs}
        args={[undefined, undefined, machines.length * bulbSpots.length]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[0.016, 0]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}
