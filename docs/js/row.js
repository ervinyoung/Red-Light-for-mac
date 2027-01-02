/** The row of tiles, which goes on past the window's edge: two buttons under it, for who has a mouse. */

import { calm } from './view.js?v=68564163';

const chevron = d => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
const BUTTONS = [['Previous features', chevron('M12 4.5 6.5 10l5.5 5.5')], ['More features', chevron('m8 4.5 5.5 5.5L8 15.5')]];

const NEAR = 20;                                            // px that a tile may be past the page's edge and still count as in view

/** Adds the buttons after `row`. Each brings in the nearest tile that isn't all in view on its side, and rests where there is none: only in its looks and
    its words, because a button that is `disabled` drops the keyboard's focus. */
export function turn(row) {
  const bar = document.createElement('div'), tiles = [...row.children];
  bar.className = 'turn wide';
  bar.innerHTML = BUTTONS.map(([label, icon]) => `<button type="button" aria-label="${label}">${icon}</button>`).join('');
  const [back, on] = bar.children;

  const side = () => parseFloat(getComputedStyle(row).paddingLeft);
  const start = tile => tile.offsetLeft - row.offsetLeft - side() - row.scrollLeft;        // from the page's left edge
  const end = tile => start(tile) + tile.offsetWidth + 2 * side() - row.clientWidth;       // and from its right one
  const before = () => tiles.findLast(tile => start(tile) < -NEAR), after = () => tiles.find(tile => end(tile) > NEAR);
  const bring = tile => tile && row.scrollBy({ left: start(tile), behavior: calm.matches ? 'instant' : 'smooth' });
  const look = () => { back.ariaDisabled = !before(); on.ariaDisabled = !after(); };

  back.addEventListener('click', () => bring(before()));
  on.addEventListener('click', () => bring(after()));
  bar.addEventListener('mousedown', event => event.preventDefault());                      // as in tile.js
  row.addEventListener('scroll', look, { passive: true });
  new ResizeObserver(look).observe(row);
  row.after(bar);
}
