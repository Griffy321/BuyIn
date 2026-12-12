import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '../../BuyIn/Canvas3D';
import { CAMERA_MOVE_TIME, DROP_STAGGER, DROP_START, DROP_TIME, FIRST_CONTACT } from './layout';

export function bounceOut(t) {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
  if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
  return n * (t - 2.625 / d) ** 2 + 0.984375;
}

export function easeInOut(t) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}

export function easeOut(t) {
  return 1 - (1 - t) ** 3;
}

// The shared clock for a sit-down. `motion.current` holds:
//   time   – seconds since the sit-down started (0 until it starts)
//   hopAt  – when the last pile lands, which is when the table reacts
//   endAt  – when the sit-down has finished
// Read it in useFrame to time anything in your scene to the sit-down.
export function useSitDownMotion() {
  return useRef({ time: 0, hopAt: Infinity, endAt: Infinity });
}

// Starts the clock on the first frame after `piles` arrive and calls onSettled once it's done.
// `startAt` skips ahead, which is used for screenshots of the finished scene.
export function Timeline({ piles, motion, onSettled, startAt = 0 }) {
  const startedAt = useRef(null);
  const settled = useRef(false);

  useLayoutEffect(() => {
    if (!piles) return;
    const lastPile = DROP_START + (piles.length - 1) * DROP_STAGGER;
    motion.current.hopAt = lastPile + DROP_TIME * FIRST_CONTACT;
    motion.current.endAt = lastPile + DROP_TIME;
  }, [motion, piles]);

  useFrame(({ clock }) => {
    if (!piles) return;
    if (startedAt.current === null) startedAt.current = clock.elapsedTime - startAt;
    motion.current.time = clock.elapsedTime - startedAt.current;
    if (!settled.current && motion.current.time >= motion.current.endAt) {
      settled.current = true;
      onSettled?.();
    }
  });

  return null;
}

// The original camera path: from above the table down into your seat, then a gentle sway.
export const DEFAULT_CAMERA = {
  start: [0, 2.5, -3.3],
  seated: [0, 1.08, -2.3],
  lookStart: [0, 0, 0.1],
  lookSeated: [0, 0.28, 0.5],
  fov: 82,
  sway: 1,
  duration: CAMERA_MOVE_TIME,
};

// The camera for the sit-down. Pass any of DEFAULT_CAMERA's fields to change its path, e.g. to
// swoop in from the door instead. Keep the seated position and look close to the defaults so
// the felt, your chips and the other players stay framed on a tall phone screen.
export function SitDownCamera({ motion, ...overrides }) {
  const { camera, size } = useThree();
  const path = useMemo(() => {
    const merged = { ...DEFAULT_CAMERA, ...overrides };
    return {
      ...merged,
      start: new THREE.Vector3(...merged.start),
      seated: new THREE.Vector3(...merged.seated),
      lookStart: new THREE.Vector3(...merged.lookStart),
      lookSeated: new THREE.Vector3(...merged.lookSeated),
    };
    // The path is fixed for a scene's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const look = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    camera.fov = path.fov;
    camera.aspect = size.width / size.height;
    camera.near = 0.05;
    camera.far = 60;
    camera.updateProjectionMatrix();
  }, [camera, size, path]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const seated = easeInOut(Math.min(motion.current.time / path.duration, 1));
    const sway = path.sway * seated;
    camera.position.lerpVectors(path.start, path.seated, seated);
    camera.position.x += Math.sin(time * 0.5) * 0.025 * sway;
    camera.position.y += Math.sin(time * 0.8) * 0.012 * sway;
    look.lerpVectors(path.lookStart, path.lookSeated, seated);
    look.x += Math.sin(time * 0.37) * 0.02 * sway;
    camera.lookAt(look);
  });

  return null;
}
