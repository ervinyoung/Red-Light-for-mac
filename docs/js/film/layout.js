/** Where the Mac and the panel are on a stage of any size: one function without corners, so that nothing jumps while a window is resized. */

import { FRAME } from '../mac/mac.js?v=68564163';
import { clamp, mix, smooth } from '../math.js?v=68564163';
import { TALL, WIDE } from '../panel/journey.js?v=68564163';

/** The panel's height for its width, and the least it is wide above the lid. */
const SHAPE = TALL / WIDE, LEAST = 260;

/** The Mac's canvas, { x, y, width, height } in css px. The stage's padding is the black around the Mac's front edge: css/film.css has it, for the words' sake. */
export function macIn(stage) {
  const { ratio, front: [from, to], foot } = FRAME, black = getComputedStyle(stage);
  const [left, right, below] = [black.paddingLeft, black.paddingRight, black.paddingBottom].map(parseFloat);
  const width = Math.round((stage.clientWidth - left - right) / (to - from)), height = Math.round(width / ratio);
  return { x: Math.round(left - from * width), y: Math.round(stage.clientHeight - below - foot * height), width, height };
}

/**
 * The panel nearest the viewer, { x, y, width }. `display` is the open display's four corners on the stage, from the top left clockwise.
 * It hangs under the menu bar, over the lid's right edge. Where it would cover more than half of the display, and there is room above the lid,
 * it rises there: in the middle, narrower than the lid, its foot over the top third of the display.
 */
export function panelIn(stage, [[left, top], [right], [, foot]]) {
  const across = right - left, high = foot - top, rim = FRAME.rim * across, lid = across + 2 * rim;
  const wide = clamp(Math.min(200 + .154 * across, (.955 * high - 12) / SHAPE), 240, 400);          // its foot clear of the display's
  const edge = Math.min(right + rim + clamp(wide - .394 * across, 30, 40), stage.clientWidth - 16);
  const above = smooth(.5, .58, (right - edge + wide) / across) * smooth(.5, .95, (top + high / 3) / (SHAPE * LEAST));
  const width = mix(wide, clamp(.86 * lid, Math.min(LEAST, lid - 16), 320), above);
  return {
    x: mix(edge - width, (left + right - width) / 2, above),
    y: mix(top + .045 * high, Math.max(top + high / 3 - SHAPE * width, 4), above),
    width,
  };
}
