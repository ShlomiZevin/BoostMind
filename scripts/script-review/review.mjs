// A Studio script -> a client's page (shlomiverse.com/script/<id>) and their comments back (his ask, 2026-12-03).
// The SAME text the Reader shows and he films from (zoomcut/scripts/<id>.txt, or a project's script) - parsed by the Reader's own
// parser (zoomcut/render/reader/parse.js) into the Storyboard's scenes and lines, sent as a round to verseScript
// (techietech-api/scriptreview.js). The Reader's "Client" button calls this module; a session can too:
//   node scripts/script-review/review.mjs send <script:id | project id | file.txt> [--brand <name>] [--title-file t.txt]
//        [--subtitle-file s.txt] [--description-file d.txt] [--approvers "נועה,דן"] [--logo https://...] [--new] [--test]
//   node scripts/script-review/review.mjs get <review id | script:id | project> [--out c.md]   (every comment + the line it's on)
//   node scripts/script-review/review.mjs list
//   node scripts/script-review/review.mjs set <review id> [--approvers "a,b"] [--off] [--on] [--reopen]
//   node scripts/script-review/review.mjs media add <review id> <file> [--note-file n.txt] [--name x] [--hide]   the script's media: the
//        customer sees each file + its note (what it is for in the video) on the script page, unless --hide; the Studio brings it
//        into the script's project Media by itself. Also: media list <id> | media set <id> <media id> [--note-file f] [--hide|--show] | media del <id> <media id>
// ONE script, two views (2026-12-03): once a script has a customer (the Reader's "Customer" button), the record on the server IS
// the script - the Studio keeps a copy in zoomcut/scripts/customers/<id>.txt (git-ignored) that render/server.mjs syncs both ways
// by itself (saveText up, the record's text down). shlomiverse.com/script/ = his customers and their scripts; Hebrew through files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { ownerKey } from '../owner-key.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BM = path.resolve(HERE, '..', '..');
const ZC = path.join(BM, 'zoomcut');
const API = process.env.SCRIPT_API || 'https://shlomiverse.com/script-api';
// where a Studio script lives: "script:<id>" = zoomcut/scripts/<id>.txt, a project id = its linked script or its own script.txt
export function scriptPath(key) {
  if (/\.txt$/i.test(key) && fs.existsSync(key)) return path.resolve(key);
  if (key.startsWith('script:')) return path.join(ZC, 'scripts', path.basename(key.slice(7)) + '.txt');
  const d = path.join(ZC, 'episodes', path.basename(key));
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(path.join(d, 'episode.json'), 'utf8')); } catch {}
  return cfg.script ? path.join(ZC, 'scripts', `${cfg.script}.txt`) : path.join(d, 'script.txt');
}

// the text -> the Storyboard's board: ONE copy, shared with the server (techietech-api/scriptboard.js - a script ChatGPT saves
// through the MCP is read the same way), with the Reader's own parser (zoomcut/render/reader/parse.js)
export const { boardOf } = createRequire(import.meta.url)(path.join(BM, 'techietech-api', 'scriptboard.js'));

async function call(body) {
  const key = ownerKey();
  if (!key) throw new Error('no owner key (scripts/design.env OWNER_KEY)');
  const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${key}` }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`verseScript ${r.status} ${j.error || ''}`);
  return j;
}
export const list = async () => (await call({ op: 'list' })).reviews;
export const get = (id) => call({ op: 'get', id });
export const set = (id, fields) => call({ op: 'set', id, ...fields });
export const mediaFile = (id, mid) => call({ op: 'mediaFile', id, mid });   // one file of the script's media: {name, ext, type, data (base64)}

// the review that belongs to a Studio script (the newest one), or null
export async function reviewOf(key) {
  const all = (await list()).filter((r) => r.scriptKey === key && !r.off);
  return all[0] || null;
}

// send the script as it is now: a new review, or the next round of the one it already has
export async function send(key, o = {}) {
  const file = scriptPath(key);
  if (!fs.existsSync(file)) throw new Error(`no script at ${file}`);
  const text = fs.readFileSync(file, 'utf8');
  const { title, board } = boardOf(text);
  if (!board.scenes.length) throw new Error('the script has no lines');
  const had = o.new ? null : await reviewOf(key);
  const slug = o.slug || (key.startsWith('script:') ? key.slice(7) : path.basename(key, '.txt')).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  return call({ op: 'send', id: had ? had.id : undefined, slug, scriptKey: key, text, board, title: o.title || title, subtitle: o.subtitle, description: o.description,
    brand: o.brand, logo: o.logo, approvers: o.approvers, test: !!o.test });
}

// the Studio's edit of a customer script: the text (+ its board) becomes the record's next rev - the web view follows
// baseRev = the rev this text was edited from: someone saved since = refused ("verseScript 409 changed"), never overwritten
export async function saveText(id, text, baseRev) {
  const { title, board } = boardOf(text);
  if (!board.scenes.length) throw new Error('the script has no lines');
  return call({ op: 'save', id, text, board, title: title || undefined, from: 'studio', ...(baseRev != null ? { baseRev } : {}) });
}

// the comments as a page to read: by round, each with the line it was written on
export function commentsMd(r) {
  const out = [`# ${r.title}${r.brand ? ` - ${r.brand}` : ''}`, '', `${r.link} · round ${r.round} · ${r.status}${r.approvedBy?.length ? ` by ${r.approvedBy.join(', ')}` : ''}`, ''];
  for (const n of [...new Set(r.comments.map((c) => c.round))].sort()) {
    out.push(`## Round ${n}`, '');
    for (const c of r.comments.filter((x) => x.round === n)) out.push(`- **${c.author}**${c.resolved ? ' (handled)' : ''}: ${c.text}`, `  > ${c.quote}`, '');
  }
  if (!r.comments.length) out.push('(no comments yet)');
  return out.join('\n');
}

// ---- the command line ----
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, target, ...rest] = process.argv.slice(2);
  const opt = (n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
  const has = (n) => rest.includes(`--${n}`);
  const file = (n) => (opt(n) ? fs.readFileSync(opt(n), 'utf8').trim() : undefined);
  const names = (v) => (v == null ? undefined : v.split(',').map((x) => x.trim()).filter(Boolean));
  const idFor = async (t) => (/^[a-z0-9][a-z0-9-]{3,60}$/.test(t) && !(await reviewOf(t)) ? t : (await reviewOf(t))?.id || t);
  try {
    if (cmd === 'send') {
      const r = await send(target, { brand: opt('brand'), logo: opt('logo'), title: file('title-file'), subtitle: file('subtitle-file'), description: file('description-file'),
        approvers: names(opt('approvers')), new: has('new'), test: has('test') });
      console.log(`round ${r.round}: ${r.link}`);
    } else if (cmd === 'get') {
      const md = commentsMd(await get(await idFor(target)));
      if (opt('out')) { fs.writeFileSync(opt('out'), md, 'utf8'); console.log(`written ${opt('out')}`); } else process.stdout.write(md + '\n');
    } else if (cmd === 'list') {
      for (const r of await list()) console.log(`${r.id}  round ${r.round}  ${r.status}${r.off ? ' (off)' : ''}  ${r.comments} comments  ${r.scriptKey}  ${r.link}`);
    } else if (cmd === 'set') {
      await set(target, { ...(opt('approvers') != null ? { approvers: names(opt('approvers')) } : {}), ...(has('off') ? { off: true } : has('on') ? { off: false } : {}), ...(has('reopen') ? { reopen: true } : {}) });
      console.log('ok');
    } else if (cmd === 'media') {
      const [id, x] = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--') && !['--hide', '--show'].includes(rest[i - 1])));
      const show = (m) => m.forEach((y) => console.log(`${y.id}  ${y.type}  ${y.hidden ? 'HIDDEN ' : ''}${y.name}`));
      if (target === 'add') {
        const r = await call({ op: 'mediaAdd', id, data: fs.readFileSync(x).toString('base64'), name: opt('name') || path.basename(x).replace(/\.[^.]+$/, ''), note: file('note-file'), by: 'session' });
        const m = r.media[r.media.length - 1];
        if (has('hide')) await call({ op: 'mediaSet', id, mid: m.id, hidden: true });
        console.log(`added ${m.id}${has('hide') ? ' (hidden from the customer)' : ' (the customer sees it)'}`);
      } else if (target === 'list') show((await call({ op: 'mediaList', id })).media);
      else if (target === 'set') show((await call({ op: 'mediaSet', id, mid: x, ...(file('note-file') != null ? { note: file('note-file') } : {}), ...(has('hide') ? { hidden: true } : has('show') ? { hidden: false } : {}) })).media);
      else if (target === 'del') show((await call({ op: 'mediaDel', id, mid: x })).media);
      else console.log('media add | list | set | del - see the top of this file');
    } else console.log('send | get | list | set | media - see the top of this file');
  } catch (e) { console.error(e.message); process.exit(1); }
}
