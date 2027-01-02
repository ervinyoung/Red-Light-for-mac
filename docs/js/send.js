/** The phone's button. Red Light can't be installed there, so it sends this page to the visitor's Mac. */

/** `button` opens the share sheet. Where there is none it copies the address, and `status` says so. Without this script it is a link that starts an email. */
export function send(button, status) {
  const url = document.querySelector('link[rel=canonical]').href;
  button.addEventListener('click', async event => {
    event.preventDefault();
    if (navigator.share) return navigator.share({ title: 'Red Light for Mac', url }).catch(() => {});       // closed without sending: nothing to say
    try { await navigator.clipboard.writeText(url); status.textContent = 'Link copied. Open it on your Mac.'; }
    catch { status.textContent = `Open ${url} on your Mac.`; }
  });
}
