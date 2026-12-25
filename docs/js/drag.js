/** Who has a hand that comes down on a control: the control, or the page that it may want to scroll. */

const WAY = 8;                                            // px that show where a finger is going: Android's own number, and iOS scrolls after 10
const UNDER_WAY = 100;                                    // ms since the page last scrolled in which it is still moving

/* A finger that comes down on a moving page stops it, and wants nothing else. */
let scrolled = -Infinity;
addEventListener('scroll', () => { scrolled = performance.now(); }, { capture: true, passive: true });

/**
 * Lets a hand drag `el` sideways, or something in it, in a page that scrolls. What a finger drags needs `touch-action: pan-y pinch-zoom`.
 *
 * A mouse has it from the press on, and that press is kept from the browser: once it left `el`, Safari would select the page's words and scroll to
 * them. So `hold` is given the focus here, without its ring. A finger or a pencil is one of three things:
 *   open       it is down, and hasn't gone far enough to say what it wants. If it lifts now it was a tap: taken, and left where it came down.
 *   control    it went more sideways than up or down, and is the control's until it lifts.
 *   page       it went the other way, or a second finger came to pinch. Until it lifts nothing happens here any more.
 *
 * `press(event)` hears a hand come down, when nothing is decided yet, and answers with three functions that hear what becomes of it:
 *   taken(x)      from here on it is the control's. `x` is the hand's place in the window.
 *   moved(x)      it went there.
 *   left(kept)    it is gone. What it did stands if it was `kept` to the end, and goes back if the browser took it away.
 *
 * `hold` is what a finger has to come down on to drag, and what a mouse gives the focus. Beside it, a finger can only tap.
 */
export function drag(el, press, hold = el) {
  let hand, whose;                                        // the pointer that is down, and which of the three it is

  el.addEventListener('pointerdown', down => {
    const { clientX: x0, clientY: y0 } = down, mouse = down.pointerType === 'mouse';
    if (hand !== undefined || !down.isPrimary || down.button || down.ctrlKey) return;      // a Control-click is the menu's
    if (!mouse && performance.now() - scrolled < UNDER_WAY) return;
    el.setPointerCapture(down.pointerId);
    hand = down.pointerId;
    whose = 'open';
    if (mouse) { down.preventDefault(); hold.focus({ preventScroll: true, focusVisible: false }); }

    const { taken, moved, left } = press(down), listening = new AbortController();
    let x;
    const take = at => { whose = 'control'; x = at; taken(at); };
    const go = ({ clientX, clientY }) => {
      const across = Math.abs(clientX - x0), along = Math.abs(clientY - y0);
      if (whose === 'open' && Math.hypot(across, along) >= WAY) {
        if (across > along && hold.contains(down.target)) take(clientX); else whose = 'page';
      }
      if (whose === 'control' && clientX !== x) moved(x = clientX);
    };
    const end = kept => { listening.abort(); hand = whose = undefined; left(kept); };

    const listen = (type, hear) => el.addEventListener(type, e => { if (e.pointerId === hand) hear(e); }, { signal: listening.signal });
    listen('pointermove', e => { if (e.buttons) go(e); else end(whose === 'control'); });  // let go where the page couldn't hear it
    listen('pointerup', e => { go(e); if (whose === 'open') take(x0); end(whose === 'control'); });       // iOS can say a whole flick with this alone
    listen('pointercancel', () => end(false));                                              // its place is 0, 0
    listen('lostpointercapture', () => end(whose === 'control'));
    addEventListener('pointerdown', e => { if (e.pointerId !== hand && whose === 'open') whose = 'page'; }, { signal: listening.signal });
    if (mouse) take(x0);
  });

  hold.addEventListener('keydown', e => {                 // brings the ring: Chromium shows none for as long as a focus lasts that came without it
    if (e.key !== 'Shift' && !e.metaKey && !e.ctrlKey && !e.altKey && hold.matches(':focus:not(:focus-visible)')) { hold.blur(); hold.focus({ preventScroll: true }); }
  });

  // Once a drag drifts 10 px up or down, iOS would scroll and take it away, unless every move of the finger is kept from it. It asks who listens
  // before the finger moves, so this is always here. Before the drag is the control's it must let everything pass, or the page can't scroll.
  hold.addEventListener('touchmove', e => { if (whose === 'control' && e.cancelable) e.preventDefault(); }, { passive: false });
}
