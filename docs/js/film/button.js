/** The film's one button: pause, play or replay. */

const ICONS = {
  pause: ['Pause the film', '<path d="M-3.1-5.2v10.4M3.1-5.2v10.4"/>'],
  play: ['Play the film', '<path fill="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M-3.4-5.4V5.4L5.6 0Z"/>'],
  replay: ['Replay the film', '<path stroke-width="2" d="M1.15-5.8A6.6 6.6 0 1 1-5.7-2.6"/><path fill="currentColor" stroke-width="1.2" stroke-linejoin="round" d="M-2.4-5.9L1.8-8.5V-3.3Z"/>'],
};

/**
 * Adds it to `host`; `pressed()` hears a press. Returns `show(what, there)`: which of the three it is, and how much it is there, 0 to 1.
 * The keyboard finds it, and brings it to light, even when it is not there yet.
 */
export function createButton(host, pressed) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'film-button';
  button.innerHTML = `<svg viewBox="-18 -18 36 36" aria-hidden="true">${Object.entries(ICONS).map(([name, [, drawing]]) => `<g data-icon="${name}">${drawing}</g>`).join('')}</svg>`;
  button.addEventListener('click', pressed);
  host.append(button);
  return (what, there) => {
    button.style.setProperty('--there', there);
    button.style.pointerEvents = there ? '' : 'none';
    if (button.dataset.shows === what) return;
    button.dataset.shows = what;
    button.ariaLabel = ICONS[what][0];
  };
}
