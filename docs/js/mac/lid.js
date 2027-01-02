/**
 * The lid in triangles, from the line around it, its rings, and the cover at its hinge (see Mac.swift in tools/film/mac). Each corner has its place on
 * the lying lid (x, distance from the hinge, height), where its light is in the table of the lid's light (column and row), and the first and the last
 * row that are its own: a strip of the edge has two, the flat back and the cover's slope an even grid each. The glass has none.
 */
import { clamp } from '../math.js?v=68564163';

const GLASS = [-1, -1], STRIDE = 7;

/**
 * The corners, STRIDE numbers each, and the triangles between them. `line` has points and the ways they face, `rings` how far within it each is, and
 * its height. The back has a grid of so many rows, and `cover` its own rows, half its width, and its slope's upper and lower edge.
 */
export function lidMesh({ line, rings, backRows, cover }) {
  const vertices = [], indices = [], around = [...line, line[0]], columns = line.length;
  const corner = (place, column, row, rows) => vertices.push(...place, column, row, ...rows) / STRIDE - 1;
  /** A coordinate of the line's points moved so far within, but no farther than the sides: deep within, the corners are sharp. */
  const inward = axis => {
    const all = line.map(point => point[axis]), low = Math.min(...all), high = Math.max(...all);
    return { low, high, at: (point, inset) => clamp(point[axis] - point[axis + 2] * inset, low + inset, high - inset) };
  };
  const across = inward(0), along = inward(1);
  const placed = k => around.map(point => [across.at(point, rings[k][0]), along.at(point, rings[k][0]), rings[k][1]]);
  const loop = (k, rows) => placed(k).map((place, column) => corner(place, column, k, rows));
  const strip = (a, b) => { for (let i = 1; i < a.length; i++) indices.push(a[i - 1], a[i], b[i], a[i - 1], b[i], b[i - 1]); };
  const fill = ([first, ...rim]) => { for (let i = 1; i < rim.length; i++) indices.push(first, rim[i - 1], rim[i]); };
  /** For what is flat: puts a corner where its light is in a grid that begins at this row. `x` and `y` are its places from one end to the other, 0 to 1. */
  const inGrid = (first, count) => (place, x, y) => corner(place, x * columns, first + y * (count - 1), [first, first + count - 1]);
  const part = ({ low, high }, v) => (v - low) / (high - low);

  fill(loop(0, GLASS).reverse());
  strip(loop(0, GLASS), loop(1, GLASS));
  for (let k = 2; k < rings.length - 1; k++) strip(loop(k, [k, k + 1]), loop(k + 1, [k, k + 1]));
  const onBack = inGrid(rings.length, backRows);
  fill(placed(rings.length - 1).map(place => onBack(place, part(across, place[0]), part(along, place[1]))));
  const onCover = inGrid(rings.length + backRows, cover.rows);
  strip(...cover.slope.map((point, y) => [0, 1].map(x => onCover([(2 * x - 1) * cover.half, ...point], x, y))));
  return { vertices, indices };
}
