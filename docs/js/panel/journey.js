/** The panel's way from its menu bar icon to the visitor: where and what the glass is at every moment of it. Lengths are the panel's points. */

import { ICON, PANEL } from '../desktop.js?v=68564163';
import { mix, smooth } from '../math.js?v=68564163';

/** The app's panel, unfolded: its width, its height as measured in a screenshot, and the radius of its corners. */
export const WIDE = 303, TALL = 385.7915;
const RADIUS = 17;

/* Its icon's highlight, as the panel's own points have it: from the panel's corner on the desktop, in the panel's size there. */
const across = u => (u - PANEL.x) / PANEL.width * WIDE, down = v => (v - PANEL.y) / PANEL.height * TALL;
const FROM = { left: across(ICON.x), top: down(ICON.y), right: across(ICON.x + ICON.width), foot: down(ICON.y + ICON.height) };

/** The glass when it is so far `out` of the icon, 0 to 1 (at its real place on the display), for a panel that is `high` points tall by now. */
export function glassAt(out, high) {
  // It runs out of the icon like a drop: its foot falls first, then its top lets go of the menu bar, and it spreads as it falls.
  const foot = mix(FROM.foot, high, out * (.5 + 2 * out - 1.5 * out * out)), top = mix(FROM.top, 0, smooth(.08, .48, out));
  const left = mix(FROM.left, 0, out), right = mix(FROM.right, WIDE, smooth(.12, 1, out));
  const width = right - left, height = foot - top, radius = mix(Math.min(width, height) / 2, RADIUS, smooth(.1, .8, out));
  const inside = .3 * (radius - RADIUS * width / WIDE);
  return {
    x: left, y: top, width, height, radius,
    /** Where the panel's face lies: clear of the corners as long as they are rounder than its own. */
    face: { x: left + inside, y: top + inside, width: width - 2 * inside },
    alpha: smooth(0, .12, out),
    /** A drop is clear and round; on the display it is frosted and flat. */
    drop: 1 - smooth(.15, .6, out),
    /** How much its words show. */
    words: smooth(.28, .78, out),
  };
}
