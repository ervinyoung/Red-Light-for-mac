/** The little of WebGL that the glass needs: programs that cover their target, and pictures to draw into. */

import { linked } from '../gl.js?v=68564163';

const COVER = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`;

/** A fragment shader over the whole target. `use` sets its uniforms, by name: numbers, vectors, 3 x 3 matrices by rows, and `textures` by unit. */
export function createProgram(gl, text) {
  const program = linked(gl, COVER, text), places = {};
  const place = name => places[name] ??= gl.getUniformLocation(program, name);
  return {
    use(textures, values) {
      gl.useProgram(program);
      Object.entries(textures).forEach(([name, texture], unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(place(name), unit);
      });
      for (const [name, v] of Object.entries(values)) {
        if (v.length === 9) gl.uniformMatrix3fv(place(name), true, v);
        else if (v.length) gl[`uniform${v.length}fv`](place(name), v);
        else gl.uniform1f(place(name), v);
      }
    },
  };
}

/** A picture to draw into, of that size. */
export function createTarget(gl, width, height) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { texture, fill() { gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, width, height); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
