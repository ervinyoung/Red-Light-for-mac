/** What is written and drawn on the panel, as in RedLightApp.swift: its words, its icons, and the parts face.js brings to life. */

/* Icons: one unit is one point at the panel's 13 point type. */
const stroke = d => `<path d="${d}"/>`, solid = d => `<path fill="currentColor" stroke="none" d="${d}"/>`;
const lights = [[0, -3.42], [-5.03, -1.24], [5.03, -1.24], [-6.75, 3.42], [6.75, 3.42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".81" fill="currentColor" stroke="none"/>`).join('');
const ICONS = {
  sun: '<circle r="2.76"/>' + stroke('M0-6.3V-5M4.45-4.45L3.54-3.54M6.3 0H5M4.45 4.45L3.54 3.54M0 6.3V5M-4.45 4.45L-3.54 3.54M-6.3 0H-5M-4.45-4.45L-3.54-3.54'),
  keys: stroke('M-2.55 3.45h5.1') + lights,
  timer: stroke('M0-3.9V-5.93A5.93 5.93 0 1 1-4.46-3.9') + '<path fill="currentColor" stroke-width=".5" stroke-linejoin="round" d="M-2.75-2.8L.55-.6A.8.8 0 1 1-.62.5Z"/>',
  sunrise: stroke('M-7.6 5.6H7.6M-6.8 2.9h1.7M6.8 2.9H5.1M-4.8-1.8l1.2 1.2M4.8-1.8L3.6-.6M0-2.5V-6.6M-2.05-4.75L0-6.65L2.05-4.75') + solid('M-3.16 4.35A3.42 3.42 0 1 1 3.16 4.35Z'),
  pause: solid('M-3.1-5.2h1.6q.8 0 .8.8v8.8q0 .8-.8.8h-1.6q-.8 0-.8-.8v-8.8q0-.8.8-.8zM1.5-5.2h1.6q.8 0 .8.8v8.8q0 .8-.8.8H1.5q-.8 0-.8-.8v-8.8q0-.8.8-.8z'),
  play: solid('M-4.4-4.4q0-1.4 1.2-.7L4.6-.6q1 .6 0 1.2L-3.2 5.1q-1.2.7-1.2-.7z'),
  /* The dropper is half full, and the video's triangle is cut out of its screen. */
  dropper: `<g transform="rotate(45)">${stroke('M-1.75-1.9V4.3Q-1.75 5.4-.9 6L0 7.3L.9 6Q1.75 5.4 1.75 4.3V-1.9')}${solid('M-1.75 1.6H1.75V4.3Q1.75 5.4.9 6L0 7.3L-.9 6Q-1.75 5.4-1.75 4.3ZM-3.2-3.1q0-.75.75-.75h.5q.35 0 .35-.35V-5.8a1.6 1.6 0 0 1 3.2 0V-4.2q0 .35.35.35h.5q.75 0 .75.75T2.45-2.35H-2.45Q-3.2-2.35-3.2-3.1z')}</g>`,
  video: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M-4.9-5.1H4.9Q6.9-5.1 6.9-3.1V3.1Q6.9 5.1 4.9 5.1H-4.9Q-6.9 5.1-6.9 3.1V-3.1Q-6.9-5.1-4.9-5.1zM-2-2.3V2.3Q-2 3.1-1.3 2.7L2.6.45Q3.3 0 2.6-.45L-1.3-2.7Q-2-3.1-2-2.3z"/>',
  back: `<g stroke-width="1.9" stroke-linejoin="round">${stroke('M-1-4.6A5.6 5.6 0 1 1-5.6 1M1.4-7.4L-1.4-4.6L1.4-1.8')}</g>`,
};
const icon = name => `<svg viewBox="-9 -9 18 18" aria-hidden="true">${ICONS[name]}</svg>`;

const slider = (part, title, mark, inside, kind = '') => `
  <div class="rl-row">${icon(mark)}<div class="rl-pill ${kind}" data-part="${part}" aria-label="${title}"><div aria-hidden="true">${inside}</div></div></div>`;

/** A track's half height, the thumb's way in it, and its length, in points. --inset and --long in css/panel.css say the same. */
export const RADIUS = 11.5, WAY = 228, LONG = 251;
/** A track, or `wide` times one as the lens shows it, with its dots: one at each Extra Dim level, and where macOS's own range begins. */
const track = (dots, wide = 1) => `<div class="rl-track">${dots.length ? `<svg viewBox="0 0 ${LONG * wide} ${2 * RADIUS}">${dots.map(p =>
  `<circle cx="${(RADIUS + WAY * p) * wide}" cy="${RADIUS}" r="${(p < .5 ? 1.5 : 2) * (wide > 1 ? 1.4 : 1)}" opacity="${p < .5 ? .4 : .75}"/>`).join('')}</svg>` : ''}</div>`;
/** A level: its value and its way back to Auto, over its track and thumb. */
const level = (part, title, mark, dots = []) => `
  <div class="rl-header" data-part="${part}-header">${title}<span data-part="${part}-value"></span><button class="rl-auto" data-part="${part}-auto" aria-label="Auto, ${title}">${icon('back')}Auto</button></div>
  ${slider(part, title, mark, `${track(dots)}<div class="rl-thumb"><div class="rl-ring"></div><div class="rl-lens">${track(dots, 2)}</div></div>`)}`;
const names = `<div class="rl-names">${['5s', '10s', '30s', '1m', '5m'].map(name => `<span>${name}</span>`).join('')}</div>`;
const item = (part, title, mark, name = title) => `<button class="rl-item" data-part="${part}" aria-label="${name}">${icon(mark)}${title}</button>`;
const END = '<div class="rl-rule rl-end"></div>';

const TOP = `
<div class="rl-title">Red Light<button class="rl-switch" data-part="switch" role="switch" aria-label="Red Light"></button></div>
<div class="rl-subtitle" data-part="subtitle"></div>
<div class="rl-rule"></div>`;
const RED = level('red', 'Red', 'sun');

/** The panel down to its first level, for the tile that js/room.js fills. */
export const GLANCE = TOP + RED;
/** The row that says for which app Red has stepped aside, for the tile that js/truecolor.js fills: one icon is for apps, the other for video. */
export const TRUE_COLOR = `<div class="rl-item rl-on">${icon('dropper')}${icon('video')}<div>True Color for <span></span></div></div>`;
export const FACE = `${TOP}
<div class="rl-fold" data-part="controls"><div>
  ${RED}${END}
  ${level('keyboard', 'Keyboard Backlight', 'keys', [.1, .2, .3, .4, .5])}
  <div class="rl-header">Turn Off After Inactivity</div>
  ${slider('idle', 'Turn Off After Inactivity', 'timer', `<div class="rl-track"></div>${names}<div class="rl-thumb"><div class="rl-capsule">${names}</div></div>`, 'rl-choice')}${END}
  <div class="rl-header" data-part="pause-title"></div>
  ${item('pause-hour', 'For an Hour', 'pause', 'Pause for an hour')}${item('pause-sunrise', 'Until Sunrise', 'sunrise', 'Pause until sunrise')}${item('resume', 'Resume Red Light', 'play')}${END}
</div></div>
<div class="rl-item">Red Light Settings…</div>`;
