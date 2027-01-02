/** What the app's two scales mean: their places, steps, words, what their tracks show, and the light the keys give. From RedLightApp.swift. */

import { clamp, mix } from '../math.js?v=68564163';
import { warmed } from '../warmth.js?v=68564163';

const share = p => `${Math.round(100 * p)}%`;

/* Red: nine steps, closer together past 60%. The thumb's places count the steps. */
const STEPS = [0, .15, .3, .45, .6, .7, .8, .9, 1];
export const RED = {
  top: 8,
  value: p => { const i = clamp(Math.floor(p), 0, 7); return mix(STEPS[i], STEPS[i + 1], p - i); },
  place: v => { const i = clamp(STEPS.findLastIndex(s => s <= v), 0, 7); return i + (v - STEPS[i]) / (STEPS[i + 1] - STEPS[i]); },
  rest: Math.round,
  next: (p, by) => Math.round(p) + by,
  spoken: p => { const w = STEPS[clamp(Math.round(p), 0, 8)]; return w ? share(w) : 'Off'; },
  /** What the track shows there: what that Red makes of white. */
  color: p => warmed([1, 1, 1], RED.value(p)),
};

/* Keyboard: off and the four Extra Dim levels on the left half, macOS's own range, even to the eye, on the right. */
const LEVELS = [0, .1, .2, .3, .4, .5], TICKS = [0, 2, 4, 9, 21, 54], LEAST = TICKS[5], FULL = 336;
const nearest = p => p < .5 ? Math.round(p * 10) / 10 : p;
/** The keys' light there, in the ticks of their dimmer. */
const ticks = p => {
  if (p >= .5) return LEAST * (FULL / LEAST) ** (2 * p - 1);
  const k = clamp(Math.floor(p * 10 + 1e-9), 0, 4);
  return mix(TICKS[k], TICKS[k + 1], p * 10 - k);
};
export const KEYBOARD = {
  top: 1,
  value: p => p,
  place: p => p,
  rest: nearest,
  /** The thumb under a hand: it lingers at each level and is quicker between them, so a level is felt without a jump. */
  follow: p => { if (p >= .5) return p; const k = Math.floor(p * 10 + 1e-9), t = p * 10 - k; return (k + Math.max(0, t - .55 * Math.sin(2 * Math.PI * t) / (2 * Math.PI))) / 10; },
  next: (p, by) => by > 0 ? LEVELS.find(l => l > p + .004) ?? p + .05 : p > .504 ? Math.max(.5, p - .05) : LEVELS.findLast(l => l < p - .004) ?? 0,
  spoken: p => {
    p = nearest(p);
    if (p < .5) return p ? `Extra Dim ${p * 10}` : 'Off';
    return share(.01 + .99 * Math.log(Math.round(ticks(p)) / LEAST) / Math.log(FULL / LEAST));       // of macOS's own range, which starts at 1%
  },
  /** What the track shows there: the keys' glow. */
  color: p => Array(3).fill(p < .5 ? .1 + .48 * p : .34 + 1.32 * (p - .5)),
  /** The light the keys give there, in linear light, 1 at full. macOS's dimmest is .16, Extra Dim 1 is .006. */
  light: p => ticks(p) / FULL,
};
