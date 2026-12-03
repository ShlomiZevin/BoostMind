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
// they type, a link with a random tail. Approved = closed: nothing changes until he sends a new round.
const crypto = require('crypto');
const admin = require('firebase-admin');
const { Timestamp } = require('firebase-admin/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const guard = require('./guard');

if (!admin.apps.length) admin.initializeApp();
const db = () => admin.firestore();
const SITE = 'https://shlomiverse.com';
const OWNER_KEY_SHA256 = require('./owner.json').ownerKeySha256;
const idOk = (s) => /^[a-z0-9][a-z0-9-]{3,60}$/.test(String(s || ''));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const rid = (n = 8) => crypto.randomBytes(n).toString('base64url').replace(/[-_]/g, '').slice(0, n);
class Stop extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const col = () => db().collection('scriptReviews');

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

// the board as the Storyboard draws it - only the fields it reads, capped
function cleanBoard(b) {
  const t = (v, n) => guard.text(v, n, true);
  const speakers = (Array.isArray(b && b.speakers) ? b.speakers : []).slice(0, 30).map((s) => ({
    id: guard.text(s.id, 40), name: guard.text(s.name, 40), color: guard.text(s.color, 20), bgColor: guard.text(s.bgColor, 20),
    ...(s.isDirection ? { isDirection: true } : {}), ...(s.isSilent ? { isSilent: true } : {}) }));
  const scenes = (Array.isArray(b && b.scenes) ? b.scenes : []).slice(0, 80).map((s) => ({
    id: guard.text(s.id, 40), title: guard.text(s.title, 200),
    lines: (Array.isArray(s.lines) ? s.lines : []).slice(0, 300).map((l) => ({
      id: guard.text(l.id, 40), type: l.type === 'direction' ? 'direction' : 'dialogue', ...(l.speaker ? { speaker: guard.text(l.speaker, 40) } : {}),
      text: t(l.text, 4000), ...(l.together ? { together: true } : {}), ...(l.fields ? { fields: Object.fromEntries(Object.entries(l.fields).slice(0, 6).map(([k, v]) => [guard.text(k, 30), t(v, 4000)])) } : {}) })),
  })).filter((s) => s.lines.length);
  if (!scenes.length) throw new Stop('empty');
  const columns = (Array.isArray(b.columns) && b.columns.length ? b.columns : [{ id: 'text', name: 'טקסט', width: '1fr' }]).slice(0, 4)
    .map((c) => ({ id: guard.text(c.id, 30), name: guard.text(c.name, 40), width: guard.text(c.width || '1fr', 10) }));
  return { speakers, scenes, columns };
}

// what the client's page gets: never the comment keys, never the Studio's raw text
function view(id, r) {
  return {
    id, title: r.title, subtitle: r.subtitle || '', description: r.description || '', brand: r.brand || '', logo: r.logo || '',
    round: r.round, rounds: r.maxRounds || 2, status: r.status, approvedAt: r.approvedAt ? r.approvedAt.toMillis() : null, approvedBy: r.approvedBy || [],
    sentAt: r.sentAt ? r.sentAt.toMillis() : null,
    ...r.board, approvers: r.approvers || [], approvals: r.approvals || {}, globalApprovals: r.globalApprovals || [],
    timing: { wordsPerSecond: 3, minDialogueSec: 1, minDirectionSec: 2 },
    comments: (r.comments || []).filter((c) => c.round === r.round && !c.gone).map(({ key, gone, ...c }) => c),
  };
}

// a reviewer's save: the Storyboard sends its whole state; only what is this reviewer's is taken -
// new comments written by them, deleting their own (with the key the page got when it wrote it), and their name in approvals
function merge(r, b) {
  const name = guard.text(b.name, 60);
  if (name.length < 2) throw new Stop('name');
  const lineIds = new Set(r.board.scenes.flatMap((s) => [s.id, ...s.lines.map((l) => l.id)]));
  const quoteOf = new Map(r.board.scenes.flatMap((s) => s.lines.map((l) => [l.id, l.text.slice(0, 300)])));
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
  for (const k of lineIds) {
    const on = Array.isArray(want[k]) && want[k].includes(name), list = (approvals[k] || []).filter((n) => n !== name);
    if (on) list.push(name);
    if (list.length) approvals[k] = list; else delete approvals[k];
  }
  const ga = (r.globalApprovals || []).filter((n) => n !== name);
  if (Array.isArray(b.globalApprovals) && b.globalApprovals.includes(name)) ga.push(name);
  return { name, fresh, comments: [...comments, ...fresh], approvals, globalApprovals: ga };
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
    const need = (r.approvers || []).length ? r.approvers : [m.name];
    const done = need.every((n) => m.globalApprovals.includes(n));
    const up = { comments: m.comments, approvals: m.approvals, globalApprovals: m.globalApprovals, updatedAt: Timestamp.now(),
      people: [...new Set([...(r.people || []), m.name])].slice(0, 30) };
    if (done) Object.assign(up, { status: 'approved', approvedAt: Timestamp.now(), approvedBy: m.globalApprovals, approvedPrint: r.print });
    t.update(ref, up);
    if (done) note = `התסריט "${r.title}" אושר (${m.globalApprovals.join(', ')}) - סבב ${r.round}`;
    else if (m.fresh.length && (!r.noticeAt || Date.now() - r.noticeAt.toMillis() > 10 * 60e3)) {
      note = `${m.name} הגיב/ה על "${r.title}":\n${m.fresh.map((c) => `- ${c.text}`).join('\n').slice(0, 800)}`;
      t.update(ref, { noticeAt: Timestamp.now() });
    }
    return { ...r, ...up };
  });
  if (note && !was.test) await telegram(`${note}\n${SITE}/script/${b.id}`);
  return view(b.id, out);
}

// ---- his side (the Studio / the session tools, his owner key) ----
async function owner(b) {
  if (b.op === 'list') {
    const s = await col().orderBy('sentAt', 'desc').limit(100).get();
    return { reviews: s.docs.map((d) => { const r = d.data(); return { id: d.id, title: r.title, brand: r.brand || '', scriptKey: r.scriptKey || '', round: r.round, status: r.status, off: !!r.off,
      sentAt: r.sentAt ? r.sentAt.toMillis() : null, comments: (r.comments || []).filter((c) => !c.gone).length, link: `${SITE}/script/${d.id}` }; }) };
  }
  if (b.op === 'send') {  // a new review (no id, or an id that doesn't exist yet) or the next round of one
    const board = cleanBoard(b.board || {});
    const text = guard.text(b.text, 60000, true);
    let id = String(b.id || '');
    if (id && !idOk(id)) throw new Stop('id');
    if (!id) id = `${String(b.slug || 'script').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'script'}-${rid(6).toLowerCase()}`;
    const ref = col().doc(id), d = await ref.get(), r = d.exists ? d.data() : null;
    const round = r ? r.round + 1 : 1, now = Timestamp.now();
    const meta = { title: guard.text(b.title, 160) || (r && r.title) || 'תסריט', subtitle: guard.text(b.subtitle, 200), description: guard.text(b.description, 3000, true),
      brand: guard.text(b.brand, 80), logo: /^https:\/\//.test(String(b.logo || '')) ? guard.text(b.logo, 500) : '' };
    for (const k of ['subtitle', 'description', 'brand', 'logo']) if (!meta[k] && r && r[k]) meta[k] = r[k];
    const approvers = Array.isArray(b.approvers) ? b.approvers.map((n) => guard.text(n, 60)).filter(Boolean).slice(0, 6) : (r && r.approvers) || [];
    const print = sha(JSON.stringify([round, meta.title, board, text]));
    const rec = { ...meta, board, text, print, round, maxRounds: Number(b.maxRounds) || (r && r.maxRounds) || 2, approvers, scriptKey: guard.text(b.scriptKey, 120) || (r && r.scriptKey) || '',
      status: 'open', approvals: {}, globalApprovals: [], approvedAt: null, approvedBy: [], sentAt: now, updatedAt: now, test: !!b.test,
      rounds: [...((r && r.rounds) || []), { n: round, at: now, print, text }].slice(-10), comments: (r && r.comments) || [], off: false };
    if (!r) rec.createdAt = now;
    await ref.set(rec, { merge: true });
    return { id, round, link: `${SITE}/script/${id}` };
  }
  const ref = col().doc(String(b.id || ''));
  const d = idOk(b.id) ? await ref.get() : null;
  if (!d || !d.exists) throw new Stop('missing', 404);
  const r = d.data();
  if (b.op === 'get') {  // everything: every round's comments (with the line they were on), for the Reader / the session
    return { id: b.id, link: `${SITE}/script/${b.id}`, title: r.title, brand: r.brand || '', scriptKey: r.scriptKey || '', round: r.round, status: r.status, approvers: r.approvers || [],
      approvedBy: r.approvedBy || [], approvedAt: r.approvedAt ? r.approvedAt.toMillis() : null, people: r.people || [], sentAt: r.sentAt ? r.sentAt.toMillis() : null,
      comments: (r.comments || []).filter((c) => !c.gone).map(({ key, gone, ...c }) => c), text: r.text, board: r.board };
  }
  if (b.op === 'set') {  // approvers / title / open again / off (hide the link)
    const up = {};
    if (Array.isArray(b.approvers)) up.approvers = b.approvers.map((n) => guard.text(n, 60)).filter(Boolean).slice(0, 6);
    if (typeof b.title === 'string') up.title = guard.text(b.title, 160);
    if (typeof b.off === 'boolean') up.off = b.off;
    if (b.reopen) Object.assign(up, { status: 'open', approvedAt: null, approvedBy: [], globalApprovals: [] });
    if (typeof b.resolve === 'string') up.comments = (r.comments || []).map((c) => (c.id === b.resolve ? { ...c, resolved: true } : c));
    await ref.update(up);
    return { ok: true };
  }
  throw new Stop('op');
}

async function handler(req, res) {
  res.set('Cache-Control', 'no-store'); res.set('X-Robots-Tag', 'noindex, nofollow');
  try {
    if (req.method === 'GET') {
      const id = String(req.query.id || '');
      const d = idOk(id) ? await col().doc(id).get() : null;
      if (!d || !d.exists || d.data().off) {
        if (await guard.limit(`script:miss:${guard.ip(req)}`, 40, guard.HOUR)) return res.status(429).json({ error: 'slow' });
        return res.status(404).json({ error: 'missing' });
      }
      return res.json(view(id, d.data()));
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const b = req.body || {};
    if (req.get('authorization')) {
      if (!ownerOk(req)) { await guard.limit(`script:key:${guard.ip(req)}`, 5, guard.DAY); return res.status(401).json({ error: 'key' }); }
      return res.json(await owner(b));
    }
    if (b.op === 'review') return res.json(await review(b, req));
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    if (e instanceof Stop) return res.status(e.status).json({ error: e.message });
    console.error('verseScript', e);
    return res.status(500).json({ error: 'server' });
  }
}

exports.handler = handler;
exports.verseScript = onRequest({ region: 'europe-west1', maxInstances: 2, memory: '256MiB', timeoutSeconds: 30 }, handler);
