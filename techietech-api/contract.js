// Agreements signed online (his ask, 2026-11-30): https://shlomiverse.com/offer/<id> - a simple address per brand
// (/contract/midrag - his call 2026-11-30: "a simple URL, no thousand securities, it is someone I talk to on WhatsApp").
// The text and the price live in Firestore `contracts/<id>` (no client rule = nobody reads it but this function) - never in git,
// the repo is public. A session writes it with contract.cjs (the private boostart repo); he decides when it opens for signing.
//   draft -> open -> signed (the brand) -> done (him too). A draft shows with a "draft" bar, and nobody can sign it.
// What was signed can't change: the text's fingerprint is checked at signing and the exact text is kept beside the signature.
// No code by mail and no sign-in for the brand (his call); his own signature needs his Google account.
// The payment demands (2026-12-03): /offer/<id>/pay/1, /2, /3 - one link per payment, a document of its own (nothing of it on
// the offer). His bank details: he types them on a pay link with #shlomi (op bank, his account only); they live in
// `contractPay/bank` (no client rule). contract.cjs paid <id> <n> marks a payment received.
// Auto countersign (his ask, 2026-12-03: "have my signature ready, sign and send it back by itself"): `contractPay/owner` = {from: <an
// agreement he countersigned>}. When a brand signs, his name, number, address and drawn signature from that agreement are put on this
// one at once and both get the signed copy. He turns it on / off on #shlomi (op auto, his account only).
// A brand that signs becomes a customer (customers.js: Backstage → לקוחות and the MCP) - its agreement, payments and briefs in one record.
const crypto = require('crypto');
const admin = require('firebase-admin');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const guard = require('./guard');
const mailer = require('./mailer');
const customers = require('./customers');
const socials = require('./socials');

if (!admin.apps.length) admin.initializeApp();
const db = () => admin.firestore();
const bucket = () => admin.storage().bucket('shlomiverse-private');
const SITE = 'https://shlomiverse.com';
const HIM = 'rJLlCV393shl7njhzWZmoaE15Yp2';   // his account
const idOk = (s) => /^[a-z0-9][a-z0-9-]{1,40}$/.test(String(s || ''));
const EMAIL = /^[A-Za-z0-9._%+'-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}$/;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };
const ms = (t) => (t && t.toMillis ? t.toMillis() : null);
// the words of the mails are part of the text he approves (doc.mails)
const words = (c, k, v = {}) => { const m = (JSON.parse(c.docJson).mails || {})[k] || {}; const f = (t) => String(t || '').replace(/\{(\w+)\}/g, (x, n) => v[n] ?? x); return { subject: f(m.subject), title: f(m.title), text: f(m.text), button: f(m.button) }; };
class Stop extends Error { constructor(code, status = 400) { super(code); this.status = status; } }

// the fingerprint of exactly what the signer sees
const printOf = (c) => sha(JSON.stringify([c.version, c.brand, c.docJson]));
const links = (id) => ({ page: `${SITE}/offer/${id}`, mine: `${SITE}/offer/${id}#shlomi` });

async function telegram(text) {
  try {
    const tok = await (await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'Metadata-Flavor': 'Google' } })).json();
    const r = await fetch('https://secretmanager.googleapis.com/v1/projects/boostmind-b052c/secrets/studio-keys/versions/latest:access', { headers: { authorization: `Bearer ${tok.access_token}` } });
    const k = JSON.parse(Buffer.from((await r.json()).payload.data, 'base64').toString('utf8'));
    if (k.TELEGRAM_TOKEN && k.TELEGRAM_CHAT_ID) await fetch(`https://api.telegram.org/bot${k.TELEGRAM_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: k.TELEGRAM_CHAT_ID, text }) });
  } catch (e) { console.error('contract telegram', e.message); }
}
function mailOf(subject, title, text, button, href, big) {
  const e = guard.esc;
  return { subject, text: `${title}\n\n${text}${big ? `\n\n${big}` : ''}${href ? `\n\n${href}` : ''}`,
    html: `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:#070404"><div dir="rtl" style="background:#070404;padding:36px 18px;font-family:Heebo,Arial,sans-serif;text-align:center;color:#ffffff">
<img src="${SITE}/verse/logo-160.png" width="104" alt="שלומיוורס" style="display:block;margin:0 auto 22px;border:0">
<div style="font-size:24px;line-height:1.25;font-weight:800;margin-bottom:10px">${e(title)}</div>
<div style="font-size:16px;line-height:1.6;color:#d8d2ce;max-width:440px;margin:0 auto">${e(text)}</div>
${big ? `<div style="font-size:42px;font-weight:900;letter-spacing:10px;color:#ff6a1f;direction:ltr;margin:18px 0">${e(big)}</div>` : ''}
${href ? `<a href="${e(href)}" style="display:inline-block;margin-top:24px;background:#ff6a1f;color:#ffffff;font-weight:800;font-size:17px;text-decoration:none;padding:15px 34px;border-radius:99px">${e(button)}</a>` : ''}
<div style="font-size:12px;color:#8a827c;margin-top:30px">שלומיוורס</div></div></body></html>` };
}
const letter = (c, k, v, href, big) => { const w = words(c, k, v); return mailOf(w.subject, w.title, w.text, w.button, href, big); };
const myEmail = async () => (await admin.auth().getUser(HIM)).email;
const send = (to, kind, m, fromName = 'שלומיוורס') => mailer.deliver({ to, kind, m, fromName });

async function load(id) {
  const d = idOk(id) ? await db().collection('contracts').doc(id).get() : null;
  if (!d || !d.exists || d.data().off) throw new Stop('missing', 404);
  return { ref: d.ref, c: d.data() };
}
// the picture's name carries its own fingerprint and it is stored BEFORE the record says signed - a record never points at nothing
const img = async (id, who, s) => { try { const [b] = await bucket().file(`contracts/${id}/${who}-${s.sig}.png`).download(); return `data:image/png;base64,${b.toString('base64')}`; } catch { return null; } };

const VAT = 0.18;
const bankDoc = () => db().collection('contractPay').doc(process.env.CONTRACT_DRY ? 'bank-test' : 'bank');   // a local test never touches the real one
const bankOf = async () => { const d = await bankDoc().get(); return d.exists ? d.data() : null; };
// each payment: its amount before VAT, the VAT, the total; paid = it arrived (contract.cjs paid)
// A payment he moved after signing (contract.cjs move <id> <n> <video>): `payMoved` = {<n>: {after, when}} - the demand and his card
// show the new moment; the signed text itself never changes.
function movedOf(c, n) { return (c.payMoved || {})[n] || {}; }
function paysOf(c) {
  const rows = (JSON.parse(c.docJson).pay || {}).rows || [];
  return rows.map((r, i) => { const net = +String(r[2]).replace(/[^\d]/g, ''), vat = Math.round(net * VAT); return { n: i + 1, when: movedOf(c, i + 1).when || r[0], net, vat, sum: net + vat, paid: !!(c.paid || [])[i] }; });
}
async function view(id, c, pay) {
  const one = async (who, s) => (s ? { name: s.name, role: s.role || '', company: s.company || '', companyId: s.companyId || '', address: s.address || '', email: s.email || '', at: ms(s.at), img: await img(id, who, s) } : null);
  const [client, owner] = await Promise.all([one('client', c.client), one('owner', c.owner)]);
  return { id, status: c.status, version: c.version, brand: c.brand, print: printOf(c), doc: JSON.parse(c.docJson), logo: c.logo || null, client, owner,
    people: (c.people || []).map((p) => ({ name: p.name, email: p.email, final: !!p.final })), socials: c.socials || {},
    ...(pay && c.status !== 'draft' ? { pays: paysOf(c), bank: await bankOf(), to: (c.client && c.client.company) || c.brand, invoiceEmail: (c.client && c.client.invoiceEmail) || '' } : {}) };
}

async function get(b, req) {
  const { ref, c } = await load(b.id);
  if (b.pay) return view(b.id, c, true);   // /offer/<id>/pay/<n> - one payment's demand, a link he sends himself
  if (c.status === 'open' && !b.mine && !c.seenAt) {
    const first = await db().runTransaction(async (t) => { const d = (await t.get(ref)).data(); if (d.seenAt) return false; t.update(ref, { seenAt: FieldValue.serverTimestamp() }); return true; });
    if (first && !c.test) await telegram(`ההסכם עם ${c.brand} נפתח בפעם הראשונה.`);
  }
  return view(b.id, c);
}

const keep = (id, who, sig) => bucket().file(`contracts/${id}/${who}-${sha(sig)}.png`).save(sig, { contentType: 'image/png', resumable: false });
// a drawn signature: a real PNG, small, not empty (the page checks that something was drawn)
function png(v) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(v || ''));
  if (!m || m[1].length > 700000) throw new Stop('signature');
  const buf = Buffer.from(m[1], 'base64');
  if (!guard.fileOk(buf, ['png']) || buf.length < 400) throw new Stop('signature');
  return buf;
}
function people(list) {
  const out = (Array.isArray(list) ? list : []).slice(0, 3).map((p) => ({ name: guard.text(p && p.name, 80), email: guard.text(p && p.email, 254).toLowerCase(), final: !!(p && p.final) })).filter((p) => p.name || p.email);
  if (!out.length || out.some((p) => p.name.length < 2 || !EMAIL.test(p.email)) || out.filter((p) => p.final).length !== 1) throw new Stop('people');
  return out;
}

async function sign(b, req) {
  const { ref, c } = await load(b.id);
  if (c.status !== 'open') throw new Stop('closed', 409);
  const s = { company: guard.text(b.company, 120), companyId: guard.text(b.companyId, 20).replace(/\D/g, ''), name: guard.text(b.name, 80), role: guard.text(b.role, 80), email: guard.text(b.email, 254).toLowerCase(), invoiceEmail: guard.text(b.invoiceEmail, 254).toLowerCase() };
  for (const k of ['company', 'name', 'role']) if (s[k].length < 2) throw new Stop(k);
  if (!/^\d{8,9}$/.test(s.companyId)) throw new Stop('companyId');
  if (!EMAIL.test(s.email)) throw new Stop('email');
  if (!EMAIL.test(s.invoiceEmail)) throw new Stop('invoiceEmail');
  if (b.consent !== true) throw new Stop('consent');
  const soc = socials.clean(b.socials);   // their accounts, for tagging (optional; a name that isn't one is said at its field)
  if (soc.bad) throw new Stop(`s_${soc.bad}`);
  const who = people(b.people), sig = png(b.signature);
  if (await guard.limit(`contract:sign:${guard.ip(req)}`, 30, guard.HOUR)) throw new Stop('slow', 429);
  await keep(b.id, 'client', sig);
  const r = await db().runTransaction(async (t) => {
    const x = (await t.get(ref)).data();
    if (x.status !== 'open') return 'closed';
    if (!same(b.print, printOf(x))) return 'changed';   // the text moved while they were reading
    t.update(ref, { status: 'signed', people: who, socials: soc.socials, client: { ...s, at: Timestamp.now(), ip: guard.ip(req), ua: guard.text(req.get('user-agent'), 300), print: printOf(x), sig: sha(sig), consent: true } });
    return 'ok';
  });
  if (r !== 'ok') throw new Stop(r, r === 'closed' || r === 'changed' ? 409 : 400);
  await customers.fromContract(b.id, c).catch((e) => console.error('contract customer', e.message));   // a brand that signed = a customer (Backstage → לקוחות)
  await bucket().file(`contracts/${b.id}/text-v${c.version}.json`).save(JSON.stringify({ version: c.version, brand: c.brand, print: printOf(c), doc: JSON.parse(c.docJson) }), { contentType: 'application/json', resumable: false });
  const l = links(b.id);
  // auto countersign: his saved signature goes on at once, and the signed copy goes to both (instead of "waiting for you")
  const a = await autoSig().catch((e) => { console.error('contract auto', e.message); return null; });
  if (a && await ownerSigns(b.id, ref, a.s, a.sig).catch((e) => { console.error('contract auto', e.message); return false; })) {
    if (!process.env.CONTRACT_DRY && !c.test) await telegram(`${c.brand} חתמו על ההסכם (${s.name}, ${s.role}), והחתימה שלך נוספה אוטומטית. ההסכם החתום נשלח אליהם במייל:\n${l.page}`);
    return view(b.id, (await ref.get()).data());
  }
  if (!process.env.CONTRACT_DRY) await Promise.all([
    send(s.email, 'contract-signed', letter(c, 'signed', {}, l.page)),
    myEmail().then((to) => send(to, 'contract-signed', mailOf(`${c.brand} חתמו על ההסכם`, `${c.brand} חתמו`, `${s.name}, ${s.role}. ההסכם מחכה לחתימה שלך.`, 'לחתום', l.mine))),
    c.test ? null : telegram(`${c.brand} חתמו על ההסכם (${s.name}, ${s.role}). מחכה לחתימה שלך:\n${l.mine}`),
  ]).catch((e) => console.error('contract mails', e.message));
  return view(b.id, (await ref.get()).data());
}

async function countersign(b, req) {
  const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
  const u = m ? await admin.auth().verifyIdToken(m[1]).catch(() => null) : null;
  if (!process.env.CONTRACT_DRY && (!u || u.uid !== HIM)) throw new Stop('not_him', 403);
  const { ref, c } = await load(b.id);
  if (c.status !== 'signed') throw new Stop('closed', 409);
  const s = { name: guard.text(b.name, 80), companyId: guard.text(b.companyId, 20).replace(/\D/g, ''), address: guard.text(b.address, 160) };
  if (s.name.length < 2) throw new Stop('name');
  if (!/^\d{8,9}$/.test(s.companyId)) throw new Stop('companyId');
  if (!(await ownerSigns(b.id, ref, s, png(b.signature)))) throw new Stop('closed', 409);
  return view(b.id, (await ref.get()).data());
}
// his signature goes on a signed agreement; both sides get the signed copy
async function ownerSigns(id, ref, s, sig) {
  await keep(id, 'owner', sig);
  const ok = await db().runTransaction(async (t) => {
    const x = (await t.get(ref)).data();
    if (x.status !== 'signed' || !same(x.client.print, printOf(x))) return false;
    t.update(ref, { status: 'done', owner: { ...s, at: Timestamp.now(), print: printOf(x), sig: sha(sig) } });
    return true;
  });
  if (ok && !process.env.CONTRACT_DRY) {
    const c = (await ref.get()).data(), mail = letter(c, 'done', {}, links(id).page);
    await Promise.all([send(c.client.email, 'contract-done', mail), myEmail().then((to) => send(to, 'contract-done', mail))]).catch((e) => console.error('contract mails', e.message));
  }
  return ok;
}
const ownerDoc = () => db().collection('contractPay').doc(process.env.CONTRACT_DRY ? 'owner-test' : 'owner');
// the signature to use by itself: his countersignature on the agreement auto points at (null = off)
async function autoSig() {
  const o = await ownerDoc().get(), from = o.exists && o.data().from;
  const d = idOk(from) ? await db().collection('contracts').doc(from).get() : null, w = d && d.exists && d.data().owner;
  if (!w) return null;
  const [buf] = await bucket().file(`contracts/${from}/owner-${w.sig}.png`).download().catch(() => [null]);
  return buf ? { s: { name: w.name, companyId: w.companyId, address: w.address || '' }, sig: buf, from } : null;
}
// op auto (his account): on = sign by itself from now on with the signature of agreement `from` (one he countersigned); off; or just ask
async function auto(b, req) {
  const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
  const u = m ? await admin.auth().verifyIdToken(m[1]).catch(() => null) : null;
  if (!process.env.CONTRACT_DRY && (!u || u.uid !== HIM)) throw new Stop('not_him', 403);
  if (b.on === true) {
    const { c } = await load(b.from);
    if (!c.owner) throw new Stop('no_owner');
    await ownerDoc().set({ from: b.from, at: FieldValue.serverTimestamp() });
  } else if (b.on === false) await ownerDoc().delete();
  const a = await autoSig();
  return { on: !!a, from: a ? a.from : '' };
}

// GET /contract/<id>: the page, with this agreement's own link preview (WhatsApp); /contract/<id>/share.jpg = its picture (both
// logos, made by contract.cjs, in the private bucket). Only the names show there, never the text or the price.
let page = { t: 0, html: '' };
async function pageOf(req, res) {
  const [, , id = '', file = '', nth = ''] = req.path.split('/');
  const d = idOk(id) ? await db().collection('contracts').doc(id).get() : null, c = d && d.exists && !d.data().off ? d.data() : null;
  if (!c && await guard.limit(`contract:miss:${guard.ip(req)}`, 60, guard.HOUR)) return res.status(429).send('');
  const pay = file === 'pay' && /^[1-3]$/.test(nth);   // /offer/<id>/pay/<n>: payment n alone, the same page with its own preview
  if (file && !pay) {
    if (file !== 'share.jpg' || !c) return res.status(404).send('');
    const [b] = await bucket().file(`contracts/${id}/share.jpg`).download().catch(() => [null]);
    if (!b) return res.redirect(302, `${SITE}/contract/img/share.jpg`);
    res.set('Content-Type', 'image/jpeg'); res.set('Cache-Control', 'public, max-age=600');
    return res.send(b);
  }
  if (Date.now() - page.t > 60e3) { const r = await fetch(`${SITE}/contract/index.html`); if (!r.ok) throw new Error('page ' + r.status); page = { t: Date.now(), html: await r.text() }; }
  let html = page.html;
  if (c) {
    const p = pay ? { title: `דרישת תשלום ${nth} | ${c.brand} × שלומיוורס`, text: `${c.brand} × שלומיוורס` } : JSON.parse(c.docJson).preview || {}, e = guard.esc, set = (re, v) => { html = html.replace(re, (m, a, z) => a + e(v) + z); };
    set(/(<title>)[^<]*(<\/title>)/, p.title); set(/(<meta property="og:title" content=")[^"]*(")/, p.title);
    set(/(<meta name="description" content=")[^"]*(")/, p.text); set(/(<meta property="og:description" content=")[^"]*(")/, p.text);
    set(/(<meta property="og:image" content=")[^"]*(")/, `${SITE}/offer/${id}/share.jpg?v=${c.shareV || 1}`);
  }
  res.set('Content-Type', 'text/html; charset=utf-8'); res.set('Cache-Control', 'no-cache');
  return res.status(c ? 200 : 404).send(html);
}

// his bank details for the payment demand: only he sets them, from #shlomi; he sees what is saved, nobody else does before signing
async function bank(b, req) {
  const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
  const u = m ? await admin.auth().verifyIdToken(m[1]).catch(() => null) : null;
  if (!process.env.CONTRACT_DRY && (!u || u.uid !== HIM)) throw new Stop('not_him', 403);
  if (b.save) {
    const v = { bank: guard.text(b.bank, 40), branch: guard.text(b.branch, 12).replace(/\D/g, ''), account: guard.text(b.account, 24).replace(/\D/g, ''), name: guard.text(b.name, 80) };
    if (!v.bank || !v.branch || v.account.length < 4 || v.name.length < 2) throw new Stop('bank');
    await bankDoc().set({ ...v, at: FieldValue.serverTimestamp() });
  }
  const d = await bankOf();
  return d ? { bank: d.bank, branch: d.branch, account: d.account, name: d.name } : {};
}

const OPS = { get, sign, countersign, bank, auto };
async function handler(req, res) {
  res.set('Cache-Control', 'no-store'); res.set('X-Robots-Tag', 'noindex, nofollow');
  if (req.method === 'GET' && /^\/(offer|contract)\//.test(req.path || '')) { try { return await pageOf(req, res); } catch (e) { console.error('contract page', e.message); return res.redirect(302, '/contract/'); } }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  try {
    const op = Object.hasOwn(OPS, String(b.op)) ? OPS[b.op] : null;
    if (!op) throw new Stop('op');
    return res.json(await op(b, req));
  } catch (e) {
    if (!(e instanceof Stop)) console.error('verseContract', e);
    // an address that keeps asking for agreements that don't exist is slowed down
    if (e.status === 404 && await guard.limit(`contract:miss:${guard.ip(req)}`, 30, guard.HOUR)) return res.status(429).json({ error: 'slow' });
    return res.status(e.status || 500).json({ error: e instanceof Stop ? e.message : 'server' });
  }
}
exports.handler = handler;
exports.verseContract = onRequest({ region: 'europe-west1', secrets: mailer.MAIL_SECRETS, maxInstances: 2, memory: '512MiB', timeoutSeconds: 60 }, handler);
