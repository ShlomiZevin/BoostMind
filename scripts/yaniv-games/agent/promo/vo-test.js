// the opening line in 8 Hebrew men's voices, a real commercial tone -> vo/test/<n>-<name>.mp3 + vo/test/all.mp3 (start seconds printed)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const env = fs.readFileSync(path.join(__dirname, '../../../../zoomcut/.env'), 'utf8');
const KEY = (/^ELEVENLABS_API_KEY=(.*)$/m.exec(env) || [])[1].trim();
const VOICES = { nimrod: 'ZiofZHcEBTn5sRySe5h8', itamar: 'l7Q9rbdCC6j3J5dNlOOg', viktor: '8sZ9Z3Jy28CGLLCmKEHn', dorian: 'PBHwEnXdzx0yfhIO2UCH',
  itai: 'JIxTgeeS5w0UQyBxEnrl', omer: 'k77ZRVqAFg9Hd0ltAuON', tomer: 'yGpVFXFoImvRvaURKypy', amit: 'uwHajH4FhtzVp6X17pr7' };
const LINE = '[energetic Israeli radio commercial, upbeat, fast, cool] מִשְׂחָק חָדָשׁ בִּשְׁלוֹמִיוֶורְס: הַסּוֹכֵן מֵבִין לְבַד! יָנִיב שׁוֹלֵחַ הוֹדָעָה קוֹלִית, וְאַתֶּם הַסּוֹכֵן!';
const dir = path.join(__dirname, 'vo', 'test'); fs.mkdirSync(dir, { recursive: true });
(async () => {
  const names = Object.keys(VOICES);
  for (let i = 0; i < names.length; i += 4) await Promise.all(names.slice(i, i + 4).map(async (n) => {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[n]}?output_format=mp3_44100_128`, { method: 'POST',
      headers: { 'xi-api-key': KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ text: LINE, model_id: 'eleven_v4', language_code: 'he', voice_settings: { stability: 0.35, similarity_boost: 0.75 } }) });
    if (!r.ok) throw new Error(n + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
    fs.writeFileSync(path.join(dir, `${names.indexOf(n) + 1}-${n}.mp3`), Buffer.from(await r.arrayBuffer()));
  }));
  // one file: a beep + each voice, 1 s apart
  let t = 0, parts = [], list = '';
  for (const [i, n] of names.entries()) {
    const f = path.join(dir, `${i + 1}-${n}.mp3`);
    const d = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString();
    console.log(`${i + 1} ${n}: starts at ${t.toFixed(0)} s`); t += d + 1; parts.push(f);
  }
  const inputs = parts.flatMap((f) => ['-i', f]);
  const fc = parts.map((_, i) => `[${i}]apad=pad_dur=1[a${i}]`).join(';') + ';' + parts.map((_, i) => `[a${i}]`).join('') + `concat=n=${parts.length}:v=0:a=1[o]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', fc, '-map', '[o]', path.join(dir, 'all.mp3')]);
})();
