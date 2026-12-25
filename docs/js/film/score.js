/** The film's score: any moment of it, in seconds, as one state. Nothing here knows about the page. */

import { clamp } from '../math.js';
import { RED } from '../panel/scales.js';
import { sprung } from '../panel/spring.js';

/* When each thing begins and ends. This is the place to tune the film. */
const TIMES = {
  leave: [-.8, -.3],                                         // played again, the end fades out first,
  back: [-.4, 0],                                            // and the words come back
  lights: [0, 1.5],                                          // a blade of light along the front edge, then the lid
  camera: [-1.4, 5.4],                                       // it is on its way before there is light, and comes to rest with the lid
  lid: [2.45, 5.25],
  wake: [2.4, 2.85],                                         // the display, so its light spills out as soon as there is a gap
  words: [2.65, 3.15],                                       // they go as the lid gives: the colors on the keys have the eye for themselves
  button: [3.1, 3.7],
  glow: [3.9, 4.7],                                          // the light under the keys, and then a breath
  icon: [5.55, 5.75],
  drop: [5.6, 6.6],                                          // the panel runs out of its icon,
  lift: [5.75, 7.15],                                        // and comes to the viewer meanwhile: one move, as long as the two are tuned together
  red: { taken: 7.25, moves: [[7.4, 9.55, 1]], left: 9.65 },
  keyboard: { taken: 9.8, moves: [[9.95, 10.6, .5], [10.85, 11.03, .4], [11.23, 11.41, .3], [11.61, 11.79, .2], [11.99, 12.19, .1]], left: 12.35 },
};

/** Where the film begins when it is played again. */
export const AGAIN = TIMES.leave[0];
/** It may not go past this moment before everything is loaded and in view. */
export const OPENS = TIMES.lid[0];
/** From here on only the levels move. */
export const ARRIVED = TIMES.lift[1];
/** The end. The hand is off the last thumb, and half a second later that has settled. */
export const LENGTH = TIMES.keyboard.left + .5;

const along = (t, [from, to]) => clamp((t - from) / (to - from), 0, 1);
/** Leaves and arrives at rest. */
const ease = u => u * u * u * (10 + u * (6 * u - 15));
/** What has weight: it gives, is quickest at two fifths of its time, and settles long. */
const settle = u => u * u * u * (20 + u * (-45 + u * (36 - 10 * u)));
/** A hand's: it is off at once, and goes evenly. */
const reach = u => u * u * (3 - 2 * u);

/** A thumb that starts at `at` on its track and makes the moves [from, to, place], one after the other. */
const moved = (t, at, moves) => moves.reduce((place, [from, to, next]) => place + (next - place) * reach(along(t, [from, to])), at);
/** How much a hand holds a thumb: the app's own spring, in and out. */
const HELD = { response: .3, damping: .6 };
const held = (t, { taken, left }) => sprung(t - taken, HELD) - sprung(t - left, HELD);

/**
 * The state at `t`, everything from 0 to 1. Below 0 it is the end, on its way out.
 *   stage, words, button                                 how much they are there
 *   lights, camera, lid, wake, icon, red                 as the Mac has them (see mac/mac.js)
 *   glow                                                 the light under the keys, as it comes up
 *   out, lift, red, redGrip, keyboard, keyboardGrip      as the panel has them (see panel/createPanel.js)
 */
export function score(t) {
  if (t < 0) return { ...score(LENGTH), stage: 1 - ease(along(t, TIMES.leave)), words: ease(along(t, TIMES.back)) };
  const { lights, camera, lid, wake, words, button, glow, icon, drop, lift, red, keyboard } = TIMES;
  return {
    stage: 1,
    words: 1 - ease(along(t, words)),
    button: ease(along(t, button)),
    lights: ease(along(t, lights)),
    camera: settle(along(t, camera)),
    lid: settle(along(t, lid)),
    wake: ease(along(t, wake)),
    icon: ease(along(t, icon)),
    glow: ease(along(t, glow)),
    out: settle(along(t, drop)),
    lift: settle(along(t, lift)),
    red: RED.value(RED.top * moved(t, 0, red.moves)),        // the hand moves the thumb, and the scale is closer past 60%
    redGrip: held(t, red),
    keyboard: moved(t, 1, keyboard.moves),
    keyboardGrip: held(t, keyboard),
  };
}
