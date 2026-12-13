// A paying customer's banner or button: what was really seen and pressed (his ask, 2026-12-13) - sent to its own place
// (techietech-api/custstats.js, Backstage -> לקוחות -> סטטיסטיקות), never into the site's own statistics.
//   custHit(kind, id, 'view' | 'click' | 'play', place)   'play' = a banner's link to the video. kind: 'ad' (a banner, ads.js) | 'end' (the button at a video's end, endlink.js)
//   watchSeen(selector, onSeen)                  onSeen(el) once half of el was on the screen for a whole second - however the page draws it
// The same browser counts a view of the same thing again only after 30 minutes; a double tap is one click. Not counted: Shlomi, his
// marked browsers (?notrack=1), a scripted browser.
import { him } from './gates.js';

const URL_ = 'https://europe-west1-boostmind-b052c.cloudfunctions.net/verseAds?op=hit';
const AGAIN = { view: 30 * 60e3, click: 3e3, play: 3e3 };
const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
const put = (s, k, v) => { try { s.setItem(k, v); } catch (e) { /* a private window */ } };
let mem = '';
const rnd = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
// the site's own random id of this browser (t.js makes it) - or one for this page, when the browser keeps nothing
function browser() { const v = get(localStorage, 't-v'); if (v && /^[a-z0-9]{4,16}$/.test(v)) return v; mem = mem || rnd(); put(localStorage, 't-v', mem); return mem; }
const last = new Map();

export function custHit(kind, id, e, place = '') {
  try {
    if (navigator.webdriver && !window.__custTest) return;
    if (him() || get(localStorage, 't-ignore')) return;
    const k = `ch:${kind}:${id}:${e}`, was = Math.max(last.get(k) || 0, +(get(localStorage, k) || 0)), now = Date.now();
    if (now - was < AGAIN[e]) return;
    last.set(k, now); put(localStorage, k, String(now));
    const body = JSON.stringify({ k: kind, id, e, at: place, v: browser(), r: get(sessionStorage, 't-r') || 'direct' });
    if (navigator.sendBeacon && navigator.sendBeacon(URL_, body)) return;   // (a click leaves the page: the beacon still goes)
    fetch(URL_, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
  } catch (err) { /* counting never breaks the page */ }
}

export function watchSeen(selector, onSeen) {
  if (!('IntersectionObserver' in window)) return;
  const timers = new Map(), known = new WeakSet();
  const stop = (el) => { clearTimeout(timers.get(el)); timers.delete(el); };
  const io = new IntersectionObserver((es) => es.forEach((x) => {
    stop(x.target);
    if (x.isIntersecting && x.intersectionRatio >= .5) timers.set(x.target, setTimeout(() => { if (!document.hidden && x.target.isConnected) onSeen(x.target); }, 1000));
  }), { threshold: [0, .5] });
  const look = () => document.querySelectorAll(selector).forEach((el) => { if (!known.has(el)) { known.add(el); io.observe(el); } });
  let due = 0;
  new MutationObserver(() => { if (!due) due = setTimeout(() => { due = 0; look(); }, 200); }).observe(document.body, { childList: true, subtree: true });
  // back to the tab: what is on the screen gets its second again
  document.addEventListener('visibilitychange', () => { if (!document.hidden) document.querySelectorAll(selector).forEach((el) => { io.unobserve(el); io.observe(el); }); });
  look();
}
