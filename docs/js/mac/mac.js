/**
 * The Mac: a 16-inch laptop, path traced ahead of time (see tools/film/mac) and put together live. Its base never moves, so it is pictures of
 * the open Mac, one for each kind of light, and one of the shut Mac in the room's. Its lid is drawn from its own shape, wearing light traced for
 * every angle, so it moves smoothly at any speed and is sharp at any size. What the display lights, it lights live.
 */
import model from './model.js?v=68564163';
import { whenDensityChanges } from '../gl.js?v=68564163';
import { P3 } from '../warmth.js?v=68564163';
import { viewIn, cornersOf, DISPLAY, PICTURE } from './stage.js?v=68564163';
import { painter } from './painter.js?v=68564163';

export { FRAME } from './stage.js?v=68564163';

const IMAGES = new URL('../../img/mac/', import.meta.url);
/** The base's pictures come in these sizes, the smallest first: how many pixels it is across. The display's picture comes in the same three. */
const SIZES = Object.entries(model.sizes).map(([name, scale]) => ({ name, wide: model.rect[2] * scale })).sort((a, b) => a.wide - b.wide);

/**
 * Draws the Mac in `canvas`, as large as fits, see-through where there is none. FRAME tells where it lies in there. Returns
 *   shut          a promise: enough is here to show the Mac shut
 *   ready         a promise: everything is. When the graphics context was lost and is back, it is a new one: the Mac puts its pictures on again.
 *                 Both reject where the Mac can't be drawn, and when one of their pictures can't be had
 *   show(state)   { lights, camera, lid, wake, red, around, keys, icon }, any of them, 0 to 1: how far the room's lights are up, how far the camera has come
 *                 (all the way, if nobody says), how far the lid is open, how bright the display is, the app's Red, and what of it
 *                 there is around the middle (js/gather.js; if nobody says, it is even), how bright the keys look, and how lit the app's menu bar icon is
 *   places()      { display, picture }: the four corners of the display, and those of its whole picture, which is wider than what is seen of it,
 *                 from the top left clockwise, [x, y] each, in css px from the canvas's corner
 */
export function createMac(canvas) {
  const state = { lights: 0, camera: 1, lid: 0, wake: 0, red: 0, around: undefined, keys: 0, icon: 0 };
  let draw = () => {};

  const view = () => viewIn(canvas.clientWidth, canvas.clientHeight, state.camera);
  const density = () => Math.max(2, devicePixelRatio);     // two dots to a pixel at least, for the edges
  const corners = box => cornersOf(box, state.lid).map(view().place);
  const places = () => ({ display: corners(DISPLAY), picture: corners(PICTURE) });
  function show(next) { Object.assign(state, next); draw(); }
  /** What there is where the Mac can't be drawn. */
  function without(error) {
    const none = Promise.reject(error);
    none.catch(() => {});                                  // whoever waits for one of the two hears of it there
    return { shut: none, ready: none, show, places };
  }

  /** The smallest pictures that are sharp enough, with the camera all the way there. */
  function sizeNeeded() {
    const wide = model.rect[2] * viewIn(canvas.clientWidth, canvas.clientHeight).scale * Math.min(3, density());
    return SIZES.find(size => size.wide * 1.15 >= wide) ?? SIZES.at(-1);
  }

  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) return without(new Error('no WebGL 2'));

  const worn = {};                                         // the pictures the Mac wears, as `wear` takes them
  let size = sizeNeeded(), mac;
  function prepare() {
    if (P3) gl.drawingBufferColorSpace = 'display-p3';
    mac = painter(gl);
  }
  /**
   * Loads pictures, { name: { file, wide } }, and puts each on when it is here: one at a time, so that no frame has to wait for all of them, and
   * never over a larger one. What comes in one size only has no `wide`.
   */
  const wear = (pictures, priority) => Promise.all(Object.entries(pictures).map(async ([name, picture]) => {
    const image = await load(picture.file, priority);
    if (!(worn[name]?.wide > picture.wide)) {
      worn[name] = picture;
      if (!gl.isContextLost()) mac.wear(name, image);
    }
    image.close();
    draw();
  }));
  const sharp = ({ name, wide }, ...kinds) => Object.fromEntries(kinds.map(kind => [kind, { file: `${kind}-${name}`, wide }]));

  function fit() {
    const width = Math.round(canvas.clientWidth * density()), height = Math.round(canvas.clientHeight * density());
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    draw();
    if (sizeNeeded().wide > size.wide) grow();
  }
  /* Nobody waits for the larger ones: until they are here, and where they can't be had, the smaller ones stay on. */
  function grow() {
    size = sizeNeeded();
    const larger = sharp(size, 'room', 'shut', 'cover', 'keys', 'sky', 'desktop');
    loading.then(() => wear(larger)).catch(console.warn);
  }
  function restore() {
    prepare();
    loading = loading.then(() => wear(worn));
  }

  try { prepare(); } catch (error) { return without(error); }        // a driver that won't take the shaders
  draw = () => { if (!gl.isContextLost()) mac.paint(state, view()); };
  canvas.addEventListener('webglcontextlost', event => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', restore);
  new ResizeObserver(fit).observe(canvas);
  whenDensityChanges(fit);

  const shut = wear({ ...sharp(size, 'room', 'shut', 'cover'), turns: { file: 'turns' }, edges: { file: 'edges' } }, 'high');
  let loading = Promise.all([shut, wear(sharp(size, 'keys', 'sky', 'desktop'))]);
  return { shut, get ready() { return loading; }, show, places };
}

/** A picture. As a bitmap it is decoded away from the page's own thread where the browser can, so that what moves doesn't wait for it. */
async function load(file, priority = 'auto') {
  const image = await insist(async () => {
    const answer = await fetch(new URL(`${file}.webp`, IMAGES), { priority });
    return answer.ok && createImageBitmap(await answer.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  });
  if (!image) throw new Error(`no picture ${file}`);       // the server says so, and would again
  return image;
}

/** What `ask` gets. One answer lost on its way would cost the whole film, so what fails is asked for three times more, two seconds apart. */
async function insist(ask, more = 3) {
  try { return await ask(); } catch (error) {
    if (!more) throw error;
    await new Promise(then => setTimeout(then, 2000));
    return insist(ask, more - 1);
  }
}
