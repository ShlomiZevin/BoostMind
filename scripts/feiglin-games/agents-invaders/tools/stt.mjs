// speech-to-text check of every Feiglin line (ElevenLabs scribe) - prints what was heard next to the line
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../../../..');
const KEY = (fs.readFileSync(path.join(root, 'zoomcut/.env'), 'utf8').match(/^ELEVENLABS_API_KEY=(.+)$/m) || [])[1]?.trim();
const src = fs.readFileSync(path.join(root, 'scripts/feiglin-games/agents-invaders/tools/voice.mjs'), 'utf8');
const LINES = Function('return ' + src.slice(src.indexOf('export const LINES = ') + 21, src.indexOf('};', src.indexOf('export const LINES')) + 1).replace(/\bT\b/g, "''").replace(/\bW\b/g, "''"))();
const dir = path.join(root, 'public/feiglin-games/agents-invaders/assets/vo'); let out = '';
for (const k of Object.keys(LINES)) {
  const f = new FormData(); f.append('model_id', 'scribe_v1'); f.append('language_code', 'heb');
  f.append('file', new Blob([fs.readFileSync(path.join(dir, k + '.mp3'))]), k + '.mp3');
  const j = await (await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: f })).json();
  out += `${k}\n  want: ${LINES[k][1]}\n  got:  ${j.text}\n`;
}
fs.writeFileSync(path.join(root, 'scripts/feiglin-games/agents-invaders/tools/stt.txt'), out); console.log('done');
