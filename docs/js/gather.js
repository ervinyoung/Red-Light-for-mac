/**
 * The app's glow: while a hand has the Red slider, the red gathers in the middle of the display, in a rounded rectangle with a soft outline, and the edges
 * have less of it. Let go, and it goes on over the edges too. The twin of GlowMotion in app/Glow.swift, which says why it moves as it does: the owner set
 * these values by eye, so change both together. Lengths are in shares of the display's shorter side, times in seconds.
 */
const INSET = .06, FADE = .31, CORNER = .046, LIGHTER = .45, WAIT = .23, FILL = .7;
const POWER = 2.4, RADIUS = CORNER + FADE / 2;
const FOLLOW = .2, EASE = .9, CLICK = .22, LATE = .22;
/** The red around the middle, as points from inside the outline out to the corners: how many, and how far outside the outline the first and the last lie. */
export const POINTS = 24, FROM = -FADE / 2, TO = Math.max((INSET + RADIUS) * 2 ** (1 / POWER) - RADIUS, INSET);
/** The outline, for js/mac/shaders.js. */
export const OUTLINE = { INSET, RADIUS, POWER, FROM, TO };

const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
/** How far along the points each is, 0 to 1, and how much of it is the edges'. */
const ALONG = Array.from({ length: POINTS }, (_, i) => i / (POINTS - 1)), OUTER = ALONG.map(a => smooth(a * (TO - FROM) / FADE));

/** One step of a spring that never overshoots, { x, v }, toward `goal`. */
function spring(at, goal, response, dt) {
  const w = 2 * Math.PI / response, d = at.x - goal, c = at.v + w * d, e = Math.exp(-w * dt);
  at.x = goal + (d + c * dt) * e;
  at.v = (at.v - w * c * dt) * e;
}

export class Gather {
  #middle; #edges; #was; #goal; #held = false; #since = 0; #click = true; #pace = EASE; #still;

  /** On an even display at a Red of 0 to 1. `still`: with Reduce Motion the edges all turn together. */
  constructor(red, still = false) {
    this.#middle = { x: red, v: 0 };
    this.#edges = ALONG.map(() => ({ x: red, v: 0 }));
    this.#was = ALONG.map(() => red);
    this.#goal = red;
    this.#still = still;
  }
  /** Another one that is as far as this, and goes on by itself. */
  copy(still = false) {
    const next = new Gather(this.#goal, still);
    next.#middle = { ...this.#middle };
    next.#edges = this.#edges.map(edge => ({ ...edge }));
    next.#was = [...this.#was];
    next.#held = this.#held; next.#since = this.#since; next.#click = this.#click; next.#pace = this.#pace;
    return next;
  }

  /** A hand has the slider, at this Red. */
  follow(red) {
    this.#goal = red;
    if (this.#held) return;
    this.#held = true; this.#click = true; this.#since = 0; this.#pace = EASE;
    this.#was = this.#edges.map(edge => edge.x);
  }
  /** It let go, and this is the Red to end on. */
  release(red) {
    if (this.#held) { this.#held = false; this.#since = 0; }
    this.#goal = red;
  }

  /** Where a point of the edges belongs while the slider is held: never redder than it was, and lighter than the middle. A click leaves it as it was. */
  #rest(i) {
    const goal = this.#goal, was = this.#was[i], least = goal * (1 - LIGHTER);
    return Math.min(was, !this.#click ? least : was > goal + .01 ? Math.max(least, 2 * goal - was) : was);
  }
  step(dt) {
    const last = POINTS - 1, middle = this.#middle, edges = this.#edges;
    this.#since += dt;
    if (this.#held && this.#click && this.#since > CLICK) {
      const far = this.#rest(last);
      this.#click = false;
      if (far - this.#rest(last) > .02) this.#pace = EASE;
    }
    /* To a lighter red the edges set out with the middle and stay ahead of it, or the whole display would be the new red for a moment. */
    if (this.#held && middle.x > this.#goal + .01) edges.forEach(({ x }, i) => {
      const rest = this.#rest(i);
      if (x > rest) this.#pace = Math.max(.75 * FOLLOW, Math.min(this.#pace, .9 * FOLLOW * Math.sqrt((x - rest) / (middle.x - this.#goal))));
    });
    spring(middle, this.#goal, FOLLOW, dt);
    edges.forEach((edge, i) => {
      const waits = this.#held || this.#since < WAIT + (this.#still ? 0 : LATE * ALONG[i]);
      spring(edge, waits ? this.#rest(i) : this.#goal, waits ? this.#pace : FILL, dt);
    });
    const there = ({ x }) => Math.abs(x - this.#goal) < .001;
    if (!this.#held && this.#since > WAIT + LATE && there(middle) && edges.every(there)) for (const part of [middle, ...edges]) { part.x = this.#goal; part.v = 0; }
  }

  /** Even again, on the red the hand let go at. */
  get settled() { return !this.#held && [this.#middle, ...this.#edges].every(({ x }) => x === this.#goal); }
  /** The Red in the middle, 0 to 1, and at each of the points around it. */
  get middle() { return this.#middle.x; }
  get around() { return this.#edges.map(({ x }, i) => this.#middle.x + (x - this.#middle.x) * OUTER[i]); }
}
