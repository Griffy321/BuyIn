import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FLOOR_Y, useFrame } from '../kit';
import { randomAt } from './alleyParts';
import { LETTER_COLUMNS, wordPixels } from './alleyLetters';
import { WALL_X } from './AlleyStreet';

// Everything in the alley that moves or glows: the swinging bulb, the neon signs, the fire in
// the oil drum, rain, ripples in the puddles, steam and smoke, and a rat.

// How long ago your last chips landed, or a negative number if they haven't yet.
function timeSinceLanding(motion) {
  return motion.current.time - motion.current.hopAt;
}

// ---------------------------------------------------------------------------------------------
// The bare bulb hanging over the table on a wire. It sways in the wind, so its light moves over
// everything, and it jolts and stutters when your chips slam down.

const BULB_PIVOT = [0, 2.78, 0.82];
const WIRE_LENGTH = 1.0;
const BULB_BRIGHTNESS = 7;
const BULB_COLOUR = new THREE.Color('#FFD08A');

export function SwingingBulb({ motion, textures }) {
  const pivot = useRef(null);
  const light = useRef(null);
  const bulb = useRef(null);
  const glow = useRef(null);
  const beam = useRef(null);
  const bulbPosition = useMemo(() => new THREE.Vector3(), []);
  const swing = useMemo(() => new THREE.Euler(), []);

  useFrame(({ clock, camera }) => {
    const time = clock.elapsedTime;
    const sinceLanding = timeSinceLanding(motion);
    // The jolt is a big swing that dies away over a few seconds.
    const jolt = sinceLanding > 0 ? Math.exp(-sinceLanding * 0.8) * 0.38 : 0;
    const swingSideways = Math.sin(time * 1.6) * 0.09 + Math.sin(sinceLanding * 3.3) * jolt;
    const swingForwards = Math.sin(time * 1.1 + 1) * 0.05 + Math.sin(sinceLanding * 2.6 + 0.5) * jolt * 0.4;
    pivot.current.rotation.set(swingForwards, 0, swingSideways);

    // Where the bulb ends up, for the light and its glow, which live outside the swinging group.
    swing.set(swingForwards, 0, swingSideways);
    bulbPosition.set(0, -WIRE_LENGTH, 0).applyEuler(swing).add(pivot.current.position);
    light.current.position.copy(bulbPosition);
    glow.current.position.copy(bulbPosition);
    glow.current.quaternion.copy(camera.quaternion);

    // Stutters just after the jolt, and very occasionally all by itself.
    const stutterFrame = Math.floor(time * 24);
    const stuttering = (sinceLanding > 0 && sinceLanding < 0.6) || randomAt(Math.floor(time * 2)) > 0.97;
    const brightness = stuttering && randomAt(stutterFrame) > 0.45 ? 0.25 : 0.94 + randomAt(stutterFrame) * 0.06;
    light.current.intensity = BULB_BRIGHTNESS * brightness;
    bulb.current.color.copy(BULB_COLOUR).multiplyScalar(0.4 + brightness * 0.6);
    glow.current.material.opacity = 0.55 * brightness;
    beam.current.opacity = 0.07 * brightness;
  });

  return (
    <group>
      <group ref={pivot} position={BULB_PIVOT}>
        <mesh position={[0, -WIRE_LENGTH / 2, 0]}>
          <cylinderGeometry args={[0.006, 0.006, WIRE_LENGTH, 4]} />
          <meshBasicMaterial color="#0A0A0A" />
        </mesh>
        <mesh position={[0, -WIRE_LENGTH + 0.07, 0]}>
          <cylinderGeometry args={[0.025, 0.03, 0.07, 6]} />
          <meshLambertMaterial color="#2A2A2A" flatShading />
        </mesh>
        <mesh position={[0, -WIRE_LENGTH, 0]}>
          <icosahedronGeometry args={[0.05, 1]} />
          <meshBasicMaterial ref={bulb} color={BULB_COLOUR} fog={false} />
        </mesh>
        {/* A faint cone of light through the smoky air, swinging with the bulb. */}
        <mesh position={[0, -WIRE_LENGTH - 0.85, 0]}>
          <coneGeometry args={[0.95, 1.7, 10, 1, true]} />
          <meshBasicMaterial
            ref={beam}
            color="#FFC98A"
            transparent
            opacity={0.07}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
      <mesh ref={glow} scale={0.75}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={textures.glow}
          color="#FFC27A"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </mesh>
      <pointLight ref={light} color="#FFC27A" intensity={BULB_BRIGHTNESS} distance={7} decay={1.4} />
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// A neon sign: tubes drawn as little glowing boxes in pixel letters, a glow behind them and a
// pink smear reflected in the wet ground. One letter is on the blink.

function PixelTubes({ pixels, cell, columns, rows, meshRef, color }) {
  const geometry = useMemo(() => new THREE.BoxGeometry(cell * 0.82, cell * 0.82, cell * 0.4), [cell]);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    pixels.forEach(([column, row], index) => {
      // You look along +z, so columns run towards -x to read left to right.
      matrix.makeTranslation(-(column - (columns - 1) / 2) * cell, -(row - (rows - 1) / 2) * cell, 0);
      meshRef.current.setMatrixAt(index, matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [pixels, cell, columns, rows, meshRef]);

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, pixels.length]}>
      <meshBasicMaterial color={color} fog={false} />
    </instancedMesh>
  );
}

export function NeonSign({
  word,
  stacked = false,
  cell = 0.05,
  position,
  color,
  brokenLetter = -1,
  bracketSide = 1,
  bracketLength = 0.3,
  floorGlow,
  withLight = false,
  seed = 0,
  textures,
}) {
  const steady = useRef(null);
  const broken = useRef(null);
  const glow = useRef(null);
  const puddle = useRef(null);
  const light = useRef(null);
  const base = useMemo(() => new THREE.Color(color), [color]);

  const layout = useMemo(() => {
    const letters = wordPixels(word, { stacked });
    const all = letters.flat();
    const columns = Math.max(...all.map(([column]) => column)) + 1;
    const rows = Math.max(...all.map(([, row]) => row)) + 1;
    return {
      steady: letters.filter((_, index) => index !== brokenLetter).flat(),
      broken: letters[brokenLetter] ?? [],
      columns: Math.max(columns, LETTER_COLUMNS),
      rows,
    };
  }, [word, stacked, brokenLetter]);

  const width = layout.columns * cell;
  const height = layout.rows * cell;

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const fastFrame = Math.floor(time * 20);
    // Every couple of seconds the broken letter may start sputtering.
    const troubled = randomAt(Math.floor(time * 0.6) + seed) > 0.5;
    const brokenOn = troubled ? randomAt(fastFrame + seed) > 0.55 : true;
    const buzz = 0.9 + randomAt(fastFrame * 1.7 + seed) * 0.1;
    // And rarely the whole sign dips, as if the power wobbled.
    const dip = randomAt(Math.floor(time * 8) + seed * 3) > 0.97 ? 0.35 : 1;
    const level = buzz * dip;
    steady.current.material.color.copy(base).multiplyScalar(level);
    if (broken.current) broken.current.material.color.copy(base).multiplyScalar(brokenOn ? level : 0.12);
    glow.current.opacity = 0.4 * level * (brokenOn ? 1 : 0.8);
    if (puddle.current) puddle.current.opacity = 0.5 * level * (brokenOn ? 1 : 0.8);
    if (light.current) light.current.intensity = 4.5 * level * (brokenOn ? 1 : 0.75);
  });

  return (
    <group>
      <group position={position}>
        {/* The dark box the tubes are mounted on, and its brackets to the wall. */}
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[width + cell * 2, height + cell * 2, 0.06]} />
          <meshLambertMaterial color="#1A1418" flatShading />
        </mesh>
        {[height / 2 - cell, -height / 2 + cell].map((y) => (
          <mesh key={y} position={[bracketSide * (width / 2 + cell + bracketLength / 2), y, 0.05]}>
            <boxGeometry args={[bracketLength, 0.03, 0.03]} />
            <meshLambertMaterial color="#2A2A2E" />
          </mesh>
        ))}
        <PixelTubes pixels={layout.steady} cell={cell} columns={layout.columns} rows={layout.rows} meshRef={steady} color={color} />
        {layout.broken.length > 0 ? (
          <PixelTubes pixels={layout.broken} cell={cell} columns={layout.columns} rows={layout.rows} meshRef={broken} color={color} />
        ) : null}
        <mesh position={[0, 0, -0.03]} scale={[width * 2.6 + 0.6, height * 1.4 + 0.6, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            ref={glow}
            map={textures.glow}
            color={color}
            transparent
            opacity={0.4}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
        {withLight ? (
          <pointLight ref={light} position={[0, 0, -0.4]} color={color} intensity={4.5} distance={5.5} decay={1.3} />
        ) : null}
      </group>
      {floorGlow ? (
        <mesh position={[floorGlow[0], FLOOR_Y + 0.012, floorGlow[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 3.2, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            ref={puddle}
            map={textures.glow}
            color={color}
            transparent
            opacity={0.5}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ) : null}
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// The oil drum with a fire roaring in it: flickering flames, sparks rising and a warm light.

export const DRUM_POSITION = [-1.42, FLOOR_Y, 2.95];
const DRUM_HEIGHT = 0.88;
const FLAMES = [
  { x: 0, z: 0, height: 0.5, width: 0.17, color: '#FF6A14' },
  { x: 0.08, z: 0.05, height: 0.36, width: 0.12, color: '#FFB030' },
  { x: -0.09, z: -0.03, height: 0.4, width: 0.12, color: '#FF8A1E' },
  { x: 0.02, z: -0.08, height: 0.28, width: 0.1, color: '#FFD46A' },
];
const SPARK_COUNT = 14;

export function BurningDrum({ textures }) {
  const flames = useRef([]);
  const sparks = useRef(null);
  const light = useRef(null);
  const glow = useRef(null);
  const matrix = useMemo(() => new THREE.Matrix4(), []);

  useFrame(({ clock, camera }) => {
    const time = clock.elapsedTime;
    flames.current.forEach((flame, index) => {
      if (!flame) return;
      const lick = Math.sin(time * (9 + index * 2.3) + index) * 0.5 + Math.sin(time * 15.7 + index * 4) * 0.5;
      flame.scale.set(1 + lick * 0.08, 1 + lick * 0.3, 1 + lick * 0.08);
      flame.rotation.y = time * (1.5 + index * 0.4);
      flame.position.x = FLAMES[index].x + Math.sin(time * 6 + index) * 0.02;
    });
    // Sparks float up, drift and fade, then start again from the fire.
    for (let index = 0; index < SPARK_COUNT; index++) {
      const life = 1.4 + randomAt(index) * 0.8;
      const age = ((time + randomAt(index + 30) * life) % life) / life;
      const round = Math.floor((time + randomAt(index + 30) * life) / life);
      const drift = (randomAt(round * 7 + index) - 0.5) * 0.4;
      const size = 0.022 * (1 - age);
      matrix.makeScale(size, size, size);
      matrix.setPosition(drift * age + Math.sin(time * 3 + index) * 0.03, DRUM_HEIGHT + 0.1 + age * 1.3, drift * 0.5 * age);
      sparks.current.setMatrixAt(index, matrix);
    }
    sparks.current.instanceMatrix.needsUpdate = true;

    const flicker = 0.75 + Math.sin(time * 11) * 0.1 + Math.sin(time * 17.3) * 0.08 + randomAt(Math.floor(time * 15)) * 0.12;
    light.current.intensity = 5 * flicker;
    glow.current.material.opacity = 0.5 * flicker;
    glow.current.quaternion.copy(camera.quaternion);
  });

  return (
    <group position={DRUM_POSITION}>
      <mesh position={[0, DRUM_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[0.3, 0.3, DRUM_HEIGHT, 10, 1, true]} />
        <meshLambertMaterial color="#8A5A44" map={textures.rust} flatShading side={THREE.DoubleSide} />
      </mesh>
      {[0.28, 0.6].map((height) => (
        <mesh key={height} position={[0, height, 0]}>
          <cylinderGeometry args={[0.315, 0.315, 0.035, 10]} />
          <meshLambertMaterial color="#5A3A2E" map={textures.rust} flatShading />
        </mesh>
      ))}
      {/* Embers glowing in the top of the drum. */}
      <mesh position={[0, DRUM_HEIGHT - 0.08, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.02, 10]} />
        <meshBasicMaterial color="#C8380C" />
      </mesh>
      {FLAMES.map((flame, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            flames.current[index] = mesh;
          }}
          position={[flame.x, DRUM_HEIGHT - 0.06 + flame.height / 2, flame.z]}
        >
          <coneGeometry args={[flame.width, flame.height, 5]} />
          <meshBasicMaterial color={flame.color} fog={false} />
        </mesh>
      ))}
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARK_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#FFB04A" fog={false} />
      </instancedMesh>
      <mesh ref={glow} position={[0, DRUM_HEIGHT + 0.25, 0]} scale={1.9}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={textures.glow}
          color="#FF7A2A"
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </mesh>
      <pointLight ref={light} position={[0, DRUM_HEIGHT + 0.45, 0.1]} color="#FF8A3A" intensity={5} distance={5} decay={1.4} />
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Rain: streaks falling all down the alley, but not over the table, which is under the landing.

const RAIN_COUNT = 320;
const RAIN_TOP = 5.4;
const RAIN_FALL = RAIN_TOP - FLOOR_Y;
const RAIN_SPEED = 7.5;

function isOverTable(x, z) {
  return Math.abs(x) < 1.45 && z < 1.8;
}

export function Rain() {
  const mesh = useRef(null);
  const drops = useMemo(() => {
    const list = [];
    let seed = 0;
    while (list.length < RAIN_COUNT) {
      seed += 1;
      const x = (randomAt(seed) - 0.5) * WALL_X * 2;
      const z = -1.5 + randomAt(seed + 0.5) * 14;
      if (isOverTable(x, z)) continue;
      list.push({ x, z, offset: randomAt(seed + 0.25) * RAIN_FALL });
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    // Every streak leans a little with the wind. Only the height changes after this.
    const matrix = new THREE.Matrix4().makeRotationZ(0.1);
    drops.forEach((drop, index) => {
      matrix.setPosition(drop.x, RAIN_TOP, drop.z);
      mesh.current.setMatrixAt(index, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [drops]);

  useFrame(({ clock }) => {
    const fallen = clock.elapsedTime * RAIN_SPEED;
    const matrices = mesh.current.instanceMatrix.array;
    drops.forEach((drop, index) => {
      const height = RAIN_TOP - ((drop.offset + fallen) % RAIN_FALL);
      // Element 13 of a matrix is its y position; 12 is x, nudged as the streak leans.
      matrices[index * 16 + 13] = height;
      matrices[index * 16 + 12] = drop.x - (height - FLOOR_Y) * 0.1;
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, RAIN_COUNT]} frustumCulled={false}>
      <boxGeometry args={[0.01, 0.32, 0.01]} />
      <meshBasicMaterial color="#9DB6DA" transparent opacity={0.45} depthWrite={false} />
    </instancedMesh>
  );
}

// Little rings spreading where drops hit the puddles.
const RIPPLE_COUNT = 22;

export function Ripples() {
  const mesh = useRef(null);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const flat = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), []);
  const position = useMemo(() => new THREE.Vector3(), []);
  const scale = useMemo(() => new THREE.Vector3(), []);
  const tint = useMemo(() => new THREE.Color(), []);
  const base = useMemo(() => new THREE.Color('#7088AA'), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    for (let index = 0; index < RIPPLE_COUNT; index++) {
      const life = 0.8;
      const shifted = time + randomAt(index) * life;
      const age = (shifted % life) / life;
      const round = Math.floor(shifted / life);
      let x = (randomAt(round * 3 + index) - 0.5) * WALL_X * 1.9;
      const z = 1.5 + randomAt(round * 5 + index + 0.3) * 9;
      if (isOverTable(x, z)) x = Math.sign(x || 1) * 1.6;
      const size = 0.03 + age * 0.13;
      position.set(x, FLOOR_Y + 0.01, z);
      scale.set(size, size, size);
      matrix.compose(position, flat, scale);
      mesh.current.setMatrixAt(index, matrix);
      mesh.current.setColorAt(index, tint.copy(base).multiplyScalar(1 - age));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  });

  useLayoutEffect(() => {
    // Gives the mesh its colour list before the first draw.
    mesh.current.setColorAt(0, base);
  }, [base]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, RIPPLE_COUNT]} frustumCulled={false}>
      <ringGeometry args={[0.8, 1, 10]} />
      <meshBasicMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </instancedMesh>
  );
}

// ---------------------------------------------------------------------------------------------
// Steam and smoke: soft puffs that rise, swell and fade, always turned to face you. Every puff
// in the scene is one draw. Each emitter is
//   { position, count, life (seconds), rise (metres a second), spread, startSize, endSize, color, wind }

export function Puffs({ emitters, texture }) {
  const mesh = useRef(null);
  const total = emitters.reduce((sum, emitter) => sum + emitter.count, 0);
  const helpers = useMemo(
    () => ({
      matrix: new THREE.Matrix4(),
      position: new THREE.Vector3(),
      scale: new THREE.Vector3(),
      spin: new THREE.Quaternion(),
      facing: new THREE.Quaternion(),
      axis: new THREE.Vector3(0, 0, 1),
      tint: new THREE.Color(),
      colours: emitters.map((emitter) => new THREE.Color(emitter.color)),
    }),
    [emitters]
  );

  useLayoutEffect(() => {
    mesh.current.setColorAt(0, helpers.colours[0]);
  }, [helpers]);

  useFrame(({ clock, camera }) => {
    const time = clock.elapsedTime;
    const { matrix, position, scale, spin, facing, axis, tint, colours } = helpers;
    let index = 0;
    emitters.forEach((emitter, emitterIndex) => {
      for (let puff = 0; puff < emitter.count; puff++) {
        const shifted = time + (puff / emitter.count) * emitter.life;
        const age = (shifted % emitter.life) / emitter.life;
        const round = Math.floor(shifted / emitter.life);
        const seed = round * 17 + puff * 3 + emitterIndex * 101;
        const height = age * emitter.life * emitter.rise;
        position.set(
          emitter.position[0] + (randomAt(seed) - 0.5) * emitter.spread + (emitter.wind ?? 0) * height,
          emitter.position[1] + height,
          emitter.position[2] + (randomAt(seed + 1) - 0.5) * emitter.spread
        );
        const size = emitter.startSize + (emitter.endSize - emitter.startSize) * age;
        scale.set(size, size, size);
        spin.setFromAxisAngle(axis, randomAt(seed + 2) * 6 + age * (randomAt(seed + 3) - 0.5));
        facing.copy(camera.quaternion).multiply(spin);
        matrix.compose(position, facing, scale);
        mesh.current.setMatrixAt(index, matrix);
        // Fades in, then out. The puffs are added on as light, so darker means fainter.
        mesh.current.setColorAt(index, tint.copy(colours[emitterIndex]).multiplyScalar(Math.sin(Math.PI * age)));
        index += 1;
      }
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, total]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </instancedMesh>
  );
}

// ---------------------------------------------------------------------------------------------
// A rat that darts out from the bin bags, behind the dealer, stops to sniff, then bolts under the
// dumpster. The first run is a moment after your chips land; then it comes back every so often.

const RAT_FROM = new THREE.Vector3(1.25, FLOOR_Y, 6.3);
const RAT_TO = new THREE.Vector3(-1.15, FLOOR_Y, 5.0);
// How far along it stops: in the gap to the right of the dealer, where you can see the ground.
const RAT_PAUSE_AT = 0.8;
const RAT_EVERY = 11;
const RAT_RUN = 2.4;

export function Rat({ motion }) {
  const rat = useRef(null);
  const heading = Math.atan2(RAT_TO.x - RAT_FROM.x, RAT_TO.z - RAT_FROM.z);

  useFrame(({ clock }) => {
    const sinceLanding = timeSinceLanding(motion) - 1.2;
    const along = sinceLanding > 0 ? sinceLanding % RAT_EVERY : -1;
    const running = along >= 0 && along < RAT_RUN;
    rat.current.visible = running;
    if (!running) return;
    // Scurry most of the way, freeze and sniff, then bolt the rest.
    let progress;
    if (along < 0.5) progress = (along / 0.5) * RAT_PAUSE_AT;
    else if (along < 1.2) progress = RAT_PAUSE_AT;
    else progress = RAT_PAUSE_AT + ((along - 1.2) / (RAT_RUN - 1.2)) * (1 - RAT_PAUSE_AT);
    rat.current.position.lerpVectors(RAT_FROM, RAT_TO, progress);
    const paused = along >= 0.5 && along < 1.2;
    rat.current.position.y += paused ? 0 : Math.abs(Math.sin(clock.elapsedTime * 30)) * 0.02;
    rat.current.rotation.set(paused ? Math.sin(clock.elapsedTime * 25) * 0.08 : 0, heading, 0);
  });

  return (
    // A big alley rat, so you can spot it from the table.
    <group ref={rat} visible={false} scale={1.7}>
      <mesh position={[0, 0.05, 0]} scale={[0.07, 0.055, 0.13]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#857A74" flatShading />
      </mesh>
      <mesh position={[0, 0.05, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.035, 0.08, 5]} />
        <meshLambertMaterial color="#4A4444" flatShading />
      </mesh>
      {/* Beady eyes catching the light. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.022, 0.07, 0.13]}>
          <boxGeometry args={[0.012, 0.012, 0.012]} />
          <meshBasicMaterial color="#FF3A2A" fog={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.03, -0.2]} rotation={[-Math.PI / 2 + 0.25, 0, 0]}>
        <cylinderGeometry args={[0.004, 0.009, 0.16, 4]} />
        <meshLambertMaterial color="#B88A84" />
      </mesh>
    </group>
  );
}
