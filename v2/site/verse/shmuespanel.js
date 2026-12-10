// The home's שמועס strip (his ask 2026-12-10: "once we launch it, the strip on the hero, pointing to this app - prepare it, but
// don't put it live"): takes the hero band (livestrip.js) before every other panel once SHMUES_PANEL = true. Right: the שמועס logo
// with a gold pulse ring and a "typing..." bubble; middle: שמועס + a line that flips between two; left: the button into the app
// (the Friedman family group, /shmues/app/) - and "לצפייה" for the launch video once it is on the verse (VIDEO in W.videos).
// Navy + gold (the brand's own colours), the app's doodle wall faint behind it. CSS only (verse.css .shb), still for reduced motion.
import { T } from './copy.js';
import { esc, track } from './ui.js';

export const SHMUES_PANEL = true;        // ON since the launch, 2026-12-10 - false gives the band back (to A-Identity / Syncs / a drop video)
const VIDEO = 'shmues-launch';                       // the launch video's id on the verse, if it goes up there (its button shows by itself then)
const APP = '/shmues/app/';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>';

const hasVideo = () => !!VIDEO && typeof W !== 'undefined' && Array.isArray(W.videos) && W.videos.some((v) => v.id === VIDEO && !v.hidden);
let seen = false;
export function shmuesPanel() {
  const P = T.shmuesPanel, vid = hasVideo();
  if (!seen) { seen = true; track('shmues_panel_view', vid ? 'video' : 'app'); }
  requestAnimationFrame(() => requestAnimationFrame(fitShb));
  return `<div class="shb" role="group" aria-label="${esc(P.aria)}">
    <i class="shb-wall"></i>
    <a class="shb-face" href="${APP}" data-shb="face" aria-hidden="true" tabindex="-1"><img src="/shmues/img/logo.png" alt="" loading="lazy"><span class="shb-dots"><i></i><i></i><i></i></span></a>
    <a class="shb-txt" href="${APP}" data-shb="text">
      <span class="shb-brand"><b>שמועס</b><em>${esc(P.tag)}</em></span>
      <span class="shb-flip"><span>${esc(P.h1)}</span><span>${esc(P.h2)}</span></span>
    </a>
    <span class="shb-go${vid ? '' : ' one'}">
      ${vid ? `<a class="shb-b v" href="/v/${VIDEO}" data-shb="video">${PLAY}${esc(P.video)}</a>` : ''}
      <a class="shb-b a" href="${APP}" data-shb="app">${esc(P.join)}</a>
    </span>
  </div>`;
}

// every line always whole (as the A-Identity strip): a line wider than its place shrinks until it fits
function fitShb() {
  document.querySelectorAll('.shb-flip > span').forEach((s) => {
    s.style.fontSize = ''; let f = parseFloat(getComputedStyle(s).fontSize) || 16;
    for (let i = 0; i < 20 && s.scrollWidth > s.clientWidth + 0.5 && f > 10; i++) { f -= 0.5; s.style.fontSize = f + 'px'; }
  });
}
addEventListener('resize', () => { if (document.querySelector('.shb')) fitShb(); });
document.fonts && document.fonts.ready.then(() => { if (document.querySelector('.shb')) fitShb(); });
document.addEventListener('click', (e) => { const a = e.target.closest('[data-shb]'); if (a) track('shmues_panel_open', a.dataset.shb); }, true);
