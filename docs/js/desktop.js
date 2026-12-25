/**
 * The picture on the Mac's display, a screenshot of the owner's desktop: all that the page has to know of what is in it. For another screenshot
 * these are the numbers to change, and no others. tools/film/mac makes the pictures themselves, img/mac/desktop-*.webp.
 */

/** Its height for its width. */
export const SHAPE = 2214 / 3420;
/**
 * Where in its width the display begins. The picture is as high as the display and a little wider: these 18 px fall off at the left, and with them the
 * last letter of a word that the desktop's own edge had cut. What is still too much falls off at the right.
 */
export const FROM = 18 / 3420;

/** A place in it, from its left, top, right and foot in the copy that is 2000 x 1295: { x, y, width, height } in parts of its width and height. */
const place = (left, top, right, foot) => ({ x: left / 2000, y: top / 1295, width: (right - left) / 2000, height: (foot - top) / 1295 });
/** Where Red Light's panel hung when the screenshot was taken, and the highlight behind its menu bar icon. */
export const PANEL = place(1430, 42, 1785, 494), ICON = place(1428, 6, 1474.8, 33.7);

/** What the panel says by the clock in its menu bar: an hour from then, and the next sunrise. */
export const IN_AN_HOUR = '10:58\u202fPM', SUNRISE = '7:19\u202fAM';
