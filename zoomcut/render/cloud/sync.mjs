// The studio online: his projects follow him to whichever computer he sits at (gs://shlomiverse-studio, layout in
// ./layout.mjs). One computer at a time edits a project:
//   open   -> the project's lock (locks/<id>.json: "open on OFFICE-PC since 14:02") - taken if free, stale (no beat
//             for 3 minutes) or his own; held by another computer -> the editor asks "take it over?"
//          -> NOTHING comes down by itself (his rule, 2026-11-16: "don't refresh my local computer all the time - only
//             if I ask to sync, and only for that project"): the editor opens what is on this computer and is only told
//             when the cloud has newer files of it (one listing, nothing downloaded). A project only in the cloud comes
//             down when he opens it from the menu - that is asking for it
//   sync   -> his Sync (the top bar): what changed in the cloud comes down (a file this computer didn't change since
//             the last sync), then the footage folders the project uses, then what changed here goes up
//   while open: the editor beats every minute; what changed here goes up a few seconds after an edit and every minute
//             (never while a job of the project runs - its files are half-written then; the next round takes them).
//             A file the cloud has newer (changed on the other computer since this one last synced) is never
//             overwritten from here - it waits for his Sync (the editor tells him)
//   close / another project -> a last push, the lock is let go
// Nothing is ever deleted on this computer by the sync. A file deleted here that was in the cloud is deleted there
// (the bucket keeps deleted files 7 days). A file changed on both sides (only if two computers worked without the lock)
// keeps both: his copy as "<name> (conflict <computer>)<ext>".
// OFF until he switches it on (episodes/_cloud/config.json {"sync": "on"}) - his rule: the local folders stay as they
// are until he says so. ZC_CLOUD=test: only hidden _test projects (a second studio for tests never touches his).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EPS, skip, footageName, localPath, readJson } from './layout.mjs';
import { list, folders, getJson, putJson, remove, upload, download, same, md5File } from './store.mjs';

export const HOST = process.env.ZC_HOST || os.hostname();  // (ZC_HOST: a test studio acting as another computer)
const CONFIG = path.join(EPS, '_cloud', 'config.json');
const STALE = 3 * 60e3;
const mode = () => process.env.ZC_CLOUD === 'test' ? 'test' : readJson(CONFIG, {})?.sync === 'on' ? 'on' : 'off';
const allowed = (id) => { const m = mode(); return m === 'on' ? !id.startsWith('_') : m === 'test' ? id.startsWith('_') : false; };

export const walk = (dir, base = dir, out = {}) => {
  let es = []; try { es = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of es) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, base, out);
    else if (e.isFile()) { const rel = path.relative(base, f).split(path.sep).join('/'); if (!skip(rel)) { const st = fs.statSync(f); out[rel] = { size: st.size, mtime: Math.round(st.mtimeMs) }; } }
  }
  return out;
};
export const stateFile = (id) => path.join(EPS, id, '.cloud-state.json');
export const fp = (r) => r.md5 || 'c:' + r.crc;  // (an object's fingerprint)
// is the local file the cloud's object? cheap when they agreed before (same size + time as then), else by its time
// stamp from the copy (gcloud keeps it), else read it
export async function sameAs(file, loc, r, st) {
  if (!r || loc.size !== r.size) return false;
  if (st && st.size === loc.size && st.mtime === loc.mtime && st.fp === fp(r)) return true;
  const t = +(r.meta.mtime || 0) || +(r.meta['goog-reserved-file-mtime'] || 0) * 1000;
  if (t && Math.abs(t - loc.mtime) < 2000) return true;
  return same(file, r);
}
export const pool = async (items, n, f) => { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await f(items[i++]); })); };

export function startSync({ app, jobs, heal = null, shared = null, log = (s) => console.log(s) }) {  // (shared: the shared folders' sync, pool.mjs)
  const busy = {};  // id -> the pull / push running (one at a time per project)
  const progress = {};  // id -> {state, files, done, bytes, doneBytes, error}
  const held = new Map();  // id -> {gen, since} - the locks this computer has
  const serial = (id, f) => (busy[id] = (busy[id] || Promise.resolve()).then(f, f));

  // ---- the lock ------------------------------------------------------------------------------------------------
  const lockName = (id) => `locks/${id}.json`;
  async function lock(id, force) {
    for (let k = 0; k < 2; k++) {
      const g = await getJson(lockName(id));
      const mine = g?.v.host === HOST, stale = g && Date.now() - (g.v.beat || 0) > STALE;
      if (g && !mine && !stale && !force) return { locked: g.v };
      const v = { host: HOST, since: mine ? g.v.since : Date.now(), beat: Date.now() };
      const gen = await putJson(lockName(id), v, g ? g.gen : '0');
      if (gen) { held.set(id, { gen, since: v.since }); return { ok: true, took: g && !mine ? g.v : null }; }
    }
    return { locked: (await getJson(lockName(id)))?.v || { host: '?' } };
  }
  async function beat(id) {
    const h = held.get(id); if (!h) return { lost: null };
    const gen = await putJson(lockName(id), { host: HOST, since: h.since, beat: Date.now() }, h.gen);
    if (gen) { h.gen = gen; return { ok: true }; }
    held.delete(id);  // another computer took it over: this one stops writing it
    return { lost: (await getJson(lockName(id)))?.v || null };
  }
  async function unlock(id) {
    const h = held.get(id); if (!h) return;
    held.delete(id);
    const g = await getJson(lockName(id));
    if (g?.v.host === HOST) await remove(lockName(id)).catch(() => {});
  }

  // ---- down -----------------------------------------------------------------------------------------------------
  const footageOf = (id) => {  // the cloud folders of the raw takes this project uses, and where they go here
    const d = path.join(EPS, id), out = new Map();
    const add = (abs) => { const n = footageName(abs); if (n && n.split('/').length >= 3) out.set(n, localPath(abs)); };
    const ep = readJson(path.join(d, 'episode.json'));
    if (ep?.input_dir) add(ep.input_dir);
    for (const a of Object.values(readJson(path.join(d, 'project.json'))?.assets || {})) {
      const s = String(a?.src || ''); if (!s) continue;
      const abs = path.resolve(d, s);
      if (footageName(abs)) add(path.dirname(abs));
    }
    return out;
  };
  async function pull(id) {
    const P = (progress[id] = { state: 'checking', files: 0, done: 0, bytes: 0, doneBytes: 0 });
    const dir = path.join(EPS, id), prefix = `projects/${id}/`;
    if (shared) await shared.full();  // (the shared pictures it may use come first - pool.mjs, both ways)
    const remote = await list(prefix);
    if (!Object.keys(remote).length) { P.state = 'ready'; return P; }  // (not in the cloud yet: the first push sends it)
    const state = readJson(stateFile(id), { files: {} }), local = walk(dir);
    const todo = [];
    for (const [name, r] of Object.entries(remote)) {
      const rel = name.slice(prefix.length); if (!rel || skip(rel)) continue;
      const loc = local[rel], st = state.files[rel], f = path.join(dir, rel);
      if (loc && await sameAs(f, loc, r, st)) { state.files[rel] = { ...loc, fp: fp(r) }; continue; }
      const unchangedHere = loc && st && st.size === loc.size && st.mtime === loc.mtime;
      if (loc && !unchangedHere && st && st.fp === fp(r)) continue;  // changed only here: it goes up
      // changed on both sides since this computer last synced: keep his copy beside it. (Never synced here - a new
      // computer, whose copies of the .json files came from git - the cloud's is the newer one: it just comes down.
      // His main PC never gets here: tools/cloud_switch.mjs records its state first, its files being the truth.)
      if (loc && !unchangedHere && st) {
        const e = path.extname(f); fs.renameSync(f, f.slice(0, f.length - e.length) + ` (conflict ${HOST})` + e);
        log(`cloud: ${id}/${rel} changed here and in the cloud - kept this computer's copy beside it`);
      }
      todo.push({ name, r, rel, f });
    }
    P.state = 'pulling';
    const get = async (list_) => {
      P.files += list_.length; P.bytes += list_.reduce((s, x) => s + x.r.size, 0);
      await pool(list_, 3, async (x) => {
        await download(x.name, x.f, x.r);
        if (!x.footage) { const st = fs.statSync(x.f); state.files[x.rel] = { size: st.size, mtime: Math.round(st.mtimeMs), fp: fp(x.r) }; }
        P.done++; P.doneBytes += x.r.size;
      });
    };
    await get(todo);
    delete state.thinned;  // (what thin.mjs moved off this computer is back)
    fs.writeFileSync(stateFile(id), JSON.stringify(state));
    // then the footage folders it uses - read from the project as it is now (never overwritten: a take doesn't
    // change; only what's missing here)
    const foot = [];
    for (const [cloudDir, here] of footageOf(id)) {
      for (const [name, r] of Object.entries(await list(cloudDir + '/'))) {
        const f = path.join(here, name.slice(cloudDir.length + 1));
        if (!fs.existsSync(f)) foot.push({ name, r, f, footage: true });
      }
    }
    await get(foot);
    todo.push(...foot);
    // every file the project points at must be here - what's missing is made again from the originals (pipeline/heal.py:
    // the set picture, the take previews, the take sound), what can't be is named to him - never an empty preview
    if (heal) {
      P.state = 'preparing';
      const h = await heal(id).catch(() => null);
      if (h?.fixed?.length) log(`cloud: ${id} - made again here: ${h.fixed.length} files (${h.fixed.map((f) => f.split('/').pop()).slice(0, 4).join(', ')}${h.fixed.length > 4 ? '...' : ''})`);
      if (h?.left?.length) { P.left = h.left; log(`cloud: ${id} - missing and not made: ${h.left.join(', ')}`); }
    }
    P.state = 'ready';
    if (todo.length) log(`cloud: ${id} - ${todo.length} files down (${(P.bytes / 1e6).toFixed(0)} MB)`);
    return P;
  }

  // ---- up -------------------------------------------------------------------------------------------------------
  async function push(id) {
    if (!held.has(id) || jobs[id]?.running) return { skipped: true };
    const dir = path.join(EPS, id), prefix = `projects/${id}/`;
    const state = readJson(stateFile(id), { files: {} }), local = walk(dir);
    // (quick: nothing changed since the last sync - no need to ask the cloud)
    const changed = Object.entries(local).filter(([rel, l]) => { const st = state.files[rel]; return !st || st.size !== l.size || st.mtime !== l.mtime; });
    let gone = Object.keys(state.files).filter((rel) => !local[rel]);
    // a project's own files vanishing all at once is never an edit - a git pull that took tracked copies away, a folder
    // cleared by hand, a disk problem: the cloud keeps everything, and opening the project brings it back
    const core = gone.filter((rel) => /^(project|episode)\.json$/.test(rel));
    if (core.length || (gone.length >= 10 && gone.length > 0.3 * Object.keys(state.files).length)) {
      log(`cloud: ${id} - ${gone.length} files are gone here${core.length ? ' (with ' + core.join(', ') + ')' : ''}: NOT deleting them in the cloud - opening the project brings them back`);
      gone = [];
    }
    if (!changed.length && !gone.length) return { up: 0 };
    const remote = await list(prefix);
    // (the cloud's copy changed since this computer last synced - the other computer's work: never overwritten or
    // deleted from here; his Sync brings it - and keeps this computer's copy beside it if both changed)
    const newerThere = (rel) => { const r = remote[prefix + rel], st = state.files[rel]; return !!r && !(st && st.fp === fp(r)) && !!r.meta?.host && r.meta.host !== HOST; };  // (sent from this computer = never "the other computer's"; no host tag = sent before 2026-11-18, when only this computer existed - his own old copy, never "the other computer's": the false "changed on your other computer" he kept getting, 2026-11-20)
    const waiting = [];
    gone = gone.filter((rel) => !newerThere(rel));
    let up = 0, bytes = 0;
    await pool(changed, 3, async ([rel, l]) => {
      const f = path.join(dir, rel), r = remote[prefix + rel];
      if (r && await sameAs(f, l, r, state.files[rel])) { state.files[rel] = { ...l, fp: fp(r) }; return; }
      if (newerThere(rel)) { waiting.push(rel); return; }
      const md5 = await md5File(f);
      const o = await upload(f, prefix + rel, md5);
      // what went up is recorded ALWAYS - with the size / time of the file as it was read. A file changed again while it
      // went up (the sound maker rewriting a stem) then reads as "changed here" and goes up next round; never again as
      // "the cloud has it newer" (2026-11-18: the-consultant's sfx.wav - this computer's own upload was taken for the
      // other computer's work, and the editor said "changed on your other computer")
      state.files[rel] = { ...l, fp: o.md5Hash || md5 };
      up++; bytes += l.size;
    });
    for (const rel of gone) { await remove(prefix + rel).catch(() => {}); delete state.files[rel]; }
    // takes added to its footage folder on this computer (the Drop, a copy from the phone) go up too
    for (const [cloudDir, here] of footageOf(id)) {
      const have = walk(here); if (!Object.keys(have).length) continue;
      const fr = await list(cloudDir + '/');
      for (const rel of Object.keys(have)) if (!fr[cloudDir + '/' + rel]) { await upload(path.join(here, rel), cloudDir + '/' + rel); up++; bytes += have[rel].size; }
    }
    fs.writeFileSync(stateFile(id), JSON.stringify(state));
    if (up) shared?.soon();  // (the shared pictures it uses go up with it)
    if (up || gone.length) log(`cloud: ${id} - ${up} files up (${(bytes / 1e6).toFixed(1)} MB)${gone.length ? `, ${gone.length} deleted` : ''}`);
    if (waiting.length) log(`cloud: ${id} - ${waiting.length} files are newer in the cloud (${waiting.slice(0, 3).join(', ')}) - not sent; his Sync brings them`);
    behind[id] = waiting.length;
    return { up, gone: gone.length, waiting: waiting.length };
  }
  const behind = {};  // id -> files the cloud has newer, found by the last push (the editor tells him: Sync)
  const soon = {};
  // after an edit or a finished job: up a few seconds later. A project the editor doesn't hold (a session built it, or
  // he hasn't opened it here): its lock is taken just for the push and let go - unless another computer has it open
  const pushSoon = (id) => {
    if (!allowed(id)) return;
    clearTimeout(soon[id]);
    soon[id] = setTimeout(() => serial(id, async () => {
      if (held.has(id)) return push(id);
      const l = await lock(id, false);
      if (!l.ok) return;  // (open on his other computer: that one sends it)
      try { await push(id); } finally { await unlock(id); }
    }).catch((e) => log('cloud push: ' + e.message)), 4000);
  };
  const tick = setInterval(() => { for (const id of held.keys()) serial(id, () => push(id)).catch((e) => log('cloud push: ' + e.message)); }, 60e3);
  tick.unref?.();
  // every 5 minutes, any project changed on this computer goes up - whoever changed it (he in the editor, a session
  // writing files, the Drop, a build): the cloud is never more than minutes behind what is here. (Quick: sizes and
  // times against the last sync; a project whose job runs waits; one open on his other computer is that one's to send.)
  const sweep = () => {
    if (mode() === 'off') return;
    for (const id of fs.readdirSync(EPS)) {
      if (!allowed(id) || held.has(id) || jobs[id]?.running || !fs.existsSync(path.join(EPS, id, 'episode.json'))) continue;
      const state = readJson(stateFile(id), { files: {} }), local = walk(path.join(EPS, id));
      const changed = Object.entries(local).some(([rel, l]) => { const st = state.files[rel]; return !st || st.size !== l.size || st.mtime !== l.mtime; });
      if (changed) pushSoon(id);
    }
  };
  setTimeout(sweep, 60e3);
  const sweepT = setInterval(sweep, 5 * 60e3); sweepT.unref?.();

  // ---- the studio's endpoints -------------------------------------------------------------------------------------
  app.get('/api/cloud', (_q, res) => res.json({ mode: mode(), host: HOST, held: [...held.keys()] }));
  // open a project here: its lock - nothing comes down (his rule, 2026-11-16), unless the project is only in the cloud.
  // {locked: {host, since}} = ask him; {pulling} = wait; {ready, newer: n} = the cloud has n newer files (Sync brings
  // them); {ready, thinned: n} = n heavy files were moved to the cloud to save space (thin.mjs - Sync brings them back)
  const pullNow = (id, after) => serial(id, async () => { await pull(id); if (after) await after(); })
    .catch((e) => { progress[id] = { ...(progress[id] || {}), state: 'error', error: e.message }; log('cloud pull: ' + e.message); });
  app.post('/api/cloud/:id/open', async (q, res) => {
    const id = q.params.id;
    if (!allowed(id)) return res.json({ ready: true, off: true });
    try {
      for (const other of [...held.keys()]) if (other !== id) serial(other, async () => { await push(other); await unlock(other); }).catch(() => {});  // (one project open here at a time)
      const l = await lock(id, !!q.body?.force);
      if (l.locked) return res.json({ locked: l.locked });
      if (!fs.existsSync(path.join(EPS, id, 'episode.json'))) { pullNow(id); return res.json({ pulling: true, took: l.took }); }  // (only in the cloud: opening it from the menu = asking for it)
      const state = readJson(stateFile(id), { files: {} }), prefix = `projects/${id}/`;
      let newer = 0;
      try {
        for (const [name, r] of Object.entries(await list(prefix))) {
          const rel = name.slice(prefix.length); if (!rel || skip(rel)) continue;
          const st = state.files[rel];
          const here = path.join(EPS, id, rel), ls = fs.existsSync(here) ? fs.statSync(here) : null;
          if (r.meta?.host === HOST || !r.meta?.host) continue;  // (this computer sent it - or no host tag: an upload from before 2026-11-18, when only his one computer sent files). Also when it is gone from here: deleted here on purpose (scratch frames, a temp log) - never "changed on your other computer" (2026-12-18: he kept getting the window working on one computer only - yaniv-physio-short counted 1,305 of its own deleted export frames)
          const t = +(r.meta?.mtime || 0);  // (the file here IS that copy - same size and time: e.g. an upload cut off before it was recorded)
          if (ls && ls.size === r.size && t && Math.abs(t - ls.mtimeMs) < 2000) continue;
          if (st ? st.fp !== fp(r) : !(state.thinned || []).includes(rel) && !ls) newer++;
        }
      } catch {}  // (no internet: he works on what is here)
      res.json({ ready: true, took: l.took, ...(newer ? { newer } : {}), ...(state.thinned?.length ? { thinned: state.thinned.length } : {}) });
    } catch (e) { res.json({ ready: true, error: e.message }); }  // (no internet / no login: he works on what is here)
  });
  // his Sync (the top bar): this project's newer files come down, then what changed here goes up. {pulling} = wait
  app.post('/api/cloud/:id/sync', async (q, res) => {
    const id = q.params.id;
    if (!allowed(id)) return res.json({ ready: true, off: true });
    try {
      const l = await lock(id, !!q.body?.force);
      if (l.locked) return res.json({ locked: l.locked });
      behind[id] = 0;
      pullNow(id, () => push(id));
      res.json({ pulling: true });
    } catch (e) { res.json({ ready: true, error: e.message }); }
  });
  app.get('/api/cloud/:id/progress', (q, res) => res.json(progress[q.params.id] || { state: 'ready' }));
  app.post('/api/cloud/:id/beat', async (q, res) => { try { res.json(allowed(q.params.id) ? { ...(await beat(q.params.id)), behind: behind[q.params.id] || 0 } : { off: true }); } catch (e) { res.json({ error: e.message }); } });
  app.post('/api/cloud/:id/close', async (q, res) => {
    const id = q.params.id;
    serial(id, async () => { await push(id); await unlock(id); }).catch(() => {});
    res.json({ ok: true });
  });
  app.post('/api/cloud/:id/push', async (q, res) => { try { res.json(await serial(q.params.id, () => push(q.params.id))); } catch (e) { res.json({ error: e.message }); } });

  // the projects in the cloud that aren't on this computer yet (the project menu lists them; opening one brings it)
  // [{id, title, done}] - its title and Done come from the cloud's episode.json (marking one Done here writes it there:
  // his ask 2026-11-09, "I marked them done and they keep returning"); a folder with no episode.json in the cloud is
  // not a project (a workshop folder, e.g. shlomiverse-intro) and is not listed
  let cloudIds = { at: 0, ids: [] }, cloudEp = {};  // (cloudEp: id -> {title, done} | null = not a project)
  const cloudOnly = async () => {
    if (mode() === 'off') return [];
    if (Date.now() - cloudIds.at > 120e3) { cloudIds = { at: Date.now(), ids: await folders('projects/').catch(() => cloudIds.ids) }; cloudEp = {}; }
    // (a project here is never "only in the cloud". A folder the sync knows whose episode.json is gone - a git pull
    // took it - is: opening it brings the project back)
    const ids = cloudIds.ids.filter((id) => allowed(id) && !fs.existsSync(path.join(EPS, id, 'episode.json'))
      && (!fs.existsSync(path.join(EPS, id)) || fs.existsSync(stateFile(id))));
    await pool(ids.filter((id) => !(id in cloudEp)), 6, async (id) => {
      const r = await getJson(`projects/${id}/episode.json`).catch(() => undefined);  // (undefined: couldn't read - listed, asked again next time)
      if (r !== undefined) cloudEp[id] = r && { title: r.v?.title || id, done: !!r.v?.done };
    });
    return ids.filter((id) => cloudEp[id] !== null).map((id) => ({ id, ...(cloudEp[id] || { title: id, done: false }) }));
  };
  const setCloudDone = async (id, done) => {
    if (!allowed(id)) throw new Error('no such project');
    const name = `projects/${id}/episode.json`, r = await getJson(name);
    if (!r) throw new Error('no such project');
    if (await putJson(name, { ...r.v, done }, r.gen) == null) throw new Error('it changed just now - try again');
    cloudEp[id] = { title: r.v?.title || id, done };
    return done;
  };
  return { pushSoon, cloudOnly, setCloudDone, pull, push, lock, unlock, mode, allowed };
}
