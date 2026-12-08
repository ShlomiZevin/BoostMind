// The home's A-Identity strip (his ask 2026-12-08, feiglin-agent-1: "a strip in the hero where the meeting link is, with some
// animation, for the video and for the site - maybe 2 links"): takes the hero band (livestrip.js) before the Syncs panel and the
// drop video. Right: פ-AI-גלין's neural face with a pulse ring; middle: A-Identity. + a line that flips between two; left: two
// buttons - the video (only once it is on the verse: VIDEO in W.videos) and the party's site. A neural net drifts behind it.
// CSS only (verse.css .aidb), still for prefers-reduced-motion.
import { T } from './copy.js';
import { esc, track } from './ui.js';

export const AID_PANEL = false;           // OFF until the video's launch (his call 2026-12-08: "turn it off, we wait for the launch"); true = on (it takes the band before Syncs / the drop video)
const VIDEO = 'feiglin-agent-1';           // the video's id on the verse (its button shows by itself once it is published)
const SITE = '/aidentity/';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>';
const NET = '<svg class="aidb-net" viewBox="0 0 360 72" preserveAspectRatio="none" aria-hidden="true"><g>'
  + [[20, 14, 70, 40], [70, 40, 130, 18], [130, 18, 190, 50], [190, 50, 250, 22], [250, 22, 300, 52], [300, 52, 350, 16], [70, 40, 110, 64], [190, 50, 230, 66], [130, 18, 160, 6], [250, 22, 280, 6]]
    .map(([a, b, c, d], i) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" style="animation-delay:${-i * 0.7}s"/>`).join('')
  + [[20, 14], [70, 40], [130, 18], [190, 50], [250, 22], [300, 52], [350, 16], [110, 64], [230, 66], [160, 6], [280, 6]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2" style="animation-delay:${-i * 0.5}s"/>`).join('')
  + '</g></svg>';

const hasVideo = () => typeof W !== 'undefined' && Array.isArray(W.videos) && W.videos.some((v) => v.id === VIDEO && !v.hidden);
let seen = false;
export function aidPanel() {
  const P = T.aidPanel, vid = hasVideo();
  if (!seen) { seen = true; track('aid_panel_view', vid ? 'video' : 'site'); }
  requestAnimationFrame(() => requestAnimationFrame(fitAid));
  return `<div class="aidb" role="group" aria-label="${esc(P.aria)}">
    ${NET}<i class="aidb-scan"></i>
    <a class="aidb-face" href="${SITE}" data-aidb="face" aria-hidden="true" tabindex="-1"><img src="/aidentity/img/hero.jpg" alt="" loading="lazy"></a>
    <a class="aidb-txt" href="${SITE}" data-aidb="text">
      <span class="aidb-brand"><img src="/aidentity/img/logo-icon.png" alt="" width="22" height="10"><b>A-Identity<i>.</i></b></span>
      <span class="aidb-flip"><span>${esc(P.h1)}</span><span>${esc(P.h2)}</span></span>
    </a>
    <span class="aidb-go${vid ? '' : ' one'}">
      ${vid ? `<a class="aidb-b v" href="/v/${VIDEO}" data-aidb="video">${PLAY}${esc(P.video)}</a>` : ''}
      <a class="aidb-b s" href="${SITE}" data-aidb="site">${esc(P.site)}</a>
    </span>
  </div>`;
}

// every line always whole (his note 2026-12-08, iPhone: "התפקדו" lost its last letter): a line wider than its place shrinks until it fits
function fitAid() {
  document.querySelectorAll('.aidb-flip > span, .aidb-brand').forEach((s) => {
    s.style.fontSize = ''; let f = parseFloat(getComputedStyle(s).fontSize) || 16;
    for (let i = 0; i < 20 && s.scrollWidth > s.clientWidth + 0.5 && f > 10; i++) { f -= 0.5; s.style.fontSize = f + 'px'; }
  });
}
addEventListener('resize', () => { if (document.querySelector('.aidb')) fitAid(); });
document.fonts && document.fonts.ready.then(() => { if (document.querySelector('.aidb')) fitAid(); });
document.addEventListener('click', (e) => { const a = e.target.closest('[data-aidb]'); if (a) track('aid_panel_open', a.dataset.aidb); }, true);
