// The safety net for %TEMP% (2026-12-15): every Remotion run (a still, an export, a session's script) left ~120 MB there
// - remotion-v<ver>-assets*, remotion-webpack-bundle-*, puppeteer_dev_chrome_profile-* - because Remotion's own delete
// fails on Windows while the browser holds the files; 3,110 of them filled his C: drive (69 GB). Runs now get their own
// folder under %TEMP%\zc-remotion\ and delete it (tools/stills.mjs, pipeline/common.py remotion_env); this sweeps what a
// killed / cancelled run, or a script that renders by itself, still leaves: at start and every 6 h, only when no job
// runs, only folders untouched for 3 h.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const OLD = 3 * 3600e3;
const LEFTOVER = /^(remotion-v[\d.]+-assets|remotion-webpack-bundle-|puppeteer_dev_chrome_profile-)/;

function sizeOf(p) {
  let n = 0;
  try {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const q = path.join(p, e.name);
      if (e.isDirectory()) n += sizeOf(q); else { try { n += fs.statSync(q).size; } catch {} }
    }
  } catch {}
  return n;
}

export function sweepTemp({ busy = () => false, log = () => {} } = {}) {
  if (busy()) return { skipped: true };
  const tmp = os.tmpdir(), now = Date.now();
  const cands = [];
  try { for (const n of fs.readdirSync(tmp)) if (LEFTOVER.test(n)) cands.push(path.join(tmp, n)); } catch {}
  const own = path.join(tmp, 'zc-remotion');
  try { for (const n of fs.readdirSync(own)) cands.push(path.join(own, n)); } catch {}
  let count = 0, bytes = 0;
  for (const p of cands) {
    if (busy()) break;  // (a job started meanwhile: stop)
    try {
      if (now - fs.statSync(p).mtimeMs < OLD) continue;
      const b = sizeOf(p);
      fs.rmSync(p, { recursive: true, force: true, maxRetries: 2, retryDelay: 200 });
      if (!fs.existsSync(p)) { count++; bytes += b; }
    } catch {}
  }
  if (count) log(`temp: removed ${count} leftover Remotion folders (${(bytes / 1e9).toFixed(1)} GB) from ${tmp}`);
  return { count, bytes };
}

export function startTempSweep(opts) {
  const run = () => { try { sweepTemp(opts); } catch (e) { opts.log?.('temp sweep: ' + e.message); } };
  setTimeout(run, 2 * 60e3).unref?.();
  setInterval(run, 6 * 3600e3).unref?.();
}
