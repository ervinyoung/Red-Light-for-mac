/** Red Light's panel, live: liquid glass over a Mac's display, from its menu bar icon to the visitor's hand. */

import { createFace } from './face.js?v=68564163';
import { createSlab, REACH, SEES } from './slab.js?v=68564163';
import { glassAt, WIDE, TALL } from './journey.js?v=68564163';
import { soon } from './spring.js?v=68564163';
import { onto, put, inverse, between, box, css } from './place.js?v=68564163';
import { PANEL } from '../desktop.js?v=68564163';
import { whenDensityChanges } from '../gl.js?v=68564163';
import { warmed } from '../warmth.js?v=68564163';

/**
 * Puts the panel in `host`, a positioned element over `scene`: a WebGL canvas that may change every frame. The scene must show the desktop
 * already warmed by Red, in Display P3 where WebGL can (P3 in warmth.js); the panel warms itself. It joins the host with its first place.
 *
 * - `frame()` is called when the panel needs a frame: draw the scene, then call `draw()`, in one task, because a WebGL canvas can only be read
 *   until its task ends.
 * - `taken()` hears the visitor's hand on a control. From then on `show` leaves the levels to them, until `reset()`.
 */
export function createPanel(host, scene, { frame, taken }) {
  const root = document.createElement('section'), canvas = document.createElement('canvas');
  root.className = 'rl-panel';
  root.setAttribute('aria-label', 'The Red Light panel');
  canvas.className = 'rl-glass';
  canvas.setAttribute('aria-hidden', 'true');

  let out = 0, lift = 0, there = 1, theirs = false, busy = false, high = TALL, slab, cold, home, nearest, lifted, area, seen;
  const ask = () => { if (lifted && !busy) soon(frame); };
  const face = createFace(root, {
    changed: ask,
    taken() { if (!theirs) { theirs = true; taken(); } },
  });

  /* Solid, for whoever asked for it; plain CSS where the glass can't be drawn. */
  const plain = ['(prefers-reduced-transparency: reduce)', '(prefers-contrast: more)'].map(q => matchMedia(q));
  function begin() {
    slab = null; cold = true;
    if (!plain.some(q => q.matches)) try { slab = createSlab(canvas, [WIDE, TALL], ask); } catch (error) { console.warn(error); }
    ask();
  }
  for (const q of plain) q.addEventListener('change', begin);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); slab = null; ask(); });
  canvas.addEventListener('webglcontextrestored', begin);

  /** All the places the panel goes and so many of its points around them, within the host, in whole px: left, top, width, height. */
  function around(points) {
    const reach = points * lifted.width / WIDE, corners = [...home, ...box(lifted)];
    const [[left, right], [top, foot]] = [host.clientWidth, host.clientHeight].map((most, i) => {
      const at = corners.map(corner => corner[i]);
      return [Math.max(Math.floor(Math.min(...at) - reach), 0), Math.min(Math.ceil(Math.max(...at) + reach), most)];
    });
    return [left, top, right - left, foot - top];
  }
  /** All that hangs on the display's density: the panel's place, because its thin lines are sharp only on whole dots, and how many of those the glass has. */
  function fit() {
    if (!nearest) return;
    const crisp = v => Math.round(v * devicePixelRatio) / devicePixelRatio;
    lifted = { ...nearest, x: crisp(nearest.x), y: crisp(nearest.y) };
    area = around(REACH); seen = around(SEES);
    const [left, top, width, height] = area;
    Object.assign(canvas.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    canvas.width = Math.round(width * devicePixelRatio); canvas.height = Math.round(height * devicePixelRatio);
    root.style.setProperty('--u', `${lifted.width / WIDE}px`);
  }

  function draw() {
    if (!lifted) return;
    busy = true;
    const glass = glassAt(out, high), { words } = glass, point = lifted.width / WIDE;
    const place = onto(between(home, box(lifted), lift), WIDE, TALL);
    const corners = box({ ...glass.face, height: glass.face.width * TALL / WIDE }).map(corner => put(place, ...corner));
    const legible = .74 + .26 * face.tone();               // how much of white the quiet words are, lifted; the app's own is too faint to read here
    root.style.transform = css(corners, WIDE * point, TALL * point);
    root.style.setProperty('--quiet-share', `${(100 * (.55 + (legible - .55) * lift)).toFixed(1)}%`);
    root.style.setProperty('--lift', lift.toFixed(4));
    root.style.opacity = words;
    root.style.visibility = words ? '' : 'hidden';
    root.inert = lift < .98 || there < 1;                 // until it has all but arrived: on a panel that moves, a finger comes down on one control and lifts from another
    root.classList.toggle('glazed', !!slab);
    canvas.style.visibility = slab && out ? '' : 'hidden';              // Chromium paints a lost one white
    if (slab && (out || cold)) {                          // the first time takes a moment, so it is while there is nothing to see yet
      cold = false;
      const at = scene.getBoundingClientRect(), from = host.getBoundingClientRect();
      slab({
        scene, under: [at.left - from.left - host.clientLeft, at.top - from.top - host.clientTop, at.width, at.height], area, seen,
        place, back: inverse(place), glass, lift, white: warmed([1, 1, 1], face.tone()), quiet: legible,
      });
    }
    busy = false;
  }

  new ResizeObserver(() => { const now = root.offsetHeight / (lifted?.width / WIDE); if (now && Math.abs(now - high) > .3) { high = now; ask(); } }).observe(root);
  whenDensityChanges(() => { fit(); ask(); });
  begin();

  return {
    /**
     * Where things are, in the host's css px. `picture`: the four corners of the whole desktop picture as the scene shows it (top left, top
     * right, bottom right, bottom left), even where it cuts them off. `lifted`: { x, y, width } of the panel nearest the viewer; it is TALL for
     * WIDE, as in journey.js. This empties the glass: draw before the task ends.
     */
    place({ picture, lifted: { x, y, width } }) {
      const desktop = onto(picture);
      home = box(PANEL).map(([u, v]) => put(desktop, u, v));
      nearest = { x, y, width, height: width * TALL / WIDE };
      fit();
      if (!root.isConnected) host.append(canvas, root);   // only now: its size hangs on its place, and without one it would push the page about
    },
    /**
     * The whole state, at once: how far the panel is `out` of its icon, 0 to 1 (at its real place), and its `lift` from there to the viewer, 0 to
     * 1; the levels, `red` 0 to 1 and `keyboard` the thumb's place (see scales.js); how much a hand holds each thumb, `redGrip` and
     * `keyboardGrip`, 0 to 1 (a spring may pass 1); and `stage`, how much of everything is there: on its way out the panel takes no hand. Call
     * `draw()` after it.
     */
    show({ out: from, lift: up, stage, red, keyboard, redGrip, keyboardGrip }) {
      busy = true;                                        // the caller draws
      out = from;
      lift = up;
      there = stage;
      if (!theirs) face.put({ red, keyboard }, { red: redGrip, keyboard: keyboardGrip });
      busy = false;
    },
    draw,
    reset() { theirs = false; face.reset(); },
    get levels() { return face.levels(); },
    get holds() { return face.holds(); },
  };
}
