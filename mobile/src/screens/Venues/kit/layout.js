// Shared measurements for every venue. One unit is about a metre, the felt's surface is at
// y = FELT_TOP, and z is how far away from you, so the dealer is at positive z.
// From your seat you face +z, which puts +x on your LEFT.

export const HALF_LENGTH = 1.35;
export const HALF_WIDTH = 0.85;
export const STRAIGHT_HALF = HALF_LENGTH - HALF_WIDTH;
export const DEALER_GAP_HALF = 0.22;
export const RAIL_WIDTH = 0.19;

// Heights of each layer of the table, from the top of its wooden body at y = 0.
export const FELT_TOP = 0.006;
export const RACETRACK_TOP = 0.012;
export const RAIL_HEIGHT = 0.11;
export const BODY_THICKNESS = 0.16;
// Where the floor is in every venue, so props can stand on it.
export const FLOOR_Y = -0.8;

export const CHIP_RADIUS = 0.055;
export const CHIP_HEIGHT = 0.016;

// The other players. stackX/stackZ is where their chips sit on the felt.
export const SEATS = [
  { x: -1.3, z: 0.5, stackX: -0.84, stackZ: 0.27 },
  { x: -0.72, z: 1.14, stackX: -0.5, stackZ: 0.45 },
  { x: 0.72, z: 1.14, stackX: 0.5, stackZ: 0.45 },
  { x: 1.3, z: 0.5, stackX: 0.84, stackZ: 0.27 },
  // Next to you on your side of the table.
  { x: -0.98, z: -1.12, stackX: -0.66, stackZ: -0.36, facing: 0 },
];
export const DEALER_SEAT = { x: 0, z: 0.97 };

// Your chips land in a row in front of your seat, with each colour as its own pile.
export const YOUR_PILE_Z = -0.47;
export const YOUR_PILE_SPACING = 0.125;
// Free spots on the rail/felt either side of your chips, handy for your own drink or prop.
export const YOUR_LEFT_SPOT = { x: 0.55, z: -0.62 };
export const YOUR_RIGHT_SPOT = { x: -0.42, z: -0.66 };

// The timing of the sit-down, in seconds from the moment it starts.
export const CAMERA_MOVE_TIME = 1.1;
export const DROP_START = 0.65;
export const DROP_STAGGER = 0.07;
export const DROP_TIME = 0.42;
export const DROP_HEIGHT = 0.9;
export const HOP_TIME = 0.4;
// The moment in a bounce when the pile first touches the table.
export const FIRST_CONTACT = 1 / 2.75;
