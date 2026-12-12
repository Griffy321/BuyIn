import BackAlley from './BackAlley';
import Casino from './Casino';
import Pub from './Pub';

// Every place a game can be set. The host's phone picks one when the game is made and puts it in
// the QR code, so everyone at the table sits down in the same venue.
// Each venue folder exports { id, name, tagline, theme, Scene }, and its Scene takes
// { piles, onPileLand, onSettled, startAt }.
export const venues = [Pub, Casino, BackAlley];

export function randomVenue() {
  return venues[Math.floor(Math.random() * venues.length)];
}

export function venueById(id) {
  return venues.find((venue) => venue.id === id) ?? venues[0];
}
