// The Drop's shelves - finished videos waiting for him in the Drop app (shlomiverse.com/drop -> Released):
//   _released/    a video published from the studio: the clean socials file (publish.mjs, his ask gym-3 2026-12-18)
//   _prerelease/  a version to look at BEFORE it is published (his ask, 2026-12-20: "put the last version you sent Shira in the Drop -
//                 it's pre-release; instead of sending me an email every time, send it there") - the Send window's "Drop" channel
// Each = <folder>/<id>.mp4 (its own Firebase download link: on the iPhone it opens in the player -> Share -> Save Video = Photos,
// never Files) + <folder>/index.json [{id, video, kind, title, at, size, url, caption?, note?}], newest first.
// ONE LINE PER VIDEO (his rule, 2026-12-20: "pre-release always overwrites the previous version, and the same in Released"):
// a new version replaces the older line of the same video and its file goes. The video = episode.json `of` (a project copied
// for a new version - "x-social", "x-v4" - says which video it is a version of) or the project id; `kind` keeps the socials'
// cut ('social') apart from the full file ('main').
// "_" folders never come down to the studio, so nothing reaches his projects.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { sendTelegramText, tgEsc } from './share.mjs';

const BUCKET = 'gs://boostmind-drop';
const gcloud = (args) => new Promise((ok, fail) => execFile('cmd', ['/c', 'gcloud', ...args],
  { windowsHide: true, maxBuffer: 16 << 20, env: { ...process.env, CLOUDSDK_STORAGE_PARALLEL_COMPOSITE_UPLOAD_ENABLED: 'False' } },
  (e, _o, err) => (e ? fail(new Error(String(err || '').split(/\r?\n/).filter((l) => /ERROR/.test(l)).join(' ') || e.message)) : ok())));

// which video a project is a version of (episode.json `of`, else its own id)
export function videoOf(id, epDir) {
  try { const of = JSON.parse(fs.readFileSync(path.join(epDir, 'episode.json'), 'utf8')).of; if (typeof of === 'string' && of.trim()) return of.trim(); } catch {}
  return id;
}

export async function shelve(folder, { id, video = id, kind = 'main', title, file, caption = '', note = '', tmpDir }) {
  if (!['_released', '_prerelease'].includes(folder)) throw new Error('no such shelf: ' + folder);
  const token = crypto.randomUUID(), obj = `${folder}/${id}.mp4`;
  await gcloud(['storage', 'cp', file, `${BUCKET}/${obj}`, '--content-type=video/mp4', `--custom-metadata=firebaseStorageDownloadTokens=${token}`]);
  const url = `https://firebasestorage.googleapis.com/v0/b/boostmind-drop/o/${encodeURIComponent(obj)}?alt=media&token=${token}`;
  const tmp = path.join(tmpDir, `${folder.slice(1)}-${process.pid}-${Date.now()}.json`);
  fs.mkdirSync(tmpDir, { recursive: true });
  let list = [];
  try { await gcloud(['storage', 'cp', `${BUCKET}/${folder}/index.json`, tmp]); list = JSON.parse(fs.readFileSync(tmp, 'utf8')); } catch {}
  const line = { id, video, kind, title, at: Date.now(), size: fs.statSync(file).size, url, ...(caption.trim() ? { caption: caption.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}) };
  const old = Array.isArray(list) ? list : [];
  const same = (x) => x.id === id || ((x.video || x.id) === video && (x.kind || 'main') === kind);
  const gone = old.filter(same);
  list = [line, ...old.filter((x) => !same(x))];
  fs.writeFileSync(tmp, JSON.stringify(list));
  try { await gcloud(['storage', 'cp', tmp, `${BUCKET}/${folder}/index.json`]); } finally { fs.rmSync(tmp, { force: true }); }
  for (const x of gone) if (x.id !== id) await gcloud(['storage', 'rm', `${BUCKET}/${folder}/${x.id}.mp4`]).catch(() => {});   // the older version's file
  // a Telegram to him every time something lands in the Drop (his rule, 2026-12-20) - once per video (not again for its socials' cut);
  // Released already sends its own (publish.mjs: the clean file's link), so only Pre-release here - one message, never two
  if (kind === 'main' && folder === '_prerelease') {
    const shelf = 'Pre-release';
    await sendTelegramText(`<b>${tgEsc(title)}</b>\nבדרופ: Released → ${shelf}${gone.length ? ' (במקום הגרסה הקודמת)' : ''}\nhttps://shlomiverse.com/drop/`, { html: true }).catch(() => {});
  }
  return url;
}

// the command line - a session puts a file on a shelf by hand:
//   node render/dropshelf.mjs prerelease <file.mp4> --id <id> [--video <the video it is a version of>] --title-file t.txt [--caption-file c.txt] [--note-file n.txt]
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'))) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : ''; };
  const read = (k) => (opt(k) ? fs.readFileSync(opt(k), 'utf8').trim() : '');
  const [kind, file] = a;
  if (!['prerelease', 'released'].includes(kind) || !file || !opt('--id')) {
    console.log('node render/dropshelf.mjs prerelease|released <file.mp4> --id <id> --title-file t.txt [--caption-file c.txt] [--note-file n.txt]'); process.exit(1);
  }
  const url = await shelve('_' + kind, { id: opt('--id'), video: opt('--video') || opt('--id'), title: read('--title-file') || opt('--id'), file, caption: read('--caption-file'), note: read('--note-file'),
    tmpDir: path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'episodes', '_cloud') });
  console.log('on the shelf:', url.slice(0, 90) + '…');
}
