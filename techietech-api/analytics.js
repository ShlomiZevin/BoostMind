// Shlomi's own analytics for /links/, /wiki/ and the characters' sites (public/t.js sends the events).
//   track  - one small event per action: what, when, where from, which character / video. No IP, no cookies, no text
//            people type to the characters. Raw events carry `exp` (90 days; Firestore TTL deletes them), and each
//            event also bumps that day's counters in analytics_days, which stay.
//   stats  - the /stats/ dashboard: verifies the Google sign-in is shlomi@boostart.io, returns days + latest events.
// Deploy from this folder: firebase deploy --only functions:track,functions:stats
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();
const { FieldValue, Timestamp } = admin.firestore;
const OWNER = 'shlomi@boostart.io';
const crypto = require('crypto');
// fingerprint of the key in his private links to /stats/ and /all/ (the key itself is only in his bookmarks).
// It lives in owner.json - git-ignored (this repo is public and a short code's hash is easy to reverse), deployed with the function.
const OWNER_KEY_SHA256 = require('./owner.json').ownerKeySha256;
const wrongKey = new Map();   // address -> times of wrong codes (the stats function runs as one instance)
const KEEP_DAYS = 90;

// what a visitor can do; anything else is dropped
const EVENTS = new Set([
  'sim_band', 'sim_card', 'sim_open', 'sim_start', 'sim_q', 'sim_done', 'sim_score', 'sim_join', 'sim_full', 'sim_img', 'sim_share', 'sim_ref', 'sim_meet', 'sim_skip', 'cz_banner', 'cz_open', 'cz_checkin', 'cz_stamp', 'cz_flight', 'cz_done', 'cz_share',   // the simulation test (sim.js): x = host / from / question n / score / via
  'tz_post', 'tz_resident', 'tz_stamp', 'tz_share', 'tz_report', 'tz_compose', 'tz_reply', 'ch_front', 'ch_article',   // ציפציפ + ח24 (public/tziftzif, public/charadot): x = post / resident / article id
  // sent by the site but dropped here until 2026-12-10 (found by an audit of every track() in public/ against this list):
  'aid_panel_view', 'aid_panel_open', 'syncs_panel_view', 'syncs_panel_open', 'live_view', 'live_open', 'shmues_panel_view', 'shmues_panel_open',   // the home's hero band (aidpanel / syncspanel / livestrip / shmuespanel.js)
  'board_view', 'board_open', 'about_edit', 'about_push', 'cz_hand', 'cz_test', 'idea_chat', 'personal_chat', 'app_welcome', 'app_welcome_yes', 'app_welcome_later',
  'st_copy_fail', 'st_open_out', 'records', 'record', 'sim_follow', 'story_clean', 'story_sound',
  'lead', 'package', 'numerology', 'soon', 'item',   // the residents' sites (avi-balloons, dorit, neve-tidhar, ofnat-hani)
  'shmues_open', 'shmues_join', 'shmues_send', 'shmues_tab', 'shmues_video', 'shmues_leave', 'shmues_cta',   // שמועס (public/shmues): x = chat (g:friedman / d:<id>) / tab / video id / the company page's button
  'tz_home', 'cz_rights',   // the home's 'עכשיו בחרדות' (x = which link) and the passport's speaking-rights rows (x = tz / ch)
  'cookie_show', 'cookie_ok', 'cookie_prefs', 'cookie_row', 'cookie_save',   // the cookie notice (verse/cookie.js): x = character / character:row
  'feed',          // the app shell (shell.js, feed.js, gfeed.js)   x = <video id> / game:<id> / talk:<char> / at:<id> / comments:<id> / tab:<t> (a feed opened) / bar:<tab> (a bottom-tab tap) / sound:<id> / tut:<kind>
  'view',          // a page or a wiki screen was opened          x = page / route
  'character',     // a character's page or card was opened        x = character id
  'chat_open',     // a chat window opened                         x = character id or 'guide'
  'chat_message',  // a message was sent to a character            x = character id or 'guide'
  'chat_switch',   // "bring into the chat" / the strip of faces   x = character id
  'ask',           // the question box on /links/ or the wiki hero x = who answers
  'video',         // a video started playing                      x = video id
  'site',          // a character's site was opened                x = site id
  'contact',       // WhatsApp / email for collaborations          x = whatsapp | mail
  'social',        // TikTok / Instagram / YouTube / Facebook / X            x = network
  'search',        // the wiki search box                          x = the search words (40 chars)
  'click',         // any other link out                           x = where
  'game_open',     // a game's card was clicked on /hani-games/     x = game slug
  'game_start',    // a round of a game started                    x = game slug
  'game_over',     // a round of a game ended                      x = game slug
  'song',          // a site's song started playing                x = song id
  // the Shlomiverse's fans (verse.js): signed-in actions, still anonymous here
  'sign_in',       // a fan signed in with Google                  x = 'new' | 'back'
  'signin_ask',    // the sign-in window opened                    x = 'inapp' (Instagram / TikTok / FB browser) | 'browser'
  'open_out',      // "open in browser" pressed in the sign-in     x = 'ios' | 'android' | 'other'
  // the conversion funnel (2026-11-06): tourist (no account) -> resident (an account) -> citizen
  'signin_from',   // what opened the sign-in window               x = the ask: chat / three / status / pack / sticker / follow / record / ...
  'joined',        // a NEW account was made                       x = the ask that brought it (same keys as signin_from)
  'join_via',      // how the new account signed up                x = 'google' | 'email'
  'email_code',    // residency by email (inside the apps' browsers) x = 'sent' | 'ok' | 'code_bad' | 'code_old' | 'email_bad' | 'slow_down' | ...
  'status_open',   // the "תייר" chip opened the status window      x = where it was tapped
  'ask3',          // the ask after 3 videos watched to the end     x = 'show' | 'yes' | 'later'
  'wall',          // the chat stopped mid-story for a tourist      x = character id or 'guide'
  'cando',         // a home "what you can do" tile was pressed    x = sticker | chat | follow | stories | games | sites | pack
  'pack_get',      // a ready sticker from the pack taken          x = sticker id
  'st_copy',       // a sticker copied (to paste into WhatsApp)    x = video id
  'game',          // a game opened on its page in the verse          x = game id
  'heart',         // the like on a game's page                     x = game id
  'app_offer',     // the home-screen invite was shown              x = video / game / visit
  'app_yes',       // "show me how" / install pressed               x = browser
  'app_later',     // "not now"                                     x = what it followed
  'app_guide',     // the home-screen guide opened                  x = browser
  'app_install',   // Android's install prompt answered / installed x = accepted / dismissed / installed
  'time',          // time on the site, one running total a visit  x = '<total s>:<total sent before>' (counted per visit)
  'follow',        // a fan followed a character                   x = character id
  'push_optin',    // notifications turned on                      x = 'ok' | 'denied' | 'guide' (the iPhone home-screen guide)
  'comment',       // a comment was posted                         x = video id
  'save',          // a video was saved                            x = video id
  'share',         // the share button                             x = video id
  'download',      // the player's "הורדה" (the marked copy)          x = video id
  'sticker_create',// "sticker from the moment" made a sticker     x = video id
  'stamp',         // a fan stamped another fan's sticker          x = video id
  'story_view',    // a character's story was opened               x = character id
  'story_seen',    // one story was shown in the viewer            x = story id (views per story in /backstage/)
  'story_link',    // a story's button was tapped                  x = story id
  'request',       // a request reached Shlomi                    x = 'video' | 'contact' | 'business' | 'bug'
  'like',          // a comment got a like (the planet)            x = video id
  'ad_view', 'ad_click', 'ad_passport', 'ad_copy',   // strips + banners (verse/ads.js) x = ad id (a view: <ad id>:<place>). Counted since 2026-11-30
  'act',           // something done inside a resident's app, game or site   x = <app / game / site>-<what>: hanoya-app-vision-done (never what was written)
  'idea',          // an idea went on the community wall          x = 'episode' | 'character' | 'meet' | 'other'
  'vote',          // +1 on someone's idea                         x = 'on' | 'off'
  'chat_new',      // "new conversation" in the chat               x = character id or 'guide'
  'meeting',       // Syncs (/syncs, v2/site/syncs/app.js)          x = start:<who,who> | say | hand | nudge | out | replay | again | back | demo-again | share | reshare
                   // (+ 'meeting|ended', counted by the server itself - meeting-fn.js - when a visitor's meeting ends)
]);
const SITES = new Set(['links', 'wiki', 'aidentity', 'avi-balloons', 'ayelet', 'demokratovich', 'hindsight', 'dorit', 'ofnat-hani', 'shefa-ad', 'birkat-hashefa', 'friedman', 'hani-games', 'shmues', 'yaniv-games', 'sagi-games', 'asaf-games', 'yotam-games', 'homo-useless', 'techytech', 'yotamverse', 'micro-comedy', 'shlomi-zevin', 'tziftzif', 'charadot', 'osnat-games', 'rosenblum-games', 'lola-games', 'techytech-games', 'night-guy-games', 'demokratovich-games', 'naomi-games', 'feiglin-games', 'noya-games', 'ksa', 'dr-naomi', 'gil', 'poland', 'hanoya', 'alla', 'syncs', 'shows', 'events', 'other']);
const SOURCES = new Set(['mail', 'tiktok', 'instagram', 'facebook', 'youtube', 'x', 'google', 'whatsapp', 'internal', 'direct', 'other']);
const ORIGINS = [/^https:\/\/boostmind-b052c(--[\w-]+)?\.web\.app$/, /^https:\/\/(www\.)?shlomiverse\.com$/, /^https:\/\/boostmind-b052c\.firebaseapp\.com$/, /^https:\/\/techytech(--[\w-]+)?\.web\.app$/];

const clean = (v, n) => String(v ?? '').replace(/[^\p{L}\p{N} _\-./:]/gu, '').trim().slice(0, n);
const key = (v) => clean(v, 40).toLowerCase().replace(/[^a-z0-9_-]/g, '_') || '_';   // a safe field name for counters
const dayIL = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d);  // YYYY-MM-DD
const hourIL = (d = new Date()) => String(+new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hourCycle: 'h23' }).format(d));  // '0'..'23'

// A flood can't fill the database or bend /stats/ much (22.11 security pass):
//   - an address (IPv6 by /64) sends at most 240 events an hour, counted across both instances (guard.js) - a real visit sends tens;
//   - "first today" (a visitor) counts at most 30 times a day per address (a family / an office behind one address still counts);
//   - each instance takes at most 8,000 events an hour in all (a busy day is ~3,000) - past that, nothing more is written this hour;
//   - each instance adds at most 1,500 new counter names to a day (the day doc had ~700 on the busiest day) - a script sending
//     random x values can't grow the day's doc toward Firestore's 1 MB limit; past it, new names count as '<event>|_other'.
const guard = require('./guard');
const IP_HOUR = 240, FIRST_DAY = 30, INSTANCE_HOUR = 8000, NEW_KEYS_DAY = 1500;
let hourAt = 0, hourN = 0;
const instanceFull = () => {
  const now = Date.now();
  if (now - hourAt > 3600e3) { hourAt = now; hourN = 0; }
  return ++hourN > INSTANCE_HOUR;
};
// (an instance that starts mid-day reads the names the day already has once, so a cold start doesn't hand out a fresh 1,500)
let keysDay = '', keysSeen = new Set(), keysLoading = null;
async function loadKeys(day) {
  if (keysDay === day) return;
  if (!keysLoading) keysLoading = db.collection('analytics_days').doc(day).get().then((d) => Object.keys((d.data() || {}).n || {})).catch(() => []);
  const have = await keysLoading;
  keysLoading = null;
  if (keysDay !== day) { keysDay = day; keysSeen = new Set(have); }
}
function counterKey(day, k, e) {
  if (keysSeen.has(k)) return k;
  if (keysSeen.size >= NEW_KEYS_DAY) return `${e}|_other`;
  keysSeen.add(k);
  return k;
}

// a visit's length -> its bucket (upper edges in seconds; the last bucket is "over an hour"); the dashboard has the same list
const TIME_EDGES = [5, 10, 20, 30, 45, 60, 90, 120, 180, 240, 300, 420, 600, 900, 1200, 1800, 2700, 3600];
const timeBucket = (s) => { const i = TIME_EDGES.findIndex((e) => s <= e); return i < 0 ? TIME_EDGES.length : i; };

exports.track = onRequest({ region: 'europe-west1', maxInstances: 2, concurrency: 80, memory: '256MiB', timeoutSeconds: 10 }, async (req, res) => {
  // sendBeacon posts text/plain, so there is no CORS preflight; the origin check keeps other sites out
  const origin = req.get('origin') || '';
  if (origin && ORIGINS.some((r) => r.test(origin))) res.set('Access-Control-Allow-Origin', origin);
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST' || !ORIGINS.some((r) => r.test(origin))) return res.status(204).send('');
  // bots by their name; a headless Chrome posing as a phone still names itself in its brand list (sec-ch-ua). The main bot
  // filter is in t.js (navigator.webdriver - a scripted browser never sends); this is the second line for a page with an old t.js
  if (/bot|crawl|spider|headless|preview|lighthouse/i.test(`${req.get('user-agent') || ''} ${req.get('sec-ch-ua') || ''}`)) return res.status(204).send('');
  if ((req.rawBody && req.rawBody.length > 4000) || instanceFull()) return res.status(204).send('');
  let b;
  try { b = JSON.parse(typeof req.body === 'string' ? req.body : req.rawBody.toString('utf8')); } catch { return res.status(204).send(''); }
  if (!b || typeof b !== 'object' || typeof b.e !== 'string' || !EVENTS.has(b.e)) return res.status(204).send('');
  const where = guard.ip(req);
  if (await guard.limit(`track:ip:${where}`, IP_HOUR, guard.HOUR)) return res.status(204).send('');
  if (b.first && await guard.limit(`trackfirst:ip:${where}`, FIRST_DAY, guard.DAY)) b.first = b.fresh = false;

  const site = SITES.has(b.p) ? b.p : 'other';
  const src = SOURCES.has(b.r) ? b.r : 'other';
  const x = clean(b.x, b.e === 'search' ? 40 : 60);
  const now = new Date(), day = dayIL(now);
  const event = { t: Timestamp.fromDate(now), d: day, e: b.e, p: site, x, r: src, m: !!b.m, v: clean(b.v, 10), s: clean(b.s, 10),
    exp: Timestamp.fromMillis(now.getTime() + KEEP_DAYS * 864e5) };
  // one merged write per day doc; nested maps (not dotted paths) so set+merge adds to what is there
  const inc = FieldValue.increment(1);
  const day_ = { d: day, n: { [b.e]: inc } };
  if (b.e === 'time') {
    // each visit counted once, at its latest length: its bucket moves up as the visit grows (+1 new, -1 the old one);
    // the median and the average come from these (tb|<bucket>, time_s = all seconds, time_n = visits)
    const [tot, prev] = String(b.x || '').split(':').map((v) => Math.max(0, Math.min(4 * 3600, parseInt(v, 10) || 0)));
    if (!tot || tot <= prev) return res.status(204).send('');
    day_.time_s = FieldValue.increment(tot - prev);
    const bi = timeBucket(tot), bp = prev ? timeBucket(prev) : -1;
    if (bi !== bp) {
      day_.n[`tb|${bi}`] = inc;
      if (bp >= 0) day_.n[`tb|${bp}`] = FieldValue.increment(-1);
      else day_.time_n = inc;
    }
  } else if (b.e !== 'search') {   // search words go to the event log only
    await loadKeys(day);
    day_.n[counterKey(day, `${b.e}|${key(x)}`, b.e)] = inc;
  }
  if (b.e === 'view') day_.site = { [site]: inc };
  if (b.first) Object.assign(day_, { visitors: inc, src: { [src]: inc }, dev: { [b.m ? 'phone' : 'desktop']: inc } });  // the visitor's first event today
  if (b.fresh) day_.new_visitors = inc;                                 // a browser never seen before
  // the same counts per hour of the day (Israel time) - what forecast.js learns "how much of a day has come by now" from
  const hr = hourIL(now);
  const h = b.e === 'time' ? {} : { [b.e]: { [hr]: inc } };
  if (b.first) h.visitors = { [hr]: inc };
  if (b.fresh) h.new_visitors = { [hr]: inc };
  if (Object.keys(h).length) day_.h = h;   // never an empty map: with merge it would wipe the day's hours
  try {
    await Promise.all([db.collection('analytics_events').add(event), db.collection('analytics_days').doc(day).set(day_, { merge: true })]);
  } catch (e) { console.error('track failed', e.message); }
  res.status(204).send('');
});

async function allUsers() {
  const out = [];
  let next;
  do { const r = await admin.auth().listUsers(1000, next); out.push(...r.users); next = r.pageToken; } while (next && out.length < 50000);
  return out;
}

exports.stats = onRequest({ region: 'europe-west1', maxInstances: 1, memory: '256MiB', timeoutSeconds: 30,
  cors: [/^https:\/\/boostmind-b052c(--[\w-]+)?\.web\.app$/, /^https:\/\/(www\.)?shlomiverse\.com$/, /^http:\/\/localhost(:\d+)?$/] }, async (req, res) => {
  // his private link (/stats/#k=..., /all/#k=...): the pages send `Key <key>`; only its SHA-256 lives here.
  // A Google sign-in as shlomi@boostart.io still works too.
  const auth = req.get('authorization') || '';
  if (auth.startsWith('Key ')) {
    // 10 wrong codes an hour from one address and it stops answering, so a short code can't be guessed
    const where = guard.ip(req), now = Date.now(), fails = (wrongKey.get(where) || []).filter((t) => now - t < 3600e3);
    if (fails.length >= 10) return res.status(429).json({ error: 'too_many' });
    const got = crypto.createHash('sha256').update(auth.slice(4)).digest();
    if (!crypto.timingSafeEqual(got, Buffer.from(OWNER_KEY_SHA256, 'hex'))) {
      fails.push(now); wrongKey.set(where, fails);
      if (wrongKey.size > 5000) wrongKey.delete(wrongKey.keys().next().value);
      return res.status(401).json({ error: 'key' });
    }
  } else {
    try {
      const user = await admin.auth().verifyIdToken(auth.replace(/^Bearer /, ''));
      if (user.email !== OWNER || !user.email_verified) return res.status(403).json({ error: 'not_owner' });
    } catch { return res.status(401).json({ error: 'sign_in' }); }
  }
  // /all/ - his private list of everything he runs (scripts/all/catalog.py writes it), plus what he archived there
  const shelf = db.collection('owner').doc('all');
  if (req.query.archive && req.method === 'POST') {   // { url, on: true | false }
    const { url, on } = req.body || {};
    if (typeof url !== 'string' || !url) return res.status(400).json({ error: 'url' });
    await shelf.set({ archived: on ? FieldValue.arrayUnion(url) : FieldValue.arrayRemove(url) }, { merge: true });
    return res.json({ ok: true });
  }
  if (req.query.catalog) return res.json({ ...require('./catalog.json'), archived: ((await shelf.get()).data() || {}).archived || [] });
  const daysBack = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
  const from = dayIL(new Date(Date.now() - (daysBack - 1) * 864e5));
  // the conversations with the characters (wiki.js keeps them), newest first
  if (req.query.chats) {
    const since = Date.now() - daysBack * 864e5;
    const snap = await db.collection('chat_logs').orderBy('t', 'desc').limit(600).get();
    return res.json({ chats: snap.docs.map((d) => { const c = d.data(); return { ...c, t: c.t.toMillis(), exp: undefined }; }).filter((c) => c.t >= since) });
  }
  const [days, events, users, fans] = await Promise.all([
    db.collection('analytics_days').where('d', '>=', from).orderBy('d').get(),
    db.collection('analytics_events').orderBy('t', 'desc').limit(Math.min(parseInt(req.query.limit, 10) || 300, 1000)).get(),
    allUsers(),
    db.collection('fans').select().get(),
  ]);
  const fan = new Set(fans.docs.map((d) => d.id));
  res.json({
    from,
    // every account (Firebase Auth): when it signed up, when it was last in, and whether it joined the Shlomiverse
    // (has a name there) - the page counts sign-ups per day. No emails here; those are on /backstage/
    accounts: users.map((u) => ({ c: Date.parse(u.metadata.creationTime) || 0, l: Date.parse(u.metadata.lastRefreshTime || u.metadata.lastSignInTime) || 0,
      f: fan.has(u.uid), g: u.providerData.length > 0 })),
    days: days.docs.map((d) => d.data()),
    events: events.docs.map((d) => { const e = d.data(); return { ...e, t: e.t.toMillis(), exp: undefined }; }),
  });
});

// The home's "most watched" row (his ask, 2026-11-10): the top videos today / this week / this month / all time, from the
// video|<id> counters above, every 15 minutes into videoStats/_top (public read, ids only - no numbers reach the page).
// All time = the days older than the month window, summed once into owner/videoTotals (grows by a day at a time), + the month.
const { onSchedule } = require('firebase-functions/v2/scheduler');
const TOP_N = 30;   // the page drops hidden / missing ones and shows 10
const videoCounts = (docs, into = {}) => {
  for (const d of docs) for (const [k, v] of Object.entries(d.data().n || {})) if (k.startsWith('video|') && v > 0) into[k.slice(6)] = (into[k.slice(6)] || 0) + v;
  return into;
};
const topOf = (tot) => Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, TOP_N).map(([id]) => id);
async function videoTops() {
  const month = (await db.collection('analytics_days').orderBy('d', 'desc').limit(30).get()).docs;
  if (!month.length) return;
  const today = dayIL(), from = month[month.length - 1].id;
  const shelf = db.collection('owner').doc('videoTotals');
  const closed = (await shelf.get()).data() || { upTo: '', tot: {} };
  let q = db.collection('analytics_days').where('d', '<', from);
  if (closed.upTo) q = q.where('d', '>', closed.upTo);
  const add = (await q.orderBy('d').get()).docs;
  if (add.length) {
    videoCounts(add, closed.tot);
    closed.upTo = add[add.length - 1].id;
    await shelf.set(closed);
  }
  const day = month[0].id === today ? videoCounts([month[0]]) : {};
  const all = videoCounts(month, { ...closed.tot });
  await db.collection('videoStats').doc('_top').set({
    day: topOf(day), week: topOf(videoCounts(month.filter((d) => d.id > dayIL(new Date(Date.now() - 7 * 864e5))))),
    month: topOf(videoCounts(month)), all: topOf(all),
    dayVideos: Object.keys(day).length, since: closed.upTo ? '' : from, at: Timestamp.now(),
  });
  // the watch count on every video (his ask, 2026-11-13: "you decide"): all-time plays on the site, shown from PLAYS_MIN up -
  // a handful of plays next to a 40K channel would make the site look empty, so smaller counts never reach the page
  const n = {};
  for (const [id, c] of Object.entries(all)) if (c >= PLAYS_MIN) n[id] = c;
  await db.collection('videoStats').doc('_plays').set({ n, min: PLAYS_MIN, at: Timestamp.now() });
}
const PLAYS_MIN = 20;
exports.videoTops = onSchedule({ schedule: 'every 15 minutes', region: 'europe-west1', memory: '256MiB', timeoutSeconds: 60 }, videoTops);
exports._videoTops = videoTops;
