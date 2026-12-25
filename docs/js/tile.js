/** What the two tiles that turn red share: their colors, their words and their button. */

import { colorPanel } from './panel/colors.js';
import { calm } from './view.js';
import { ink, warmth } from './warmth.js';

/** Red, 0 to 1, on all of a tile: on the panel and the words in it, and on its picture as css/tiles.css draws it. */
export function colorTile(tile, red) {
  const { tint, green, blue } = warmth(red), white = [1, green, blue];
  colorPanel(tile, red);
  tile.style.setProperty('--tint', tint);
  /* Browsers multiply in sRGB, where a Display P3 color has less blue than it says: the more blue there is, the more its numbers count as sRGB's. */
  tile.style.setProperty('--light', `color-mix(in srgb, color(srgb ${white.join(' ')}) ${100 * blue}%, ${ink(white)})`);
}

/** Fades `elements` out, has `change` give them their new words, and fades them in. */
export function reword(elements, change) {
  const fade = (from, to, duration, fill) => elements.map(words => words.animate(
    { opacity: [from, to], filter: [from, to].map(shown => `blur(${3 - 3 * shown}px)`) }, { duration: calm.matches ? 0 : duration, easing: 'ease-in-out', fill }));
  const out = fade(1, 0, 180, 'forwards');
  out[0].onfinish = () => { change(); fade(0, 1, 320); for (const gone of out) gone.cancel(); };
}

/** Red Light's panel, or a piece of it, for a tile to show and nobody to use. */
export function glass(markup) {
  const panel = document.createElement('div');
  panel.className = 'rl-panel';
  panel.inert = true;
  panel.innerHTML = markup;
  return panel;
}

/** The button that all of a tile is. */
export function press(act) {
  const button = document.createElement('button');
  button.type = 'button';
  button.addEventListener('click', act);
  return button;
}
