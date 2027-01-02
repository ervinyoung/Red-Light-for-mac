/** What lies behind the glass, as a texture of the panel's own: a part of the scene, in the display's colors. */

import { clamp } from '../math.js?v=68564163';
import { P3 } from '../warmth.js?v=68564163';

/* Safari hands one WebGL canvas to another by way of sRGB, which clips the display's reds, and waits for all of it. So there the scene's own
   context is asked for the pixels, and while the scene moves they are used a frame later, when they are there without waiting. */
const HANDS_OVER = !P3 || 'unpackColorSpace' in WebGL2RenderingContext.prototype;
const AT_ONCE = 50;                                       // ms without a look, after which the next one can't be a frame late

/** `again` is called when the last look was a frame late and no other has followed: what it showed is not what is there now. */
export function createScenery(gl, again) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, HANDS_OVER);   // where the scene is clear, the page is black; read, it comes that way
  if (P3 && HANDS_OVER) gl.unpackColorSpace = 'display-p3';
  let read;

  return {
    texture,
    /**
     * Takes in what of the scene is in `seen`. The scene is a WebGL canvas that was drawn in this task and lies at `under` in the host; both are
     * left, top, width, height in px. `faint` is while nobody can see the glass yet: then nothing waits for the scene, and the texture may be
     * an old one. Returns where the texture lies, in the same way as `under`; its height is negative when it is upside down.
     */
    look(scene, under, seen, faint) {
      const px = under[2] / scene.width, cut = (at, most) => clamp(Math.round(at / px), 0, most);
      const left = cut(seen[0] - under[0], scene.width - 1), width = Math.max(cut(seen[0] + seen[2] - under[0], scene.width) - left, 1);
      const top = cut(seen[1] - under[1], scene.height - 1), height = Math.max(cut(seen[1] + seen[3] - under[1], scene.height) - top, 1);
      if (HANDS_OVER) {
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, left);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, top);
      } else read ??= createReader(scene, again);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, HANDS_OVER ? scene : read(faint, left, scene.height - top - height, width, height));
      gl.generateMipmap(gl.TEXTURE_2D);
      const x = under[0] + left * px, y = under[1] + top * px, wide = width * px, high = height * px;
      return HANDS_OVER ? [x, y, wide, high] : [x, y + high, wide, -high];
    },
  };
}

/** Reads pixels of a WebGL canvas: those of the frame before, while there is one, else those there now. */
function createReader(scene, again) {
  const gl = scene.getContext('webgl2'), begin = () => [0, 1].map(() => ({ name: gl.createBuffer(), size: 0 }));
  let buffers = begin(), turn = 0, asked, last = -AT_ONCE, pixels = new Uint8Array(0), waiting;
  scene.addEventListener('webglcontextrestored', () => { buffers = begin(); asked = null; });

  return (faint, ...box) => {
    const size = box[2] * box[3] * 4, late = performance.now() - last < AT_ONCE && String(asked) === String(box);
    if (pixels.length !== size) pixels = new Uint8Array(size);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    if (!late && !faint) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.readPixels(...box, gl.RGBA, gl.UNSIGNED_BYTE, pixels); }
    const next = buffers[turn];
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, next.name);
    if (next.size !== size) { gl.bufferData(gl.PIXEL_PACK_BUFFER, size, gl.STREAM_READ); next.size = size; }
    gl.readPixels(...box, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    turn ^= 1;
    if (late) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffers[turn].name); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pixels); }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    asked = box; last = performance.now();
    clearTimeout(waiting);
    if (late) waiting = setTimeout(again, AT_ONCE);
    return pixels;
  };
}
