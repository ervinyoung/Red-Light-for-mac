/** The tile with the top of the panel: as the room gets lighter, Red eases off by itself, and in the dark it comes back. */

import { mix } from './math.js';
import { colorPanel, colorThumb, colorTrack } from './panel/colors.js';
import { GLANCE } from './panel/markup.js';
import { RED } from './panel/scales.js';
import { calm, ease, whenSeen } from './view.js';
import { ink, warmth } from './warmth.js';

/** What the app starts from at 2 AM in each kind of room. The tile rests in the dark one. */
const ROOMS = [{ name: 'Dark', red: .9 }, { name: 'Dim', red: .45 }, { name: 'Lit', red: 0 }];
const EASES = 2100, STAYS = [500, 900, 1400];             // ms: from room to room, for which the app takes its time, and by itself in each of them

/** Fills `tile`. A tap or a click takes it to the next room, and it goes through them once when it is first seen. */
export function room(tile) {
  const header = document.createElement('div'), panel = document.createElement('div'), button = document.createElement('button');
  header.className = 'room-name';
  header.ariaHidden = true;                               // the button says it
  panel.className = 'rl-panel';
  panel.inert = true;
  panel.innerHTML = GLANCE;
  const $ = part => panel.querySelector(`[data-part="${part}"]`), red = $('red'), subtitle = $('subtitle');
  $('switch').ariaChecked = true;
  button.type = 'button';

  let at = 0, place, taken = false, stop = () => {};      // `taken` by the visitor's hand: then it doesn't play

  /** Red, by its thumb's place: on the header and the panel, and on the clouds as css/tiles.css draws them. */
  function show(to) {
    place = to;
    const value = RED.value(place), { tint, green, blue } = warmth(value), white = [1, green, blue];
    colorPanel(tile, value);
    colorTrack(red, RED, value);
    colorThumb(red, RED, place, value);
    red.style.setProperty('--p', place / RED.top);
    $('red-value').textContent = `Auto · ${value < .005 ? 'Off' : `${Math.round(100 * value)}%`}`;
    tile.style.setProperty('--tint', tint);
    /* Browsers multiply in sRGB, where a Display P3 color has less blue than it says: the more blue there is, the more its numbers count as sRGB's. */
    tile.style.setProperty('--light', `color-mix(in srgb, color(srgb ${white.join(' ')}) ${100 * blue}%, ${ink(white)})`);
  }
  function say() {
    const { name, red } = ROOMS[at];
    header.textContent = `${name} room`;
    subtitle.textContent = `Night · ${name} room`;
    button.ariaLabel = `${name} room, Red ${RED.spoken(RED.place(red))}. Change the room’s light.`;
  }
  /** Into the next room: the words say so at once, Red follows, and then `next` happens. */
  function go(next = () => {}) {
    at = (at + 1) % ROOMS.length;
    const fade = (keyframes, duration) => [header, subtitle].map(words =>
      words.animate(keyframes, { duration: calm.matches ? 0 : duration, easing: 'ease-in-out', fill: 'forwards' }))[0];
    fade({ opacity: 0, filter: 'blur(3px)' }, 180).onfinish = () => { say(); fade({ opacity: 1, filter: 'blur(0)' }, 320); };
    const from = place, to = RED.place(ROOMS[at].red);
    stop = ease(EASES, t => { show(mix(from, to, t)); if (t === 1) next(); });
  }

  button.addEventListener('click', () => { taken = true; stop(); go(); });
  show(RED.place(ROOMS[at].red));
  say();
  tile.append(header, panel, button);

  whenSeen(tile, () => {
    if (taken) return 0;
    const wait = () => { stop = ease(STAYS[at], t => { if (t === 1) go(() => { if (at) wait(); }); }); };
    wait();
    return STAYS.reduce((sum, ms) => sum + ms + EASES, 0);
  });
}
