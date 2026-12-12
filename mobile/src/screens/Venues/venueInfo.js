// Each venue's name and colours on their own, so 2D screens (the lobby, your seat) can wear the
// venue's look without loading any 3D code. The 3D venues in venues.js add their Scene to these.
export const VENUE_INFO = {
  pub: {
    id: 'pub',
    name: 'The Red Lion',
    tagline: 'Pints, cards and a roaring fire',
    // Cream and amber on mahogany.
    theme: { text: '#F6E7C8', subtle: '#C9A57A', accent: '#F0A93A', panel: 'rgba(36,18,10,0.86)', background: '#2A160C' },
  },
  casino: {
    id: 'casino',
    name: 'The Gilded Room',
    tagline: 'Crystal, velvet and a seat at the high-roller table',
    theme: { text: '#F7E7C1', subtle: '#C9B48A', accent: '#E2B95A', panel: 'rgba(24,10,14,0.84)', background: '#22090F' },
  },
  'back-alley': {
    id: 'back-alley',
    name: 'Last Chance Alley',
    tagline: 'No names. No questions. Hands on the table.',
    // Neon pink on wet night.
    theme: { text: '#F4ECF2', subtle: '#A8A4BC', accent: '#FF4D8A', panel: 'rgba(12,14,22,0.84)', background: '#0B0D15' },
  },
};

export const VENUE_IDS = Object.keys(VENUE_INFO);

export function randomVenueId() {
  return VENUE_IDS[Math.floor(Math.random() * VENUE_IDS.length)];
}

export function venueInfo(id) {
  return VENUE_INFO[id] ?? VENUE_INFO.pub;
}
