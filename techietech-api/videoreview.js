// A customer's video for their comments (his ask, 2026-12-09: "a page that shows the first video for comments - the video and their
// comments, that's it"; and "I need to put my own notes there before the comments - thoughts, directions, links to things to
// download"). One page per video of the collab: /collab/<c>/videos/<n> (theirs), /customers/<c>/videos/<n> (his, with his key).
// Each new cut is a version (v1, v2...) on the same page; a comment belongs to a version and, when written while watching, to a
// moment in it (t = seconds; null = on the whole video). His words above the comments: per version, a note + links (a file to
// download, a reference) - he writes them on the page itself (his key).
//   Firestore videoReviews/<id>: {customer, cslug, brand, logo, num, title, versions [{n, url, poster, w, h, dur, at, note, links
//   [{label, url}]}], comments [{id, v, t, to, author, text, at, owner, resolved, kh, gone}], test, off, createdAt, updatedAt}
// Files: the video and its poster in the public media bucket under a random name (customers/<c>/videos/...) - uploaded by
// scripts/collab/video.mjs (the Studio's upload: node scripts/collab/video.mjs push <file> --customer <c> --num <n>).
// The page: public/collab/video/index.html. API: /video-api (verseVideoReview).
const crypto = require('crypto');
const admin = require('firebase-admin');
const { Timestamp } = require('firebase-admin/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const guard = require('./guard');
const customers = require('./customers');

if (!admin.apps.length) admin.initializeApp();
const db = () => admin.firestore();
const col = () => db().collection('videoReviews');
const SITE = 'https://shlomiverse.com';
const MEDIA = 'https://storage.googleapis.com/shlomiverse-media/';
const OWNER_KEY_SHA256 = require('./owner.json').ownerKeySha256;
const idOk = (s) => /^[a-z0-9][a-z0-9-]{3,60}$/.test(String(s || ''));
const slugOk = (s) => /^[a-z0-9][a-z0-9-]{1,39}$/.test(String(s || ''));
const rid = (n = 6) => crypto.randomBytes(n).toString('base64url').replace(/[-_]/g, '').toLowerCase().slice(0, n);
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const ms = (t) => (t && t.toMillis ? t.toMillis() : t || null);
class Stop extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const linkOf = (r) => `${SITE}/collab/${r.cslug}/videos/${r.num}`;
const mineOf = (r) => `${SITE}/customers/${r.cslug}/videos/${r.num}`;
const tg = (t) => require('./scriptreview').telegram(t).catch(() => {});
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function ownerOk(req) {
  const a = req.get('authorization') || '';
  if (!a.startsWith('Key ') || a.length > 600) return false;
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(a.slice(4)).digest(), Buffer.from(OWNER_KEY_SHA256, 'hex'));
}
const cleanLinks = (l) => (Array.isArray(l) ? l : []).slice(0, 12).map((x) => ({ label: guard.text(x && x.label, 80).trim(), url: String((x && x.url) || '').trim().slice(0, 600) }))
  .filter((x) => /^https:\/\/\S+$/i.test(x.url)).map((x) => ({ ...x, label: x.label || 'קישור' }));

function view(id, r) {
  return { id, title: r.title || '', brand: r.brand || '', logo: r.logo || '', cslug: r.cslug, num: r.num, link: linkOf(r), updatedAt: ms(r.updatedAt),
    versions: (r.versions || []).map((v) => ({ n: v.n, url: v.url, poster: v.poster || '', w: v.w || 0, h: v.h || 0, dur: v.dur || 0, at: ms(v.at), note: v.note || '', links: v.links || [], caption: v.caption || '' })),
    comments: (r.comments || []).filter((c) => !c.gone).map(({ kh, gone, ...c }) => c) };
}
// the social post's text shown over the player: the version's own, else the approved script's caption (customer + same num)
// the approved script of the same collab number: its caption (the post on the video) + its page (a link under the video)
async function scriptOf(r) {
  if (r.test || !r.cslug || !r.num) return { caption: '', link: '' };
  const s = await db().collection('scriptReviews').where('cslug', '==', r.cslug).where('num', '==', r.num).limit(1).get().catch(() => null);
  if (!s || s.empty) return { caption: '', link: '' };
  return { caption: s.docs[0].data().caption || '', link: `https://shlomiverse.com/collab/${r.cslug}/scripts/${r.num}` };
}
// who on the customer's side can sign a comment (from the agreement); none = the comment is the brand's
async function teamOf(r) { const f = await customers.forScripts(r.customer || r.cslug).catch(() => null); return (f && f.team) || []; }
async function byAddress(c, n) {
  if (!slugOk(c) || !/^\d{1,3}$/.test(String(n || ''))) return null;
  const s = await col().where('cslug', '==', c).limit(50).get();
  return s.docs.find((d) => !d.data().off && String(d.data().num) === String(n)) || null;
}

// a comment from the customer: on a version, at a moment (t) or on the whole video; ckey = the page's own secret (deletes its own)
async function comment(b, req) {
  if (await guard.limit(`video:comment:${guard.ip(req)}`, 60, guard.HOUR)) throw new Stop('slow', 429);
  const text = guard.text(b.text, 2000, true).trim(), ckey = String(b.ckey || '');
  if (!text || !/^[a-z0-9]{16,40}$/.test(ckey)) throw new Stop('bad');
  const ref = col().doc(String(b.id || ''));
  const team = await teamOf({ customer: String(b.id || '').split('-video-')[0] });   // ids are <customer>-video-<num>-<rand>
  let note = '';
  const out = await db().runTransaction(async (t) => {
    const d = idOk(b.id) ? await t.get(ref) : null;
    if (!d || !d.exists || d.data().off) throw new Stop('missing', 404);
    const r = d.data(), v = (r.versions || []).find((x) => x.n === Number(b.v));
    if (!v) throw new Stop('version');
    const comments = r.comments || [];
    if (comments.length >= 600) throw new Stop('full', 429);
    const at = b.t == null || b.t === '' ? NaN : Number(b.t), tt = Number.isFinite(at) && at >= 0 && at <= 3600 ? Math.round(at * 10) / 10 : null;
    const typed = guard.text(b.name, 60).trim();
    const c = { id: `n_${rid(8)}`, v: v.n, t: tt, to: '', author: team.includes(typed) ? typed : r.brand || 'הלקוח', text, at: Date.now(), owner: false, resolved: false, kh: sha(ckey).slice(0, 24) };
    note = `${r.brand || r.cslug} - הערה על הסרטון "${r.title}" (גרסה ${v.n}${tt != null ? `, ${mmss(tt)}` : ''}):\n${text.slice(0, 600)}`;
    t.update(ref, { comments: [...comments, c], updatedAt: Timestamp.now() });
    return { r: { ...r, comments: [...comments, c] }, cid: c.id };
  });
  if (!out.r.test) await tg(`${note}\n${mineOf(out.r)}`);
  return { ...view(b.id, out.r), cid: out.cid };
}
async function uncomment(b) {
  const ref = col().doc(String(b.id || ''));
  const out = await db().runTransaction(async (t) => {
    const d = idOk(b.id) ? await t.get(ref) : null;
    if (!d || !d.exists || d.data().off) throw new Stop('missing', 404);
    const r = d.data(), kh = sha(String(b.ckey || '')).slice(0, 24), c = (r.comments || []).find((x) => x.id === String(b.cid || ''));
    if (!c || c.owner || c.kh !== kh) throw new Stop('bad');
    const comments = r.comments.map((x) => (x.id === c.id ? { ...x, gone: true } : x));
    t.update(ref, { comments, updatedAt: Timestamp.now() });
    return { ...r, comments };
  });
  return view(b.id, out);
}

// ---- his side (his key) ----
// ---- the mail to the customer's contact when a cut goes up (his ask 2026-12-09: "send her a designed email from the verse") ----
const firstPara = (t) => String(t || '').trim().split(/\n\s*\n/)[0].trim().slice(0, 420);
function cutMail(r, v, name) {
  const e = guard.esc, first = String(name || '').trim().split(/\s+/)[0], link = linkOf(r), n = v.n;
  // a new version says so plainly (his ask 2026-12-11: "clear that the verse uploaded a new version")
  const head = n === 1 ? 'הגרסה הראשונה של הסרטון מוכנה' : 'שלומיוורס העלה גרסה חדשה של הסרטון';
  const subject = `${r.title} · ${n === 1 ? 'הגרסה הראשונה מוכנה לצפייה' : `שלומיוורס העלה גרסה חדשה (גרסה ${n})`}`;
  const note = firstPara(v.note), dur = v.dur ? `${Math.floor(v.dur / 60)}:${String(Math.round(v.dur % 60)).padStart(2, '0')}` : '';
  const text = `${first ? `היי ${first},\n\n` : ''}${head} - "${r.title}"${n > 1 ? ` (גרסה ${n}). ההערות על הגרסאות הקודמות נשמרות בדף` : ''}.\nצפו, עצרו בכל רגע וכתבו הערה - היא נשמרת בדיוק בזמן הזה בסרטון.${note ? `\n\nמה כדאי לשים לב אליו:\n${note}` : ''}\n\n${link}\n\nשלומיוורס`;
  const html = `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:#f3f3f5"><div dir="rtl" style="background:#f3f3f5;padding:34px 16px 30px;font-family:Heebo,Arial,sans-serif;text-align:center;color:#16161a">
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto 22px"><tr>
<td style="padding:0 8px"><img src="${SITE}/verse/logo-160.png" width="64" height="64" alt="שלומיוורס" style="display:block;border:0"></td>
<td style="padding:0 6px;color:#9a9aa3;font-size:22px">×</td>
<td style="padding:0 8px">${r.logo ? `<img src="${e(r.logo)}" width="56" height="56" alt="${e(r.brand)}" style="display:block;border:0;border-radius:14px;background:#ffffff;padding:4px;box-shadow:0 2px 8px rgba(0,0,0,.08)">` : `<span style="font-size:20px;font-weight:800">${e(r.brand)}</span>`}</td></tr></table>
${first ? `<div style="font-size:17px;color:#44444c;margin-bottom:6px">היי ${e(first)},</div>` : ''}
<div style="font-size:26px;line-height:1.25;font-weight:900;margin:0 auto 6px;max-width:460px">${e(head)}</div>
<div style="font-size:16px;color:#6b6b75;font-weight:700;margin-bottom:22px">${e(r.title)}${n > 1 ? ` · גרסה ${n}` : ''}</div>
${v.poster ? `<a href="${e(link)}" style="text-decoration:none"><img src="${e(v.poster)}" width="240" alt="${e(r.title)}" style="display:block;margin:0 auto;border:0;border-radius:18px;max-width:70%;height:auto;box-shadow:0 14px 32px rgba(0,0,0,.18)"></a>
<div style="font-size:13px;color:#8a8a93;margin-top:8px">▶ ${e(dur)}${dur ? ' · ' : ''}סרטון ${e(r.num)} · גרסה ${n}</div>` : ''}
<div style="font-size:16px;line-height:1.6;color:#33333a;max-width:440px;margin:20px auto 0">צפו בסרטון, עצרו בכל רגע וכתבו הערה - היא נשמרת בדיוק בזמן הזה בסרטון.</div>
${n > 1 ? `<div style="font-size:14px;line-height:1.6;color:#6b6b75;max-width:440px;margin:10px auto 0">ההערות על הגרסאות הקודמות נשמרות בדף, אפשר לעבור ביניהן.</div>` : ''}
${note ? `<div dir="rtl" style="max-width:440px;margin:20px auto 0;text-align:right;background:#ffffff;border-right:3px solid #16161a;border-radius:12px;padding:14px 16px;box-shadow:0 2px 10px rgba(0,0,0,.06)">
<div style="font-size:13px;font-weight:800;color:#16161a;margin-bottom:4px">מה כדאי לשים לב אליו</div><div style="font-size:15px;line-height:1.6;color:#33333a">${e(note)}</div></div>` : ''}
<a href="${e(link)}" style="display:inline-block;margin-top:26px;background:#16161a;color:#ffffff;font-weight:800;font-size:17px;text-decoration:none;padding:15px 36px;border-radius:99px">לצפייה ולהערות</a>
<div style="font-size:13px;color:#8a8a93;margin-top:28px;line-height:1.6">יש שאלה? אפשר פשוט להשיב למייל הזה.<br>שלומיוורס</div></div></body></html>`;
  return { subject, text, html };
}
// to = their contact (from the agreement), or him for a preview; returns who it went to (a name), or ''
async function mailCut(ref, r, n, { preview = false } = {}) {
  const v = (r.versions || []).find((x) => x.n === n);
  if (!v || (r.test && !preview)) return '';   // a test page never mails the customer
  const mailer = require('./mailer');
  const c = preview ? { name: '', email: mailer.OWNER } : await customers.contactOf(r.customer).catch(() => null);
  if (!c || !c.email) return '';
  const ok = await mailer.deliver({ to: c.email, kind: preview ? 'video-cut-preview' : 'video-cut', m: cutMail(r, v, preview ? 'שירה' : c.name), fromName: 'שלומיוורס', meta: { video: ref.id, v: n } });
  if (ok && !preview) await ref.update({ versions: (r.versions || []).map((x) => (x.n === n ? { ...x, mailed: { to: c.name || 'contact', at: Date.now() } } : x)) }).catch(() => {});
  return ok ? (preview ? 'you' : c.name || 'contact') : '';
}

// which versions were mailed to the customer (his view shows it, and a button for the ones that weren't)
const sentOf = (r) => Object.fromEntries((r.versions || []).map((v) => [v.n, v.mailed || null]));
async function owner(b) {
  if (b.op === 'list') {
    let q = col();
    if (slugOk(b.customer)) q = q.where('cslug', '==', b.customer);
    const s = await q.limit(100).get();
    return { videos: s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((r) => !r.off && (b.test || !r.test))
      .map((r) => ({ id: r.id, title: r.title, brand: r.brand, cslug: r.cslug, num: r.num, version: (r.versions || []).length,
        open: (r.comments || []).filter((c) => !c.gone && !c.owner && !c.resolved).length, link: linkOf(r), mine: mineOf(r), updatedAt: ms(r.updatedAt) }))
      .sort((x, y) => (x.num || 0) - (y.num || 0)) };
  }
  if (b.op === 'add') {   // a cut: a new video page (customer + num) or the next version of it
    const cu = await customers.find(b.customer);
    if (!cu) throw new Stop('customer');
    const num = b.test ? 900 + (Number(b.num) % 100) : Number(b.num);   // a test page never takes a real address
    if (!(Number.isInteger(num) && num >= 1 && num <= 999)) throw new Stop('num');
    if (!String(b.url || '').startsWith(MEDIA) || (b.poster && !String(b.poster).startsWith(MEDIA))) throw new Stop('url');
    const v = { url: String(b.url), poster: String(b.poster || ''), w: Number(b.w) || 0, h: Number(b.h) || 0, dur: Number(b.dur) || 0, at: Date.now(),
      note: guard.text(b.note, 4000, true).trim(), links: cleanLinks(b.links), caption: guard.text(b.caption, 3000, true).trim() };
    const s = await col().where('cslug', '==', cu.id).get();
    const had = s.docs.find((d) => !d.data().off && d.data().num === num && !!d.data().test === !!b.test);
    if (had) {
      const r = had.data(), n = Math.max(0, ...(r.versions || []).map((x) => x.n)) + 1;
      const up = { versions: [...(r.versions || []), { ...v, n }], updatedAt: Timestamp.now() };
      if (typeof b.title === 'string' && b.title.trim()) up.title = guard.text(b.title, 120).trim();
      await had.ref.update(up);
      if (!r.test && !b.quiet) await tg(`גרסה ${n} של "${up.title || r.title}" עלתה לדף של ${r.brand}\n${mineOf(r)}`);
      const fresh = (await had.ref.get()).data();
      const mailed = r.test || b.noMail ? (b.mailMe ? await mailCut(had.ref, fresh, n, { preview: true }) : '') : await mailCut(had.ref, fresh, n);
      return { id: had.id, version: n, link: linkOf(r), mine: mineOf(r), mailed };
    }
    const f = await customers.forScripts(cu.id).catch(() => null), now = Timestamp.now();
    const id = `${cu.id}-video-${num}-${rid(4)}`.slice(0, 60);
    const rec = { customer: cu.id, cslug: cu.id, brand: cu.name, logo: (f && f.logo) || '', num, title: guard.text(b.title, 120).trim() || `סרטון ${num}`,
      versions: [{ ...v, n: 1 }], comments: [], test: !!b.test, off: false, createdAt: now, updatedAt: now };
    await col().doc(id).set(rec);
    const mailed = rec.test || b.noMail ? (b.mailMe ? await mailCut(col().doc(id), rec, 1, { preview: true }) : '') : await mailCut(col().doc(id), rec, 1);
    return { id, version: 1, link: linkOf(rec), mine: mineOf(rec), mailed };
  }
  const ref = col().doc(String(b.id || ''));
  const d = idOk(b.id) ? await ref.get() : null;
  if (!d || !d.exists) throw new Stop('missing', 404);
  const r = d.data();
  if (b.op === 'get') { const sc = await scriptOf(r); return { ...view(d.id, r), scriptCaption: sc.caption, scriptLink: sc.link, mine: mineOf(r), off: !!r.off, sent: sentOf(r) }; }
  if (b.op === 'mail') return { mailed: await mailCut(d.ref, r, Number(b.v) || (r.versions || []).length) };   // the real mail to the contact, later (an upload made with --no-mail)
  if (b.op === 'mailPreview') return { mailed: await mailCut(d.ref, r, Number(b.v) || (r.versions || []).length, { preview: true }) };   // the same mail, to him
  if (b.op === 'words') {   // his note + links above the comments, for one version (written on the page)
    const n = Number(b.v);
    if (!(r.versions || []).some((x) => x.n === n)) throw new Stop('version');
    const versions = r.versions.map((x) => (x.n === n ? { ...x, note: guard.text(b.note, 4000, true).trim(), links: cleanLinks(b.links),
      ...(typeof b.caption === 'string' ? { caption: guard.text(b.caption, 3000, true).trim() } : {}) } : x));
    await ref.update({ versions, updatedAt: Timestamp.now() });
    return { ...view(d.id, { ...r, versions }), mine: mineOf(r) };
  }
  if (b.op === 'note') {   // his hand on the comments: an answer (under a comment, or his own at a moment), handled, deleted
    return db().runTransaction(async (t) => {
      const cur = (await t.get(ref)).data();
      let comments = [...(cur.comments || [])];
      const cid = String(b.cid || '');
      if (b.act === 'resolve' || b.act === 'unresolve') comments = comments.map((c) => (c.id === cid ? { ...c, resolved: b.act === 'resolve' } : c));
      else if (b.act === 'delete') comments = comments.map((c) => (c.id === cid ? { ...c, gone: true } : c));
      else if (b.act === 'add') {
        const text = guard.text(b.text, 2000, true).trim(), to = b.to ? comments.find((c) => c.id === String(b.to) && !c.gone) : null;
        const v = to ? to.v : Number(b.v);
        if (!text || (b.to && !to) || !(cur.versions || []).some((x) => x.n === v)) throw new Stop('bad');
        const at = b.t == null || b.t === '' ? NaN : Number(b.t), tt = to ? to.t : Number.isFinite(at) && at >= 0 ? Math.round(at * 10) / 10 : null;
        comments.push({ id: `n_${rid(8)}`, v, t: tt, to: to ? to.id : '', author: 'שלומי', text, at: Date.now(), owner: true, resolved: false });
        if (to && b.handled) comments = comments.map((c) => (c.id === to.id ? { ...c, resolved: true } : c));
      } else throw new Stop('op');
      t.update(ref, { comments, updatedAt: Timestamp.now() });
      return { ...view(d.id, { ...cur, comments }), mine: mineOf(cur) };
    });
  }
  if (b.op === 'set') {   // the title, or hide the link (off) / bring it back
    const up = { updatedAt: Timestamp.now() };
    if (typeof b.title === 'string' && b.title.trim()) up.title = guard.text(b.title, 120).trim();
    if (typeof b.off === 'boolean') up.off = b.off;
    await ref.update(up);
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
        if (await guard.limit(`video:miss:${guard.ip(req)}`, 40, guard.HOUR)) return res.status(429).json({ error: 'slow' });
        return res.status(404).json({ error: 'missing' });
      }
      const [sc, team] = await Promise.all([scriptOf(d.data()), teamOf(d.data())]);
      return res.json({ ...view(d.id, d.data()), scriptCaption: sc.caption, scriptLink: sc.link, team });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const b = req.body || {};
    if (req.get('authorization')) {
      if (!ownerOk(req)) { await guard.limit(`video:key:${guard.ip(req)}`, 5, guard.DAY); return res.status(401).json({ error: 'key' }); }
      return res.json(await owner(b));
    }
    if (b.op === 'comment') return res.json(await comment(b, req));
    if (b.op === 'uncomment') return res.json(await uncomment(b));
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    if (e instanceof Stop) return res.status(e.status).json({ error: e.message });
    console.error('verseVideoReview', e);
    return res.status(500).json({ error: 'server' });
  }
}

// the customer page's list (Backstage → לקוחות): their videos
async function ofCustomer(id) { return slugOk(id) ? (await owner({ op: 'list', customer: id })).videos : []; }

module.exports = { owner, ofCustomer, byAddress, linkOf, handler,
  verseVideoReview: onRequest({ region: 'europe-west1', maxInstances: 2, memory: '256MiB', timeoutSeconds: 60, secrets: require('./mailer').MAIL_SECRETS }, handler) };
