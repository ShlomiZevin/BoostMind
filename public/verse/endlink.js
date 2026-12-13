// A link at the end of a video (his ask 2026-12-13: "in the end of the video it should be possible to press the link" -
// Midrag's videos first, then any campaign). The record carries endLink {url, text, from?, paid?, color?} (techietech-api/publish.js
// cleanEndLink); the Studio's Send sets it. From second `from` (none = the last 6) its button comes up in `host`; a paid one
// says "ממומן". In the feed, where videos loop, such a video stops on its last picture for a moment, so there is time to press,
// and then starts again. While it shows, the words and buttons over the picture step aside (verse.css .el-on / html.el-end):
// the ending is often the customer's own card. A paid one is counted for its customer (custhit.js
// -> /customers/<id>/stats), any other like the strips: ad_view "<video id>:end", ad_click "<video id>" (Backstage: נתונים).
import { I, esc, track } from './ui.js';
import { custHit } from './custhit.js';

const LAST = 6, HOLD = 9000;   // seconds before the end / how long the last picture waits
const OUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5H6a1.500 1.500 0 0 0-1.500 1.500V18A1.500 1.500 0 0 0 6 19.500h11.500A1.500 1.500 0 0 0 19 18v-7"/><path d="M11 13 19.500 4.500M14.500 4.500h5v5"/></svg>';
const ARROW = '<svg viewBox="0 0 14 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3 3 12l8 9"/></svg>';

export function endLink({ v, video, host, root, again }) {
  const l = v.endLink, none = { holding: () => false, over() {}, destroy() {} };
  video.loop = !!again && !l;   // (the feed's elements are shared: a video without a link loops again)
  if (!l || !/^https:\/\//.test(l.url) || !host) return none;
  const hit = (what) => (l.paid ? custHit('end', v.id, what, again ? 'feed' : 'player') : what === 'click' ? track('ad_click', v.id) : track('ad_view', v.id + ':end'));
  const wa = /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(l.url);
  const a = document.createElement('a');
  a.className = 'el'; a.href = l.url; a.target = '_blank'; a.rel = 'noopener' + (l.paid ? ' sponsored' : '');
  a.setAttribute('data-t-skip', '');   // counted here, not as a message to us (t.js counts every WhatsApp link as one)
  // in the brand's own colour, its words white or dark - whichever reads on it
  const c = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(l.color || '');
  if (c) { a.style.setProperty('--el-c', l.color); a.style.setProperty('--el-t', [.299, .587, .114].reduce((s, k, i) => s + k * parseInt(c[i + 1], 16), 0) > 150 ? '#111' : '#fff'); }
  // "לחצו כאן" + arrows that blink toward it (his note 2026-12-13: low on the picture, people may not see it or not know it is
  // a button) - the link's own words under it; a light ring leaves the button every couple of seconds (verse.css .el-b)
  a.innerHTML = `<span class="el-b">${wa ? I.whatsapp : OUT}<span class="el-w"><b>לחצו כאן</b><em>${esc(l.text)}</em>${l.paid ? '<small>ממומן</small>' : ''}</span><i class="el-go" aria-hidden="true">${ARROW.repeat(3)}</i></span>`;
  a.addEventListener('click', (e) => { e.stopPropagation(); hit('click'); });
  host.append(a);
  let on = false, seen = false, hold = 0;
  const show = (x) => {
    if (x === on) return;
    on = x; root.classList.toggle('el-on', x); document.documentElement.classList.toggle('el-end', x);
    if (x && !seen) { seen = true; hit('view'); }
  };
  const time = () => { const d = video.duration; if (d) show(video.currentTime >= Math.min(l.from || d - LAST, d - 1)); };
  const over = () => { clearTimeout(hold); hold = 0; };
  const ended = () => { show(true); if (again) { over(); hold = setTimeout(() => { hold = 0; if (!document.hidden) again(); }, HOLD); } };
  video.addEventListener('timeupdate', time); video.addEventListener('seeking', time); video.addEventListener('ended', ended); video.addEventListener('play', over);
  return { holding: () => !!hold, over,
    destroy() { over(); video.removeEventListener('timeupdate', time); video.removeEventListener('seeking', time); video.removeEventListener('ended', ended); video.removeEventListener('play', over); root.classList.remove('el-on'); document.documentElement.classList.remove('el-end'); a.remove(); } };
}
