// A script for a client to read, comment on and approve (his ask, 2026-12-03): https://shlomiverse.com/script/<id>
// The page = his Storyboard (storyboard/, the one he made for Wolt) in the Shlomiverse look, fed by THIS function only.
// The words come from Shlomiverse Studio: the same script file the Reader shows (zoomcut/scripts/<id>.txt or a project's
// script.txt) is sent here as a round (the Reader's "Client" button, or scripts/script-review/review.mjs send) - so the
// prompter he films from and what the client approved are the same text. The client's comments go back to the Reader.
// Firestore `scriptReviews/<id>` (no client rule = only this function reads it; never in git - the repo is public).
//   round n: {board (scenes / lines / speakers, as the Storyboard draws them), text (the Studio's exact text), print}
//   comments [{id, lineId, sceneId, author, text, createdAt, resolved, round, quote, key}], approvals {sceneId|lineId: [names]},
//   globalApprovals [names], approvers [names he set - empty = whoever reviews], status open | approved.
// No sign-in for the brand (his call for this client, as the agreement - 2026-11-30: "someone I talk to on WhatsApp"): a name
// they type, a link with a random tail.
// ONE script, two views (his rule, 2026-12-03: "the same thing, just different views"): the record IS the script. The Studio
// (Reader / prompter, on his computer) and his web view (shlomiverse.com/script/ - customers as folders, a script opens in
// edit mode) both write it with op `save`; every save is a new `rev` and the other side follows by itself. The customer's
// page is the same record in comment-and-approve view. Nothing is "sent" - an edit after an approval simply opens it again.
const crypto = require('crypto');
const admin = require('firebase-admin');
const { Timestamp } = require('firebase-admin/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const guard = require('./guard');
const { merge3 } = require('./merge3');
const { seenLine, choicesOf } = require('./scriptboard');   // (+ the options a customer chooses from - choicesOf)   // a line's "seen" cell as text (boardToText)
const customers = require('./customers');      // a new script of a customer takes its logo + approvers from the customer's agreement

if (!admin.apps.length) admin.initializeApp();
const db = () => admin.firestore();
const SITE = 'https://shlomiverse.com';
const OWNER_KEY_SHA256 = require('./owner.json').ownerKeySha256;
const idOk = (s) => /^[a-z0-9][a-z0-9-]{3,60}$/.test(String(s || ''));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const rid = (n = 8) => crypto.randomBytes(n).toString('base64url').replace(/[-_]/g, '').slice(0, n);
class Stop extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const col = () => db().collection('scriptReviews');
// the customer's address (his ask 2026-12-04): shlomiverse.com/collab/<customer>/scripts/<script no.> - cslug = the customer's
// name in the address, num = this script's number in the deal ("script 1 of 5"), of = how many scripts were agreed
const slugOk = (s) => /^[a-z0-9][a-z0-9-]{1,39}$/.test(String(s || ''));
const linkOf = (id, r) => (r && slugOk(r.cslug) && r.num ? `${SITE}/collab/${r.cslug}/scripts/${r.num}` : `${SITE}/script/${id}`);
const numOf = (v) => { const n = Math.round(Number(v)); return n >= 1 && n <= 99 ? n : 0; };
// the address -> the record: <ref> = the script's number, or its id
async function byAddress(c, ref) {
  if (!slugOk(c) || !/^[a-z0-9-]{1,61}$/.test(String(ref || ''))) return null;
  const s = await col().where('cslug', '==', c).limit(60).get();
  const live = s.docs.filter((d) => !d.data().off);
  return live.find((d) => String(d.data().num || '') === ref) || live.find((d) => d.id === ref) || null;
}
// a customer's details (logo, address name, how many scripts) come with its name - set once, every script of theirs has them
async function brandOf(brand) {
  if (!brand) return null;
  const s = await col().where('brand', '==', brand).limit(60).get();
  const rows = s.docs.map((d) => d.data());
  return { logo: (rows.find((r) => r.logo) || {}).logo || '', cslug: (rows.find((r) => slugOk(r.cslug)) || {}).cslug || '',
    of: Math.max(0, ...rows.map((r) => r.of || 0)), next: Math.max(0, ...rows.filter((r) => !r.test).map((r) => r.num || 0)) + 1 };
}

function ownerOk(req) {
  const a = req.get('authorization') || '';
  if (!a.startsWith('Key ') || a.length > 600) return false;
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(a.slice(4)).digest(), Buffer.from(OWNER_KEY_SHA256, 'hex'));
}

async function telegram(text) {
  try {
    const tok = await (await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'Metadata-Flavor': 'Google' } })).json();
    const r = await fetch('https://secretmanager.googleapis.com/v1/projects/boostmind-b052c/secrets/studio-keys/versions/latest:access', { headers: { authorization: `Bearer ${tok.access_token}` } });
    const k = JSON.parse(Buffer.from((await r.json()).payload.data, 'base64').toString('utf8'));
    if (k.TELEGRAM_TOKEN && k.TELEGRAM_CHAT_ID) await fetch(`https://api.telegram.org/bot${k.TELEGRAM_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: k.TELEGRAM_CHAT_ID, text }) });
  } catch (e) { console.error('script telegram', e.message); }
}

// the words around the script - fields of their own, never directions in it (his ask 2026-12-06): subtitle (under the title),
// description (the "על הסרטון הזה" box to the customer), pov (the text on the video), caption (the social post's text), end
// (the end captions / posters after the video - a list, one each)
const WORDS = { qr: (v) => (/^https:\/\//.test(String(v || '')) ? guard.text(v, 500) : ''),  // a QR picture shown on the LAST end caption (his ask 2026-12-08)
  subtitle: (v) => guard.text(v, 200), description: (v) => guard.text(v, 3000, true), pov: (v) => guard.text(v, 400, true), caption: (v) => guard.text(v, 3000, true),
  // an end caption = {text (any number of lines), see (what is seen there - the picture)}; a plain string = its text
  end: (v) => endsOf(Array.isArray(v) ? v : String(v || '').split(/\n/)).map((x) => ({ text: guard.text(x.text, 800, true).trim(), see: guard.text(x.see, 800, true).trim() })).filter((x) => x.text || x.see).slice(0, 10) };
const endsOf = (a) => (a || []).map((x) => (x && typeof x === 'object' ? { text: String(x.text || ''), see: String(x.see || '') } : { text: String(x || ''), see: '' }));
const wordsIn = (b, cur) => Object.fromEntries(Object.entries(WORDS).map(([k, f]) => [k, b[k] !== undefined && b[k] !== null ? f(b[k]) : (cur && cur[k]) || (k === 'end' ? [] : '')]));
const wordsOut = (r) => ({ subtitle: r.subtitle || '', description: r.description || '', pov: r.pov || '', caption: r.caption || '', end: endsOf(r.end), qr: r.qr || '' });
// the customer's own box (his ask 2026-12-08): the link they want in the comment under the post, and their text for the post
const brandOut = (r) => (r.fromBrand ? { link: r.fromBrand.link || '', caption: r.fromBrand.caption || '', by: r.fromBrand.by || '', at: r.fromBrand.at && r.fromBrand.at.toMillis ? r.fromBrand.at.toMillis() : null } : null);

// the previous rounds (his ask 2026-12-08: the customer sees round 1 once round 2 is up): when a round ends, the script as it
// was then - its board, title and words around it - is kept in rounds[] beside its text; boards only for the last 3 (size)
function keepRound(r, now) {
  const had = (r.rounds || []).find((x) => x.n === r.round);  // (its 'at' = when it was sent)
  const snap = { n: r.round, at: (had && had.at) || r.sentAt || now, print: r.print || '', text: r.text || '', title: r.title || '', board: r.board || null, ...wordsOut(r) };
  const list = [...(r.rounds || []).filter((x) => x.n !== r.round), snap].sort((a, b) => a.n - b.n).slice(-10);
  return list.map((x, i) => (i < list.length - 3 ? { n: x.n, at: x.at, print: x.print, text: x.text } : x));
}
const pastOf = (r) => (r.rounds || []).filter((x) => x.n < r.round && x.board).map((x) => ({ n: x.n, at: x.at && x.at.toMillis ? x.at.toMillis() : null }));

// the board as the Storyboard draws it - only the fields it reads, capped
function cleanBoard(b) {
  const t = (v, n) => guard.text(v, n, true);
  const speakers = (Array.isArray(b && b.speakers) ? b.speakers : []).slice(0, 30).map((s) => ({
    id: guard.text(s.id, 40), name: guard.text(s.name, 40), color: guard.text(s.color, 20), bgColor: guard.text(s.bgColor, 20),
    ...(s.isDirection ? { isDirection: true } : {}), ...(s.isSilent ? { isSilent: true } : {}) }));
  const scenes = (Array.isArray(b && b.scenes) ? b.scenes : []).slice(0, 80).map((s) => ({
    id: guard.text(s.id, 40), title: guard.text(s.title, 200), ...(s.highlight ? { highlight: true } : {}),
    lines: (Array.isArray(s.lines) ? s.lines : []).slice(0, 300).map((l) => ({
      id: guard.text(l.id, 40), type: l.type === 'direction' ? 'direction' : 'dialogue', ...(l.speaker ? { speaker: guard.text(l.speaker, 40) } : {}),
      text: t(l.text, 4000), ...(l.together ? { together: true } : {}), ...Object.fromEntries(['durationOverride', 'actualDuration'].filter((k) => Number.isFinite(l[k])).map((k) => [k, Math.max(0, Math.min(3600, Number(l[k])))])), ...(l.fields ? { fields: Object.fromEntries(Object.entries(l.fields).slice(0, 6).map(([k, v]) => [guard.text(k, 30), t(v, 4000)])) } : {}),
      ...(l.ch && l.ch.g && l.ch.o ? { ch: { g: guard.text(l.ch.g, 20), o: guard.text(l.ch.o, 20), t: guard.text(l.ch.t, 80), ...(l.ch.n ? { n: guard.text(l.ch.n, 400) } : {}) } } : {}) })),  // (an option to choose from - scriptboard.js)
  })).filter((s) => s.lines.length);
  if (!scenes.length) throw new Stop('empty');
  const columns = (Array.isArray(b.columns) && b.columns.length ? b.columns : [{ id: 'text', name: 'טקסט', width: '1fr' }]).slice(0, 4)
    .map((c) => ({ id: guard.text(c.id, 30), name: guard.text(c.name, 40), width: guard.text(c.width || '1fr', 10) }));
  return { speakers, scenes, columns };
}

// the board -> the Studio's script text (what a web edit becomes, so the Reader / prompter read it): "(N – scene)" opens a
// scene, a direction "(...)", a spoken line "Name: text" (a line with no speaker = just the text - a monologue)
function boardToText(board, title) {
  const who = new Map(board.speakers.map((p) => [p.id, p]));
  const out = [`# ${title || 'תסריט'}`];
  const many = board.scenes.length > 1;
  board.scenes.forEach((sc, i) => {
    const t = String(sc.title || '').trim();
    if (many || (t && t !== 'התסריט')) out.push('', `(${i + 1} – ${t || `סצנה ${i + 1}`})`);
    let ch = null;  // the option we are in: "(לבחירה – title: word)" before it, "(סוף בחירה)" after its choice (scriptboard.js)
    const endCh = () => { if (ch) out.push('(סוף בחירה)'); ch = null; };
    for (const l of sc.lines) {
      const text = String(l.text || '').replace(/\s*\n\s*/g, ' ').trim();
      if (!text) continue;
      if (!l.ch || !ch || l.ch.g !== ch.g) endCh();
      if (l.ch && (!ch || l.ch.o !== ch.o)) { out.push(`(לבחירה – ${String(l.ch.t || '').replace(/[():：]/g, ' ').trim()}${l.ch.n ? `: ${String(l.ch.n).replace(/[()]/g, ' ').trim()}` : ''})`); ch = l.ch; }
      const p = who.get(l.speaker);
      if (l.type === 'direction' || (p && p.isDirection)) out.push(`(${text.replace(/^\(|\)$/g, '')})`);
      else { out.push(p ? `${p.name}: ${text}` : text); const s = seenLine(l); if (s) out.push(s); }  // (its "seen" cell under it - scriptboard.js)
    }
    endCh();
  });
  return out.join('\n') + '\n';
}

// a new board keeps the old one's line ids where it can (the same words, else an edited line in the same place - only when
// its words are still close to the old ones, so a deleted line's comments never jump onto another line) - so the customer's
// comments and approvals stay on their line when the script changes under them. Scenes keep their ids by title, else by
// the lines they share. A web save (`web`) brings its own colours / columns / cells; a Studio save (rebuilt from the text)
// keeps what only the web view has.
const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim();
function close(a, b) {  // two versions of one line? (character-pair overlap - a typo fix or a few words changed, not a different line)
  const pairs = (t) => { const x = norm(t), m = new Map(); for (let i = 0; i < x.length - 1; i++) { const k = x.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const A = pairs(a), B = pairs(b);
  let both = 0, na = 0, nb = 0;
  for (const v of A.values()) na += v;
  for (const v of B.values()) nb += v;
  for (const [k, v] of A) both += Math.min(v, B.get(k) || 0);
  return na + nb > 0 ? (2 * both) / (na + nb) : 0;
}
function reconcile(old, next, web = false) {
  if (!old || !old.scenes) return next;
  const byText = new Map(), used = new Set(), fresh = new Set();
  old.scenes.forEach((s) => s.lines.forEach((l) => { const k = norm(l.text); if (!byText.has(k)) byText.set(k, []); byText.get(k).push(l.id); }));
  const oldLine = new Map(old.scenes.flatMap((s) => s.lines.map((l) => [l.id, l])));
  // a web board already carries the ids it was loaded with - those stay (it is the same line, edited in place)
  const scenes = next.scenes.map((s) => ({ ...s, lines: s.lines.map((l) => {
    if (web && oldLine.has(l.id) && !used.has(l.id)) { used.add(l.id); return l; }
    const ids = (byText.get(norm(l.text)) || []).filter((x) => !used.has(x));
    if (ids.length) { used.add(ids[0]); return { ...l, id: ids[0] }; }
    const id = web && l.id && !oldLine.has(l.id) && !used.has(l.id) ? l.id : `n${rid(6)}`; fresh.add(id); used.add(id); return { ...l, id };
  }) }));
  if (!web) {  // the Studio's board is rebuilt from text: an edited line takes the old line it most resembles in its scene
    const oldScene = (s, si) => old.scenes.find((o) => norm(o.title) === norm(s.title)) || old.scenes[si];
    scenes.forEach((s, si) => {
      const ol = (oldScene(s, si) || {}).lines || [];
      s.lines.forEach((l, li) => {
        if (!fresh.has(l.id)) return;
        let best = null;
        ol.forEach((o, oi) => {
          if (used.has(o.id)) return;
          const sc = close(o.text, l.text);
          if (sc >= 0.45 && (!best || sc > best.sc || (sc === best.sc && Math.abs(oi - li) < Math.abs(best.oi - li)))) best = { o, oi, sc };
        });
        if (best) { used.add(best.o.id); fresh.delete(l.id); l.id = best.o.id; }
      });
    });
  }
  // scenes: the same title, else the old scene most of its lines came from - never two scenes with one id
  const sceneOf = new Map(old.scenes.flatMap((s) => s.lines.map((l) => [l.id, s.id])));
  const takenScene = new Set(), done = new Set();
  scenes.forEach((s) => {
    const t = old.scenes.find((o) => !takenScene.has(o.id) && norm(o.title) && norm(o.title) === norm(s.title));
    if (t) { s.id = t.id; takenScene.add(t.id); done.add(s); }
  });
  scenes.forEach((s) => {
    if (done.has(s)) return;
    const votes = new Map();
    for (const l of s.lines) { const o = sceneOf.get(l.id); if (o && !takenScene.has(o)) votes.set(o, (votes.get(o) || 0) + 1); }
    const best = [...votes].sort((a, b) => b[1] - a[1])[0];
    if (best) { s.id = best[0]; takenScene.add(best[0]); }
    else if (!s.id || old.scenes.some((o) => o.id === s.id) || scenes.some((x) => x !== s && x.id === s.id)) s.id = `s${rid(6)}`;
    done.add(s);
  });
  if (web) return JSON.parse(JSON.stringify({ ...next, scenes }));
  // what only the web view has (his Wolt tool's extras) survives a Studio save, whose board is rebuilt from the text:
  // the speakers' colours / flags (by name), extra columns and their cells, highlighted scenes
  const oldSp = new Map((old.speakers || []).map((p) => [p.name, p]));
  const spId = new Map();
  const speakers = next.speakers.map((p) => { const o = oldSp.get(p.name); if (!o) return p; spId.set(p.id, o.id); return { ...p, ...o, ...(p.isDirection || o.isDirection ? { isDirection: true } : {}) }; });
  for (const o of old.speakers || []) if (!speakers.some((p) => p.id === o.id) && (o.isSilent || o.isDirection)) speakers.push(o);  // (a speaker with no lines yet stays)
  const oldScene = new Map(old.scenes.map((s) => [s.id, s]));
  const extra = (old.columns || []).length > 1 && (next.columns || []).length <= 1;
  scenes.forEach((s) => {
    const os = oldScene.get(s.id);
    if (os && os.highlight && s.highlight == null) s.highlight = os.highlight;
    s.lines.forEach((l) => {
      if (l.speaker && spId.has(l.speaker)) l.speaker = spId.get(l.speaker);
      const o = oldLine.get(l.id);
      if (o && o.fields && !l.fields) l.fields = o.fields;
      for (const k of ['durationOverride', 'actualDuration']) if (o && o[k] != null && l[k] == null) l[k] = o[k];
    });
  });
  return JSON.parse(JSON.stringify({ ...next, speakers, scenes, columns: extra ? old.columns : next.columns }));  // (no undefined - Firestore refuses it)
}

// what the customer approved is the words: which lines (and so which scenes) say something else now than before
function changedWords(old, next) {
  const sp = (b) => new Map((b.speakers || []).map((p) => [p.id, p.name]));
  const so = sp(old), sn = sp(next);
  const key = (l, m) => `${l.type === 'direction' ? '(dir)' : m.get(l.speaker) || ''}|${norm(l.text)}`;
  const was = new Map(old.scenes.flatMap((s) => s.lines.map((l) => [l.id, { k: key(l, so), scene: s.id }])));
  const lines = new Set(), scenes = new Set();
  const now = new Set();
  next.scenes.forEach((s) => s.lines.forEach((l) => { now.add(l.id); const w = was.get(l.id); if (!w || w.k !== key(l, sn)) { lines.add(l.id); scenes.add(s.id); if (w) scenes.add(w.scene); } }));
  for (const [id, w] of was) if (!now.has(id)) { lines.add(id); scenes.add(w.scene); }
  // a scene whose lines moved in or out, or changed order
  const order = (b) => new Map(b.scenes.map((s) => [s.id, s.lines.map((l) => l.id).join(',')]));
  const oo = order(old), on = order(next);
  for (const [id, o] of on) if (oo.get(id) !== o) scenes.add(id);
  return { any: lines.size > 0 || scenes.size > 0, lines, scenes };
}

// each speaker's pace and face - read live from the character itself (his rule 2026-12-04: a character's speaking pace is
// ONE fact on its record, catalogCharacters/<id>.pace.wpm, set in the Studio's Reader; every place in the verse reads it
// from there - a pace he sets shows on every script at once). Face = the character's picture on the site (wiki.json img).
const nameKey = (x) => String(x || '').trim().toLowerCase();
let castCache = { at: 0, chars: [], img: {} };
async function cast() {
  if (Date.now() - castCache.at < 60e3) return castCache;
  try {
    const [s, w] = await Promise.all([db().collection('catalogCharacters').select('name', 'name_en', 'aka', 'pace').get(),
      fetch('https://storage.googleapis.com/shlomiverse-media/wiki/data/wiki.json').then((r) => r.json()).catch(() => null)]);
    const cs = w ? (Array.isArray(w.characters) ? w.characters : Object.entries(w.characters || {}).map(([id, v]) => ({ id, ...v }))) : [];
    castCache = { at: Date.now(), chars: s.docs.map((d) => ({ id: d.id, ...d.data() })), img: cs.length ? Object.fromEntries(cs.filter((c) => c.img).map((c) => [c.id, c.img])) : castCache.img,
      live: cs.length ? new Set(cs.map((c) => c.id)) : castCache.live };  // live = on the site (a page at /c/<id>)
  } catch (e) { console.error('verseScript cast', e.message); castCache.at = Date.now() - 45e3; }
  return castCache;
}
async function castOf(board) {
  const { chars, img, live } = await cast(), paces = {}, faces = {}, pages = {};
  for (const p of ((board && board.speakers) || []).filter((x) => !x.isDirection && x.name)) {
    const c = chars.find((x) => [x.id, x.name, x.name_en, ...(x.aka || [])].map(nameKey).includes(nameKey(p.name)));
    if (!c) continue;
    if (+(c.pace && c.pace.wpm)) paces[p.name] = Math.round(+c.pace.wpm);
    if (img[c.id]) faces[p.name] = img[c.id];
    if (live && live.has(c.id)) pages[p.name] = `/c/${c.id}`;   // the resident's page - the customer gets to know how they talk (his ask 2026-12-08)
  }
  return { paces, faces, pages };
}

// what the client's page gets: never the comment keys, never the Studio's raw text
function view(id, r, who = {}) {
  return {
    id, title: r.title, ...wordsOut(r), brand: r.brand || '', logo: r.logo || '', num: r.num || 0, of: r.of || 0, cslug: r.cslug || '', link: linkOf(id, r),
    round: r.round, rounds: r.maxRounds || 2, rev: r.rev || 1, updatedAt: r.updatedAt ? r.updatedAt.toMillis() : null, status: r.status, approvedAt: r.approvedAt ? r.approvedAt.toMillis() : null, approvedBy: r.approvedBy || [],
    sentAt: r.sentAt ? r.sentAt.toMillis() : null,
    ...r.board, approvers: r.approvers || [], approvals: r.approvals || {}, globalApprovals: r.globalApprovals || [],
    timing: { wordsPerSecond: 3, minDialogueSec: 1, minDirectionSec: 2, paces: who.paces || {} },  // paces: each character's speaking pace (wpm, by name) - measured in the Studio's Reader, sent by the Studio
    faces: who.faces || {},  // each speaker's face on the site (by name)
    pages: who.pages || {},  // each speaker's page on the site (by name)
    past: pastOf(r),  // earlier rounds the page can show (GET ?round=n)
    media: mediaPublic(id, r.media),  // the media in the video, for the customer (hidden ones left out)
    fromBrand: brandOut(r),
    lengthSec: r.lengthSec || 0,  // his set length - else the page estimates it from the words
    comments: (r.comments || []).filter((c) => c.round === r.round && !c.gone).map(({ key, gone, ...c }) => c),
  };
}

// a reviewer's save: the Storyboard sends its whole state; only what is this reviewer's is taken -
// new comments written by them, deleting their own (with the key the page got when it wrote it), and their name in approvals
// what a comment can be on: a scene, a line, and the words around the script the customer approves too (his ask 2026-12-06) -
// 'pov' = the text on the video, 'end-<n>' = end caption n (1-based)
function targetsOf(r) {
  const quote = new Map(r.board.scenes.flatMap((s) => s.lines.map((l) => [l.id, String(l.text || '').slice(0, 300)])));
  if (String(r.pov || '').trim()) quote.set('pov', String(r.pov).slice(0, 300));
  endsOf(r.end).forEach((t, i) => quote.set(`end-${i + 1}`, (t.text || t.see).slice(0, 300)));
  // the options to choose from: a pick is an approval under "pick:<choice>:<option>" (not a comment target)
  const picks = choicesOf(r.board).flatMap((c) => c.options.map((o) => `pick:${c.g}:${o.o}`));
  return { ids: new Set([...r.board.scenes.map((s) => s.id), ...quote.keys()]), quote, picks };
}
function merge(r, b) {
  const name = guard.text(b.name, 60);
  if (name.length < 2) throw new Stop('name');
  const { ids: lineIds, quote: quoteOf, picks } = targetsOf(r);
  const comments = r.comments || [];
  const have = new Set(comments.map((c) => c.id));
  const keys = b.keys && typeof b.keys === 'object' ? b.keys : {};
  const fresh = [];
  for (const c of (Array.isArray(b.comments) ? b.comments : []).slice(0, 400)) {
    if (!c || have.has(c.id) || !/^c_[a-z0-9]{4,20}$/.test(String(c.id)) || !lineIds.has(c.lineId)) continue;
    if (guard.text(c.author, 60) !== name) continue;
    const text = guard.text(c.text, 2000, true);
    if (!text) continue;
    fresh.push({ id: c.id, lineId: c.lineId, sceneId: guard.text(c.sceneId, 40), author: name, text, createdAt: Date.now(), resolved: false, round: r.round, quote: quoteOf.get(c.lineId) || '', key: guard.text(keys[c.id], 40) });
  }
  if (fresh.length > 30) throw new Stop('slow', 429);
  const kept = new Set((Array.isArray(b.comments) ? b.comments : []).map((c) => c && c.id));
  for (const c of comments) {  // gone from their page + theirs + the key matches = deleted (kept, marked)
    if (c.round === r.round && !c.gone && !kept.has(c.id) && c.author === name && c.key && keys[c.id] === c.key) c.gone = true;
  }
  const approvals = { ...(r.approvals || {}) };
  const want = b.approvals && typeof b.approvals === 'object' ? b.approvals : {};
  const chosen = new Set();  // one option per choice per person (the first one their page sends)
  for (const k of [...lineIds, ...picks]) {
    const g = k.startsWith('pick:') ? k.split(':')[1] : '';
    let on = Array.isArray(want[k]) && want[k].includes(name);
    if (on && g) { if (chosen.has(g)) on = false; else chosen.add(g); }
    const list = (approvals[k] || []).filter((n) => n !== name);
    if (on) list.push(name);
    if (list.length) approvals[k] = list; else delete approvals[k];
  }
  const ga = (r.globalApprovals || []).filter((n) => n !== name);
  if (Array.isArray(b.globalApprovals) && b.globalApprovals.includes(name)) ga.push(name);
  return { name, fresh, comments: [...comments, ...fresh], approvals, globalApprovals: ga };
}

// the customer's box: the link for the comment + their text for the post - any of them may fill it; the last save stands
async function brandWords(b, req) {
  if (await guard.limit(`script:brand:${guard.ip(req)}`, 40, guard.HOUR)) throw new Stop('slow', 429);
  const name = guard.text(b.name, 60), link = guard.text(b.link, 500).trim(), caption = guard.text(b.caption, 3000, true).trim();
  if (name.length < 2) throw new Stop('name');
  if (link && !/^https?:\/\/\S+$/i.test(link)) throw new Stop('link');
  const ref = col().doc(String(b.id || ''));
  const out = await db().runTransaction(async (t) => {
    const d = idOk(b.id) ? await t.get(ref) : null;
    if (!d || !d.exists || d.data().off) throw new Stop('missing', 404);
    const r = d.data(), was = brandOut(r) || {};
    if (was.link === link && was.caption === caption) return { r, same: true };
    const fromBrand = { link, caption, by: name, at: Timestamp.now() };
    t.update(ref, { fromBrand, updatedAt: Timestamp.now() });
    return { r: { ...r, fromBrand }, same: false };
  });
  if (!out.same && !out.r.test) await telegram(`${name} (${out.r.brand || 'לקוח'}) עדכנו את הקישור לתגובה / הטקסט לפוסט ב"${out.r.title}"
${SITE}/script/${b.id}`);
  return { fromBrand: brandOut(out.r) };
}

async function review(b, req) {
  if (await guard.limit(`script:save:${guard.ip(req)}`, 200, guard.HOUR)) throw new Stop('slow', 429);
  const ref = col().doc(String(b.id || ''));
  let note = null, was;
  const out = await db().runTransaction(async (t) => {
    const d = await t.get(ref);
    if (!idOk(b.id) || !d.exists || d.data().off) throw new Stop('missing', 404);
    const r = d.data();
    if (r.status === 'approved') throw new Stop('closed', 409);
    if (Number(b.round) !== r.round) throw new Stop('round', 409);
    was = r;
    const m = merge(r, b);
    // an approval is of the words on their screen: the script changed since they loaded it = they see the new one first
    const mine = (o, g) => JSON.stringify([Object.keys(o || {}).filter((k) => (o[k] || []).includes(m.name)).sort(), (g || []).includes(m.name)]);
    if (b.rev != null && Number(b.rev) !== (r.rev || 1) && mine(m.approvals, m.globalApprovals) !== mine(r.approvals, r.globalApprovals)) throw new Stop('changed', 409);
    if (m.comments.length > 800) throw new Stop('full', 429);
    const need = (r.approvers || []).length ? r.approvers : [m.name];
    const done = need.every((n) => m.globalApprovals.includes(n));
    const up = { comments: m.comments, approvals: m.approvals, globalApprovals: m.globalApprovals, updatedAt: Timestamp.now(),
      people: [...new Set([...(r.people || []), m.name])].slice(0, 30) };
    if (done) Object.assign(up, { status: 'approved', approvedAt: Timestamp.now(), approvedBy: m.globalApprovals, approvedPrint: r.print });
    t.update(ref, up);
    // a new pick: which option they chose, in his Telegram (always - a pick is a decision, not chatter)
    const picked = choicesOf(r.board, m.approvals).flatMap((c) => c.options.filter((o) => o.by.includes(m.name) && !((r.approvals || {})[`pick:${c.g}:${o.o}`] || []).includes(m.name)).map((o) => `"${o.t}"`));
    if (done) note = `התסריט "${r.title}" אושר (${m.globalApprovals.join(', ')}) - סבב ${r.round}`;
    else if (m.fresh.length && (!r.noticeAt || Date.now() - r.noticeAt.toMillis() > 10 * 60e3)) {
      note = `${m.name} הגיב/ה על "${r.title}":\n${m.fresh.map((c) => `- ${c.text}`).join('\n').slice(0, 800)}`;
      t.update(ref, { noticeAt: Timestamp.now() });
    }
    if (picked.length) note = `${m.name} בחר/ה ${picked.join(', ')} ב"${r.title}"${note ? `\n\n${note}` : ''}`;
    return { ...r, ...up };
  });
  if (note && !was.test) await telegram(`${note}\n${SITE}/script/${b.id}`);
  return view(b.id, out, await castOf(out.board));
}

// ---- the script's media (his ask, 2026-12-18): pictures (and sounds / clips) made for the video - mostly in his ChatGPT, which
// makes pictures anyway - kept with the script, so they are ready when he edits it. Files: gs://shlomiverse-private/scripts/<id>/media/
// <mid>.<ext>; the list on the record (`media`: {id, name, about, ext, type, size, by, at}). The Studio brings each new one into the
// script's project (its Media) and the asset library by itself (zoomcut render/server.mjs custTick).
const MEDIA_BUCKET = 'shlomiverse-private', MEDIA_MAX = 25 * 1024 * 1024;
const mediaPath = (id, m) => `scripts/${id}/media/${m.id}.${m.ext}`;
function sniff(buf) {   // what the bytes are (never the name it came with)
  const h = buf.subarray(0, 12), a = (s, o = 0) => h.subarray(o, o + s.length).toString('latin1') === s;
  if (h[0] === 0x89 && a('PNG', 1)) return ['png', 'picture', 'image/png'];
  if (h[0] === 0xff && h[1] === 0xd8) return ['jpg', 'picture', 'image/jpeg'];
  if (a('RIFF') && a('WEBP', 8)) return ['webp', 'picture', 'image/webp'];
  if (a('GIF8')) return ['gif', 'picture', 'image/gif'];
  if (a('RIFF') && a('WAVE', 8)) return ['wav', 'sound', 'audio/wav'];
  if (a('ID3') || (h[0] === 0xff && (h[1] & 0xe0) === 0xe0)) return ['mp3', 'sound', 'audio/mpeg'];
  if (a('ftyp', 4)) return ['mp4', 'video', 'video/mp4'];
  return null;
}
// what the customer sees (his ask, 2026-12-18 - "so they see which media I use and don't worry about copyright"): each file's
// note and where it comes from. source: ai (made with AI for this video) | own (our own photo / recording) | licensed | free
const SOURCES = ['ai', 'own', 'licensed', 'free'];
const mediaOut = (m) => ({ id: m.id, name: m.name, about: m.about || '', note: m.note || '', source: m.source || 'ai', credit: m.credit || '', hidden: !!m.hidden,
  ext: m.ext, type: m.type, size: m.size, by: m.by || '', at: m.at || null });
const mediaPublic = (id, list) => (list || []).filter((m) => !m.hidden).map((m) => ({ id: m.id, name: m.name, note: m.note || '', source: m.source || 'ai', credit: m.credit || '',
  type: m.type, ext: m.ext, url: `/script-api?id=${encodeURIComponent(id)}&media=${m.id}` }));
async function mediaAdd(id, { buf, name, about, note, source, credit, by }) {
  if (!buf || !buf.length) throw new Stop('empty');
  if (buf.length > MEDIA_MAX) throw new Stop('too big (25 MB at most)');
  const k = sniff(buf); if (!k) throw new Stop('not a picture, sound or video (png, jpg, webp, gif, mp3, wav, mp4)');
  const ref = col().doc(String(id || '')), d = await ref.get();
  if (!d.exists) throw new Stop('missing', 404);
  const list = d.data().media || [];
  if (list.length >= 60) throw new Stop('60 files at most per script');
  const m = { id: rid(8).toLowerCase(), name: guard.text(name, 80) || `${k[1]}-${list.length + 1}`, about: guard.text(about, 300), note: guard.text(note, 300), source: SOURCES.includes(source) ? source : 'ai', credit: guard.text(credit, 120), ext: k[0], type: k[1], size: buf.length, by: guard.text(by, 40), at: Date.now() };
  await admin.storage().bucket(MEDIA_BUCKET).file(mediaPath(id, m)).save(buf, { contentType: k[2], resumable: false });
  await ref.update({ media: admin.firestore.FieldValue.arrayUnion(m) });
  return mediaOut(m);
}
async function mediaDel(id, mid) {
  const ref = col().doc(String(id || '')), d = await ref.get();
  if (!d.exists) throw new Stop('missing', 404);
  const list = d.data().media || [], m = list.find((x) => x.id === mid);
  if (!m) throw new Stop('no such media');
  await ref.update({ media: list.filter((x) => x.id !== mid) });
  await admin.storage().bucket(MEDIA_BUCKET).file(mediaPath(id, m)).delete().catch(() => {});
  return mediaOut(m);
}
async function mediaSet(id, mid, b) {   // his changes to one file: name, note, source, credit, hidden, or its place in the list (to)
  const ref = col().doc(String(id || ''));
  return db().runTransaction(async (tx) => {
    const d = await tx.get(ref); if (!d.exists) throw new Stop('missing', 404);
    const list = [...(d.data().media || [])], i = list.findIndex((x) => x.id === mid); if (i < 0) throw new Stop('no such media');
    const m = { ...list[i] };
    if (typeof b.name === 'string') m.name = guard.text(b.name, 80) || m.name;
    if (typeof b.note === 'string') m.note = guard.text(b.note, 300);
    if (typeof b.credit === 'string') m.credit = guard.text(b.credit, 120);
    if (SOURCES.includes(b.source)) m.source = b.source;
    if (typeof b.hidden === 'boolean') m.hidden = b.hidden;
    list[i] = m;
    if (Number.isInteger(b.to)) { const [x] = list.splice(i, 1); list.splice(Math.max(0, Math.min(list.length, b.to)), 0, x); }
    tx.update(ref, { media: list });
    return list.map(mediaOut);
  });
}
async function mediaFile(id, mid) {
  const d = await col().doc(String(id || '')).get();
  const m = d.exists && (d.data().media || []).find((x) => x.id === mid);
  if (!m) throw new Stop('no such media', 404);
  const [buf] = await admin.storage().bucket(MEDIA_BUCKET).file(mediaPath(id, m)).download();
  return { ...mediaOut(m), buf };
}

// ---- his side (the Studio / the session tools, his owner key) ----
async function owner(b) {
  if (b.op === 'mediaFile') { const f = await mediaFile(b.id, b.mid); return { ...f, buf: undefined, data: f.buf.toString('base64') }; }
  if (b.op === 'mediaDel') { await mediaDel(b.id, b.mid); return { media: ((await col().doc(b.id).get()).data().media || []).map(mediaOut) }; }
  if (b.op === 'mediaAdd') {   // from his page on the web (the file as base64) or a session (review.mjs media add)
    await mediaAdd(b.id, { buf: Buffer.from(String(b.data || ''), 'base64'), name: b.name, about: b.about, note: b.note, source: b.source, credit: b.credit, by: guard.text(b.by, 40) || 'shlomi' });
    return { media: ((await col().doc(b.id).get()).data().media || []).map(mediaOut) };
  }
  if (b.op === 'mediaSet') return { media: await mediaSet(b.id, b.mid, b) };
  if (b.op === 'mediaList') { const d = await col().doc(String(b.id || '')).get(); if (!d.exists) throw new Stop('missing', 404); return { media: (d.data().media || []).map(mediaOut) }; }
  if (b.op === 'list') {
    const s = await col().orderBy('sentAt', 'desc').limit(200).get();
    const at = (t) => (t ? t.toMillis() : null);
    return { reviews: s.docs.map((d) => { const r = d.data(); return { id: d.id, title: r.title, brand: r.brand || '', scriptKey: r.scriptKey || '', round: r.round, status: r.status, off: !!r.off,
      rev: r.rev || 1, by: r.by || '', customer: r.customer || '', sentAt: at(r.sentAt), updatedAt: at(r.updatedAt), test: !!r.test, people: r.people || [],
      speakers: ((r.board && r.board.speakers) || []).filter((p) => !p.isDirection && !p.isSilent).map((p) => p.name),
      comments: (r.comments || []).filter((c) => !c.gone && c.round === r.round && !c.resolved && !c.owner).length, num: r.num || 0, of: r.of || 0, cslug: r.cslug || '', logo: r.logo || '', link: linkOf(d.id, r),
      media: (r.media || []).map(mediaOut) }; })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)) };
  }
  if (b.op === 'send') {  // a new review (no id, or an id that doesn't exist yet) or the next round of one
    const board = cleanBoard(b.board || {});
    const text = guard.text(b.text, 60000, true);
    let id = String(b.id || '');
    if (id && !idOk(id)) throw new Stop('id');
    if (!id) id = `${String(b.slug || 'script').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'script'}-${rid(6).toLowerCase()}`;
    const ref = col().doc(id), d = await ref.get(), r = d.exists ? d.data() : null;
    const round = r ? r.round + 1 : 1, now = Timestamp.now();
    const meta = { title: guard.text(b.title, 160) || (r && r.title) || 'תסריט', ...wordsIn(b, r),
      brand: guard.text(b.brand, 80), logo: /^https:\/\//.test(String(b.logo || '')) ? guard.text(b.logo, 500) : '' };
    for (const k of ['brand', 'logo']) if (!meta[k] && r && r[k]) meta[k] = r[k];
    const kin = await brandOf(meta.brand);  // the same customer's other scripts: their logo, address name, number of scripts
    if (kin) { if (!meta.logo) meta.logo = kin.logo; }
    meta.cslug = slugOk(b.cslug) ? b.cslug : (r && r.cslug) || (kin && kin.cslug) || (slugOk(b.customer) ? b.customer : '');
    meta.customer = slugOk(b.customer) ? b.customer : (r && r.customer) || '';
    meta.by = guard.text(b.by, 40) || (r && r.by) || '';  // who wrote it: 'chatgpt' (the verse MCP's save_script), else the Studio / a session
    meta.of = numOf(b.of) || (r && r.of) || (kin && kin.of) || 0;
    meta.num = numOf(b.num) || (r && r.num) || (!b.test && kin ? kin.next : 0);
    let approvers = Array.isArray(b.approvers) ? b.approvers.map((n) => guard.text(n, 60)).filter(Boolean).slice(0, 6) : (r && r.approvers) || [];
    // a customer's script: its logo and who approves come from the customer's agreement when nothing set them (2026-12-06)
    const cu = meta.customer || meta.cslug;
    if (cu && (!meta.logo || !approvers.length)) {
      const f = await customers.forScripts(cu).catch((e) => { console.error('script customer', e.message); return null; });
      if (f) { if (!meta.logo) meta.logo = f.logo; if (!approvers.length && !Array.isArray(b.approvers)) approvers = f.approvers; }
    }
    const print = sha(JSON.stringify([round, meta.title, board, text]));
    const rec = { ...meta, board, text, print, round, maxRounds: Number(b.maxRounds) || (r && r.maxRounds) || 2, approvers, scriptKey: guard.text(b.scriptKey, 120) || (r && r.scriptKey) || '',
      status: 'open', approvals: {}, globalApprovals: [], approvedAt: null, approvedBy: [], sentAt: now, updatedAt: now, test: !!b.test,
      rounds: [...(r ? keepRound(r, now) : []), { n: round, at: now, print, text }].slice(-10), comments: (r && r.comments) || [], off: false };
    if (!r) { rec.createdAt = now; rec.rev = 1; } else rec.rev = (r.rev || 1) + 1;
    await ref.set(rec, { merge: true });
    return { id, round, link: linkOf(id, rec) };
  }
  const ref = col().doc(String(b.id || ''));
  const d = idOk(b.id) ? await ref.get() : null;
  if (!d || !d.exists) throw new Stop('missing', 404);
  const r = d.data();
  if (b.op === 'round') {  // the next round, from his page or ChatGPT (save_script new_round): the round as it is now is kept for the
    // customer to look back at; approvals start over; the new version is saved after it (op save) - the comments stay with their round
    const out = await db().runTransaction(async (t) => {
      const cur = (await t.get(ref)).data(), rev = cur.rev || 1, now = Timestamp.now();
      if (b.baseRev != null && Number(b.baseRev) !== rev) throw new Stop('changed', 409);
      const round = (cur.round || 1) + 1;
      t.update(ref, { rounds: [...keepRound(cur, now), { n: round, at: now }].slice(-10), round, sentAt: now, status: 'open', approvals: {}, globalApprovals: [], approvedAt: null, approvedBy: [],
        rev: rev + 1, updatedAt: now, print: sha(JSON.stringify([round, cur.title, cur.board, cur.text])) });
      return { round, rev: rev + 1 };
    });
    return out;
  }
  if (b.op === 'save') {  // the script changed - in the Studio (text + its board) or on the web (the board): one record, a new rev
    const out = await db().runTransaction(async (t) => {
      const cur = (await t.get(ref)).data(), rev = cur.rev || 1;
      // someone saved first: refused, never overwritten - the Studio merges its edit into the newer text and saves again,
      // the web re-applies its changes onto the newer board (both by line)
      if (b.baseRev != null && Number(b.baseRev) !== rev) throw new Stop('changed', 409);
      const web = b.from === 'web';
      const title = guard.text(b.title, 160) || cur.title;
      const board = reconcile(cur.board, cleanBoard(b.board || {}), web);
      const words = changedWords(cur.board, board);
      let text;
      if (!web) text = guard.text(b.text, 60000, true);
      else if (!words.any && title === cur.title) text = cur.text;  // (a colour, a column, a timing: the Studio's text stays exactly as it is)
      else {  // the web's line changes patched into the Studio's own text - its notes, blank lines and marks stay where they are
        const was = boardToText(cur.board, cur.title);
        text = typeof cur.text === 'string' && cur.text ? merge3(was, boardToText(board, title), cur.text).text : boardToText(board, title);
        if (!text.endsWith('\n')) text += '\n';
      }
      const approvers = Array.isArray(b.approvers) ? b.approvers.map((n) => guard.text(n, 60)).filter(Boolean).slice(0, 6) : cur.approvers || [];
      const words2 = wordsIn(b, cur);
      if (text === cur.text && title === cur.title && JSON.stringify(words2) === JSON.stringify(wordsOut(cur)) && JSON.stringify(board) === JSON.stringify(cur.board) && JSON.stringify(approvers) === JSON.stringify(cur.approvers || [])) return { rev, same: true };
      const up = { text, board, title, approvers, ...words2, rev: rev + 1, updatedAt: Timestamp.now(), editedFrom: web ? 'web' : 'studio',
        print: sha(JSON.stringify([cur.round, title, board, text])) };
      if (words.any) {  // what they approved is the words: a changed line (and its scene) waits for their approval again
        const approvals = { ...(cur.approvals || {}) };
        for (const k of [...words.lines, ...words.scenes]) delete approvals[k];
        Object.assign(up, { approvals, globalApprovals: [] });
        if (cur.status === 'approved') Object.assign(up, { status: 'open', approvedAt: null, approvedBy: [] });
      }
      t.update(ref, up);
      return { rev: rev + 1, text };
    });
    return out;
  }
  if (b.op === 'note') {  // his hand on the customer's comments, from the web: handled / not handled / deleted / his reply
    const out = await db().runTransaction(async (t) => {
      const cur = (await t.get(ref)).data();
      let comments = [...(cur.comments || [])];
      const cid = String(b.comment || '');
      if (b.act === 'resolve' || b.act === 'unresolve') comments = comments.map((c) => (c.id === cid ? { ...c, resolved: b.act === 'resolve' } : c));
      else if (b.act === 'delete') comments = comments.map((c) => (c.id === cid ? { ...c, gone: true } : c));
      else if (b.act === 'add') {
        const { ids: lineIds, quote: quoteOf } = targetsOf(cur);
        const text = guard.text(b.text, 2000, true);
        if (!text || !lineIds.has(b.lineId) || !/^c_[a-z0-9]{4,20}$/.test(cid) || comments.some((c) => c.id === cid)) throw new Stop('bad');
        const quote = quoteOf.get(b.lineId) || '';
        comments.push({ id: cid, lineId: b.lineId, sceneId: guard.text(b.sceneId, 40), author: guard.text(b.author, 60) || 'שלומי', text, createdAt: Date.now(), resolved: false, round: cur.round, quote: quote.slice(0, 300), key: '', owner: true });
      } else throw new Stop('act');
      t.update(ref, { comments, updatedAt: Timestamp.now() });
      return view(b.id, { ...cur, comments }, await castOf(cur.board));
    });
    return out;
  }
  if (b.op === 'get') {  // everything: every round's comments (with the line they were on), for the Reader / the session
    return { id: b.id, media: (r.media || []).map(mediaOut), link: linkOf(b.id, r), num: r.num || 0, of: r.of || 0, cslug: r.cslug || '', logo: r.logo || '', title: r.title, ...wordsOut(r), brand: r.brand || '', scriptKey: r.scriptKey || '', round: r.round, rev: r.rev || 1, updatedAt: r.updatedAt ? r.updatedAt.toMillis() : null, status: r.status, approvers: r.approvers || [],
      approvedBy: r.approvedBy || [], approvedAt: r.approvedAt ? r.approvedAt.toMillis() : null, people: r.people || [], sentAt: r.sentAt ? r.sentAt.toMillis() : null,
      comments: (r.comments || []).filter((c) => !c.gone).map(({ key, gone, ...c }) => c), text: r.text, board: r.board, fromBrand: brandOut(r), past: pastOf(r),
      choices: choicesOf(r.board, r.approvals) };  // the options the customer chooses from, each with who picked it
  }
  if (b.op === 'set') {  // approvers / title / open again / off (hide the link)
    const up = {};
    if (Array.isArray(b.approvers)) up.approvers = b.approvers.map((n) => guard.text(n, 60)).filter(Boolean).slice(0, 6);
    if (typeof b.title === 'string') up.title = guard.text(b.title, 160);
    if (typeof b.brand === 'string') up.brand = guard.text(b.brand, 80);
    if (typeof b.logo === 'string') { if (b.logo && !/^https:\/\//.test(b.logo)) throw new Stop('logo'); up.logo = guard.text(b.logo, 500); }
    if (b.of != null) up.of = numOf(b.of);
    if (b.num != null) up.num = numOf(b.num);
    if (typeof b.cslug === 'string') { if (b.cslug && !slugOk(b.cslug)) throw new Stop('cslug'); up.cslug = b.cslug; }
    if ((up.num || up.cslug) && (up.num ?? r.num) && (up.cslug ?? r.cslug)) {  // one script per address
      const other = await byAddress(up.cslug ?? r.cslug, String(up.num ?? r.num));
      if (other && other.id !== b.id) throw new Stop('taken', 409);
    }
    if (typeof b.off === 'boolean') up.off = b.off;
    if (b.lengthSec != null) { up.lengthSec = Math.max(0, Math.min(3600, Math.round(+b.lengthSec) || 0)); up.updatedAt = Timestamp.now(); }  // a set length (a scene of parallel talk the estimate can't know); 0 = estimated
    if (typeof b.qr === 'string') { up.qr = WORDS.qr(b.qr); up.updatedAt = Timestamp.now(); }  // the QR on the last end caption
    if (b.paces && typeof b.paces === 'object') {  // the Studio: each speaker's pace from the characters (the length the customer sees)
      up.paces = Object.fromEntries(Object.entries(b.paces).slice(0, 30).map(([n, w]) => [guard.text(n, 60), Math.round(+w)]).filter(([n, w]) => n && w >= 60 && w <= 600));
      up.updatedAt = admin.firestore.FieldValue.serverTimestamp();
    }
    if (b.faces && typeof b.faces === 'object') {  // the Studio: each speaker's face on the site (only the site's own pictures)
      up.faces = Object.fromEntries(Object.entries(b.faces).slice(0, 30).map(([n, u]) => [guard.text(n, 60), String(u || '')]).filter(([n, u]) => n && /^https:\/\/storage\.googleapis\.com\/shlomiverse-media\//.test(u) && u.length < 300));
      up.updatedAt = admin.firestore.FieldValue.serverTimestamp();
    }
    if (b.reopen) Object.assign(up, { status: 'open', approvedAt: null, approvedBy: [], globalApprovals: [] });
    await ref.update(up);
    return { ok: true, link: linkOf(b.id, { ...r, ...up }) };
  }
  throw new Stop('op');
}

async function handler(req, res) {
  res.set('Cache-Control', 'no-store'); res.set('X-Robots-Tag', 'noindex, nofollow');
  try {
    if (req.method === 'GET') {
      let id = String(req.query.id || '');
      let d = idOk(id) ? await col().doc(id).get() : null;
      if (!d && req.query.c) { d = await byAddress(String(req.query.c), String(req.query.s || '')); if (d) id = d.id; }
      if (!d || !d.exists || d.data().off) {
        if (await guard.limit(`script:miss:${guard.ip(req)}`, 40, guard.HOUR)) return res.status(429).json({ error: 'slow' });
        return res.status(404).json({ error: 'missing' });
      }
      const r = d.data(), n = Number(req.query.round);
      if (req.query.media) {   // one media file, for the page (a hidden one never - his own page reads it through mediaFile)
        const m = (r.media || []).find((x) => x.id === String(req.query.media));
        if (!m || m.hidden) return res.status(404).json({ error: 'missing' });
        const [buf] = await admin.storage().bucket(MEDIA_BUCKET).file(mediaPath(id, m)).download();
        res.set('Cache-Control', 'private, max-age=86400');
        return res.type({ png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', wav: 'audio/wav', mp4: 'video/mp4' }[m.ext] || 'application/octet-stream').send(buf);
      }
      if (n) {  // an earlier round, as it was: the script, the words around it and that round's comments (read-only)
        const x = (r.rounds || []).find((y) => y.n === n && y.board);
        if (!x || n >= r.round) return res.status(404).json({ error: 'missing' });
        const who = await castOf(x.board);
        return res.json({ id, n, at: x.at && x.at.toMillis ? x.at.toMillis() : null, title: x.title, ...x.board, subtitle: x.subtitle || '', description: x.description || '', pov: x.pov || '', caption: x.caption || '', end: endsOf(x.end),
          faces: who.faces, pages: who.pages, comments: (r.comments || []).filter((c) => c.round === n && !c.gone).map(({ key, gone, ...c }) => c) });
      }
      return res.json(view(id, r, await castOf(r.board)));
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const b = req.body || {};
    if (req.get('authorization')) {
      if (!ownerOk(req)) { await guard.limit(`script:key:${guard.ip(req)}`, 5, guard.DAY); return res.status(401).json({ error: 'key' }); }
      return res.json(await owner(b));
    }
    if (b.op === 'review') return res.json(await review(b, req));
    if (b.op === 'brand') return res.json(await brandWords(b, req));
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    if (e instanceof Stop) return res.status(e.status).json({ error: e.message });
    console.error('verseScript', e);
    return res.status(500).json({ error: 'server' });
  }
}

exports.handler = handler;
exports.media = { add: mediaAdd, del: mediaDel, set: mediaSet, file: mediaFile, out: mediaOut };  // the verse MCP: add_script_media / remove / see
exports.owner = owner;  // the verse MCP (mcp.js save_script / get_script / list_scripts) - same ops, same rules, already past its own key check
exports._test = { boardToText, reconcile, cleanBoard, changedWords };
exports.castOf = castOf; exports.telegram = telegram;   // the concepts page (concepts.js): the cast's faces, his Telegram
exports.verseScript = onRequest({ region: 'europe-west1', maxInstances: 2, memory: '256MiB', timeoutSeconds: 30 }, handler);
