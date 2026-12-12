import { StyleSheet } from 'react-native';
import { Canvas } from './Canvas3D';

// BuyInScreen loads this file when it opens, so the 3D library never slows down app startup.
// The scene stays ready but doesn't draw anything until `live`, which keeps dragging chips smooth.
// `venue` is where the game is set: the host's phone picks it and the QR code passes it on.
export { venueById } from '../Venues/venues';

export default function TableCanvas({ venue, live, piles, onPileLand, onSettled }) {
  const Scene = venue.Scene;
  return (
    <Canvas style={StyleSheet.absoluteFill} frameloop={live ? 'always' : 'never'}>
      <Scene piles={piles} onPileLand={onPileLand} onSettled={onSettled} />
    </Canvas>
  );
}
