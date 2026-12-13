// The verse's sponsored banner ("ממומן") - his note 2026-11-09: Hani's video ends "בחסות עיגוליות" with a discount for
// Shlomiverse users, so the site carries the ad too (part of the world). One general slot, the same for every sponsor (his OK on
// mockups B1/B2/P1/D1/W1, scripts/v2-design/ad-slot.mjs): a label row nobody can miss ("ממומן" + "בחסות <sponsor>"), the sponsor's
// own picture (wide on a computer, a tighter card on a phone). A coupon ad opens the coupon window: a citizen gets the code
// (the server gives it only to a passport - techietech-api/ads.js), anyone else the way to a passport. The sponsors are records
// (scripts/verse/ads.cjs) - placed by `places`: "home" (under the hero) and "c/<character>" (the top of the character's page).
import { esc, track, sheet, toast } from './ui.js';
import { st, signedIn } from './state.js';
import { isCitizen } from './citizen.js';
import { custHit, watchSeen } from './custhit.js';

const API = 'https://europe-west1-boostmind-b052c.cloudfunctions.net/verseAds';
let ads = null;
const seen = new Set();

// the campaign's video, next to who paid (his ask 2026-12-13: a link to the video and a link to the agent) - only once it is up on the site
// its place: inside the picture when the record says where (videoAt: {card, wide} = [x, y, w, h, the picture's width] - the picture leaves
// room for it there), else in the row above
const AT = (a) => (a.videoAt ? ` style="${['card', 'wide'].map((k) => { const [x, y, w, h, W] = a.videoAt[k].map(Number); return [x, y, w, h].map((n, i) => `--${k[0]}${'xywh'[i]}:${((n / W) * 100).toFixed(2)}`).join(';'); }).join(';')}"` : '');
const VIDEO = (a) => (a.customer && a.video ? `<a class="ad-vid${a.videoAt ? ' in' : ''}"${AT(a)} href="/v/${esc(a.video)}" data-ad-video="${esc(a.id)}" data-t-skip><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2Z"/></svg>לסרטון</a>` : '');
const label = (a) => `<div class="ad-h"><span class="ad-by">בחסות ${esc(a.sponsor)}</span><button type="button" class="ad-tag" data-ad-info aria-label="מודעה ממומנת">${INFO}ממומן</button>${a.videoAt ? '' : VIDEO(a)}</div>`;
const INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/></svg>';

// a THIN banner (his OK 2026-11-18, mockup live-strip/4-ksa-banner): the size of a phone ad strip (~6.4:1), one picture, the
// network's small mark in its corner instead of the label row - like Google's "Ad" mark. The record says look: "strip".
const MARK = `<button type="button" class="ad-mark" data-ad-info aria-label="מודעה ממומנת">Verse Ads${INFO}</button>`;
function banner(a) {
  // a paying customer's (record customer: "<id>"): says so by name, opens in its own tab, counted by custhit.js (t.js skips the link)
  const cu = a.customer ? ` data-cust-ad="${esc(a.id)}"` : '', out = a.customer ? ' target="_blank" rel="noopener sponsored" data-t-skip' : '';
  if (a.look === 'strip') return `<section class="ad ad-thin"${cu}><a class="ad-pic" href="${esc(a.href || '#')}"${out} data-ad-open="${esc(a.id)}"><picture><source media="(min-width: 700px)" srcset="${esc(a.wide)}">
      <img src="${esc(a.card)}" alt="${esc(a.alt)}" loading="lazy"></picture></a>${a.customer ? `<button type="button" class="ad-mark paid" data-ad-info aria-label="מודעה ממומנת">ממומן · ${esc(a.sponsor)}</button>` : MARK}</section>`;
  return `<section class="ad${a.customer ? ' ad-cust' : ''}"${cu}>${label(a)}<div class="ad-box">
    <a class="ad-pic" href="${esc(a.href || '#')}"${out} data-ad-open="${esc(a.id)}"><picture><source media="(min-width: 700px)" srcset="${esc(a.wide)}">
      <img src="${esc(a.card)}" alt="${esc(a.alt)}" loading="lazy"></picture></a>${a.videoAt ? VIDEO(a) : ''}</div></section>`;
}

// the slot's html for a place ('' until the list is here - then every slot on the page fills itself). Every thin strip placed
// there shows, stacked in the records' order (his ask 2026-11-24, the doula strip next to Syncs: "make it up with all the
// strips"); a place with no strips shows its first big banner, as before.
export function adSlot(place) {
  // (a paying customer's always shows, first - never left out because strips took the place)
  const all = (ads || []).filter((x) => (x.places || []).includes(place)), paid = all.filter((x) => x.customer), mine = all.filter((x) => !x.customer), strips = mine.filter((x) => x.look === 'strip');
  const show = [...paid, ...(strips.length ? strips : mine.slice(0, paid.length ? 0 : 1))];
  for (const a of show) if (!a.customer && !seen.has(place + location.pathname + a.id)) { seen.add(place + location.pathname + a.id); track('ad_view', `${a.id}:${place}`); }
  return `<div class="ad-slot" data-ad-place="${esc(place)}">${show.map(banner).join('')}</div>`;
}

// the list, for the slots here and for the home's notice board (board.js - notices are records placed on "board")
export const adsReady = (async () => {
  try { const r = await fetch(API + '?op=list'); ads = r.ok ? (await r.json()).ads || [] : []; } catch (e) { ads = []; }
  for (const el of document.querySelectorAll('[data-ad-place]')) if (!el.firstElementChild) el.outerHTML = adSlot(el.dataset.adPlace);
  if (ads.some((a) => a.customer)) watchSeen('[data-cust-ad]', (el) => custHit('ad', el.dataset.custAd, 'view', placeOf(el)));
  return ads;
})();
const placeOf = (el) => el.closest('[data-ad-place]')?.dataset.adPlace || '';

// THE HERO BAND (his ask 2026-12-13, Midrag): a paying customer's record with "hero" among its places takes the band under the question box
// (livestrip.js) before everything: the phone picture at every width, no row above it - a small "ממומן" in its corner.
// undefined = the records aren't here yet, '' = nobody has it.
export function heroAd() {
  if (!ads) return undefined;
  const a = ads.find((x) => x.customer && (x.places || []).includes('hero'));
  return a ? `<div data-ad-place="hero"><section class="ad ad-cust ad-hero" data-cust-ad="${esc(a.id)}"><div class="ad-box"><a class="ad-pic" href="${esc(a.href || '#')}" target="_blank" rel="noopener sponsored" data-t-skip data-ad-open="${esc(a.id)}"><img src="${esc(a.card)}" alt="${esc(a.alt)}"></a>${a.videoAt ? VIDEO(a) : ''}<button type="button" class="ad-mark paid" data-ad-info aria-label="מודעה ממומנת">ממומן</button></div></section></div>` : '';
}

// ---------- the coupon window (mockup W1) ----------
function ticket(a, code, locked) {
  return `<div class="adc-ticket${locked ? ' locked' : ''}"><b class="adc-code">${locked ? '' : code ? esc(code) : '<i class="adc-wait"></i>'}</b>
      ${locked ? `<span class="adc-lock">${LOCK}</span>` : ''}<p>${esc(a.coupon.line)}</p></div>`;
}
const LOCK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0zm3 4a1.6 1.6 0 0 0-1 2.9V19h2v-2.1a1.6 1.6 0 0 0-1-2.9z"/></svg>';

function body(a, state, code) {
  const c = a.coupon, locked = state === 'locked';
  return `<div class="in adc">
      <span class="adc-tag">ממומן · בחסות ${esc(a.sponsor)}</span>
      ${c.logo ? `<img class="adc-logo" src="${esc(c.logo)}" alt="${esc(a.sponsor)}">` : ''}
      <h2 class="adc-t">${esc(c.title)}</h2>
      ${ticket(a, code, locked)}
      ${locked ? `<p class="adc-why">יש להוציא דרכון שלומיוורס כדי לקבל את הקופון</p>
          <a class="adc-go" href="/citizenship" data-ad-passport>להוציא דרכון ולקבל את הקופון</a>`
        : `<button type="button" class="adc-go" data-ad-copy${code ? '' : ' disabled'}>להעתיק את הקוד</button>`}
      ${c.fine ? `<p class="adc-fine">${esc(c.fine)}</p>` : ''}
      ${a.href ? `<a class="adc-more" href="${esc(a.href)}">לאתר של ${esc(a.sponsor)} ←</a>` : ''}</div>`;
}

async function openCoupon(a) {
  track('ad_click', a.id);
  const can = signedIn() && isCitizen();
  const h = sheet(body(a, can ? 'wait' : 'locked'), { cls: 'adc-sheet' });
  let code = '';
  h.el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-ad-passport]')) { track('ad_passport', a.id); h.close('go'); }   // the page goes on to /citizenship
    if (e.target.closest('[data-ad-copy]') && code) {
      try { await navigator.clipboard.writeText(code); } catch (err) { /* old browsers: the code is on the screen anyway */ }
      track('ad_copy', a.id); toast('הקוד הועתק');
    }
  });
  if (!can) return;
  try {
    const r = await fetch(`${API}?op=coupon&id=${encodeURIComponent(a.id)}`, { headers: { authorization: 'Bearer ' + (await st.user.getIdToken()) } });
    const j = await r.json();
    code = j.code || '';
    h.el.querySelector('.adc').outerHTML = body(a, code ? 'code' : 'locked', code);
  } catch (e) { h.el.querySelector('.adc').outerHTML = body(a, 'locked'); }
}

document.addEventListener('click', (e) => {
  const info = e.target.closest('[data-ad-info]');
  const paidBy = info && ads && ads.find((x) => x.customer && x.id === info.closest('[data-cust-ad]')?.dataset.custAd);
  if (paidBy) { e.preventDefault(); toast(`מודעה ממומנת של ${paidBy.sponsor}`); return; }
  if (info) { e.preventDefault(); toast(info.classList.contains('ad-mark') ? 'מודעה ממומנת ברשת Verse Ads' : 'מודעה ממומנת. השלומיוורס קיבל עליה תשלום בעיגוליות.', 3200); return; }
  const vid = e.target.closest('[data-ad-video]');   // (the wiki's router opens it)
  if (vid) { custHit('ad', vid.dataset.adVideo, 'play', placeOf(vid)); return; }
  const o = e.target.closest('[data-ad-open]');
  if (!o) return;
  const a = ads && ads.find((x) => x.id === o.dataset.adOpen);
  if (a && a.customer) custHit('ad', a.id, 'click', placeOf(o));
  if (!a || !a.coupon) { if (a && !a.customer) track('ad_click', a.id); return; }   // a plain ad: the link goes to the sponsor
  e.preventDefault();
  openCoupon(a);
}, true);   // before the wiki's router, whatever the sponsor's link is
