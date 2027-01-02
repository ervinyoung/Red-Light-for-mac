/**
 * The launch offer: $14 for the first 100 buyers, in the corner. It comes when the film is over or the page is scrolled, and is there to the page's end.
 * Once closed it stays closed. The page can't know how many were sold: when the discount at Polar is used up, take out its call in js/main.js and the $14
 * in index.html.
 */
const KEY = 'launch-offer', CROSS = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg>';

/** `film` has the eye to itself until it ends, and `buy` has the link to the checkout. */
export function offer(film, buy) {
  try { if (localStorage.getItem(KEY)) return; } catch {}                // no storage: it is there on every visit
  const card = document.createElement('aside');
  card.className = 'launch away';
  card.ariaLabel = 'Launch offer';
  card.innerHTML = `<div><h2>$14 for the first 100&nbsp;buyers.</h2><p>That’s over half&nbsp;off.</p></div>
    <a class="pill" href="${buy.querySelector('a.quiet').href}" aria-label="Buy for $14">Buy</a><button class="shut" type="button" aria-label="Close">${CROSS}</button>`;
  film.after(card);

  const page = document.documentElement, quiet = new AbortController(), { signal } = quiet;
  /** `offered` makes room for it: css/launch.css lifts the film's button, and the footer ends above it. */
  function come() { quiet.abort(); page.classList.add('offered'); card.classList.remove('away'); }
  film.addEventListener('ended', come, { signal });
  addEventListener('scroll', () => { if (scrollY > 80) come(); }, { signal, passive: true });
  card.querySelector('.shut').addEventListener('click', () => {
    page.classList.remove('offered');
    card.classList.add('away');
    try { localStorage.setItem(KEY, 'closed'); } catch {}
  });
}
