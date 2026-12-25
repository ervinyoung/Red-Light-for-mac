/** The tile with the room's light: when it goes on, Red eases off, and when it goes out, Red comes back. */

import { mix } from './math.js';
import { ease, whenSeen } from './view.js';
import { ink, warmth } from './warmth.js';

/** The app's own Red: for a dark room late at night, where the tile rests, and for a dim one at 11 PM. */
const DARK = { on: 0, red: .9 }, LIT = { on: 1, red: .28 };
const LIGHT = 450, RED = 2000, STAYS = 1100;                // ms: the light, then Red after it, and how long it stays on by itself. The app takes its time

/** Puts a switch over `tile`, and turns the light on and off once when it is first seen. */
export function room(tile) {
  const button = document.createElement('button');
  let now = { ...DARK }, stop = () => {};

  const show = to => {
    now = { ...now, ...to };
    const { tint, green, blue } = warmth(now.red);
    for (const [name, value] of Object.entries({ on: now.on, tint, light: ink([1, green, blue]) })) tile.style.setProperty(`--${name}`, value);
  };
  /** One of the two goes to where it is in `to`, and then `next` happens. */
  const go = (name, to, ms, next) => {
    const from = now[name];
    stop = ease(ms, t => { show({ [name]: mix(from, to[name], t) }); if (t === 1) next(); });
  };
  const turn = (on, next = () => {}) => {
    const to = on ? LIT : DARK;
    stop();
    button.ariaChecked = on;
    go('on', to, LIGHT, () => go('red', to, RED, next));
  };

  button.type = 'button';
  button.role = 'switch';
  button.ariaLabel = 'Room light';
  button.ariaChecked = false;
  button.addEventListener('click', () => { taken = true; turn(button.ariaChecked !== 'true'); });
  tile.append(button);

  let taken = false;                                        // by the visitor's hand: then it doesn't play
  whenSeen(tile, () => {
    if (taken) return 0;
    turn(true, () => { stop = ease(STAYS, t => { if (t === 1) turn(false); }); });
    return 2 * (LIGHT + RED) + STAYS;
  });
}
