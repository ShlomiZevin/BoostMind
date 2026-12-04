// A Studio script -> a client's page (shlomiverse.com/script/<id>) and their comments back (his ask, 2026-12-03).
// The SAME text the Reader shows and he films from (zoomcut/scripts/<id>.txt, or a project's script) - parsed by the Reader's own
// parser (zoomcut/render/reader/parse.js) into the Storyboard's scenes and lines, sent as a round to verseScript
// (techietech-api/scriptreview.js). The Reader's "Client" button calls this module; a session can too:
//   node scripts/script-review/review.mjs send <script:id | project id | file.txt> [--brand <name>] [--title-file t.txt]
//        [--subtitle-file s.txt] [--description-file d.txt] [--approvers "נועה,דן"] [--logo https://...] [--new] [--test]
//   node scripts/script-review/review.mjs get <review id | script:id | project> [--out c.md]   (every comment + the line it's on)
//   node scripts/script-review/review.mjs list
//   node scripts/script-review/review.mjs set <review id> [--approvers "a,b"] [--off] [--on] [--reopen]
// ONE script, two views (2026-12-03): once a script has a customer (the Reader's "Customer" button), the record on the server IS
// the script - the Studio keeps a copy in zoomcut/scripts/customers/<id>.txt (git-ignored) that render/server.mjs syncs both ways
// by itself (saveText up, the record's text down). shlomiverse.com/script/ = his customers and their scripts; Hebrew through files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ownerKey } from '../owner-key.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BM = path.resolve(HERE, '..', '..');
const ZC = path.join(BM, 'zoomcut');
const API = process.env.SCRIPT_API || 'https://shlomiverse.com/script-api';
await import(new URL('file:///' + path.join(ZC, 'render', 'reader', 'parse.js').replace(/\\/g, '/')).href);  // globalThis.parseScript / dirKind

// the Storyboard's speaker colours (strong text + soft background), in turn
const COLORS = [['#7C3AED', '#F5F0FF'], ['#0E7490', '#ECFEFF'], ['#BE185D', '#FDF2F8'], ['#15803D', '#F0FDF4'], ['#B45309', '#FFFBEB'], ['#1D4ED8', '#EFF6FF'], ['#9F1239', '#FFF1F2'], ['#4D7C0F', '#F7FEE7']];

// where a Studio script lives: "script:<id>" = zoomcut/scripts/<id>.txt, a project id = its linked script or its own script.txt
export function scriptPath(key) {
  if (/\.txt$/i.test(key) && fs.existsSync(key)) return path.resolve(key);
  if (key.startsWith('script:')) return path.join(ZC, 'scripts', path.basename(key.slice(7)) + '.txt');
  const d = path.join(ZC, 'episodes', path.basename(key));
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(path.join(d, 'episode.json'), 'utf8')); } catch {}
  return cfg.script ? path.join(ZC, 'scripts', `${cfg.script}.txt`) : path.join(d, 'script.txt');
}

// the text -> the Storyboard's board: a scene direction "(2 – אמא מתקשרת)" opens a scene, other directions are direction
// lines, every spoken line keeps its speaker; a line cut off with "—" and the one after it are marked "at the same time"
export function boardOf(text) {
  const first = text.split(/\r?\n/)[0] || '';
  const title = first.startsWith('# ') ? first.slice(2).replace(/\s*\([a-z0-9-]+\)\s*$/i, '').trim() : '';
  const lines = globalThis.parseScript(text);
  const speakers = [], idOf = new Map();
  const sp = (who) => {
    if (!idOf.has(who)) { const [c, bg] = COLORS[speakers.length % COLORS.length]; const id = `p${speakers.length + 1}`; idOf.set(who, id); speakers.push({ id, name: who, color: c, bgColor: bg }); }
    return idOf.get(who);
  };
  const scenes = [];
  let scene = null;
  const open = (t) => { scene = { id: `s${scenes.length + 1}`, title: t, lines: [] }; scenes.push(scene); };
  lines.forEach((l, i) => {
    const id = `l${l.rows[0]}`;
    if (l.dir && globalThis.dirKind(l.text) === 'scene') { open(l.text.replace(/^\s*(\d+|סצנה|סצינה)\s*\d*\s*[–—-]\s*/, '').trim() || l.text); return; }
    if (!scene) open('');
    if (l.dir) { scene.lines.push({ id, type: 'direction', speaker: 'direction', text: l.text }); return; }
    const prev = lines[i - 1], together = /[—–]\s*$/.test(l.text) || (prev && !prev.dir && /[—–]\s*$/.test(prev.text));
    scene.lines.push({ id, type: 'dialogue', ...(l.who ? { speaker: sp(l.who) } : {}), text: l.text, ...(together ? { together: true } : {}) });
  });
  scenes.forEach((s, i) => { if (!s.title) s.title = scenes.length > 1 ? `סצנה ${i + 1}` : 'התסריט'; });
  if (lines.some((l) => l.dir)) speakers.push({ id: 'direction', name: 'בימוי', color: '#E97316', bgColor: '#FFF7ED', isDirection: true });
  return { title, board: { speakers, scenes, columns: [{ id: 'text', name: 'טקסט', width: '1fr' }] } };
}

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
    } else console.log('send | get | list | set - see the top of this file');
  } catch (e) { console.error(e.message); process.exit(1); }
}
