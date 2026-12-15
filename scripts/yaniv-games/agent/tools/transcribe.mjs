// the source video's words with times (ElevenLabs scribe) - to pick Yaniv's real clips for the game
//   node scripts/yaniv-games/agent/tools/transcribe.mjs <audio.mp3> <out.json>
import fs from 'node:fs';
const KEY = (fs.readFileSync('zoomcut/.env', 'utf8').match(/^ELEVENLABS_API_KEY=(.+)$/m) || [])[1]?.trim();
const [src, out] = process.argv.slice(2);
const f = new FormData(); f.append('model_id', 'scribe_v1'); f.append('language_code', 'heb'); f.append('diarize', 'true'); f.append('timestamps_granularity', 'word');
f.append('file', new Blob([fs.readFileSync(src)]), 'a.mp3');
const j = await (await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: f })).json();
// lines: a new line at a speaker change or a pause over 0.6 s
const lines = []; let cur = null;
for (const w of (j.words || [])) {
  if (w.type === 'spacing') continue;
  if (!cur || w.speaker_id !== cur.sp || w.start - cur.end > 0.6) { cur = { sp: w.speaker_id, start: w.start, end: w.end, text: '' }; lines.push(cur); }
  cur.text += (cur.text ? ' ' : '') + w.text; cur.end = w.end;
}
fs.writeFileSync(out, JSON.stringify({ text: j.text, lines, words: (j.words || []).filter((w) => w.type !== "spacing").map((w) => [w.text, w.start, w.end]) }, null, 1));
console.log(lines.length, 'lines');
