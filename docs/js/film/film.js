/**
 * The opening: a shut Mac under the words. It opens, its display loses its blue and gets a little of it back, its keys go dim, and then the panel on it is the visitor's.
 * This hides loading, the clock, pause and replay, the visitor's hand, and what stands there when something is missing.
 */

import { Gather } from '../gather.js?v=68564163';
import { createMac } from '../mac/mac.js?v=68564163';
import { clamp } from '../math.js?v=68564163';
import { createPanel } from '../panel/createPanel.js?v=68564163';
import { KEYBOARD } from '../panel/scales.js?v=68564163';
import { createButton } from './button.js?v=68564163';
import { macIn, panelIn } from './layout.js?v=68564163';
import { score, AGAIN, OPENS, ARRIVED, LENGTH } from './score.js?v=68564163';

const WHAT = 'A MacBook Pro opens. Its screen goes from full color to deep red, then back to a softer red, and its keys go dim.';
/** How bright the keys look at a place on their slider: to the eye, lightness is the cube root of light, so every step down shows. */
const look = place => Math.cbrt(KEYBOARD.light(place));
/** How far the keys are behind the thumb, in seconds. */
const BEHIND = .08;
/** Over how much of its time the film comes to rest where it has to wait, in seconds. */
const BRAKES = .3;

/** Plays the film in `section`, once, as soon as it is seen. `?t=4.2` holds it at that moment. */
export function film(section) {
  const page = document.documentElement, words = section.querySelector('h1');
  if (!page.classList.contains('plays')) return;             // this browser has the still

  const stage = document.createElement('div'), canvas = document.createElement('canvas');
  stage.className = 'stage';
  stage.style.visibility = 'hidden';                         // until there is a Mac to show: `step` uncovers it
  canvas.role = 'img';
  stage.append(canvas);
  section.append(stage);

  const calm = matchMedia('(prefers-reduced-motion: reduce)'), held = new URLSearchParams(location.search).get('t');
  const contrast = matchMedia('(prefers-contrast: more)');
  let t = Number(held) || 0, playing = held === null, taken = false;       // where the film is, and whether the levels are the visitor's
  let loaded = false, seen = false, near = false, lost = 0;                // what it waits for
  let frame = 0, last = 0, drawn, lit, own;                                 // `own`: the red under the visitor's hand

  /** Puts the Mac where a stage of this size wants it, and returns the place. */
  function seat() {
    const { x, y, width, height } = macIn(stage);
    Object.assign(canvas.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
    return [x, y];
  }

  seat();                                                    // first, because the Mac loads pictures for the size it finds
  const mac = createMac(canvas);
  const button = createButton(stage, () => {
    playing = over() || !playing;
    if (t >= end()) t = AGAIN;
    wake();
  });
  const panel = createPanel(stage, canvas, {
    frame() { if (drawn !== document.timeline.currentTime) step(performance.now()); },      // the film may have drawn this frame already
    taken() { taken = playing = true; wake(); },             // the film stops at the levels, and goes on with the rest
  });

  const end = () => taken ? ARRIVED : LENGTH;
  /** It is still the end while that fades out to be played again: its button is Replay until the film begins, so that pressing twice is pressing once. */
  const over = () => t < 0 || t >= end();
  const until = () => t > OPENS || loaded && near ? end() : OPENS;
  const goes = () => playing && seen && t < until();
  /** How fast the clock runs: evenly, but it doesn't stop dead for a wait, because the camera is still on its way. */
  const pace = () => until() === OPENS ? Math.sqrt(Math.min((OPENS - t) / BRAKES, 1)) : 1;
  /** Asks for the next frame. The clock runs on from the last one: what it took to draw that is part of the film's time. */
  function next() { if (!frame && seen && !lost) frame = requestAnimationFrame(step); }
  /** Sets the clock going again after a rest, which is not. */
  function wake() { if (!frame) last = performance.now(); next(); }

  /** Moves the clock and puts its moment on the stage. */
  function step(now) {
    cancelAnimationFrame(frame);
    frame = 0;
    if (lost || !stage.isConnected) return;                  // there is nothing to draw with, or no more to draw on
    drawn = document.timeline.currentTime;
    const passed = clamp(now - last, 0, 50) / 1000;          // a late frame holds the film up, it never skips
    last = now;
    if (goes()) {
      const moment = Math.min(t + passed * pace(), until());
      if (t < 0 && moment >= 0) { panel.reset(); taken = false; }
      t = moment;
    }

    const state = score(t);
    panel.show(state);
    const { red, keyboard } = panel.levels;
    lit = Math.abs(keyboard - (lit ?? keyboard)) < .002 ? keyboard : lit + (keyboard - lit) * (1 - Math.exp(-passed / BEHIND));
    const { middle, around } = contrast.matches ? own = new Gather(red, true) : taken ? gathered(state, red, passed) : own = state.gather ?? new Gather(red);
    mac.show({ ...state, red: middle, around, keys: state.glow * look(lit) });
    panel.draw();
    if (!calm.matches) words.style.opacity = state.words;
    stage.style.opacity = state.stage;
    stage.style.visibility = '';
    button(over() ? 'replay' : playing ? 'pause' : 'play', playing ? state.button : 1);
    if (t >= end()) section.dispatchEvent(new Event('ended'));
    if (goes() || lit !== keyboard || taken && own && !own.settled) next();
  }

  /** The red on the display while the levels are the visitor's. As in the app it gathers only under their hand: what a key or a button does is even. */
  function gathered({ gather }, red, passed) {
    if (own === gather) own = gather.copy(calm.matches);
    if (panel.holds.red) own.follow(red); else if (own.settled) own = new Gather(red, calm.matches); else own.release(red);
    own.step(passed);
    return own;
  }

  /** Puts everything in its place and draws at once, before the browser shows the new size. */
  function fit() {
    const [x, y] = seat();
    mac.show({ lid: 1, camera: 1 });                         // the panel hangs from the open display at rest; `step` puts both back
    const { display, picture } = mac.places(), onStage = corners => corners.map(([left, top]) => [x + left, y + top]);
    panel.place({ picture: onStage(picture), lifted: panelIn(stage, onStage(display)) });
    step(performance.now());
  }

  /** It opens when three quarters of the Mac are in view, and goes on while a third is. In a frame on another site nobody says how much room there is. */
  function watch(entries) {
    const { intersectionRect: shown, boundingClientRect: all, rootBounds: room } = entries.at(-1), share = shown.height / Math.min(all.height, room?.height ?? innerHeight);
    seen = share > .35;
    near = share > .75;
    wake();
  }

  /**
   * Without motion the film is over before it begins, the words stay, and the picture is the still's. When motion is allowed again, the film stays at its
   * end, and its button offers it: a setting is no reason to shut the Mac under someone's hand.
   */
  function rest() {
    if (calm.matches) t = LENGTH;
    words.style.opacity = '';
    canvas.ariaLabel = calm.matches ? section.querySelector('img').alt : WHAT;
    wake();
  }

  /* The first picture is drawn from here too. If it can't be, as when two modules are of different ages, the still stands there. */
  const sizes = new ResizeObserver(() => { try { fit(); } catch (error) { giveUp(error); } });
  const bar = parseFloat(getComputedStyle(page).getPropertyValue('--bar'));
  const views = new IntersectionObserver(watch, { rootMargin: `${-bar}px 0px 0px`, threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  /** Begins as soon as what this moment needs is here: the shut Mac, or all of it where it is open already. */
  function begin() {
    if (!stage.isConnected) return;                          // it has given up
    sizes.observe(stage, { box: 'border-box' });             // where the Mac keeps its size, only the black around it changes: the stage's padding
    views.observe(canvas);
  }
  /** The still and the words, for good. */
  function giveUp(error) {
    if (!stage.isConnected) return;
    console.warn(error);
    seen = false;
    sizes.disconnect();
    views.disconnect();
    stage.remove();
    words.style.opacity = '';
    page.classList.remove('plays');
  }

  /* A Mac that loses its graphics context has three seconds to be whole again. A timer that comes late has slept with its tab, and starts anew. */
  let limit;
  function wait() {
    const late = performance.now() + 4000;
    clearTimeout(limit);
    limit = setTimeout(() => performance.now() > late ? wait() : giveUp('The graphics context is gone.'), 3000);
  }
  canvas.addEventListener('webglcontextlost', () => {
    lost += 1;
    wait();
    stage.style.visibility = 'hidden';                       // Chromium paints a lost canvas white
  });
  canvas.addEventListener('webglcontextrestored', () => {
    const loss = lost;
    mac.ready.then(() => {
      if (lost !== loss) return;                             // it was lost again meanwhile
      clearTimeout(limit);
      lost = 0;
      step(performance.now());
    }, giveUp);
  });
  calm.addEventListener('change', rest);
  rest();
  const begun = (t > OPENS ? mac.ready : mac.shut).then(begin), ready = mac.ready.then(() => { loaded = true; wake(); });
  Promise.all([begun, ready]).catch(giveUp);
}
