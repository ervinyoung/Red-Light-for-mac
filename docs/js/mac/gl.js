/** The little of WebGL the Mac needs: programs, pictures and triangles. */

import { linked } from '../gl.js?v=68564163';

/** A program from its two parts, each a text. Returns `use()`, and setters for its uniforms: `set(name, ...numbers)`, `int(name, i)`, `many(name, vec4s)`. */
export function program(gl, [vertex, fragment], constants = {}) {
  const places = new Map(), defined = Object.entries(constants).map(([name, value]) => `#define ${name} ${value}\n`).join('');
  const made = linked(gl, ...[vertex, fragment].map(text => text.replace('\n', `\n${defined}`)));
  const place = name => { if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name)); return places.get(name); };
  return {
    made,
    use() { gl.useProgram(made); },
    set(name, ...v) { gl[`uniform${v.length}f`](place(name), ...v); },
    int(name, v) { gl.uniform1i(place(name), v); },
    many(name, v) { gl.uniform4fv(place(name), v); },
  };
}

/**
 * A picture on a texture unit, black until it gets one.
 *   show(image)              takes a decoded picture. `mips`: it has smaller copies, for where it is shown smaller than it is
 *   render(w, h, draw)       takes what `draw()` draws, always of the same size. It is kept as light (sRGB coded), so that what is mixed from it is true
 */
export function texture(gl, unit, { mips = false } = {}) {
  let made, frame;
  const bind = () => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, made); };
  function begin() {
    if (made) gl.deleteTexture(made);
    made = gl.createTexture();
    bind();
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  function finish() {
    if (!mips) return;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  begin();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  return {
    show(image) {
      begin();
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      const sharp = mips && gl.getExtension('EXT_texture_filter_anisotropic');
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      finish();
    },
    render(w, h, draw) {
      if (!frame) {
        begin();
        gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.SRGB8_ALPHA8, w, h);
        frame = gl.createFramebuffer();
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
      gl.viewport(0, 0, w, h);
      draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      bind();
      finish();
    },
  };
}

/** Triangles whose corners carry the given floats, in order, as in { place: 3, light: 3 }. Returns `draw()`. */
export function triangles(gl, { made }, parts, { vertices, indices }) {
  const held = gl.createVertexArray(), stride = Object.values(parts).reduce((a, b) => a + b) * 4;
  gl.bindVertexArray(held);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  let from = 0;
  for (const [name, count] of Object.entries(parts)) {
    const at = gl.getAttribLocation(made, name);
    if (at >= 0) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, count, gl.FLOAT, false, stride, from); }
    from += count * 4;
  }
  gl.bindVertexArray(null);
  return () => { gl.bindVertexArray(held); gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); };
}
