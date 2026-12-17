// His customers - the brands he makes sponsored videos for (his ask, 2026-12-03: "their signed agreement and the brief they sent,
// all part of our website, our MCP, our server and our data"). One record per brand, the one truth about them:
//   Firestore `customers/<id>` (no client rule - only functions read it; never in git, the repo is public)
//     { name, aka: [other names], contracts: [agreement ids - contracts/<id>], briefs: [{ n, title, md, file, fileName, at }],
//       notes: [{ n, text, why, by, at }], socials: {instagram, tiktok, youtube, facebook, x} (socials.js), createdAt, updatedAt }
//   notes = what we learned about THIS brand while writing for them (2026-12-04: "write back our conclusions") - what they liked,
//   refused, asked to change. Only this brand's; how we write ads in general is the ads guide (scriptcraft.js, kind "ad").
//   a brief = their words exactly as they sent them, kept as Markdown (a Word file is turned into Markdown here, its original kept
//   in shlomiverse-private/customers/<id>/brief-<n>.docx).
// Who writes: a brand that signs an offer becomes a customer by itself (contract.js -> fromContract); he adds briefs in Backstage →
// לקוחות (paste the text or drop the Word file) or a session does with scripts/customers/customer.mjs - both through verseOwner
// (ops customer*, owner key). Who reads: Backstage → לקוחות, and his ChatGPT through the verse MCP (mcp.js: list_customers,
// get_customer, search / fetch "customer:<id>"). The customer's scripts = scriptReviews whose brand is the customer's name / aka.
const zlib = require('zlib');
const admin = require('firebase-admin');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');

if (!admin.apps.length) admin.initializeApp();
const db = () => admin.firestore();
const col = () => db().collection('customers');
const bucket = () => admin.storage().bucket('shlomiverse-private');
const SITE = 'https://shlomiverse.com';
const page = (id) => `${SITE}/backstage/#customers/${id}`;
const idOk = (s) => /^[a-z0-9][a-z0-9-]{1,40}$/.test(String(s || ''));
const ms = (t) => (t && t.toMillis ? t.toMillis() : null);
const clip = (s, n) => String(s ?? '').replace(/\s+$/g, '').slice(0, n);
const VAT = 0.18;
class Stop extends Error { constructor(code) { super(code); } }

// ---- a Word file (.docx) -> Markdown: headings, paragraphs, line breaks, bold, links, lists, tables. No library: a .docx is a
// zip of XML; the two files we need are read straight from the zip's central directory.
function unzip(buf, want) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Stop('not_docx');
  const n = buf.readUInt16LE(e + 10), out = {};
  let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n && buf.readUInt32LE(p) === 0x02014b50; i++) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), at = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    if (want.includes(name)) {
      const start = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28), raw = buf.subarray(start, start + size);
      out[name] = (method === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8');
    }
    p += 46 + nl + xl + cl;
  }
  return out;
}
const dec = (s) => String(s).replace(/&(lt|gt|quot|apos|amp|#(\d+)|#x([0-9a-f]+));/gi, (m, k, d, h) => (d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[k.toLowerCase()]));
const attr = (tag, k) => { const m = new RegExp(`\\b${k}="([^"]*)"`).exec(tag); return m ? dec(m[1]) : ''; };
function docxToMd(buf) {
  const f = unzip(buf, ['word/document.xml', 'word/_rels/document.xml.rels']);
  if (!f['word/document.xml']) throw new Stop('not_docx');
  const rels = {};
  for (const [t] of (f['word/_rels/document.xml.rels'] || '').matchAll(/<Relationship\b[^>]*>/g)) if (attr(t, 'TargetMode') === 'External') rels[attr(t, 'Id')] = attr(t, 'Target');
  // [text, bold, url] pieces - Word splits words into many runs; render() joins them again
  const segs = (xml, url = null) => {
    const out = [];
    for (const m of xml.matchAll(/<w:hyperlink\b([^>]*)>([\s\S]*?)<\/w:hyperlink>|<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g)) {
      if (m[2] !== undefined) { out.push(...segs(m[2], rels[attr(m[1], 'r:id')] || url)); continue; }
      const r = m[3], pr = (r.match(/<w:rPr>([\s\S]*?)<\/w:rPr>/) || [])[1] || '';
      const bold = /<w:b(?:\s+w:val="(?:1|true|on)")?\s*\/>/.test(pr);
      let t = '';
      for (const x of r.matchAll(/<w:t\b[^>]*>([^<]*)<\/w:t>|<w:(br|cr)\b[^>]*\/>|<w:tab\b[^>]*\/>/g)) t += x[1] !== undefined ? dec(x[1]) : x[2] ? '\n' : ' ';
      if (t) out.push([t, bold, url]);
    }
    return out;
  };
  const render = (sg, plain) => {
    const g = [];
    for (const [t, b, u] of sg) { const last = g[g.length - 1]; if (last && (!t.trim() || (last[1] === b && last[2] === u))) last[0] += t; else g.push([t, b, u]); }
    return g.map(([t, b, u]) => {
      const core = t.trim(); if (!core) return t;
      const lead = t.slice(0, t.length - t.trimStart().length), tail = t.slice(t.trimEnd().length);
      return lead + (u && /^https?:\/\//.test(u) ? `[${core}](${u})` : b && !plain && !core.includes('\n') ? `**${core}**` : core) + tail;
    }).join('');
  };
  const para = (p, plain = false) => {
    const st = attr((p.match(/<w:pStyle\b[^>]*>/) || [''])[0], 'w:val'), h = /heading\s*(\d)|title/i.exec(st);
    const t = render(segs(p), plain || !!h).trim();
    if (!t) return '';
    if (h) return `${'#'.repeat(Math.min(4, +(h[1] || 1) + 1))} ${t.replace(/\n/g, ' ')}`;
    if (/<w:numPr>/.test(p)) return `- ${t.replace(/\n/g, ' ')}`;
    return t;
  };
  const body = (f['word/document.xml'].match(/<w:body>([\s\S]*)<\/w:body>/) || [])[1] || '', out = [];
  for (const [el] of body.matchAll(/<w:tbl\b[^>]*>[\s\S]*?<\/w:tbl>|<w:p\b[^>]*\/>|<w:p\b[^>]*>[\s\S]*?<\/w:p>/g)) {
    if (!el.startsWith('<w:tbl')) { const t = para(el); if (t) out.push(t); continue; }
    const rows = [...el.matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g)].map(([, tr]) => [...tr.matchAll(/<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g)]
      .map(([, tc], i) => [...tc.matchAll(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g)].map(([p]) => para(p, i === 0)).filter(Boolean).join('<br>').replace(/\n/g, '<br>').replace(/\|/g, '\\|')))
      .filter((r) => r.some(Boolean));
    if (!rows.length) continue;
    const w = Math.max(...rows.map((r) => r.length)), line = (r) => `| ${[...r, ...Array(w - r.length).fill('')].join(' | ')} |`;
    out.push([line(rows[0]), `|${Array(w).fill('---').join('|')}|`, ...rows.slice(1).map(line)].join('\n'));
  }
  return out.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ---- the agreement as the customer page shows it (contracts/<id>, contract.js) ----
const STATUS = { draft: 'טיוטה, עוד לא נשלחה', open: 'נשלחה, מחכה לחתימה שלהם', signed: 'הם חתמו, מחכה לחתימה שלך', done: 'נחתם על ידי שני הצדדים' };
// how many videos the agreement is for, as its lead says it ("הפקה ופרסום של חמישה סרטונים") - digits or a Hebrew number word
const HE_N = { אחד: 1, אחת: 1, שניים: 2, שני: 2, שתיים: 2, שלושה: 3, שלוש: 3, ארבעה: 4, ארבע: 4, חמישה: 5, חמש: 5, שישה: 6, שש: 6, שבעה: 7, שבע: 7, שמונה: 8, תשעה: 9, תשע: 9, עשרה: 10, עשר: 10 };
function videosOf(doc) {
  for (const t of [doc.lead, ...((doc.sections || []).flatMap((x) => [].concat(x.text || [])))]) {
    const m = /(?:^|[\s(])ל?(\d{1,2}|[א-ת]+)\s+(?:סרטונים|סרטונ|videos)/.exec(String(t || ''));
    if (m) { const n = /\d/.test(m[1]) ? +m[1] : HE_N[m[1]]; if (n) return n; }
  }
  return 0;
}
async function agreement(id) {
  const d = idOk(id) ? await db().collection('contracts').doc(id).get() : null;
  if (!d || !d.exists || d.data().off) return null;
  const c = d.data(), doc = JSON.parse(c.docJson);
  const who = (s) => (s ? { name: s.name, role: s.role || '', company: s.company || '', at: ms(s.at) } : null);
  const after = [0, ...String(c.payAfter || '2,3').split(',').map(Number)];   // payment 1 at signing, then after video a1, a2 (contract.cjs --pay-after)
  const pays = c.status === 'draft' ? [] : ((doc.pay || {}).rows || []).map((r, i) => {
    const net = +String(r[2]).replace(/[^\d]/g, ''), vat = Math.round(net * VAT);
    const paid = !!(c.paid || [])[i];
    const mv = (c.payMoved || {})[i + 1] || {};   // moved after signing (contract.cjs move)
    return { n: i + 1, when: mv.when || r[0], share: r[1], net, vat, sum: net + vat, paid, after: mv.after || after[i] || 0, paidAt: paid ? (c.paidAt || [])[i] || null : null, link: `${SITE}/offer/${id}/pay/${i + 1}` };
  });
  return { id, link: `${SITE}/offer/${id}`, status: c.status, statusText: STATUS[c.status] || c.status, version: c.version, brand: c.brand, title: doc.title, lead: doc.lead,
    facts: doc.facts || [], videos: videosOf(doc), client: who(c.client), owner: who(c.owner), invoiceEmail: (c.client && c.client.invoiceEmail) || '', test: !!c.test,
    people: (c.people || []).map((p) => ({ name: p.name, email: p.email, final: !!p.final })), socials: c.socials || {}, pays, logo: c.logo || null, doc,
    workStart: ms(c.workStart), payBy: c.payBy || '', videosDone: c.videosDone || 0 };
}
// ---- the money and the dates (his ask 2026-12-08: "when we signed, how long since, how much they paid, and by when they must
// pay it all" - brands work slowly, and the agreement says the whole sum is due a month from the start of the work even if not
// every video is out, then 60 more days for the videos left). Start of the work = the first payment and the brief both in hand
// (the agreement's "within a month of receiving the first payment and the brief"); until payment 1 is marked = the signing day;
// he can set the start himself (workStart). Dates are Israel calendar days, 'YYYY-MM-DD'.
const ilDay = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
function plusDays(d, n) { const [y, m, x] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, x + n)).toISOString().slice(0, 10); }
function plusMonth(d) {
  const [y, m, x] = d.split('-').map(Number), last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(x, last))).toISOString().slice(0, 10);
}
function moneyOf(a, briefs) {
  if (!a || !a.client || !a.client.at || !a.pays.length) return null;
  const p1 = a.pays[0], brief = Math.min(...(briefs || []).map((b) => b.at || Infinity));
  let start, why;
  if (a.workStart) { start = a.workStart; why = 'set'; }
  else if (p1.paid && p1.paidAt) { start = Math.max(p1.paidAt, Number.isFinite(brief) ? brief : 0); why = start === p1.paidAt ? 'pay1' : 'brief'; }
  else { start = a.client.at; why = 'signed'; }
  const due = a.payBy || plusMonth(ilDay(start)), total = a.pays.reduce((n, p) => n + p.sum, 0), paid = a.pays.filter((p) => p.paid).reduce((n, p) => n + p.sum, 0);
  return { signed: ilDay(a.client.at), start: ilDay(start), why, due, videosBy: plusDays(due, 60), total, paid, left: total - paid,
    paidCount: a.pays.filter((p) => p.paid).length, pays: a.pays.length, videos: a.videos || 0, done: a.videosDone || 0, fixed: !!a.payBy };
}
const dayOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(d));
const dayMs = (d) => { const [y, m, x] = d.split('-').map(Number); return Date.UTC(y, m - 1, x, 10); };   // noon in Israel
async function scriptsOf(r) {
  const names = [r.name, ...(r.aka || [])].filter(Boolean).slice(0, 10);
  if (!names.length) return [];
  const s = await db().collection('scriptReviews').where('brand', 'in', names).get();
  return s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => !x.off)
    .map((x) => ({ id: x.id, title: x.title, status: x.status, round: x.round || 1, rounds: x.maxRounds || 2, num: x.num || 0, of: x.of || 0, by: x.by || '',
      open: (x.comments || []).filter((c) => !c.gone && c.round === x.round && !c.resolved && !c.owner).length,   // the customer's open comments
      link: (x.cslug && x.num ? `${SITE}/collab/${x.cslug}/scripts/${x.num}` : `${SITE}/script/${x.id}`),   // the customer's address
      mine: (x.cslug && x.num ? `${SITE}/customers/${x.cslug}/scripts/${x.num}` : `${SITE}/script/${x.id}`),   // his (the same page with his tools)
      updatedAt: ms(x.updatedAt) }))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

// ---- read ----
async function find(q) {
  const k = String(q || '').trim(), low = k.toLowerCase();
  if (idOk(low)) { const d = await col().doc(low).get(); if (d.exists) return { id: d.id, ...d.data() }; }
  const s = await col().get();
  const d = s.docs.find((x) => [x.data().name, ...(x.data().aka || [])].some((n) => String(n || '').trim().toLowerCase() === low));
  return d ? { id: d.id, ...d.data() } : null;
}
async function list() {
  const s = await col().get();
  const rows = await Promise.all(s.docs.map(async (d) => {
    const r = d.data(), [a, sc] = await Promise.all([(r.contracts || []).length ? agreement(r.contracts[0]) : null, scriptsOf(r).catch(() => [])]);
    return { id: d.id, name: r.name, aka: r.aka || [], socials: { ...((a && a.socials) || {}), ...(r.socials || {}) }, logo: a ? a.logo : null, status: a ? a.status : '', statusText: a ? a.statusText : 'אין הסכם', briefs: (r.briefs || []).length,
      videos: Math.max(a ? a.videos || 0 : 0, ...sc.map((x) => x.of || 0)), scripts: sc.length, approved: sc.filter((x) => x.status === 'approved').length,
      paid: a ? a.pays.filter((p) => p.paid).length : 0, pays: a ? a.pays.length : 0, updatedAt: ms(r.updatedAt), link: page(d.id) };
  }));
  return rows.sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0));
}
async function get(q) {
  const r = await find(q);
  if (!r) return null;
  const contracts = (await Promise.all((r.contracts || []).map(agreement))).filter(Boolean);
  const briefAt = (r.briefs || []).map((b) => ({ at: ms(b.at) }));
  contracts.forEach((a) => { a.money = moneyOf(a, briefAt); });
  return { id: r.id, name: r.name, aka: r.aka || [], socials: { ...((contracts[0] || {}).socials || {}), ...(r.socials || {}) }, logo: (contracts[0] || {}).logo || null, link: page(r.id),
    briefs: (r.briefs || []).map((b) => ({ n: b.n, title: b.title, md: b.md, fileName: b.fileName || '', hasFile: !!b.file, at: ms(b.at) })),
    notes: (r.notes || []).map((x) => ({ n: x.n, text: x.text, why: x.why || '', by: x.by || '', at: ms(x.at) })),
    contracts, scripts: await scriptsOf(r), concepts: await require('./concepts').ofCustomer(r.id).catch(() => []),
    videos: await require('./videoreview').ofCustomer(r.id).catch(() => []), createdAt: ms(r.createdAt), updatedAt: ms(r.updatedAt) };
}

// ---- what a customer's scripts take from it (his ask 2026-12-06: "their logo on every page"; "who approves, from the
// agreement, already on the page when I send it") - the logo of the newest agreement as a public file (the agreement keeps it
// as data:, a script page needs an https address; made once per logo, the address kept on the customer), and the approvers =
// the agreement's people marked as the final say (none marked = all its people)
const crypto = require('crypto');
// who gets the customer's mail (a new cut of a video): the agreement's contact (contract field `contact` {name, email} - new
// agreements), else the person marked as the final say, else any of their people with an email, else the signer
async function contactOf(id) {
  const r = idOk(id) ? await col().doc(id).get() : null;
  if (!r || !r.exists) return null;
  const cid = (r.data().contracts || [])[0], d = cid && idOk(cid) ? await db().collection('contracts').doc(cid).get() : null;
  if (!d || !d.exists || d.data().off) return null;
  const c = d.data(), ok = (p) => p && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(p.email || ''));
  const pick = [c.contact, ...(c.people || []).filter((p) => p.final), ...(c.people || []), c.client].find(ok);
  return pick ? { name: String(pick.name || '').trim(), email: String(pick.email).trim() } : null;
}
async function forScripts(id) {
  const r = idOk(id) ? await col().doc(id).get() : null;
  if (!r || !r.exists) return null;
  const c = r.data(), a = (c.contracts || []).length ? await agreement(c.contracts[0]) : null;
  if (!a) return { logo: c.logoUrl || '', approvers: [], team: [] };
  const people = a.people.filter((p) => p.name), fin = people.filter((p) => p.final);
  const approvers = (fin.length ? fin : people).map((p) => clip(p.name, 60)).slice(0, 6);
  let logo = /^https:\/\//.test(String(a.logo || '')) ? a.logo : '';
  const m = !logo && /^data:image\/(png|jpe?g|webp|svg\+xml);base64,(.+)$/.exec(String(a.logo || ''));
  if (m) {
    const buf = Buffer.from(m[2], 'base64'), h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 10);
    const ext = m[1].startsWith('svg') ? 'svg' : m[1].replace('jpeg', 'jpg'), name = `customers/${id}/logo-${h}.${ext}`;
    logo = `https://storage.googleapis.com/shlomiverse-media/${name}`;
    if (c.logoUrl !== logo) {
      await admin.storage().bucket('shlomiverse-media').file(name).save(buf, { contentType: `image/${m[1]}`, resumable: false, metadata: { cacheControl: 'public, max-age=31536000, immutable' } });
      await col().doc(id).set({ logoUrl: logo }, { merge: true });
    }
  }
  // everyone on their side by name (the agreement's people + the signer) - who can write on a video page (his rule 2026-12-09: no free names)
  const team = [...new Set([...people.map((p) => clip(p.name, 60)), a.client && a.client.name ? clip(a.client.name, 60) : ''].map((x) => String(x || '').trim()).filter(Boolean))].slice(0, 12);
  return { logo: logo || c.logoUrl || '', approvers, team };
}

// ---- write ----
async function put(b) {
  const id = String(b.id || '').trim().toLowerCase();
  if (!idOk(id)) throw new Stop('id');
  const ref = col().doc(id), cur = (await ref.get()).data();
  const name = clip(b.name, 80).trim() || (cur && cur.name);
  if (!name || name.length < 2) throw new Stop('name');
  const up = { name, updatedAt: FieldValue.serverTimestamp() };
  if (Array.isArray(b.aka)) up.aka = b.aka.map((x) => clip(x, 80).trim()).filter(Boolean).slice(0, 8);
  if (b.socials) {   // the whole set, replaced
    const s = require('./socials').clean(b.socials);
    if (s.bad) throw new Stop(`s_${s.bad}`);
    up.socials = s.socials;
  }
  if (b.contract) {
    const c = idOk(b.contract) ? await db().collection('contracts').doc(b.contract).get() : null;
    if (!c || !c.exists) throw new Stop('contract');
    up.contracts = [...new Set([...((cur && cur.contracts) || []), b.contract])];
  }
  if (!cur) Object.assign(up, { contracts: up.contracts || [], briefs: [], aka: up.aka || [], createdAt: FieldValue.serverTimestamp() });
  if (cur) await ref.update(up); else await ref.set(up);
  return { id, created: !cur, link: page(id) };
}
// a brand signed an offer (contract.js): it is a customer from now on - same id as the agreement's address; never renames one
async function fromContract(id, c) {
  if (c.test) return;
  const ref = col().doc(id);
  await db().runTransaction(async (t) => {
    const cur = (await t.get(ref)).data();
    if (cur) { if (!(cur.contracts || []).includes(id)) t.update(ref, { contracts: [...(cur.contracts || []), id], updatedAt: FieldValue.serverTimestamp() }); return; }
    t.set(ref, { name: c.brand, aka: [], contracts: [id], briefs: [], createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  });
}
const MAX_DOCX = 6 * 1024 * 1024;
async function addBrief(b) {
  const r = await find(b.id);
  if (!r) throw new Stop('missing');
  let md = clip(b.md, 60000).trim(), buf = null, fileName = '';
  if (b.docx) {
    buf = Buffer.from(String(b.docx).replace(/^data:[^,]*,/, ''), 'base64');
    if (buf.length < 100 || buf.length > MAX_DOCX || buf.readUInt32LE(0) !== 0x04034b50) throw new Stop('not_docx');
    md = docxToMd(buf); fileName = clip(b.fileName, 120).replace(/[\\/]/g, '');
  }
  if (md.length < 10) throw new Stop('brief');
  const ref = col().doc(r.id), n = Math.max(0, ...(r.briefs || []).map((x) => x.n)) + 1;
  const file = buf ? `customers/${r.id}/brief-${n}.docx` : '';
  if (buf) await bucket().file(file).save(buf, { contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', resumable: false });
  const title = clip(b.title, 120).trim() || ((md.match(/^#+\s*(.+)$/m) || [])[1] || '').replace(/\*\*/g, '').trim() || 'בריף';
  await db().runTransaction(async (t) => {
    const cur = (await t.get(ref)).data();
    t.update(ref, { briefs: [...(cur.briefs || []), { n, title, md, file, fileName, at: Timestamp.now() }], updatedAt: FieldValue.serverTimestamp() });
  });
  return { id: r.id, n, title, chars: md.length, link: page(r.id) };
}
async function delBrief(b) {
  const r = await find(b.id);
  if (!r) throw new Stop('missing');
  const n = Number(b.n), left = (r.briefs || []).filter((x) => x.n !== n);
  if (left.length === (r.briefs || []).length) throw new Stop('brief');
  await col().doc(r.id).update({ briefs: left, updatedAt: FieldValue.serverTimestamp() });   // the original file stays in the bucket
  return { ok: true };
}
async function briefFile(b) {
  const r = await find(b.id), x = r && (r.briefs || []).find((y) => y.n === Number(b.n));
  if (!x || !x.file) throw new Stop('missing');
  const [buf] = await bucket().file(x.file).download();
  return { name: x.fileName || `brief-${x.n}.docx`, data: buf.toString('base64') };
}
// what we learned about this brand (his ChatGPT through the MCP when he asks, or him in Backstage) - one note each
async function addNote(b) {
  const r = await find(b.id);
  if (!r) throw new Stop('missing');
  const t = clip(b.text, 2000).trim();
  if (t.length < 3) throw new Stop('note');
  const ref = col().doc(r.id);
  const n = await db().runTransaction(async (tx) => {
    const cur = (await tx.get(ref)).data(), notes = cur.notes || [], k = Math.max(0, ...notes.map((x) => x.n)) + 1;
    tx.update(ref, { notes: [...notes, { n: k, text: t, why: clip(b.why, 500).trim(), by: clip(b.by, 40) || 'שלומי', at: Timestamp.now() }], updatedAt: FieldValue.serverTimestamp() });
    return k;
  });
  return { id: r.id, n, link: page(r.id) };
}
async function delNote(b) {
  const r = await find(b.id);
  if (!r) throw new Stop('missing');
  const n = Number(b.n), left = (r.notes || []).filter((x) => x.n !== n);
  if (left.length === (r.notes || []).length) throw new Stop('note');
  await col().doc(r.id).update({ notes: left, updatedAt: FieldValue.serverTimestamp() });
  return { ok: true };
}
// a payment arrived (or not): the agreement's own record - its pay link says "received" at once
async function paid(b) {
  const r = await find(b.id);
  if (!r || !(r.contracts || []).includes(b.contract)) throw new Stop('missing');
  const ref = db().collection('contracts').doc(b.contract), n = Number(b.n);
  await db().runTransaction(async (t) => {
    const c = (await t.get(ref)).data(), rows = ((JSON.parse(c.docJson).pay || {}).rows || []).length;
    if (!(n >= 1 && n <= rows) || c.status === 'draft') throw new Stop('n');
    const p = Array.from({ length: rows }, (_, i) => !!(c.paid || [])[i]); p[n - 1] = !!b.paid;
    const at = Array.from({ length: rows }, (_, i) => (p[i] ? (c.paidAt || [])[i] || null : null));   // the day it arrived (today, or the day he picks)
    if (b.paid) at[n - 1] = dayOk(b.at) ? dayMs(b.at) : at[n - 1] || Date.now();
    t.update(ref, { paid: p, paidAt: at });
  });
  await col().doc(r.id).update({ updatedAt: FieldValue.serverTimestamp() });
  return { ok: true };
}

// the start of the work, set by him ('' = back to the calculated one)
async function start(b) {
  const r = await find(b.id);
  if (!r || !(r.contracts || []).includes(b.contract)) throw new Stop('missing');
  if (b.start && !dayOk(b.start)) throw new Stop('start');
  await db().collection('contracts').doc(b.contract).update({ workStart: b.start ? Timestamp.fromMillis(dayMs(b.start)) : FieldValue.delete() });
  return { ok: true };
}

// how many of the agreement's videos are out (he counts them on the card; the payments after video N follow it)
async function videosDone(b) {
  const r = await find(b.id);
  if (!r || !(r.contracts || []).includes(b.contract)) throw new Stop('missing');
  const n = Number(b.done);
  if (!(Number.isInteger(n) && n >= 0 && n <= 20)) throw new Stop('done');
  await db().collection('contracts').doc(b.contract).update({ videosDone: n });
  return { ok: true };
}

// Backstage → לקוחות and scripts/customers/customer.mjs (verseOwner, owner key)
const OPS = {
  customerList: async () => ({ customers: await list() }),
  customerGet: async (b) => { const c = await get(b.id); if (!c) throw new Stop('missing'); c.contracts.forEach((a) => delete a.doc); return c; },
  customerPut: put, customerBrief: addBrief, customerBriefDel: delBrief, customerBriefFile: briefFile, customerPaid: paid, customerStart: start, customerVideos: videosDone,
  customerNote: addNote, customerNoteDel: delNote,
  customerStats: async (b) => { const s = await require('./custstats').read(b.id); if (!s) throw new Stop('missing'); return s; },   // the campaign's numbers (custstats.js)
};
async function owner(op, b) {
  if (!Object.hasOwn(OPS, op)) return null;
  try { return await OPS[op](b || {}); } catch (e) { if (e instanceof Stop) return { error: e.message }; throw e; }
}
const READS = ['customerList', 'customerGet', 'customerBriefFile', 'customerStats'];

// ---- as text, for the MCP ----
const day = (t) => (t ? new Date(t).toISOString().slice(0, 10) : '');
const nis = (n) => `${Number(n).toLocaleString('en-US')} ₪`;
function docMd(d) {   // the agreement's text as Markdown - the parts that matter for the work (not the signing form or the mails)
  const out = [], para = (t) => [].concat(t || []).forEach((x) => out.push(String(x)));
  const items = (l) => (l || []).forEach((x) => out.push(typeof x === 'string' ? `- ${x}` : `- **${x.name}**${x.n ? ` (${x.n})` : ''}: ${[].concat(x.text || []).join(' ')}`));
  if (d.lead) out.push(d.lead, '');
  for (const f of d.facts || []) out.push(`- ${f.join(' ')}`);
  for (const [k, s] of Object.entries(d)) {
    if (!s || typeof s !== 'object' || Array.isArray(s) || !s.title || ['sign', 'preview', 'mails'].includes(k)) continue;
    out.push('', `### ${s.title}`);
    if (s.total) out.push(`סה״כ: ${s.total}`);
    if (s.head && s.rows) out.push(`| ${s.head.join(' | ')} |`, `|${s.head.map(() => '---').join('|')}|`, ...s.rows.map((r) => `| ${r.join(' | ')} |`));
    items(s.items); items(s.steps); para(s.text);
  }
  return out.join('\n');
}
function text(c) {
  const out = [`# ${c.name} - a Shlomiverse customer`, `(Shlomi's private page: ${c.link})`, '',
    'A brand Shlomi makes sponsored videos for, starring Shlomiverse characters. Before writing any script for them read the brief in',
    'full - above all what they do NOT want said, and which fields to promote or never show - and keep to the agreement\'s scope.', ''];
  c.briefs.forEach((b, i) => out.push(`## Brief${c.briefs.length > 1 ? ` ${i + 1}` : ''}: ${b.title}${b.at ? ` (${day(b.at)})` : ''}`, '', b.md, ''));
  if (!c.briefs.length) out.push('## Brief', 'No brief yet.', '');
  if (c.notes.length) out.push('## What we learned about this brand (from earlier writing sessions - follow it like the brief)', ...c.notes.map((x) => `- ${day(x.at)}: ${x.text}`), '');
  if (Object.keys(c.socials || {}).length) out.push(`Their accounts, for tagging: ${Object.entries(c.socials).map(([k, v]) => `${k} @${v}`).join(', ')}`, '');
  for (const a of c.contracts) {
    out.push(`## Agreement - ${a.link}`, `Status: ${a.statusText}${a.client ? `. Signed by ${a.client.name}, ${a.client.role}${a.client.company ? `, ${a.client.company}` : ''} on ${day(a.client.at)}` : ''}${a.owner ? `; countersigned ${day(a.owner.at)}` : ''}.`);
    if (a.videos) out.push(`Videos in this agreement: ${a.videos} (each script is one of them - list_scripts shows which already exist).`);
    if (a.people.length) out.push(`Their people in the process: ${a.people.map((p) => `${p.name}${p.final ? ' (final approval of the scripts)' : ''}`).join(', ')}.`);
    if (a.pays.length) out.push(`Payments: ${a.pays.map((p) => `${p.n}) ${p.when} - ${nis(p.net)} + VAT${p.paid ? ' (received)' : ''}`).join('; ')}.`);
    if (a.money) out.push(`Videos out so far: ${a.money.done} of ${a.money.videos}. Work started ${a.money.start}; the whole sum is due by ${a.money.due} even if not every video is out (then the videos left until ${a.money.videosBy}). Paid so far ${nis(a.money.paid)} of ${nis(a.money.total)} incl. VAT.`);
    out.push('', docMd(a.doc), '');
  }
  if (c.scripts.length) out.push('## Their scripts (Shlomiverse Studio ⇄ the customer\'s review page)', ...c.scripts.map((s) => `- ${s.id} | ${s.title} | ${s.status} | round ${s.round} | ${s.link}`), '(get_script <id> = its text and their comments)');
  if ((c.concepts || []).length) out.push('## Concept sets shown to them (directions for the collab)', ...c.concepts.map((x) => `- ${x.id} | ${x.title} | ${x.concepts} concepts${x.liked.length ? ` | they chose: ${x.liked.join(', ')}` : ''} | ${x.link}`), '(get_concepts <id> = the concepts, what they chose and the order)');
  return out.join('\n');
}
const listText = (rows) => (rows.length ? `${rows.map((r) => `- ${r.id} | ${r.name} | agreement: ${r.statusText} | briefs: ${r.briefs}`).join('\n')}\n\nget_customer <id or name> = the brief and the agreement in full.` : 'No customers yet.');

module.exports = { contactOf, list, get, find, text, listText, owner, READS, fromContract, docxToMd, addNote, forScripts, Stop };
