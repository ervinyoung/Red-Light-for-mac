/** What the two tiles with a piece of Red Light's panel share: its glass, their words and their button. */

import { calm } from './view.js?v=68564163';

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
  button.addEventListener('mousedown', event => event.preventDefault());                   // no focus from a mouse: the next key, even ⌘, would ring the tile
  return button;
}
