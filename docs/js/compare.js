/** The tile with a line to drag between Night Shift and Red Light. */

import { drag } from './drag.js?v=68564163';
import { clamp, mix } from './math.js?v=68564163';
import { ease, whenSeen } from './view.js?v=68564163';

const FROM = 94, LEAST = 6, MOST = 94;                      // the line's place, in percent of the display
const SWEEPS = 2200, SETTLED = 1900, COMES = 300;           // ms: it sweeps in, and has all but stopped there; it comes to a finger

/** Makes the line inside `tile` draggable, and sweeps it in once. A finger drags the line itself, so that the rest can swipe; a tap brings it there. */
export function compare(tile) {
  const display = tile.querySelector('.display'), line = tile.querySelector('.line');
  const rest = parseFloat(getComputedStyle(display).getPropertyValue('--at')) / display.clientWidth * 100;
  let at, taken = false, stop = () => {};

  const take = () => { taken = true; stop(); };             // from here on the line is the visitor's
  const show = to => {
    at = clamp(to, LEAST, MOST);
    display.style.setProperty('--at', `${at.toFixed(2)}cqw`);
    line.ariaValueNow = Math.round(at);
    line.ariaValueText = `${Math.round(at)}% Night Shift, ${100 - Math.round(at)}% Red Light`;
  };
  const glide = (to, ms) => { const from = at; stop(); stop = ease(ms, t => show(mix(from, to, t))); };
  const place = x => (x - display.getBoundingClientRect().left - display.clientLeft) / display.clientWidth * 100;

  drag(display, event => {
    const onLine = line.contains(event.target), grip = onLine ? at - place(event.clientX) : 0;
    let before, hand, behind = 0;
    const follow = () => show(place(hand) + grip - behind);
    event.preventDefault();                                 // a finger's tap beside the line gives the focus to the line, below
    display.classList.toggle('held', onLine);
    return {
      taken(x) {
        take();
        before = at;
        hand = x;
        display.classList.add('held');
        if (event.pointerType === 'mouse') return follow();
        line.focus({ preventScroll: true, focusVisible: false });
        const all = behind = place(x) + grip - at;          // what a finger went before it was clear what it wants, or the whole way to a tap
        stop = ease(COMES, t => { behind = all * (1 - t); follow(); });
      },
      moved(x) { hand = x; follow(); },
      left(kept) {
        display.classList.remove('held');
        if (before !== undefined && !kept) glide(before, COMES);
      },
    };
  }, line);

  line.addEventListener('keydown', event => {
    const to = { ArrowLeft: at - 5, ArrowDown: at - 5, ArrowRight: at + 5, ArrowUp: at + 5, PageDown: at - 20, PageUp: at + 20, Home: LEAST, End: MOST }[event.key];
    if (to === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    take();
    show(to);
  });

  line.tabIndex = 0;
  line.role = 'slider';
  line.ariaLabel = 'Line between Night Shift and Red Light';
  line.ariaValueMin = LEAST;
  line.ariaValueMax = MOST;
  show(rest);
  if (whenSeen(tile, () => { if (taken) return 0; glide(rest, SWEEPS); return SETTLED; })) show(FROM);
}
