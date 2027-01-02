/** Where the panel is: flat places on a display seen in perspective, as 3 x 3 matrices, [a b c d e f g h 1] by rows. */

import { mix } from '../math.js?v=68564163';

/** The matrix that puts a rectangle, w by h, on four corners: top left, top right, bottom right, bottom left. */
export function onto([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], w = 1, h = 1) {
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const ax = x1 - x2, bx = x3 - x2, ay = y1 - y2, by = y3 - y2, det = ax * by - bx * ay;
  const g = (sx * by - bx * sy) / det, k = (ax * sy - sx * ay) / det;
  return [(x1 - x0 + g * x1) / w, (x3 - x0 + k * x3) / h, x0, (y1 - y0 + g * y1) / w, (y3 - y0 + k * y3) / h, y0, g / w, k / h, 1];
}
export function put(m, x, y) {
  const z = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / z, (m[3] * x + m[4] * y + m[5]) / z];
}
export function inverse([a, b, c, d, e, f, g, h, i]) {
  const m = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  return m.map(v => v / m[8]);
}
/**
 * How css puts an element of that size on four corners. It only moves and sizes it: the display's own slant would shift the panel's words by an
 * eighth of a pixel, and under it Chromium draws thin strokes at half their width.
 */
export function css([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], width, height) {
  const wide = (x1 - x0 + x2 - x3) / 2, high = (y3 - y0 + y2 - y1) / 2, n = v => +v.toFixed(5);
  const x = (x0 + x1 + x2 + x3) / 4 - wide / 2, y = (y0 + y1 + y2 + y3) / 4 - high / 2;
  return `translate(${n(x)}px, ${n(y)}px) scale(${n(wide / width)}, ${n(high / height)})`;
}
export const box = ({ x, y, width, height }) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
/** On the way from one set of corners to another, `t` of the way as the eye has it: it grows by the same factor in every step. */
export function between(from, to, t) {
  const wide = q => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), a = wide(from), b = wide(to);
  const s = Math.abs(b / a - 1) < 1e-3 ? t : (a * (b / a) ** t - a) / (b - a);
  return from.map((p, i) => p.map((v, k) => mix(v, to[i][k], s)));
}
