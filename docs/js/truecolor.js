/** The tile about true color: an app comes to the front under Red, which steps aside for it, and stays away as the next ones come. */

import { TRUE_COLOR } from './panel/markup.js';
import { colorTile, glass, press, reword } from './tile.js';
import { ease, whenSeen } from './view.js';

/** The apps, in the order in which they come, and for how many ms each stays in front by itself. It rests on the last. */
const APPS = [{ name: 'TV', video: true, stays: 1500 }, { name: 'Photoshop', stays: 1900 }, { name: 'Figma' }];
const SEATS = ['front', 'next', 'last'];                  // css/tiles.css says where they are
const NIGHT = .9, UNDER_RED = 700, CLEARS = 2400;         // Red before it steps aside, and in ms how long one sees that, and Red's way out

/** Fills `tile`. A tap or a click takes it to the next app, and it goes through them once when it is first seen. */
export function trueColor(tile) {
  const panel = glass(TRUE_COLOR), button = press(() => {
    taken = true;
    stop();
    if (tile.classList.contains('waiting')) clear(); else go();
  });
  const row = panel.firstElementChild, name = row.querySelector('span'), marks = row.querySelectorAll('svg'), icons = tile.querySelectorAll('.icon');
  let at, taken = false, stop = () => {};                 // `taken` by the visitor's hand: then it doesn't play

  function say() {
    name.textContent = APPS[at].name;
    row.classList.toggle('video', !!APPS[at].video);
    button.ariaLabel = `True color for ${APPS[at].name}. Show the next app.`;
  }
  /** Brings an app to the front. The first opens under Red, and `waiting` for Red Light to see it. */
  function open(app) {
    at = app;
    tile.dataset.app = APPS[at].name;
    icons.forEach((icon, i) => { icon.dataset.seat = SEATS[(i - at + APPS.length) % APPS.length]; });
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
    reword(was.video === APPS[at].video ? [name] : [name, ...marks], () => {
      say();
      panel.animate({ width: [`${wide}px`, `${panel.offsetWidth}px`] }, { duration: 400, easing: 'cubic-bezier(.3, 1.2, .5, 1)' });
    });
    next();
  }

  open(APPS.length - 1);
  say();
  tile.append(panel, button);

  const stay = () => { if (APPS[at].stays) after(APPS[at].stays, () => go(stay)); };
  if (whenSeen(tile, () => {
    if (taken) return 0;
    after(UNDER_RED, () => clear(stay));
    return APPS.reduce((sum, { stays = 0 }) => sum + stays, UNDER_RED + CLEARS);
  })) open(0);
}
