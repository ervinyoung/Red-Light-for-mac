/** The page: which part does what. Without this script everything is there, at rest. */

import { film } from './film/film.js';
import { compare } from './compare.js';
import { room } from './room.js';
import { trueColor } from './truecolor.js';
import { whenNear, whenSeen } from './view.js';

const $ = selector => document.querySelector(selector), tiles = $('.tiles');

whenNear(tiles, () => tiles.classList.add('near'));         // css/tiles.css holds their pictures back until then: the film's come first

/* The tiles, in the order in which they play. */
compare($('.compare'));
const keys = $('.keys');                                    // css/tiles.css steps their light down, and they rest after 2.8 s
if (whenSeen(keys, () => { keys.classList.replace('waiting', 'seen'); return 2800; })) keys.classList.add('waiting');
room($('.room'));
trueColor($('.true-color'));

/* Where the tiles swipe, the keyboard can scroll them too. */
new ResizeObserver(() => {
  if (getComputedStyle(tiles).overflowX !== 'visible') tiles.tabIndex = 0; else tiles.removeAttribute('tabindex');
}).observe(tiles);

/* A press shows (:active in the styles) while the finger is down. Without a listener for touches, iOS tells the page of a finger only once it has left. */
addEventListener('touchstart', () => {}, { passive: true });

film($('.film'));                                           // last: if anything before it fails, index.html shows the still
