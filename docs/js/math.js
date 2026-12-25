/** The three small functions that everything drawn here shares. */

export const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
/** From `a` to `b`, `t` of the way. */
export const mix = (a, b, t) => a + (b - a) * t;
/** 0 up to `from` and 1 past `to`, with an even curve between them, as GLSL's smoothstep has it. */
export const smooth = (from, to, v) => { const t = clamp((v - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };
