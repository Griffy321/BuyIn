import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FLOOR_Y, puffTexture, useFrame, woodTexture } from '../kit';
import {
  carpetTexture,
  cofferTexture,
  decoTexture,
  makeRandom,
  marbleTexture,
  mergeParts,
  part,
  velvetTexture,
} from './build';

// The high-roller room itself: a gold-patterned back wall with a curtained archway onto the
// glittering casino floor, marble columns, wall sconces and drifting golden dust.

export const WALL_Z = 4.6;
const ARCH_HALF = 0.82;
const ARCH_SPRING = 1.55;
const GOLD = '#C99A43';
const CEILING_Y = 4.2;

// The outline of the archway, from the bottom of one side, over the top, down the other.
function archPoints(halfWidth, springHeight, bottom, steps = 18) {
  const points = [new THREE.Vector2(-halfWidth, bottom), new THREE.Vector2(-halfWidth, springHeight)];
  for (let step = 1; step < steps; step++) {
    const angle = Math.PI - (Math.PI * step) / steps;
    points.push(new THREE.Vector2(Math.cos(angle) * halfWidth, springHeight + Math.sin(angle) * halfWidth));
  }
  points.push(new THREE.Vector2(halfWidth, springHeight), new THREE.Vector2(halfWidth, bottom));
  return points;
}

// Spots spaced evenly along the arch's edge, for the marquee bulbs.
function archBulbSpots(halfWidth, springHeight, bottom, spacing) {
  const spots = [];
  const side = springHeight - bottom;
  const arc = Math.PI * halfWidth;
  const total = side * 2 + arc;
  const count = Math.round(total / spacing);
  for (let bulb = 0; bulb <= count; bulb++) {
    const along = (bulb / count) * total;
    if (along < side) spots.push([-halfWidth, bottom + along]);
    else if (along < side + arc) {
      const angle = Math.PI - ((along - side) / arc) * Math.PI;
      spots.push([Math.cos(angle) * halfWidth, springHeight + Math.sin(angle) * halfWidth]);
    } else spots.push([halfWidth, bottom + (total - along)]);
  }
  return spots;
}

// A dark coffered ceiling, which you see as the camera swoops in from above.
function Ceiling() {
  const coffers = useMemo(() => cofferTexture({ repeat: [14 / 0.8, 9 / 0.8] }), []);
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, CEILING_Y, 0.1]}>
      <planeGeometry args={[14, 9]} />
      <meshLambertMaterial color="#FFFFFF" map={coffers} emissive="#140508" />
    </mesh>
  );
}

function Floor() {
  const carpet = useMemo(() => carpetTexture({ repeat: [10, 10] }), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 2]}>
      <planeGeometry args={[18, 18]} />
      <meshLambertMaterial color="#8A6A6A" map={carpet} />
    </mesh>
  );
}

// The back wall: deco wallpaper above dark wood panelling, with the arch cut through it.
function BackWall() {
  const pieces = useMemo(() => {
    const outline = new THREE.Shape([
      new THREE.Vector2(-7, FLOOR_Y),
      new THREE.Vector2(7, FLOOR_Y),
      new THREE.Vector2(7, CEILING_Y),
      new THREE.Vector2(-7, CEILING_Y),
    ]);
    outline.holes.push(new THREE.Path(archPoints(ARCH_HALF, ARCH_SPRING, FLOOR_Y + 0.02).reverse()));
    const wall = new THREE.ShapeGeometry(outline);

    // The archway's gold surround, standing a little proud of the wall.
    // It's a U shape: up and over the outside edge, then back along the inside edge.
    const surround = new THREE.Shape([
      ...archPoints(ARCH_HALF + 0.11, ARCH_SPRING, FLOOR_Y),
      ...archPoints(ARCH_HALF, ARCH_SPRING, FLOOR_Y).reverse(),
    ]);
    const trim = new THREE.ExtrudeGeometry(surround, {
      depth: 0.06,
      bevelEnabled: false,
      curveSegments: 4,
    });

    // Wood panelling below a gold rail, either side of the arch, and a gold cornice up top.
    const panelWidth = 7 - ARCH_HALF - 0.11;
    const panelX = ARCH_HALF + 0.11 + panelWidth / 2;
    const wood = mergeParts([
      part(new THREE.BoxGeometry(panelWidth, 1.05, 0.04), {
        color: '#3B1710',
        position: [panelX, FLOOR_Y + 0.525, 0],
      }),
      part(new THREE.BoxGeometry(panelWidth, 1.05, 0.04), {
        color: '#3B1710',
        position: [-panelX, FLOOR_Y + 0.525, 0],
      }),
    ]);
    const goldTrim = mergeParts([
      part(new THREE.BoxGeometry(panelWidth, 0.05, 0.07), {
        color: GOLD,
        position: [panelX, FLOOR_Y + 1.07, 0],
      }),
      part(new THREE.BoxGeometry(panelWidth, 0.05, 0.07), {
        color: GOLD,
        position: [-panelX, FLOOR_Y + 1.07, 0],
      }),
      part(new THREE.BoxGeometry(14, 0.12, 0.1), {
        color: GOLD,
        position: [0, 3.05, 0],
      }),
      part(new THREE.BoxGeometry(14, 0.04, 0.12), {
        color: '#E2BC68',
        position: [0, 2.96, 0],
      }),
      part(trim, { color: GOLD }),
    ]);
    return { wall, wood, goldTrim };
  }, []);

  const textures = useMemo(
    () => ({
      deco: decoTexture({ size: 128, repeat: [2.2, 2.2] }),
      wood: woodTexture({ size: 128, rings: 14, shade: 0.45, repeat: [1, 1] }),
    }),
    [],
  );

  // The wall is built facing +z, so it's turned round to face you.
  return (
    <group position={[0, 0, WALL_Z]} rotation={[0, Math.PI, 0]}>
      <mesh geometry={pieces.wall}>
        <meshLambertMaterial color="#AE9E98" map={textures.deco} emissive="#12030A" />
      </mesh>
      <mesh geometry={pieces.wood} position={[0, 0, 0.03]}>
        <meshLambertMaterial vertexColors map={textures.wood} flatShading />
      </mesh>
      <mesh geometry={pieces.goldTrim} position={[0, 0, 0.04]}>
        <meshLambertMaterial vertexColors emissive="#2A1A04" flatShading />
      </mesh>
    </group>
  );
}

// A ring of marquee bulbs round the archway, with light chasing round it.
function ArchBulbs({ motion }) {
  const mesh = useRef(null);
  const spots = useMemo(() => archBulbSpots(ARCH_HALF + 0.055, ARCH_SPRING, FLOOR_Y + 0.9, 0.11), []);
  const colour = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    spots.forEach(([x, y], index) => {
      matrix.makeTranslation(x, y, WALL_Z - 0.11);
      mesh.current.setMatrixAt(index, matrix);
      mesh.current.setColorAt(index, colour.set('#000000'));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [spots, colour]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    // When your chips land, every bulb flashes together for a moment.
    const sinceHop = motion.current.time - motion.current.hopAt;
    const celebrate = sinceHop > 0 && sinceHop < 1.6;
    spots.forEach((_, index) => {
      let level;
      if (celebrate) level = Math.floor(sinceHop * 8) % 2 === 0 ? 1.4 : 0.3;
      else {
        const chase = (((index - time * 9) % 5) + 5) % 5;
        level = chase < 1.6 ? 1.25 : 0.32;
      }
      colour.setRGB(level, level * 0.78, level * 0.42);
      mesh.current.setColorAt(index, colour);
    });
    mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, spots.length]} frustumCulled={false}>
      <icosahedronGeometry args={[0.024, 0]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

const BOKEH_COLOURS = ['#FFB43A', '#FF7A2E', '#FFD98A', '#E0305A', '#C04BFF', '#FFE6B0', '#FF4A4A', '#47D1C4'];

// Through the arch: the main casino floor, out of focus, a field of soft glowing lights.
function CasinoFloorBeyond() {
  const mesh = useRef(null);
  const puff = useMemo(() => puffTexture({ size: 64, softness: 0.15, seed: 12 }), []);
  const lights = useMemo(() => {
    const random = makeRandom(303);
    return Array.from({ length: 56 }, (_, index) => ({
      x: (random() - 0.5) * 4.2,
      y: -0.4 + random() * 2.9,
      z: 6.2 + random() * 3,
      size: 0.14 + random() * 0.36,
      colour: new THREE.Color(BOKEH_COLOURS[index % BOKEH_COLOURS.length]),
      speed: 0.6 + random() * 2.4,
      phase: random() * Math.PI * 2,
      // Some lights blink like slot machines; the rest just breathe.
      blinks: random() < 0.35,
    }));
  }, []);
  const helpers = useMemo(() => ({ matrix: new THREE.Matrix4(), colour: new THREE.Color() }), []);

  useLayoutEffect(() => {
    lights.forEach((light, index) => {
      helpers.matrix.makeScale(light.size, light.size, light.size);
      helpers.matrix.setPosition(light.x, light.y, light.z);
      mesh.current.setMatrixAt(index, helpers.matrix);
      mesh.current.setColorAt(index, light.colour);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [lights, helpers]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    lights.forEach((light, index) => {
      const wave = Math.sin(time * light.speed + light.phase);
      const level = light.blinks ? (wave > 0.2 ? 0.95 : 0.25) : 0.5 + 0.35 * wave;
      helpers.colour.copy(light.colour).multiplyScalar(level);
      mesh.current.setColorAt(index, helpers.colour);
    });
    mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <mesh position={[0, 1, 9.6]}>
        <planeGeometry args={[10, 6]} />
        <meshBasicMaterial color="#1C0A10" fog={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.001, 7.2]}>
        <planeGeometry args={[6, 5]} />
        <meshBasicMaterial color="#2A0C14" fog={false} />
      </mesh>
      <instancedMesh ref={mesh} args={[undefined, undefined, lights.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={puff}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          fog={false}
        />
      </instancedMesh>
    </group>
  );
}

const COLUMN_SPOTS = [-2.75, -1.3, 1.3, 2.75];

// Marble columns with gilded bases and capitals, standing just in front of the wall.
function Columns() {
  const pieces = useMemo(() => {
    const marble = [];
    const gold = [];
    COLUMN_SPOTS.forEach((x) => {
      const z = WALL_Z - 0.25;
      marble.push(
        part(new THREE.CylinderGeometry(0.15, 0.17, 3.7, 8), {
          position: [x, FLOOR_Y + 0.25 + 1.85, z],
        }),
      );
      gold.push(
        part(new THREE.BoxGeometry(0.44, 0.16, 0.44), {
          color: '#3A1A12',
          position: [x, FLOOR_Y + 0.08, z],
        }),
        part(new THREE.CylinderGeometry(0.21, 0.23, 0.1, 8), {
          color: GOLD,
          position: [x, FLOOR_Y + 0.21, z],
        }),
        part(new THREE.CylinderGeometry(0.175, 0.175, 0.04, 8), {
          color: GOLD,
          position: [x, 0.95, z],
        }),
        part(new THREE.CylinderGeometry(0.24, 0.16, 0.16, 8), {
          color: GOLD,
          position: [x, 3.0, z],
        }),
        part(new THREE.BoxGeometry(0.5, 0.07, 0.5), {
          color: '#E2BC68',
          position: [x, 3.1, z],
        }),
      );
    });
    return { marble: mergeParts(marble), gold: mergeParts(gold) };
  }, []);
  const marbleMap = useMemo(() => marbleTexture({ size: 128, repeat: [1, 2] }), []);

  return (
    <group>
      <mesh geometry={pieces.marble}>
        <meshLambertMaterial vertexColors map={marbleMap} emissive="#1E1612" flatShading />
      </mesh>
      <mesh geometry={pieces.gold}>
        <meshLambertMaterial vertexColors emissive="#24160A" flatShading />
      </mesh>
    </group>
  );
}

// One velvet curtain, gathered in towards its outer edge at the tie-back. x runs from the outer
// edge (0) inwards, y from the floor up.
function curtainGeometry(width, height, folds, tieHeight) {
  const geometry = new THREE.PlaneGeometry(width, height, 14, 14);
  geometry.translate(width / 2, height / 2, 0);
  const positions = geometry.getAttribute('position');
  for (let vertex = 0; vertex < positions.count; vertex++) {
    const x = positions.getX(vertex);
    const y = positions.getY(vertex);
    const across = x / width;
    const gather = 1 - 0.62 * Math.exp(-(((y - tieHeight) / 0.55) ** 2)) * (y < tieHeight ? 0.85 : 1);
    const depth = Math.sin(across * folds * Math.PI * 2) * 0.045 * (1.2 - gather * 0.5);
    positions.setXYZ(vertex, x * gather, y, depth);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Crimson velvet curtains tied back inside the archway, with gold tassels.
function Curtains() {
  const pieces = useMemo(() => {
    const height = ARCH_SPRING + ARCH_HALF - FLOOR_Y;
    const width = 0.78;
    const curtains = [-1, 1].map((side) =>
      part(curtainGeometry(width, height, 5.5, 0.95), {
        color: '#8C0F26',
        position: [side * (ARCH_HALF + 0.05), FLOOR_Y, WALL_Z + 0.12],
        scale: [-side, 1, 1],
      }),
    );
    const tassels = [-1, 1].map((side) =>
      part(new THREE.OctahedronGeometry(0.05, 0), {
        color: '#E0B04E',
        position: [side * 0.52, FLOOR_Y + 0.95, WALL_Z + 0.05],
        scale: [1, 1.6, 1],
      }),
    );
    return { velvet: mergeParts(curtains), tassels: mergeParts(tassels) };
  }, []);
  const velvet = useMemo(() => velvetTexture({ repeat: [2, 2] }), []);

  return (
    <group>
      <mesh geometry={pieces.velvet}>
        <meshLambertMaterial vertexColors map={velvet} emissive="#22030A" side={THREE.DoubleSide} flatShading />
      </mesh>
      <mesh geometry={pieces.tassels}>
        <meshLambertMaterial vertexColors emissive="#3A2408" flatShading />
      </mesh>
    </group>
  );
}

const SCONCE_SPOTS = [
  [-2.03, 1.45],
  [2.03, 1.45],
];

// Gilded wall lamps between the columns, each with a softly flickering glow.
function Sconces() {
  const glow = useRef(null);
  const geometry = useMemo(() => {
    const parts = [];
    SCONCE_SPOTS.forEach(([x, y]) => {
      const z = WALL_Z - 0.03;
      parts.push(
        part(new THREE.BoxGeometry(0.1, 0.26, 0.03), {
          color: GOLD,
          position: [x, y - 0.02, z],
        }),
        part(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), {
          color: GOLD,
          position: [x, y - 0.06, z - 0.07],
          rotation: [Math.PI / 2, 0, 0],
        }),
        part(new THREE.CylinderGeometry(0.07, 0.03, 0.09, 8, 1, true), {
          color: '#E2BC68',
          position: [x, y, z - 0.15],
        }),
        part(new THREE.IcosahedronGeometry(0.05, 0), {
          color: '#FFF1C8',
          position: [x, y + 0.06, z - 0.15],
        }),
      );
    });
    return mergeParts(parts);
  }, []);
  const puff = useMemo(() => puffTexture({ size: 64, softness: 0.1, seed: 5 }), []);
  const colour = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    SCONCE_SPOTS.forEach(([x, y], index) => {
      matrix.makeScale(0.9, 0.9, 0.9);
      matrix.setPosition(x, y + 0.08, WALL_Z - 0.2);
      glow.current.setMatrixAt(index, matrix);
      glow.current.setColorAt(index, colour.set('#000000'));
    });
    glow.current.instanceMatrix.needsUpdate = true;
  }, [colour]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    SCONCE_SPOTS.forEach((_, index) => {
      const flicker = 0.55 + 0.08 * Math.sin(time * 7 + index * 3) + 0.05 * Math.sin(time * 13.3 + index);
      colour.setRGB(flicker, flicker * 0.7, flicker * 0.35);
      glow.current.setColorAt(index, colour);
    });
    glow.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={geometry}>
        <meshLambertMaterial vertexColors emissive="#3A2408" flatShading side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={glow} args={[undefined, undefined, SCONCE_SPOTS.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={puff} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </instancedMesh>
    </group>
  );
}

const MOTES = 48;

// Golden dust drifting lazily through the lamplight above the table.
function DustMotes() {
  const mesh = useRef(null);
  const motes = useMemo(() => {
    const random = makeRandom(404);
    return Array.from({ length: MOTES }, () => ({
      x: (random() - 0.5) * 3.4,
      y: 0.5 + random() * 1.8,
      z: 0.6 + random() * 3.2,
      speed: 0.05 + random() * 0.08,
      phase: random() * Math.PI * 2,
    }));
  }, []);
  const helpers = useMemo(() => ({ matrix: new THREE.Matrix4(), colour: new THREE.Color() }), []);

  useLayoutEffect(() => {
    mesh.current.setColorAt(0, helpers.colour.set('#000000'));
  }, [helpers]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const { matrix, colour } = helpers;
    motes.forEach((mote, index) => {
      const drift = time * mote.speed + mote.phase;
      const y = 0.5 + ((mote.y - 0.5 + time * mote.speed * 0.4) % 1.8);
      matrix.makeTranslation(mote.x + Math.sin(drift) * 0.25, y, mote.z + Math.cos(drift * 0.7) * 0.2);
      mesh.current.setMatrixAt(index, matrix);
      const twinkle = 0.25 + 0.3 * Math.max(0, Math.sin(time * 2.2 + mote.phase * 3));
      colour.setRGB(twinkle, twinkle * 0.8, twinkle * 0.45);
      mesh.current.setColorAt(index, colour);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MOTES]} frustumCulled={false}>
      <octahedronGeometry args={[0.008, 0]} />
      <meshBasicMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </instancedMesh>
  );
}

export default function CasinoRoom({ motion }) {
  return (
    <group>
      <Floor />
      <Ceiling />
      <BackWall />
      <ArchBulbs motion={motion} />
      <CasinoFloorBeyond />
      <Columns />
      <Curtains />
      <Sconces />
      <DustMotes />
    </group>
  );
}
