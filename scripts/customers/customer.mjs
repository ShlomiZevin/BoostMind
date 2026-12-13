// His customers - the session's side (2026-12-03). The brands he makes sponsored videos for: one record each (customers.js),
// shown in Backstage → לקוחות and read by his ChatGPT through the verse MCP (get_customer). A brand that signs an offer becomes a
// customer by itself; this adds their briefs (and a customer that came without an offer).
//   node scripts/customers/customer.mjs list
//   node scripts/customers/customer.mjs show <id> [--out c.md]            the record as ChatGPT reads it (read the file - Hebrew)
//   node scripts/customers/customer.mjs put <id> --name-file n.txt [--contract <agreement id>] [--aka-file a.txt (a name a line)]
//   node scripts/customers/customer.mjs brief <id> --docx brief.docx [--title-file t.txt]   a brief they sent as Word: kept as Markdown + the file
//   node scripts/customers/customer.mjs brief <id> --md brief.md [--title-file t.txt]       a brief as text (WhatsApp, email)
//   node scripts/customers/customer.mjs brief-del <id> <n>
//   node scripts/customers/customer.mjs paid <id> <agreement id> <n> [--no]    payment n arrived (--no = it didn't)
//   node scripts/customers/customer.mjs note <id> --file n.txt [--why-file w.txt]   what we learned about this brand (his ChatGPT: add_customer_note)
//   node scripts/customers/customer.mjs note-del <id> <n>
//   node scripts/customers/customer.mjs socials <id> [--instagram n] [--tiktok n] [--youtube n] [--facebook n] [--x n]   their accounts for
//        tagging (new agreements ask the brand itself); the ones given change, the others stay, "" removes one; the Studio tags from here
// The brief is THEIR words, kept exactly as they wrote them. Hebrew always through files. Nothing here sends anything to anyone.
import fs from 'node:fs';
import path from 'node:path';
import { ownerKey } from '../owner-key.mjs';

const API = 'https://europe-west1-boostmind-b052c.cloudfunctions.net/verseOwner';
const KEY = ownerKey();   // (found by itself - scripts/owner-key.mjs; never ask him for it)
if (!KEY) { console.error('OWNER_KEY is needed (his owner key)'); process.exit(1); }
const [cmd, id, ...rest] = process.argv.slice(2);
const opt = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const readOpt = (n) => (opt(n) ? fs.readFileSync(opt(n), 'utf8').replace(/^﻿/, '').trim() : null);
const die = (m) => { console.error(m); process.exit(1); };
async function api(op, body) {
  const r = await fetch(`${API}?op=${op}`, { method: 'POST', headers: { authorization: 'Key ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`${op}: ${r.status} ${j.error || ''}`);
  return j;
}

try {
  if (cmd === 'list') {
    const { customers } = await api('customerList');
    for (const c of customers) console.log(`${c.id} | agreement: ${c.status || '-'} | briefs ${c.briefs} | paid ${c.paid}/${c.pays} | ${c.link}`);
  } else if (!id) die('usage: see the top of scripts/customers/customer.mjs');
  else if (cmd === 'show') {
    const c = await api('customerGet', { id });
    const out = [`# ${c.name} (${c.id}) - ${c.link}`, '', ...c.contracts.map((a) => `Agreement ${a.id}: ${a.statusText} | ${a.link} | paid ${a.pays.filter((p) => p.paid).length}/${a.pays.length}`),
      ...c.briefs.map((b) => `\n## Brief ${b.n}: ${b.title}\n\n${b.md}`), ...(c.notes.length ? ['\n## What we learned about them', ...c.notes.map((x) => `${x.n}. ${x.text}`)] : []),...c.scripts.map((s) => `Script: ${s.title} | ${s.status} | ${s.link}`)].join('\n');
    if (opt('out')) { fs.writeFileSync(opt('out'), out); console.log('written', opt('out')); } else console.log(`${c.id} | briefs ${c.briefs.length} | agreements ${c.contracts.length} | scripts ${c.scripts.length} (--out file for the text)`);
  } else if (cmd === 'put') {
    const r = await api('customerPut', { id, name: readOpt('name-file') || undefined, contract: opt('contract') || undefined, aka: opt('aka-file') ? readOpt('aka-file').split(/\r?\n/).map((x) => x.trim()).filter(Boolean) : undefined });
    console.log(r.created ? 'new' : 'updated', r.id, r.link);
  } else if (cmd === 'socials') {
    const nets = ['instagram', 'tiktok', 'youtube', 'facebook', 'x'], cur = (await api('customerGet', { id })).socials || {};
    const given = Object.fromEntries(nets.filter((n) => process.argv.includes('--' + n)).map((n) => [n, opt(n) || '']));
    if (Object.keys(given).length) await api('customerPut', { id, socials: { ...cur, ...given } });
    console.log(JSON.stringify((await api('customerGet', { id })).socials));
  } else if (cmd === 'brief') {
    const docx = opt('docx'), md = readOpt('md');
    if (!docx && !md) die('--docx file or --md file');
    const r = await api('customerBrief', { id, title: readOpt('title-file') || undefined, ...(docx ? { docx: fs.readFileSync(docx).toString('base64'), fileName: path.basename(docx) } : { md }) });
    console.log('brief', r.n, '|', r.chars, 'chars |', r.link);
  } else if (cmd === 'brief-del') {
    await api('customerBriefDel', { id, n: +rest[0] }); console.log('removed brief', rest[0]);
  } else if (cmd === 'paid') {
    const [contract, n] = rest;
    await api('customerPaid', { id, contract, n: +n, paid: !process.argv.includes('--no') }); console.log('payment', n, process.argv.includes('--no') ? 'not received' : 'received');
  } else if (cmd === 'note') {
    const r = await api('customerNote', { id, text: readOpt('file'), why: readOpt('why-file') || undefined, by: 'session' }); console.log('note', r.n, '|', r.link);
  } else if (cmd === 'note-del') {
    await api('customerNoteDel', { id, n: +rest[0] }); console.log('removed note', rest[0]);
  } else die('unknown command');
} catch (e) { die(e.message); }
