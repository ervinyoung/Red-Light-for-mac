/** The tile about true color: one app after another comes to the front, and Red Light says that it keeps its red off it. */

import { colorPanel } from './panel/colors.js?v=68564163';
import { TRUE_COLOR } from './panel/markup.js?v=68564163';
import { glass, press, reword } from './tile.js?v=68564163';
import { ease, whenSeen } from './view.js?v=68564163';

/** The apps, in the order in which they come. The tile rests on the last. */
const APPS = [{ name: 'TV', video: true }, { name: 'YouTube', video: true }, { name: 'Photoshop' }, { name: 'Figma' }];
const SEATS = ['front', 'next', 'then', 'last'];          // css/tiles.css says where they are
const STAYS = 1600;                                       // ms for which each stays in front by itself

/** Fills `tile`. A tap or a click takes it to the next app, and it goes through them once when it is first seen. */
export function trueColor(tile) {
  const panel = glass(TRUE_COLOR), button = press(() => { taken = true; stop(); go(); });
  const row = panel.firstElementChild, name = row.querySelector('span'), marks = row.querySelectorAll('svg'), icons = tile.querySelectorAll('i');
  let at, taken = false, stop = () => {};                 // `taken` by the visitor's hand: then it doesn't play

  function seat(app) {
    at = app;
    icons.forEach((icon, i) => { icon.dataset.seat = SEATS[(i - at + APPS.length) % APPS.length]; });
  }
  function say() {
    name.textContent = APPS[at].name;
    row.classList.toggle('video', !!APPS[at].video);
    button.ariaLabel = `True color for ${APPS[at].name}. Show the next app.`;
  }
  /** Into the next app: it comes to the front, and the words follow. */
  function go() {
    const wide = panel.offsetWidth, was = APPS[at];
    seat((at + 1) % APPS.length);
    reword(was.video === APPS[at].video ? [name] : [name, ...marks], () => {
      say();
      panel.animate({ width: [`${wide}px`, `${panel.offsetWidth}px`] }, { duration: 400, easing: 'cubic-bezier(.3, 1.2, .5, 1)' });
    });
  }

  const last = APPS.length - 1;
  const play = () => { if (at < last) stop = ease(STAYS, t => { if (t === 1) { go(); play(); } }); };
  const plays = whenSeen(tile, () => {
    if (taken) return 0;
    play();
    return last * STAYS;
  });
  colorPanel(tile, 0);
  seat(plays ? 0 : last);
  say();
  tile.append(panel, button);
}
