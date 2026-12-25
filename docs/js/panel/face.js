/** How the panel's face behaves: the app's levels, their words, and what each control does, on an evening in a dim room. */

import { FACE, RADIUS, WAY, LONG } from './markup.js';
import { Slider } from './slider.js';
import { RED, KEYBOARD } from './scales.js';
import { IN_AN_HOUR, SUNRISE } from '../desktop.js';
import { clamp, mix } from '../math.js';
import { warmed, ink } from '../warmth.js';

const SCALES = { red: RED, keyboard: KEYBOARD };
/* What the app might pick here, after a few evenings with someone: 30% and Extra Dim 4 for the night; no Red, and the keyboard at 51%, for the day. */
const NIGHT = { red: .3, keyboard: .4 }, DAY = { red: 0, keyboard: .754 };
const TIMES = ['5 seconds', '10 seconds', '30 seconds', '1 minute', '5 minutes'];
const FADES = { response: .9, damping: 1 };               // how a level goes when the app chooses it

/* The app's blue, in Display P3, and the red it goes over to: as the display warms it, blue would turn green. */
const BLUE = [.22, .483, .966], EMBER = [.78, .3, .1];
const TRACK = Array.from({ length: 17 }, (_, i) => i / 16);        // where a track's gradient has its colors, along the thumb's way

/**
 * Fills `root` with the panel's face. `changed()` hears every move of either level, and `taken()` a visitor's hand on any control, before it does
 * anything.
 */
export function createFace(root, { changed, taken }) {
  root.innerHTML = FACE;
  root.addEventListener('mousedown', e => { if (e.target === root) e.preventDefault(); });      // beside its controls, for the reason in drag.js
  const $ = name => root.querySelector(`[data-part="${name}"]`), names = Object.keys(SCALES);
  const now = { ...NIGHT }, held = { red: false, keyboard: false };         // a level held stands until Auto is clicked
  let on = true, paused = '', tone;
  const auto = () => on && !paused;
  const write = (part, words) => { if ($(part).textContent !== words) $(part).textContent = words; };

  /** Everything on the panel is on the display too, and turns red with it. */
  function color() {
    const red = +now.red.toFixed(3), shown = c => ink(warmed(c, red));
    for (const name of names) {
      const { color, place, top } = SCALES[name];
      $(name).style.setProperty('--color', shown(color(place(now[name]))));
      if (red !== tone) $(name).style.setProperty('--ramp', `linear-gradient(90deg, ${TRACK.map(t => `${shown(color(t * top))} ${((RADIUS + WAY * t) / LONG * 100).toFixed(2)}%`)})`);
    }
    if (red === tone) return;
    tone = red;
    const over = clamp((red - .3) * 4, 0, 1), white = warmed([1, 1, 1], red);
    root.style.setProperty('--red', red);
    root.style.setProperty('--white', ink(white));
    root.style.setProperty('--accent', ink(white.map((w, i) => w * mix(BLUE[i], EMBER[i], over))));
  }
  function label(name, place = SCALES[name].place(now[name])) {
    write(`${name}-value`, (auto() && !held[name] ? 'Auto · ' : '') + SCALES[name].spoken(place));
    $(`${name}-header`).classList.toggle('held', held[name]);
    $(`${name}-auto`).tabIndex = held[name] ? 0 : -1;       // it goes from the keyboard at once, and from the hand a moment later
  }
  /** Whether a level a hand has chosen stands. The app learns from any Red but Off, and goes on from there. */
  const stands = (name, place) => auto() && (name === 'keyboard' || place === 0);

  const sliders = {};
  /** A visitor's hand is on a control: another that holds a thumb, as in the film, lets go of it. */
  const hand = () => { for (const name of names) sliders[name].release(); taken(); };
  for (const name of names) sliders[name] = new Slider($(name), {
    ...SCALES[name], at: SCALES[name].place(NIGHT[name]), taken: hand,
    placed(p, goal) {
      now[name] = SCALES[name].value(p);
      color();
      label(name, goal);
      changed();
    },
    chosen(p) { held[name] = stands(name, p); label(name, p); },             // while a hand is on it, nothing beside it moves
  });
  new Slider($('idle'), {
    top: 4, at: 2, rest: Math.round, next: (p, by) => p + by, spoken: p => TIMES[p], placed() {}, taken: hand,
    follow: p => { const k = Math.min(3, Math.floor(p)), t = p - k; return k + t - .7 * Math.sin(2 * Math.PI * t) / (2 * Math.PI); },      // it lingers at each
  });

  function words() {
    $('switch').setAttribute('aria-checked', on);
    write('subtitle', !on ? 'Off' : paused ? `Paused until ${paused}` : `Night · Dim room · Sunrise at ${SUNRISE}`);
    $('controls').inert = !on;
    write('pause-title', paused ? 'Paused' : 'Pause');
    $('pause-hour').hidden = $('pause-sunrise').hidden = !!paused;
    $('resume').hidden = !paused;
  }
  /** After any button the app chooses again: the night's levels, or the day's while it is paused or off. */
  function choose() {
    words();
    for (const name of names) { held[name] = false; sliders[name].glide(SCALES[name].place((auto() ? NIGHT : DAY)[name]), FADES); }
  }
  let pressed;
  addEventListener('pointerdown', e => { pressed = e.target; }, true);
  /**
   * What a button does, if the press came down on it: Chrome clicks what a finger lifts from, and that may have come there meanwhile. A key's click
   * has no `detail`. A button that leaves with its own click hands the focus on, so the keyboard never loses its place.
   */
  const does = (name, act, next) => $(name).addEventListener('click', e => {
    if (e.detail && !$(name).contains(pressed)) return;
    const focused = document.activeElement === $(name);
    hand(); act(); choose();
    if (focused && next) $(next).focus();
  });
  does('switch', () => { on = !on; paused = ''; });
  does('pause-hour', () => { paused = IN_AN_HOUR; }, 'resume');
  does('pause-sunrise', () => { paused = SUNRISE; }, 'resume');
  does('resume', () => { paused = ''; }, 'pause-hour');
  for (const name of names) does(`${name}-auto`, () => {}, name);
  words();

  const put = (level, grip) => {
    if (!auto()) { on = true; paused = ''; words(); }
    for (const name of names) {
      const place = SCALES[name].place(clamp(level[name], 0, 1)), hold = grip[name] ?? 0;
      held[name] = hold > .1 || stands(name, place);      // the way back stays while the level slides
      sliders[name].put(place, hold);
    }
  };
  return {
    levels: () => ({ ...now }),
    /** How far the display's Red has gone over the panel, 0 to 1. */
    tone: () => tone,
    /** Sets levels, and how much a hand holds each thumb, at once: chosen by hand, as in the film. */
    put,
    /** Back to the night, as the app chooses it. */
    reset() { put(NIGHT, {}); for (const name of names) { held[name] = false; label(name); } },
  };
}
