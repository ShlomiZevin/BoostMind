// Concepts for a customer (his ask, 2026-12-08: "we realized that maybe better for next time to have first concept suggestions...
// I rather have it organized"): a set of directions for the whole collab - not for one video - that Shlomi shows the brand before
// any script. Light on purpose (the script is the heavy page): a card per concept - כותרת (title), תיאור (hook), פירוט (what),
// דגש שיווקי (why), ציטוט לדוגמה (line, optional), the cast - and ONE button: the company picks the direction ("נבחר"; saved at
// once, no name asked - it's a company, his ask same day; he gets a Telegram), up to `max` of them (the videos left to make).
// Comments since 2026-12-08 (their first notes were good - his ask: "let's add comments on this page, and let me answer, like the
// script"): on a concept or on the whole set (k ''), Shlomi answers on the page (his key) or through the MCP. And the order at the
// bottom: squares of the chosen concepts -> video slots after the ones already made (`made`), at most `max`.
//   Firestore conceptSets/<id>: {customer, cslug, brand, logo, num (the set's number for this customer: /collab/<c>/concepts/<n>),
//   title, intro, concepts [{k, title, hook, what, cast [names], line, why, img}], picks {k: [names]}, people, rev, by, off, test,
//   plan [{k, note}] - the order of the next videos (the company sets it at the bottom of the page, or his ChatGPT), max (how many
//   videos are left to order - also the most directions they can choose; unset = all), made [titles of videos already made in this
//   collab - the first slots, fixed], comments [{id, k ('' = the whole set), author, text, at, owner, resolved, kh (hash of the
//   writer's key - lets them delete their own), gone}]}
// The page: public/concepts/index.html (the customer's /collab/<c>/concepts/<n>, his /customers/<c>/concepts/<n> with his key).
// Written by his ChatGPT through the verse MCP (save_concepts / get_concepts / set_concept_picture) - same ops as his key here.
const crypto = require('crypto');
const admin = require('firebase-admin');
const { Timestamp } = require('firebase-admin/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const guard = require('./guard');
const customers = require('./customers');

if (!admin.apps.length) admin.initializeApp();
const db = () => admin.firestore();
const col = () => db().collection('conceptSets');
const SITE = 'https://shlomiverse.com';
const OWNER_KEY_SHA256 = require('./owner.json').ownerKeySha256;
const idOk = (s) => /^[a-z0-9][a-z0-9-]{3,60}$/.test(String(s || ''));
const slugOk = (s) => /^[a-z0-9][a-z0-9-]{1,39}$/.test(String(s || ''));
const rid = (n = 6) => crypto.randomBytes(n).toString('base64url').replace(/[-_]/g, '').toLowerCase().slice(0, n);
class Stop extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const LETTERS = 'אבגדהוזחטי';
const linkOf = (r) => `${SITE}/collab/${r.cslug}/concepts/${r.num}`;
const mineOf = (r) => `${SITE}/customers/${r.cslug}/concepts/${r.num}`;
const ms = (t) => (t && t.toMillis ? t.toMillis() : null);

function ownerOk(req) {
  const a = req.get('authorization') || '';
  if (!a.startsWith('Key ') || a.length > 600) return false;
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(a.slice(4)).digest(), Buffer.from(OWNER_KEY_SHA256, 'hex'));
}

// one concept, cleaned: every field is short text; cast = resident names (their faces come from the verse)
function cleanConcept(c, had) {
  const t = (v, n, ml) => guard.text(v, n, ml).trim();
  const k = /^[a-z0-9]{3,12}$/.test(String(c.id || c.k || '')) && had.has(String(c.id || c.k)) ? String(c.id || c.k) : rid(6);
  return { k, title: t(c.title, 80), hook: t(c.hook, 300, true), what: t(c.what, 2000, true), cast: (Array.isArray(c.cast) ? c.cast : String(c.cast || '').split(/[,،\n]/)).map((x) => t(x, 40)).filter(Boolean).slice(0, 6),
    line: t(c.line, 300, true), why: t(c.why, 800, true), img: /^https:\/\/storage\.googleapis\.com\/shlomiverse-media\//.test(String(c.img || '')) ? String(c.img) : '' };
}

// the order: [{concept: its id or letter, note}] in video order -> [{k, note}] (only concepts in the set)
function cleanPlan(plan, concepts) {
  if (!Array.isArray(plan)) return null;
  return plan.slice(0, 20).map((p) => {
    const ref = String((p && (p.concept || p.k || p.id)) || '').trim(), i = LETTERS.indexOf(ref.replace(/['׳"]/g, ''));
    const c = concepts.find((x) => x.k === ref) || (ref.length <= 2 && i >= 0 ? concepts[i] : null) || concepts.find((x) => x.title === ref);
    return c ? { k: c.k, note: guard.text(p.note, 300, true).trim() } : null;
  }).filter(Boolean);
}

// what the page gets: the concepts with their letter and the cast's faces, the picks
async function view(id, r) {
  const names = [...new Set((r.concepts || []).flatMap((c) => c.cast || []))];
  let faces = {}, pages = {};
  try { ({ faces, pages } = names.length ? await require('./scriptreview').castOf({ speakers: names.map((name) => ({ name })) }) : { faces: {}, pages: {} }); } catch (e) { console.error('concepts faces', e.message); }
  return { id, title: r.title, intro: r.intro || '', brand: r.brand || '', logo: r.logo || '', cslug: r.cslug, num: r.num, link: linkOf(r), rev: r.rev || 1, updatedAt: ms(r.updatedAt),
    concepts: (r.concepts || []).map((c, i) => ({ ...c, letter: LETTERS[i] || String(i + 1), faces: Object.fromEntries((c.cast || []).filter((n) => faces[n]).map((n) => [n, faces[n]])), pages: Object.fromEntries((c.cast || []).filter((n) => pages[n]).map((n) => [n, pages[n]])) })),
    picks: r.picks || {}, plan: (r.plan || []).filter((p) => (r.concepts || []).some((c) => c.k === p.k)), max: maxOf(r), made: r.made || [],
    comments: (r.comments || []).filter((c) => !c.gone).map(({ kh, gone, ...c }) => c) };
}
const maxOf = (r) => Math.max(1, Math.min(10, Number(r.max) || (r.concepts || []).length || 1));
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const titleOf = (r, k) => { const i = (r.concepts || []).findIndex((c) => c.k === k); return i < 0 ? '' : `${LETTERS[i]}. ${r.concepts[i].title}`; };
async function byAddress(c, n) {
  if (!slugOk(c) || !/^\d{1,3}$/.test(String(n || ''))) return null;
  const s = await col().where('cslug', '==', c).limit(50).get();
  return s.docs.find((d) => !d.data().off && String(d.data().num) === String(n)) || null;
}

// the company's tap: this direction is chosen (or not any more). Saved at once, he hears about it on Telegram. The name their
// script page knows goes along when there is one (for him); none = the brand's name
async function pick(b, req) {
  if (await guard.limit(`concepts:pick:${guard.ip(req)}`, 120, guard.HOUR)) throw new Stop('slow', 429);
  const ref = col().doc(String(b.id || ''));
  let note = '';
  const out = await db().runTransaction(async (t) => {
    const d = idOk(b.id) ? await t.get(ref) : null;
    if (!d || !d.exists || d.data().off) throw new Stop('missing', 404);
    const r = d.data(), c = (r.concepts || []).find((x) => x.k === String(b.k || ''));
    if (!c) throw new Stop('concept');
    const typed = guard.text(b.name, 60).trim(), name = typed.length >= 2 ? typed : r.brand || 'הלקוח';
    const picks = { ...(r.picks || {}) }, was = picks[c.k] || [];
    if (b.on && !was.length && Object.values(picks).filter((x) => x && x.length).length >= maxOf(r)) throw new Stop('max', 409);
    if (b.on) picks[c.k] = [...new Set([...was, name])]; else delete picks[c.k];   // off = the company un-picks it (whoever picked)
    if (b.on && !was.length) note = `${r.brand || r.cslug} בחרו בכיוון "${c.title}"${typed.length >= 2 ? ` (${typed})` : ''}`;
    else if (!b.on && was.length) note = `${r.brand || r.cslug} ביטלו את הבחירה בכיוון "${c.title}"`;
    const plan = b.on ? r.plan || [] : (r.plan || []).filter((p) => p.k !== c.k);   // un-chosen = out of the order too
    t.update(ref, { picks, plan, people: [...new Set([...(r.people || []), name])].slice(0, 30), updatedAt: Timestamp.now() });
    return { ...r, picks, plan };
  });
  if (note && !out.test) await require('./scriptreview').telegram(`${note}\n${mineOf(out)}`);
  return view(b.id, out);
}

// a comment from the brand: on a concept (k) or the whole set (k ''); ckey = the page's own secret, so it can delete its own later
async function comment(b, req) {
  if (await guard.limit(`concepts:comment:${guard.ip(req)}`, 60, guard.HOUR)) throw new Stop('slow', 429);
  const text = guard.text(b.text, 2000, true).trim(), ckey = String(b.ckey || '');
  if (!text || !/^[a-z0-9]{16,40}$/.test(ckey)) throw new Stop('bad');
  const ref = col().doc(String(b.id || ''));
  let note = '';
  const out = await db().runTransaction(async (t) => {
    const d = idOk(b.id) ? await t.get(ref) : null;
    if (!d || !d.exists || d.data().off) throw new Stop('missing', 404);
    const r = d.data(), k = String(b.k || '');
    if (k && !(r.concepts || []).some((c) => c.k === k)) throw new Stop('concept');
    const comments = r.comments || [];
    if (comments.length >= 400) throw new Stop('full', 429);
    const typed = guard.text(b.name, 60).trim();
    const c = { id: `n_${rid(8)}`, k, author: typed.length >= 2 ? typed : r.brand || 'הלקוח', text, at: Date.now(), owner: false, resolved: false, kh: sha(ckey).slice(0, 24) };
    note = `${r.brand || r.cslug} - הערה על ${k ? `"${titleOf(r, k)}"` : 'הכיוונים'}:\n${text.slice(0, 600)}`;
    t.update(ref, { comments: [...comments, c], updatedAt: Timestamp.now() });
    return { r: { ...r, comments: [...comments, c] }, cid: c.id };
  });
  if (!out.r.test) await require('./scriptreview').telegram(`${note}\n${mineOf(out.r)}`).catch(() => {});
  return { ...(await view(b.id, out.r)), cid: out.cid };   // cid: the page keeps it - its own comments can be deleted
}
// the brand deletes its own comment (the page's key must match the one that wrote it)
async function uncomment(b) {
  const ref = col().doc(String(b.id || ''));
  const out = await db().runTransaction(async (t) => {
    const d = idOk(b.id) ? await t.get(ref) : null;
    if (!d || !d.exists || d.data().off) throw new Stop('missing', 404);
    const r = d.data(), kh = sha(String(b.ckey || '')).slice(0, 24);
    const c = (r.comments || []).find((x) => x.id === String(b.cid || ''));
    if (!c || c.owner || c.kh !== kh) throw new Stop('bad');
    const comments = r.comments.map((x) => (x.id === c.id ? { ...x, gone: true } : x));
    t.update(ref, { comments, updatedAt: Timestamp.now() });
    return { ...r, comments };
  });
  return view(b.id, out);
}
// the brand's order at the bottom: the chosen concepts in video order, at most max. He hears once the slots are full
async function order(b, req) {
  if (await guard.limit(`concepts:order:${guard.ip(req)}`, 300, guard.HOUR)) throw new Stop('slow', 429);
  const ref = col().doc(String(b.id || ''));
  let note = '';
  const out = await db().runTransaction(async (t) => {
    const d = idOk(b.id) ? await t.get(ref) : null;
    if (!d || !d.exists || d.data().off) throw new Stop('missing', 404);
    const r = d.data(), picked = new Set(Object.entries(r.picks || {}).filter(([, v]) => v && v.length).map(([k]) => k));
    const ks = [...new Set((Array.isArray(b.ks) ? b.ks : []).map(String))];
    if (ks.length > maxOf(r) || ks.some((k) => !picked.has(k))) throw new Stop('order');
    const notes = new Map((r.plan || []).map((p) => [p.k, p.note || '']));
    const plan = ks.map((k) => ({ k, note: notes.get(k) || '' }));
    const was = (r.plan || []).map((p) => p.k).join(','), first = (r.made || []).length;
    if (plan.length === maxOf(r) && ks.join(',') !== was) note = `${r.brand || r.cslug} קבעו את סדר הקמפיין:\n${ks.map((k, i) => `סרטון ${first + i + 1}: ${titleOf(r, k)}`).join('\n')}`;
    t.update(ref, { plan, updatedAt: Timestamp.now() });
    return { ...r, plan };
  });
  if (note && !out.test) await require('./scriptreview').telegram(`${note}\n${mineOf(out)}`).catch(() => {});
  return view(b.id, out);
}

// ---- his side (his key, and the MCP) ----
async function owner(b) {
  if (b.op === 'list') {
    let q = col();
    if (slugOk(b.customer)) q = q.where('cslug', '==', b.customer);
    const s = await q.limit(100).get();
    return { sets: s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((r) => !r.off && (b.test || !r.test))
      .map((r) => ({ id: r.id, title: r.title, brand: r.brand, cslug: r.cslug, num: r.num, concepts: (r.concepts || []).length, rev: r.rev || 1,
        liked: (r.concepts || []).filter((c) => ((r.picks || {})[c.k] || []).length).map((c) => c.title), open: (r.comments || []).filter((c) => !c.gone && !c.owner && !c.resolved).length,
        link: linkOf(r), mine: mineOf(r), updatedAt: ms(r.updatedAt) }))
      .sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0)) };
  }
  if (b.op === 'save') {   // a new set (no id) or its next version (id + baseRev)
    const concepts = Array.isArray(b.concepts) ? b.concepts : null;
    if (b.id) {
      const ref = col().doc(String(b.id));
      return db().runTransaction(async (t) => {
        const d = idOk(b.id) ? await t.get(ref) : null;
        if (!d || !d.exists) throw new Stop('missing', 404);
        const r = d.data(), rev = r.rev || 1;
        if (b.baseRev != null && Number(b.baseRev) !== rev) throw new Stop('changed', 409);
        const up = { rev: rev + 1, updatedAt: Timestamp.now(), by: guard.text(b.by, 40) || r.by || '' };
        if (typeof b.title === 'string' && b.title.trim()) up.title = guard.text(b.title, 120).trim();
        if (typeof b.intro === 'string') up.intro = guard.text(b.intro, 2000, true).trim();
        if (concepts) {
          const had = new Set((r.concepts || []).map((c) => c.k)), old = new Map((r.concepts || []).map((c) => [c.k, c]));
          up.concepts = concepts.slice(0, 10).map((c) => { const x = cleanConcept(c, had); if (!x.img && old.has(x.k) && c.img === undefined) x.img = old.get(x.k).img || ''; return x; }).filter((c) => c.title);
          if (!up.concepts.length) throw new Stop('empty');
          const keep = new Set(up.concepts.map((c) => c.k));
          up.picks = Object.fromEntries(Object.entries(r.picks || {}).filter(([k]) => keep.has(k)));   // a removed concept's likes go with it
        }
        const plan = cleanPlan(b.plan, up.concepts || r.concepts || []);
        if (plan) up.plan = plan;
        if (b.max != null) up.max = Math.max(1, Math.min(10, Number(b.max) || 1));
        if (Array.isArray(b.made)) up.made = b.made.map((x) => guard.text(x, 80).trim()).filter(Boolean).slice(0, 10);
        t.update(ref, up);
        return { id: b.id, rev: rev + 1, link: linkOf(r), mine: mineOf(r) };
      });
    }
    const cu = await customers.find(b.customer);
    if (!cu) throw new Stop('customer');
    if (!concepts || !concepts.length) throw new Stop('empty');
    const list = concepts.slice(0, 10).map((c) => cleanConcept(c, new Set())).filter((c) => c.title);
    if (!list.length) throw new Stop('empty');
    const s = await col().where('cslug', '==', cu.id).get();
    const num = Math.max(0, ...s.docs.filter((d) => !d.data().test).map((d) => d.data().num || 0)) + 1;
    const f = await customers.forScripts(cu.id).catch(() => null);
    const id = `${cu.id}-concepts-${rid(5)}`.slice(0, 60), now = Timestamp.now();
    const rec = { customer: cu.id, cslug: cu.id, brand: cu.name, logo: (f && f.logo) || '', num: b.test ? 900 + Math.floor(Math.random() * 99) : num,
      title: guard.text(b.title, 120).trim() || 'כיוונים לשיתוף הפעולה', intro: guard.text(b.intro, 2000, true).trim(), concepts: list, picks: {}, people: [], plan: cleanPlan(b.plan, list) || [],
      rev: 1, by: guard.text(b.by, 40), createdAt: now, updatedAt: now, off: false, test: !!b.test, comments: [],
      made: Array.isArray(b.made) ? b.made.map((x) => guard.text(x, 80).trim()).filter(Boolean).slice(0, 10) : [] };
    if (b.max != null) rec.max = Math.max(1, Math.min(10, Number(b.max) || 1));
    await col().doc(id).set(rec);
    return { id, rev: 1, link: linkOf(rec), mine: mineOf(rec) };
  }
  const ref = col().doc(String(b.id || ''));
  const d = idOk(b.id) ? await ref.get() : null;
  if (!d || !d.exists) throw new Stop('missing', 404);
  const r = d.data();
  if (b.op === 'get') return { ...(await view(d.id, r)), mine: mineOf(r), people: r.people || [], by: r.by || '', off: !!r.off };
  if (b.op === 'picture') {   // a concept's picture: the bytes (from the MCP / his upload) -> 1280x720 jpg in the media bucket
    const c = (r.concepts || []).find((x) => x.k === String(b.k || ''));
    if (!c) throw new Stop('concept');
    const buf = Buffer.isBuffer(b.buf) ? b.buf : null;
    if (!buf || buf.length > 20e6) throw new Stop('image');
    const jpg = await require('sharp')(buf).rotate().resize(1280, 720, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    const name = `customers/${r.cslug}/concepts/${d.id}-${c.k}-${rid(4)}.jpg`;
    await admin.storage().bucket('shlomiverse-media').file(name).save(jpg, { contentType: 'image/jpeg', resumable: false, metadata: { cacheControl: 'public, max-age=31536000, immutable' } });
    const img = `https://storage.googleapis.com/shlomiverse-media/${name}`;
    await ref.update({ concepts: r.concepts.map((x) => (x.k === c.k ? { ...x, img } : x)), rev: (r.rev || 1) + 1, updatedAt: Timestamp.now() });
    return { img, title: c.title, link: linkOf(r) };
  }
  if (b.op === 'note') {   // his hand on the comments: his answer (add, on a concept / the set / under a comment), handled, deleted
    return db().runTransaction(async (t) => {
      const cur = (await t.get(ref)).data();
      let comments = [...(cur.comments || [])];
      const cid = String(b.cid || '');
      if (b.act === 'resolve' || b.act === 'unresolve') comments = comments.map((c) => (c.id === cid ? { ...c, resolved: b.act === 'resolve' } : c));
      else if (b.act === 'delete') comments = comments.map((c) => (c.id === cid ? { ...c, gone: true } : c));
      else if (b.act === 'add') {
        const text = guard.text(b.text, 2000, true).trim(), to = b.to ? comments.find((c) => c.id === String(b.to) && !c.gone) : null;
        const k = to ? to.k : String(b.k || '');
        if (!text || (b.to && !to) || (k && !(cur.concepts || []).some((c) => c.k === k))) throw new Stop('bad');
        comments.push({ id: `n_${rid(8)}`, k, to: to ? to.id : '', author: guard.text(b.author, 60) || 'שלומי', text, at: Date.now(), owner: true, resolved: false });
        if (to && b.handled) comments = comments.map((c) => (c.id === to.id ? { ...c, resolved: true } : c));
      } else throw new Stop('op');
      t.update(ref, { comments, updatedAt: Timestamp.now() });
      return { ...(await view(d.id, { ...cur, comments })), mine: mineOf(cur) };
    });
  }
  if (b.op === 'set') {   // hide the link (off) or bring it back
    if (typeof b.off === 'boolean') await ref.update({ off: b.off, updatedAt: Timestamp.now() });
    return { ok: true };
  }
  throw new Stop('op');
}

async function handler(req, res) {
  res.set('Cache-Control', 'no-store'); res.set('X-Robots-Tag', 'noindex, nofollow');
  try {
    if (req.method === 'GET') {
      let d = idOk(req.query.id) ? await col().doc(String(req.query.id)).get() : null;
      if (!d && req.query.c) d = await byAddress(String(req.query.c), String(req.query.n || ''));
      if (!d || !d.exists || d.data().off) {
        if (await guard.limit(`concepts:miss:${guard.ip(req)}`, 40, guard.HOUR)) return res.status(429).json({ error: 'slow' });
        return res.status(404).json({ error: 'missing' });
      }
      return res.json(await view(d.id, d.data()));
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const b = req.body || {};
    if (req.get('authorization')) {
      if (!ownerOk(req)) { await guard.limit(`concepts:key:${guard.ip(req)}`, 5, guard.DAY); return res.status(401).json({ error: 'key' }); }
      return res.json(await owner({ ...b, buf: undefined }));
    }
    if (b.op === 'pick') return res.json(await pick(b, req));
    if (b.op === 'comment') return res.json(await comment(b, req));
    if (b.op === 'uncomment') return res.json(await uncomment(b));
    if (b.op === 'order') return res.json(await order(b, req));
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    if (e instanceof Stop) return res.status(e.status).json({ error: e.message });
    console.error('verseConcepts', e);
    return res.status(500).json({ error: 'server' });
  }
}

// the customer page's list (Backstage → לקוחות): their concept sets
async function ofCustomer(id) { return slugOk(id) ? (await owner({ op: 'list', customer: id })).sets : []; }

module.exports = { owner, ofCustomer, byAddress, linkOf, handler, LETTERS,
  verseConcepts: onRequest({ region: 'europe-west1', maxInstances: 2, memory: '512MiB', timeoutSeconds: 60 }, handler) };

// ---- the verse MCP (his ChatGPT writes the concepts): get_concepts / save_concepts / set_concept_picture ----
const uerr = (m) => { const e = new Error(m); e.user = true; return e; };
const MCP_ERR = { missing: 'No such concept set - see get_concepts with the customer.', changed: 'The concepts changed since you read them - read them again (get_concepts) and save with its rev as base_rev.',
  customer: 'No such customer - see list_customers.', bad: 'No such comment (or no text) - use the comment ids get_concepts gives.', empty: 'No concepts - give at least one, each with a title.', concept: 'No such concept in this set - use its id or letter from get_concepts.', image: 'The picture is missing or over 20 MB.' };
async function run(b) { try { return await owner(b); } catch (e) { if (e instanceof Stop && MCP_ERR[e.message]) throw uerr(MCP_ERR[e.message]); throw e; } }
async function mcpGet(a) {
  if (!a.concepts_id) {
    if (!a.customer) throw uerr('Give concepts_id, or a customer to list their concept sets.');
    const cu = await customers.find(a.customer);
    if (!cu) throw uerr(MCP_ERR.customer);
    const { sets } = await run({ op: 'list', customer: cu.id });
    return sets.length ? `${sets.map((s) => `- ${s.id} | ${s.title} | ${s.concepts} concepts | rev ${s.rev}${s.liked.length ? ` | they chose: ${s.liked.join(', ')}` : ''} | ${s.link}`).join('\n')}\n\nget_concepts with concepts_id = the concepts in full.` : `No concept sets for ${cu.name} yet - save_concepts makes one.`;
  }
  const r = await run({ op: 'get', id: String(a.concepts_id) });
  const by = (k) => r.concepts.find((c) => c.k === k);
  const out = [`# ${r.title}`, `Concepts id: ${r.id} | ${r.brand} | rev ${r.rev} (base_rev for your next save_concepts) | the brand's page: ${r.link} | Shlomi's: ${r.mine}`,
    `Intro (Shlomi's note on top): ${r.intro || '-'}`, ''];
  for (const c of r.concepts) {
    const chosen = r.picks[c.k] || [];
    out.push(`## ${c.letter}. ${c.title}  [id: ${c.k}]`, `Description (תיאור, hook): ${c.hook || '-'}`, `Details (פירוט, what): ${c.what || '-'}`, `Marketing point (דגש שיווקי, why): ${c.why || '-'}`, `Sample quote (ציטוט לדוגמה, line): ${c.line || '-'}`, `Cast: ${(c.cast || []).join(', ') || '-'}`,
      `Picture: ${c.img ? 'yes' : 'none (set_concept_picture)'}`, `Chosen by the brand: ${chosen.length ? `YES (${chosen.join(', ')})` : 'no'}`, ...notesOf(r, c.k), '');
  }
  const first = r.made.length;
  out.push(`## Comments on the whole set`, ...(notesOf(r, '').length ? notesOf(r, '') : ['none']), '',
    `## The order (which concept in which video) - the brand sets it at the bottom of its page, up to ${r.max} videos; they can choose at most ${r.max} directions`,
    ...r.made.map((t, i) => `Video ${i + 1}: ${t} (already made)`),
    ...(r.plan.length ? r.plan.map((p, i) => `Video ${first + i + 1}: ${by(p.k).letter}. ${by(p.k).title}${p.note ? ` - ${p.note}` : ''}`) : ['Not set yet.']));
  return out.join('\n');
}
// the comments on one concept (k) or the whole set (''), oldest first: [id] who, when (handled)/(OPEN): text
function notesOf(r, k) {
  const list = (r.comments || []).filter((c) => c.k === k);
  if (!list.length) return [];
  const when = (t) => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  return ['Comments:', ...list.map((c) => `- [${c.id}] ${c.owner ? `Shlomi (${c.author})` : `${c.author} (the brand)`}, ${when(c.at)}${c.to ? `, answering ${c.to}` : ''}${c.owner ? '' : c.resolved ? ' (handled)' : ' (OPEN)'}: ${c.text.replace(/\s*\n\s*/g, ' / ')}`)];
}
async function mcpComment(a) {
  const r = await run({ op: 'get', id: String(a.concepts_id || '') });
  let k = '';
  if (!a.reply_to && a.concept) {
    const ref = String(a.concept).trim(), i = LETTERS.indexOf(ref.replace(/['׳"]/g, ''));
    const c = r.concepts.find((x) => x.k === ref) || (ref.length <= 2 && i >= 0 ? r.concepts[i] : null);
    if (!c) throw uerr(MCP_ERR.concept);
    k = c.k;
  }
  const v = await run({ op: 'note', id: r.id, act: 'add', text: a.text, to: a.reply_to || '', k, handled: !!a.mark_handled, author: 'שלומי' });
  return `Posted as Shlomi on ${v.link} - they see it when they open the page (nothing was sent to them).`;
}
// the cast must be residents of the verse (their faces show on the card): any name not found is said back to ChatGPT
async function castNote(id) {
  const r = await owner({ op: 'get', id });
  const miss = [...new Set(r.concepts.flatMap((c) => (c.cast || []).filter((n) => !(c.faces || {})[n])))];
  return miss.length ? `\nNot found in the verse (no face on the card): ${miss.join(', ')} - use the resident's name exactly as get_character / list_characters gives it, and save again.` : '';
}
async function mcpSave(a) {
  const base = { title: a.title, intro: a.intro, concepts: a.concepts, plan: a.plan, max: a.videos_to_order, made: a.made_videos, by: 'chatgpt' };
  if (a.concepts_id) {
    if (a.base_rev == null) throw uerr('A change needs base_rev - the rev get_concepts (or your last save_concepts) gave.');
    const r = await run({ op: 'save', id: String(a.concepts_id), baseRev: Number(a.base_rev), ...base });
    return `Saved - rev ${r.rev}. The brand's page: ${r.link} (Shlomi's view: ${r.mine}).\nNext change: save_concepts with concepts_id "${r.id}" and base_rev ${r.rev}.${await castNote(r.id)}`;
  }
  if (!a.customer) throw uerr('A new concept set needs the customer (list_customers).');
  const r = await run({ op: 'save', customer: a.customer, ...base });
  return `Saved a new concept set (id ${r.id}, rev 1). The brand's page: ${r.link} - they see nothing until Shlomi sends them the link himself. Shlomi's view: ${r.mine}.\nNext change: save_concepts with concepts_id "${r.id}" and base_rev 1. A picture per concept: set_concept_picture.${await castNote(r.id)}`;
}
async function mcpPicture(a) {
  const r = await run({ op: 'get', id: String(a.concepts_id || '') });
  const ref = String(a.concept || '').trim(), i = LETTERS.indexOf(ref.replace(/['׳"]/g, ''));
  const c = r.concepts.find((x) => x.k === ref) || (ref.length <= 2 && i >= 0 ? r.concepts[i] : null);
  if (!c) throw uerr(MCP_ERR.concept);
  const img = a.image, url = (img && typeof img === 'object' ? img.download_url || img.url : typeof img === 'string' && /^https?:/.test(img) ? img : '') || a.image_url || '';
  if (!/^https:\/\//.test(url)) throw uerr(`I did not receive the picture itself${img ? ' (only a reference, without a link to download)' : ''} - pass the generated image in "image", or a public https link in "image_url".`);
  let buf;
  try { const x = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30000) }); if (!x.ok) throw new Error(`HTTP ${x.status}`); buf = Buffer.from(await x.arrayBuffer()); } catch (e) { throw uerr(`Could not download the picture (${e.message}).`); }
  const out = await run({ op: 'picture', id: r.id, k: c.k, buf });
  return `Set the picture of ${c.letter}. ${c.title} (cropped 16:9). ${out.link}`;
}
Object.assign(module.exports, { mcpGet, mcpSave, mcpPicture, mcpComment });
