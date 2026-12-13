// A finished video -> the Shlomiverse (shlomiverse.com/v/<id>, the wiki, the links page, the chat), through its publish
// API (techietech-api/publish.js, versePublish - his rule 2026-11-05: the list of videos lives in the database, the files
// in storage; nothing depends on what one computer has - a rebuild on a PC missing 20 exports took them off the site).
//   1. the project is marked done
//   2. the web copy + poster from the full export (720p H.264 faststart, a poster at 1.5 s - the old encode.sh's
//      settings), made here into episodes/<id>/work/web/ (free, no cloud)
//   3. both files up through upload sessions the API opens (the studio never writes the media bucket itself)
//   4. the record: cast (the characters who list the video + the project's own), the words (captions.txt, else the
//      script), the series, and the TITLE = his hook on the video, letter for letter (hookOf - his rule, words.md "פוב",
//      2026-12-08). No teaser sent - the API's Terra writes it (and a title, only for a video with no hook) the first time
//      and keeps them after (a new cut of a published video keeps its date and anything fixed in /backstage/). A character
//      born in this video (no copy in scripts/wiki/copy.json yet) first gets its page: publish_site.py --characters
//      (Terra's copy, build, push)
// Key: VERSE_PUBLISH_KEY (studio-keys -> zoomcut/.env), sent as 'authorization: Key <key>' (a Bearer is taken by
// Google's front door for its own token and refused before the function). Only /backstage/'s hide takes a video off the site.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import * as verseDb from './verse_db.mjs';
import { dropOf } from './src/layers/version.js';

export const VERSE_API = 'https://europe-west1-boostmind-b052c.cloudfunctions.net/versePublish';

const ffmpeg = (args) => new Promise((ok, fail) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args], { windowsHide: true });
  let err = '';
  p.stderr.on('data', (d) => (err += d));
  p.on('close', (c) => (c ? fail(new Error('ffmpeg: ' + err.trim().slice(-200))) : ok()));
  p.on('error', fail);
});
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

// the spoken words = the transcript every video on the Shlomiverse must carry (his rule 2026-11-22: "super critical" - the
// chat's memory, the comments, the titles all read it). A layered project: its subtitle layers as they play - one line per
// speaker ("חני: ..."): the resident whose take the line is linked to ("k.savta.0" -> names.savta), else the layer's name
// ("כתוביות – חני"); a translation layer joins the line it plays under. (Until 2026-11-22 this read only captions.txt, which layered projects keep as an empty template -
// 18 videos went up with no words.) Older projects: captions.txt without the '== take' headers, else the script.
export function subtitlesOf(p, names = {}) {
  const end = +p?.duration || Infinity;
  const items = (p?.layers || []).filter((l) => l.kind === 'subtitles' && !l.hidden).flatMap((l) => {
    const tr = /תרגום|translat/i.test(l.name || ''), m = String(l.name || '').match(/[–-]\s*(.+)$/), named = m && !tr ? m[1].trim() : null;
    return (l.items || []).filter((i) => !i.hidden && String(i.text || '').trim() && +i.from < end).map((i) => {
      const k = String(i.link || '').match(/^k\.([\w-]+)\./);
      return { from: +i.from || 0, who: tr ? null : (k && (names[k[1]] || k[1])) || named, text: String(i.text).replace(/\s+/g, ' ').trim() };
    });
  }).sort((a, b) => a.from - b.from);
  const speakers = new Set(items.map((i) => i.who).filter(Boolean));
  const lines = [];
  let cur = null;
  for (const i of items) {
    if (!cur || (i.who && i.who !== cur.who)) { cur = { who: i.who || cur?.who || null, words: [] }; lines.push(cur); }
    cur.words.push(i.text);
  }
  return lines.map((l) => (speakers.size > 1 && l.who ? `${l.who}: ` : '') + l.words.join(' ')).join('\n').trim();
}
export function wordsOf(dir, names = {}) {
  const subs = subtitlesOf(readJson(path.join(dir, 'project.json'), null), names);
  if (subs) return subs;
  for (const n of ['captions.txt', 'script.txt']) {
    const f = path.join(dir, n);
    if (!fs.existsSync(f)) continue;
    const t = fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => !l.startsWith('==') && !l.startsWith('#')).map((l) => l.trimEnd()).join('\n');
    const w = t.replace(/\n{3,}/g, '\n\n').trim();
    if (w) return w;
  }
  return '';
}

// what goes up as the transcript: the subtitles; a video with nobody speaking in it (no take, no voice track - music and
// words on the screen, like a dictionary post) says so; a voice without subtitles gets '' and is refused before upload
const NO_SPEECH = '(בלי דיבור - מוזיקה, והמילים על המסך)';
function hasVoice(p) {
  return (p?.layers || []).some((l) => !l.hidden && ((l.kind === 'video' && (l.items || []).some((i) => /^k\./.test(i.link || '')))
    || (l.kind === 'audio' && /voice|קול|דיבור|קריינ/i.test(`${l.name || ''} ${(l.items || []).map((i) => i.asset).join(' ')}`))));
}
export function sentWords(dir, names) {
  const w = wordsOf(dir, names);
  if (w) return w;
  const p = readJson(path.join(dir, 'project.json'), null);
  return p && !hasVoice(p) && onScreenOf(dir) ? NO_SPEECH : '';
}

// the words on the screen (the text layers - a POV hook, labels; not the subtitles, those are the transcript): they
// often carry the joke, so the API's Terra and the chat read them too
export function onScreenOf(dir) {
  const p = readJson(path.join(dir, 'project.json'), {});
  const t = (p.layers || []).filter((l) => l.kind === 'text' && !l.hidden).flatMap((l) => (l.items || []).filter((i) => !i.hidden && i.text).map((i) => String(i.text).replace(/\{clock\}/g, '').trim()));
  return [...new Set(t.filter(Boolean))].join('\n');
}

// his hook - the פוב / "אף אחד:" / "הבחור הזה ש..." text on the video, letter for letter - is the video's title on the
// Shlomiverse (his rule, words.md "פוב"; 2026-12-08, feiglin-agent-1: Terra's title had replaced it - "update whatever code
// overrides the texts in the verse"). The hook = a text item marked `hook`, else the first item of a `pov`-style text layer;
// the earliest one on the timeline. None = no title sent (Terra writes one, as before).
export function hookOf(dir) {
  const p = readJson(path.join(dir, 'project.json'), {});
  const texts = (p.layers || []).filter((l) => l.kind === 'text' && !l.hidden);
  const items = (pick) => texts.flatMap((l) => (l.items || []).filter((i) => !i.hidden && String(i.text || '').trim() && pick(l, i)));
  const hooks = items((l, i) => i.hook === true);
  const pool = hooks.length ? hooks : items((l, i) => (i.style || l.props?.style) === 'pov');
  const first = pool.sort((a, b) => (a.from || 0) - (b.from || 0))[0];
  return first ? String(first.text).replace(/\{clock\}/g, '').replace(/\s*\n\s*/g, ' ').trim().slice(0, 300) : '';
}

// the cast: characters whose profile lists the video + the project's own list + who he picked in Send ("On the
// Shlomiverse" - publish.json cast: kept with the post, never written into the project he edits). Known characters only.
// Every video on the Shlomiverse has at least one (his rule, 2026-11-05 - 12 videos with none were on nobody's page).
// detail=true: [{id, name, fixed}] - fixed = listed by a profile / the project (changed there, not in Send)
// (the characters: the database - verse_db.mjs, since 2026-11-06)
export async function castOf(ROOT, id, dir, detail = false) {
  const all = await verseDb.characters(), order = all.map((c) => c.id), ch = Object.fromEntries(all.map((c) => [c.id, c]));
  const listed = order.filter((c) => (ch[c].videos || []).includes(id));
  const own = (readJson(path.join(dir, 'project.json'), {}).characters || []).filter((c) => ch[c]);
  const picked = (readJson(path.join(dir, 'publish.json'), {}).cast || []).filter((c) => ch[c]);
  const ids = [...new Set([...listed, ...own, ...picked])];
  return detail ? ids.map((c) => ({ id: c, name: ch[c].name || c, fixed: listed.includes(c) || own.includes(c) })) : ids;
}

export async function namesOf(ROOT, ids) {
  const all = await verseDb.characters().catch(() => []);
  return ids.map((c) => all.find((x) => x.id === c)?.name || c);
}
// the last trip to the Shlomiverse, kept with the post (publish.json site): Send shows it (where, who - and how the cast was chosen)
export function saveSite(dir, site) {
  const f = path.join(dir, 'publish.json');
  fs.writeFileSync(f, JSON.stringify({ ...readJson(f, {}), site }, null, 2));
}

// THE LINK AT THE END (his ask, 2026-12-13: Midrag's campaign, then others'): a button that comes up over the video's last
// seconds on the Shlomiverse and opens the link. Set in Send ("On the Shlomiverse"), kept in publish.json endLink {url, text, secs, color, paid};
// paid = the brand of a customer's video (the site marks the button as paid).
// clean -> {link} (null = no link) or {error} - the API's own rules, so it never refuses what Send kept. The API takes
// {url, text, from, color, paid}: color = the button's own, "#rrggbb" (none = the Shlomiverse's orange); from = the second of the full video the button comes up at (endLinkFor); null clears, undefined keeps.
export const END_SECS = 5;
export function cleanEndLink(b, brand = '') {
  let url = String(b?.url || '').trim();
  if (!url) return { link: null };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;
  try { const u = new URL(url); if (u.protocol !== 'https:' || !/\.[a-z]{2,}$/i.test(u.hostname) || u.username) throw 0; url = u.href; } catch { return { error: 'This is not a link that opens (https://...)' }; }
  const text = String(b.text || '').replace(/\s+/g, ' ').trim();
  if (!text) return { error: 'Write what the button says' };
  if (text.length > 40) return { error: 'The button takes up to 40 characters' };
  const secs = Math.min(60, Math.max(2, Math.round(+b.secs) || END_SECS));
  const color = String(b.color || '').trim().toLowerCase();
  if (color && !/^#[0-9a-f]{6}$/.test(color)) return { error: 'The button colour is #rrggbb' };
  return { link: { url, text, secs, ...(color ? { color } : {}), ...(brand ? { paid: brand } : {}) } };
}
export function endLinkOf(dir) {
  const l = readJson(path.join(dir, 'publish.json'), {}).endLink;
  return l === undefined ? undefined : l?.url ? l : null;
}

export async function endLinkFor(dir, id) {
  const l = endLinkOf(dir);
  if (!l) return l;
  const len = await new Promise((ok) => {
    const p = spawn('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(dir, 'out', `${id}.mp4`)], { windowsHide: true });
    let o = '';
    p.stdout.on('data', (d) => (o += d));
    p.on('close', () => ok(parseFloat(o) || 0)); p.on('error', () => ok(0));
  });
  return { url: l.url, text: l.text, ...(len > l.secs ? { from: +(len - l.secs).toFixed(2) } : {}), ...(l.color ? { color: l.color } : {}), ...(l.paid ? { paid: l.paid } : {}) };
}

export function verseApi(key) {
  return async (body) => {
    const r = await fetch(process.env.VERSE_PUBLISH_URL || VERSE_API, { method: 'POST', headers: { authorization: 'Key ' + key, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 404 && !j.error) { const e = new Error('the Shlomiverse publish API is not live yet'); e.notLive = true; throw e; }
    if (!r.ok || j.error) throw new Error(`versePublish ${body.op}: ${j.error || r.status}${j.detail ? ' - ' + j.detail : ''}`);
    return j;
  };
}

// one video up. log(line) for the job's log; dryRun = everything but writing the record (the files do go up)
export async function toVerse({ id, dir, ROOT, key, port, log = () => {}, dryRun = false }) {
  // a personal greeting (episode.json "greeting", his plan greeting-send 2026-11-19) is not a moment of the resident's
  // life - it never reaches the verse; it goes to the person only (scripts/greetings/greet.cjs add)
  if (readJson(path.join(dir, 'episode.json'), {}).greeting) throw new Error(`${id} is a personal greeting - never on the Shlomiverse; hand it over with: node scripts/greetings/greet.cjs add --video out/${id}.mp4 --char <resident> --request <request id>`);
  const api = verseApi(key);
  const master = path.join(dir, 'out', `${id}.mp4`);
  if (!fs.existsSync(master)) throw new Error(`no full export (out/${id}.mp4) - export it first`);
  // no video goes up without its words (his rule 2026-11-22) - checked before anything is uploaded
  const words = sentWords(dir, {});
  if (!words) throw new Error(`${id} has no subtitles - every video on the Shlomiverse carries its words: add the subtitles layer, then send again`);
  if (!dryRun) {
    const cfg = readJson(path.join(dir, 'episode.json'), {});
    if (!cfg.done) {
      await fetch(`http://127.0.0.1:${port}/api/ep/${id}/done`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"done": true}' }).catch(() => {});
      log(`  · ${id} marked done`);
    }
  }
  const web = path.join(dir, 'work', 'web'), mp4 = path.join(web, `${id}.mp4`), jpg = path.join(web, `${id}.jpg`);
  fs.mkdirSync(web, { recursive: true });
  if (!fs.existsSync(mp4) || fs.statSync(mp4).mtimeMs < fs.statSync(master).mtimeMs) {
    const tmp = mp4.replace(/\.mp4$/, '.part.mp4');
    await ffmpeg(['-i', master, '-vf', 'scale=720:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', tmp]);
    fs.renameSync(tmp, mp4);
  }
  await ffmpeg(['-ss', '1.5', '-i', mp4, '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '4', jpg]);
  log(`  · web copy + poster (${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB)`);
  for (const [kind, f, type] of [['video', mp4, 'video/mp4'], ['poster', jpg, 'image/jpeg']]) {
    const { uri } = await api({ op: 'uploadUrl', id, kind, contentType: type });
    const r = await fetch(uri, { method: 'PUT', headers: { 'content-type': type }, body: fs.readFileSync(f) });
    if (!r.ok) throw new Error(`upload ${kind}: ${r.status} ${(await r.text()).slice(0, 150)}`);
  }
  log('  · uploaded to the Shlomiverse');
  const cfg = readJson(path.join(dir, 'episode.json'), {});
  const cast = await castOf(ROOT, id, dir);
  const BM = path.resolve(ROOT, '..'), known = readJson(path.join(BM, 'scripts', 'wiki', 'copy.json'), {}).characters || {};
  const born = cast.filter((c) => !known[c]);
  // publish_site.py's characters part (--characters) and its checks of the places it can't reach (--check): python, from BoostMind
  const py = (args) => new Promise((ok, fail) => {
    const ch = spawn('python', ['scripts/wiki/publish_site.py', ...args], { cwd: BM, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' } });
    let o = '';
    ch.stdout.on('data', (d) => (o += d)); ch.stderr.on('data', (d) => (o += d));
    ch.on('close', (c) => { const ls = o.split(/\r?\n/).filter((l) => l.trim()); ls.forEach((l) => log(l.trimEnd())); c ? fail(new Error(ls.at(-1) || `failed (${c})`)) : ok(); });
    ch.on('error', fail);
  });
  if (born.length && !dryRun) {
    log(`  · new on the Shlomiverse: ${born.join(', ')} - their page first`);
    await py(['--characters', ...born]).catch((e) => { throw new Error('the new character page failed: ' + e.message); });
  }
  // (no cast here = none sent: the record keeps the one it has, else the API's AI picks it from the words - castBy 'ai')
  // the Instagram post it became (the Send window keeps it in publish.json) - the archive shows it as "in the verse" and
  // nobody can ask for it from there again (his note 2026-11-17: a studio reel was requested from the archive)
  const igUrl = (readJson(path.join(dir, 'publish.json'), {}).published?.instagram?.url) || '';
  // the socials version's drop (project.split - version.js dropOf): the site plays the same "signal lost" there for a
  // signed-out viewer; a layered project without a split sends null (clears an old one)
  const pj = readJson(path.join(dir, 'project.json'), null), drop = pj?.layers ? dropOf(pj) : undefined;
  if (drop) log(`  · the socials version drops at ${drop.at.toFixed(1)} s - signed out on the Shlomiverse, the signal drops there too`);
  const endLink = await endLinkFor(dir, id);
  if (endLink) log(`  · a link at its end${endLink.from ? ` (from ${endLink.from} s)` : ''}: "${endLink.text}" -> ${endLink.url}`);
  const out = await api({ op: 'video', id, ...(drop !== undefined ? { drop } : {}), ...(endLink !== undefined ? { endLink } : {}), ...(/^https:\/\/(www\.)?instagram\.com\//.test(igUrl) ? { ig: igUrl } : {}), ...(cast.length ? { cast } : {}), transcript: sentWords(dir, Object.fromEntries((await verseDb.characters().catch(() => [])).map((c) => [c.id, c.name]))), ...(onScreenOf(dir) ? { onScreen: onScreenOf(dir) } : {}), ...(cfg.series ? { series: cfg.series } : {}), ...(hookOf(dir) ? { title: hookOf(dir) } : {}), source: 'studio', ...(dryRun ? { dryRun: true } : {}) });
  if (dryRun) { log(`✔ dry run: "${out.video?.title || ''}" - cast ${out.castBy || '?'}: ${(out.video?.cast || []).join(', ') || 'nobody'} - nothing written`); return out; }
  const live = await api({ op: 'get', id });
  if (!live.live) throw new Error(`written, but ${id} is hidden on the site (/backstage/ סרטונים shows it)`);
  log(`  · "${live.title}"${out.wrote ? ' (title by Terra)' : ''}`);
  const names = await namesOf(ROOT, live.cast || []), by = out.castBy || (cast.length ? 'sent' : 'kept');
  saveSite(dir, { at: Date.now(), url: out.url, title: live.title, cast: live.cast || [], castBy: by });
  if (!names.length) log(`  ! ${id} is on nobody's page - nobody found in it: pick who's in it in Send (On the Shlomiverse)`);
  else if (by === 'ai') log(`  ! the cast was picked by AI from the words: ${names.join(', ')} - check it in Send (On the Shlomiverse)`);
  else log(`  · on the pages of: ${names.join(', ')}`);
  await py(['--check', id]).catch((e) => log('  ! the places check failed: ' + e.message));  // (a portrait, a company card, a character site - '  !' lines)
  log(`✔ on the Shlomiverse: ${out.url}`);
  return out;
}

// node render/verse.mjs <id> [--dry]   - one video up by hand (the studio does it by itself after a Publish; this is
// for one that missed it - the same as POST /api/ep/<id>/site)
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.slice(1))) {
  const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.slice(1)), '..');
  const env = Object.fromEntries(fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_][A-Z0-9_]*=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  const id = process.argv.slice(2).find((a) => !a.startsWith('--'));
  if (!id) { console.log('node render/verse.mjs <id> [--dry]'); process.exit(1); }
  if (!env.VERSE_PUBLISH_KEY) { console.log('no VERSE_PUBLISH_KEY in zoomcut/.env (node render/cloud/keys.mjs pull)'); process.exit(1); }
  await toVerse({ id, dir: path.join(process.env.ZC_EPISODES || path.join(ROOT, 'episodes'), id), ROOT, key: env.VERSE_PUBLISH_KEY, port: Number(process.env.PORT || 4747), log: console.log, dryRun: process.argv.includes('--dry') })
    .catch((e) => { console.log('failed: ' + e.message); process.exit(1); });
}
