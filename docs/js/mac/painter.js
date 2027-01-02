/** Draws the Mac on the graphics chip: the base from its traced pictures, and the lid from its own shape. */
import model from './model.js?v=68564163';
import { ICON } from '../desktop.js?v=68564163';
import { OUTLINE, POINTS } from '../gather.js?v=68564163';
import { clamp, smooth } from '../math.js?v=68564163';
import { warmth } from '../warmth.js?v=68564163';
import { angleOf, pictured, PICTURE } from './stage.js?v=68564163';
import { program, texture, triangles } from './gl.js?v=68564163';
import { lidMesh } from './lid.js?v=68564163';
import { GLOW, SPILL, BASE, FRONT, LID } from './shaders.js?v=68564163';

/** How bright the display's light on the base is at its strongest, where the room's is 1. */
const DISPLAY_LIGHT = 4;
/**
 * How far the room steps back for it, and between which angles of the lid: on the base as the lid's back turns out of sight, and later on the lid,
 * or its thin rim would be lost.
 */
const DUSK = { deep: .56, base: [12, 40], lid: [30, 75] };
/**
 * How much further it steps back on the base as the display goes red. Beside so little light the deck's gray would be the brightest thing there, and
 * it would hide the last steps of the keys. The lid keeps its light, or its rim would sink into the black.
 */
const NIGHT = .5;
/** The texture unit of each picture, and which of them are shown smaller than they are. */
const UNITS = { room: 0, keys: 1, sky: 2, cover: 3, turns: 4, edges: 5, desktop: 6, glow: 7, spill: 8, shut: 9 };
const SMOOTH = ['room', 'shut', 'keys', 'sky', 'cover', 'desktop', 'glow'];
/** The size of the display's picture as a light, and of its light on the base. */
const GLOW_SIZE = [512, 332], SPILL_SIZE = model.rect.slice(2);

/** Where an angle is in a rising list of them, as in 2.5 for halfway between the third and the fourth. */
function among(angles, angle) {
  const next = angles.findIndex(a => a > angle), k = next < 0 ? angles.length - 1 : Math.max(next, 1);
  return k - 1 + clamp((angle - angles[k - 1]) / (angles[k] - angles[k - 1]), 0, 1);
}

/**
 * Returns
 *   wear(name, picture)   takes a decoded picture, any of UNITS but `glow` and `spill`; what it has not got yet is black
 *   paint(state, view)    draws the whole Mac, its state as in mac.js, in a view from stage.js
 */
export function painter(gl) {
  const { tops, turns, edges, logo, lid, hinge } = model;
  const lines = logo.flatMap(line => line.map((p, i) => [...p, ...line[(i + 1) % line.length]])), ends = lines.flatMap(([x, y]) => [[x, y]]);
  const low = [0, 1].map(i => Math.min(...ends.map(p => p[i]))), high = [0, 1].map(i => Math.max(...ends.map(p => p[i])));
  /* What the shaders must know and never changes: the Mac's measures under their own names, and how its light is laid out. */
  const known = {
    ...model.marks, PICTURE, ICON: pictured(ICON),
    TILE: turns.tile, EDGE_TILE: edges.tile,
    ...Object.fromEntries(Object.entries(OUTLINE).map(([name, v]) => [name, [v]])),
  };
  const constants = { LOGO: lines.length, TURNS: turns.angles.length, EDGES: edges.angles.length, ACROSS: model.across, POINTS };
  for (const [name, v] of Object.entries(known)) constants[name] = v.length > 1 ? `vec${v.length}(${v})` : `float(${v})`;
  const [glowing, spilling, base, front, cover] = [GLOW, SPILL, BASE, FRONT, LID].map(part => program(gl, part, constants));
  const drawFoot = triangles(gl, front, { place: 3 }, foot()), drawLid = triangles(gl, cover, { place: 3, light: 4 }, lidMesh(lid));
  const pictures = Object.fromEntries(Object.entries(UNITS).map(([name, unit]) => [name, texture(gl, unit, { mips: SMOOTH.includes(name) })]));

  const wears = [[glowing, ['desktop']], [spilling, ['glow']], [base, ['room', 'shut', 'keys', 'sky', 'cover', 'turns', 'spill']], [cover, ['edges', 'desktop']]];
  for (const [part, names] of wears) {
    part.use();
    for (const name of names) part.int(name, UNITS[name]);
  }
  for (const part of [spilling, base, front, cover]) {
    part.use();
    for (const name of ['eye', 'right', 'up', 'fwd']) part.set(name, ...model[name]);
  }
  const [x, y, w, h] = model.rect, corner = [x - model.center[0], y - model.center[1]];
  for (const part of [spilling, base]) {
    part.use();
    part.set('focal', model.focal);
    part.set('stage', ...corner, corner[0] + w, corner[1] + h);
  }
  spilling.use();
  spilling.set('rect', -1, -1, 1, 1);
  base.use();
  base.set('tops', tops.room, tops.keys, tops.sky, tops.turns);
  cover.use();
  cover.set('edgesTop', tops.edges);
  cover.many('logo', new Float32Array(lines.flat()));
  cover.set('logoAt', ...low.map((v, i) => (v + high[i]) / 2));
  cover.set('logoHalf', ...low.map((v, i) => (high[i] - v) / 2));
  gl.frontFace(gl.CW);                                     // the lid's lengths run toward the viewer, which turns its triangles over
  gl.clearColor(0, 0, 0, 0);

  let glowOf = null, spillOf = null;                       // the reds that the display's light was made for, and the lid that its light on the base was
  function wear(name, picture) {
    pictures[name].show(picture);
    if (name === 'desktop') glowOf = null;
  }

  function paint({ lights, lid: open, wake, red, around = Array(POINTS).fill(red), keys, icon }, view) {
    const reds = around.join(), warm = new Float32Array(around.flatMap(red => [...Object.values(warmth(red)), 0])), shine = wake ** 2.2;                       // `wake` and `keys` are as the eye has them
    const clip = point => { const [x, y] = view.place(point); return [x / view.width * 2 - 1, 1 - y / view.height * 2]; };
    const lens = [2 * model.focal * view.scale / view.width, 2 * model.focal * view.scale / view.height, ...clip(model.center)];
    const angle = angleOf(open), stands = [...hinge, Math.cos(angle), Math.sin(angle)], degrees = open * model.open;
    const room = part => 1 - DUSK.deep * shine * smooth(...DUSK[part], degrees);
    const run = Math.min(lights / .6, 1), dawn = [-.7 + 1.7 * run * (2 - run), 2 * (1 - smooth(.1, .8, lights))];

    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.colorMask(true, true, true, true);
    if (shine > 0 && glowOf !== reds) {
      glowing.use();
      glowing.many('warmth', warm);
      pictures.glow.render(...GLOW_SIZE, () => gl.drawArrays(gl.TRIANGLES, 0, 3));
      glowOf = reds; spillOf = null;
    }
    if (shine > 0 && spillOf !== open) {
      spilling.use();
      spilling.set('hinge', ...stands);
      pictures.spill.render(...SPILL_SIZE, () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4));
      spillOf = open;
    }
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    base.use();
    base.set('rect', ...clip([x, y]), ...clip([x + w, y + h]));
    base.set('dawn', ...dawn);
    base.set('turn', among(turns.angles, degrees));
    const display = DISPLAY_LIGHT * shine * (1 - .48 * smooth(4, 45, degrees));         // out of the narrow gap it is strongest
    base.set('light', room('base') * (1 - NIGHT * red), display, keys ** 2.2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.DEPTH_TEST);
    gl.colorMask(false, false, false, false);
    front.use();
    front.set('lens', ...lens); front.set('hinge', ...stands);
    drawFoot();

    gl.enable(gl.CULL_FACE);
    gl.colorMask(true, true, true, true);
    cover.use();
    cover.set('lens', ...lens); cover.set('hinge', ...stands); cover.many('warmth', warm);
    cover.set('dawn', ...dawn);
    cover.set('edgesAt', among(edges.angles, degrees));
    cover.set('room', room('lid'));
    cover.set('wake', shine); cover.set('icon', icon);
    drawLid();
  }
  return { wear, paint };
}

/** What stands before the lid's foot: the deck, in upright strips from its front to its back edge. */
function foot() {
  const { deck, marks: { FRONT: [near] } } = model, vertices = deck.flatMap(([x, y]) => [x, near, 0, x, y, 0]), indices = [];
  for (let k = 0; k < 2 * deck.length - 2; k++) indices.push(k, k + 1, k + 2);
  return { vertices, indices };
}
