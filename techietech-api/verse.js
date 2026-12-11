// The Shlomiverse's social layer (shlomiverse.com/wiki/): fans sign in with Google, follow characters, save videos,
// comment (comments have likes, videos don't), make a "sticker from the moment", stamp other fans' stickers, and get
// web push + an in-site bell when something happens to a character they follow.
//   verse       - one callable for everything a fan does (op: profile | follow | save | comment | like | sticker | ...)
//   verseOwner  - Shlomi's page (/verse-owner/, his owner key): write a character's story, announce a new video, hide
//                 a comment or a sticker, read the requests the guide passed on
//   verseOnComment - a new comment: the @character answers in its own voice, and whoever was replied to hears about it
// Everything that costs money or moves a count runs here, never from the browser; the rules let fans only read.
// Locally (the emulators, v2/dev.mjs) nothing reaches the live project: keys come from the environment, mail is logged.
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const crypto = require('crypto');
const Busboy = require('busboy');
const webpush = require('web-push');
const nodemailer = require('nodemailer');
const { _canon } = require('./wiki');
const guard = require('./guard');   // limits counted in Firestore across instances + visitor-text cleaning (22.11 scripted probe)

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();
const { FieldValue, Timestamp } = require('firebase-admin/firestore');

const LOCAL = process.env.FUNCTIONS_EMULATOR === 'true';
// one OpenAI key per area, so Backstage -> הוצאות reads each one's spend from OpenAI (2026-11-06): the characters'
// replies are the chat's; moderation, stickers and the data analyst are the site's
const OPENAI = defineSecret('WIKI_OPENAI_KEY');
const OPENAI_SITE = defineSecret('VERSE_SITE_OPENAI_KEY');
const VAPID_PRIVATE = defineSecret('VERSE_VAPID_PRIVATE');
const GMAIL_USER = defineSecret('GMAIL_USER');
const GMAIL_APP_PASSWORD = defineSecret('GMAIL_APP_PASSWORD');
const SECRETS = LOCAL ? [] : [OPENAI, OPENAI_SITE, VAPID_PRIVATE, GMAIL_USER, GMAIL_APP_PASSWORD];
const openaiKey = () => (LOCAL ? process.env.VERSE_OPENAI_KEY : OPENAI.value());
// the chain's director (Sonnet) for the residents in the comments - the chat's key; only the comment triggers hold it
const AN_KEY = defineSecret('VERSE_ANTHROPIC_KEY');
const anKey = () => (LOCAL ? process.env.VERSE_ANTHROPIC_KEY || null : AN_KEY.value() || null);
const siteKey = () => (LOCAL ? process.env.VERSE_OPENAI_KEY : OPENAI_SITE.value());
// the public half is in the page too (v2/site/verse/fb.js); the private half is a secret (locally: .env.local)
const VAPID_PUBLIC = 'BApNz6a4ZuFrPgaIEHGY9rvyKkwIvrJPsRjH0k01QYruVT2yz5ce-0fVuuIsk9vyprZ8Gq1nGxXajBL-EMD0hP0';
const vapidPublic = () => process.env.VERSE_VAPID_PUBLIC || VAPID_PUBLIC;
const vapidPrivate = () => (LOCAL ? process.env.VERSE_VAPID_PRIVATE : VAPID_PRIVATE.value());

const SITE = LOCAL ? (process.env.VERSE_SITE || 'http://localhost:5050') : 'https://shlomiverse.com';
const BUCKET = LOCAL ? 'demo-shlomiverse.appspot.com' : 'shlomiverse-media';
const publicUrl = (path) => LOCAL
  ? `http://127.0.0.1:9199/v0/b/${BUCKET}/o/${encodeURIComponent(path)}?alt=media`
  : `https://storage.googleapis.com/${BUCKET}/${path}`;
const OWNER_KEY_SHA256 = require('./owner.json').ownerKeySha256;
const HIM_UIDS = new Set(['rJLlCV393shl7njhzWZmoaE15Yp2']);   // his own account (as v2/site/verse/gates.js HIM)
const TO = 'shlomi@boostart.io';
// his own account IS the Shlomiverse (his ask, 2026-11-01: "when I reply to someone it's the verse"): its profile is
// always this name + the logo, marked official - set here only, never by a fan; the name is reserved for him
// the photo: the logo whole inside the circle on the dark background (round 4, his note 2026-11-07: "the Shlomiverse is cut at
// the sides" - the wide logo-512.png was cropped by the round frame)
const OFFICIAL = { nick: 'שלומיוורס', photo: 'https://storage.googleapis.com/shlomiverse-media/verse/fans/rJLlCV393shl7njhzWZmoaE15Yp2/logo-round.jpg', official: true };
const isOwner = (auth) => auth?.token?.email === TO && auth.token.email_verified;
const reserved = (nick) => /שלומיוורס|shlomi\s*verse/i.test(nick);

const STICKERS_A_DAY = 3;          // free stickers per fan per day (tokens later)
const CHARACTER_REPLIES_A_DAY = 10; // @character answers per fan per day
const IDEAS_A_DAY = 5;              // ideas per fan per day on the community wall
// an idea's way and what its writer hears at each step (Terra, 2026-11-05; the bell and the mail have their own lines)
const IDEA_STEPS = ['liked', 'making', 'live'];
const IDEA_COPY = {
  liked: { title: 'השלומיוורס אהב', body: 'הרעיון שלכם סומן בקיר: {idea}' },
  making: { title: 'מתחילים לעבוד', body: 'הרעיון שלכם נכנס לעבודה בשלומיוורס' },
  live: { title: 'זה באוויר', body: 'יצא סרטון מהרעיון שלכם, עם קרדיט לכם' },
  liveVoter: { title: 'רעיון שווה צפייה', body: 'רעיון שהצבעתם לו הפך לסרטון' },
  reply: { title: 'השלומיוורס הגיב לרעיון שלכם' },
};
// the video they asked the guide for was found (requestFound)
const FOUND_COPY = { title: 'מצאנו את הסרטון', body: 'הסרטון שחיפשתם בשלומיוורס: {title}' };
// a post he (later anyone) asked for from the Instagram archive is in the verse now (wishFound)
const WISH_COPY = { title: 'הסרטון שביקשתם עלה', body: 'ביקשתם אותו מהארכיון, ועכשיו הוא בשלומיוורס: {title}' };
const COMMENT_MAX = 500;
const REGION = 'europe-west1';
// techytech.web.app too: its job form signs up by email through emailCode / emailIn (site-signin.js, 2026-11-06)
const CORS = [/^https:\/\/boostmind-b052c(--[\w-]+)?\.web\.app$/, /^https:\/\/(www\.)?shlomiverse\.com$/, /^https:\/\/techytech(--[\w-]+)?\.web\.app$/, /^http:\/\/localhost(:\d+)?$/];

// ---------- small helpers ----------
const dayIL = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d);
const clip = (v, n) => String(v ?? '').replace(/\s+$/g, '').slice(0, n);
const oneLine = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const idOk = (v) => typeof v === 'string' && /^[\w-]{1,80}$/.test(v);
// daily records: how many scores a fan may send a day, the score as shown (12.4 -> "12.4", 12 -> "12"), the push copy (Terra)
const SCORES_A_DAY = 300;
const fmtScore = (v) => String(Math.round(v * 100) / 100);
// tables for things that are not catalog games: the flight in (verse/fly.js in the citizenship journey, round 2 of his notes
// 2026-11-07) - it keeps a daily table but never shows in the home's "שיאי היום" (that list is the catalog's games)
const EXTRA_RECORDS = { fly: { title: 'הטיסה פנימה', page: '/citizenship', record: { unit: 'נקודות', better: 'high', max: 5000 } } };
const recordGame = async (id) => (await _canon()).games?.[id] || EXTRA_RECORDS[id] || null;
const RECORD_PUSH = { title: 'לקחו לכם את הבכורה', body: (nick, game, n, unit) => `${nick} לקחו את ההובלה ב־${game}: ${n} ${unit}. חוזרים?` };
// where a comment / sticker lives: a video's page or a game's (games keep their comments under the game's id)
const pageOf = async (id) => `/${(await _canon()).games?.[id] ? 'play' : 'v'}/${id}`;
const fail = (code, msg) => { throw new HttpsError(code, msg); };

// limits across every instance (guard.js): each check is [key, n, ms]; the first one over refuses with 'slow_down' (the page's
// "רגע, לאט"). Generous for a person, tight for a script. Keys: '<area>:uid:<uid>' / '<area>:ip:<address>'.
async function slow(...checks) {
  for (const [k, n, ms] of checks) if (await guard.limit(k, n, ms)) { console.warn('verse limit', k.split(':').slice(0, 2).join(':')); fail('resource-exhausted', 'slow_down'); }
}
const H = guard.HOUR, DAY = guard.DAY;
// the cheap writes (follow, save, a like, a stamp, a vote, a heart...): one shared bucket per account and per address
const writes = (uid, ip) => slow([`w:uid:${uid}`, 400, H], [`w:ip:${ip}`, 800, H]);
// a video or a game that exists (comments, hearts and stickers live only on those - never a made-up id)
const pageExists = async (id) => { const c = await _canon(); return !!(idOk(id) && (c.videos?.[id] || c.games?.[id])); };
const charExists = async (id) => idOk(id) && !!(await _canon()).byId?.[id];
const onOff = (v) => v !== false;
// a visitor's text field: only a real string counts (an object or a list sent instead = empty), cleaned by guard.text
const str = (v, max, multiline = false) => (typeof v === 'string' ? guard.text(v, max, multiline) : '');   // `on`: only an explicit false turns it off

// per-instance burst guard (the daily quotas below are the real limits)
const bursts = new Map();
function burst(key, n, ms) {
  const now = Date.now();
  const list = (bursts.get(key) || []).filter((t) => now - t < ms);
  list.push(now);
  bursts.set(key, list);
  return list.length > n;
}

// a daily counter in a transaction; returns false when the day's quota is used up
async function spend(kind, uid, limit, n = 1) {
  const ref = db.collection('quota').doc(`${kind}_${uid}_${dayIL()}`);
  return db.runTransaction(async (tx) => {
    const used = ((await tx.get(ref)).data() || {}).n || 0;
    if (used + n > limit) return false;
    tx.set(ref, { n: used + n, uid, kind, exp: Timestamp.fromMillis(Date.now() + 3 * 864e5) }, { merge: true });
    return true;
  });
}
const refund = (kind, uid) => db.collection('quota').doc(`${kind}_${uid}_${dayIL()}`).set({ n: FieldValue.increment(-1) }, { merge: true });
const quotaLeft = async (kind, uid, limit) => limit - (((await db.collection('quota').doc(`${kind}_${uid}_${dayIL()}`).get()).data() || {}).n || 0);

// OpenAI's free moderation check before anything a fan wrote is shown to others. If the check itself is down the text
// goes up marked `unchecked`, so Shlomi's page can find it.
async function moderate(text) {
  if (!text) return { ok: true };
  try {
    const res = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST', headers: { authorization: `Bearer ${siteKey()}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'omni-moderation-latest', input: text }),
    });
    if (!res.ok) throw new Error('moderation ' + res.status);
    const r = (await res.json()).results[0];
    return { ok: !r.flagged };
  } catch (e) {
    console.error('moderation failed', e.message);
    return { ok: true, unchecked: true };
  }
}

// the same free check for a photo a fan uploads as their face (omni-moderation reads images too)
async function moderateImage(dataUrl) {
  try {
    const res = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST', headers: { authorization: `Bearer ${siteKey()}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'omni-moderation-latest', input: [{ type: 'image_url', image_url: { url: dataUrl } }] }),
    });
    if (!res.ok) throw new Error('moderation ' + res.status);
    return { ok: !(await res.json()).results[0].flagged };
  } catch (e) {
    console.error('image moderation failed', e.message);
    return { ok: true, unchecked: true };
  }
}

async function fanOf(uid) {
  const snap = await db.collection('fans').doc(uid).get();
  if (!snap.exists || !snap.data().nick) fail('failed-precondition', 'no_profile');
  return snap.data();
}

// ---------- the bell + push ----------
// a story sent to everyone stays news for its three days on the home page: an account made in those days finds it in
// its bell too (his question, 2026-11-02: "I registered a new user - I won't see the story published before that?")
async function recentNews(uid) {
  const snap = await db.collection('stories').where('t', '>=', new Date(Date.now() - 3 * 864e5)).get();
  const { byId } = await _canon();
  await Promise.all(snap.docs.filter((d) => d.data().everyone && !d.data().hidden).map((d) => {
    const x = d.data();
    return db.collection('fans').doc(uid).collection('notes').add({ kind: 'story', storyId: d.id, char: x.char, from: x.char === 'verse' ? OFFICIAL.nick : byId[x.char]?.name || x.char, text: (x.text || '').slice(0, 140), read: false, t: x.t });
  }));
}
const note = (uid, data) => db.collection('fans').doc(uid).collection('notes').add({ ...data, read: false, t: FieldValue.serverTimestamp() });

// a push subscription points only at a browser maker's push service (Chrome / Samsung / Opera = FCM, Firefox, Safari / iPhone,
// Edge) - never any other address the server would then POST to
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^[\w-]+\.notify\.windows\.com$/];
function pushEndpointOk(u) {
  if (typeof u !== 'string' || u.length > 1000) return false;
  try { const x = new URL(u); return x.protocol === 'https:' && !x.port && !x.username && PUSH_HOSTS.some((r) => r.test(x.hostname)); } catch (e) { return false; }
}

function pushReady() {
  const priv = vapidPrivate();
  if (!priv) return false;
  webpush.setVapidDetails('mailto:' + TO, vapidPublic(), priv);
  return true;
}
// one message to every device of these fans; dead subscriptions are dropped
async function push(uids, payload) {
  uids = [...new Set(uids)].filter(Boolean);
  if (!uids.length || !pushReady()) return 0;
  let sent = 0;
  for (let i = 0; i < uids.length; i += 30) {
    const subs = await db.collection('pushSubs').where('uid', 'in', uids.slice(i, i + 30)).get();
    await Promise.all(subs.docs.map(async (d) => {
      try {
        await webpush.sendNotification(d.data().sub, JSON.stringify(payload), { TTL: 86400, urgency: 'normal' });
        sent++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) await d.ref.delete();
        else console.error('push failed', e.statusCode, e.body || e.message);
      }
    }));
  }
  return sent;
}
// one message to his own devices (Backstage -> the notifications button); dead subscriptions are dropped
async function pushOwner(payload) {
  if (!pushReady()) return;
  const subs = await db.collection('ownerPush').get();
  await Promise.all(subs.docs.map((d) => webpush.sendNotification(d.data().sub, JSON.stringify(payload), { TTL: 86400, urgency: 'high' })
    .catch((e) => (e.statusCode === 404 || e.statusCode === 410 ? d.ref.delete() : console.error('owner push failed', e.statusCode)))));
}
// everyone who follows any of these characters
async function followersOf(chars) {
  const uids = new Set();
  for (let i = 0; i < chars.length; i += 30) {
    const snap = await db.collection('fans').where('follows', 'array-contains-any', chars.slice(i, i + 30)).select().get();
    snap.docs.forEach((d) => uids.add(d.id));
  }
  return [...uids];
}
const faceUrl = (id) => `${SITE}/wiki/img/c/${id}.jpg`;
const ICON = `${SITE}/verse/icon-192.png`;
const BADGE = `${SITE}/verse/badge-96.png`;

// ---------- the sticker ----------
// the look is his reference (sticker-style.jpg, 2026-11-02: "I rather have the stickers looking like this") - the same
// words as scripts/v2-design/sticker-pack.mjs (the ready pack), keep them in step
const STICKER_STYLE = require('fs').readFileSync(require('path').join(__dirname, 'sticker-style.jpg'));
const STICKER_PROMPT = (text) => `Make one die-cut WhatsApp sticker of the person in the FIRST image (a frame from a comedy video), drawn
in exactly the style of the SECOND image (the style reference - copy its look, not its person or its words):
- an illustrated comic / vector portrait: clean bold black ink outlines, flat cel-shaded colour with a few soft tones, fine
  line detail on the face (stubble, wrinkles) - not a photo, not a 3D render;
- the person EXACTLY as in the first image: the same face, expression, hair or wig, head covering, glasses and clothes - a
  faithful, instantly recognisable likeness of this exact person, never a different or prettier one. Head and shoulders,
  cut out from the background, the expression as strong as in the frame;
- a thick clean white border around the whole sticker (the person and the lettering together, one silhouette), a very
  subtle shadow;
- across the bottom, overlapping the shoulders, big bold Hebrew letters (right-to-left, correctly spelled, every letter
  exact) that say: "${text}" - white letters with a heavy black outline, like the reference; nothing else written.
Transparent background around the sticker. No watermark, no logo.`;

async function makeSticker(frameB64, text) {
  const form = new FormData();
  form.append('model', 'gpt-image-2.6-sunburst');
  form.append('prompt', STICKER_PROMPT(text));
  form.append('size', '1024x1024');
  form.append('quality', 'medium');
  form.append('background', 'transparent');
  form.append('output_format', 'webp');
  form.append('n', '1');
  form.append('image[]', new Blob([Buffer.from(frameB64, 'base64')], { type: 'image/jpeg' }), 'frame.jpg');
  form.append('image[]', new Blob([STICKER_STYLE], { type: 'image/jpeg' }), 'style.jpg');
  const res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: `Bearer ${siteKey()}` }, body: form });
  const j = await res.json();
  if (!res.ok) throw Object.assign(new Error(`image ${res.status}: ${j.error?.message}`), { refused: j.error?.code === 'moderation_blocked' });
  console.log('sticker', j.usage ? `in ${j.usage.input_tokens} out ${j.usage.output_tokens}` : '');
  return Buffer.from(j.data[0].b64_json, 'base64');
}

// ---------- what a fan does ----------
const ops = {
  // first sign-in (and later edits): the name the characters and other fans see, and their face - a photo they uploaded and
  // cropped in the page (a square JPEG, checked here), the Google one if they ask, or none. `keepPhoto`: a name-only edit.
  async profile(uid, d, auth, ip) {
    await slow([`profile:uid:${uid}`, 20, H], [`profile:ip:${ip}`, 40, H]);
    if (isOwner(auth)) {
      const was = (await db.collection('fans').doc(uid).get()).exists;
      await db.collection('fans').doc(uid).set({ ...OFFICIAL, ...(was ? {} : { follows: [], created: FieldValue.serverTimestamp() }) }, { merge: true });
      return { ok: true, fan: OFFICIAL };
    }
    const nick = oneLine(str(d.nick, 24), 24);
    if (nick.length < 2) fail('invalid-argument', 'nick_short');
    if (reserved(nick)) fail('invalid-argument', 'nick_bad');
    if (!(await moderate(nick)).ok) fail('invalid-argument', 'nick_bad');
    const ref = db.collection('fans').doc(uid);
    const was = (await ref.get()).exists;
    // the Google photo only as Google gave it (an https address in the account's own token)
    const gpic = typeof auth.token.picture === 'string' && /^https:\/\/[^\s"'<>]{1,500}$/.test(auth.token.picture) ? auth.token.picture : null;
    let photo = d.usePhoto === true && gpic ? gpic : null, unchecked = false;
    if (d.photoData != null && typeof d.photoData !== 'string') fail('invalid-argument', 'photo_bad_file');
    if (typeof d.photoData === 'string' && d.photoData) {
      if (d.photoData.length > 820e3 || !/^[A-Za-z0-9+/]+=*$/.test(d.photoData)) fail('invalid-argument', 'photo_bad_file');
      const jpg = Buffer.from(d.photoData, 'base64');
      if (jpg.length > 600e3 || !guard.fileOk(jpg, ['jpg'])) fail('invalid-argument', 'photo_bad_file');
      const check = await moderateImage(`data:image/jpeg;base64,${d.photoData}`);
      if (!check.ok) fail('invalid-argument', 'photo_bad');
      unchecked = !!check.unchecked;
      const path = `verse/fans/${uid}/${Date.now()}.jpg`;
      await admin.storage().bucket(BUCKET).file(path).save(jpg, { contentType: 'image/jpeg', resumable: false, metadata: { cacheControl: 'public, max-age=31536000' } });
      photo = publicUrl(path);
    }
    const fan = { nick, ...(d.keepPhoto && !d.photoData ? {} : { photo, photoUnchecked: unchecked }) };
    await ref.set({ ...fan, ...(was ? {} : { follows: [], created: FieldValue.serverTimestamp() }) }, { merge: true });
    if (!was) {
      await note(uid, { kind: 'welcome', text: nick });
      await recentNews(uid).catch((e) => console.error('recentNews', e.message));
    }
    return { ok: true, fan };
  },

  async follow(uid, d, auth, ip) {
    if (!idOk(d.char)) fail('invalid-argument', 'char');
    await writes(uid, ip);
    const fan = await fanOf(uid);
    // only real residents, and a bounded list (a script could fill the array with made-up ids)
    if (onOff(d.on) && !(await charExists(d.char))) fail('invalid-argument', 'char');
    if (onOff(d.on) && (fan.follows || []).length >= 300) fail('resource-exhausted', 'quota');
    await db.collection('fans').doc(uid).update({ follows: !onOff(d.on) ? FieldValue.arrayRemove(d.char) : FieldValue.arrayUnion(d.char) });
    return { ok: true };
  },

  async save(uid, d, auth, ip) {
    if (!idOk(d.videoId)) fail('invalid-argument', 'video');
    await writes(uid, ip);
    if (onOff(d.on) && !(await pageExists(d.videoId))) fail('invalid-argument', 'video');
    const ref = db.collection('fans').doc(uid).collection('saves').doc(d.videoId);
    if (d.on === false) await ref.delete(); else await ref.set({ t: FieldValue.serverTimestamp() });
    return { ok: true };
  },

  // ---------- daily records (verse/records.js; his ask 2026-11-03) ----------
  // A game reports its final score (game-frame.js VerseFrame.score); each fan keeps their best of the Israeli day per
  // game (records/<game>_<day>/players/<uid>), and the day's doc holds the top 10 everyone reads (nickname + Google first
  // name only). Whoever loses first place hears about it (bell + push). Browser scores can be faked - a daily cap on
  // sends and the game's own max keep it a fun board.
  async score(uid, d, auth, ip) {
    const g = idOk(d.game) ? await recordGame(d.game) : null;
    if (!g || !g.record) fail('not-found', 'game');
    if (typeof d.value !== 'number' && typeof d.value !== 'string') fail('invalid-argument', 'value');
    await slow([`score:ip:${ip}`, 1000, DAY]);
    const value = Math.round(Number(d.value) * 100) / 100;
    if (!Number.isFinite(value) || value <= 0 || value > (g.record.max || 1e7)) fail('invalid-argument', 'value');
    const fan = await fanOf(uid);
    if (!(await spend('score', uid, SCORES_A_DAY))) fail('resource-exhausted', 'slow_down');
    const low = g.record.better === 'low', beats = (a, b) => (low ? a < b : a > b);
    const day = dayIL(), dayRef = db.collection('records').doc(`${d.game}_${day}`), mine = dayRef.collection('players').doc(uid);
    const first = str(auth?.token?.name, 80).split(/\s+/)[0].slice(0, 20) || null;
    const r = await db.runTransaction(async (tx) => {
      const [m, dd] = await Promise.all([tx.get(mine), tx.get(dayRef)]);
      const was = m.exists ? m.data().value : null;
      if (was !== null && !beats(value, was)) return { best: false, value: was };
      const top = (dd.data()?.top || []).filter((x) => x.uid !== uid);
      const leader = (dd.data()?.top || [])[0] || null;
      top.push({ uid, nick: fan.nick, first, photo: fan.photo || null, value, t: Date.now() });
      top.sort((a, b) => (low ? a.value - b.value : b.value - a.value) || a.t - b.t);
      tx.set(mine, { value, t: FieldValue.serverTimestamp() });
      tx.set(dayRef, { game: d.game, day, top: top.slice(0, 10), players: FieldValue.increment(m.exists ? 0 : 1) }, { merge: true });
      const firstNow = top[0].uid === uid;
      return { best: true, value, first: firstNow, passed: firstNow && leader && leader.uid !== uid ? leader : null, opened: firstNow && !leader };
    });
    const place = (await dayRef.collection('players').where('value', low ? '<' : '>', r.value).count().get()).data().count + 1;
    if (r.passed) {
      await note(r.passed.uid, { kind: 'record', game: d.game, page: g.page || null, from: fan.nick, photo: fan.photo || null, text: g.title, value: r.value, unit: g.record.unit }).catch(() => {});
      await push([r.passed.uid], { title: RECORD_PUSH.title, body: RECORD_PUSH.body(fan.nick, g.title, fmtScore(r.value), g.record.unit),
        url: g.page || `/play/${d.game}?records=1`, icon: fan.photo || ICON, badge: BADGE, tag: 'record_' + d.game }).catch(() => {});
    }
    return { ok: true, best: r.best, value: r.value, place, first: !!r.first, passed: r.passed ? { nick: r.passed.nick, photo: r.passed.photo || null, value: r.passed.value } : null };
  },

  async rank(uid, d) {
    const g = idOk(d.game) ? await recordGame(d.game) : null;
    if (!g || !g.record) fail('not-found', 'game');
    const dayRef = db.collection('records').doc(`${d.game}_${dayIL()}`);
    const m = await dayRef.collection('players').doc(uid).get();
    if (!m.exists) return { value: null };
    const value = m.data().value;
    const place = (await dayRef.collection('players').where('value', g.record.better === 'low' ? '<' : '>', value).count().get()).data().count + 1;
    return { value, place };
  },

  // the like on a game's page (the planet, 2026-11-03): one per fan, counted beside its comments
  async heart(uid, d, auth, ip) {
    if (!idOk(d.id)) fail('invalid-argument', 'id');
    await writes(uid, ip);
    if (onOff(d.on) && !(await pageExists(d.id))) fail('invalid-argument', 'id');
    await fanOf(uid);
    const mine = db.collection('fans').doc(uid).collection('hearts').doc(d.id), stats = db.collection('videoStats').doc(d.id);
    await db.runTransaction(async (tx) => {
      const had = (await tx.get(mine)).exists, on = d.on !== false;
      if (had === on) return;
      if (on) tx.set(mine, { t: FieldValue.serverTimestamp() }); else tx.delete(mine);
      tx.set(stats, { hearts: FieldValue.increment(on ? 1 : -1) }, { merge: true });
    });
    return { ok: true };
  },

  async comment(uid, d, auth, ip) {
    if (!idOk(d.videoId)) fail('invalid-argument', 'video');
    const text = str(d.text, COMMENT_MAX, true);
    if (!text) fail('invalid-argument', 'empty');
    if (burst('c' + uid, 8, 60e3)) fail('resource-exhausted', 'slow_down');
    await slow([`comment:uid:${uid}`, 30, H], [`comment:uidday:${uid}`, 120, DAY], [`comment:ip:${ip}`, 60, H], [`comment:ipday:${ip}`, 250, DAY]);
    if (!(await pageExists(d.videoId))) fail('invalid-argument', 'video');
    const fan = await fanOf(uid);
    let parentId = null;
    if (d.parentId) {
      if (!idOk(d.parentId)) fail('invalid-argument', 'parent');
      const parent = await db.collection('comments').doc(d.parentId).get();
      if (!parent.exists || parent.data().videoId !== d.videoId) fail('not-found', 'parent');
      parentId = parent.data().parentId || parent.id;   // one level of replies, like a conversation under the comment
    }
    const m = await moderate(text);
    if (!m.ok) fail('invalid-argument', 'text_bad');
    // a resident answers (verseOnComment), a few times a day per fan: the @tagged one, or - untagged - the one in the video it
    // is for (comments.js answerer, his ask 2026-11-22); decided here so the page shows them "writing..." at once
    let mention = null;
    const { byId, videos } = await _canon();
    if (idOk(d.mention) && byId[d.mention] && text.includes('@' + byId[d.mention].name)) mention = d.mention;
    // the one replied to: a comment in the same thread only (it is who verseOnComment tells "a reply from ...")
    let replyTo = null;
    if (parentId && d.replyTo && idOk(d.replyTo)) {
      const rt = d.replyTo === parentId ? { videoId: d.videoId, parentId: null } : (await db.collection('comments').doc(d.replyTo).get()).data();
      if (rt && rt.videoId === d.videoId && (d.replyTo === parentId || rt.parentId === parentId)) replyTo = d.replyTo;
    }
    // the AI picks who answers only while the day's answers last (it was asked first and paid for, then refused)
    let answer = (await quotaLeft('reply', uid, CHARACTER_REPLIES_A_DAY)) > 0
      ? await require('./comments').answerer({ db, key: openaiKey(), video: videos[d.videoId], mention, parentId, replyTo, uid, text, byId })
        .catch((e) => { console.error('answerer', e.message); return mention; })
      : null;
    if (answer && !(await spend('reply', uid, CHARACTER_REPLIES_A_DAY))) answer = null;
    const doc = {
      videoId: d.videoId, parentId, uid, nick: fan.nick, photo: fan.photo || null, ...(fan.official ? { official: true } : {}), text, mention, answer,
      replyTo,
      likeCount: 0, replyCount: 0, hidden: false, ...(m.unchecked ? { unchecked: true } : {}), t: FieldValue.serverTimestamp(),
    };
    const ref = await db.collection('comments').add(doc);
    await Promise.all([
      db.collection('videoStats').doc(d.videoId).set({ comments: FieldValue.increment(1) }, { merge: true }),
      parentId && db.collection('comments').doc(parentId).update({ replyCount: FieldValue.increment(1) }),
    ]);
    return { ok: true, id: ref.id, mention, answer };
  },

  // likes on comments (never on videos); a fan's likes live under the fan, so the page reads them in one query
  async like(uid, d, auth, ip) {
    if (!idOk(d.commentId)) fail('invalid-argument', 'comment');
    await writes(uid, ip);
    const c = db.collection('comments').doc(d.commentId);
    const mine = db.collection('fans').doc(uid).collection('likes').doc(d.commentId);
    const r = await db.runTransaction(async (tx) => {
      const [cs, ms] = await Promise.all([tx.get(c), tx.get(mine)]);
      if (!cs.exists) fail('not-found', 'comment');
      const on = d.on !== false;
      if (on === ms.exists) return { n: cs.data().likeCount || 0, cm: cs.data(), changed: false };
      tx.update(c, { likeCount: FieldValue.increment(on ? 1 : -1) });
      if (on) tx.set(mine, { videoId: cs.data().videoId, t: FieldValue.serverTimestamp() }); else tx.delete(mine);
      return { n: (cs.data().likeCount || 0) + (on ? 1 : -1), cm: cs.data(), changed: on };
    });
    // the writer hears about it: one line per comment that keeps its count (like the stickers' stamps), a push only at
    // 1, 5, 10, 25... so a popular comment doesn't buzz the phone all day
    const cm = r.cm;
    if (r.changed && cm.uid && cm.uid !== uid) {
      const liker = (await db.collection('fans').doc(uid).get()).data() || {};
      await db.collection('fans').doc(cm.uid).collection('notes').doc('likes_' + d.commentId).set({ kind: 'like', videoId: cm.videoId, commentId: cm.parentId || d.commentId,
        focus: d.commentId, text: String(cm.text || '').slice(0, 140), n: r.n, from: liker.nick || null, photo: liker.photo || null, read: false, t: FieldValue.serverTimestamp() });
      if ([1, 5, 10, 25, 50, 100, 250, 500, 1000].includes(r.n)) {
        await push([cm.uid], { title: r.n === 1 ? `אהבתי מ${liker.nick || 'מישהו בשלומיוורס'}` : `${r.n} אהבו את התגובה שלכם`, body: `"${String(cm.text || '').slice(0, 90)}"`,
          url: `${await pageOf(cm.videoId)}?c=${d.commentId}`, icon: ICON, badge: BADGE, tag: 'likes_' + d.commentId });
      }
    }
    return { ok: true, likeCount: r.n };
  },

  async deleteComment(uid, d, auth, ip) {
    if (!idOk(d.id)) fail('invalid-argument', 'comment');
    await writes(uid, ip);
    const ref = db.collection('comments').doc(d.id);
    const c = await ref.get();
    if (!c.exists || c.data().uid !== uid) fail('permission-denied', 'not_yours');
    if (c.data().hidden) return { ok: true };   // already gone - the count goes down once
    await ref.update({ hidden: true, removedBy: 'fan' });
    await db.collection('videoStats').doc(c.data().videoId).set({ comments: FieldValue.increment(-1) }, { merge: true });
    return { ok: true };
  },

  // sticker from the moment: the frame the fan paused on -> a die-cut sticker with their text, kept as a draft until
  // they post it
  async sticker(uid, d, auth, ip) {
    if (!idOk(d.videoId) || (d.char != null && d.char !== '' && !idOk(d.char))) fail('invalid-argument', 'video');
    const text = oneLine(str(d.text, 40), 40);
    if (!text) fail('invalid-argument', 'empty');
    if (typeof d.frame !== 'string') fail('invalid-argument', 'frame');
    const frame = d.frame.replace(/^data:image\/jpeg;base64,/, '');
    if (frame.length < 1000 || frame.length > 2.5e6 || !/^[A-Za-z0-9+/]+=*$/.test(frame) || !guard.fileOk(Buffer.from(frame.slice(0, 64), 'base64'), ['jpg'])) fail('invalid-argument', 'frame');
    if (!(await pageExists(d.videoId))) fail('invalid-argument', 'video');
    const char = d.char && (await charExists(d.char)) ? d.char : null;   // who is in the frame: a real resident or nobody
    // a picture costs money: per account the day's 3 (below), per address and for the whole site a day
    await slow([`sticker:ip:${ip}`, 10, DAY], ['sticker:all:site', 300, DAY]);
    // all mail turned off = no sticker, as if the picture failed (blocked.js - his call 2026-11-20)
    if (await require('./blocked').mailOff(uid)) { await new Promise((r) => setTimeout(r, 6000)); fail('unavailable', 'image_failed'); }
    const fan = await fanOf(uid);
    const m = await moderate(text);
    if (!m.ok) fail('invalid-argument', 'text_bad');
    if (!(await spend('sticker', uid, STICKERS_A_DAY))) fail('resource-exhausted', 'quota');
    let png;
    try { png = await makeSticker(frame, text); } catch (e) {
      await refund('sticker', uid);
      console.error('sticker failed', e.message);
      fail(e.refused ? 'invalid-argument' : 'unavailable', e.refused ? 'image_refused' : 'image_failed');
    }
    const ref = db.collection('stickers').doc();
    const path = `verse/stickers/${ref.id}.webp`;
    await admin.storage().bucket(BUCKET).file(path).save(png, { contentType: 'image/webp', resumable: false, metadata: { cacheControl: 'public, max-age=31536000' } });
    const doc = { videoId: d.videoId, char, at: Math.min(36000, Math.max(0, Number(d.at) || 0)), text, img: publicUrl(path), uid, nick: fan.nick, photo: fan.photo || null, ...(fan.official ? { official: true } : {}),
      status: 'draft', stampCount: 0, hidden: false, t: FieldValue.serverTimestamp() };
    await ref.set(doc);
    return { ok: true, id: ref.id, img: doc.img, left: await quotaLeft('sticker', uid, STICKERS_A_DAY) };
  },

  async publishSticker(uid, d, auth, ip) {
    if (!idOk(d.id)) fail('invalid-argument', 'sticker');
    await writes(uid, ip);
    const ref = db.collection('stickers').doc(d.id);
    const s = await ref.get();
    if (!s.exists || s.data().uid !== uid) fail('permission-denied', 'not_yours');
    if (s.data().status === 'live') return { ok: true };
    await ref.update({ status: 'live', live: FieldValue.serverTimestamp() });
    await db.collection('videoStats').doc(s.data().videoId).set({ stickers: FieldValue.increment(1) }, { merge: true });
    return { ok: true };
  },

  async stickerQuota(uid) { return { left: await quotaLeft('sticker', uid, STICKERS_A_DAY), perDay: STICKERS_A_DAY }; },

  // the character's stamp is the like on a sticker. The sticker's maker hears about it at 1, 5, 10, 25, 50, 100... -
  // one bell item per sticker that keeps its count, never one push per stamp
  async stamp(uid, d, auth, ip) {
    if (!idOk(d.stickerId)) fail('invalid-argument', 'sticker');
    await writes(uid, ip);
    const s = db.collection('stickers').doc(d.stickerId);
    const mine = db.collection('fans').doc(uid).collection('stamps').doc(d.stickerId);
    const r = await db.runTransaction(async (tx) => {
      const [ss, ms] = await Promise.all([tx.get(s), tx.get(mine)]);
      if (!ss.exists || ss.data().status !== 'live') fail('not-found', 'sticker');
      const on = d.on !== false;
      if (on === ms.exists) return { n: ss.data().stampCount, sticker: ss.data(), changed: false };
      tx.update(s, { stampCount: FieldValue.increment(on ? 1 : -1) });
      if (on) tx.set(mine, { videoId: ss.data().videoId, t: FieldValue.serverTimestamp() }); else tx.delete(mine);
      return { n: ss.data().stampCount + (on ? 1 : -1), sticker: ss.data(), changed: on };
    });
    const st = r.sticker;
    if (r.changed && st.uid !== uid) {
      const ref = db.collection('fans').doc(st.uid).collection('notes').doc('stamps_' + d.stickerId);
      await ref.set({ kind: 'stamp', stickerId: d.stickerId, videoId: st.videoId, char: st.char, img: st.img, text: st.text, n: r.n, read: false, t: FieldValue.serverTimestamp() });
      if ([1, 5, 10, 25, 50, 100, 250, 500, 1000].includes(r.n)) {
        await push([st.uid], { title: r.n === 1 ? 'מישהו החתים את הסטיקר שלכם' : `${r.n} החתמות על הסטיקר שלכם`, body: `"${st.text}"`,
          url: `${await pageOf(st.videoId)}?sticker=${d.stickerId}`, icon: ICON, badge: BADGE, image: st.img, tag: 'stamps_' + d.stickerId });
      }
    }
    return { ok: true, stampCount: r.n };
  },

  // "what's next in the Shlomiverse": a viewer's idea goes on the public wall (checked first; Shlomi can hide any)
  async idea(uid, d, auth, ip) {
    const fan = await fanOf(uid);
    const text = oneLine(str(d.text, 300), 300);
    if (text.length < 4) fail('invalid-argument', 'empty');
    const kind = ['episode', 'character', 'meet', 'other'].includes(d.kind) ? d.kind : 'other';
    const { byId } = await _canon();
    const chars = [...new Set((Array.isArray(d.chars) ? d.chars.slice(0, 10) : []).filter((c) => idOk(c) && byId?.[c]))].slice(0, 3);
    if (burst('i' + uid, 3, 60e3)) fail('resource-exhausted', 'slow_down');
    await slow([`idea:ip:${ip}`, 15, DAY]);
    if (!(await spend('idea', uid, IDEAS_A_DAY))) fail('resource-exhausted', 'quota');
    const m = await moderate(text);
    if (!m.ok) { await refund('idea', uid); fail('invalid-argument', 'text_bad'); }
    const ref = await db.collection('ideas').add({ text, kind, chars, uid, nick: fan.nick, photo: fan.photo || null, ...(fan.official ? { official: true } : {}), votes: 0, hidden: false,
      unchecked: !!m.unchecked, t: FieldValue.serverTimestamp() });
    return { ok: true, id: ref.id };
  },

  // +1 on an idea (the planet, never a heart); the idea's writer hears at 1, 5, 10, 25...
  async vote(uid, d, auth, ip) {
    if (!idOk(d.ideaId)) fail('invalid-argument', 'idea');
    await writes(uid, ip);
    const voter = await fanOf(uid);
    const ref = db.collection('ideas').doc(d.ideaId);
    const mine = db.collection('fans').doc(uid).collection('votes').doc(d.ideaId);
    const r = await db.runTransaction(async (tx) => {
      const [is, ms] = await Promise.all([tx.get(ref), tx.get(mine)]);
      if (!is.exists || is.data().hidden) fail('not-found', 'idea');
      const on = d.on !== false;
      if (on === ms.exists) return { n: is.data().votes || 0, idea: is.data(), changed: false };
      tx.update(ref, { votes: FieldValue.increment(on ? 1 : -1) });
      if (on) tx.set(mine, { t: FieldValue.serverTimestamp() }); else tx.delete(mine);
      // who voted, kept private (ideaVoters/<idea>): they hear when it goes live (ideaStatus)
      tx.set(db.collection('ideaVoters').doc(d.ideaId), { uids: on ? FieldValue.arrayUnion(uid) : FieldValue.arrayRemove(uid) }, { merge: true });
      return { n: (is.data().votes || 0) + (on ? 1 : -1), idea: is.data(), changed: on };
    });
    const idea = r.idea;
    // his own +1 (the official Shlomiverse account) = "השלומיוורס אהב": the writer gets that (bell, push, mail), not a plain +1
    if (r.changed && voter.official && !idea.status) { await ideaStep(d.ideaId, 'liked'); return { ok: true, votes: r.n, liked: true }; }
    if (r.changed && idea.uid && idea.uid !== uid) {
      await db.collection('fans').doc(idea.uid).collection('notes').doc('votes_' + d.ideaId).set({ kind: 'vote', ideaId: d.ideaId, text: idea.text.slice(0, 140), n: r.n,
        read: false, t: FieldValue.serverTimestamp() });
      if ([1, 5, 10, 25, 50, 100, 250, 500, 1000].includes(r.n)) {
        await push([idea.uid], { title: r.n === 1 ? '+1 לרעיון שלכם' : `${r.n} הצביעו לרעיון שלכם`, body: `"${idea.text.slice(0, 90)}"`,
          url: `/community?idea=${d.ideaId}`, icon: ICON, badge: BADGE, tag: 'votes_' + d.ideaId });
      }
    }
    return { ok: true, votes: r.n };
  },

  // the Instagram archive (/archive/, insta-to-verse's page, 2026-11-10): a mark on an old post = "bring this one into the verse".
  // His account only until verseMeta/archive {open: true}. wishes/<ig> = the public count; who asked stays private
  // (wishVoters/<ig>) and hears once when it's in (wishFound); fans/<uid>/wishes/<ig> = their own marks.
  async wish(uid, d, auth, ip) {
    const ig = typeof d.ig === 'string' || typeof d.ig === 'number' ? String(d.ig) : '';
    if (!/^\d{5,30}$/.test(ig)) fail('invalid-argument', 'ig');
    if (!isOwner(auth) && !((await db.collection('verseMeta').doc('archive').get()).data() || {}).open) fail('permission-denied', 'closed');
    await slow([`wish:uid:${uid}`, 60, DAY], [`wish:ip:${ip}`, 120, DAY]);
    // only a real post of the archive (insta/list.json) - a made-up number would open a Mind task for nothing. Taking an ask
    // back always works. If the list can't be read at all, nothing new is asked for.
    if (d.on !== false && !(await igPost(ig))) fail('invalid-argument', 'ig');
    const permalink = typeof d.permalink === 'string' && /^https:\/\/(www\.)?instagram\.com\/[\w/.-]{1,120}$/.test(d.permalink) ? d.permalink : null;
    const ref = db.collection('wishes').doc(ig), mine = db.collection('fans').doc(uid).collection('wishes').doc(ig);
    // "what do you remember about it?" (optional, his ask 2026-11-10: they can write something with the ask) - checked like a
    // comment, kept under the wish (wishes/<ig>/notes/<uid>, one per resident, the latest wins), read in Backstage; taking the ask
    // back removes it
    const note = str(d.note, 300, true);
    const noteRef = ref.collection('notes').doc(uid);
    // already in the verse (its own import, or a studio video whose record carries this post's link - his note 2026-11-17: a
    // studio reel was asked for from the archive): no wish - the page hears where it is; an open wish for it closes (and tells)
    if (d.on !== false) {
      const vid = await videoOfPost(ig, permalink);
      if (vid) {
        const w = (await ref.get()).data();
        if (w && !w.done) await wishFound(ig, vid).catch((e) => console.error('wish in verse', e.message));
        return { ok: true, n: w?.n || 0, mine: false, done: true, videoId: vid };
      }
    }
    if (d.on !== false && note) {
      const m = await moderate(note);
      if (!m.ok) fail('invalid-argument', 'text_bad');
      const fan = (await db.collection('fans').doc(uid).get()).data() || {};
      await noteRef.set({ text: note, nick: fan.nick || '', photo: fan.photo || null, t: FieldValue.serverTimestamp() });
    } else if (d.on === false) await noteRef.delete();
    return db.runTransaction(async (tx) => {
      const [ws, ms] = await Promise.all([tx.get(ref), tx.get(mine)]);
      const on = d.on !== false, n = (ws.data() || {}).n || 0;
      if (on === ms.exists) return { ok: true, n, mine: on };
      if (on && ws.data()?.done) return { ok: true, n, mine: false, done: true, videoId: ws.data().videoId || null };   // already in the verse
      const now = FieldValue.serverTimestamp();
      tx.set(ref, { ig, n: FieldValue.increment(on ? 1 : -1), last: now, ...(ws.exists ? {} : { t: now, done: false, videoId: null }),
        ...(permalink && !ws.data()?.permalink ? { permalink } : {}) }, { merge: true });
      if (on) tx.set(mine, { t: now }); else tx.delete(mine);
      tx.set(db.collection('wishVoters').doc(ig), { uids: on ? FieldValue.arrayUnion(uid) : FieldValue.arrayRemove(uid) }, { merge: true });
      return { ok: true, n: Math.max(0, n + (on ? 1 : -1)), mine: on, _new: on };
    }).then(async (r) => {
      // a new ask is a Mind task that buzzes his phone: 10 a day per account (the ask itself still counts)
      if (r._new && !isOwner(auth) && !(await guard.limit(`wishmind:uid:${uid}`, 10, DAY))) await wishToMind(ig, uid, note).catch((e) => console.error('wish -> mind', e.message));
      delete r._new;
      return r;
    });
  },
  // the page's marks: mine + how many asked for each open one + which are in the verse already (ig -> video id)
  async wishes(uid, d, auth, ip) {
    await slow([`wishes:uid:${uid}`, 60, H], [`wishes:ip:${ip}`, 120, H]);   // it reads every wish (~1,300 documents)
    const [mine, open, done] = await Promise.all([
      db.collection('fans').doc(uid).collection('wishes').select().get(),
      db.collection('wishes').where('done', '==', false).select('n').get(),   // at most ~1,300 posts - filtered here, no index needed
      db.collection('wishes').where('done', '==', true).select('videoId').get(),
    ]);
    return { mine: mine.docs.map((x) => x.id), counts: Object.fromEntries(open.docs.filter((x) => x.data().n > 0).map((x) => [x.id, x.data().n])),
      done: Object.fromEntries(done.docs.map((x) => [x.id, x.data().videoId || null])) };
  },

  async pushSub(uid, d, auth, ip) {
    const sub = d.sub && typeof d.sub === 'object' ? d.sub : null;
    const key = (v) => typeof v === 'string' && /^[A-Za-z0-9_=-]{8,200}$/.test(v);
    if (!sub || !pushEndpointOk(sub.endpoint) || !key(sub.keys?.p256dh) || !key(sub.keys?.auth)) fail('invalid-argument', 'sub');
    await slow([`pushsub:uid:${uid}`, 20, DAY], [`pushsub:ip:${ip}`, 60, DAY]);
    const id = crypto.createHash('sha256').update(sub.endpoint).digest('hex').slice(0, 40);
    await db.collection('pushSubs').doc(id).set({ uid, sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, ua: oneLine(str(d.ua, 120), 120), t: FieldValue.serverTimestamp() });
    return { ok: true, vapid: vapidPublic() };
  },
  async pushUnsub(uid, d, auth, ip) {
    if (typeof d.endpoint !== 'string' || d.endpoint.length > 1000) fail('invalid-argument', 'sub');
    await writes(uid, ip);
    const id = crypto.createHash('sha256').update(d.endpoint).digest('hex').slice(0, 40);
    const ref = db.collection('pushSubs').doc(id);
    const s = await ref.get();
    if (s.exists && s.data().uid === uid) await ref.delete();
    return { ok: true };
  },
  async pushTest(uid) {
    await slow([`pushtest:uid:${uid}`, 10, H]);
    const fan = await fanOf(uid);
    const n = await push([uid], { title: 'השלומיוורס', body: `ההתראות פועלות, ${fan.nick}.`, url: '/notes', icon: ICON, badge: BADGE, tag: 'test' });
    return { ok: true, sent: n };
  },

  async readNotes(uid, d, auth, ip) {
    await writes(uid, ip);
    const snap = await db.collection('fans').doc(uid).collection('notes').where('read', '==', false).limit(200).get();
    const batch = db.batch();
    snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
    await batch.commit();
    return { ok: true, n: snap.size };
  },

  // ---------- "מה סיפרתם לנו" (about.js, plan cz-sim-r3 - his yes 2026-11-07) ----------
  // the person's own profile: read it, and change any field of it ("שינוי" on the אני page - their own word wins over what
  // Miriam / Demokratovich / Yotam wrote). A birthday in free words is read by the AI first; `add` (the simulation's "עקבו אחרי
  // שלושתם") adds characters to the ones they visit, up to 3, keeping the ones already there.
  async aboutGet(uid) {
    const about = require('./about');
    return { about: about.view(await about.get(uid)), fields: about.FIELDS };
  },
  async aboutPut(uid, d, auth, ip) {
    const about = require('./about');
    await fanOf(uid);
    if (burst('ab' + uid, 30, 60e3)) fail('resource-exhausted', 'slow_down');
    await slow([`about:uid:${uid}`, 60, H], [`about:ip:${ip}`, 150, H]);   // a birthday / a world in words is read by the AI
    const patch = {}, raw = {};
    const given = d.patch && typeof d.patch === 'object' && !Array.isArray(d.patch) ? d.patch : {};
    // each answer: null, a short string, a small list of ids, or (bday) a {d, m, y} date - never anything bigger
    const okVal = (v) => v === null || (typeof v === 'string' && v.length <= 200)
      || (Array.isArray(v) && v.length <= 10 && v.every((x) => typeof x === 'string' && x.length <= 40))
      || (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 3 && Object.values(v).every((x) => x == null || typeof x === 'number'));
    for (const [k, v] of Object.entries(given)) {
      if (Object.prototype.hasOwnProperty.call(about.FIELDS, k) && okVal(v)) patch[k] = typeof v === 'string' ? guard.text(v, 200) : v;
    }
    if (!Object.keys(patch).length) fail('invalid-argument', 'field');
    if (typeof patch.bday === 'string') {
      const date = await about.parseDate(siteKey(), patch.bday);
      if (!date) fail('invalid-argument', 'date');
      raw.bday = patch.bday; patch.bday = date;
    }
    if (d.add && Array.isArray(patch.fav)) patch.fav = [...(((await about.get(uid)).fav || {}).v || []), ...patch.fav];
    const I = await about.ids();
    // "העולם שמצחיק אתכם" in their own words (round 4, his note 2026-11-07): kept as typed, mapped to a world when it clearly says one
    if (d.text && typeof patch.world === 'string') {
      const words = patch.world.trim().slice(0, 120);
      if (!words) fail('invalid-argument', 'value');
      raw.world = words; patch.world = await about.mapText(siteKey(), 'world', words, I.worldList);
    }
    const out = await about.save(uid, patch, d.add ? 'sim' : 'me', { force: true, raw, ids: new Set([...I.chars, ...I.worlds]) });
    if (!Object.keys(out).length) fail('invalid-argument', 'value');
    return { ok: true, about: about.view(await about.get(uid)) };
  },
};

// a bug report's phone in words: "אנדרואיד 16 · Samsung SM-A736B · בתוך Instagram · מסך 360x395"
function deviceText(ua = '', screen = '') {
  const out = [];
  let m;
  if ((m = ua.match(/Android (\d+(?:\.\d+)?)/))) out.push(`אנדרואיד ${m[1]}`);
  else if ((m = ua.match(/(iPhone|iPad).*? OS (\d+)[_.](\d+)/))) out.push(`${m[1]} (iOS ${m[2]}.${m[3]})`);
  else if (/Windows/.test(ua)) out.push('מחשב Windows');
  else if (/Macintosh/.test(ua)) out.push('מחשב Mac');
  if ((m = ua.match(/;\s*(SM-[\w]+|Pixel [\w ]+?|Redmi [\w ]+?|M\d{4}\w+)\s*(?:Build|[;)])/))) out.push(/^SM-/.test(m[1]) ? `Samsung ${m[1]}` : m[1]);
  const app = /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /musical_ly|TikTok|Bytedance/i.test(ua) ? 'TikTok'
    : /Line\//.test(ua) ? 'Line' : /Snapchat/.test(ua) ? 'Snapchat' : '';
  if (app) out.push(`בתוך הדפדפן של ${app}`);
  else if ((m = ua.match(/(Edg|SamsungBrowser|Firefox|FxiOS|CriOS|OPR)\/(\d+)/))) out.push({ Edg: 'Edge', SamsungBrowser: 'Samsung Internet', FxiOS: 'Firefox', CriOS: 'Chrome', OPR: 'Opera' }[m[1]] || m[1]);
  else if (/Chrome\/\d+/.test(ua)) out.push('Chrome');
  else if (/Safari\//.test(ua)) out.push('Safari');
  if (screen) out.push(`מסך ${screen}`);
  return out.join(' · ') || '-';
}
// the time as he reads it: Israel time, day.month.year hour:minute
const ilTime = (d = new Date()) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(d).replace(',', '');

// the guide's smart contact: "can't find a video?" / collaborations / a bug. Signed in only (his rule, 2026-11-01:
// everyone who sends anything is a Google account, so he has their email) - the account's email is the way back
// when no other contact was typed.
async function request(d, auth, ip) {
  if (!auth?.token?.email) fail('unauthenticated', 'sign_in');
  // each send is a mail to him (and a Mind task that buzzes his phone for business / personal) plus a mail back
  await slow([`request:uid:${auth.uid}`, 5, H], [`request:uidday:${auth.uid}`, 12, DAY], [`request:ip:${ip}`, 10, H], [`request:ipday:${ip}`, 30, DAY]);
  const line = (v, n) => (typeof v === 'string' ? oneLine(guard.text(v, n), n) : '');   // one clean line; anything but text = empty
  const kind = ['video', 'business', 'bug', 'personal'].includes(d.kind) ? d.kind : 'contact';
  const text = str(d.text, 3000, true);
  if (text.length < 3) fail('invalid-argument', 'empty');
  const contact = line(d.contact, 160) || auth.token.email;
  const doc = { kind, text, contact, email: auth.token.email, uid: auth.uid, nick: null, t: FieldValue.serverTimestamp(), done: false };
  // the business page: who, which company, about what (the email is the way back)
  // the phone is a must here too (his rule 2026-11-20: "emails might be too weak sometimes")
  if (kind === 'business') {
    const phone = line(d.phone, 40).replace(/[\s\-().]/g, '');
    if (!/^\+?\d{9,15}$/.test(phone)) fail('invalid-argument', 'phone');
    Object.assign(doc, { name: line(d.name, 80), company: line(d.company, 120), topic: line(d.topic, 40), phone });
  }
  // "something isn't working": the page, the device and the page's last errors, so it can be fixed without asking back
  if (kind === 'bug') Object.assign(doc, { page: line(d.page, 300), ua: line(d.ua, 300), screen: line(d.screen, 20),
    errors: (Array.isArray(d.errors) ? d.errors : []).slice(0, 5).map((x) => line(typeof x === 'string' ? x : '', 200)).filter(Boolean) });
  if (['video', 'contact'].includes(kind)) doc.from = d.from === 'community' ? 'community' : 'chat';
  // a personal video (his ask 2026-11-12, the community page): which character, for whom, what event, when - the text is
  // everything they told about that person. The Shlomiverse makes an effort, no promise.
  // the phone is a must (his rule 2026-11-19): the ready greeting goes to them on WhatsApp too - an email alone can land in spam
  if (kind === 'personal') {
    const phone = line(d.phone, 40).replace(/[\s\-().]/g, '');
    if (!/^\+?\d{9,15}$/.test(phone)) fail('invalid-argument', 'phone');
    Object.assign(doc, { from: 'community', char: line(d.char, 40), forWho: line(d.forWho, 80), event: line(d.event, 80), phone,
      date: typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : null });
  }
  if (auth?.uid) doc.nick = ((await db.collection('fans').doc(auth.uid).get()).data() || {}).nick || null;
  const ref = await db.collection('requests').add(doc);
  // the person hears back right away (mailer.js), from the Shlomiverse
  // ...to the account's own (proven) email only: a typed contact address stays in the request for him, so the form can't be
  // used to send our mail - with a name the sender chose - to any address in the world
  require('./mailer').reply('verse-' + kind, { email: auth.token.email, name: doc.name || auth.token.name || doc.nick || '', uid: auth.uid }).catch(() => {});
  const subject = kind === 'bug' ? `שלומיוורס | משהו לא עובד${doc.nick ? ' · ' + doc.nick : ''}`
    : kind === 'business' ? `שלומיוורס | שיתוף פעולה · ${doc.company || doc.name || 'עסק'}${doc.topic ? ' · ' + doc.topic : ''}`
    : kind === 'video' ? `שלומיוורס | מחפשים סרטון${doc.nick ? ' · ' + doc.nick : ''}`
    : kind === 'personal' ? `שלומיוורס | סרטון אישי · ${doc.event || 'אירוע'}${doc.forWho ? ' ל' + doc.forWho : ''}${doc.date ? ' · ' + doc.date : ''}` : `שלומיוורס | פנייה${doc.nick ? ' · ' + doc.nick : ''}`;
  const where = kind === 'bug' ? 'דיווח תקלה' : kind === 'business' ? 'מטופס העסקים' : kind === 'personal' ? 'סרטון אישי, מעמוד הקהילה' : d.from === 'community' ? 'מעמוד הקהילה' : 'דרך המדריך בצ׳אט';
  // a bug: what he needs at a glance (his note 2026-11-16, a report mail of a raw browser string) - the page, the phone
  // in words, the errors; the raw string goes last, for whoever fixes it
  const body = [...(kind === 'bug' ? [`דף: ${doc.page}`, `מכשיר: ${deviceText(doc.ua, doc.screen)}`, ...(doc.errors.length ? ['שגיאות: ' + doc.errors.join(' | ')] : []), ''] : []),
    ...(kind === 'business' ? [`${doc.name || '-'} · ${doc.company || '-'}${doc.topic ? ' · ' + doc.topic : ''}`, `טלפון: ${doc.phone}`, ''] : []),
    ...(kind === 'personal' ? [`דמות: ${doc.char || '-'} · עבור: ${doc.forWho || '-'} · אירוע: ${doc.event || '-'} · תאריך: ${doc.date || '-'}`, `טלפון: ${doc.phone}`, ''] : []), text, '', `איך לחזור: ${contact || '-'}`,
    `חשבון Google: ${doc.email}${doc.nick ? ` · בשלומיוורס: ${doc.nick}` : ''}`, '', `${where} · ${ilTime()} · ${ref.id}`,
    ...(kind === 'bug' && doc.ua ? ['', `פרטים טכניים: ${doc.ua}`] : [])].join('\n');
  // a business inquiry also reaches him as a Mind task, waiting for him (his ask 2026-11-10: "a form I get a notification on")
  if (kind === 'business' && !LOCAL) {
    try {
      const { addItem, updateItem } = require('./mind')._mind;
      const it = await addItem({ text: `פנייה עסקית: ${doc.company || doc.name || contact}${doc.topic ? ' · ' + doc.topic : ''}`, body, type: 'task', project: 'BoostMind', tags: ['business'] }, 'פנייה עסקית');
      await updateItem(it.id, { status: 'waiting', note: `${doc.name || ''} ${doc.company ? '(' + doc.company + ')' : ''} - ${contact} · ${doc.phone}`.trim() }, 'פנייה עסקית');
    } catch (e) { console.error('business -> mind', e.message); }
  }
  // a personal video too: it has a date, so it reaches him as a Mind task with the date in its name
  if (kind === 'personal' && !LOCAL) {
    try {
      const { addItem, updateItem } = require('./mind')._mind;
      const it = await addItem({ text: `סרטון אישי: ${doc.event || 'אירוע'}${doc.forWho ? ' ל' + doc.forWho : ''}${doc.char ? ' · ' + doc.char : ''}${doc.date ? ' · ' + doc.date : ''}`, body, type: 'task', project: 'BoostMind', tags: ['personal-video'] }, 'סרטון אישי');
      await updateItem(it.id, { status: 'waiting', note: `${doc.nick || ''} - ${doc.phone} - ${contact}`.trim() }, 'סרטון אישי');
    } catch (e) { console.error('personal -> mind', e.message); }
  }
  if (LOCAL) console.log('[local] request mail not sent:', subject, '\n' + body);
  else {
    try {
      const t = nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER.value(), pass: GMAIL_APP_PASSWORD.value() } });
      const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact) ? contact : null;
      await t.sendMail({ from: `השלומיוורס <${GMAIL_USER.value()}>`, to: TO, ...(email ? { replyTo: email } : {}), subject, text: body });
    } catch (e) { console.error('request mail failed (kept in Firestore)', e.message); }
  }
  return { ok: true };
}

// ---------- signing up by email (2026-11-06): Instagram / Facebook / TikTok's own browsers refuse Google's sign-in, and half
// of the sign-in sheets open there. So the sheet there asks for an email, we send a 6-digit code, and the code opens the
// account - the same account a Google sign-in with that email has. Only the code's hash is kept: 10 minutes, 5 tries.
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
const emailDoc = (email) => db.collection('emailCodes').doc(crypto.createHash('sha256').update(email).digest('hex').slice(0, 40));
const codeHash = (email, code) => crypto.createHash('sha256').update(email + '|' + code).digest('hex');
const CODES_A_DAY = 300;   // under Gmail's ~500 a day, which the news mails share
// new accounts made by a code (22.11: a script made 5 from throwaway inboxes in 6 minutes). The busiest real day was 26.
// An IPv6 address is one phone / home line (/64, guard.ip); an IPv4 one is often shared by a whole mobile network (CGNAT).
const NEW_ACCOUNTS_A_DAY = 100;
const isV6 = (ip) => ip.includes(':');
// a code goes only to the big known mail providers (his rule 2026-11-22: every scripted account used a throwaway inbox; the
// real email-code residents are all on these). Exact domain, no subdomains. Google sign-in stays open to any domain.
const MAIL_PROVIDERS = new Set(['gmail.com', 'googlemail.com', 'outlook.com', 'outlook.co.il', 'hotmail.com', 'hotmail.co.il', 'live.com', 'msn.com',
  'icloud.com', 'me.com', 'mac.com', 'yahoo.com', 'ymail.com', 'aol.com', 'proton.me', 'protonmail.com', 'walla.co.il', 'walla.com',
  'bezeqint.net', 'netvision.net.il', '012.net.il', 'zahav.net.il']);
const knownProvider = (email) => MAIL_PROVIDERS.has(email.slice(email.lastIndexOf('@') + 1));
function codeMail(code) {
  const subject = `${code} - הקוד שלכם לשלומיוורס`;
  const text = `הקוד להנפקת התושבות שלכם בשלומיוורס: ${code}\n\nהוא בתוקף 10 דקות. לא ביקשתם? אפשר פשוט להתעלם.\n\nשלומיוורס. אנשים אמיתיים. יקום מקביל.\n${SITE}`;
  const html = `<div dir="rtl" style="background:#0b0b0e;padding:32px 16px;font-family:Heebo,Arial,sans-serif;text-align:center;color:#f4efe8">
  <img src="${SITE}/verse/logo-160.png" width="120" alt="שלומיוורס" style="display:block;margin:0 auto 18px">
  <div style="font-size:18px;font-weight:700;margin-bottom:8px">הקוד להנפקת התושבות שלכם</div>
  <div style="font-size:40px;font-weight:900;letter-spacing:10px;color:#ff6a1f;direction:ltr;margin:14px 0">${code}</div>
  <div style="font-size:14px;color:#a8a2a0">בתוקף 10 דקות. לא ביקשתם? אפשר פשוט להתעלם.</div>
  <div style="font-size:12px;color:#6f6a68;margin-top:28px">שלומיוורס. אנשים אמיתיים. יקום מקביל.</div></div>`;
  return { subject, text, html };
}
async function emailCode(d, ip) {
  const email = String(d.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) fail('invalid-argument', 'email_bad');
  if (!knownProvider(email)) fail('invalid-argument', 'email_provider');
  // codes per address and per inbox, counted across every instance (a real person needs one, maybe a resend)
  if (await guard.limit(`code:ip:${ip}`, 10, guard.HOUR) || await guard.limit(`code:ipday:${ip}`, 20, guard.DAY)
    || await guard.limit(`code:email:${email}`, 5, guard.HOUR) || await guard.limit(`code:emailday:${email}`, 10, guard.DAY)) fail('resource-exhausted', 'slow_down');
  const day = dayIL(), cap = db.collection('verseMeta').doc('emailCodes');
  const n = await db.runTransaction(async (tx) => {
    const x = (await tx.get(cap)).data() || {}, c = x.d === day ? x.n || 0 : 0;
    if (c >= CODES_A_DAY) return -1;
    tx.set(cap, { d: day, n: c + 1 });
    return c + 1;
  });
  if (n < 0) fail('resource-exhausted', 'mail_full');
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
  await emailDoc(email).set({ h: codeHash(email, code), tries: 0, exp: Timestamp.fromMillis(Date.now() + 10 * 60e3) });
  if (LOCAL) console.log('[local] the code for', email, 'is', code);
  const ok = await require('./mailer').deliver({ to: email, kind: 'code', m: codeMail(code), replyTo: null });
  if (!ok) fail('unavailable', 'mail_failed');
  return { ok: true };
}
async function emailIn(d, ip) {
  const email = String(typeof d.email === 'string' ? d.email : '').trim().toLowerCase(), code = String(typeof d.code === 'string' || typeof d.code === 'number' ? d.code : '').replace(/\D/g, '');
  if (!EMAIL_RE.test(email) || email.length > 254 || code.length !== 6) fail('invalid-argument', 'code_bad');
  if (!knownProvider(email)) fail('invalid-argument', 'email_provider');
  // tries per address and per inbox on top of the code's own 5 (22.11: ~60 guesses in 15 seconds, all refused)
  if (await guard.limit(`codein:ip:${ip}`, 30, guard.HOUR) || await guard.limit(`codein:email:${email}`, 12, guard.HOUR)) fail('resource-exhausted', 'slow_down');
  const ref = emailDoc(email);
  const r = await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) return 'old';
    const x = s.data();
    if (x.exp.toMillis() < Date.now() || x.tries >= 5) { tx.delete(ref); return 'old'; }
    if (x.h !== codeHash(email, code)) { tx.update(ref, { tries: x.tries + 1 }); return 'bad'; }
    tx.delete(ref);
    return 'ok';
  });
  if (r === 'bad') fail('permission-denied', 'code_bad');
  if (r === 'old') fail('deadline-exceeded', 'code_old');
  let user, isNew = false;
  try { user = await admin.auth().getUserByEmail(email); }
  catch (e) {
    if (e.code !== 'auth/user-not-found') { console.error('emailIn getUser', e.code || e.message); fail('internal', 'server'); }
    // a NEW account: a few per address a day, and a cap for the whole site (the code is spent - a real person asks again tomorrow)
    if (await guard.limit(`newacct:ip:${ip}`, isV6(ip) ? 2 : 5, guard.DAY) || await guard.limit('newacct:all:site', NEW_ACCOUNTS_A_DAY, guard.DAY)) {
      console.warn('emailIn: new account refused (limit)', ip);
      fail('resource-exhausted', 'slow_down');
    }
    user = await admin.auth().createUser({ email, emailVerified: true });
    isNew = true;
  }
  if (user.disabled) fail('permission-denied', 'code_bad');   // a blocked account never gets a fresh token
  if (!user.emailVerified) await admin.auth().updateUser(user.uid, { emailVerified: true });   // the code proved it
  // signing a custom token needs the functions' service account to hold "Service Account Token Creator" on itself
  return { token: await admin.auth().createCustomToken(user.uid), isNew };
}

// the caller's token checked again with revocation (verifyIdToken(token, true)): a disabled or revoked account is refused at
// once, not when its token runs out an hour later. Kept 10 seconds per account per instance, so a page that sends a few calls together asks once.
const authSeen = new Map();   // uid -> { ok, at }
async function liveAuth(req) {
  const uid = req.auth.uid, now = Date.now(), c = authSeen.get(uid);
  if (c && now - c.at < 10e3) return c.ok ? req.auth : null;
  const m = String(req.rawRequest.get('authorization') || '').match(/^Bearer\s+(.+)$/i);
  let ok = false;
  if (LOCAL) ok = true;
  else if (m) {
    try { ok = (await admin.auth().verifyIdToken(m[1], true)).uid === uid; } catch (e) {
      // blocked / revoked / bad = refused; a passing hiccup of the check itself trusts the callable's own check, uncached
      if (!/user-disabled|id-token-revoked|user-not-found|argument-error|id-token-expired/.test(e.code || '')) { console.error('liveAuth check', e.code || e.message); return req.auth; }
    }
  }
  if (authSeen.size > 20000) authSeen.clear();
  authSeen.set(uid, { ok, at: now });
  return ok ? req.auth : null;
}

exports.verse = onCall({ region: REGION, secrets: SECRETS, cors: CORS, maxInstances: 6, concurrency: 40, memory: '512MiB', timeoutSeconds: 120 }, async (req) => {
  const data = req.data && typeof req.data === 'object' && !Array.isArray(req.data) ? req.data : {};
  const { op, ...d } = data;
  const ip = guard.ip(req.rawRequest);
  if (burst('ip' + ip, 300, 60e3)) fail('resource-exhausted', 'slow_down');   // a flood stops here, before any database work
  if (op === 'emailCode') return emailCode(d, ip);
  if (op === 'emailIn') return emailIn(d, ip);
  const auth = req.auth ? await liveAuth(req) : null;
  if (op === 'request') return request(d, auth, ip);
  if (!auth) fail('unauthenticated', 'sign_in');
  if (typeof op !== 'string' || !Object.prototype.hasOwnProperty.call(ops, op)) fail('invalid-argument', 'op');
  if (burst('u' + auth.uid, 120, 60e3)) fail('resource-exhausted', 'slow_down');
  return ops[op](auth.uid, d, auth, ip);
});

// ---------- a new comment: the character answers, the replied-to fan hears ----------
// a Firestore trigger runs where the database is (me-west1)
exports.verseOnComment = onDocumentCreated({ document: 'comments/{id}', region: 'me-west1', secrets: [...SECRETS, ...(LOCAL ? [] : [AN_KEY])], memory: '512MiB', timeoutSeconds: 180 }, async (event) => {
  const c = event.data?.data();
  if (!c || c.char) return;   // a character's own reply triggers nothing
  const id = event.params.id;
  const { byId, videos, games } = await _canon();
  const video = videos[c.videoId], game = games && games[c.videoId];
  const url = `/${game ? 'play' : 'v'}/${c.videoId}?c=${c.parentId || id}`;

  // he hears about every comment a person writes (his ask 2026-11-30: "super important for me") - on his devices, from Backstage
  if (!c.official) await pushOwner({ title: `תגובה חדשה מ${c.nick || 'מישהו'}`, body: `"${String(c.text || '').slice(0, 140)}"${video?.title || game?.title ? ' · ' + (video?.title || game?.title) : ''}`,
    icon: c.photo || ICON, tag: 'bs_comment_' + id, go: 'comments' }).catch((e) => console.error('owner push', e.message));

  // a fan replied to someone: that someone hears about it
  if (c.parentId) {
    const target = c.replyTo ? (await db.collection('comments').doc(c.replyTo).get()).data() : (await db.collection('comments').doc(c.parentId).get()).data();
    if (target?.uid && target.uid !== c.uid) {
      await note(target.uid, { kind: 'reply', videoId: c.videoId, commentId: c.parentId, from: c.nick, photo: c.photo || null, text: c.text.slice(0, 140) });
      await push([target.uid], { title: `תשובה מ${c.nick}`, body: c.text.slice(0, 140), url, icon: c.photo || ICON, badge: BADGE, tag: 'reply_' + c.parentId });
    }
  }

  // the resident who answers (decided in comment() - tagged, or the one in the video it is for), in their chat voice: the same
  // chain, told they are in the comments and given the video (comments.js)
  const who = c.answer && byId[c.answer];
  if (!who) return;
  let thread = [];
  if (c.parentId) {
    const prev = await db.collection('comments').where('parentId', '==', c.parentId).orderBy('t').limit(12).get().catch(() => null);
    const root = (await db.collection('comments').doc(c.parentId).get()).data();
    thread = [root, ...(prev ? prev.docs.map((x) => x.data()) : [])].filter((x) => x && x.text !== c.text).slice(-8);
  }
  const C = require('./comments');
  let reply = '';
  try {
    const cur = await _canon();
    const rec = video ? { ...video, ...((await db.collection('catalogVideos').doc(c.videoId).get()).data() || {}) }
      : { title: game ? `${game.title} (a short game in the Shlomiverse, not a video)` : 'one of the videos', teaser: game?.tagline || '', cast: [] };
    const tw = video ? (await db.collection('catalogTranscripts').doc(c.videoId).get()).data() || {} : {};
    const r = await C.reply({ key: openaiKey(), akey: anKey(), cur, who: who.id, video: rec, words: tw.text || '', onScreen: tw.onScreen || '', thread, comment: c, mine: await C.mine(db, who.id) });
    await require('./ai-ledger').addAnthropic('chat', require('./ai-ledger').anthropicOf(r.steps)).catch(() => {});
    reply = String(r.text || '').slice(0, 600);
  } catch (e) { console.error('character reply failed', e.message); }
  if (!reply) { await refund('reply', c.uid); return; }
  const root = c.parentId || id;
  await db.collection('comments').add({ videoId: c.videoId, parentId: root, replyTo: id, uid: null, char: who.id, nick: who.name, photo: null, text: reply,
    likeCount: 0, replyCount: 0, hidden: false, t: FieldValue.serverTimestamp() });
  await Promise.all([
    db.collection('comments').doc(root).update({ replyCount: FieldValue.increment(1) }),
    db.collection('videoStats').doc(c.videoId).set({ comments: FieldValue.increment(1) }, { merge: true }),
    note(c.uid, { kind: 'reply', videoId: c.videoId, commentId: root, char: who.id, from: who.name, text: reply.slice(0, 140) }),
  ]);
  await push([c.uid], { title: `תשובה מ${who.name}`, body: reply.slice(0, 140), url, icon: faceUrl(who.id), badge: BADGE, tag: 'reply_' + root });
});

// ---------- a new video: everyone in it comments at once (his ask 2026-11-22: "so there are comments on videos already") ----------
// publish.js writes videoDebuts/<id> once a NEW video (not archive, not hidden) is up and composed; each resident in it writes a
// comment through the chain, in cast order, each seeing the ones before (comments.js debut)
exports.verseOnDebut = onDocumentCreated({ document: 'videoDebuts/{id}', region: 'me-west1', secrets: [...SECRETS, ...(LOCAL ? [] : [AN_KEY])], memory: '512MiB', timeoutSeconds: 540 }, async (event) => {
  const id = event.params.id;
  const video = { id, ...((await db.collection('catalogVideos').doc(id).get()).data() || {}) };
  if (!video.title || video.hidden || video.archive) return;
  const tw = (await db.collection('catalogTranscripts').doc(id).get()).data() || {};
  const C = require('./comments'), cur = await _canon();
  const r = await C.debut({ key: openaiKey(), akey: anKey(), cur, video, words: tw.text || '', onScreen: tw.onScreen || '', mineOf: (who) => C.mine(db, who),
    out: async (who, text, x) => {
      await db.collection('comments').add({ videoId: id, parentId: null, replyTo: null, uid: null, char: who, nick: cur.byId[who].name, photo: null, text: text.slice(0, 600),
        likeCount: 0, replyCount: 0, hidden: false, debut: true, t: FieldValue.serverTimestamp() });
      await db.collection('videoStats').doc(id).set({ comments: FieldValue.increment(1) }, { merge: true });
      await require('./ai-ledger').addAnthropic('chat', require('./ai-ledger').anthropicOf(x.steps)).catch(() => {});
    } });
  await event.data.ref.set({ done: FieldValue.serverTimestamp(), n: r.comments.length, usd: Math.round(r.cost * 1e4) / 1e4 }, { merge: true });
});

// an idea's step, from /backstage/ (ideaStatus) or from his own +1 on the wall (vote, his official account = liked)
async function ideaStep(id, status, vid) {
  const ref = db.collection('ideas').doc(id), was = await ref.get();
  if (!was.exists) return { error: 'idea' };
  const x = was.data(), videoId = status === 'live' ? String(vid || '').trim() : null;
  if (status === 'live' && !idOk(videoId)) return { error: 'video' };
  const first = status !== 'new' && !(x.told || {})[status];
  await ref.update({ status: status === 'new' ? FieldValue.delete() : status, statusAt: FieldValue.serverTimestamp(), videoId: videoId || FieldValue.delete(),
    ...(first ? { ['told.' + status]: FieldValue.serverTimestamp() } : {}) });
  let voters = 0;
  if (first && x.uid && !x.official) {
    const c = IDEA_COPY[status], url = status === 'live' ? await pageOf(videoId) : `/community?idea=${id}`;
    await db.collection('fans').doc(x.uid).collection('notes').add({ kind: 'idea', status, ideaId: id, videoId, text: x.text.slice(0, 140), read: false, t: FieldValue.serverTimestamp() });
    await push([x.uid], { title: c.title, body: c.body.replace('{idea}', clip(x.text, 80)), url, icon: ICON, badge: BADGE, tag: 'idea_' + id });
    await require('./mailer').ideaMail({ uid: x.uid, nick: x.nick, ideaId: id, text: x.text, status, videoId }).catch((e) => console.error('idea mail', e.message));
  }
  if (first && status === 'live') {
    const vs = (((await db.collection('ideaVoters').doc(id).get()).data() || {}).uids || []).filter((u) => u !== x.uid);
    voters = vs.length;
    if (vs.length) {
      const batch = db.batch();
      vs.slice(0, 450).forEach((u) => batch.set(db.collection('fans').doc(u).collection('notes').doc(), { kind: 'idea', status: 'liveVoter', ideaId: id, videoId, text: x.text.slice(0, 140), read: false, t: FieldValue.serverTimestamp() }));
      await batch.commit();
      await push(vs, { title: IDEA_COPY.liveVoter.title, body: IDEA_COPY.liveVoter.body, url: await pageOf(videoId), icon: ICON, badge: BADGE, tag: 'idea_' + id });
    }
  }
  return { told: first, voters };
}

// a visitor's "can't find a video" request is answered: the video is in the verse now (his ask, 2026-11-08: "when the verse
// is not sure ... leave us a message ... notify him when the verse finds it"). The request is marked done with the video,
// and its sender hears it once - the bell, a push and a mail. Backstage's "נמצא" and insta-to-verse call it (op 'found').
async function requestFound(id, vid) {
  const videoId = String(vid || '').trim();
  if (!idOk(id)) return { error: 'id' };
  if (!idOk(videoId)) return { error: 'video_id' };
  const ref = db.collection('requests').doc(id), was = await ref.get();
  if (!was.exists) return { error: 'request' };
  const v = (await _canon()).videos[videoId];
  if (!v) return { error: 'video' };
  const x = was.data(), first = !x.foundAt;
  await ref.update({ done: true, videoId, ...(first ? { foundAt: FieldValue.serverTimestamp() } : {}) });
  if (!first || !x.uid) return { told: false };
  const url = await pageOf(videoId), title = oneLine(v.title, 120);
  await note(x.uid, { kind: 'found', videoId, text: title, asked: clip(x.text || '', 140), poster: v.poster || null });
  await push([x.uid], { title: FOUND_COPY.title, body: FOUND_COPY.body.replace('{title}', clip(title, 80)), url, icon: ICON, badge: BADGE, tag: 'found_' + id });
  const fan = (await db.collection('fans').doc(x.uid).get()).data() || {};
  await require('./mailer').reply('verse-found', { email: x.email, name: fan.name || x.nick || '', uid: x.uid, title, link: url })
    .catch((e) => console.error('found mail', e.message));
  return { told: true };
}

// a wished-for archive post is in the verse (insta-to-verse calls it after publishing; the 15-minute sweep catches the rest -
// an Instagram video's id in the verse is ig-<media id>). The wish is marked done and everyone who asked hears once.
async function wishFound(ig, vid) {
  ig = String(ig || '');
  const videoId = String(vid || `ig-${ig}`).trim();
  if (!/^\d{5,30}$/.test(ig)) return { error: 'ig' };
  if (!idOk(videoId)) return { error: 'video_id' };
  const v = (await _canon()).videos[videoId];
  if (!v) return { error: 'video' };
  const ref = db.collection('wishes').doc(ig), was = await ref.get();
  if (was.exists && was.data().done) return { told: 0 };
  await ref.set({ ig, done: true, videoId, doneAt: FieldValue.serverTimestamp(), ...(was.exists ? {} : { n: 0, t: FieldValue.serverTimestamp() }) }, { merge: true });
  if (was.data()?.mind) await require('./mind')._mind.updateItem(was.data().mind, { status: 'done', note: `עלה לשלומיוורס: ${SITE}/v/${videoId}` }, 'הארכיון').catch((e) => console.error('wish mind done', e.message));
  const uids = ((await db.collection('wishVoters').doc(ig).get()).data() || {}).uids || [];
  if (!uids.length) return { told: 0 };
  const url = await pageOf(videoId), title = oneLine(v.title, 120);
  const batch = db.batch();
  uids.slice(0, 450).forEach((u) => batch.set(db.collection('fans').doc(u).collection('notes').doc(), { kind: 'found', videoId, text: title, asked: 'מהארכיון', poster: v.poster || null, read: false, t: FieldValue.serverTimestamp() }));
  await batch.commit();
  await push(uids, { title: WISH_COPY.title, body: WISH_COPY.body.replace('{title}', clip(title, 80)), url, icon: ICON, badge: BADGE, tag: 'wish_' + ig });
  for (const u of uids.slice(0, 200)) {
    const [user, fan] = await Promise.all([admin.auth().getUser(u).catch(() => null), db.collection('fans').doc(u).get()]);
    if (!user?.email) continue;
    await require('./mailer').reply('verse-found', { email: user.email, name: fan.data()?.name || fan.data()?.nick || '', uid: u, title, link: url })
      .catch((e) => console.error('wish mail', e.message));
  }
  return { told: uids.length };
}
// a resident asked for an archive post (his ask 2026-11-10: "how will I know?" - "open a task for me on Mind, Mind notifies me"):
// one Mind task per post, waiting for him (Mind buzzes his phone when it turns to waiting); more asks for the same post update
// that task (no second buzz until he has handled it); when the video is in the verse (wishFound) the task is done.
let igList = null, igAt = 0;
async function igPost(ig) {
  if (!igList || Date.now() - igAt > 30 * 60e3) {
    const r = await fetch('https://storage.googleapis.com/shlomiverse-media/insta/list.json').then((x) => x.json()).catch(() => null);
    if (r?.items) { igList = Object.fromEntries(r.items.map((x) => [x.id, x])); igAt = Date.now(); }
  }
  return igList?.[ig] || null;
}
async function wishToMind(ig, uid, note) {
  const { addItem, updateItem } = require('./mind')._mind;
  const [w, fan, post] = await Promise.all([db.collection('wishes').doc(ig).get().then((d) => d.data() || {}), db.collection('fans').doc(uid).get().then((d) => d.data() || {}), igPost(ig)]);
  const who = (typeof fan.nick === 'string' && fan.nick.trim()) || 'תושב/ת', cap = oneLine(String(post?.cap || '').replace(/#[\p{L}\p{N}_]+/gu, ''), 70);
  const day = post?.d ? post.d.split('-').reverse().map(Number).join('.') : '';
  const text = `בקשה מהארכיון: ${cap || 'פוסט ' + (day || ig)}${w.n > 1 ? ` (${w.n} ביקשו)` : ''}`;
  const body = [`${(w.n || 1) === 1 ? 'תושב אחד ביקש' : `${w.n} תושבים ביקשו`} להביא את הפוסט${day ? ` מ-${day}` : ''} לשלומיוורס.`, post?.p ? `הפוסט: https://www.instagram.com/reel/${post.p}/` : (w.permalink ? `הפוסט: ${w.permalink}` : ''),
    `כל הבקשות: https://shlomiverse.com/backstage/#videos`, `להביא אותו: סשן insta-to-verse, ig ${ig} - כשהוא עולה, מי שביקש מקבל הודעה והמשימה נסגרת לבד.`].filter(Boolean).join('\n');
  const said = `${who} ביקש/ה${note ? `: "${oneLine(note, 200)}"` : ''}`;
  if (w.mind) { try { return await updateItem(w.mind, { text, body, status: 'waiting', note: said }, 'הארכיון'); } catch (e) { /* the task was deleted - open a new one */ } }
  const it = await addItem({ text, body, type: 'task', project: 'BoostMind', tags: ['archive'], note: said }, 'הארכיון');
  await db.collection('wishes').doc(ig).set({ mind: it.id }, { merge: true });
  await updateItem(it.id, { status: 'waiting', note: said }, 'הארכיון');   // waiting = his phone buzzes
}

// which video a post is in the verse as: ig-<id> (imported), or a studio video whose catalog record carries the post's link
// (`ig`, the permalink - insta-to-verse writes it, 2026-11-17), matched by the post's shortcode
const igCode = (u) => (String(u || '').match(/instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([\w-]+)/) || [])[1] || '';
let igMap = null, igMapAt = 0;
async function videoOfPost(ig, permalink) {
  if ((await _canon()).videos[`ig-${ig}`]) return `ig-${ig}`;
  let code = igCode(permalink);
  if (!code) { const p = await igPost(ig); code = p?.p || ''; }
  if (!code) return null;
  if (!igMap || Date.now() - igMapAt > 5 * 60e3) {
    const m = {};
    (await db.collection('catalogVideos').select('ig', 'hidden').get()).docs.forEach((x) => { const c = igCode(x.data().ig); if (c && !x.data().hidden) m[c] = x.id; });
    igMap = m; igMapAt = Date.now();
  }
  return igMap[code] || null;
}
async function wishSweep() {
  const open = await db.collection('wishes').where('done', '==', false).select('permalink').get();
  if (open.empty) return;
  igMap = null;   // fresh links every sweep
  for (const d of open.docs) {
    const vid = await videoOfPost(d.id, d.data().permalink).catch(() => null);
    if (vid) console.log('wish found', d.id, vid, JSON.stringify(await wishFound(d.id, vid).catch((e) => ({ error: e.message }))));
  }
}

// ---------- Shlomi's page ----------
const wrongKey = new Map();
let followCache = null;   // how many follow each character (the 'list' op)
// Backstage's pulse (2026-11-20). The ops that only read; any other op that answers OK is a write, stamped in owner/pulse by
// its area (the page's areas: list / plans / chars / chatnotes / events / tz / mail / catalog / stars / seen / wishes)
const OWNER_READS = new Set(['pulse', 'list', 'stats', 'chats', 'meetings', 'stars', 'storyPicks', 'seenMap', 'people', 'hours', 'visits', 'ask', 'costs', 'citizenStats',
  'simStats', 'aboutStats', 'catalogList', 'wishes', 'plans', 'plan', 'charList', 'charNotes', 'charSwapImg', 'charFilters', 'world', 'events', 'chatNotes', 'chatThread', 'chatShareStatus', 'tzList', 'tzReports',
  'tzCast', 'mailState', 'mailLog', 'mailSamples', 'mailBounces', 'mailView', ...require('./customers').READS]);
function pulseArea(op) {
  op = String(op || '');
  if (!op || OWNER_READS.has(op)) return null;
  if (op === 'seen' || op === 'seenItems') return 'seen';
  if (op === 'pushKey' || op === 'pushSub') return null;   // his device's notifications - nothing Backstage shows
  if (op === 'star' || op === 'storyPick') return 'stars';
  if (op === 'catalogHide') return 'catalog';
  if (op === 'wishOpen' || op === 'wishFound') return 'wishes';
  for (const [p, a] of [['plan', 'plans'], ['char', 'chars'], ['event', 'events'], ['chatNote', 'chatnotes'], ['chatMark', 'chatnotes'], ['tz', 'tz'], ['mail', 'mail'], ['customer', 'customers']]) if (op.startsWith(p)) return a;
  return 'list';   // hide, done, found, ideaStatus, ideaReply, announce, autoAnnounce, story, storyEdit
}
// the newest stamp of each thing Backstage shows - what visitors add (requests, comments, ideas, stickers, chats, archive marks),
// what the background jobs do (ציפציפ runs, the mailer, a publish), what sessions write - plus owner/pulse (his own writes)
async function ownerPulse() {
  const top = (col, f = 't') => db.collection(col).orderBy(f, 'desc').limit(1).get()
    .then((s) => { const d = s.docs[0]; if (!d) return '0'; const v = d.get(f); return `${v?.toMillis?.() ?? v ?? 0}:${d.id}`; }).catch(() => 'x');
  const [own, requests, comments, ideas, stickers, stories, chats, chatnotes, charnotes, catalog, greet, plans, tzRuns, tzReports, mail, bounces, wishes] = await Promise.all([
    db.collection('owner').doc('pulse').get().then((d) => d.data() || {}).catch(() => ({})),
    top('requests'), top('comments'), top('ideas'), top('stickers'), top('stories'), top('chat_logs'), top('chatNotes'), top('charNotes'), top('catalogLog'),
    top('greetingVoice'), top('plans', 'updated'), top('tzRuns', 'at'), top('tzReports'), top('mailLog'), top('mailBounces', 'last'), top('wishes', 'last'),
  ]);
  // Syncs meetings grow line by line (their t is when they started): the newest one's lines too, so a meeting going on shows up
  const meet = await db.collection('meetings').orderBy('t', 'desc').limit(1).get()
    .then((q) => { const d = q.docs[0]; if (!d) return '0'; const x = d.data(); return `${x.t?.toMillis?.() || 0}:${d.id}:${(x.log || []).length}:${x.ended ? 1 : 0}`; }).catch(() => 'x');
  const o = (k) => String(own[k] || 0);
  return { t: Date.now(), v: {
    list: [requests, comments, ideas, stickers, stories, o('list')].join('|'),
    chats: chats, meetings: meet, stars: o('stars'), seen: o('seen'),
    chatnotes: [chatnotes, o('chatnotes')].join('|'),
    chars: [charnotes, catalog, greet, o('chars')].join('|'),
    catalog: [catalog, o('catalog')].join('|'),
    plans: [plans, o('plans')].join('|'),
    events: o('events'),
    tz: [tzRuns, tzReports, o('tz')].join('|'),
    mail: [mail, bounces, o('mail')].join('|'),
    wishes: [wishes, o('wishes'), o('list')].join('|'),
  } };
}
// The owner key (22.11: 17 wrong keys, then 29 refused). Wrong keys are counted per address across every instance and restart
// (guard, collection `guard`): 10 wrong in a day locks the address for the rest of that day - checked BEFORE the key, so a locked
// address learns nothing more, not even whether a key was right. Keys are compared as SHA-256 digests in constant time.
const OWNER_FAILS = 10;
const ownerFailKey = (ip) => `ownerkey:ip:${ip}`;
async function ownerLocked(ip) {
  const now = Date.now(), mem = (wrongKey.get(ip) || []).filter((t) => now - t < guard.DAY);
  if (mem.length >= OWNER_FAILS) return true;
  // a look at guard's own count without adding to it (guard.limit's doc: sha256(key)[0:40], t = the times)
  const id = crypto.createHash('sha256').update(ownerFailKey(ip)).digest('hex').slice(0, 40);
  const d = await db.collection('guard').doc(id).get().then((x) => x.data()).catch(() => null);
  return ((d && d.t) || []).filter((t) => now - t < guard.DAY).length >= OWNER_FAILS;
}
// the Drop (/drop/ on his phone, his ask 2026-12-08) holds no owner key - it is signed in with his Google account (studio/owner.js).
// That sign-in opens ONLY these ops: the residents' camera filters (charnotes.js charFilters / charFilter), nothing else
const DROP_OPS = new Set(['charFilters', 'charFilter']);
async function ownerOk(req, res) {
  const auth = req.get('authorization') || '';
  if (DROP_OPS.has(String(req.query.op)) && /^Bearer\s+\S+$/i.test(auth) && auth.length < 4000) {
    try {
      const t = await admin.auth().verifyIdToken(auth.replace(/^Bearer\s+/i, ''), true);
      if (t.email_verified && String(t.email || '').toLowerCase() === TO) return true;
    } catch (e) { /* refused below */ }
    res.status(401).json({ error: 'signin' }); return false;
  }
  if (!auth.startsWith('Key ') || auth.length > 600) { res.status(401).json({ error: 'key' }); return false; }
  const key = auth.slice(4);
  // locally (the emulators only) a test key from .env.local works too, so the page can be tried without his real key
  if (LOCAL && process.env.VERSE_LOCAL_OWNER_KEY) {
    const a = crypto.createHash('sha256').update(key).digest(), b = crypto.createHash('sha256').update(process.env.VERSE_LOCAL_OWNER_KEY).digest();
    if (crypto.timingSafeEqual(a, b)) return true;
  }
  const ip = guard.ip(req);
  if (await ownerLocked(ip)) { res.status(429).json({ error: 'too_many' }); return false; }
  const got = crypto.createHash('sha256').update(key).digest();
  if (!crypto.timingSafeEqual(got, Buffer.from(OWNER_KEY_SHA256, 'hex'))) {
    const now = Date.now();
    wrongKey.set(ip, [...(wrongKey.get(ip) || []).filter((t) => now - t < guard.DAY), now]);
    if (wrongKey.size > 5000) wrongKey.clear();
    await guard.limit(ownerFailKey(ip), OWNER_FAILS, guard.DAY);
    console.warn('verseOwner: wrong key', ip);
    res.status(401).json({ error: 'key' });
    return false;
  }
  return true;
}
// a story's picture or short clip comes as multipart: `file`, and for a clip its cover picture as `poster` (its first
// moment - scripts/stories/video.mjs or /backstage/ make it), shown while it loads, blurred around it and in the push
function parseStory(req) {
  return new Promise((resolve, reject) => {
    const fields = {};
    let file = null, poster = null, tooBig = false;
    const bb = Busboy({ headers: req.headers, defCharset: 'utf8', defParamCharset: 'utf8', limits: { fileSize: 30 * 1024 * 1024, files: 2, fields: 12, fieldSize: 12000 } });
    bb.on('field', (k, v) => { fields[k] = String(v); });
    bb.on('file', (k, stream, info) => {
      const chunks = [];
      stream.on('data', (x) => chunks.push(x));
      stream.on('limit', () => { tooBig = true; });
      stream.on('end', () => { const f = { type: info.mimeType, data: Buffer.concat(chunks) }; if (k === 'poster') poster = f; else file = f; });
    });
    bb.on('error', reject);
    bb.on('close', () => resolve({ fields, file, poster, tooBig }));
    bb.end(req.rawBody);
  });
}
const MEDIA = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/quicktime': 'mov' };
// a story's words as boxes on its 9:16 stage (v2/site/verse/story-art.js draws them; the same names and limits there):
// up to 8, each up to 300 characters; places in % of the stage. Anything else is dropped. null = no / broken boxes field.
// keepClear: the picture's own words and faces, [x1, y1, x2, y2] in % - the viewer keeps the name bar and the button off them
function cleanKeep(raw) {
  if (raw == null || raw === '') return null;
  let list; try { list = JSON.parse(raw); } catch (e) { return null; }
  if (!Array.isArray(list)) return null;
  // stored as {x1, y1, x2, y2} - Firestore keeps no list inside a list
  const n = (v) => Math.round(Math.min(100, Math.max(0, Number(v))) * 10) / 10;
  return list.slice(0, 12).map((a) => (Array.isArray(a) ? a : a && [a.x1, a.y1, a.x2, a.y2])).filter((a) => a && a.length === 4 && a.every((v) => Number.isFinite(Number(v))))
    .map(([x1, y1, x2, y2]) => ({ x1: n(x1), y1: n(y1), x2: n(x2), y2: n(y2) }));
}
const BOX_ST = ['box', 'glass', 'line', 'outline', 'shadow', 'bubble', 'note', 'tag'];
const BOX_F = ['heebo', 'rubik', 'secular', 'suez', 'frank', 'amatic', 'karantina', 'varela'];
const boxColor = (v) => (v === 'char' || /^#[0-9a-f]{3,8}$/i.test(v || '') || /^rgba?\([\d.,\s%]+\)$/.test(v || '') ? String(v) : null);
function cleanBoxes(raw) {
  if (raw == null || raw === '') return null;
  let list; try { list = JSON.parse(raw); } catch (e) { return null; }
  if (!Array.isArray(list)) return null;
  const n = (v, d, lo, hi) => { const x = Number(v); return Number.isFinite(x) ? Math.round(Math.min(hi, Math.max(lo, x)) * 100) / 100 : d; };
  return list.slice(0, 8).map((b) => {
    const t = clip(String(b?.t || '').replace(/\r/g, '').trim(), 300);
    if (!t) return null;
    const o = { t, x: n(b.x, 50, 0, 100), y: n(b.y, 50, 0, 100), w: n(b.w, 80, 10, 100), s: n(b.s, 6, 2, 22), st: BOX_ST.includes(b.st) ? b.st : 'box' };
    if (BOX_F.includes(b.f)) o.f = b.f;
    if (boxColor(b.c)) o.c = boxColor(b.c);
    if (boxColor(b.bg)) o.bg = boxColor(b.bg);
    if (['right', 'center', 'left'].includes(b.al)) o.al = b.al;
    if (b.r != null) o.r = n(b.r, 0, -30, 30);
    if ([400, 700, 800, 900].includes(Number(b.wt))) o.wt = Number(b.wt);
    if (['br', 'bl', 'tr', 'tl', 'none'].includes(b.tail)) o.tail = b.tail;
    return o;
  }).filter(Boolean);
}
// a story's button: an address on the web, a page of this site (/hani-games/...) or a place in the wiki (#/c/hani);
// null = none, false = not a link
const storyLink = (f) => {
  const url = String(f.link || '').trim();
  if (!url) return null;
  if (!/^(https?:\/\/[^\s"'<>]+|\/[^\s"'<>]*|#\/[^\s"'<>]*)$/.test(url) || url.length > 500) return false;
  return { url, label: clip(oneLine(f.linkLabel || '', 40), 40) || 'לפתוח' };
};
const saveFile = async (path, f) => { await admin.storage().bucket(BUCKET).file(path).save(f.data, { contentType: f.type, resumable: false, metadata: { cacheControl: 'public, max-age=31536000' } }); return publicUrl(path); };
async function saveStoryMedia(id, file, poster) {
  const ext = MEDIA[file.type];
  if (!ext) return null;
  const base = `verse/stories/${id}${file.v ? '-' + file.v : ''}`;
  const media = { url: await saveFile(`${base}.${ext}`, file), kind: file.type.startsWith('video/') ? 'video' : 'image' };
  if (media.kind === 'video' && poster?.data.length && POSTER[poster.type]) media.poster = await saveFile(`${base}-poster.${POSTER[poster.type]}`, poster);
  return media;
}
const POSTER = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// a video story is also a video (his rule, 2026-11-05): it joins the latest videos and its character's page, through the
// catalog's one door (publish.js). videoId = a video already in the catalog (the same clip, or another cut of it): the
// story's character joins its cast, nothing new is made; else a new one, story-<id>, with the clip and its cover copied
// next to the other videos and Terra's title from the story's words (or videoTitle). Its followers heard about it from the story - the
// 15-minute video announcement skips it.
// words = what is said in the clip (the story form's "words" field); a clip with nobody speaking says so - every video
// carries its words (his rule 2026-11-22; publish.js refuses a new one without them)
async function storyVideo(storyId, char, media, text, videoId, title, words) {
  const P = require('./publish')._publish, from = admin.storage().bucket(BUCKET), to = admin.storage().bucket(require('./catalog').MEDIA);
  const castWith = (cast) => [...new Set([...(cast || []), ...(idOk(char) && char !== 'verse' ? [char] : [])])];
  const id = /^[a-z0-9][a-z0-9_-]{1,80}$/i.test(videoId || '') ? videoId : `story-${storyId.toLowerCase()}`;
  const was = await db.collection('catalogVideos').doc(id).get();
  if (!was.exists) {
    const path = (u) => { const d = decodeURIComponent(String(u).split('?')[0]); return d.slice(d.indexOf('verse/stories/')); };   // (the live address or the emulator's)
    await from.file(path(media.url)).copy(to.file(`wiki/v/${id}.mp4`));
    if (/\.jpe?g$/i.test(path(media.poster || ''))) await from.file(path(media.poster)).copy(to.file(`wiki/v/${id}.jpg`));
    await db.collection('announced').doc(id).set({ t: FieldValue.serverTimestamp(), story: storyId });
  }
  const r = await P.handle({ op: 'video', id, cast: castWith(was.data()?.cast), source: was.exists ? undefined : 'story',
    ...(was.exists ? {} : { onScreen: text, transcript: String(words || '').trim().slice(0, 20000) || '(בלי דיבור - מוזיקה, והמילים על המסך)', ...(title ? { title: String(title).slice(0, 140) } : {}), ...(media.poster ? { poster: media.poster } : {}) }) });
  if (r.error) throw new Error(r.error + ' ' + (r.detail || ''));
  return { id, title: r.video?.title, cast: r.video?.cast, made: !was.exists };
}

// ---------- a new video: everyone who follows someone in its cast hears about it, once ----------
async function announceVideo(videoId, v, again = false) {
  const flag = db.collection('announced').doc(videoId);
  if ((await flag.get()).exists && !again) return null;
  const { byId } = await _canon();
  // a video whose cast is missing in the data still reaches the right followers: the character named in its id
  // (demokratovich-nechama -> demokratovich, hani-games-promo -> hani), the same fallback the video page uses
  let cast = (v.cast || []).filter(idOk);
  if (!cast.length) cast = Object.keys(byId).filter((id) => videoId === id || videoId.startsWith(id + '-') || videoId.split('-').includes(id)).slice(0, 2);
  const lead = cast[0];
  const fans = await followersOf(cast);
  const title = byId[lead] ? `סרטון חדש מ${byId[lead].name}` : 'סרטון חדש בשלומיוורס';
  await Promise.all(fans.map((uid) => note(uid, { kind: 'video', videoId, char: lead || null, from: byId[lead]?.name || null, text: oneLine(v.title, 120), poster: v.poster || null })));
  const sent = await push(fans, { title, body: oneLine(v.title, 120), url: `/v/${videoId}`, icon: lead ? faceUrl(lead) : ICON, badge: BADGE,
    image: v.poster ? `${SITE}/wiki/${v.poster}` : undefined, tag: 'video_' + videoId });
  await flag.set({ t: FieldValue.serverTimestamp(), fans: fans.length, sent });
  return { fans: fans.length, sent };
}

// Following a character = hearing when they have a new video, whoever added it and however (Sketch Studio's publish,
// the wiki build, by hand). The wiki's own list knows which videos are history (old Instagram reels, `archive`) - those
// never ring. The very first run only writes down what already exists, so launch day doesn't send the whole back
// catalogue. At most 5 a run, so a big import never floods anyone's phone.
const WIKI_DATA = 'https://storage.googleapis.com/shlomiverse-media/wiki/data/wiki.json';
async function wikiVideos() {
  const w = LOCAL ? JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../public/wiki/data/wiki.json'), 'utf8'))
    : await (await fetch(WIKI_DATA, { cache: 'no-store' })).json();
  return (w.videos || []).filter((v) => v && idOk(v.id) && !v.archive);
}
async function autoAnnounce() {
  const videos = await wikiVideos();
  const done = new Set((await db.collection('announced').get()).docs.map((d) => d.id));
  const fresh = videos.filter((v) => !done.has(v.id));
  const meta = db.collection('verseMeta').doc('autoAnnounce');
  if (!(await meta.get()).exists) {
    const batch = db.batch();
    fresh.slice(0, 450).forEach((v) => batch.set(db.collection('announced').doc(v.id), { t: FieldValue.serverTimestamp(), baseline: true }));
    batch.set(meta, { since: FieldValue.serverTimestamp(), baseline: fresh.length });
    await batch.commit();
    return { baseline: fresh.length };
  }
  const out = [];
  for (const v of fresh.slice(0, 5)) out.push({ id: v.id, ...(await announceVideo(v.id, v)) });
  if (out.length) console.log('auto announce', JSON.stringify(out));
  return { announced: out };
}
exports.verseAutoAnnounce = onSchedule({ schedule: 'every 15 minutes', region: REGION, secrets: SECRETS, timeoutSeconds: 120, memory: '512MiB' }, async () => { await autoAnnounce(); await wishSweep().catch((e) => console.error('wish sweep', e.message)); });

// every account (Firebase Auth) with where it came from - the admin page's people and its numbers
async function peopleList() {
  const users = [];
  let next;
  do { const r = await admin.auth().listUsers(1000, next); users.push(...r.users); next = r.pageToken; } while (next && users.length < 50000);
  const [fans, sites, czs] = await Promise.all([db.collection('fans').select('nick', 'official').get(), db.collection('siteUsers').select('sites').get(),
    db.collection('citizens').select('stamped', 'n', 'test').get()]);
  const fan = Object.fromEntries(fans.docs.map((d) => [d.id, d.data()]));
  // citizens (his ask 2026-11-10: "how many citizens already", at the top of אנשים): stamped = they have a passport number; tests don't count
  const cz = Object.fromEntries(czs.docs.filter((d) => !d.data().test).map((d) => [d.id, d.data()]));
  const site = Object.fromEntries(sites.docs.map((d) => [d.id, d.data().sites || []]));
  return users.map((u) => ({ uid: u.uid, email: u.email || null, name: u.displayName || null, photo: u.photoURL || null,
    created: Date.parse(u.metadata.creationTime) || null, last: Date.parse(u.metadata.lastRefreshTime || u.metadata.lastSignInTime) || null,
    // a real account: Google, or an email proved by a code (emailIn - no provider on those, 2026-11-06: Backstage counted
    // only the Google ones, so 5 sign-ups showed as 2); anonymous visitors have neither
    google: u.providerData.length > 0 || (!!u.email && !!u.emailVerified), fan: u.uid in fan, citizen: !!cz[u.uid]?.stamped, czStarted: u.uid in cz && !cz[u.uid].stamped, czN: cz[u.uid]?.n || null, nick: fan[u.uid]?.nick || null, official: !!fan[u.uid]?.official, sites: site[u.uid] || [] }));
}

// the numbers Terra answers from: 90 days of counters (without page routes / search words), every account (no emails -
// those stay here), the conversations per day and character with the latest questions, the community. Israel time.
async function askData(q) {
  const from = dayIL(new Date(Date.now() - 89 * 864e5));
  const hm = (ms) => (ms ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short', hour12: false }).format(new Date(ms)) : null);
  const [d, people, chats, comments, ideas, requests] = await Promise.all([
    db.collection('analytics_days').where('d', '>=', from).orderBy('d').get(),
    peopleList(),
    db.collection('chat_logs').where('t', '>=', Timestamp.fromMillis(Date.now() - 30 * 864e5)).orderBy('t', 'desc').limit(4000).select('t', 'mode', 'q', 'n', 'in', 'c', 's', 'v').get(),
    db.collection('comments').orderBy('t', 'desc').limit(300).select('t', 'videoId', 'char', 'nick').get(),
    db.collection('ideas').orderBy('t', 'desc').limit(100).select('t', 'text', 'votes', 'kind').get(),
    db.collection('requests').orderBy('t', 'desc').limit(200).select('t', 'kind', 'done', 'site').get(),
  ]);
  const days = d.docs.map((x) => {
    const v = x.data(), n = {};
    for (const [k, c] of Object.entries(v.n || {})) if (!/^(view|search|click)\|/.test(k)) n[k] = c;
    return { d: v.d, visitors: v.visitors || 0, new_visitors: v.new_visitors || 0, src: v.src || {}, dev: v.dev || {}, site_views: v.site || {}, n,
      time_on_site: v.time_n ? { visits: v.time_n, total_seconds: v.time_s || 0 } : undefined };
  });
  const perDay = {};
  for (const x of chats.docs) {
    const c = x.data(), day = dayIL(c.t.toDate()), k = `${day}|${c.mode}`;
    perDay[k] = perDay[k] || { day, character: c.mode, messages: 0, signed_in: 0, threads: new Set() };
    perDay[k].messages++; if (c.in) perDay[k].signed_in++; perDay[k].threads.add(c.c || c.s || c.v);
  }
  const pack = {
    now_israel: hm(Date.now()), today: dayIL(),
    notes: 'days[].n = event counts ("event" total, "event|x" by what: chat_message|<character id or guide>, video|<video id>, site|<site id>, game_start|<game>, sign_in|new|back, signin_ask|inapp|browser = the sign-in window opened (inapp = inside Instagram/TikTok/Facebook, where Google sign-in cannot work), tb|<i> = visits by length bucket (upper edges 5,10,20,30,45,60,90,120,180,240,300,420,600,900,1200,1800,2700,3600 s), request|<kind>, follow|<character>...). time_on_site = visits that reported time and their total active seconds (measured since 2026-11-02; average = total_seconds / visits). visitors = unique visitors that day, src = where they came from (by first visit of the day), dev = phone/desktop. people = every account (google = real Google sign-in; fan = joined the Shlomiverse with a name; sites = character sites they sent something from). chats = the chat with the characters (each visitor message = one answer).',
    characters: Object.fromEntries(Object.values((await _canon()).byId || {}).map((c) => [c.id, c.name])),
    days,
    people: people.filter((p) => p.google).map((p) => ({ joined: hm(p.created), last_seen: hm(p.last), name: p.nick || p.name || null, shlomiverse: p.fan, sites: p.sites })),
    chats_per_day: Object.values(perDay).map((x) => ({ day: x.day, character: x.character, messages: x.messages, conversations: x.threads.size, signed_in_messages: x.signed_in })),
    latest_questions: chats.docs.slice(0, 250).map((x) => { const c = x.data(); return { at: hm(c.t.toMillis()), to: c.mode, q: String(c.q || '').slice(0, 140) }; }),
    comments: comments.docs.map((x) => { const c = x.data(); return { at: hm(c.t?.toMillis?.()), video: c.videoId, by_character: c.char || null }; }),
    ideas: ideas.docs.map((x) => { const c = x.data(); return { at: hm(c.t?.toMillis?.()), text: c.text, votes: c.votes || 0, kind: c.kind }; }),
    requests: requests.docs.map((x) => { const c = x.data(); return { at: hm(c.t?.toMillis?.()), kind: c.kind, done: !!c.done, site: c.site || null }; }),
  };
  const r = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { authorization: `Bearer ${siteKey()}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-6.1-terra', reasoning: { effort: 'medium' }, max_output_tokens: 4000, store: false,
      instructions: `You are the data analyst of Shlomi's admin page for שלומיוורס (his comedy universe site: videos, characters people chat with, games, character sites). Answer his question from the DATA only, in Hebrew, short and exact: first one line with the answer and the key number(s), then - only if it helps - a small markdown table (at most 12 rows) or 2-4 short bullet lines. Compute carefully (sum, compare periods, percentages). Dates are Israel time. If the data can't answer it, say exactly what is missing. Never invent numbers. No preamble.`,
      input: [{ role: 'user', content: `DATA:\n${JSON.stringify(pack)}\n\nQUESTION: ${q}` }],
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('ask ' + r.status + ' ' + JSON.stringify(j.error || {}).slice(0, 200));
  const answer = (j.output || []).flatMap((o) => o.content || []).filter((c) => c.type === 'output_text').map((c) => c.text).join('\n').trim();
  console.log('owner ask', q.slice(0, 80), JSON.stringify(j.usage || {}));
  const u = j.usage || {};
  return { answer, cost: (((u.input_tokens || 0) - (u.input_tokens_details?.cached_tokens || 0)) * 2 + (u.input_tokens_details?.cached_tokens || 0) * 0.2 + (u.output_tokens || 0) * 12) / 1e6 };
}

// ציפציפ and החרדות for Backstage's tiles (his ask 2026-11-08): what the residents wrote there (p = a post of their own,
// r = a reply - his official account not counted), the stamps they gave, and the articles that went up - times only
async function tzSince(from) {
  const [posts, stamps, arts] = await Promise.all([
    db.collection('tzPosts').where('t', '>=', from).select('fan', 'by', 'parent', 'status', 't').get(),
    db.collection('tzStamps').where('t', '>=', from).select('t').get(),
    db.collection('tzArticles').where('t', '>=', from).select('status', 't').get(),
  ]);
  const ms = (t) => (t && t.toMillis ? t.toMillis() : 0);
  return {
    acts: posts.docs.map((x) => x.data()).filter((x) => !x.by && x.fan && !x.fan.official && x.status !== 'draft').map((x) => [ms(x.t), x.parent ? 'r' : 'p']),
    stamps: stamps.docs.map((x) => ms(x.data().t)).filter(Boolean),
    articles: arts.docs.map((x) => x.data()).filter((x) => x.status === 'live').map((x) => ms(x.t)),
  };
}
// (each secret once - costs.js and tz.js both read VERSE_ANTHROPIC_KEY; Cloud Run refuses a duplicate)
exports.verseOwner = onRequest({ region: REGION, secrets: LOCAL ? [] : [...new Map([...SECRETS, ...require('./costs').SECRETS, ...require('./tz').SECRETS.filter((x) => x.name !== 'VERSE_VAPID_PRIVATE')].map((x) => [x.name, x])).values()], cors: CORS, maxInstances: 1, memory: '512MiB', timeoutSeconds: 300 }, async (req, res) => {   // 300: ח24's desk (tzDesk) writes + paints ~6 articles
  if (!(await ownerOk(req, res))) return;
  const op = req.query.op;
  const b = req.body || {};
  // every write he (or a session with the owner key) makes here is stamped in owner/pulse, by area, before the answer goes
  // out - so Backstage on his other devices sees it on its next pulse (2026-11-20: "updating from the server, not patch on patch")
  const area = pulseArea(op);
  if (area) { const json = res.json.bind(res); res.json = (x) => (res.statusCode < 400 ? db.collection('owner').doc('pulse').set({ [area]: Date.now() }, { merge: true }).catch((e) => console.error('pulse bump', e.message)).then(() => json(x)) : json(x)); }
  try {
    // what changed, cheaply (Backstage asks every ~20 s while it is on screen): the newest stamp of each area - a handful of
    // one-document reads + owner/pulse. The page re-reads only the areas whose stamp moved and patches them in place.
    if (op === 'pulse') return res.json(await ownerPulse());
    // the mails: what we send, what was sent, the switch (mailer.js)
    if (String(op).startsWith('mail')) { const r = await require('./mailer').owner(op, b); if (r) return res.json(r); }
    // what he already looked at (פניות / רעיונות / תוכן / תוכניות), kept here so his phone, his computer and the home-screen
    // app agree - it was per device, so a mark he had cleared came back on the other one (his note, 2026-11-06)
    if (op === 'seen') {
      const k = String(b.k || '');
      // a plan counts as read once he opened its latest version: 'plan:<id>' keeps the version he saw (his ask, 2026-11-07)
      if (/^plan:[\w-]{1,80}$/.test(k)) { await db.collection('owner').doc('seen').set({ [k]: Math.max(1, Math.floor(Number(b.v) || 1)) }, { merge: true }); return res.json({ ok: true }); }
      // a character he opened in דמויות: what changed in it after this stops being marked new (charnotes.js)
      if (/^char:[a-z0-9-]{1,60}$/.test(k)) { await db.collection('owner').doc('seen').set({ [k]: Date.now() }, { merge: true }); return res.json({ ok: true }); }
      if (!['requests', 'ideas', 'content', 'plans', 'videos'].includes(k)) return res.status(400).json({ error: 'k' });
      await db.collection('owner').doc('seen').set({ [k]: Date.now() }, { merge: true });
      return res.json({ ok: true });
    }
    // plans: briefs + mockups he approves and comments on (plans.js)
    // הוצאות: the AI spend per area, asked from OpenAI / ElevenLabs (costs.js)
    if (op === 'costs') return res.json(await require('./costs').owner(op, b));
    if (op === 'citizenStats') return res.status(200).json(await require('./citizen').owner(op, b));   // the citizenship journey (citizen.js)
    if (op === 'simStats') { const r = await require('./sim').owner(op, b); return res.status(200).json(r); }   // the simulation test's funnel (sim.js)
    if (String(op).startsWith('tz')) return res.json(await require('./tz').owner(op, b));   // Backstage → ציפציפ: the drafts, reports, cast, switches (tz.js)
    if (op === 'aboutStats') return res.status(200).json(await require('./about').stats());   // "מה למדנו" - the residents' profiles (about.js)
    if (String(op).startsWith('plan')) { const r = await require('./plans').owner(op, b); if (r) return res.status(r.error ? 400 : 200).json(r); }
    // לקוחות: the brands he makes videos for - their agreement, payments, briefs (customers.js; the MCP reads the same records)
    if (String(op).startsWith('customer')) { const r = await require('./customers').owner(op, b); if (r) return res.status(r.error ? (r.error === 'missing' ? 404 : 400) : 200).json(r); }
    // העולם האמיתי: what the chat knows of the real world - Israel now + the news, its switch, his corrections (worldstate.js)
    if (String(op).startsWith('world')) { const r = await require('./worldstate').owner(op, b); if (r) return res.status(r.error ? 400 : 200).json(r); }
    // דמויות: every character + his notes on any part of them, an ongoing tool (charnotes.js)
    if (String(op).startsWith('char')) { const r = await require('./charnotes').owner(op, b); if (r) return res.status(r.error ? 400 : 200).json(r); }
    // אירועים: the dated list of what happened (a release, a mail to everyone, a new game) the stats are read against (siteevents.js)
    if (String(op).startsWith('event')) { const r = await require('./siteevents').owner(op, b); if (r) return res.status(r.error ? (r.error === 'event' ? 404 : 400) : 200).json(r); }
    // שיחות: his comments on conversations (chatnotes.js)
    if (/^(chatNote|chatThread|chatMark)/.test(String(op))) { const r = await require('./chatnotes').owner(op, b); if (r) return res.status(r.error ? 400 : 200).json(r); }
    if (/^(chatShare|chatUnshare)/.test(String(op))) { const r = await require('./chatshare').owner(op, b); if (r) return res.status(r.error ? 400 : 200).json(r); }   // a conversation shared outside: shlomiverse.com/talk/<token> (chatshare.js)
    // only the marks of what he already saw (owner/seen) - the tabs that need nothing else from 'list' (דמויות, תוכניות)
    if (op === 'seenMap') { const [d, i] = await Promise.all([db.collection('owner').doc('seen').get(), db.collection('owner').doc('seenItems').get()]); return res.json({ seen: d.exists ? d.data() : {}, seenItems: i.exists ? i.data() : null }); }
    // each request / comment he really had on his screen, on any device (his ask 2026-11-30) - owner/seenItems: base = everything up
    // to that moment was seen ("ראיתי הכול"), and one mark per item since
    if (op === 'seenItems') {
      const k = String(b.k || '');
      if (!['requests', 'comments'].includes(k)) return res.status(400).json({ error: 'k' });
      const base = Math.min(Date.now(), Math.floor(Number(b.base) || 0)), ids = (Array.isArray(b.ids) ? b.ids : []).filter((x) => idOk(x)).slice(0, 200);
      if (!base && !ids.length) return res.status(400).json({ error: 'ids' });
      await db.collection('owner').doc('seenItems').set({ ...(base ? { base: { [k]: base } } : {}), ...(ids.length ? { [k]: Object.fromEntries(ids.map((x) => [x, Date.now()])) } : {}) }, { merge: true });
      return res.json({ ok: true });
    }
    // his devices that get a notification on every comment (the button in Backstage; verseOnComment sends)
    if (op === 'pushKey') return res.json({ vapid: vapidPublic() });
    if (op === 'pushSub') {
      const sub = b.sub, kOk = (v) => typeof v === 'string' && /^[\w+/=-]{10,200}$/.test(v);
      if (!sub || !pushEndpointOk(sub.endpoint) || !kOk(sub.keys?.p256dh) || !kOk(sub.keys?.auth)) return res.status(400).json({ error: 'sub' });
      await db.collection('ownerPush').doc(crypto.createHash('sha256').update(sub.endpoint).digest('hex').slice(0, 40))
        .set({ sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, t: FieldValue.serverTimestamp() });
      return res.json({ ok: true });
    }
    if (op === 'list') {
      const week = Timestamp.fromMillis(Date.now() - 7 * 864e5);
      const [comments, stickers, requests, stories, announced, fans, ideas, fansWeek, auto, seen, wishes, openReq, seenItems] = await Promise.all([
        db.collection('comments').orderBy('t', 'desc').limit(300).get(),   // 300: the residents' own answers are among them and pushed people's out
        db.collection('stickers').where('status', '==', 'live').orderBy('t', 'desc').limit(60).get(),
        db.collection('requests').orderBy('t', 'desc').limit(60).get(),
        db.collection('stories').orderBy('t', 'desc').limit(60).get(),
        db.collection('announced').get(),
        db.collection('fans').count().get(),
        db.collection('ideas').orderBy('t', 'desc').limit(120).get(),
        db.collection('fans').where('created', '>=', week).count().get(),
        db.collection('verseMeta').doc('autoAnnounce').get(),
        db.collection('owner').doc('seen').get(),
        db.collection('wishes').where('done', '==', false).select('n', 'last').get(),   // archive marks - the menu's number on סרטונים
        db.collection('requests').where('done', '==', false).get(),   // every open one, also past the newest 60 (a greeting asked long ahead)
        db.collection('owner').doc('seenItems').get(),
      ]);
      // how many follow each character (the new story window says how many a story reaches)
      // (kept 10 minutes - Backstage asks every minute since it refreshes by itself, and this reads every resident)
      if (!followCache || Date.now() - followCache.at > 10 * 60e3) {
        const f = {};
        (await db.collection('fans').select('follows').get()).docs.forEach((d) => (d.data().follows || []).forEach((c) => { f[c] = (f[c] || 0) + 1; }));
        followCache = { at: Date.now(), f };
      }
      const followers = followCache.f;
      const rows = (s) => s.docs.map((d) => ({ id: d.id, ...d.data(), t: d.data().t?.toMillis?.() || null }));
      return res.json({ comments: rows(comments), stickers: rows(stickers), requests: [...new Map([...rows(requests), ...rows(openReq)].map((r) => [r.id, r])).values()], stories: rows(stories),
        announced: Object.fromEntries(announced.docs.map((d) => [d.id, d.data().t?.toMillis?.() || 1])), fans: fans.data().count, ideas: rows(ideas),
        fansWeek: fansWeek.data().count, autoSince: auto.exists ? auto.data().since?.toMillis?.() || null : null, followers, seen: seen.exists ? seen.data() : {}, seenItems: seenItems.exists ? seenItems.data() : null,
        wishes: wishes.docs.map((d) => ({ ig: d.id, n: d.data().n || 0, last: d.data().last?.toMillis?.() || null })).filter((w) => w.n > 0) });
    }
    // everyone with an account (his ask, 2026-11-01): the verse's fans and whoever signed in on a character's site to
    // send something - from Firebase Auth itself, so nobody is missing, with where they came from
    if (op === 'people') return res.json({ people: await peopleList() });
    // ---------- his one admin page (2026-11-01: Backstage + the stats page, "a really admin, super powerful tool") ----------
    // the per-day counters (analytics.js) for the range and the one before it (the trend), the newest events, every account
    // the per-hour counters of a few days (Backstage's "since the event": the release day from its hour, against the same
    // hours of the week before) - only the counters the overview shows, at most 60 days
    if (op === 'hours') {
      const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
      if (!ok(b.from) || !ok(b.to) || b.from > b.to || Date.parse(b.to) - Date.parse(b.from) > 60 * 864e5) return res.status(400).json({ error: 'days' });
      const KEYS = ['visitors', 'new_visitors', 'chat_message', 'chat_open', 'video', 'download', 'view', 'game_start', 'sign_in', 'comment', 'site'];
      const q = await db.collection('analytics_days').where('d', '>=', b.from).where('d', '<=', b.to).get();
      const hours = {};
      for (const x of q.docs) { const { d, h = {} } = x.data(); hours[d] = Object.fromEntries(KEYS.filter((k) => h[k]).map((k) => [k, h[k]])); }
      return res.json({ hours });
    }
    // each visit's length with the moment it started (the "time" events, analytics.js) - "since the event" cuts time on site at
    // the event's minute; the day docs only hold whole-day sums. wins = up to 3 [fromMs, toMs], 20 days at most together
    if (op === 'visits') {
      const wins = (Array.isArray(b.wins) ? b.wins : []).slice(0, 3).map(([a, z]) => [+a, +z]).filter(([a, z]) => a > 0 && z > a);
      if (!wins.length || wins.reduce((s, [a, z]) => s + z - a, 0) > 20 * 864e5) return res.status(400).json({ error: 'wins' });
      const by = new Map();
      for (const [a, z] of wins) {
        const q = await db.collection('analytics_events').where('t', '>=', new Date(a)).where('t', '<', new Date(z)).select('e', 't', 's', 'x', 'm').get();
        for (const x of q.docs) {
          const e = x.data(); if (e.e !== 'time' || !e.s) continue;
          const tot = Math.max(0, parseInt(String(e.x || '').split(':')[0], 10) || 0), at = e.t.toMillis(), v = by.get(e.s);
          const start = at - tot * 1000;    // the beacon goes when the visit ends (or the tab hides); its total runs from the start
          if (!v) by.set(e.s, [start, tot, e.m ? 1 : 0]); else { v[0] = Math.min(v[0], start); v[1] = Math.max(v[1], tot); }
        }
      }
      return res.json({ visits: [...by.values()] });
    }
    if (op === 'stats') {
      const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 180);
      const from = dayIL(new Date(Date.now() - Math.max(2 * days - 1, 84) * 864e5));   // the forecast learns from 12 weeks
      const [d, ev, people, cz, tz] = await Promise.all([
        db.collection('analytics_days').where('d', '>=', from).orderBy('d').get(),
        db.collection('analytics_events').orderBy('t', 'desc').limit(400).get(),
        peopleList(),
        db.collection('citizens').select('created', 'stamped', 'own', 'test').get(),
        tzSince(Timestamp.fromMillis(Date.now() - days * 2 * 864e5)),
      ]);
      // Syncs' AI spend per Israel day (meeting-fn.js syncsCost - the home's AI cost tile adds it to the chat's)
      const syncs = {};
      await db.collection('syncsCost').where('dIL', '>=', from).get().then((q) => q.docs.forEach((x) => { const c = x.data(); syncs[c.dIL] = (syncs[c.dIL] || 0) + (c.usd || 0); })).catch((e) => console.error('syncsCost', e.message));
      // the chat's REAL AI spend per Israel day (his ask 2026-12-11: "$2 for 10 messages?" - the tile multiplied the wiki chat's
      // counter by averages and added שמועס's browser-side sends): every answer's own cost from chat_logs + the visitor messages
      // it answered (a family member chiming in = nx, no new message). His own chats are never kept in chat_logs.
      const chat = {}, priceU = (u) => (((u[0] || 0) - (u[1] || 0)) * 2 + (u[1] || 0) * 0.2 + (u[2] || 0) * 12) / 1e6;
      await db.collection('chat_logs').where('t', '>=', Timestamp.fromMillis(Date.now() - (days + 1) * 864e5)).select('t', 'usd', 'u', 'sh', 'nx').get().then((q) => q.docs.forEach((x) => {
        const c = x.data(); if (!c.t || !c.t.toDate) return;
        const usd = typeof c.usd === 'number' ? c.usd : Array.isArray(c.u) ? priceU(c.u) : 0, o = chat[dayIL(c.t.toDate())] ||= { usd: 0, n: 0, sh: 0, shn: 0 };
        if (c.sh) { o.sh += usd; if (!c.nx) o.shn += 1; } else { o.usd += usd; o.n += 1; }
      })).catch((e) => console.error('chat cost', e.message));
      // how today will end (forecast.js): learned from the per-hour counters of every day it has, fresh on each load
      const all = d.docs.map((x) => x.data());
      let forecast = null;
      try { forecast = require('./forecast').forecast({ days: all, joined: people.filter((p) => p.google && p.created).map((p) => p.created) }); } catch (e) { console.error('forecast', e.message); }
      // the citizenship journey (his ask 2026-11-08: "how many turn to citizens today"): when each resident set out for a
      // passport (s) and when they got their number (c) - the page counts them per day like the sign-ups
      const ms = (t) => (t && t.toMillis ? t.toMillis() : null);
      const journey = cz.docs.map((x) => x.data()).filter((x) => !x.own && !x.test).map((x) => ({ s: ms(x.created), c: ms(x.stamped) }));
      return res.json({ days: all.map(({ h, ...x }) => x), people, forecast, journey, tz, syncs, chat,
        events: ev.docs.map((x) => { const e = x.data(); delete e.exp; return { ...e, t: e.t.toMillis() }; }) });
    }
    // the conversations (wiki.js keeps them): a time range (from / to in ms), or everything one account said (uid)
    if (op === 'chats') {
      const snap = req.query.uid
        ? await db.collection('chat_logs').where('uid', '==', String(req.query.uid)).limit(500).get()
        : await db.collection('chat_logs').where('t', '>=', Timestamp.fromMillis(+req.query.from || Date.now() - 864e5))
          .where('t', '<', Timestamp.fromMillis(+req.query.to || Date.now() + 6e4)).orderBy('t', 'desc').limit(3000).get();
      return res.json({ chats: snap.docs.map((x) => { const c = x.data(); delete c.exp; return { id: x.id, ...c, t: c.t.toMillis() }; }) });
    }
    // Syncs meetings, listed with the conversations (his ask 2026-11-20: "eventually it's just a conversation"): the same time range,
    // or one account's (uid). Each is a conversation 'm:<id>' in שיחות (chatnotes.js meetingOut). The recorded demo is not one.
    if (op === 'meetings') {
      const M = db.collection('meetings'), cn = require('./chatnotes');
      const snap = req.query.uid ? await M.where('uid', '==', String(req.query.uid)).limit(200).get()
        : await M.where('t', '>=', Timestamp.fromMillis(+req.query.from || Date.now() - 864e5)).where('t', '<', Timestamp.fromMillis(+req.query.to || Date.now() + 6e4)).orderBy('t', 'desc').limit(300).get();
      // his own meetings stay out (his ask 2026-11-21: "I don't need to see my own conversations"), and so do the marketing
      // sessions' previews (uid 'preview' - "צוות השיווק", internal tests, not visitors)
      return res.json({ meetings: snap.docs.filter((d) => d.id !== 'demo' && !['demo', 'preview'].includes(d.data().uid) && !HIM_UIDS.has(d.data().uid)).map(cn.meetingOut) });
    }
    // conversations he starred (the funny ones) - one list in owner/chatStars, by thread key (session|character)
    if (op === 'stars') return res.json({ stars: ((await db.collection('owner').doc('chatStars').get()).data() || {}).keys || [] });
    if (op === 'star') {
      const k = String(b.key || '').slice(0, 80);
      if (!k) return res.status(400).json({ error: 'key' });
      await db.collection('owner').doc('chatStars').set({ keys: b.on === false ? FieldValue.arrayRemove(k) : FieldValue.arrayUnion(k) }, { merge: true });
      if (b.on !== false) await require('./chatnotes').keepMeeting(k).catch((e) => console.error('keep meeting', e.message));   // a Syncs meeting: kept a year
      return res.json({ ok: true });
    }
    // "לסטורי" (his ask, 2026-11-20): conversations he marks to become a chat story. The marked thread's exchanges are
    // COPIED into storyPicks/<key> (chat_logs expire), so any session finds them later: scripts/stories/chat-find.cjs --picked
    // (the chat-story skill). done = a session made the story from it.
    if (op === 'storyPicks') {
      const snap = await db.collection('storyPicks').get();
      return res.json({ picks: snap.docs.map((d) => { const x = d.data(); return { key: x.key, mode: x.mode, kind: x.kind || 'chat', done: !!x.done, t: x.t, n: x.meeting ? (x.meeting.log || []).length : (x.msgs || []).length }; }) });
    }
    if (op === 'storyPick') {
      const k = String(b.key || '').slice(0, 80);
      if (!k) return res.status(400).json({ error: 'key' });
      const ref = db.collection('storyPicks').doc(encodeURIComponent(k));
      if (b.on === false) { await ref.delete(); return res.json({ ok: true }); }
      // a Syncs meeting (key 'm:<id>'): the whole meeting is copied - who was in it, the visitor, every line, the wrap-up (kind 'meeting')
      const cn = require('./chatnotes');
      if (cn.meetIdOf(k)) {
        const m = await cn.meetingGet(cn.meetIdOf(k));
        if (!m || !m.log.some((l) => l.text)) return res.status(400).json({ error: 'empty' });
        delete m.uid;
        await ref.set({ key: k, mode: 'syncs', kind: 'meeting', meeting: m, msgs: [], t: Date.now(), done: false });
        await cn.keepMeeting(k).catch(() => {});
        return res.json({ ok: true, n: m.log.length });
      }
      const ids = (Array.isArray(b.ids) ? b.ids : []).map((x) => String(x).slice(0, 60)).filter(Boolean).slice(0, 80);
      const docs = ids.length ? await db.getAll(...ids.map((id) => db.collection('chat_logs').doc(id))) : [];
      const msgs = docs.filter((d) => d.exists).map((d) => { const x = d.data(); return { t: x.t.toMillis(), q: x.q || '', a: x.a || '' }; }).sort((x, y) => x.t - y.t);
      if (!msgs.length) return res.status(400).json({ error: 'empty' });
      await ref.set({ key: k, mode: String(b.mode || '').slice(0, 40), msgs, t: Date.now(), done: false });
      return res.json({ ok: true, n: msgs.length });
    }
    // "שאלו את הנתונים": a question in plain words, answered by Terra from a compact pack of the real numbers
    if (op === 'ask') {
      const q = String(b.q || '').trim().slice(0, 600);
      if (!q) return res.status(400).json({ error: 'q' });
      return res.json(await askData(q));
    }
    if (op === 'hide') {
      const col = b.kind === 'sticker' ? 'stickers' : b.kind === 'story' ? 'stories' : b.kind === 'idea' ? 'ideas' : 'comments';
      if (!idOk(b.id)) return res.status(400).json({ error: 'id' });
      await db.collection(col).doc(b.id).update({ hidden: b.hidden !== false, ...(b.hidden !== false ? { removedBy: 'owner' } : {}) });
      // a story's own video (story-<id>, made from its clip) goes and comes back with it; a video it only joined stays
      if (col === 'stories') {
        const vid = (await db.collection('stories').doc(b.id).get()).data()?.video;
        if (vid && vid === `story-${b.id.toLowerCase()}`) await require('./publish')._publish.handle({ op: 'hide', id: vid, hidden: b.hidden !== false }).catch((e) => console.error('story video hide', vid, e.message));
      }
      return res.json({ ok: true });
    }
    // an idea's way (his ask, 2026-11-05): liked -> making -> live (with its video); each step tells the writer once - the
    // bell, a push and a mail (mailer.ideaMail: Shabbat and night wait, a stopped mail never goes) - and 'live' also tells
    // everyone who voted for it (bell + push). 'new' takes the mark off and tells nobody.
    // the video catalog (catalog.js / publish.js): every video, hidden ones too, and hide / show - the only way one leaves
    if (op === 'catalogList') {
      const q = await db.collection('catalogVideos').select('title', 'hidden', 'date', 'poster', 'archive', 'cast', 'url').get();
      return res.json({ videos: q.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.date).localeCompare(String(a.date))) });
    }
    if (op === 'catalogHide') return res.json(await require('./publish')._publish.handle({ op: 'hide', id: b.id, hidden: b.hidden !== false }));
    // the Shlomiverse answers an idea (his ask, 2026-11-05: "I want to comment from there"): shown under it on the wall,
    // the writer gets a bell note and a push; an empty text takes the answer off (and tells nobody)
    if (op === 'ideaReply') {
      if (!idOk(b.id)) return res.status(400).json({ error: 'id' });
      const ref = db.collection('ideas').doc(b.id), was = await ref.get();
      if (!was.exists) return res.status(404).json({ error: 'idea' });
      const x = was.data(), text = clip(String(b.text || '').trim(), 600);
      await ref.update({ reply: text ? { text, t: FieldValue.serverTimestamp() } : FieldValue.delete() });
      if (text && x.uid && !x.official) {
        await db.collection('fans').doc(x.uid).collection('notes').add({ kind: 'idea', status: 'reply', ideaId: b.id, text: text.slice(0, 140), read: false, t: FieldValue.serverTimestamp() });
        await push([x.uid], { title: IDEA_COPY.reply.title, body: clip(text, 120), url: `/community?idea=${b.id}`, icon: ICON, badge: BADGE, tag: 'idea_reply_' + b.id });
      }
      return res.json({ ok: true, told: !!(text && x.uid && !x.official) });
    }
    if (op === 'ideaStatus') {
      if (!idOk(b.id) || ![...IDEA_STEPS, 'new'].includes(b.status)) return res.status(400).json({ error: 'id' });
      const r = await ideaStep(b.id, b.status, b.videoId);
      return r.error ? res.status(r.error === 'idea' ? 404 : 400).json(r) : res.json({ ok: true, ...r });
    }
    if (op === 'done') {
      if (!idOk(b.id)) return res.status(400).json({ error: 'id' });
      await db.collection('requests').doc(b.id).update({ done: b.done !== false });
      return res.json({ ok: true });
    }
    if (op === 'found') {
      const r = await requestFound(b.id, b.videoId);
      return r.error ? res.status(r.error === 'request' || r.error === 'video' ? 404 : 400).json(r) : res.json({ ok: true, ...r });
    }
    // the archive's wishes (insta-to-verse reads them to know what to bring): open ones by how many asked, then the oldest;
    // {done: true} = the ones already brought
    if (op === 'wishes') {
      const q = await db.collection('wishes').where('done', '==', b.done === true).get();
      const ms = (t) => t?.toMillis?.() || null;
      const rows = q.docs.map((x) => { const w = x.data(); return { ...w, t: ms(w.t), last: ms(w.last), doneAt: ms(w.doneAt) }; }).filter((w) => w.done || w.n > 0)
        .sort((a, c) => (c.n || 0) - (a.n || 0) || (a.t || 0) - (c.t || 0));
      // what the residents wrote with their ask (the first 80 wishes - the ones he'll look at)
      await Promise.all(rows.slice(0, 80).map(async (w) => { w.notes = (await db.collection('wishes').doc(w.ig).collection('notes').orderBy('t', 'desc').limit(20).get()).docs.map((x) => ({ ...x.data(), t: ms(x.data().t) })); }));
      // who asked (his ask 2026-11-17: "I want to see who requests it") - Backstage only; the archive page never shows names
      await Promise.all(rows.slice(0, 80).filter((w) => !w.done).map(async (w) => {
        const uids = (((await db.collection('wishVoters').doc(w.ig).get()).data() || {}).uids || []).slice(0, 20);
        w.who = await Promise.all(uids.map(async (u) => { const [f, a] = await Promise.all([db.collection('fans').doc(u).get().then((x) => x.data() || {}), admin.auth().getUser(u).catch(() => null)]);
          return { uid: u, nick: f.nick || a?.displayName || '', email: a?.email || '' }; }));
      }));
      return res.json({ open: ((await db.collection('verseMeta').doc('archive').get()).data() || {}).open === true, wishes: rows });
    }
    if (op === 'wishFound') {
      const r = await wishFound(b.ig, b.videoId);
      return r.error ? res.status(r.error === 'video' ? 404 : 400).json(r) : res.json({ ok: true, ...r });
    }
    // the switch that opens the archive's marks to everyone signed in (closed = his account only)
    if (op === 'wishOpen') { await db.collection('verseMeta').doc('archive').set({ open: b.open === true }, { merge: true }); return res.json({ ok: true, open: b.open === true }); }
    // a new video is up: everyone who follows someone in its cast hears about it, once
    if (op === 'announce') {
      if (!idOk(b.videoId)) return res.status(400).json({ error: 'video' });
      const v = b.video && typeof b.video === 'object' ? b.video : (await _canon()).videos[b.videoId];
      if (!v) return res.status(404).json({ error: 'video' });
      const r = await announceVideo(b.videoId, v, !!b.again);
      if (!r) return res.status(409).json({ error: 'already' });
      return res.json({ ok: true, ...r });
    }
    // the automatic check by hand (the schedule runs it every 15 minutes)
    if (op === 'autoAnnounce') return res.json(await autoAnnounce());
    // a character's story, written by Shlomi: a line, maybe a picture or a short clip, maybe a button with a link (a new
    // game, a video, a site); followers hear about it - or, with everyone=yes, every account (big news only, his call)
    if (op === 'story') {
      const { fields: f, file, poster, tooBig } = await parseStory(req);
      if (!idOk(f.char)) return res.status(400).json({ error: 'char' });
      if (tooBig) return res.status(400).json({ error: 'file_size' });
      // text = the line in the bell and the push (and the words, for a story from before its boxes); boxes = the words
      // as the story shows them (story-art.js)
      const text = clip(String(f.text || '').trim(), 600);
      const boxes = cleanBoxes(f.boxes);
      if (!text && !file && !boxes?.length) return res.status(400).json({ error: 'empty' });
      const link = storyLink(f);
      if (link === false) return res.status(400).json({ error: 'link' });
      const ref = db.collection('stories').doc();
      let media = null;
      if (file && file.data.length) {
        media = await saveStoryMedia(ref.id, file, poster);
        if (!media) return res.status(400).json({ error: 'file_type' });
      }
      const { byId } = await _canon();
      // 'verse' = the Shlomiverse itself (his official account): its name and logo, and nobody follows it, so its
      // notification goes to everyone
      const isVerse = f.char === 'verse';
      const name = isVerse ? OFFICIAL.nick : byId[f.char]?.name || f.char;
      const everyone = f.everyone === 'yes' || (isVerse && f.notify !== 'no');
      const keepClear = cleanKeep(f.keepClear);
      await ref.set({ char: f.char, text: text || (boxes || []).map((b) => b.t).join(' ').slice(0, 600), ...(boxes ? { boxes } : {}), ...(keepClear ? { keepClear } : {}), media, link, everyone, hidden: false, t: FieldValue.serverTimestamp() });
      // a clip = a video too: the latest videos and the character's page (toVideos=no keeps it a story only)
      let video = null;
      if (media?.kind === 'video' && f.toVideos !== 'no') {
        video = await storyVideo(ref.id, f.char, media, text || (boxes || []).map((x) => x.t).join(' '), f.videoId, f.videoTitle, f.words).catch((e) => { console.error('storyVideo', ref.id, e.message); return { error: e.message }; });
        if (video.id) await ref.update({ video: video.id });
      }
      let fans = [], sent = 0;
      if (f.notify !== 'no' || everyone) {
        fans = everyone ? (await db.collection('fans').select().get()).docs.map((d) => d.id) : await followersOf([f.char]);
        const n = { kind: 'story', storyId: ref.id, char: f.char, from: name, text: text.slice(0, 140), read: false, t: FieldValue.serverTimestamp() };
        for (let i = 0; i < fans.length; i += 400) {   // the bell, in batches (every account can be thousands)
          const batch = db.batch();
          fans.slice(i, i + 400).forEach((uid) => batch.set(db.collection('fans').doc(uid).collection('notes').doc(), n));
          await batch.commit();
        }
        sent = await push(fans, { title: `סטורי חדש מ${name}`, body: text.slice(0, 140) || name, url: `/story/${f.char}`, icon: isVerse ? ICON : faceUrl(f.char), badge: BADGE,
          image: media?.kind === 'image' ? media.url : media?.poster, tag: 'story_' + f.char });
        await ref.update({ reach: fans.length, pushes: sent });
      }
      return res.json({ ok: true, id: ref.id, fans: fans.length, sent, everyone, video });
    }
    // fixing a story that is already up - its words / boxes, its button, its picture - without telling anyone again
    // (fields: id, then only what changes: boxes (JSON; '[]' = no words on it), text, link + linkLabel or noLink=yes, file,
// poster - a clip's cover, with its file or alone)
    if (op === 'storyEdit') {
      const { fields: f, file, poster, tooBig } = await parseStory(req);
      if (tooBig) return res.status(400).json({ error: 'file_size' });
      if (!/^[A-Za-z0-9]{10,40}$/.test(f.id || '')) return res.status(400).json({ error: 'story' });
      const ref = db.collection('stories').doc(f.id);
      const was = await ref.get();
      if (!was.exists) return res.status(404).json({ error: 'story' });
      const up = {};
      if (f.boxes != null) { const b = cleanBoxes(f.boxes); if (!b) return res.status(400).json({ error: 'boxes' }); up.boxes = b; }
      if (f.text != null) up.text = clip(String(f.text).trim(), 600);
      if (f.keepClear != null) { const k = cleanKeep(f.keepClear); if (!k) return res.status(400).json({ error: 'keepClear' }); up.keepClear = k; }
      if (f.noLink === 'yes') up.link = null;
      else if (f.link != null) { const l = storyLink(f); if (l === false) return res.status(400).json({ error: 'link' }); up.link = l; }
      if (file && file.data.length) {
        const media = await saveStoryMedia(ref.id, { ...file, v: Date.now().toString(36) }, poster);
        if (!media) return res.status(400).json({ error: 'file_type' });
        up.media = media;
      } else if (poster?.data.length && was.data().media?.kind === 'video' && POSTER[poster.type]) {   // a new cover for the clip that is up
        up.media = { ...was.data().media, poster: await saveFile(`verse/stories/${ref.id}-${Date.now().toString(36)}-poster.${POSTER[poster.type]}`, poster) };
      }
      if (!Object.keys(up).length) return res.status(400).json({ error: 'empty' });
      await ref.update({ ...up, edited: FieldValue.serverTimestamp() });
      return res.json({ ok: true, id: ref.id, changed: Object.keys(up) });
    }
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    console.error('verseOwner', op, e);
    return res.status(500).json({ error: 'server', message: e.message });
  }
});

// for scripts/tests: the archive wishes without the callable wrapper
exports._wish = { wish: (uid, d, auth) => ops.wish(uid, d, auth), wishes: (uid) => ops.wishes(uid), wishFound, wishSweep, wishToMind };
