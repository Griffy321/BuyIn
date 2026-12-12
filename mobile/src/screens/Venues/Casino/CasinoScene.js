import { useMemo, useRef } from 'react';
import {
  CardsAndDeck,
  FELT_TOP,
  FLOOR_Y,
  grainTexture,
  Logo,
  SitDownCamera,
  Table,
  TableChips,
  Timeline,
  useSitDownMotion,
  woodTexture,
  YOUR_LEFT_SPOT,
  YOUR_RIGHT_SPOT,
  YourPiles,
} from '../kit';
import { Chandelier, Roulette, SlotBank } from './CasinoGames';
import { Guests, earrings, hairBun, pearls, sunglasses, tiara, topHat, tuxedo } from './CasinoPeople';
import { CigarAshtray, FeltLine, Flute, GoldBurst, Martini, TableGilding, Tumbler } from './CasinoProps';
import CasinoRoom from './CasinoRoom';

const BACKGROUND = '#140A0D';
const GOLD_PAINT = '#E2B95A';
const SKIN = '#EDE7DD';

// The slot machines stand in the back right corner (from your seat, -x is to your right).
const SLOT_MACHINES = [
  [-1.45, 3.45],
  [-1.95, 3.3],
  [-2.45, 3.1],
];

// Everyone dressed for the high-roller room. Seats run as in the kit's SEATS.
const DEALER = {
  suit: '#5E0F1E',
  sleeves: '#F2EEE6',
  skin: SKIN,
  outfit: tuxedo({ lapel: '#4A0B17', tie: '#0E0E10' }),
};

function dressGuests() {
  return [
    // The whale: cream dinner jacket and dark glasses. His cigar is smouldering on the table.
    {
      suit: '#E6DAC0',
      skin: SKIN,
      outfit: [...tuxedo({ lapel: '#D3C3A0', pocket: '#B3121F' }), ...sunglasses()],
    },
    // A lady in a red gown and pearls, champagne in hand.
    {
      suit: '#9E1030',
      sleeves: SKIN,
      skin: SKIN,
      flare: 0.08,
      outfit: [...pearls(), ...hairBun('#2B1A12'), ...earrings()],
      handProps: <Flute />,
      toast: true,
    },
    // A gentleman in white tie and top hat.
    {
      suit: '#141418',
      skin: SKIN,
      outfit: [...tuxedo({ pocket: '#F3EFE6' }), ...topHat()],
      handProps: <Flute />,
      toast: true,
    },
    // A lady in midnight-blue velvet with a diamond tiara.
    {
      suit: '#1F2B6E',
      sleeves: SKIN,
      skin: SKIN,
      flare: 0.08,
      outfit: [...pearls('#F6F0E2', 9), ...hairBun('#C9A15A'), ...tiara()],
      handProps: <Martini />,
      toast: true,
    },
    // Your neighbour in a burgundy velvet smoking jacket, with a whisky.
    {
      suit: '#4A0E1C',
      skin: SKIN,
      outfit: tuxedo({ lapel: '#2A050E', pocket: GOLD_PAINT }),
      handProps: <Tumbler />,
      toast: true,
    },
  ];
}

// Everything that rests on the felt.
function FeltDressing({ piles, motion, onPileLand }) {
  return (
    <>
      <FeltLine />
      <Logo color={GOLD_PAINT} opacity={0.5} />
      <CardsAndDeck spotColor={GOLD_PAINT} spotOpacity={0.18} deckBack="#7A1020" />
      <TableChips />
      <YourPiles piles={piles} motion={motion} onPileLand={onPileLand} />
      <Martini position={[YOUR_LEFT_SPOT.x, 0.006, YOUR_LEFT_SPOT.z]} scale={1.3} />
      <Flute position={[YOUR_RIGHT_SPOT.x, 0.006, YOUR_RIGHT_SPOT.z]} scale={1.3} />
      <Flute position={[-0.46, 0, 0.6]} />
      <CigarAshtray position={[-0.74, 0, 0.06]} rotation={2.4} />
      <GoldBurst motion={motion} />
    </>
  );
}

// A private high-roller room: emerald felt, gold and black lacquer, crystal and velvet.
export default function CasinoScene({ piles, onPileLand, onSettled, startAt }) {
  const motion = useSitDownMotion();
  const chandelierLight = useRef(null);

  const look = useMemo(
    () => ({
      felt: '#0F6A45',
      rail: '#1C1519',
      racetrack: '#C99A43',
      body: '#5A2314',
      apron: '#2E0F08',
      base: '#8F6A2A',
      feltMap: grainTexture({
        size: 128,
        scale: 32,
        shade: 0.25,
        seed: 3,
        repeat: [2, 2],
      }),
      railMap: grainTexture({ size: 64, scale: 10, shade: 0.35, seed: 8 }),
      racetrackMap: grainTexture({
        size: 64,
        scale: 20,
        shade: 0.3,
        seed: 6,
        repeat: [3, 3],
      }),
      bodyMap: woodTexture({
        size: 128,
        rings: 12,
        shade: 0.45,
        repeat: [1.5, 1.5],
      }),
    }),
    [],
  );
  const guestMap = useMemo(() => grainTexture({ size: 64, scale: 8, shade: 0.18, seed: 14 }), []);
  const players = useMemo(() => dressGuests(), []);

  return (
    <>
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, 6, 17]} />
      <hemisphereLight args={['#FFD9A8', '#2A0E14', 0.9]} />
      <directionalLight position={[1.2, 4, -2.2]} intensity={1.25} color="#FFE6C2" />
      <pointLight
        ref={chandelierLight}
        position={[0, 1.55, 1.9]}
        intensity={7}
        distance={8}
        decay={1.2}
        color="#FFC46B"
      />
      <pointLight position={[1.7, 0.9, 2.4]} intensity={3} distance={2.8} decay={1.4} color="#FF4A36" />
      <pointLight position={[-1.9, 0.9, 2.6]} intensity={3} distance={3} decay={1.4} color="#B45CFF" />

      <Timeline piles={piles} motion={motion} onSettled={onSettled} startAt={startAt} />
      <CasinoRoom motion={motion} />
      <Chandelier position={[0, 1.95, 1.9]} motion={motion} light={chandelierLight} />
      <Roulette position={[1.7, FLOOR_Y, 2.9]} />
      <SlotBank machines={SLOT_MACHINES} motion={motion} />

      <Table look={look} />
      <TableGilding />
      <group position={[0, FELT_TOP, 0]}>
        <FeltDressing piles={piles} motion={motion} onPileLand={onPileLand} />
      </group>
      <Guests motion={motion} dealer={DEALER} players={players} map={guestMap} />

      {/* Start high, gazing up at the chandelier, then sweep down into your seat. */}
      <SitDownCamera motion={motion} start={[0.3, 2.7, -3.7]} lookStart={[0, 1.9, 1.9]} duration={1.25} />
    </>
  );
}
