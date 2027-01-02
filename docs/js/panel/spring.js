/** Springs in Apple's terms, response in seconds and damping as a ratio, and the one frame that they and the drawing share. */

import { clamp } from '../math.js?v=68564163';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* In a frame every spring takes its step first. Then what was asked for is drawn, once, so nothing on the screen is a frame behind. */
const moving = new Set(), drawings = new Set();
let frame = 0;
function next() { frame ||= requestAnimationFrame(now => {
  frame = 0;
  for (const spring of moving) spring.step(now);
  const due = [...drawings];
  drawings.clear();
  for (const draw of due) draw();
  if (moving.size) next();
}); }
/** Draws in the next frame, or at the end of this one's steps. */
export function soon(draw) { drawings.add(draw); next(); }

export class Spring {
  #last = 0; #k = 0; #c = 0; #goal; #speed = 0;

  /** `near` is how close counts as there; `moved` hears every step. */
  constructor(at, { near, moved }) { Object.assign(this, { at, near, moved }); this.#goal = at; }

  /** Moves toward a goal from wherever it is, at whatever speed it has. */
  to(goal, { response, damping }) {
    if (reduced.matches) { response = Math.min(response, .3); damping = 1; }
    this.#goal = goal;
    this.#k = (2 * Math.PI / response) ** 2; this.#c = 4 * Math.PI * damping / response;
    if (moving.has(this)) return;
    this.#last = performance.now();
    moving.add(this);
    next();
  }
  /** Goes there at once and stays. */
  set(at) { this.#stop(at); this.moved(at); }
  get rests() { return !moving.has(this); }

  step(now) {
    const passed = clamp(now - this.#last, 0, 50) / 1000, steps = Math.max(1, Math.round(passed * 500)), h = passed / steps;
    this.#last = now;
    for (let n = 0; n < steps; n++) {
      this.#speed += (this.#k * (this.#goal - this.at) - this.#c * this.#speed) * h;
      this.at += this.#speed * h;
    }
    if (Math.abs(this.#goal - this.at) < this.near && Math.abs(this.#speed) < this.near * 20) this.#stop(this.#goal);
    this.moved(this.at);
  }
  #stop(at) { moving.delete(this); this.at = this.#goal = at; this.#speed = 0; }
}

/** Where a spring let go at 0 with goal 1 is after `t` seconds: the same motion, for a film that must know any moment at once. */
export function sprung(t, { response, damping }) {
  if (t <= 0) return 0;
  const w = 2 * Math.PI / response, z = Math.min(damping, 1), d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (d ? Math.cos(d * t) + z * w / d * Math.sin(d * t) : 1 + w * t);
}
