// A script's text -> the Storyboard's board (scenes / lines / speakers) - ONE copy for everyone who turns a script into a board:
// the Studio's sync (scripts/script-review/review.mjs) and the server (a script ChatGPT saves through the MCP - mcp.js
// save_script, 2026-12-04). It reads the text with the Reader's own parser (zoomcut/render/reader/parse.js - the one parser,
// so what the Reader / prompter shows and what the web shows are the same lines). On this computer that file is read where it
// is; a functions deploy copies it next to this file first (scriptparse-sync.js, the predeploy in firebase.json), because the
// server only gets this folder.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// (run as a plain script - the parser is written for a browser page and for globalThis, and its folder is an ES-module package)
const HOME = path.join(__dirname, '..', 'zoomcut', 'render', 'reader', 'parse.js');
if (!globalThis.parseScript) vm.runInThisContext(fs.readFileSync(fs.existsSync(HOME) ? HOME : path.join(__dirname, 'scriptparse.gen.js'), 'utf8'), { filename: 'parse.js' });

// the Storyboard's speaker colours (strong text + soft background), in turn
const COLORS = [['#7C3AED', '#F5F0FF'], ['#0E7490', '#ECFEFF'], ['#BE185D', '#FDF2F8'], ['#15803D', '#F0FDF4'], ['#B45309', '#FFFBEB'], ['#1D4ED8', '#EFF6FF'], ['#9F1239', '#FFF1F2'], ['#4D7C0F', '#F7FEE7']];

// a scene direction "(2 – אמא מתקשרת)" opens a scene, other directions are direction lines, every spoken line keeps its
// speaker; a line cut off with "—" and the one after it are marked "at the same time"
function boardOf(text) {
  const first = String(text).split(/\r?\n/)[0] || '';
  const title = first.startsWith('# ') ? first.slice(2).replace(/\s*\([a-z0-9-]+\)\s*$/i, '').trim() : '';
  const lines = globalThis.parseScript(String(text));
  const speakers = [], idOf = new Map();
  const sp = (who) => {
    if (!idOf.has(who)) { const [c, bg] = COLORS[speakers.length % COLORS.length]; const id = `p${speakers.length + 1}`; idOf.set(who, id); speakers.push({ id, name: who, color: c, bgColor: bg }); }
    return idOf.get(who);
  };
  const scenes = [];
  let scene = null, seen = false;
  const open = (t) => { scene = { id: `s${scenes.length + 1}`, title: t, lines: [] }; scenes.push(scene); };
  const choice = choicesIn(lines);
  lines.forEach((l, i) => {
    const id = `l${l.rows[0]}`;
    if (choice.marker.has(i)) return;  // "[לבחירה – ...]" / "[סוף בחירה]" are the choice's frame, not lines
    if (l.dir && globalThis.dirKind(l.text) === 'scene') { open(l.text.replace(/^\s*(\d+|סצנה|סצינה)\s*\d*\s*[–—-]\s*/, '').trim() || l.text); return; }
    if (!scene) open('');
    // "[רואים: ...]" right under a spoken line = what we SEE while it is said - that line's second cell (columns נשמע / נראה);
    // the Reader still shows it as a direction under the line (2026-12-06, his ask: ChatGPT picks heard / seen)
    const cell = l.dir && SEEN.exec(l.text), last = scene.lines[scene.lines.length - 1];
    if (cell && last && last.type === 'dialogue' && !(last.fields && last.fields.seen)) { last.fields = { seen: cell[1].trim() }; seen = true; return; }
    const ch = choice.of.get(i);
    if (l.dir) { scene.lines.push({ id, type: 'direction', speaker: 'direction', text: l.text, ...(ch ? { ch } : {}) }); return; }
    const prev = lines[i - 1], together = /[—–]\s*$/.test(l.text) || (prev && !prev.dir && /[—–]\s*$/.test(prev.text));
    scene.lines.push({ id, type: 'dialogue', ...(l.who ? { speaker: sp(l.who) } : {}), text: l.text, ...(together ? { together: true } : {}), ...(ch ? { ch } : {}) });
  });
  scenes.forEach((s, i) => { if (!s.title) s.title = scenes.length > 1 ? `סצנה ${i + 1}` : 'התסריט'; });
  if (lines.some((l) => l.dir)) speakers.push({ id: 'direction', name: 'בימוי', color: '#E97316', bgColor: '#FFF7ED', isDirection: true });
  return { title, board: { speakers, scenes, columns: seen ? COLS_SEEN : [{ id: 'text', name: 'טקסט', width: '1fr' }] } };
}
const SEEN = /^\s*(?:רואים|נראה)\s*[:：]\s*(.+)$/;

// OPTIONS FOR THE CUSTOMER TO CHOOSE FROM (his ask, 2026-12-17 - Midrag's Vova & Osnat: two versions of one line, the brand picks):
//   [לבחירה – נייטיב: גרסה קצרה, טבעית יותר לשיחה]      <- an option: its title, then (after ":") a word on what it is
//   אסנת: ...                                           <- its lines (one or more, spoken or directions)
//   [לבחירה – שיווקי: הגרסה המורחבת]                    <- the next option of the SAME choice
//   אסנת: ...
//   [סוף בחירה]                                         <- the choice ends (left out: the last option is ONE spoken line)
// Every line of an option carries ch {g, o, t, n}: g = the choice (from its options' titles), o = the option (from its title) -
// both stay put when lines move or are edited; t / n = the option's title and its word. The customer's pick is an approval
// under "pick:<g>:<o>" (scriptreview.js) - one per person per choice.
const OPT = /^\s*לבחירה\s*(?:[–—-]|[:：])\s*(.+?)\s*$/, OPT_END = /^\s*סוף\s+(?:ה)?בחירה\s*$/;
const h36 = (s) => { let h = 5381; for (const c of String(s)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36).slice(0, 6); };
function choicesIn(lines) {
  const marker = new Set(), of = new Map(), groups = [];
  let cur = null;  // {opts: [{t, n, idx: []}]}
  const close = () => { if (cur && cur.opts.some((o) => o.idx.length)) groups.push(cur); cur = null; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], m = l.dir && OPT.exec(l.text);
    if (m) {
      marker.add(i);
      const [t, ...rest] = m[1].split(/[:：]/);
      if (!cur) cur = { opts: [] };
      cur.opts.push({ t: t.trim().slice(0, 80) || `אפשרות ${cur.opts.length + 1}`, n: rest.join(':').trim().slice(0, 400), idx: [] });
      continue;
    }
    if (l.dir && OPT_END.test(l.text)) { marker.add(i); close(); continue; }
    if (!cur) continue;
    const o = cur.opts[cur.opts.length - 1];
    o.idx.push(i);
    // an option runs on to the next "[לבחירה ...]" / "[סוף בחירה]"; the LAST option, with no marker after it at all, is ONE
    // spoken line (+ its "[רואים: ...]" cell right under it)
    if (!lines.slice(i + 1).some((x) => x.dir && (OPT.test(x.text) || OPT_END.test(x.text)))) {
      const next = lines[i + 1], cellNext = next && next.dir && SEEN.test(next.text);
      if ((!l.dir || SEEN.test(l.text)) && !cellNext && o.idx.some((k) => !lines[k].dir)) close();
    }
  }
  close();
  const seen = new Map();
  for (const gr of groups) {
    const opts = gr.opts.filter((o) => o.idx.length);
    let g = 'c' + h36(opts.map((o) => o.t).join('|'));
    seen.set(g, (seen.get(g) || 0) + 1); if (seen.get(g) > 1) g += seen.get(g);
    const taken = new Set();
    opts.forEach((o, k) => {
      let id = 'o' + h36(o.t); if (taken.has(id)) id += k; taken.add(id);
      o.idx.forEach((i) => of.set(i, { g, o: id, t: o.t, ...(o.n ? { n: o.n } : {}) }));
    });
  }
  return { marker, of };
}
// one way through the script: each choice as the customer picked it (else its first option) - for the length
function oneWay(board, approvals) {
  const picked = {};
  for (const [k, v] of Object.entries(approvals || {})) { const m = /^pick:([^:]+):(.+)$/.exec(k); if (m && (v || []).length) picked[m[1]] = m[2]; }
  const first = {};
  return { ...board, scenes: board.scenes.map((s) => ({ ...s, lines: s.lines.filter((l) => {
    if (!l.ch) return true;
    if (!first[l.ch.g]) first[l.ch.g] = l.ch.o;
    return (picked[l.ch.g] || first[l.ch.g]) === l.ch.o;
  }) })) };
}
// the choices of a board, each option with who picked it (approvals "pick:<g>:<o>")
function choicesOf(board, approvals) {
  const out = [], at = new Map();
  for (const s of (board && board.scenes) || []) for (const l of s.lines || []) {
    if (!l.ch) continue;
    let c = at.get(l.ch.g);
    if (!c) { c = { g: l.ch.g, options: [] }; at.set(l.ch.g, c); out.push(c); }
    let o = c.options.find((x) => x.o === l.ch.o);
    if (!o) { o = { o: l.ch.o, t: l.ch.t, n: l.ch.n || '', lines: [], by: ((approvals || {})[`pick:${l.ch.g}:${l.ch.o}`] || []).slice() }; c.options.push(o); }
    o.lines.push(l.id);
  }
  return out;
}
const COLS_SEEN = [{ id: 'text', name: 'נשמע', width: '1fr' }, { id: 'seen', name: 'נראה', width: '1fr' }];
// a board line's seen cell back as text, under its line (what a web edit becomes, so the Reader keeps it)
const seenLine = (l) => (l && l.fields && String(l.fields.seen || '').trim() ? `[רואים: ${String(l.fields.seen).replace(/\s*\n\s*/g, ' ').trim()}]` : '');

module.exports = { boardOf, seenLine, choicesOf, oneWay };
