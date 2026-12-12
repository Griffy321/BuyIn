import { useMemo } from 'react';
import * as THREE from 'three';
import {
  FELT_TOP,
  puffTexture,
  SitDownCamera,
  Table,
  TableChips,
  Timeline,
  useSitDownMotion,
  woodTexture,
  YourPiles,
} from '../kit';
import { TableDrinks } from './PubDrinks';
import PubLife from './PubLife';
import { Regulars } from './PubPeople';
import PubRoom, { BACK_WALL } from './PubRoom';
import { leatherTexture, tweedTexture, wornFeltTexture } from './pubTextures';

// The Red Lion: a low-beamed old boozer with a roaring fire, a bar full of bottles and a poker
// game on a battered table under two green lamps.

const BACKGROUND = '#140B06';

// A worn pub table: tired green baize, an oxblood leather rail and old oak.
function usePubTable() {
  return useMemo(() => {
    const feltMap = wornFeltTexture();
    // The felt's texture coordinates are in metres, so this stretches one copy over the
    // whole felt, keeping every beer ring and burn in a single place.
    feltMap.repeat.set(0.4, 0.4);
    feltMap.offset.set(0.5, 0.5);
    return {
      felt: '#FFFFFF',
      feltMap,
      rail: '#6A2219',
      railMap: leatherTexture(),
      racetrack: '#6B4226',
      racetrackMap: woodTexture({ size: 128, rings: 14, seed: 12, repeat: [1.5, 1.5] }),
      body: '#5A3520',
      bodyMap: woodTexture({ size: 128, rings: 8, seed: 13, repeat: [1, 1] }),
      apron: '#3E2414',
      base: '#2A2220',
    };
  }, []);
}

export default function PubScene({ piles, onPileLand, onSettled, startAt }) {
  const motion = useSitDownMotion();
  const look = usePubTable();
  const glowTexture = useMemo(() => puffTexture({ size: 64, softness: 0.4 }), []);
  // One material for every regular, so the phone only sets it up once.
  const fabric = useMemo(
    () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, map: tweedTexture() }),
    []
  );

  return (
    <>
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, 7, 16]} />
      <hemisphereLight args={['#FFD2A0', '#3A2214', 0.9]} />
      {/* A warm glow from behind the bar, lighting the bottles and the landlady's back. */}
      <pointLight position={[0, 1.3, BACK_WALL - 0.7]} color="#FFC27A" intensity={2.2} distance={3.5} decay={1.4} />
      <Timeline piles={piles} motion={motion} onSettled={onSettled} startAt={startAt} />
      <PubRoom />
      <PubLife motion={motion} glowTexture={glowTexture} />
      <Table look={look} />
      <group position={[0, FELT_TOP, 0]}>
        <TableChips />
        <TableDrinks motion={motion} />
        <YourPiles piles={piles} motion={motion} onPileLand={onPileLand} />
      </group>
      <Regulars motion={motion} material={fabric} />
      {/* You come in through the door behind you on the left, glance over at the bar, and sit. */}
      <SitDownCamera motion={motion} start={[1.7, 1.7, -3.3]} lookStart={[-0.6, 0.9, BACK_WALL]} duration={1.3} />
    </>
  );
}
