import { useMemo } from 'react';
import * as THREE from 'three';
import {
  BODY_THICKNESS,
  DEALER_GAP_HALF,
  FELT_TOP,
  HALF_WIDTH,
  RACETRACK_TOP,
  RAIL_HEIGHT,
  RAIL_WIDTH,
  STRAIGHT_HALF,
} from './layout';

const RAIL_ROUNDING = 0.03;
const BODY_ROUNDING = 0.015;
const APRON_INSET = 0.07;
const APRON_THICKNESS = 0.06;

// The look of the original BuyIn table. Each venue passes its own colours and textures.
export const CLASSIC_TABLE = {
  felt: '#128046',
  rail: '#35373E',
  racetrack: '#B98A52',
  body: '#7A4E2D',
  apron: '#5B3A22',
  base: '#2F3137',
};

// Points around the table's edge, moved inwards by `inset`, seen from above. In the shape's
// own coordinates, y is the table's z. It runs clockwise, starting on the far straight edge at
// `startX` and finishing at `-startX`, so a start of 0 gives the whole outline.
function edgePoints(inset, startX = 0) {
  const radius = HALF_WIDTH - inset;
  const points = [];
  const END_STEPS = 14;

  points.push(new THREE.Vector2(startX, radius));
  for (let step = 0; step <= END_STEPS; step++) {
    const angle = Math.PI / 2 - (Math.PI * step) / END_STEPS;
    points.push(
      new THREE.Vector2(STRAIGHT_HALF + radius * Math.cos(angle), radius * Math.sin(angle))
    );
  }
  for (let step = 0; step <= END_STEPS; step++) {
    const angle = -Math.PI / 2 - (Math.PI * step) / END_STEPS;
    points.push(
      new THREE.Vector2(-STRAIGHT_HALF + radius * Math.cos(angle), radius * Math.sin(angle))
    );
  }
  if (startX > 0) points.push(new THREE.Vector2(-startX, radius));
  return points;
}

// The rail goes all the way round except for the gap where the dealer stands.
function railOutline(outerInset, innerInset, gapHalf) {
  return [...edgePoints(outerInset, gapHalf), ...edgePoints(innerInset, gapHalf).reverse()];
}

// Turns a flat outline into a slab lying flat, top at y = 0, extending downwards.
// Texture coordinates come out in metres, so set a texture's repeat to about 1 per metre.
function slabGeometry(points, thickness, hole, rounding = 0) {
  const shape = new THREE.Shape(points);
  if (hole) shape.holes.push(new THREE.Path(hole));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness - rounding * 2,
    bevelEnabled: rounding > 0,
    bevelThickness: rounding,
    bevelSize: rounding,
    bevelSegments: 2,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, -rounding, 0);
  return geometry;
}

function Part({ geometry, position, color, map, emissive }) {
  return (
    <mesh geometry={geometry} position={position}>
      <meshLambertMaterial color={color} map={map ?? null} emissive={emissive ?? '#000000'} flatShading />
    </mesh>
  );
}

// A solid table: a thick body with an apron underneath, a rounded padded rail, a racetrack
// inside the rail, and the felt in the middle.
// `look` holds colours (see CLASSIC_TABLE) plus optional textures: feltMap, railMap,
// racetrackMap, bodyMap. Pass `hideBase` to draw your own legs or stand instead.
export default function Table({ look = CLASSIC_TABLE, hideBase = false }) {
  const parts = useMemo(
    () => ({
      body: slabGeometry(edgePoints(BODY_ROUNDING), BODY_THICKNESS, null, BODY_ROUNDING),
      apron: slabGeometry(edgePoints(APRON_INSET), APRON_THICKNESS),
      rail: slabGeometry(
        railOutline(RAIL_ROUNDING, RAIL_WIDTH - RAIL_ROUNDING, DEALER_GAP_HALF + RAIL_ROUNDING),
        RAIL_HEIGHT,
        null,
        RAIL_ROUNDING
      ),
      racetrack: slabGeometry(edgePoints(RAIL_WIDTH - 0.01), RACETRACK_TOP, edgePoints(RAIL_WIDTH + 0.06)),
      felt: slabGeometry(edgePoints(RAIL_WIDTH + 0.05), FELT_TOP),
    }),
    []
  );

  return (
    <group>
      <Part geometry={parts.body} color={look.body} map={look.bodyMap} />
      <Part geometry={parts.apron} position={[0, -BODY_THICKNESS, 0]} color={look.apron} map={look.bodyMap} />
      <Part geometry={parts.felt} position={[0, FELT_TOP, 0]} color={look.felt} map={look.feltMap} />
      <Part
        geometry={parts.racetrack}
        position={[0, RACETRACK_TOP, 0]}
        color={look.racetrack}
        map={look.racetrackMap}
      />
      <Part geometry={parts.rail} position={[0, RAIL_HEIGHT, 0]} color={look.rail} map={look.railMap} />
      {hideBase ? null : (
        <mesh position={[0, -0.51, 0]}>
          <cylinderGeometry args={[0.4, 0.62, 0.58, 8]} />
          <meshLambertMaterial color={look.base} flatShading />
        </mesh>
      )}
    </group>
  );
}
