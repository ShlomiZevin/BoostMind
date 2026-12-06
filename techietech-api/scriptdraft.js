// Scripts his ChatGPT writes, saved straight into the verse (his ask, 2026-12-04: "I can tell the GPT, write it to the verse, and
// then I can come to a Claude session and read the script and prepare the Studio"). No file, no Studio project: a script is ONE
// record - Firestore scriptReviews/<id>, owned by scriptreview.js (verseScript) - the same record his web view
// (shlomiverse.com/script/, customers as folders; a script without a customer = a Shlomiverse sketch), the Studio's Reader and the
// customer's review page all show. This module only turns the MCP's call into that module's own ops (send = a new script,
// save = its next version, get, list), so everything a script gets there (rounds, revs, line merge, comments, the customer's
// details) a ChatGPT draft gets too. The text is read with the Reader's own parser (scriptboard.js). A Studio project is made
// later, from the record, when Shlomi tells a session to.
const { boardOf } = require('./scriptboard');
const customers = require('./customers');

const admin = require('firebase-admin');

const BY = 'chatgpt';

// each character's speaking pace - ONE fact on its record (catalogCharacters/<id>.pace.wpm, measured in the Studio's Reader; his
// rule 2026-12-04) - so ChatGPT writes to the length the customer was promised. A line takes 0.3 + words / (wpm / 60) seconds
// (the Reader's formula, the same one the customer's page shows).
let paceCache = { at: 0, chars: [] };
async function paces() {
  if (Date.now() - paceCache.at < 60e3) return paceCache.chars;
  const s = await admin.firestore().collection('catalogCharacters').select('name', 'name_en', 'aka', 'pace').get();
  paceCache = { at: Date.now(), chars: s.docs.map((d) => ({ id: d.id, ...d.data() })) };
  return paceCache.chars;
}
const key = (x) => String(x || '').trim().toLowerCase();
async function paceOf(id) { const c = (await paces()).find((x) => x.id === id); return c && +(c.pace && c.pace.wpm) ? Math.round(+c.pace.wpm) : 0; }
function paceLine(wpm) {
  if (!wpm) return '';
  return `
## Speaking pace (measured in the Studio)
~${wpm} words a minute: 30 seconds of them talking is ~${Math.round((30 * wpm) / 60)} words, 60 seconds ~${wpm}. A line takes 0.3 + words / ${(wpm / 60).toFixed(2)} seconds - write to the length the video needs (for a brand: the agreement's length).`;
}
// how long the script is when they say it: each spoken line at its speaker's pace (no pace on record = the average of the others)
async function lengthOf(board) {
  const chars = await paces(), wpm = {};
  for (const p of board.speakers.filter((x) => !x.isDirection)) {
    const c = chars.find((x) => [x.id, x.name, x.name_en, ...(x.aka || [])].map(key).includes(key(p.name)));
    if (c && +(c.pace && c.pace.wpm)) wpm[p.id] = +c.pace.wpm;
  }
  const known = Object.values(wpm), avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 150;
  let sec = 0;
  for (const l of board.scenes.flatMap((x) => x.lines)) if (l.type !== 'direction') sec += 0.3 + String(l.text).trim().split(/\s+/).filter(Boolean).length / ((wpm[l.speaker] || avg) / 60);
  const missing = board.speakers.filter((x) => !x.isDirection && !wpm[x.id]).map((x) => x.name);
  return `~${Math.round(sec)} seconds spoken${missing.length ? ` (no measured pace for ${missing.join(', ')} - counted at ${Math.round(avg)} words/min)` : ''}`;
}
const err = (msg) => { const e = new Error(msg); e.user = true; return e; };
function ops() {
  const m = require('./scriptreview');
  if (typeof m.owner !== 'function') throw err('Saving scripts to the verse is not open yet - give Shlomi the script here in the chat.');
  return m.owner;
}
async function call(b) {
  try { return await ops()(b); } catch (e) {
    if (e.user) throw e;
    const code = e.message;
    if (code === 'changed') throw err('The script changed since you read it (Shlomi or the Studio edited it). Read it again with get_script, put your change on top of THAT text, and save with its rev as base_rev.');
    if (code === 'missing') throw err(`No script "${b.id}" - see list_scripts.`);
    if (code === 'empty') throw err('The script has no lines. Write it as "שם הדמות: הטקסט", a line each (see get_writing_guide).');
    if (code === 'id') throw err('Bad script id - use the id list_scripts or save_script gave.');
    throw e;
  }
}

// the text as the Studio keeps it: "# <title>" on the first line, then the script
function shape(title, text) {
  let t = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!t) throw err('text is empty');
  const first = t.split('\n')[0];
  if (first.startsWith('# ')) { if (title) t = `# ${title}\n${t.split('\n').slice(1).join('\n')}`; } else t = `# ${title || 'תסריט'}\n\n${t}`;
  if (t.length > 60000) throw err('The script is too long.');
  const { title: tt, board } = boardOf(t + '\n');
  if (!board.scenes.length) throw err('The script has no lines. Write it as "שם הדמות: הטקסט", a line each (see get_writing_guide).');
  return { text: t + '\n', title: tt, board };
}

// the words around the script on the customer's page (2026-12-06): subtitle = the line under the title; description = "a few
// words to the customer" - the box beside the script (what this video is about, what the next ones will cover)
const words = (a) => ({ ...Object.fromEntries(['subtitle', 'description', 'pov', 'caption'].filter((k) => typeof a[k] === 'string').map((k) => [k, a[k].trim()])),
  ...(Array.isArray(a.approvers) ? { approvers: a.approvers.map((x) => String(x).trim()).filter(Boolean).slice(0, 6) } : {}),
  ...(Array.isArray(a.end) ? { end: a.end } : typeof a.end === 'string' ? { end: a.end.split(/\n/).map((x) => x.trim()).filter(Boolean) } : {}) });   // (the server shapes each one: {text, see})
// the text on the video is a field, never a direction (2026-12-06): a "[הטקסט על הסרטון: ...]" line in the text moves to pov
const POV_LINE = /^\s*[\[(]\s*(?:ה?טקסט על (?:ה)?סרטון|טקסט על המסך|POV)\s*[:：]\s*(.+?)\s*[\])]\s*$/m;
function liftPov(a) {
  const m = typeof a.text === 'string' && POV_LINE.exec(a.text);
  if (!m) return a;
  return { ...a, text: a.text.replace(POV_LINE, '').replace(/\n{3,}/g, '\n\n'), ...(typeof a.pov === 'string' ? {} : { pov: m[1] }) };
}
async function save(a) {
  a = liftPov(a);
  let cur = null;
  if (a.script_id && !String(a.text || '').trim()) {   // only the words around it (or the title): the script stays as it is
    if (a.base_rev == null) throw err('A change needs base_rev - the rev get_script (or your last save_script) gave.');
    cur = await call({ op: 'get', id: String(a.script_id) });
    if (!Object.keys(words(a)).length && !a.title) throw err('Nothing to change - give text, title, subtitle, description, pov, caption, end or approvers.');
  }
  const { text, title, board } = shape(String(a.title || (cur && cur.title) || '').trim().slice(0, 160), cur ? cur.text : a.text);
  const n = board.scenes.reduce((k, s) => k + s.lines.length, 0);
  if (a.script_id) {
    if (a.base_rev == null) throw err('A new version needs base_rev - the rev get_script (or your last save_script) gave. Read the script first: it may have been edited since.');
    const r = await call({ op: 'save', id: String(a.script_id), text, board, title, ...words(a), from: 'studio', baseRev: Number(a.base_rev), by: BY });
    if (r.same) return `Nothing changed - the script is already exactly this (rev ${r.rev}).`;
    const g = await call({ op: 'get', id: String(a.script_id) });
    return `Saved - a new version of "${title}" (rev ${r.rev}, ${n} lines, ${await lengthOf(board)}). Shlomi sees it now in the Studio's Reader and at ${g.link}.\nNext version: save_script with script_id "${a.script_id}" and base_rev ${r.rev}.`;
  }
  let brand = '', cid = '', of;
  if (a.customer) {
    const c = await customers.get(a.customer);
    if (!c) throw err(`No customer "${a.customer}" - see list_customers (a regular Shlomiverse sketch: leave customer out).`);
    brand = c.name; cid = c.id;
    of = (c.contracts[0] || {}).videos || undefined;   // "script N of M": M = the videos their agreement is for
  }
  const slug = String(a.slug || cid || 'sketch').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'sketch';
  const r = await call({ op: 'send', slug, title, text, board, brand, customer: cid, by: BY, ...words(a), ...(of ? { of } : {}) });
  return `Saved to the verse - "${title}" (${n} lines, ${await lengthOf(board)}${brand ? `, for ${brand}` : ', a Shlomiverse sketch'}).
Script id: ${r.id} (rev 1). Shlomi sees it now in the Studio's Reader and at ${r.link}${brand ? ' (in the customer\'s folder)' : ''}.
${brand ? 'The brand sees nothing until Shlomi sends them the link himself.\n' : ''}Next version: save_script with script_id "${r.id}" and base_rev 1. Shlomi makes the Studio project from it in a Claude session when it is ready.`;
}

const when = (t) => (t ? new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Jerusalem', dateStyle: 'medium', timeStyle: 'short' }) : '');
async function read(a) {
  const r = await call({ op: 'get', id: String(a.script_id || '') });
  const open = (r.comments || []).filter((c) => !c.resolved);
  const out = [`# ${r.title}`, `Script id: ${r.id} | ${r.brand ? `customer: ${r.brand}` : 'a Shlomiverse sketch'} | ${r.status === 'approved' ? `APPROVED${(r.approvedBy || []).length ? ` by ${r.approvedBy.join(', ')}` : ''}` : 'open'} | round ${r.round} | rev ${r.rev} (base_rev for your next save_script) | ${r.link}`,
    `Length: ${r.board && r.board.scenes ? await lengthOf(r.board) : '-'}`, `Subtitle (the line under the title): ${r.subtitle || '-'}`, `Description (the box to the customer beside the script): ${r.description || '-'}`, `POV (the text on the video): ${r.pov || '-'}`, `Caption (the social post text): ${r.caption || '-'}`, `Approvers (who approves it on the customer page): ${(r.approvers || []).join(', ') || '-'}`, `End captions (after the video, one each): ${(r.end || []).length ? r.end.map((x, i) => `${i + 1}. ${x.text || ''}${x.see ? ` [seen: ${x.see}]` : ''}`).join(' | ') : '-'}`, '', '## The script (exactly as the Studio has it)', '', String(r.text || '').trim(), ''];
  if (open.length) {
    out.push(`## Open comments (${open.length})`);
    for (const c of open) out.push(`- ${c.owner ? 'Shlomi' : c.author || 'the customer'}${c.round !== r.round ? ` (round ${c.round})` : ''}, ${when(c.createdAt)}: ${c.text}${c.quote ? `\n  on the line: "${c.quote}"` : ''}`);
  } else out.push('No open comments.');
  return out.join('\n');
}

async function list(a) {
  let names = null;
  if (a.customer) {
    const c = await customers.find(a.customer);
    if (!c) throw err(`No customer "${a.customer}" - see list_customers.`);
    names = new Set([c.name, ...(c.aka || [])]);
  }
  const { reviews } = await call({ op: 'list' });
  const rows = reviews.filter((r) => !r.off && !r.test && (!names || names.has(r.brand))).slice(0, 60);
  if (!rows.length) return names ? 'No scripts for this customer yet.' : 'No scripts yet.';
  return `${rows.map((r) => `- ${r.id} | ${r.title} | ${r.brand || 'Shlomiverse sketch'} | ${r.status} | rev ${r.rev} | ${when(r.updatedAt)}${r.comments ? ` | ${r.comments} open comments` : ''}`).join('\n')}\n\nget_script <id> = the text and the comments.`;
}

module.exports = { save, read, list, paceOf, paceLine };
