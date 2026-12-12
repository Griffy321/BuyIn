import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FLOOR_Y, grainTexture, useFrame } from '../kit';
import { BEERS, pintGeometry } from './PubDrinks';
import { ball, box, cylinder, mergeParts, pixelWords } from './mergeParts';
import { BAR_TOP, BACK_WALL, CEILING, DARTBOARD, FIRE, PUMP_Z } from './PubRoom';
import { dartboardTexture, reelTexture } from './pubTextures';

// Everything in the pub that moves on its own: the fire, the lamps, the haze, the darts, the
// fruit machine, the barman pulling a pint and the last-orders bell.
// Each animates by changing its objects directly in useFrame, never through React state.

// One reusable object for working out an instance's position, turn and size.
const placer = new THREE.Object3D();

function Glow({ texture, color, size, opacity, glowRef, position }) {
  return (
    <mesh ref={glowRef} position={position}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial
        map={texture}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------------------------
// The fire: flickering flames, sparks drifting up and a warm light that flickers with them.

// [sideways, forwards, height, width, colour]
const FLAMES = [
  [-0.16, 0.02, 0.26, 0.09, '#FF5A14'],
  [-0.05, -0.02, 0.36, 0.11, '#FF6A1A'],
  [0.08, 0.01, 0.32, 0.1, '#FF5A14'],
  [0.18, 0.03, 0.22, 0.08, '#FF7A22'],
  [-0.1, -0.04, 0.22, 0.07, '#FFB52E'],
  [0.03, -0.05, 0.27, 0.08, '#FFC23A'],
  [0.13, -0.04, 0.17, 0.06, '#FFB52E'],
  [-0.02, -0.07, 0.16, 0.05, '#FFE58A'],
];
const EMBER_COUNT = 12;

// A wobbly 0 to 1 value that never quite repeats, for flickering.
function flicker(time, seed) {
  return 0.5 + 0.22 * Math.sin(time * 11 + seed) + 0.16 * Math.sin(time * 23.7 + seed * 2.1) + 0.12 * Math.sin(time * 37.3 + seed * 3.7);
}

function Fire({ glowTexture }) {
  const flames = useRef(null);
  const embers = useRef(null);
  const glow = useRef(null);
  const light = useRef(null);
  const flameShape = useMemo(() => {
    const geometry = new THREE.ConeGeometry(0.5, 1, 4, 1);
    geometry.translate(0, 0.5, 0);
    return geometry;
  }, []);
  const emberStarts = useMemo(
    () =>
      Array.from({ length: EMBER_COUNT }, (_, index) => ({
        start: index / EMBER_COUNT,
        x: Math.sin(index * 12.9) * 0.15,
        speed: 0.35 + ((index * 7) % 5) * 0.06,
      })),
    []
  );

  useLayoutEffect(() => {
    const tint = new THREE.Color();
    FLAMES.forEach((flame, index) => flames.current.setColorAt(index, tint.set(flame[4])));
    flames.current.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    FLAMES.forEach(([sideways, forwards, height, width], index) => {
      const lick = flicker(time, index * 1.7);
      placer.position.set(FIRE.x + sideways + Math.sin(time * 5 + index) * 0.012, FIRE.y + 0.02, FIRE.z + forwards - 0.02);
      placer.rotation.set(0, index + time * 0.5, Math.sin(time * 6.3 + index * 2) * 0.12);
      placer.scale.set(width * (0.9 + lick * 0.2), height * (0.65 + lick * 0.6), width);
      placer.updateMatrix();
      flames.current.setMatrixAt(index, placer.matrix);
    });
    flames.current.instanceMatrix.needsUpdate = true;

    emberStarts.forEach((ember, index) => {
      // Each spark floats up from the logs, drifting and shrinking, then starts again.
      const rise = (time * ember.speed + ember.start) % 1;
      placer.position.set(
        FIRE.x + ember.x + Math.sin(time * 3 + index) * 0.04 * rise,
        FIRE.y + 0.05 + rise * 0.6,
        FIRE.z - 0.05
      );
      placer.rotation.set(time * 3 + index, index, 0);
      const size = (1 - rise) * 0.012;
      placer.scale.set(size, size, size);
      placer.updateMatrix();
      embers.current.setMatrixAt(index, placer.matrix);
    });
    embers.current.instanceMatrix.needsUpdate = true;

    const brightness = flicker(time * 0.8, 0.3);
    light.current.intensity = 2.6 + brightness * 1.6;
    glow.current.material.opacity = 0.35 + brightness * 0.25;
    glow.current.scale.setScalar(0.95 + brightness * 0.12);
  });

  return (
    <group>
      <instancedMesh ref={flames} args={[flameShape, undefined, FLAMES.length]} frustumCulled={false}>
        <meshBasicMaterial transparent opacity={0.92} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={embers} args={[undefined, undefined, EMBER_COUNT]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#FFB040" />
      </instancedMesh>
      <Glow glowRef={glow} texture={glowTexture} color="#FF7A2A" size={1.3} opacity={0.5} position={[FIRE.x, FIRE.y + 0.18, FIRE.z - 0.12]} />
      <pointLight ref={light} position={[FIRE.x - 0.1, FIRE.y + 0.35, FIRE.z - 0.6]} color="#FF8A3A" intensity={3} distance={5} decay={1.4} />
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Pendant lamps over the table: green enamel shades on long cords, swaying ever so slightly,
// each with a cone of light through the haze.

const CORD = 0.88;

function PendantLamp({ x, z, phase, glowTexture }) {
  const swing = useRef(null);
  const shape = useMemo(
    () =>
      mergeParts([
        { geometry: cylinder(0.007, 0.007, CORD, 4), position: [0, -CORD / 2, 0], color: '#1A1A1A' },
        { geometry: cylinder(0.03, 0.05, 0.05, 6), position: [0, -CORD - 0.02, 0], color: '#B08A3E' },
        { geometry: new THREE.CylinderGeometry(0.05, 0.23, 0.15, 8, 1, true), position: [0, -CORD - 0.1, 0], color: '#1F5A3A' },
        { geometry: new THREE.CylinderGeometry(0.045, 0.222, 0.148, 8, 1, true), position: [0, -CORD - 0.1, 0], color: '#F3E7CC' },
      ]),
    []
  );

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    swing.current.rotation.z = Math.sin(time * 0.9 + phase) * 0.035;
    swing.current.rotation.x = Math.sin(time * 0.63 + phase * 2) * 0.025;
  });

  return (
    <group position={[x, CEILING, z]}>
      <group ref={swing}>
        <mesh geometry={shape}>
          <meshLambertMaterial vertexColors flatShading side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -CORD - 0.12, 0]}>
          <icosahedronGeometry args={[0.045, 0]} />
          <meshBasicMaterial color="#FFF2C8" />
        </mesh>
        {/* The cone of light falling through the smoky air. */}
        <mesh position={[0, -CORD - 0.85, 0]}>
          <cylinderGeometry args={[0.2, 0.75, 1.4, 10, 1, true]} />
          <meshBasicMaterial
            color="#FFC77A"
            transparent
            opacity={0.05}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
        <Glow texture={glowTexture} color="#FFC070" size={0.7} opacity={0.55} position={[0, -CORD - 0.15, -0.05]} />
        <pointLight position={[0, -CORD - 0.2, 0]} color="#FFC98A" intensity={2.6} distance={4} decay={1.3} />
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Smoky haze drifting slowly through the room, catching the warm light.

const PUFFS = [
  { x: 0.8, y: 1.5, z: 2.2, size: 2.4, speed: 0.07, phase: 0 },
  { x: -0.9, y: 1.2, z: 2.6, size: 2.8, speed: 0.05, phase: 2 },
  { x: 0.1, y: 1.9, z: 1.6, size: 2.2, speed: 0.06, phase: 4 },
  { x: -1.6, y: 1.7, z: 3.2, size: 2.0, speed: 0.08, phase: 1 },
  { x: 1.7, y: 1.1, z: 3.0, size: 2.0, speed: 0.06, phase: 3 },
  { x: 0, y: 0.9, z: 3.3, size: 2.6, speed: 0.04, phase: 5 },
];

function Haze({ texture }) {
  const mesh = useRef(null);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    PUFFS.forEach((puff, index) => {
      placer.position.set(
        puff.x + Math.sin(time * puff.speed + puff.phase) * 0.6,
        puff.y + Math.sin(time * puff.speed * 0.7 + puff.phase) * 0.15,
        puff.z
      );
      placer.rotation.set(0, 0, time * 0.03 + puff.phase);
      placer.scale.set(puff.size, puff.size * 0.6, 1);
      placer.updateMatrix();
      mesh.current.setMatrixAt(index, placer.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PUFFS.length]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} color="#D9A878" transparent opacity={0.13} depthWrite={false} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

// ---------------------------------------------------------------------------------------------
// Darts: someone off to the right throws three, they thud into the board, then get pulled out.

const DART_ROUND = 6.5;
const DART_FLIGHT = 0.3;
const PULL_OUT_AT = 5.6;
const THROWS = [
  { at: 0.6, hit: [0.02, 0.05] },
  { at: 1.6, hit: [-0.07, -0.01] },
  { at: 2.6, hit: [0.03, -0.1] },
];
const THROWN_FROM = new THREE.Vector3(-2.4, 1.35, 0.4);
// Just in front of the board's black surround.
const BOARD_FACE_Z = DARTBOARD.z - 0.025;

function dartShape() {
  // Built pointing along +z, so lookAt() aims the point at the board.
  return mergeParts([
    { geometry: cylinder(0.002, 0.006, 0.05, 4), position: [0, 0, 0.075], rotation: [Math.PI / 2, 0, 0], color: '#D8D8D8' },
    { geometry: cylinder(0.009, 0.009, 0.06, 6), position: [0, 0, 0.025], rotation: [Math.PI / 2, 0, 0], color: '#6E6A62' },
    { geometry: cylinder(0.004, 0.004, 0.05, 4), position: [0, 0, -0.03], rotation: [Math.PI / 2, 0, 0], color: '#1A1A1A' },
    { geometry: box(0.05, 0.003, 0.045), position: [0, 0, -0.06], color: '#C8202A' },
    { geometry: box(0.003, 0.05, 0.045), position: [0, 0, -0.06], color: '#F2F2F2' },
  ]);
}

function Darts() {
  const darts = [useRef(null), useRef(null), useRef(null)];
  const board = useRef(null);
  const shape = useMemo(() => dartShape(), []);
  const boardTexture = useMemo(() => dartboardTexture(), []);
  const targets = useMemo(
    () => THROWS.map(({ hit }) => new THREE.Vector3(DARTBOARD.x + hit[0], DARTBOARD.y + hit[1], BOARD_FACE_Z)),
    []
  );

  useFrame(({ clock }) => {
    const roundTime = clock.elapsedTime % DART_ROUND;
    let thud = 0;
    THROWS.forEach((dartThrow, index) => {
      const dart = darts[index].current;
      const since = roundTime - dartThrow.at;
      dart.visible = since > 0 && roundTime < PULL_OUT_AT;
      if (!dart.visible) return;
      const target = targets[index];
      if (since < DART_FLIGHT) {
        // In flight: along a shallow arc, spinning as it goes.
        const progress = since / DART_FLIGHT;
        dart.position.lerpVectors(THROWN_FROM, target, progress);
        dart.position.y += Math.sin(Math.PI * progress) * 0.16;
        dart.lookAt(target);
        dart.rotateZ(since * 40);
      } else {
        // Stuck in the board, quivering for a moment after the thud.
        const stuck = since - DART_FLIGHT;
        dart.position.copy(THROWN_FROM).sub(target).setLength(0.07).add(target);
        dart.lookAt(target);
        dart.rotateX(Math.sin(stuck * 45) * Math.exp(-stuck * 7) * 0.2);
        thud += Math.exp(-stuck * 12) * Math.sin(stuck * 50);
      }
    });
    board.current.position.z = BOARD_FACE_Z + thud * 0.006;
  });

  return (
    <group>
      <mesh ref={board} position={[DARTBOARD.x, DARTBOARD.y, BOARD_FACE_Z]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[DARTBOARD.radius, 20]} />
        {/* Lit by its own picture light, so it ignores the room's lights. */}
        <meshBasicMaterial map={boardTexture} color="#E0D2B8" />
      </mesh>
      {darts.map((dart, index) => (
        <mesh key={index} ref={dart} geometry={shape} visible={false}>
          <meshLambertMaterial vertexColors flatShading />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// A fruit machine in the corner: spinning reels and chasing lights.

const MACHINE_WIDTH = 0.56;
const MACHINE_FRONT = -0.225;
const REEL_ROUND = 7;
const BULB_COUNT = 12;

function machineShapes() {
  const body = mergeParts([
    { geometry: box(MACHINE_WIDTH, 1.55, 0.45), position: [0, 0.775, 0], color: '#3B1F73' },
    { geometry: box(0.03, 1.9, 0.47), position: [-MACHINE_WIDTH / 2, 0.95, 0], color: '#C8C8D0' },
    { geometry: box(0.03, 1.9, 0.47), position: [MACHINE_WIDTH / 2, 0.95, 0], color: '#C8C8D0' },
    { geometry: box(0.48, 0.3, 0.02), position: [0, 1.15, MACHINE_FRONT - 0.01], color: '#121016' },
    { geometry: box(0.52, 0.05, 0.16), position: [0, 0.94, MACHINE_FRONT - 0.06], rotation: [0.4, 0, 0], color: '#1E1A26' },
    { geometry: box(0.3, 0.08, 0.08), position: [0, 0.35, MACHINE_FRONT - 0.03], color: '#C8C8D0' },
  ]);
  // The light box on top, with WIN in yellow, and the glowing buttons.
  const { pixels, columns } = pixelWords('WIN');
  const cell = 0.028;
  const glow = mergeParts([
    { geometry: box(MACHINE_WIDTH - 0.02, 0.3, 0.43), position: [0, 1.71, 0], color: '#C8282E' },
    ...pixels.map(([column, row]) => ({
      geometry: box(cell * 0.9, cell * 0.9, 0.01),
      position: [-(column - (columns - 1) / 2) * cell, 1.8 - row * cell, MACHINE_FRONT - 0.003],
      color: '#FFE45A',
    })),
    ...['#FF3B30', '#FFD60A', '#34C759', '#0A84FF'].map((color, index) => ({
      geometry: box(0.06, 0.02, 0.04),
      position: [-0.18 + index * 0.12, 0.965, MACHINE_FRONT - 0.09],
      rotation: [0.4, 0, 0],
      color,
    })),
  ]);
  return { body, glow };
}

function FruitMachine({ glowTexture, grain }) {
  const reels = [useRef(null), useRef(null), useRef(null)];
  const bulbs = useRef(null);
  const glow = useRef(null);
  const shapes = useMemo(() => machineShapes(), []);
  const reelTextures = useMemo(() => {
    const first = reelTexture();
    return [first, first.clone(), first.clone()].map((texture) => {
      texture.needsUpdate = true;
      return texture;
    });
  }, []);
  const bulbSpots = useMemo(
    () =>
      Array.from({ length: BULB_COUNT }, (_, index) => {
        const across = (index % (BULB_COUNT / 2)) / (BULB_COUNT / 2 - 1) - 0.5;
        return [across * (MACHINE_WIDTH - 0.06), index < BULB_COUNT / 2 ? 1.85 : 1.58];
      }),
    []
  );
  const on = useMemo(() => new THREE.Color('#FFF3A0'), []);
  const off = useMemo(() => new THREE.Color('#5A2A10'), []);

  useLayoutEffect(() => {
    bulbSpots.forEach(([x, y], index) => {
      placer.position.set(x, y, MACHINE_FRONT - 0.01);
      placer.rotation.set(0, 0, 0);
      placer.scale.setScalar(1);
      placer.updateMatrix();
      bulbs.current.setMatrixAt(index, placer.matrix);
      bulbs.current.setColorAt(index, off);
    });
    bulbs.current.instanceMatrix.needsUpdate = true;
  }, [bulbSpots, off]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const round = Math.floor(time / REEL_ROUND);
    const roundTime = time % REEL_ROUND;
    reelTextures.forEach((texture, index) => {
      // Spin, then clunk to a stop one after the other on a symbol picked for this round.
      const stopsAt = 1.4 + index * 0.5;
      if (roundTime < stopsAt) texture.offset.y = (time * 2.6 + index * 0.37) % 1;
      else texture.offset.y = ((round * 7 + index * 3) % 4) / 4;
    });
    // Chasing lights: every third bulb is lit, and the pattern runs round.
    const chase = Math.floor(time * 7);
    bulbSpots.forEach((_, index) => {
      bulbs.current.setColorAt(index, (index + chase) % 3 === 0 ? on : off);
    });
    bulbs.current.instanceColor.needsUpdate = true;
    glow.current.material.opacity = 0.32 + Math.sin(time * 5) * 0.06;
  });

  return (
    <group position={[-1.86, FLOOR_Y, 3.5]} rotation={[0, -0.26, 0]}>
      <mesh geometry={shapes.body}>
        <meshLambertMaterial vertexColors flatShading map={grain} />
      </mesh>
      <mesh geometry={shapes.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
      {reelTextures.map((texture, index) => (
        <mesh key={index} ref={reels[index]} position={[(index - 1) * 0.145, 1.15, MACHINE_FRONT - 0.022]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.13, 0.24]} />
          <meshBasicMaterial map={texture} />
        </mesh>
      ))}
      <instancedMesh ref={bulbs} args={[undefined, undefined, BULB_COUNT]}>
        <icosahedronGeometry args={[0.018, 0]} />
        <meshBasicMaterial />
      </instancedMesh>
      <Glow glowRef={glow} texture={glowTexture} color="#FF6040" size={1.2} opacity={0.32} position={[0, 1.5, MACHINE_FRONT - 0.15]} />
      <SleepingCat />
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// The pub cat, asleep on top of the warm fruit machine, breathing slowly with its tail swishing
// down the side. Its origin is the middle of the machine's roof.

function SleepingCat() {
  const breathing = useRef(null);
  const tail = useRef(null);
  const shapes = useMemo(() => {
    const ginger = '#D9822B';
    const pale = '#F2D2A4';
    return {
      body: mergeParts([
        { geometry: ball(0.1), position: [0, 0.06, 0], scale: [1.45, 0.65, 1], color: ginger },
        { geometry: ball(0.07), position: [-0.04, 0.05, -0.07], scale: [1.2, 0.6, 0.6], color: pale },
        { geometry: ball(0.06), position: [-0.13, 0.07, -0.06], color: ginger },
        { geometry: ball(0.03), position: [-0.17, 0.05, -0.09], color: pale },
        { geometry: new THREE.ConeGeometry(0.022, 0.05, 4), position: [-0.12, 0.13, -0.03], rotation: [0, 0, 0.3], color: ginger },
        { geometry: new THREE.ConeGeometry(0.022, 0.05, 4), position: [-0.15, 0.13, -0.09], rotation: [0, 0, 0.3], color: ginger },
        // Darker stripes over its back.
        ...[-0.06, 0, 0.06].map((x) => ({ geometry: box(0.025, 0.02, 0.16), position: [x, 0.115, 0], color: '#A85A1A' })),
      ]),
      tail: mergeParts([
        { geometry: cylinder(0.016, 0.02, 0.22, 5), position: [0, -0.11, 0], color: ginger },
        { geometry: ball(0.018), position: [0, -0.22, 0], color: '#A85A1A' },
      ]),
    };
  }, []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    breathing.current.scale.y = 1 + Math.sin(time * 1.6) * 0.05;
    // A lazy swish now and then, and a little twitch in between.
    const swish = Math.max(0, Math.sin(time * 0.45)) ** 3;
    tail.current.rotation.z = Math.sin(time * 2.2) * 0.35 * swish + Math.sin(time * 9) * 0.03;
  });

  return (
    <group position={[0.02, 1.86, 0.02]} rotation={[0, 0.4, 0]} scale={1.4}>
      <group ref={breathing}>
        <mesh geometry={shapes.body}>
          <meshLambertMaterial vertexColors flatShading />
        </mesh>
      </group>
      <group ref={tail} position={[0.15, 0.04, 0.05]}>
        <mesh geometry={shapes.tail}>
          <meshLambertMaterial vertexColors flatShading />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Dust drifting slowly through the light under the two lamps.

const MOTE_COUNT = 30;

function DustMotes({ lamps }) {
  const mesh = useRef(null);
  const motes = useMemo(
    () =>
      Array.from({ length: MOTE_COUNT }, (_, index) => {
        const lamp = lamps[index % lamps.length];
        const angle = index * 2.4;
        const spread = 0.1 + ((index * 37) % 10) * 0.035;
        return {
          x: lamp.x + Math.cos(angle) * spread,
          z: lamp.z + Math.sin(angle) * spread,
          start: ((index * 53) % 100) / 100,
          speed: 0.012 + ((index * 17) % 7) * 0.003,
        };
      }),
    [lamps]
  );

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    motes.forEach((mote, index) => {
      // Each speck sinks slowly through the beam, wandering side to side.
      const fall = (mote.start + time * mote.speed) % 1;
      placer.position.set(
        mote.x + Math.sin(time * 0.4 + index) * 0.05,
        1.35 - fall * 1.0,
        mote.z + Math.cos(time * 0.3 + index * 2) * 0.05
      );
      const twinkle = 0.6 + 0.4 * Math.sin(time * 2 + index * 3);
      placer.rotation.set(0, 0, 0);
      placer.scale.setScalar(twinkle * Math.sin(Math.PI * fall));
      placer.updateMatrix();
      mesh.current.setMatrixAt(index, placer.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MOTE_COUNT]} frustumCulled={false}>
      <octahedronGeometry args={[0.006, 0]} />
      <meshBasicMaterial color="#FFE2A8" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  );
}

// ---------------------------------------------------------------------------------------------
// Behind the bar, an unseen barman pulls a pint: the pump handle rocks and the glass fills.

const PULL_ROUND = 8;
const PULLS = [0.8, 1.9, 3.0];
const PULL_TIME = 0.9;
const SERVED_AT = 6.2;
const PULLED_PUMP_X = -0.62;

function PintBeingPulled() {
  const handle = useRef(null);
  const beer = useRef(null);
  const glass = useRef(null);
  const shapes = useMemo(
    () => ({
      handle: mergeParts([
        { geometry: cylinder(0.018, 0.026, 0.3, 6), position: [0, 0.15, 0], color: '#2A1209' },
        { geometry: ball(0.03), position: [0, 0.31, 0], color: '#2A1209' },
        { geometry: box(0.08, 0.1, 0.012), position: [0, 0.17, -0.03], color: '#2F7A45' },
      ]),
      base: mergeParts([
        { geometry: cylinder(0.035, 0.045, 0.1, 6), position: [0, 0.05, 0], color: '#C9973E' },
        { geometry: cylinder(0.01, 0.01, 0.1, 4), position: [0, 0.08, -0.06], rotation: [0.9, 0, 0], color: '#C9973E' },
      ]),
      beer: pintGeometry(BEERS.bitter, 1),
      glass: new THREE.CylinderGeometry(0.062, 0.05, 0.2, 8, 1, true).translate(0, 0.1, 0),
    }),
    []
  );

  useFrame(({ clock }) => {
    const roundTime = clock.elapsedTime % PULL_ROUND;
    let pull = 0;
    let filled = 0;
    PULLS.forEach((startsAt) => {
      const progress = (roundTime - startsAt) / PULL_TIME;
      if (progress > 0 && progress < 1) pull = Math.sin(Math.PI * progress);
      filled += Math.min(Math.max(progress, 0), 1) / PULLS.length;
    });
    handle.current.rotation.x = pull * 0.7;
    const served = roundTime > SERVED_AT || roundTime < PULLS[0] - 0.3;
    glass.current.visible = !served;
    beer.current.visible = !served && filled > 0.02;
    beer.current.scale.y = Math.max(filled, 0.02);
  });

  return (
    <group position={[PULLED_PUMP_X, BAR_TOP, PUMP_Z]}>
      <mesh geometry={shapes.base}>
        <meshLambertMaterial vertexColors flatShading />
      </mesh>
      <group ref={handle} position={[0, 0.1, 0]}>
        <mesh geometry={shapes.handle}>
          <meshLambertMaterial vertexColors flatShading />
        </mesh>
      </group>
      <group position={[0, 0.012, -0.13]}>
        <mesh ref={beer} geometry={shapes.beer}>
          <meshLambertMaterial vertexColors flatShading />
        </mesh>
        <mesh ref={glass} geometry={shapes.glass}>
          <meshLambertMaterial color="#DCEFF2" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// The last-orders bell, which gets a good ring when your chips land.

function Bell({ motion }) {
  const swing = useRef(null);
  const shape = useMemo(
    () =>
      mergeParts([
        { geometry: cylinder(0.006, 0.006, 0.06, 4), position: [0, -0.03, 0], color: '#3A2A1A' },
        { geometry: cylinder(0.025, 0.065, 0.09, 8), position: [0, -0.1, 0], color: '#D8A43E' },
        { geometry: ball(0.018), position: [0, -0.155, 0], color: '#8A6420' },
      ]),
    []
  );

  useFrame(({ clock }) => {
    const sinceLanding = motion.current.time - motion.current.hopAt;
    const ring = sinceLanding > 0 && sinceLanding < 4 ? Math.sin(sinceLanding * 13) * 0.6 * Math.exp(-sinceLanding * 1.3) : 0;
    swing.current.rotation.x = ring + Math.sin(clock.elapsedTime * 1.1) * 0.02;
  });

  return (
    <group ref={swing} position={[0.72, 1.76, BACK_WALL - 0.34]}>
      <mesh geometry={shape}>
        <meshLambertMaterial vertexColors flatShading />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------

const LAMPS = [
  { x: 0.62, z: 0.3, phase: 0 },
  { x: -0.62, z: 0.3, phase: 2.2 },
];

export default function PubLife({ motion, glowTexture }) {
  const grain = useMemo(() => grainTexture({ size: 64, scale: 8, shade: 0.25, seed: 5 }), []);
  return (
    <>
      <Fire glowTexture={glowTexture} />
      {LAMPS.map((lamp) => (
        <PendantLamp key={lamp.x} {...lamp} glowTexture={glowTexture} />
      ))}
      <DustMotes lamps={LAMPS} />
      <Haze texture={glowTexture} />
      <Darts />
      <FruitMachine glowTexture={glowTexture} grain={grain} />
      <PintBeingPulled />
      <Bell motion={motion} />
    </>
  );
}
