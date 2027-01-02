/**
 * The panel's liquid glass. As it leaves its icon it is a clear drop, that bends what is behind it and catches the room's light on its rim. From the moment
 * it is flat it is macOS's own, lifted or not: one frost from edge to edge, a thin line of light around it, a thinner dark one around that, and a shadow.
 */

import { createProgram, createTarget } from './gl.js?v=68564163';
import { createScenery } from './scenery.js?v=68564163';
import { P3 } from '../warmth.js?v=68564163';

/** How far past the panel its shadow falls, in the panel's points. */
export const REACH = 76;
/** And how far past it the glass sees: as far as its blur goes. What it bends it bends inward. */
export const SEES = 28;
const COARSE = 2;                                         // so many points make a pixel of the blurred picture

/** The glass of a panel `size` points large, on `canvas`; null where there is no WebGL2. `again` is called when it should be drawn once more. */
export function createSlab(canvas, size, again) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  if (P3) gl.drawingBufferColorSpace = 'display-p3';
  const [width, height] = size.map(v => Math.round((v + 2 * SEES) / COARSE)), frost = [width * COARSE, height * COARSE];
  const scenery = createScenery(gl, again), across = createTarget(gl, width, height), cloud = createTarget(gl, width, height);
  const blurAcross = createProgram(gl, BLUR(true)), blurDown = createProgram(gl, BLUR(false)), glass = createProgram(gl, GLASS);

  /**
   * Draws it over `scene`, a WebGL canvas that was drawn in this task. In the host's px, as left, top, width, height: `under` is the scene,
   * `area` this canvas, `seen` all that the glass may see on its way. `place` puts the panel's points in the host and `back` is its inverse.
   * `glass` is what glassAt in journey.js says it is, `lift` how far it has come to the viewer, 0 to 1, `white` what the display makes of
   * white, and `quiet` how much of it the faintest words are once lifted.
   */
  return ({ scene, under, area, seen, place, back, glass: { x, y, width: wide, height: tall, radius, alpha, drop }, lift, white, quiet }) => {
    under = scenery.look(scene, under, seen, alpha < .02);
    blurAcross.use({ scenery: scenery.texture }, { place, under, frost }); across.fill();
    blurDown.use({ across: across.texture }, { frost }); cloud.fill();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    glass.use({ scenery: scenery.texture, cloud: cloud.texture }, {
      place, back, under, area, frost, canvas: [canvas.width, canvas.height], slab: [x, y, wide, tall], radius, alpha, lift, drop, white, quiet,
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/* p is a place in the panel's points. Colors stay as the display codes them, as in macOS's own blur. */
const BEHIND = `#version 300 es
precision highp float;
uniform sampler2D scenery;
uniform mat3 place;                                       // the panel's points to the host's px
uniform vec4 under;                                       // where the scenery lies in the host
uniform vec2 frost;                                       // what the blurred picture covers, in points
out vec4 color;
vec2 onto(mat3 m, vec2 p) { vec3 q = m * vec3(p, 1); return q.xy / q.z; }
vec3 behind(vec2 p, float grain) {                        // the scenery behind a place, no finer than 'grain' points; past its edge it is black
  vec2 at = (onto(place, p) - under.xy) / under.zw, size = vec2(textureSize(scenery, 0));
  float px = length(onto(place, p + vec2(1, 0)) - onto(place, p)), fine = max(size.x / under.z * px * grain, 1.);
  vec2 within = clamp((.5 - abs(at - .5)) * size / fine + .5, 0., 1.);
  return textureLod(scenery, at, log2(fine)).rgb * within.x * within.y;
}
`;

const BLUR = across => `${BEHIND}
uniform sampler2D across;
void main() {
  vec2 at = gl_FragCoord.xy * ${COARSE}. / frost;
  vec3 sum = vec3(0); float total = 0.;
  for (int i = -6; i <= 6; i++) {                         // a blur of 11 points
    float x = float(i) * 4.6, g = exp(-x * x / 242.);
    sum += g * ${across ? `behind(at * frost - ${SEES}. + vec2(x, 0), 4.6)` : 'texture(across, at + vec2(0, x / frost.y)).rgb'}; total += g;
  }
  color = vec4(sum / total, 1);
}`;

const GLASS = `${BEHIND}
uniform sampler2D cloud;
uniform mat3 back;                                        // the host's px to the panel's points
uniform vec4 area, slab;                                  // left, top, width, height: the canvas in the host, the glass in points
uniform vec2 canvas;
uniform float radius, alpha, lift, drop, quiet;
uniform vec3 white;

const vec3 LUMA = vec3(.229, .692, .079);
/* The light a color gives where it is weakest: on a display with no more than sRGB's colors, which cuts the reds short. */
float light(vec3 c) {
  const mat3 SRGB = mat3(1.2249, -.0420, -.0196, -.2249, 1.0420, -.0786, 0, 0, 1.0982);
  return dot(clamp(SRGB * pow((max(c, 0.) + .055) / 1.055, vec3(2.4)), 0., 1.), vec3(.2126, .7152, .0722));
}
vec3 haze(vec2 p) { return texture(cloud, (p + ${SEES}.) / frost).rgb; }

/* How far inside a box a place is. Its corners are continuous, like the app's. */
float depth(vec2 p, vec2 half_, float r, float power) {
  vec2 q = abs(p) - half_ + r, c = max(q, 0.);
  float l = pow(pow(c.x, power) + pow(c.y, power), 1. / power);
  float slope = l > .01 ? length(pow(c, vec2(power - 1.))) / pow(l, power - 1.) : 1.;
  return (r - l - min(max(q.x, q.y), 0.)) / slope;
}
/* Which way the rim faces there. It starts to turn well before the corner does, so what it bends never folds into a swirl. */
vec2 facing(vec2 p, vec2 half_) {
  vec2 q = abs(p) - half_ + min(46., min(half_.x, half_.y));
  return normalize(max(q.x, q.y) > 0. ? pow(max(q, 0.), vec2(1.7)) + 1e-6 : vec2(q.x > q.y, q.x <= q.y)) * sign(p + 1e-6);
}
/* The shade of a box thrown 'down' points down and softened by 'soft'. */
float shade(vec2 p, vec2 half_, float down, float soft) {
  float d = depth(p - vec2(0, down), half_, min(radius + soft * .6, min(half_.x, half_.y)), 2.);
  float t = clamp(.5 + d / (2. * soft), 0., 1.);
  return t * t * t * (t * (t * 6. - 15.) + 10.);
}

void main() {
  vec2 host = area.xy + vec2(gl_FragCoord.x, canvas.y - gl_FragCoord.y) / canvas * area.zw;
  vec2 here = onto(back, host), half_ = slab.zw / 2., p = here - slab.xy - half_;
  float d = depth(p, half_, radius, 2.35), px = max(length(dFdx(here)), length(dFdy(here)));
  float solid = clamp(d / px + .5, 0., 1.) * alpha;

  // The shadow: close and faint under a panel that hangs on the display, deep and soft under a lifted one. On the black page it is nothing.
  float dark = 1. - (1. - mix(.2, .34, lift) * shade(p, half_, mix(4., 9., lift), mix(10., 15., lift)))
                  * (1. - .7 * lift * shade(p, half_ - 6. * lift, 34. * lift, 1. + 46. * lift));
  dark = max(dark, .8 * exp(-pow(max(-d - .25, 0.) / .45, 2.))) * alpha;                           // and the line it draws around itself

  // Light bends in the round of a drop's rim as in any glass. Once it is flat only a trace of that is left, too little to see an edge within the edge.
  float rim = min(mix(8., 26., drop), .6 * min(half_.x, half_.y)), high = mix(5., 74., drop), lean = 1. - clamp(d / rim, 0., 1.);
  vec2 out_ = facing(p, half_);
  vec3 round_ = vec3(out_ * lean, sqrt(1. - lean * lean));
  float reach = high + rim * round_.z * drop;
  vec3 ray = refract(vec3(0, 0, -1), round_, 1. / 1.5);
  vec2 to = here - ray.xy / ray.z * reach;
  float grain = clamp(2.5 * max(length(dFdx(to)), length(dFdy(to))), mix(12., 1., drop), 32.);
  if (solid <= 0.) { color = vec4(0, 0, 0, dark); return; }

  vec3 glass = haze(to);
  if (drop > 0.) {                                        // a drop is clear
    vec3 clear_ = vec3(0);
    for (int i = 0; i < 5; i++) {                         // a little farther for blue than for red
      vec3 bent = refract(vec3(0, 0, -1), round_, 1. / (1.47 + .015 * float(i)));
      clear_ += behind(here - bent.xy / bent.z * reach, grain) * max(vec3(1. - .5 * float(i), 1. - .5 * abs(float(i) - 2.), .5 * float(i) - 1.), vec3(0)) / vec3(1.5, 2., 1.5);
    }
    glass = mix(glass, clear_, drop);
  }

  // The body: richer in color, and lifted off black, in the display's white. The numbers are measured from macOS's.
  float gray = dot(glass, LUMA) / dot(white, LUMA);
  vec3 body = max(.957 * glass + mix(.144 - .284 * gray, .06, drop) * white, 0.);
  // Bright things behind it dim only as far as the panel's quiet words need, for a contrast of 4.5 on its lighter parts too. A deep red is so dark by itself
  // that this would leave black: from there on it stays the glass it was, warmed like the rest of the display, and the words keep a contrast of 4.
  float most = max((light(white * quiet) + .05) / 5.45 - .05, .018);
  body *= mix(1., pow(1. + pow(light(body) / most, 5.), -1. / 11.), lift);

  // The line of light: a point wide, brightest at the top. On a drop it is a lamp's, that shines through to the other side.
  float line = clamp((1. - d) / px + .5, 0., 1.), up = max(-out_.y, 0.), foot = max(out_.y, 0.);
  vec2 lamp = normalize(vec2(1.15 * slab.z, -130.) - (here - slab.xy));
  float glint = pow(max(dot(out_, lamp), 0.), 7.) + .45 * pow(max(-dot(out_, lamp), 0.), 9.);
  body += white * line * mix(.09 + .14 * up * up + .07 * foot * foot, .1 + .7 * glint, drop);
  body += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  color = vec4(clamp(body, 0., 1.) * solid, solid + dark * (1. - solid));
}`;
