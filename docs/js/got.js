/** What follows a press on "Try it free": the download begins as it always did, and the page says what to do with it. Any page can have this script by itself. */

const FILE = 'a[href$="Red-Light.dmg"]';
let got;

function build(href) {
  got = document.createElement('dialog');
  got.className = 'got';
  got.setAttribute('aria-labelledby', 'got');
  got.innerHTML = `<button class="shut" type="button" aria-label="Close"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg></button>
    <div class="scene" aria-hidden="true">
      <div><img src="${new URL('../img/icon.png', import.meta.url)}" alt="">Red&nbsp;Light</div>
      <div><svg viewBox="8 9 96 96"><defs><linearGradient id="got-a" x2="0" y2="1"><stop stop-color="#48484c"/><stop offset="1" stop-color="#2a2a2d"/></linearGradient></defs>
        <path fill="#3a3a3e" d="M10 32a10 10 0 0 1 10-10h20c3 0 5 1 7 3l5 5h40a10 10 0 0 1 10 10v20H10Z"/><rect x="10" y="38" width="92" height="56" rx="10" fill="url(#got-a)"/>
        <path fill="none" stroke="#8e8e93" stroke-width="4.5" stroke-linecap="round" d="M57.5 52 44 76M54.5 52 68 76M40 69.5h32"/></svg>Applications</div>
    </div>
    <h2 id="got" tabindex="-1" autofocus>Yours for ten&nbsp;nights.</h2>
    <p>Open Red&#8209;Light.dmg from your Downloads, then drag Red&nbsp;Light to&nbsp;Applications.</p>
    <p class="again">Nothing downloading? <a href="${href}">Try&nbsp;again</a></p>`;
  got.querySelector('.shut').addEventListener('click', () => got.close());
  document.body.append(got);
}

addEventListener('click', event => {
  const link = event.target.closest?.(FILE);
  if (!link || event.defaultPrevented || got?.contains(link)) return;    // the link itself is left alone: the browser downloads
  if (!got) build(link.href);
  got.showModal();
});
