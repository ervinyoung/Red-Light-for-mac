/**
 * Where everything is. The Mac was traced for one camera, in a stage of 1440 by 900 px. Here a point of the room (in centimeters) finds its
 * place in that stage, and the stage its place in a canvas.
 */
import model from './model.js?v=68564163';
import { FROM, SHAPE } from '../desktop.js?v=68564163';

/** How much smaller the Mac is where the camera starts from. */
const AWAY = .07;

const { eye, right, up, fwd, focal, center, hinge, base } = model;
/** The part of the stage that a canvas shows: the open Mac, with a little room around it. */
const [X, Y, WIDTH, HEIGHT] = model.stage;
/** The display on the lying lid. Like every flat place there it is a box: its middle, x and how far from the hinge, and half its size. */
export const { DISPLAY } = model.marks;
/** The box of a part of the display's picture, which is { x, y, width, height } in parts of the whole one. */
export function pictured({ x, y, width, height }) {
  const [middle, along, wide, high] = DISPLAY, across = high / SHAPE;                      // half the picture's width, for it is as high as the display
  return [middle - wide + across * (2 * (x - FROM) + width), along + high * (1 - 2 * y - height), across * width, high * height];
}
/** The whole of it, whose sides reach past the display's. */
export const PICTURE = pictured({ x: 0, y: 0, width: 1, height: 1 });

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Where in the stage the camera sees a point of the room. */
function seen(point) {
  const from = point.map((v, i) => v - eye[i]), away = dot(from, fwd) / focal;
  return [center[0] + dot(from, right) / away, center[1] - dot(from, up) / away];
}

/** The lid's angle in radians when it is open this far, 0 to 1. */
export const angleOf = open => open * model.open * Math.PI / 180;

/** Where in the stage a place of the lid is: `x`, and as it lies shut how far from the hinge and how high. */
function onLid(x, along, high, open) {
  const angle = angleOf(open), cos = Math.cos(angle), sin = Math.sin(angle), above = high - hinge[1];
  return seen([x, hinge[0] - along * cos + above * sin, hinge[1] + along * sin + above * cos]);
}

/** Where in the stage the corners of a box on the display's glass are, from the top left clockwise. */
export const cornersOf = ([x, along, wide, high], open) =>
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([side, end]) => onLid(x + side * wide, along + end * high, model.marks.PANE_Z[0], open));

const across = x => (x - X) / WIDTH, down = y => (y - Y) / HEIGHT;
/**
 * Where the Mac lies in a canvas, in parts of its width and height: the open base's front edge, and its foot. `rim`: how wide the lid is beside the
 * display, in widths of that.
 */
export const FRAME = {
  ratio: WIDTH / HEIGHT, front: [across(base.left), across(base.right)], foot: down(base.foot),
  rim: (model.marks.SIDE[0] - DISPLAY[2]) / (2 * DISPLAY[2]),
};

/**
 * The stage in a canvas of `width` by `height` css px, as large as fits once the `camera` has come all the way, 0 to 1. `place` takes a point of the
 * stage to the canvas. The lens is so long that from further back the Mac is the same picture, only smaller, around where its front edge stands.
 */
export function viewIn(width, height, camera = 1) {
  const full = Math.min(width / WIDTH, height / HEIGHT), less = (1 - camera) * AWAY * full, scale = full - less;
  const left = (width - WIDTH * full) / 2 - X * full + less * (base.left + base.right) / 2;
  const top = (height - HEIGHT * full) / 2 - Y * full + less * base.foot;
  return { width, height, scale, place: ([x, y]) => [left + x * scale, top + y * scale] };
}
