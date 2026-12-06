// A conversation shared outside (his ask, 2026-12-06: "a button to share a conversation from Backstage, a link I can share with
// people"). Backstage → שיחות → a conversation → the share button: verseOwner op chatShare saves a COPY of that conversation
// (the visitor's messages and the resident's answers - never who the visitor is: no name, uid, contact, device, the chain's
// thinking) as Firestore chatShares/<token>, and the link is shlomiverse.com/talk/<token>. A copy, so the link outlives the chat
// log's 90 days and never shows what was said after it was shared (sharing again = the copy brought up to date, same link).
// chatUnshare deletes the copy: the link says the conversation isn't shared anymore. Tokens are 16 random characters (~95 bits),
// so a link can't be guessed; a public address that keeps asking for ones that don't exist is shut out for the hour (page.js).
// Private: no client rule on chatShares = only these functions read it.
const admin = require('firebase-admin');
const crypto = require('crypto');

const SITE = 'https://shlomiverse.com';
const db = () => admin.firestore();
const COL = 'chatShares';
const idOk = (s) => /^[A-Za-z0-9]{6,40}$/.test(String(s || ''));
const tokOk = (s) => /^[A-Za-z0-9]{16}$/.test(String(s || ''));
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const token = () => Array.from(crypto.randomBytes(16), (b) => ABC[b % ABC.length]).join('');
const ms = (t) => (t && t.toMillis ? t.toMillis() : typeof t === 'number' ? t : null);

let W = null, wAt = 0;   // the live wiki (names, faces, the cards' titles)
async function wiki() {
  if (W && Date.now() - wAt < 120e3) return W;
  const [buf] = await admin.storage().bucket('shlomiverse-media').file('wiki/data/wiki.json').download();
  W = JSON.parse(buf.toString('utf8')); wAt = Date.now();
  return W;
}

// an answer as the page shows it: the words without the chat's markers, and the cards it showed (a video, a resident, a site)
const MARK = /\[\[(\w+)(?::([^\]|]+))?(?:\|[^\]]*)?\]\]/g;
function answer(a, w) {
  const cards = [];
  for (const m of String(a || '').matchAll(MARK)) {
    const [, kind, id] = m;
    if (kind === 'video') { const v = w.videos.find((x) => x.id === id); if (v) cards.push({ kind, title: v.title, url: `${SITE}/v/${v.id}`, img: v.poster || null }); }
    else if (kind === 'char') { const c = w.characters.find((x) => x.id === id); if (c) cards.push({ kind, title: c.name, sub: c.tagline || '', url: `${SITE}/c/${c.id}`, img: c.img || null }); }
    else if (kind === 'site') { const s = w.sites[id]; if (s) cards.push({ kind, title: s.title, sub: s.host || '', url: s.url, img: s.img || null }); }
  }
  let raw = String(a || '');
  // the visitor's daily questions ran out (wiki.js 'done'): the answer, then a paragraph about tomorrow's questions and inviting a
  // friend, then [[invite]] - that paragraph is the chat's, not the conversation: left out
  if (raw.includes('[[invite]]')) { const ps = raw.split('[[invite]]')[0].trim().split(/\n\s*\n/); if (ps.length > 1) raw = ps.slice(0, -1).join('\n\n'); }
  // the sign-in wall cut the answer mid-sentence (wiki.js 'signin'): it ends with "…"
  const cut = raw.includes('[[signin]]');
  let text = raw.replace(MARK, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (cut && text && !/[.!?…]$/.test(text)) text = text.replace(/[\s—–-]+$/, '') + '…';
  return { text, cards: cards.slice(0, 4) };
}

// Backstage (verseOwner, his key): { key, ids } -> { ok, url, token }
async function share(b) {
  const key = String(b.key || '').slice(0, 80);
  const ids = (Array.isArray(b.ids) ? b.ids : []).filter(idOk).slice(0, 200);
  if (!key || !ids.length) return { error: 'what' };
  const docs = (await Promise.all(ids.map((id) => db().collection('chat_logs').doc(id).get()))).filter((d) => d.exists);
  if (!docs.length) return { error: 'gone' };
  const rows = docs.map((d) => d.data()).sort((x, y) => (ms(x.t) || 0) - (ms(y.t) || 0));
  const mode = rows[0].mode;
  const w = await wiki();
  const c = w.characters.find((x) => x.id === mode);
  if (!c) return { error: 'not a resident' };
  const msgs = rows.filter((r) => r.mode === mode).map((r) => ({ q: String(r.q || '').slice(0, 4000), ...answer(r.a, w), t: ms(r.t) }));
  const old = (await db().collection(COL).where('key', '==', key).limit(1).get()).docs[0];
  const tok = old ? old.id : token();
  await db().collection(COL).doc(tok).set({ key, mode, name: c.name, img: c.img || null, tagline: c.tagline || '', msgs,
    created: old ? old.data().created : admin.firestore.FieldValue.serverTimestamp(), updated: admin.firestore.FieldValue.serverTimestamp() });
  return { ok: true, token: tok, url: `${SITE}/talk/${tok}`, again: !!old };
}
async function unshare(b) {
  const key = String(b.key || '').slice(0, 80);
  if (!key) return { error: 'what' };
  const s = await db().collection(COL).where('key', '==', key).get();
  await Promise.all(s.docs.map((d) => d.ref.delete()));
  return { ok: true, removed: s.size };
}
// which of these conversations are shared now (Backstage shows the button lit): { keys } -> { shared: {key: url} }
async function status(b) {
  const keys = (Array.isArray(b.keys) ? b.keys : []).map((k) => String(k).slice(0, 80)).filter(Boolean).slice(0, 30);
  if (!keys.length) return { shared: {} };
  const s = await db().collection(COL).where('key', 'in', keys).get();
  return { shared: Object.fromEntries(s.docs.map((d) => [d.data().key, `${SITE}/talk/${d.id}`])) };
}
async function owner(op, b) {
  if (op === 'chatShare') return share(b);
  if (op === 'chatUnshare') return unshare(b);
  if (op === 'chatShareStatus') return status(b);
  return null;
}

// the public page: /talk/<token> (page.js) -> the copy, or null
async function get(tok) {
  if (!tokOk(tok)) return null;
  const d = await db().collection(COL).doc(tok).get();
  if (!d.exists) return null;
  const x = d.data();
  return { mode: x.mode, name: x.name, img: x.img, tagline: x.tagline || '', msgs: x.msgs || [], at: ms(x.created) };
}

module.exports = { owner, get, tokOk };
