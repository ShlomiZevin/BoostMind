// His notes for Claude (the editor's "+ Note" / N: a moment, his words, maybe a spot on the picture) - "fix notes".
//   node tools/notes.mjs <episode>                    the open notes: when, his words, the spot, what is on screen there
//                                                     (every layer's item at that frame) + a still of that exact frame
//                                                     with the spot boxed: episodes/<ep>/work/notes/<id>.png
//   node tools/notes.mjs <episode> --all --no-stills  answered ones too / skip the stills (faster)
//   a note with MARKS ON THE SOURCE (his exact marks in Media's big window): each mark's second in the take (3 decimals)
//   and where it plays on the timeline
//   node tools/notes.mjs <episode> done <id> "what I did"   answer it: done + the reply he reads on the note
//   node tools/notes.mjs <episode> reply <id> "a question"  a reply, the note stays open (when it needs his answer)
// Through the studio's ops API with the rev (the studio must be running) - he presses F5 to see the answers.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = `http://127.0.0.1:${process.env.ZC_STUDIO_PORT || 4747}`;  // (ZC_STUDIO_PORT=4848: a test studio's _ copy)
const args = process.argv.slice(2);
const [ep, cmd, id, ...rest] = args.filter((a) => !a.startsWith('--'));
const flag = (f) => args.includes(f);
if (!ep) { console.log('node tools/notes.mjs <episode> [done|reply <id> "text"] [--all] [--no-stills]'); process.exit(1); }

const view = await (await fetch(`${base}/api/p/${encodeURIComponent(ep)}`)).json();
const p = view.project;
if (!p) { console.log(`no layered project "${ep}"`); process.exit(1); }
const fps = p.canvas.fps, speed = p.speed || 1;
const notes = Array.isArray(p.notes) ? p.notes : [];
const { perSecOf } = await import(pathToFileURL(path.join(ROOT, 'render', 'src', 'layers', 'clock.js')).href);
const mmss = (f) => { const s = f / fps / speed; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; };

if (cmd === 'done' || cmd === 'reply') {
  const n = notes.find((x) => x.id === id);
  if (!n) { console.log(`no note "${id}" - ids: ${notes.map((x) => x.id).join(', ')}`); process.exit(1); }
  // done = fixed on this run: green on his timeline until he checks it (Notes.tsx noteState; `seen` cleared - a new fix)
  // a new fix run clears the last run's greens (his ask, 2026-11-11: "green only for the last new one ... the green turns
  // to nothing if I didn't do it myself"): a green fixed before his newest note (written, or sent back with Not yet) is
  // from an earlier round - checked for him, as if he pressed Looks good (kept in project.json, hidden)
  const round = Math.max(0, ...notes.map((x) => Math.max(x.t || 0, x.back || 0)));
  const old = cmd === 'done' ? notes.filter((x) => x.id !== id && x.done && x.fixed && !x.seen && x.fixed < round).map((x) => x.id) : [];
  const next = notes.map((x) => {
    if (old.includes(x.id)) return { ...x, seen: true };
    if (x.id !== id) return x;
    const { seen, ...y } = x; return { ...y, reply: rest.join(' ').trim() || x.reply, ...(cmd === 'done' ? { done: true, fixed: Date.now() } : { seen }) };
  });
  const r = await fetch(`${base}/api/p/${encodeURIComponent(ep)}/ops`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rev: p.rev, ops: [{ op: 'project', set: { notes: next } }] }) });
  const j = await r.json().catch(() => ({}));
  console.log(r.ok ? `✓ note ${id} ${cmd === 'done' ? 'done' : 'answered'}${old.length ? ` (the last run's ${old.length} green note${old.length > 1 ? 's' : ''} checked: ${old.join(', ')})` : ''} - tell him F5` : `✗ ${j.error || r.status}${j.problems ? ': ' + j.problems.join('; ') : ''}`);
  process.exit(r.ok ? 0 : 1);
}

const list = notes.filter((n) => flag('--all') || !n.done).sort((a, b) => a.at - b.at);
if (!list.length) { console.log(notes.length ? `no open notes (${notes.length} answered - --all shows them)` : 'no notes'); process.exit(0); }

// what is on screen / heard at a frame (or through a stretch f..g - a range note): every layer (top first) and its items there
const at = (f, g = f + 1) => [...p.layers].reverse().flatMap((l) => (l.items || []).filter((i) => i.from < g && i.from + i.dur > f).map((i) => {
  const a = p.assets?.[i.asset ?? l.props?.asset];
  const line = i.ref?.line != null ? (p.script || []).find((s) => s.n === i.ref.line) : null;
  const what = i.text != null ? `"${i.text}"` : line ? `line ${line.n} "${line.text}"` : a ? path.basename(String(a.src)) : '';
  const ref = i.ref ? ' ref ' + JSON.stringify(i.ref) : '';
  const src = i.in != null && (l.kind === 'video' || l.kind === 'audio') ? `  @ ${(i.in + ((f - i.from) / fps) * (i.rate || 1)).toFixed(2)} s in the source` : '';
  return `   ${l.hidden || l.muted ? '(off) ' : ''}${l.kind.padEnd(9)} ${l.id} / ${i.id}  ${(i.from / fps).toFixed(2)}-${((i.from + i.dur) / fps).toFixed(2)} s  ${what}${ref}${src}${i.user ? '  (his)' : ''}`;
}));

// "tighten the cut": the join between two clips nearest the note, on each video layer (end of one = start of the next)
const KIND = { tighten: 'TIGHTEN THE CUT - the join nearest this moment: no gap / pause between the two clips',
  silence: 'CUT THE SILENCE - remove the pause at this moment (his ask overrides "pauses inside a take stay")' };
const joins = (f) => p.layers.filter((l) => l.kind === 'video' && !l.hidden).flatMap((l) => {
  const it = [...(l.items || [])].sort((a, b) => a.from - b.from);
  const out = [];
  for (let k = 0; k + 1 < it.length; k++) {
    const a = it[k], b = it[k + 1], e = a.from + a.dur;
    if (Math.abs(b.from - e) > fps * 0.5) continue;
    const s = (x, g) => (x.in != null ? ` (source ${x.ref?.take || ''} ${(x.in + ((g - x.from) / fps) * (x.rate || 1)).toFixed(2)} s)` : '');
    out.push({ d: Math.abs(e - f), t: `   ${l.id}: ${a.id} ends ${(e / fps).toFixed(2)} s${s(a, e)} -> ${b.id} starts ${(b.from / fps).toFixed(2)} s${s(b, b.from)}` });
  }
  return out;
}).sort((x, y) => x.d - y.d).slice(0, 2).map((x) => x.t);

// a mark he put on the SOURCE take (SourceMarks.tsx - Media's big window): s = seconds of the take's file, exact. Where
// it plays on the timeline: every clip of that take whose piece holds it (frame = from + (s - in) / its seconds per second)
const markLine = (m) => {
  const a = p.assets?.[m.asset];
  const on = p.layers.filter((l) => l.kind === 'video' || l.kind === 'audio').flatMap((l) => (l.items || []).filter((i) => i.asset === m.asset && i.in != null).flatMap((i) => {
    const ps = perSecOf(p, l, i) || 1, end = i.in + (i.dur / fps) * ps;
    if (m.s < i.in || m.s >= end) return [];
    const f = i.from + ((m.s - i.in) / ps) * fps;
    return [`       ${l.hidden || l.muted ? '(off) ' : ''}${l.kind.padEnd(5)} ${l.id} / ${i.id}  plays it at timeline ${(f / fps).toFixed(3)} s = ${mmss(f)} as he sees it (frame ${f.toFixed(1)})`];
  }));
  return [`    ${({ start: 'START', end: 'END', ref: 'POINT' })[m.role] || m.role}${m.label ? ` "${m.label}"` : ''}  ${m.s.toFixed(3)} s in ${m.asset} (${a ? path.basename(String(a.src)) : '?'})`,
    ...(on.length ? on : ['       (not on the timeline now - this part of the take is cut out)'])].join('\n');
};

let still = null;
if (!flag('--no-stills')) {  // every still in one run, through tools/stills.mjs (one browser, nothing left in %TEMP%)
  const { renderStills } = await import('./stills.mjs');
  const dir = path.join(ROOT, 'episodes', ep, 'work', 'notes');
  const frames = list.flatMap((n) => [{ frame: n.at, out: path.join(dir, `${n.id}.png`) },
    ...(n.end != null ? [{ frame: Math.round(n.end) - 1, out: path.join(dir, `${n.id}.end.png`) }] : [])]);  // (a range note: its last frame too)
  await renderStills({ props: { project: p, urls: view.urls, mode: 'full' }, frames, tag: 'notes' });
  still = (n) => {
    const out = path.join(dir, `${n.id}.png`), endStill = n.end != null ? path.join(dir, `${n.id}.end.png`) : null;
    if (n.x != null) {  // (the spot he pointed at: a yellow box around it)
      const s = 120, x = Math.round(n.x - s / 2), y = Math.round(n.y - s / 2), tmp = out.replace(/\.png$/, '.raw.png');
      fs.renameSync(out, tmp);
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', tmp, '-vf', `drawbox=x=${x}:y=${y}:w=${s}:h=${s}:color=0xf0b44c:t=8`, out]);
      fs.rmSync(tmp);
    }
    return endStill ? `${out}  (start) + ${endStill}  (end)` : out;
  };
}

console.log(`${ep}: ${list.length} note${list.length === 1 ? '' : 's'}${speed !== 1 ? ` (times as he sees them, at ${speed}x)` : ''}\n`);
for (const n of list) {
  const when = n.end != null ? `from ${mmss(n.at)} to ${mmss(n.end)} - A STRETCH, the whole of it  (frames ${Math.round(n.at)}-${Math.round(n.end)} of ${p.duration})` : `at ${mmss(n.at)}  (frame ${Math.round(n.at)} of ${p.duration})`;
  console.log(`● ${n.id}${n.done ? ' (done)' : ''}  ${when}${n.x != null ? `  spot x ${n.x}, y ${n.y} of ${p.canvas.w}x${p.canvas.h}` : ''}`);
  if (n.kind) console.log(`  kind: ${n.kind} = ${KIND[n.kind] || n.kind}`);
  console.log(`  his note: ${n.text}`);
  if (n.kind === 'tighten') console.log(['  nearest join:', ...(joins(n.at).length ? joins(n.at) : ['   (no two clips meet near here)'])].join('\n'));
  if (n.reply) console.log(`  replied: ${n.reply}`);
  if (n.points?.length) console.log(['  EXACT POINTS (marked in the first, timeline version of the marking window - 2026-12-31) - timeline seconds:',
    ...n.points.map((q) => `    ${({ start: 'START', end: 'END', ref: 'POINT' })[q.role] || q.role}${q.label ? ` "${q.label}"` : ''}  timeline ${q.t.toFixed(3)} s = ${mmss(q.t * fps)} as he sees it (frame ${(q.t * fps).toFixed(2)})\n` +
      p.layers.filter((l) => l.kind === 'audio' || l.kind === 'video').flatMap((l) => (l.items || []).filter((i) => i.in != null && i.from <= q.t * fps && i.from + i.dur > q.t * fps)
        .map((i) => `       ${l.hidden || l.muted ? '(off) ' : ''}${l.kind.padEnd(5)} ${l.id} / ${i.id}  ${p.assets?.[i.asset] ? path.basename(String(p.assets[i.asset].src)) : ''}  @ ${(i.in + (q.t - i.from / fps) * perSecOf(p, l, i)).toFixed(3)} s in the source`)).join('\n'))].join('\n'));
  if (n.marks?.length) console.log(['  MARKS ON THE SOURCE (he marked them by ear / eye in the take itself) - work to these seconds:', ...n.marks.map(markLine)].join('\n'));
  console.log(n.end != null ? '  on screen / heard through the stretch:' : '  on screen / heard there:');
  console.log(at(n.at, n.end ?? n.at + 1).join('\n') || '   (nothing)');
  if (still) console.log(`  still: ${await still(n)}`);
  console.log('');
}
