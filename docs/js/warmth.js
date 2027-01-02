/**
 * What the app's Red does to a color: the one place that knows the engine's curve, warmthCurve in engine/redlight.swift.
 * Red turns down the green and blue of the display itself, and a Mac's display is Display P3. So colors here are coded, 0 to 1, in its primaries.
 */
import { clamp, mix } from './math.js?v=68564163';

/** Whether WebGL can draw in Display P3. Where it can't, what is drawn must be brought back to sRGB. */
export const P3 = 'drawingBufferColorSpace' in (globalThis.WebGL2RenderingContext?.prototype ?? {});

/** What a Red of 0 to 1 does: colors go to gray by `tint` first, then `green` and `blue` are what is left of those two. */
export function warmth(red) {
  const w = clamp(red, 0, 1), under = Math.min(w / .6, 1), past = Math.max(w - .6, 0) / .4, tint = .5 * past;
  return { tint, green: (1 - .4 * under - .25 * past) * (1 - tint), blue: 1 - under };
}

/** A color, [r, g, b], as the display shows it at that Red. */
export function warmed([r, g, b], red) {
  const { tint, green, blue } = warmth(red), gray = .3 * r + .59 * g + .11 * b, fade = c => mix(c, gray, tint);
  return [fade(r), fade(g) * green, fade(b) * blue];
}

/** The same in GLSL. `w` is warmth's (tint, green, blue, 0). */
export const WARMED = `
vec3 warmed(vec3 c, vec4 w) { return mix(c, vec3(dot(c, vec3(.3, .59, .11))), w.x) * vec3(1, w.yz); }
`;

const NAMED = CSS.supports('color', 'color(display-p3 1 1 1)');
/** A color, [r, g, b], for CSS. */
export function ink(color) {
  return NAMED ? `color(display-p3 ${color.map(v => +v.toFixed(4)).join(' ')})` : `rgb(${color.map(v => Math.round(255 * v)).join(' ')})`;
}
