import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

// Small helpers shared by the alley's pieces.

// A repeatable "random" number between 0 and 1 for any number, so flickers and buzzes look
// random but don't need any stored state.
export function randomAt(seed) {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

// Shapes of size 1 that a Batch stretches to each piece's size.
const SHAPES = {
  box: () => new THREE.BoxGeometry(1, 1, 1),
  // Six sides keeps pipes and bars faceted like everything else.
  cylinder: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  // A rough faceted blob, for bin bags.
  lump: () => new THREE.IcosahedronGeometry(0.5, 0),
};

// Many pieces of the same shape and material drawn in a single draw call, which is what keeps
// the fire escape's dozens of bars cheap on a phone. Each piece is
//   { position: [x, y, z], size: [width, height, depth], rotation: [x, y, z], color }
// with rotation and color optional. Cylinders stand upright before rotating.
// `shiny` gives a glossy look; `glow` makes the pieces shine at full brightness through the fog;
// `opacity` below 1 makes them see-through, like glass.
export function Batch({ pieces, shape = 'box', color = '#FFFFFF', map, shiny = false, glow = false, emissive, opacity = 1 }) {
  const seeThrough = opacity < 1;
  const mesh = useRef(null);
  const geometry = useMemo(() => SHAPES[shape](), [shape]);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const tint = new THREE.Color();
    pieces.forEach((piece, index) => {
      euler.set(...(piece.rotation ?? [0, 0, 0]));
      turn.setFromEuler(euler);
      position.set(...piece.position);
      scale.set(...piece.size);
      matrix.compose(position, turn, scale);
      mesh.current.setMatrixAt(index, matrix);
      if (piece.color) mesh.current.setColorAt(index, tint.set(piece.color));
      else if (pieces.some((other) => other.color)) mesh.current.setColorAt(index, tint.set('#FFFFFF'));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [pieces]);

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, pieces.length]}>
      {glow ? (
        <meshBasicMaterial color={color} fog={false} />
      ) : shiny ? (
        <meshStandardMaterial
          color={color}
          map={map ?? null}
          roughness={0.3}
          metalness={0.3}
          transparent={seeThrough}
          opacity={opacity}
          depthWrite={!seeThrough}
          flatShading
        />
      ) : (
        <meshLambertMaterial color={color} map={map ?? null} emissive={emissive ?? '#000000'} flatShading />
      )}
    </instancedMesh>
  );
}

// A straight bar between two points, as a Batch piece, for rails, wires and ladders.
export function barBetween(from, to, thickness) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  const euler = new THREE.Euler().setFromQuaternion(turn);
  return {
    position: start.add(end).multiplyScalar(0.5).toArray(),
    size: [thickness, direction.length(), thickness],
    rotation: [euler.x, euler.y, euler.z],
  };
}

// Joins several simple shapes into one geometry, so a figure made of ten pieces is one draw.
// Each part is { geometry, position, quaternion } or { geometry, position, rotation }, and
// only parts that never move relative to each other should be joined.
export function mergeParts(parts) {
  const placed = parts.map((part) => {
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    const turn = part.quaternion
      ? new THREE.Quaternion(...part.quaternion)
      : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(part.rotation ?? [0, 0, 0])));
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...(part.position ?? [0, 0, 0])),
      turn,
      new THREE.Vector3(...(part.scale ?? [1, 1, 1]))
    );
    geometry.applyMatrix4(matrix);
    return geometry;
  });
  const merged = new THREE.BufferGeometry();
  ['position', 'normal', 'uv'].forEach((name) => {
    const itemSize = placed[0].getAttribute(name).itemSize;
    const total = placed.reduce((sum, geometry) => sum + geometry.getAttribute(name).array.length, 0);
    const joined = new Float32Array(total);
    let offset = 0;
    placed.forEach((geometry) => {
      joined.set(geometry.getAttribute(name).array, offset);
      offset += geometry.getAttribute(name).array.length;
    });
    merged.setAttribute(name, new THREE.BufferAttribute(joined, itemSize));
  });
  placed.forEach((geometry) => geometry.dispose());
  parts.forEach((part) => part.geometry.dispose());
  merged.computeBoundingSphere();
  return merged;
}
