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
  lines.forEach((l, i) => {
    const id = `l${l.rows[0]}`;
    if (l.dir && globalThis.dirKind(l.text) === 'scene') { open(l.text.replace(/^\s*(\d+|סצנה|סצינה)\s*\d*\s*[–—-]\s*/, '').trim() || l.text); return; }
    if (!scene) open('');
    // "[רואים: ...]" right under a spoken line = what we SEE while it is said - that line's second cell (columns נשמע / נראה);
    // the Reader still shows it as a direction under the line (2026-12-06, his ask: ChatGPT picks heard / seen)
    const cell = l.dir && SEEN.exec(l.text), last = scene.lines[scene.lines.length - 1];
    if (cell && last && last.type === 'dialogue' && !(last.fields && last.fields.seen)) { last.fields = { seen: cell[1].trim() }; seen = true; return; }
    if (l.dir) { scene.lines.push({ id, type: 'direction', speaker: 'direction', text: l.text }); return; }
    const prev = lines[i - 1], together = /[—–]\s*$/.test(l.text) || (prev && !prev.dir && /[—–]\s*$/.test(prev.text));
    scene.lines.push({ id, type: 'dialogue', ...(l.who ? { speaker: sp(l.who) } : {}), text: l.text, ...(together ? { together: true } : {}) });
  });
  scenes.forEach((s, i) => { if (!s.title) s.title = scenes.length > 1 ? `סצנה ${i + 1}` : 'התסריט'; });
  if (lines.some((l) => l.dir)) speakers.push({ id: 'direction', name: 'בימוי', color: '#E97316', bgColor: '#FFF7ED', isDirection: true });
  return { title, board: { speakers, scenes, columns: seen ? COLS_SEEN : [{ id: 'text', name: 'טקסט', width: '1fr' }] } };
}
const SEEN = /^\s*(?:רואים|נראה)\s*[:：]\s*(.+)$/;
const COLS_SEEN = [{ id: 'text', name: 'נשמע', width: '1fr' }, { id: 'seen', name: 'נראה', width: '1fr' }];
// a board line's seen cell back as text, under its line (what a web edit becomes, so the Reader keeps it)
const seenLine = (l) => (l && l.fields && String(l.fields.seen || '').trim() ? `[רואים: ${String(l.fields.seen).replace(/\s*\n\s*/g, ' ').trim()}]` : '');

module.exports = { boardOf, seenLine };
