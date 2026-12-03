// His customers (his ask, 2026-12-03: "a customer page in the Shlomiverse - their signed agreement and the brief they sent - and
// the customers and the brief available from the MCP, so ChatGPT can read it"). One record per brand: Firestore `customers/<id>`
// (no client rule = only functions read it; never in git - the repo is public):
//   { name, contracts: [agreement ids, contracts/<id>], briefs: [{ n, title, md (the brief as Markdown), file (its original in
//     shlomiverse-private/customers/<id>/), fileName, at }], createdAt, updatedAt }
// Written by the private tool (boostart skills/bizdev/customer/customer.cjs - put / brief). Read by:
//   - his page shlomiverse.com/customers/<id> (contract.js ops customers / customer, his Google account only)
//   - the MCP (mcp.js list_customers / get_customer, search / fetch "customer:<id>") - what his ChatGPT reads to write their scripts.
// The customer's scripts = scriptReviews with the same brand (the Studio's Customer button).
const admin = require('firebase-admin');

if (!admin.apps.length) admin.initializeApp();
const db = () => admin.firestore();
const SITE = 'https://shlomiverse.com';
const idOk = (s) => /^[a-z0-9][a-z0-9-]{1,40}$/.test(String(s || ''));
const ms = (t) => (t && t.toMillis ? t.toMillis() : null);
const VAT = 0.18;

const STATUS = { draft: 'טיוטה - עוד לא נשלחה לחתימה', open: 'נשלחה, מחכה לחתימה שלהם', signed: 'הם חתמו, מחכה לחתימה שלך', done: 'נחתם על ידי שני הצדדים' };
function paysOf(c) {
  const rows = (JSON.parse(c.docJson).pay || {}).rows || [];
  return rows.map((r, i) => { const net = +String(r[2]).replace(/[^\d]/g, ''), vat = Math.round(net * VAT); return { n: i + 1, when: r[0], net, vat, sum: net + vat, paid: !!(c.paid || [])[i], link: `${SITE}/offer/${c.id}/pay/${i + 1}` }; });
}
async function agreement(id) {
  const d = idOk(id) ? await db().collection('contracts').doc(id).get() : null;
  if (!d || !d.exists || d.data().off) return null;
  const c = { id, ...d.data() }, doc = JSON.parse(c.docJson);
  const who = (s) => (s ? { name: s.name, role: s.role || '', company: s.company || '', at: ms(s.at) } : null);
  return { id, link: `${SITE}/offer/${id}`, status: c.status, statusText: STATUS[c.status] || c.status, version: c.version, brand: c.brand,
    title: doc.title, lead: doc.lead, facts: doc.facts || [], client: who(c.client), owner: who(c.owner), invoiceEmail: (c.client && c.client.invoiceEmail) || '',
    people: (c.people || []).map((p) => ({ name: p.name, email: p.email, final: !!p.final })), pays: c.status === 'draft' ? [] : paysOf(c), doc, logo: c.logo || null };
}
async function scriptsOf(name) {
  if (!name) return [];
  const s = await db().collection('scriptReviews').where('brand', '==', name).get();
  return s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((r) => !r.off)
    .map((r) => ({ id: r.id, title: r.title, status: r.status, round: r.round || 1, link: `${SITE}/script/${r.id}`, updatedAt: ms(r.updatedAt) }));
}

async function list() {
  const s = await db().collection('customers').get();
  const out = await Promise.all(s.docs.map(async (d) => {
    const r = d.data(), a = (r.contracts || []).length ? await agreement(r.contracts[0]) : null;
    return { id: d.id, name: r.name, logo: a ? a.logo : null, status: a ? a.status : '', statusText: a ? a.statusText : 'אין הסכם', briefs: (r.briefs || []).length, updatedAt: ms(r.updatedAt) };
  }));
  return out.sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0));
}
// a customer by id or by name (ChatGPT may write the Hebrew name or the English one)
async function find(q) {
  const k = String(q || '').trim(), low = k.toLowerCase();
  if (idOk(low)) { const d = await db().collection('customers').doc(low).get(); if (d.exists) return { id: d.id, ...d.data() }; }
  const s = await db().collection('customers').get();
  const d = s.docs.find((x) => x.data().name === k || String(x.data().name || '').toLowerCase() === low || (x.data().aka || []).some((a) => String(a).toLowerCase() === low));
  return d ? { id: d.id, ...d.data() } : null;
}
async function get(q) {
  const r = await find(q);
  if (!r) return null;
  const contracts = (await Promise.all((r.contracts || []).map(agreement))).filter(Boolean);
  return { id: r.id, name: r.name, aka: r.aka || [], logo: contracts[0] ? contracts[0].logo : null,
    briefs: (r.briefs || []).map((b) => ({ n: b.n, title: b.title, md: b.md, fileName: b.fileName || '', at: ms(b.at) })),
    contracts: contracts.map(({ doc, logo, ...c }) => c), docs: contracts.map((c) => c.doc), scripts: await scriptsOf(r.name), updatedAt: ms(r.updatedAt) };
}

// ---- as text, for the MCP ----
const nis = (n) => `${Number(n).toLocaleString('en-US')} ₪`;
const day = (t) => (t ? new Date(t).toISOString().slice(0, 10) : '');
// the agreement's text as Markdown (the parts that matter for the work - not the signing form or the mails)
function docMd(d) {
  const out = [], para = (t) => (Array.isArray(t) ? t : t ? [t] : []).forEach((x) => out.push(String(x)));
  const items = (list) => (list || []).forEach((x) => {
    if (typeof x === 'string') out.push(`- ${x}`);
    else if (x && x.name) out.push(`- **${x.name}**${x.n ? ` (${x.n})` : ''}: ${[].concat(x.text || []).join(' ')}`);
  });
  if (d.lead) out.push(d.lead, '');
  for (const f of d.facts || []) out.push(`- ${f.join(' ')}`);
  for (const k of Object.keys(d)) {
    const s = d[k];
    if (!s || typeof s !== 'object' || Array.isArray(s) || !s.title || ['sign', 'preview', 'mails'].includes(k)) continue;
    out.push('', `### ${s.title}`);
    if (s.total) out.push(`סה״כ: ${s.total}`);
    if (s.head && s.rows) { out.push(`| ${s.head.join(' | ')} |`, `|${s.head.map(() => '---').join('|')}|`); for (const r of s.rows) out.push(`| ${r.join(' | ')} |`); }
    items(s.items); items(s.steps); para(s.text);
  }
  return out.join('\n');
}
function text(c) {
  const out = [`# ${c.name} - a Shlomiverse customer`, `Customer page (Shlomi's, private): ${SITE}/customers/${c.id}`, ''];
  out.push('The brand Shlomi makes sponsored videos for, starring Shlomiverse characters. Before writing any script for them, read the brief',
    'below in full - especially what they do NOT want said, and which fields to promote / never show - and follow the agreement\'s scope.', '');
  c.briefs.forEach((b, i) => { out.push(`## Brief${c.briefs.length > 1 ? ` ${i + 1}` : ''}: ${b.title || ''}`.trim() + (b.at ? ` (${day(b.at)})` : ''), '', b.md, ''); });
  if (!c.briefs.length) out.push('## Brief', 'No brief yet.', '');
  c.contracts.forEach((a, i) => {
    out.push(`## Agreement: ${a.title || a.brand} - ${a.link}`, `Status: ${a.status} (${a.statusText})${a.client ? `. Signed by ${a.client.name}, ${a.client.role}${a.client.company ? `, ${a.client.company}` : ''} on ${day(a.client.at)}` : ''}${a.owner ? `; countersigned ${day(a.owner.at)}` : ''}.`);
    if (a.people.length) out.push(`Their people in the process: ${a.people.map((p) => `${p.name}${p.final ? ' (final approval)' : ''}`).join(', ')}.`);
    if (a.pays.length) out.push(`Payments: ${a.pays.map((p) => `${p.n}) ${p.when} - ${nis(p.net)} + VAT${p.paid ? ' - received' : ''}`).join('; ')}.`);
    out.push('', docMd(c.docs[i]), '');
  });
  if (c.scripts.length) out.push('## Their scripts (Shlomiverse Studio ⇄ the customer\'s review page)', ...c.scripts.map((s) => `- ${s.title} | ${s.status} | round ${s.round} | ${s.link}`));
  return out.join('\n');
}
const listText = (rows) => (rows.length ? rows.map((r) => `- ${r.id} | ${r.name} | agreement: ${r.statusText} | briefs: ${r.briefs}`).join('\n') + '\n\nget_customer <id or name> gives the brief and the agreement in full.' : 'No customers yet.');

module.exports = { list, get, find, text, listText, SITE };
