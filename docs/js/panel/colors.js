/** The panel's colors. It is on the display too, so all of it turns red with that. */

import { RADIUS, WAY, LONG } from './markup.js?v=68564163';
import { clamp, mix } from '../math.js?v=68564163';
import { warmed, ink } from '../warmth.js?v=68564163';

/* The app's blue, in Display P3, and the red it goes over to: as the display warms it, blue would turn green. */
const BLUE = [.22, .483, .966], EMBER = [.78, .3, .1];
const TRACK = Array.from({ length: 17 }, (_, i) => i / 16);        // where a track's gradient has its colors, along the thumb's way

/** Tells css/panel.css what the display makes of white and of the app's blue, at a Red of 0 to 1. */
export function colorPanel(root, red) {
  const over = clamp((red - .3) * 4, 0, 1), white = warmed([1, 1, 1], red);
  root.style.setProperty('--red', red);
  root.style.setProperty('--white', ink(white));
  root.style.setProperty('--accent', ink(white.map((w, i) => w * mix(BLUE[i], EMBER[i], over))));
}
/** And of what a slider's track shows, by its scale in scales.js. */
export function colorTrack(slider, { color, top }, red) {
  slider.style.setProperty('--ramp', `linear-gradient(90deg, ${TRACK.map(t =>
    `${ink(warmed(color(t * top), red))} ${((RADIUS + WAY * t) / LONG * 100).toFixed(2)}%`)})`);
}
/** And of what its thumb shows, at its place. */
export function colorThumb(slider, { color }, place, red) { slider.style.setProperty('--color', ink(warmed(color(place), red))); }
