/** What the graphics chip draws. Light is added up as light, in the primaries of Display P3, and only coded for the screen at the end. */
import { P3, WARMED } from '../warmth.js?v=68564163';

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

const COLOR = `${WARMED}
uniform vec4 warmth[POINTS];                              // what the app's Red does to the display (see js/warmth.js), from its middle out to its corners
vec3 coded(vec3 l) { l = clamp(l, 0., 1.); return mix(l * 12.92, 1.055 * pow(l, vec3(1. / 2.4)) - .055, step(.0031308, l)); }
vec3 lightOf(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }                 // undoes it
vec2 pictured(vec2 p) { return (p - PICTURE.xy) / PICTURE.zw * vec2(.5, -.5) + .5; }                    // where in the display's picture a place on the lying lid is
/* What Red does at a place of the lying lid's display: how far that is outside the rounded rectangle in which the red gathers says it (see js/gather.js). */
vec4 warmthAt(vec2 p) {
  vec2 q = INSET + RADIUS - (DISPLAY.zw - abs(p - DISPLAY.xy)) / (2. * DISPLAY.w), over = pow(max(q, 0.), vec2(POWER));
  float far = pow(over.x + over.y, 1. / POWER) + min(max(q.x, q.y), 0.) - RADIUS;
  float i = clamp((far - FROM) / (TO - FROM), 0., 1.) * float(POINTS - 1); int k = min(int(i), POINTS - 2);
  return mix(warmth[k], warmth[k + 1], i - float(k));
}
vec3 displayed(vec3 srgb, vec2 p) {                       // the light of the display at this place, where its picture has this color
  const mat3 WIDER = mat3(.8224621, .0331941, .0170827, .1775380, .9668058, .0723974, 0, 0, .9105199);
  return lightOf(warmed(coded(WIDER * lightOf(srgb)), warmthAt(p)));
}
/* Half a step of noise hides the steps between the darkest grays. True black stays black. */
vec3 finished(vec3 l) {
  ${P3 ? '' : 'l = mat3(1.2249401, -.0420569, -.0196376, -.2249404, 1.0420571, -.0786361, 0, 0, 1.0982735) * l;'}
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec3 c = coded(l); return c + (n - .5) / 255. * smoothstep(0., .004, max(c.r, max(c.g, c.b)));
}
float traced(sampler2D picture, vec2 at) { return pow(texture(picture, at).r, 2.2); }                   // the traced pictures' own curve
/* The light at one of so many angles, whose small pictures lie ACROSS in a row, each a tile of so many pixels. */
float traced(sampler2D sheet, int k, int count, vec2 tile, vec2 p) { return traced(sheet, (vec2(k % ACROSS, k / ACROSS) + p / tile) / vec2(ACROSS, count / ACROSS)); }
/* The fine blasted grain of the metal, which shows more where it shines. */
float grain(float light) {
  vec3 p = fract(gl_FragCoord.xyx * .1031); p += dot(p, p.yzx + 33.33);
  return 1. + mix(.16, .22, smoothstep(.08, .3, light)) * (fract((p.x + p.y) * p.z) - .5);
}
/* As the room's lights come up, light runs from the middle outward, and what shines catches it first. */
uniform vec2 dawn;                                        // how far out it has come, and how far what shines is ahead
float lit(float l, float x) { return l * pow(clamp(l / .15, 1e-4, 1.), dawn.y) * (1. - smoothstep(dawn.x, dawn.x + .7, abs(x) / SIDE)); }
/* Rough metal is a mirror broken into tiny facets (GGX). How much they hide of each other, seen at this slant. */
float hidden(float c, float a) { return .5 * sqrt(1. + a * a * (1. / (c * c) - 1.)) - .5; }
`;

const SHAPES = `
/* How far within the edge of a box p is, in cm, true near that edge. A box is its middle and half its size. Its corners bend so far along either
   side, by a power: 2 is a circle's, more is eased. */
float inset(vec2 p, vec4 box, vec3 corner) {
  vec2 side = box.zw - abs(p - box.xy), q = max(1. - side / corner.xy, 0.);
  if (min(q.x, q.y) == 0.) return min(side.x, side.y);
  vec2 slope = pow(q, vec2(corner.z - 1.)); float f = pow(dot(q, slope), 1. / corner.z);
  return (1. - f) * pow(f, corner.z - 1.) / length(slope / corner.xy);
}
float covered(float far) { return clamp(.5 + far / length(vec2(dFdx(far), dFdy(far))), 0., 1.); }        // how much of a pixel lies within, its middle being so far in
`;

const CAMERA = `
uniform vec3 eye, right, up, fwd;
uniform vec4 lens;                                        // focal length over half the canvas, across and up, then the middle's place
uniform vec4 hinge;                                       // its y and z, and the cosine and sine of the lid's angle
vec4 seen(vec3 p) {                                       // in clip space, from 100 to 450 cm away
  vec3 q = p - eye; float z = dot(q, fwd);
  return vec4(dot(q, right) * lens.x + z * lens.z, dot(q, up) * lens.y + z * lens.w, (z * 550. - 90000.) / 350., z);
}
vec3 stood(vec3 p) {                                      // from the lying lid to where it stands
  return vec3(p.x, hinge.x - p.y * hinge.z + (p.z - hinge.y) * hinge.w, hinge.y + p.y * hinge.w + (p.z - hinge.y) * hinge.z);
}`;

const WHOLE = `${HEAD}
out vec2 at;
void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(at * 2. - 1., 0, 1); }`;

/** The display's picture as light, small, for what it lights. */
export const GLOW = [WHOLE, `${HEAD}${COLOR}
uniform sampler2D desktop;
in vec2 at; out vec4 color;
void main() { color = vec4(displayed(texture(desktop, at).rgb, (at - .5) * vec2(2, -2) * PICTURE.zw + PICTURE.xy), 1); }`];

/** The base's rectangle: for each place of it, where it is in the pictures, and which way the eye looks. */
const OVER_BASE = `${HEAD}
uniform vec4 rect;                                        // left, top, right, bottom in clip space
uniform vec4 stage;                                       // the same in the stage, from the middle of the lens
uniform vec3 right, up, fwd; uniform float focal;
out vec2 at; out vec3 way;                                // the way the eye looks
void main() {
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 q = mix(stage.xy, stage.zw, at); way = fwd * focal + right * q.x - up * q.y;
  gl_Position = vec4(mix(rect.xy, rect.zw, at), 0, 1);
}`;
const DECK = `
uniform vec3 eye;
in vec2 at; in vec3 way; out vec4 color;
vec3 onDeck() { return eye - way * (eye.z / way.z); }     // where the deck is, or would be
float down(vec2 p) { return max(FRONT - p.y, 0.) * eye.z / (p.y - eye.y); }                            // how far down the front side, where that is seen here
/* How much this place is in the scoop. To reach it, the scoop must begin so far into the deck, which it does up to this end. */
float scoop(vec2 p) {
  float into = max(p.y - FRONT, 0.) + down(p) / SCOOP.y;
  if (into > SCOOP.x) return 0.;
  float t = pow(1. - into / SCOOP.x, 1. / 3.), u = 1. - t, end = dot(SCOOP_END, vec4(u * u * u, 3. * u * u * t, 3. * u * t * t, t * t * t));
  return smoothstep(0., .04, end - abs(p.x));
}
`;

/**
 * What the base mirrors of the display: metal and keys are as rough as each other. It is soft everywhere, so it needs few pixels.
 */
export const SPILL = [OVER_BASE, `${HEAD}${COLOR}${DECK}
uniform vec4 hinge;
uniform sampler2D glow;

/* What a rough mirror at p, facing n, shows of the display: the mean of WAYS that light can come (Heitz 2018), each from a patch as large as its share. */
vec3 mirrored(vec3 p, vec3 n, float a) {
  const int WAYS = 32;
  const float SOFT = 1.5;                                 // no patch is smaller: close to the hinge the picture's white words would lie on the metal like stains
  vec3 b = vec3(0, n.z, -n.y), to = normalize(eye - p), v = vec3(to.x, dot(to, b), dot(to, n));
  vec3 wide = normalize(vec3(a * v.xy, v.z)), t1 = normalize(vec3(-wide.y, wide.x, 0)), t2 = cross(wide, t1);
  vec3 faces = vec3(0, -hinge.w, -hinge.z);               // the way the display faces
  float gap = dot(p - vec3(0, hinge.xy), faces) + PANE_Z - hinge.y, toEye = hidden(v.z, a), all = 0.; vec3 sum = vec3(0);
  for (int i = 0; i < WAYS; i++) {
    float r = sqrt((float(i) + .5) / float(WAYS)), turn = 6.2831853 * fract((float(i) + .5) * .61803399), x = r * cos(turn);
    float y = mix(sqrt(1. - x * x), r * sin(turn), .5 + .5 * wide.z);
    vec3 facet = x * t1 + y * t2 + sqrt(max(0., 1. - x * x - y * y)) * wide, h = normalize(vec3(a * facet.xy, max(0., facet.z)));
    float vh = dot(v, h); vec3 l = 2. * vh * h - v;
    if (l.z <= 0.) continue;
    float share = mix(F0, 1., pow(1. - vh, 5.)) * (1. + toEye) / (1. + toEye + hidden(l.z, a));
    all += share;
    vec3 from = vec3(l.x, l.y * b.yz + l.z * n.yz); float toward = -dot(from, faces);
    if (toward <= 0. || gap <= 0.) continue;
    float far = gap / toward; vec3 hit = p + from * far;
    vec2 there = vec2(hit.x, dot(hit.yz - hinge.xy, vec2(-hinge.z, hinge.w)));                          // the same place on the lying lid
    float d = h.z * h.z * (a * a - 1.) + 1., chance = a * a / (3.14159265 * d * d * (1. + toEye) * 4. * v.z);
    float patch_ = max(far / sqrt(float(WAYS) * chance * toward), SOFT);                                // its side, in cm
    vec2 inside = smoothstep(-.5, .5, (DISPLAY.zw - abs(there - DISPLAY.xy)) / patch_);
    if (inside.x * inside.y <= 0.) continue;
    sum += share * inside.x * inside.y * textureLod(glow, pictured(there), log2(patch_ * float(textureSize(glow, 0).x) / (2. * PICTURE.z)) + 1.).rgb;
  }
  return sum / max(all, 1e-4);
}
void main() {
  vec3 p = onDeck(), n = vec3(0, 0, 1);
  float sunk = scoop(p.xy);
  if (sunk > 0.) n = normalize(mix(n, normalize(vec3(0, -SCOOP.y, 1)), sunk));
  color = vec4(mirrored(p, n, ROUGH * ROUGH), 1);
}`];

/**
 * The base. It never moves, so it is pictures of the open Mac: the room's light on it, which smaller ones turn down for where the lid stands,
 * the light of its keys, and how much each place gives back of what is above it, which here is the display. Only the shut Mac has the room's
 * light in a picture of its own, for its seam and its scoop. The first of the lid's angles lead from one to the other.
 */
export const BASE = [OVER_BASE, `${HEAD}${COLOR}${SHAPES}${DECK}
uniform sampler2D room, shut, keys, sky, cover, turns, spill;
uniform vec4 tops;                                        // the light a full white stands for in the room's two, the keys', the sky's and the small pictures
uniform vec3 light;                                       // how bright the room, the display and the keys are
uniform float turn;                                       // where the lid stands among the small pictures
/* How much of the room's light the lid leaves this place of the deck. Around the deck and in the scoop it takes none. */
float shaded(vec2 p) {
  float open = max(1. - covered(inset(p, OUTLINE, OUTLINE_CORNER) - CHAMFER), scoop(p));
  if (open == 1.) return 1.;
  vec2 q = clamp(vec2(p.x / SIDE * .5 + .5, 1. - p.y / FRONT) * TILE, vec2(.5), TILE - .5);
  int k = min(int(turn), TURNS - 2); float left = mix(traced(turns, k, TURNS, TILE, q), traced(turns, k + 1, TURNS, TILE, q), turn - float(k)) * tops.w;
  return mix(left, 1., open);
}

void main() {
  vec2 p = onDeck().xy;
  float mirrored = mix(traced(shut, at), traced(room, at) * shaded(p), min(turn, 1.)) * tops.x;
  vec3 l = vec3(lit(mirrored, p.x) * light.x);
  if (light.y > 0.) l += traced(sky, at) * tops.z * light.y * texture(spill, at).rgb;
  l = l * TINT + traced(keys, at) * tops.y * light.z * vec3(.96, .985, 1.);
  color = vec4(finished(l * grain(l.g)), texture(cover, at).r);
}`];

/** What stands before the lid's foot: drawn in depth only. */
export const FRONT = [`${HEAD}${CAMERA}
in vec3 place;
void main() { gl_Position = seen(place); }`, `${HEAD}
out vec4 color;
void main() { color = vec4(0); }`];

/** The lid: its own triangles, wearing the light traced for its edge and back, its logo, and the display's picture. */
export const LID = [`${HEAD}${CAMERA}
in vec3 place; in vec4 light;
out vec3 lying, standing; out vec4 wears;
void main() { lying = place; standing = stood(place); wears = light; gl_Position = seen(standing); }`, `${HEAD}${COLOR}${SHAPES}
uniform vec3 eye; uniform vec4 hinge;
uniform sampler2D edges, desktop;
uniform float edgesTop, edgesAt;                          // the light a full white stands for, and where the lid stands among their angles
uniform vec4 logo[LOGO];                                  // the lines around the logo, each from corner to corner
uniform vec2 logoAt, logoHalf;
uniform float room;                                       // how bright the room is
uniform float wake, icon;
in vec3 lying, standing;                                  // on the lying lid, and in the room
in vec4 wears;                                            // where its light is in the table (column and row), and which rows are its own (see lid.js)
out vec4 color;

float edgeLight() {
  int k = min(int(edgesAt), EDGES - 2); vec2 p = vec2(wears.x, clamp(wears.y, wears.z, wears.w)) + .5;
  return mix(traced(edges, k, EDGES, EDGE_TILE, p), traced(edges, k + 1, EDGES, EDGE_TILE, p), edgesAt - float(k)) * edgesTop;
}

/* The logo is a dark mirror. All it shows of the room is the upper end of a dim glow far behind the Mac, askew: it slides off as the lid gives. */
float polish(vec3 l) {
  const float LIGHT = .045, FAR = 95., HIGH = 43., SLANT = .35;
  vec3 hit = standing + l * ((FAR - standing.y) / max(l.y, .05));
  float above = hit.z + SLANT * hit.x - HIGH;
  return LIGHT * smoothstep(.5, -.5, above) * smoothstep(-24., -14., above);
}
float logoHere() {                                        // how far inside the logo's edge this is, in pixels
  mat2 pixels = inverse(mat2(dFdx(lying.xy), dFdy(lying.xy)));
  if (any(greaterThan(abs(lying.xy - logoAt), logoHalf + .2))) return -9.;
  float far = 1e6; bool inside = false;
  for (int i = 0; i < LOGO; i++) {
    vec2 a = pixels * (logo[i].xy - lying.xy), way = pixels * (logo[i].zw - logo[i].xy), b = a + way;
    far = min(far, length(a - way * clamp(dot(a, way) / dot(way, way), -1., 0.)));
    if ((a.y > 0.) != (b.y > 0.) && a.x > a.y * way.x / way.y) inside = !inside;
  }
  return inside ? far : -far;
}
/* The metal, and the logo in it. Behind that is a lamp that wakes with the display: even, white, and dim as in a dark room, with a breath of its
   light on the metal around. */
vec3 metal() {
  const float LAMP = .55, BREATH = .022;
  vec3 d = normalize(standing - eye), n = vec3(0, hinge.wz); vec2 off = (lying.xy - logoAt) / logoHalf;
  float logo = clamp(.5 + logoHere(), 0., 1.), mirrors = mix(.005, 1., pow(1. + dot(d, n), 5.));
  float light = edgeLight(), mirrored = mix(light * grain(light), polish(reflect(d, n)) * mirrors, logo);
  float lamp = mix(BREATH * exp(-.8 * dot(off, off)), LAMP * (1. - mirrors), logo);
  return lit(mirrored, lying.x) * room * TINT + lamp * wake;
}

vec3 sharp(vec2 uv, vec2 x, vec2 y) {                     // the picture, four looks to a pixel, so that small text stays sharp. x and y are the way to the next pixels
  vec2 look = vec2(.125, .375); vec3 sum = vec3(0);
  for (int i = 0; i < 4; i++) { sum += textureGrad(desktop, uv + x * look.x + y * look.y, x / 2., y / 2.).rgb; look = vec2(look.y, -look.x); }
  return sum / 4.;
}
vec3 display() {
  vec2 p = lying.xy, uv = pictured(p), nextX = dFdx(uv), nextY = dFdy(uv); float px = fwidth(p.y);
  float shows = covered(inset(p, DISPLAY, DISPLAY_CORNER)) * (1. - covered(inset(p, ISLAND, ISLAND_CORNER)));
  /* The camera in the island: a hole not quite as black, and deep in it the lens, a little blue where it catches light. */
  float off = length(p - CAMERA.xy);
  vec3 l = (.0035 * covered(CAMERA.z - off) + vec3(.35, .5, 1.) * .02 * (1. - smoothstep(0., .5 * CAMERA.z, off))) * room;
  if (shows * wake <= 0.) return l;
  vec3 c = sharp(uv, nextX, nextY);
  /* The icon of an open panel lies on an even wash of light, no sharper than the picture. The icon is white, and gets no brighter. */
  c += 23. / 255. * icon * (1. - smoothstep(.4, .9, c.g)) * clamp(.5 + inset(p, ICON, vec3(ICON.ww, 2)) / max(px, DISPLAY.z / 1000.), 0., 1.);
  /* A display is dimmer from the side. */
  float straight = dot(normalize(eye - standing), vec3(0, -hinge.w, -hinge.z));
  return l + displayed(c, p) * shows * wake * mix(.15, 1., pow(clamp(straight, 0., 1.), 1.2));
}

void main() {
  vec3 l = wears.z < 0. ? display() : metal();
  color = vec4(finished(l), 1);
}`];
