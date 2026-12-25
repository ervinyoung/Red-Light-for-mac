/** What both of the page's WebGL canvases need. */

/** A program from the texts of its two parts. Throws what the driver has against them. */
export function linked(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const part = gl.createShader(type);
    gl.shaderSource(part, text);
    gl.compileShader(part);
    gl.attachShader(program, part);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getAttachedShaders(program).map(part => gl.getShaderInfoLog(part)).join('') || gl.getProgramInfoLog(program));
  }
  return program;
}

/** Calls `then` whenever a css pixel becomes another number of the display's, as when the window goes to another display. */
export function whenDensityChanges(then) {
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { then(); whenDensityChanges(then); }, { once: true });
}
