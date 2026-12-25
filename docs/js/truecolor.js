/** The tile about true color: a picture in Figma under Red, which steps aside for it, then the same picture in Photoshop, and then as a film. */

import { TRUE_COLOR } from './panel/markup.js';
import { colorTile, glass, press, reword } from './tile.js';
import { ease, whenSeen } from './view.js';

/** The apps it goes through, and for how many ms it stays in each by itself. It rests in the last. css/tiles.css has what each does to the picture. */
const APPS = [{ name: 'Figma', stays: 1300 }, { name: 'Photoshop', stays: 2400 }, { name: 'TV', video: true }];
/* The near balloon's outline, as tools/film/balloons writes it. */
const MARQUEE = 'M299 140L262 148L242 156L226 164L213 172L201 180L191 188L181 196L174 204L167 212L161 220L156 228L151 236L147 244L143 252L139 260L136 268L133 276L132 284L129 292L127 300L125 308L124 316L123 324L122 332L122 340L122 348L121 356L121 364L122 372L124 380L127 388L130 396L134 404L139 412L145 420L150 428L156 436L164 444L173 452L182 460L191 468L199 476L209 484L218 492L228 500L239 508L250 516L261 524L271 532L282 540L291 548L296 556L303 564L355 564L362 556L368 548L377 540L387 532L397 524L408 516L420 508L430 500L441 492L451 484L460 476L469 468L478 460L487 452L495 444L500 436L507 428L513 420L518 412L522 404L527 396L529 388L532 380L534 372L534 364L533 356L533 348L533 340L532 332L532 324L530 316L529 308L527 300L525 292L523 284L520 276L517 268L514 260L510 252L506 244L501 236L496 228L492 220L485 212L479 204L471 196L462 188L450 180L439 172L426 164L409 156L387 148L349 140Z';
const NIGHT = .9, UNDER_RED = 700, CLEARS = 2400;         // Red before it steps aside, and in ms how long one sees that, and Red's way out

/** Fills `tile`. A tap or a click takes it to the next app, and it goes through them once when it is first seen. */
export function trueColor(tile) {
  const panel = glass(TRUE_COLOR), button = press(() => {
    taken = true;
    stop();
    if (tile.classList.contains('waiting')) clear(); else go();
  });
  const row = panel.firstElementChild, name = row.querySelector('span'), icons = row.querySelectorAll('svg');
  let at, taken = false, stop = () => {};                 // `taken` by the visitor's hand: then it doesn't play

  function say() {
    name.textContent = APPS[at].name;
    row.classList.toggle('video', !!APPS[at].video);
    button.ariaLabel = `True color for ${APPS[at].name}. Show the next app.`;
  }
  /** Shows an app. The first opens under Red, and `waiting` for Red Light to see it. */
  function open(app) {
    at = app;
    tile.dataset.app = APPS[at].name;
    tile.classList.toggle('waiting', !at);
    colorTile(tile, at ? 0 : NIGHT);
  }
  /** Red Light says what it does, and Red steps aside. */
  function clear(next = () => {}) {
    say();
    tile.classList.remove('waiting');
    stop = ease(CLEARS, t => { colorTile(tile, NIGHT * (1 - t)); if (t === 1) next(); });
  }
  function after(ms, act) { stop = ease(ms, t => { if (t === 1) act(); }); }
  /** Into the next app, and then `next` happens. */
  function go(next = () => {}) {
    const wide = panel.offsetWidth, was = APPS[at];
    open((at + 1) % APPS.length);
    if (!at) { after(UNDER_RED, () => clear(next)); return; }
    reword(was.video === APPS[at].video ? [name] : [name, ...icons], () => {
      say();
      panel.animate({ width: [`${wide}px`, `${panel.offsetWidth}px`] }, { duration: 400, easing: 'cubic-bezier(.3, 1.2, .5, 1)' });
    });
    next();
  }

  open(APPS.length - 1);
  say();
  tile.querySelector('.picture').insertAdjacentHTML('beforeend',
    `<div class="selection"></div><svg class="marquee" viewBox="0 0 836 1100" aria-hidden="true"><path d="${MARQUEE}"/><path d="${MARQUEE}"/></svg>`);
  tile.append(panel, button);

  const stay = () => { if (APPS[at].stays) after(APPS[at].stays, () => go(stay)); };
  if (whenSeen(tile, () => {
    if (taken) return 0;
    after(UNDER_RED, () => clear(stay));
    return APPS.reduce((sum, { stays = 0 }) => sum + stays, UNDER_RED + CLEARS);
  })) open(0);
}
