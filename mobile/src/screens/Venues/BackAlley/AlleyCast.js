import { HEAD } from '../kit';
import { Ember } from './AlleyTable';

// Who's at the table and what they're wearing. Positions on the head are from the head's
// centre; the head faces +z. Positions on the body are from the chest.

function Sunglasses() {
  return (
    <mesh position={[0, 0.025, 0.112]}>
      <boxGeometry args={[0.21, 0.045, 0.03]} />
      <meshStandardMaterial color="#08080A" roughness={0.1} metalness={0.6} />
    </mesh>
  );
}

function Fedora({ color, band }) {
  return (
    <group rotation={[-0.12, 0, 0.06]}>
      <mesh position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.014, 8]} />
        <meshLambertMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0, 0.135, 0]}>
        <cylinderGeometry args={[0.11, 0.135, 0.11, 7]} />
        <meshLambertMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0, 0.095, 0]}>
        <cylinderGeometry args={[0.137, 0.137, 0.026, 7]} />
        <meshLambertMaterial color={band} flatShading />
      </mesh>
    </group>
  );
}

function Beanie({ color }) {
  return (
    <group>
      <mesh position={[0, 0.085, -0.005]}>
        <cylinderGeometry args={[0.09, 0.136, 0.13, 7]} />
        <meshLambertMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0, 0.03, -0.005]}>
        <cylinderGeometry args={[0.142, 0.142, 0.04, 7]} />
        <meshLambertMaterial color={color} flatShading />
      </mesh>
    </group>
  );
}

function FlatCap({ color }) {
  return (
    <group rotation={[-0.08, 0, 0]}>
      <mesh position={[0, 0.085, -0.01]} scale={[1, 1, 1.1]}>
        <cylinderGeometry args={[0.13, 0.145, 0.05, 8]} />
        <meshLambertMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0, 0.075, 0.13]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.2, 0.014, 0.1]} />
        <meshLambertMaterial color={color} flatShading />
      </mesh>
    </group>
  );
}

// A hood pulled up: a bigger shell behind the head, so only the face pokes out.
function Hood({ color }) {
  return (
    <mesh position={[0, 0.02, -0.05]}>
      <icosahedronGeometry args={[0.168, 0]} />
      <meshLambertMaterial color={color} flatShading />
    </mesh>
  );
}

// Things on the chest follow the torso, which narrows towards the waist, so they lean back.
const CHEST_LEAN = 0.245;

function Tie({ color }) {
  return (
    <mesh position={[0, 0.0, 0.185]} rotation={[CHEST_LEAN, 0, 0]}>
      <boxGeometry args={[0.045, 0.22, 0.015]} />
      <meshLambertMaterial color={color} flatShading />
    </mesh>
  );
}

// The white shirt front under the dealer's tie.
function Shirt() {
  return (
    <mesh position={[0, 0.06, 0.175]} rotation={[CHEST_LEAN, 0, 0]}>
      <boxGeometry args={[0.12, 0.14, 0.012]} />
      <meshLambertMaterial color="#E8E4DC" flatShading />
    </mesh>
  );
}

function Pocket({ color }) {
  return (
    <mesh position={[0, -0.1, 0.165]} rotation={[CHEST_LEAN, 0, 0]}>
      <boxGeometry args={[0.2, 0.07, 0.02]} />
      <meshLambertMaterial color={color} flatShading />
    </mesh>
  );
}

function GoldChain() {
  return (
    <mesh position={[0, 0.13, 0.04]} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
      <torusGeometry args={[0.085, 0.011, 4, 10]} />
      <meshStandardMaterial color="#E0B040" roughness={0.25} metalness={0.7} flatShading />
    </mesh>
  );
}

function JacketCollar({ color }) {
  return (
    <group>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.07, 0.13, 0.1]} rotation={[0.5, 0, side * 0.5]}>
          <boxGeometry args={[0.08, 0.1, 0.02]} />
          <meshStandardMaterial color={color} roughness={0.4} metalness={0.15} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function BeerBottle() {
  return (
    <group position={[0.02, 0.0, 0]}>
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[0.028, 0.03, 0.14, 6]} />
        <meshStandardMaterial color="#4A2A0E" roughness={0.15} flatShading />
      </mesh>
      <mesh position={[0, 0.17, 0]}>
        <cylinderGeometry args={[0.011, 0.026, 0.07, 6]} />
        <meshStandardMaterial color="#4A2A0E" roughness={0.15} flatShading />
      </mesh>
    </group>
  );
}

function HeldCards() {
  return (
    <mesh position={[0.03, 0.05, 0]} rotation={[-0.7, 0, 0.15]}>
      <boxGeometry args={[0.1, 0.09, 0.004]} />
      <meshLambertMaterial color="#ECE8DE" />
    </mesh>
  );
}

// The dealer's cigarette sticks out of where a mouth would be, its tip glowing.
const DEALER_CIGARETTE = [0.03, -0.055, 0.15];
export const DEALER_SMOKE_LOCAL = [HEAD[0] + DEALER_CIGARETTE[0], HEAD[1] + DEALER_CIGARETTE[1] + 0.02, 0.2];

function MouthCigarette() {
  return (
    <group>
      <mesh position={DEALER_CIGARETTE} rotation={[Math.PI / 2 - 0.2, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.07, 5]} />
        <meshLambertMaterial color="#F0ECE2" />
      </mesh>
      <Ember position={[DEALER_CIGARETTE[0], DEALER_CIGARETTE[1] - 0.007, DEALER_CIGARETTE[2] + 0.036]} size={0.012} />
    </group>
  );
}

export function makeCast(textures) {
  const fabric = textures.fabric;
  const dealer = {
    color: '#5A5E6C',
    map: fabric,
    shiny: true,
    // Keeps staring at you, and slides his hand onto the revolver when your chips land.
    reaches: true,
    headwear: (
      <>
        <Fedora color="#141418" band="#B3122E" />
        <Sunglasses />
        <MouthCigarette />
      </>
    ),
    torsoWear: (
      <>
        <Shirt />
        <Tie color="#B3122E" />
      </>
    ),
  };
  const players = [
    {
      // In a grey hoodie with the hood up.
      color: '#7A828E',
      map: fabric,
      headwear: <Hood color="#5E6672" />,
      torsoWear: <Pocket color="#6A727E" />,
    },
    {
      // A mustard beanie and an army jacket, with a beer.
      color: '#66804E',
      map: fabric,
      headwear: <Beanie color="#C89030" />,
      handProps: <BeerBottle />,
    },
    {
      // Leather jacket and flat cap.
      color: '#7A4630',
      map: fabric,
      shiny: true,
      headwear: <FlatCap color="#3C3C44" />,
      torsoWear: <JacketCollar color="#7A4630" />,
    },
    {
      // The flash one: purple suit, fedora, gold chain and sunglasses at night.
      color: '#7A52A0',
      map: fabric,
      headwear: (
        <>
          <Fedora color="#26222A" band="#D4AE50" />
          <Sunglasses />
        </>
      ),
      torsoWear: <GoldChain />,
    },
    {
      // Sitting next to you in a denim jacket and black beanie, cards in hand.
      color: '#4A6C9A',
      map: fabric,
      headwear: <Beanie color="#1E1E26" />,
      handProps: <HeldCards />,
    },
  ];
  return { dealer, players };
}
