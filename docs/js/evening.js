/** The tile where an evening passes: the clock runs from sunset to 11:00 PM and the red comes in. */

import { mix } from './math.js';
import { ease, whenSeen } from './view.js';
import { ink, warmth } from './warmth.js';

/** Hours and their Red: the app's half-hour fade from sunset, then the curve of someone who likes a red night. */
const NIGHT = [[17, 0], [17.5, .2], [19, .3], [21, .6], [23, .9]];
const SUNSET = NIGHT[0][0], REST = NIGHT.at(-1)[0], PASSES = 4000;        // ms

function redAt(hour) {
  const i = Math.max(NIGHT.findIndex(([h]) => h >= hour), 1), [h0, red0] = NIGHT[i - 1], [h1, red1] = NIGHT[i];
  return mix(red0, red1, (hour - h0) / (h1 - h0));
}

/** Plays the evening in `tile` once, when it is first seen. */
export function evening(tile) {
  const clock = tile.querySelector('time');
  const show = hour => {
    const minutes = Math.round(hour * 60), h = Math.floor(minutes / 60), m = String(minutes % 60).padStart(2, '0');
    const red = redAt(minutes / 60), { tint, green, blue } = warmth(red);
    for (const [name, value] of Object.entries({ red, tint, light: ink([1, green, blue]) })) tile.style.setProperty(`--${name}`, value);
    clock.textContent = `${h - 12}:${m} PM`;
    clock.dateTime = `${h}:${m}`;
    clock.classList.toggle('running', minutes < REST * 60);
  };
  if (whenSeen(tile, () => { ease(PASSES, t => show(mix(SUNSET, REST, t))); return PASSES; })) show(SUNSET);
}
