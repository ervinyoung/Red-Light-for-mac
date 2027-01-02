import { drag } from '../drag.js?v=68564163';
import { clamp } from '../math.js?v=68564163';
import { Spring } from './spring.js?v=68564163';

/* The app's springs: under a hand, let go, and the thumb as it is taken. */
const FOLLOWS = { response: .1, damping: .9 }, SETTLES = { response: .36, damping: .82 }, HOLDS = { response: .3, damping: .6 };
/* How many steps a key takes. */
const KEYS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3, Home: -Infinity, End: Infinity };
const FINGER = 22;                                        // px round the thumb's center in which a finger takes hold of it

/**
 * Makes an element a slider: mouse, finger, pencil, keyboard and VoiceOver, with a thumb that has weight.
 * It writes the thumb's place to --p and its hold to --grip: 0 at rest, 1 held, a little past it as it springs. The element's --inset is
 * how far, as a share of its width, the thumb's center stays from its ends.
 *
 * Places run from 0 to `top`. `follow` bends the thumb's path under the pointer, `rest` is where it settles, `next` one step up or down from
 * a place and `spoken` its value in words. `placed(p, goal)` hears every move of the thumb and where it is headed, which is what VoiceOver
 * says. `taken()` hears that a hand has the slider, or a key, before anything changes. `chosen(goal)` hears what the visitor chose, once they let
 * go; a click that moves nothing chooses nothing.
 */
export class Slider {
  #spring; #grip; #goal; #held = false; #moves = false; #lent = 0;       // whether a hand is on the thumb and moves it, and how much the film's own holds it

  constructor(el, { top, at, rest, next, spoken, follow = p => p, placed, taken, chosen = () => {} }) {
    Object.assign(this, { el, top, rest, next, spoken, follow, placed, taken, chosen });
    this.#spring = new Spring(at, { near: top / 2000, moved: p => this.#show(p) });
    this.#grip = new Spring(0, { near: .002, moved: g => el.style.setProperty('--grip', g.toFixed(4)) });
    for (const [name, value] of Object.entries({ role: 'slider', tabindex: 0, 'aria-valuemin': 0, 'aria-valuemax': 100 })) el.setAttribute(name, value);
    drag(el, e => this.#press(e));
    el.addEventListener('keydown', e => this.#key(e));
    this.put(at, 0);
  }
  /** Goes to a place by itself. */
  glide(p, how = SETTLES) { this.#head(p); this.#spring.to(p, how); }
  /** Puts the thumb there now, held that much. While a finger is on it, the lens is the finger's, and then goes back to that much as softly as ever. */
  put(p, grip) {
    this.#head(this.rest(p));
    this.#spring.set(p);
    this.#lent = grip;
    if (this.#held) return;
    if (this.#grip.rests) this.#grip.set(grip); else this.#grip.to(grip, HOLDS);
  }
  /** Whether a visitor's hand moves it. One that only rests on the thumb changes nothing, as in the app. */
  get held() { return this.#held && this.#moves; }
  /** Lets go of a thumb that `put` left held, or between two places: it settles. */
  release() {
    this.#lent = 0;
    if (this.#held) return;
    this.#grip.to(0, HOLDS);
    if (this.#spring.rests) this.glide(this.#goal);
  }

  #head(p) {
    this.#goal = p;
    this.el.setAttribute('aria-valuenow', Math.round(p / this.top * 100));
    this.el.setAttribute('aria-valuetext', this.spoken(p));
  }
  #show(p) {
    p = clamp(p, 0, this.top);
    this.el.style.setProperty('--p', (p / this.top).toFixed(5));
    this.placed(p, this.#goal);
  }
  #hold(held) {
    if (held === this.#held) return;
    this.#held = held;
    this.#grip.to(held ? 1 : this.#lent, HOLDS);
  }

  /** A hand comes down: what it does from here, as js/drag.js tells it. By the thumb, that keeps its place under the hand. Beside it, the thumb comes. */
  #press(down) {
    const { el, top } = this, x0 = down.clientX, mouse = down.pointerType === 'mouse';
    const inset = parseFloat(getComputedStyle(el).getPropertyValue('--inset'));
    const box = () => el.getBoundingClientRect();          // asked for anew: the track moves under the hand while the panel comes to the viewer
    const under = x => { const { left, width } = box(); return ((x - left) / width - inset) / (1 - 2 * inset) * top; };
    const off = under(x0) - this.#spring.at, away = Math.abs(off) / top * (1 - 2 * inset);         // the same as a share of the width, like --inset
    let onThumb = away <= Math.max(inset, mouse ? 0 : FINGER / box().width), before, dragged = false;
    const bring = x => {
      const p = this.follow(clamp(under(x) - (onThumb ? off : 0), 0, top));
      dragged = this.#moves = true;
      this.#head(this.rest(p));
      this.#spring.to(p, FOLLOWS);
    };
    if (onThumb) this.#hold(true);
    return {
      taken: x => {
        this.taken();
        this.#hold(true);
        before = this.#goal;
        if (x === x0) onThumb = away <= inset;             // a tap: on a phone the next dot is within a finger's hold of the thumb
        if (!onThumb || x !== x0) bring(x);
      },
      moved: bring,
      left: kept => {
        this.#hold(false);
        this.#moves = false;
        if (before === undefined) return;                  // it was never taken
        this.glide(kept ? this.#goal : before);
        if (kept && dragged) this.chosen(this.#goal);
      },
    };
  }
  #key(e) {
    const steps = KEYS[e.key];
    if (!steps || e.metaKey || e.ctrlKey || e.altKey) return;      // with those, a key is the browser's
    e.preventDefault();
    this.taken();
    let to = steps < 0 ? 0 : this.top;
    if (isFinite(steps)) { to = this.#goal; for (let n = Math.abs(steps); n--;) to = clamp(this.next(to, Math.sign(steps)), 0, this.top); }
    this.#choose(to);
  }
  #choose(p) { this.glide(p); this.chosen(p); }
}
