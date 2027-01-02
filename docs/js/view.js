/** Things that happen once, when they come into view. */

import { smooth } from './math.js?v=68564163';

/** Whether the visitor wants things to stand still: `calm.matches`. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Calls `start` once, when `element` is almost in view. */
export function whenNear(element, start) {
  new IntersectionObserver((entries, watch) => {
    if (!entries.at(-1).isIntersecting) return;
    watch.disconnect();
    start();
  }, { rootMargin: '150px' }).observe(element);
}

/* What waits to be seen, in the order it was given here, what is in view, and what has the eye. */
const waiting = new Map(), inView = new Set();
let playing;

const watch = new IntersectionObserver(entries => {
  for (const { target, intersectionRect: shown, boundingClientRect: all } of entries) {
    if (shown.width >= all.width * .6 && shown.height >= Math.min(all.height, innerHeight) * .6) inView.add(target); else inView.delete(target);
  }
  next();
}, { threshold: [.2, .3, .4, .5, .6] });

/** One thing plays at a time. Whatever has left the view holds nobody up. */
function next() {
  if (inView.has(playing)) return;
  const element = playing = [...waiting.keys()].find(element => inView.has(element));
  if (!element) return;
  const play = waiting.get(element);
  waiting.delete(element);
  ease(play(), t => {                                      // it counts in frames, so nothing begins in a hidden tab
    if (t < 1) return;
    watch.unobserve(element);
    inView.delete(element);
    next();
  });
}

/**
 * Calls `play` once, when `element` is mostly in view or fills most of it, and its turn has come: of all that is in view one thing plays at a time, in
 * the order in which they were given here. `play` answers with how many ms it has the eye. With reduced motion it never plays, and this returns false.
 */
export function whenSeen(element, play) {
  if (calm.matches) return false;
  waiting.set(element, play);
  watch.observe(element);
  return true;
}

/** Calls `draw` with 0 to 1, eased, for `ms`; with reduced motion only with 1. Returns a function that stops it where it is. */
export function ease(ms, draw) {
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const t = ms && !calm.matches ? smooth(0, ms, now - start) : 1;
    draw(t);
    if (t < 1) frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}
