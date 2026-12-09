// When each video of the project was recorded - Media lists Footage newest first (his ask, 2026-10-28: "I want last to
// be first"). A Drop take's time from drop.json, else the phone's recording time inside the file (ffprobe creation_time),
// else the file's date.
// Read only: nothing in the project changes. Cached in work/dates.json by file size + date, so it is instant after once.
// -> { dates: { <asset id>: ms } }
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';

const probe = (f) => new Promise((ok) => execFile('ffprobe', ['-v', 'error', '-show_entries', 'format_tags=creation_time,com.apple.quicktime.creationdate',
  '-of', 'json', f], { windowsHide: true, timeout: 15000 }, (e, out) => {
  try { const t = JSON.parse(out).format?.tags || {}; const v = t['com.apple.quicktime.creationdate'] || t.creation_time; ok(v ? Date.parse(v) : null); } catch { ok(null); }
}));

// a Drop take: the phone's own file time the Drop page kept (drop.json beside it, drop.mjs) - an iPhone upload's creation_time
// is the moment iOS exported it for upload, the same for every take (longevity-1, 2026-12-09)
const facts = new Map();
function dropTime(f) {
  const d = path.dirname(f);
  if (!facts.has(d)) { let j = null; try { j = JSON.parse(fs.readFileSync(path.join(d, 'drop.json'), 'utf8')); } catch {} facts.set(d, j); }
  const t = facts.get(d)?.files?.[path.basename(f)]?.recordedAt;
  return t ? Date.parse(t) || null : null;
}

export default async function dates({ dir }) {
  facts.clear();
  let project;
  try { project = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')); } catch { return { error: 'no project.json' }; }
  const cf = path.join(dir, 'work', 'dates.json');
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(cf, 'utf8')); } catch {}
  const out = {};
  let changed = false;
  await Promise.all(Object.entries(project.assets || {}).filter(([, a]) => a.kind === 'video' && a.src).map(async ([id, a]) => {
    const f = path.resolve(dir, a.src);
    let st;
    try { st = fs.statSync(f); } catch { return; }
    const dt = dropTime(f);
    if (dt) { out[id] = dt; return; }
    const key = `${f}|${st.size}|${st.mtimeMs}`;
    if (cache[key] == null) { cache[key] = (await probe(f)) || st.mtimeMs; changed = true; }
    out[id] = cache[key];
  }));
  if (changed) { try { fs.mkdirSync(path.dirname(cf), { recursive: true }); fs.writeFileSync(cf, JSON.stringify(cache)); } catch {} }
  return { dates: out };
}
