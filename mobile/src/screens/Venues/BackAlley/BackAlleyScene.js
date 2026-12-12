import { useMemo } from 'react';
import { FELT_TOP, FLOOR_Y, SitDownCamera, TableChips, Timeline, useSitDownMotion, YourPiles } from '../kit';
import { BurningDrum, DRUM_POSITION, NeonSign, Puffs, Rain, Rat, Ripples, SwingingBulb } from './AlleyAtmosphere';
import { DEALER_SMOKE_LOCAL, makeCast } from './AlleyCast';
import { AlleyPeople, DEALER_POSITION, seatPointToWorld } from './AlleyPeople';
import AlleyStreet, { MANHOLE } from './AlleyStreet';
import { ASHTRAY_SMOKE, MakeshiftTable, TableClutter } from './AlleyTable';
import { makeAlleyTextures } from './alleyTextures';

// A night-time game in a wet back alley: brick walls, a bare bulb swinging over a table propped
// on crates, a fire in an oil drum, neon buzzing, rain, steam and smoke.

const NIGHT = '#0F1420';

// Where the steam and smoke come from. See Puffs in AlleyAtmosphere for what each field means.
function smokeEmitters() {
  const dealerSmoke = seatPointToWorld(DEALER_POSITION, Math.PI, DEALER_SMOKE_LOCAL).toArray();
  return [
    // Steam rising out of the manhole further down the alley.
    { position: [MANHOLE[0], FLOOR_Y, MANHOLE[1]], count: 9, life: 4.5, rise: 0.55, spread: 0.3, startSize: 0.5, endSize: 2.2, color: '#4A5878', wind: -0.1 },
    // Smoke off the fire in the drum, lit orange from below.
    { position: [DRUM_POSITION[0], FLOOR_Y + 1.15, DRUM_POSITION[2]], count: 7, life: 3.2, rise: 0.7, spread: 0.15, startSize: 0.35, endSize: 1.6, color: '#4A3020', wind: 0.1 },
    // Thin wisps from the cigarette in the ashtray and the dealer's.
    { position: ASHTRAY_SMOKE, count: 5, life: 2.6, rise: 0.2, spread: 0.01, startSize: 0.03, endSize: 0.24, color: '#40444E', wind: 0.05 },
    { position: dealerSmoke, count: 4, life: 2.6, rise: 0.22, spread: 0.01, startSize: 0.03, endSize: 0.26, color: '#40444E', wind: -0.04 },
    // A slow haze hanging in the air behind the table.
    { position: [0, 1.1, 3.6], count: 5, life: 14, rise: 0.06, spread: 3, startSize: 2.2, endSize: 3.6, color: '#1A1E2A', wind: 0.02 },
  ];
}

export default function BackAlleyScene({ piles, onPileLand, onSettled, startAt }) {
  const motion = useSitDownMotion();
  const textures = useMemo(() => makeAlleyTextures(), []);
  const cast = useMemo(() => makeCast(textures), [textures]);
  const emitters = useMemo(() => smokeEmitters(), []);

  return (
    <>
      <color attach="background" args={[NIGHT]} />
      <fog attach="fog" args={[NIGHT, 5, 22]} />
      {/* Cold moonlight from above and down the alley; the warm and pink lights are in the props. */}
      <hemisphereLight args={['#6A7EAE', '#2A2018', 1.3]} />
      <directionalLight position={[1, 6, -3]} intensity={1.1} color="#9DB4E8" />
      <Timeline piles={piles} motion={motion} onSettled={onSettled} startAt={startAt} />

      <AlleyStreet textures={textures} />
      <SwingingBulb motion={motion} textures={textures} />
      <BurningDrum textures={textures} />
      <NeonSign
        word="HOTEL"
        stacked
        cell={0.052}
        position={[1.52, 1.85, 4.5]}
        color="#FF3D7F"
        brokenLetter={2}
        bracketSide={1}
        bracketLength={0.26}
        floorGlow={[1.25, 0, 4.2]}
        withLight
        textures={textures}
      />
      <NeonSign
        word="BAR"
        stacked
        cell={0.045}
        position={[-1.62, 2.7, 8.2]}
        color="#3DE0FF"
        bracketSide={-1}
        bracketLength={0.17}
        floorGlow={[-1.3, 0, 8.0]}
        seed={5}
        textures={textures}
      />
      <Rain />
      <Ripples />
      <Rat motion={motion} />

      <MakeshiftTable textures={textures} />
      <group position={[0, FELT_TOP, 0]}>
        <TableClutter textures={textures} />
        <TableChips />
        <YourPiles piles={piles} motion={motion} onPileLand={onPileLand} />
      </group>
      <AlleyPeople motion={motion} dealer={cast.dealer} players={cast.players} />
      <Puffs emitters={emitters} texture={textures.puff} />

      {/* Drops in from high above the fire escape, down into your seat. */}
      <SitDownCamera motion={motion} start={[-1.05, 4.3, -0.7]} lookStart={[0.15, -0.3, 1.6]} />
    </>
  );
}
