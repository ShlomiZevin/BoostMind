// A customer's video onto its comments page (his ask, 2026-12-09) - shlomiverse.com/collab/<customer>/videos/<n>.
// The first push for a customer + number makes the page; every next push is a new version on the same page (v2, v3...).
//   node scripts/collab/video.mjs push <file.mp4> --customer midrag --num 1 [--title-file t.txt] [--note-file n.txt]
//        [--links-file extra.json (only EXTRA links - the download + the script come by themselves)] [--test] [--quiet] [--no-mail] [--mail-me]
//   node scripts/collab/video.mjs list [--customer midrag]
// The file is NOT re-encoded (his PC - no heavy job): only remuxed with +faststart so a phone starts playing at once; a poster
// frame is taken. Both go to the public media bucket under a random name. Hebrew only through files.
// Every new version MAILS the customer's contact (the agreement's contact, else its final-say person) a designed mail with the
// link - his rule 2026-12-09. --no-mail skips it; --test never mails them (--test --mail-me = the same mail to him, to see it).
// His view = /customers/... with his Backstage key.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { ownerKey } from '../owner-key.mjs';

const require = createRequire(import.meta.url);
const admin = require('../../techietech-api/node_modules/firebase-admin');
const FN = 'https://europe-west1-boostmind-b052c.cloudfunctions.net/verseVideoReview';
const [cmd, ...rest] = process.argv.slice(2);
const opt = (k) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : null; };
const flag = (k) => rest.includes('--' + k);
const die = (m) => { console.error(m); process.exit(1); };
const file = (k) => (opt(k) ? fs.readFileSync(opt(k), 'utf8').replace(/^﻿/, '').trim() : undefined);
const call = async (b) => {
  const r = await fetch(FN, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Key ' + ownerKey() }, body: JSON.stringify(b) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) die(`the page refused it: ${j.error || r.status}`);
  return j;
};

if (cmd === 'list') {
  const j = await call({ op: 'list', customer: opt('customer') || undefined, test: flag('test') });
  for (const v of j.videos) console.log(`${v.cslug} #${v.num} v${v.version} open:${v.open} ${v.link}`);
  process.exit(0);
}
if (cmd === 'mail') {
  const j = await call({ op: 'list', customer: opt('customer') || undefined, test: flag('test') });
  const v = j.videos.find((x) => x.cslug === opt('customer') && String(x.num) === String(opt('num')));
  if (!v) die('no such video page - list shows them');
  const r = await call({ op: flag('me') ? 'mailPreview' : 'mail', id: v.id, v: opt('v') ? Number(opt('v')) : undefined });
  console.log(`mail: ${r.mailed ? 'sent to ' + r.mailed : 'none (no contact with an email?)'}`);
  process.exit(0);
}
if (cmd !== 'push') die('push <file.mp4> --customer <c> --num <n> | list | mail --customer <c> --num <n> [--me]');
const src = rest[0], customer = opt('customer'), num = Number(opt('num'));
if (!src || !fs.existsSync(src)) die('the video file is missing');
if (!/^[a-z0-9-]{2,40}$/.test(customer || '')) die('--customer <id>, like midrag');
if (!(num >= 1 && num <= 99)) die('--num <the video number in the collab>');
const links = opt('links-file') ? JSON.parse(fs.readFileSync(opt('links-file'), 'utf8')) : undefined;

const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', src]).toString());
const w = probe.streams?.[0]?.width || 0, h = probe.streams?.[0]?.height || 0, dur = Math.round(Number(probe.format?.duration || 0) * 10) / 10;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'collab-video-'));
const mp4 = path.join(tmp, 'v.mp4'), jpg = path.join(tmp, 'p.jpg');
try {
  console.log(`video ${w}x${h}, ${dur}s, ${(fs.statSync(src).size / 1048576).toFixed(0)} MB - remux for the web (no re-encode)…`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-map', '0', '-c', 'copy', '-movflags', '+faststart', mp4]);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(Math.min(1.5, dur / 3)), '-i', src, '-frames:v', '1', '-vf', 'scale=720:-2', '-q:v', '4', jpg]);
  admin.initializeApp({ projectId: 'boostmind-b052c' });
  const bucket = admin.storage().bucket('shlomiverse-media'), base = `customers/${customer}/videos/${flag('test') ? 'test-' : ''}${num}-${crypto.randomBytes(9).toString('hex')}`;
  const meta = { cacheControl: 'public, max-age=31536000, immutable' };
  console.log('uploading…');
  await bucket.upload(mp4, { destination: `${base}.mp4`, resumable: true, metadata: { contentType: 'video/mp4', contentDisposition: `attachment; filename="${customer}-${num}.mp4"`, ...meta } });   // the download link saves it; the player ignores this
  await bucket.upload(jpg, { destination: `${base}.jpg`, resumable: false, metadata: { contentType: 'image/jpeg', ...meta } });
  const M = 'https://storage.googleapis.com/shlomiverse-media/';
  const r = await call({ op: 'add', customer, num, url: `${M}${base}.mp4`, poster: `${M}${base}.jpg`, w, h, dur, title: file('title-file'), note: file('note-file'), links, test: flag('test'), quiet: flag('quiet'), noMail: flag('no-mail'), mailMe: flag('mail-me') });
  console.log(`version ${r.version} is up\n  the customer's link: ${r.link}\n  his view: ${r.mine}\n  mail: ${r.mailed ? 'sent to ' + r.mailed : flag('test') ? 'none (a test page never mails the customer)' : `NOT SENT - the customer doesn't know about version ${r.version} yet. Send it (his OK): node scripts/collab/video.mjs mail --customer ${customer} --num ${num} --v ${r.version} - or the button on his view of the page`}`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
process.exit(0);
