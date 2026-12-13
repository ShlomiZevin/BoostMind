// What a customer's campaign did on the Shlomiverse (his ask, 2026-12-13: "count it in a dedicated place of customer statistics -
// for now only for me, later for my customers too - and I have to count it differently"). Apart from the site's own statistics
// (analytics.js): a brand pays for these numbers, so they have their own rules and their own place, and never mix with ours.
//   what is counted   a banner (an `ads` record with customer: "<id>") and the button at a video's end (endLink with paid: "<brand>")
//   a view            at least half of it on the screen for a whole second; the same browser counts again only after 30 minutes
//                     (v2/site/verse/custhit.js decides that). Not "the page loaded".
//   a click           the link to the customer was pressed; a double tap is one
//   a play            the banner's other link, to the campaign's video (the ads record's `video`), was pressed
//   people            different browsers, over the whole campaign and per day - no names, no addresses, the site's random id
//   never counted     Shlomi himself, scripted browsers, bots, anything that isn't live with that customer's name on it
// Kept (no client rule - only functions read it):
//   customerStats/<customer>                    { items: { <key>: { view, viewU, click, clickU, play, playU, last } } }   the whole campaign
//   customerStats/<customer>/days/<YYYY-MM-DD>  { d, i: { <key>: { view, viewU, click, clickU, play, playU, at: {<place>}, src: {<from>} } } }   (Israel days; U = people)
//   customerStats/<customer>/people/<key>.<browser id>   { v, c, p, vd, cd, pd }   this browser's views / clicks / plays and the last day of each
//   <key> = ad-<ad id> | end-<video id>
// In: POST verseAds?op=hit {k: 'ad'|'end', id, e: 'view'|'click'|'play', at, v, r}. Out: Backstage -> לקוחות -> סטטיסטיקות (verseOwner op customerStats).
const admin = require('firebase-admin');
const { FieldValue, FieldPath } = require('firebase-admin/firestore');
const guard = require('./guard');

const db = () => admin.firestore();
const root = (c) => db().collection('customerStats').doc(c);
const ID = /^[a-z0-9][a-z0-9_-]{0,79}$/i;
const dayIL = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
const SRC = new Set(['mail', 'tiktok', 'instagram', 'facebook', 'youtube', 'x', 'google', 'whatsapp', 'internal', 'direct', 'other']);

// whose it is: the customer of a live banner / of a paid button, or null. Asked once a minute per thing, not per hit.
const whose = new Map();   // key -> { at, c }
async function customerOf(k, id) {
  const key = `${k}-${id}`, had = whose.get(key);
  if (had && Date.now() - had.at < 60e3) return had.c;
  let c = null;
  if (k === 'ad') { const a = (await db().collection('ads').doc(id).get()).data(); if (a && a.live && ID.test(a.customer || '')) c = a.customer; }
  else {
    const v = (await db().collection('catalogVideos').doc(id).get()).data(), paid = v && !v.hidden && v.endLink && v.endLink.paid;
    if (paid) { const r = await require('./customers').find(paid); c = r ? r.id : null; }
  }
  if (whose.size > 500) whose.clear();   // a script asking for made-up ids
  whose.set(key, { at: Date.now(), c });
  return c;
}

async function hit(req) {
  let b;
  try { b = typeof req.body === 'object' && req.body && !Buffer.isBuffer(req.body) ? req.body : JSON.parse(req.rawBody.toString('utf8')); } catch { return false; }
  if (!b || !['ad', 'end'].includes(b.k) || !['view', 'click', 'play'].includes(b.e) || !ID.test(String(b.id || '')) || !/^[a-z0-9]{4,16}$/.test(String(b.v || ''))) return false;
  if (/bot|crawl|spider|headless|preview|lighthouse/i.test(`${req.get('user-agent') || ''} ${req.get('sec-ch-ua') || ''}`)) return false;
  if (await guard.limit(`custhit:ip:${guard.ip(req)}`, 120, guard.HOUR)) return false;
  const c = await customerOf(b.k, b.id);
  if (!c) return false;
  const key = `${b.k}-${b.id}`, day = dayIL(), view = b.e === 'view', n = b.e[0], dn = `${n}d`;
  const ref = root(c).collection('people').doc(`${key}.${b.v}`);
  // this browser's own line first: is it new to the campaign, is it new today
  const { ever, today } = await db().runTransaction(async (t) => {
    const p = (await t.get(ref)).data() || {};
    t.set(ref, { k: key, [n]: (p[n] || 0) + 1, [dn]: day }, { merge: true });
    return { ever: !p[n], today: p[dn] !== day };
  });
  const inc = FieldValue.increment(1), u = `${b.e}U`;
  const at = String(b.at || '').toLowerCase().replace(/[^a-z0-9-]/g, '_').slice(0, 40) || 'other', src = SRC.has(b.r) ? b.r : 'other';
  const w = db().batch();
  w.set(root(c), { items: { [key]: { [b.e]: inc, ...(ever ? { [u]: inc } : {}), last: day } } }, { merge: true });
  w.set(root(c).collection('days').doc(day), { d: day, i: { [key]: { [b.e]: inc, ...(today ? { [u]: inc } : {}), ...(view ? { at: { [at]: inc }, src: { [src]: inc } } : {}) } } }, { merge: true });
  await w.commit();
  return true;
}

// the whole picture of one customer, for his page: every banner + button (also one that has no numbers yet), the days, and how many
// times the campaign's videos were started on the site (that one is the site's own count, analytics.js - said so on the page)
async function read(q) {
  const r = await require('./customers').find(q);
  if (!r) return null;
  const names = [...new Set([r.name, ...(r.aka || [])].filter(Boolean))].slice(0, 10);
  const [tot, days, ads, vids] = await Promise.all([
    root(r.id).get(), root(r.id).collection('days').orderBy('d', 'desc').limit(400).get(),
    db().collection('ads').where('customer', '==', r.id).get(),
    db().collection('catalogVideos').where(new FieldPath('endLink', 'paid'), 'in', names).get(),
  ]);
  const t = (tot.data() || {}).items || {}, items = {};
  for (const d of ads.docs) { const a = d.data(); items[`ad-${d.id}`] = { kind: 'ad', id: d.id, title: a.alt || a.sponsor || d.id, pic: a.card || a.wide || '', href: a.href || '', live: !!a.live, places: a.places || [], video: [].concat(a.video || [])[0] || '' }; }
  for (const d of vids.docs) { const v = d.data(); items[`end-${d.id}`] = { kind: 'end', id: d.id, title: v.title || d.id, pic: v.poster || '', href: v.endLink.url, text: v.endLink.text, live: !v.hidden }; }
  for (const k of Object.keys(t)) items[k] = items[k] || { kind: k.startsWith('ad-') ? 'ad' : 'end', id: k.replace(/^(ad|end)-/, ''), title: k.replace(/^(ad|end)-/, ''), live: false };
  const list = Object.entries(items).map(([key, x]) => ({ key, ...x, view: 0, viewU: 0, click: 0, clickU: 0, play: 0, playU: 0, ...(t[key] || {}) }));
  const day = days.docs.map((d) => d.data()).reverse();
  let plays = [];
  if (vids.size) {
    const f = vids.docs.map((d) => `video|${d.id.toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 40)}`), from = vids.docs.map((d) => d.data().date || '').filter(Boolean).sort()[0] || dayIL();
    const s = await db().collection('analytics_days').where('d', '>=', from).orderBy('d').select('d', ...f.map((x) => new FieldPath('n', x))).get();
    plays = vids.docs.map((d, i) => ({ id: d.id, title: d.data().title || d.id, days: Object.fromEntries(s.docs.map((x) => [x.data().d, ((x.data().n || {})[f[i]]) || 0]).filter(([, n]) => n > 0)) }));
  }
  return { id: r.id, name: r.name, today: dayIL(), items: list, days: day, plays };
}

module.exports = { hit, read, _forget: () => whose.clear() };
