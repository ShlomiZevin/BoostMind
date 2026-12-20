// The Drop's shelves - finished videos waiting for him in the Drop app (shlomiverse.com/drop -> Released):
//   _released/    a video published from the studio: the clean socials file (publish.mjs, his ask gym-3 2026-12-18)
//   _prerelease/  a version to look at BEFORE it is published (his ask, 2026-12-20: "put the last version you sent Shira in the Drop -
//                 it's pre-release; instead of sending me an email every time, send it there") - the Send window's "Drop" channel
// Each = <folder>/<id>.mp4 (its own Firebase download link: on the iPhone it opens in the player -> Share -> Save Video = Photos,
// never Files) + <folder>/index.json [{id, title, at, size, url, caption?, note?}], newest first, one line per id.
// "_" folders never come down to the studio, so nothing reaches his projects.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';

const BUCKET = 'gs://boostmind-drop';
const gcloud = (args) => new Promise((ok, fail) => execFile('cmd', ['/c', 'gcloud', ...args],
  { windowsHide: true, maxBuffer: 16 << 20, env: { ...process.env, CLOUDSDK_STORAGE_PARALLEL_COMPOSITE_UPLOAD_ENABLED: 'False' } },
  (e, _o, err) => (e ? fail(new Error(String(err || '').split(/\r?\n/).filter((l) => /ERROR/.test(l)).join(' ') || e.message)) : ok())));

export async function shelve(folder, { id, title, file, caption = '', note = '', tmpDir }) {
  if (!['_released', '_prerelease'].includes(folder)) throw new Error('no such shelf: ' + folder);
  const token = crypto.randomUUID(), obj = `${folder}/${id}.mp4`;
  await gcloud(['storage', 'cp', file, `${BUCKET}/${obj}`, '--content-type=video/mp4', `--custom-metadata=firebaseStorageDownloadTokens=${token}`]);
  const url = `https://firebasestorage.googleapis.com/v0/b/boostmind-drop/o/${encodeURIComponent(obj)}?alt=media&token=${token}`;
  const tmp = path.join(tmpDir, `${folder.slice(1)}-${process.pid}-${Date.now()}.json`);
  fs.mkdirSync(tmpDir, { recursive: true });
  let list = [];
  try { await gcloud(['storage', 'cp', `${BUCKET}/${folder}/index.json`, tmp]); list = JSON.parse(fs.readFileSync(tmp, 'utf8')); } catch {}
  const line = { id, title, at: Date.now(), size: fs.statSync(file).size, url, ...(caption.trim() ? { caption: caption.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}) };
  list = [line, ...(Array.isArray(list) ? list : []).filter((x) => x.id !== id)];
  fs.writeFileSync(tmp, JSON.stringify(list));
  try { await gcloud(['storage', 'cp', tmp, `${BUCKET}/${folder}/index.json`]); } finally { fs.rmSync(tmp, { force: true }); }
  return url;
}

// the command line - a session puts a file on a shelf by hand:
//   node render/dropshelf.mjs prerelease <file.mp4> --id <id> --title-file t.txt [--caption-file c.txt] [--note-file n.txt]
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'))) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : ''; };
  const read = (k) => (opt(k) ? fs.readFileSync(opt(k), 'utf8').trim() : '');
  const [kind, file] = a;
  if (!['prerelease', 'released'].includes(kind) || !file || !opt('--id')) {
    console.log('node render/dropshelf.mjs prerelease|released <file.mp4> --id <id> --title-file t.txt [--caption-file c.txt] [--note-file n.txt]'); process.exit(1);
  }
  const url = await shelve('_' + kind, { id: opt('--id'), title: read('--title-file') || opt('--id'), file, caption: read('--caption-file'), note: read('--note-file'),
    tmpDir: path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'episodes', '_cloud') });
  console.log('on the shelf:', url.slice(0, 90) + '…');
}
