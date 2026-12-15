// re-cut each of Yaniv's voiced clips tight to his words (ElevenLabs scribe word times): first word - 0.12 s .. last word + 0.3 s
//   node scripts/yaniv-games/agent/tools/recut.mjs <tmpdir>   -> prints "<name> <start> <end> <text>" per clip
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const KEY = (fs.readFileSync('zoomcut/.env', 'utf8').match(/^ELEVENLABS_API_KEY=(.+)$/m) || [])[1]?.trim();
const tmp = process.argv[2], SRC = 'scripts/yaniv-games/agent/src/clips/';
const out = {};
for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.mp4') && !x.startsWith('idle'))) {
  const n = f.replace('.mp4', ''), a = `${tmp}/${n}.mp3`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', SRC + f, '-vn', '-ac', '1', a]);
  const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC + f]).toString();
  const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('language_code', 'heb'); fd.append('timestamps_granularity', 'word');
  fd.append('file', new Blob([fs.readFileSync(a)]), n + '.mp3');
  const j = await (await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd })).json();
  const w = (j.words || []).filter((x) => x.type === 'word');
  const s = Math.max(0, w[0].start - 0.12), e = Math.min(dur, w[w.length - 1].end + 0.3);
  out[n] = { s: +s.toFixed(2), e: +e.toFixed(2), dur: +dur.toFixed(2), text: j.text, words: w.map((x) => [x.text, +x.start.toFixed(2), +x.end.toFixed(2)]) };
}
fs.writeFileSync('scripts/yaniv-games/agent/copy/recut.json', JSON.stringify(out, null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.s}-${v.e} of ${v.dur}`).join('\n'));
