// Stills of a layered project (Remotion) - THE way to render one, leaving nothing behind in %TEMP%.
//   node tools/stills.mjs <episode> <outdir> <frame[,frame...]> [--png] [--base http://127.0.0.1:4747]
//     (the studio must be running: media by URL; frames are the editor's frames; prints one path per frame)
//   import { renderStills, remotionTemp } from './stills.mjs'   (from another tool / a session's script)
//
// Why (2026-12-15, the naomi-midrag session): every renderStill() makes a remotion-v<ver>-assets* folder (~120 MB: the
// takes it downloaded) and a webpack bundle in %TEMP%. Remotion's own delete runs while the browser still holds the files,
// so on Windows it fails silently - 3,110 of them filled his C: drive (69 GB). Here a run gets its own temp folder
// (%TEMP%\zc-remotion\<tag>-<pid>-<n>: TEMP / TMP point there while it runs, so Remotion and its browser write only
// there), ONE browser for all its stills (closed and awaited), and the folder is deleted at the end. Whatever a killed
// run leaves, the studio sweeps (render/temp-sweep.mjs, at start and every 6 h when no job runs).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const need = createRequire(path.join(ROOT, 'render', 'package.json'));  // (Remotion lives in render/node_modules)
const SYS_TMP = os.tmpdir();
export const ZC_TMP = path.join(SYS_TMP, 'zc-remotion');

// A private temp folder for this run; returns { dir, done() } - done() puts TEMP back and deletes the folder.
export function remotionTemp(tag = 'still') {
  fs.mkdirSync(ZC_TMP, { recursive: true });
  const dir = fs.mkdtempSync(path.join(ZC_TMP, `${tag}-${process.pid}-`));
  const was = { TEMP: process.env.TEMP, TMP: process.env.TMP, TMPDIR: process.env.TMPDIR };
  process.env.TEMP = process.env.TMP = process.env.TMPDIR = dir;  // (os.tmpdir() reads these on every call)
  const rm = () => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {} };
  const onExit = () => rm();
  process.once('exit', onExit);
  return {
    dir,
    done() {
      for (const [k, v] of Object.entries(was)) { if (v == null) delete process.env[k]; else process.env[k] = v; }
      process.off('exit', onExit);
      rm();  // (a file still locked: left for the studio's sweep)
    },
  };
}

// frames: [{ frame, out }] (out = .png or .jpg). props: the composition's inputProps ({ project, urls, mode: 'full' }).
export async function renderStills({ props, frames, id = 'Layers', tag = 'still' }) {
  const t = remotionTemp(tag);
  const cwd = process.cwd();
  process.chdir(path.join(ROOT, 'render'));  // (Remotion finds its browser from here - elsewhere it downloads another 240 MB)
  let browser = null;
  try {
    const { bundle } = need('@remotion/bundler');
    const { renderStill, selectComposition, openBrowser } = need('@remotion/renderer');
    const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'render', 'src', 'index.ts'), webpackOverride: (c) => c });
    browser = await openBrowser('chrome');
    const composition = await selectComposition({ serveUrl, id, inputProps: props, puppeteerInstance: browser });
    const out = [];
    for (const f of frames) {
      fs.mkdirSync(path.dirname(f.out), { recursive: true });
      const frame = Math.max(0, Math.min(composition.durationInFrames - 1, Math.round(f.frame)));
      await renderStill({ composition, serveUrl, output: f.out, inputProps: props, frame, puppeteerInstance: browser,
        imageFormat: /\.jpe?g$/i.test(f.out) ? 'jpeg' : 'png' });
      out.push(f.out);
    }
    return out;
  } finally {
    if (browser) await browser.close({ silent: true }).catch(() => {});
    process.chdir(cwd);
    t.done();
  }
}

// --- the command line
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
  const base = opt('--base', 'http://127.0.0.1:4747');
  const png = args.includes('--png'); if (png) args.splice(args.indexOf('--png'), 1);
  const [ep, outdir, list] = args;
  if (!ep || !outdir || !list) { console.log('node tools/stills.mjs <episode> <outdir> <frame[,frame...]> [--png] [--base URL]'); process.exit(1); }
  const view = await (await fetch(`${base}/api/p/${encodeURIComponent(ep)}`)).json();
  const frames = list.split(',').map(Number).filter(Number.isFinite).map((f) => ({ frame: f, out: path.resolve(outdir, `${ep}-${f}.${png ? 'png' : 'jpg'}`) }));
  for (const p of await renderStills({ props: { project: view.project, urls: view.urls, mode: 'full' }, frames })) console.log(p);
}
