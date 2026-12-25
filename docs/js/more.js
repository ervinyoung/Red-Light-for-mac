/** The rest of the features. `<details>` opens and shuts them without this; it brings them into view, and lets their icons move again. */

import { calm, ease } from './view.js';

/** Under this much of the window stays the button that shuts them again, in px. */
const ABOVE = 96, BELOW = 48;

/** When `details` opens, the page moves up as far as its list needs, but never so far that its button leaves. */
export function more(details) {
  const button = details.querySelector('summary'), list = details.querySelector('ul');
  details.addEventListener('toggle', () => {
    if (!details.open) return;
    const { top, bottom } = button.getBoundingClientRect(), hidden = bottom + list.offsetHeight + BELOW - innerHeight;
    if (hidden > 0 && top > ABOVE) scrollBy({ top: Math.min(hidden, top - ABOVE), behavior: calm.matches ? 'auto' : 'smooth' });
  });
  for (const tile of details.querySelectorAll('.mini')) again(details, tile);
}

/** css/more.css moves each icon once, when the list opens. Under a mouse, or a finger, it goes back to how it began and does so again. */
function again(details, tile) {
  let moves = [];
  details.addEventListener('toggle', () => { moves = tile.getAnimations({ subtree: true }); });
  tile.addEventListener('pointerenter', () => {
    if (!moves.length || moves.some(move => move.playState !== 'finished')) return;
    const times = moves.map(move => move.effect.getComputedTiming()), start = Math.min(...times.map(time => time.delay)), end = Math.max(...times.map(time => time.endTime));
    for (const move of moves) move.pause();
    ease(600, t => {
      for (const move of moves) {
        move.currentTime = end + (start - end) * t;
        if (t === 1) move.play();
      }
    });
  });
}
