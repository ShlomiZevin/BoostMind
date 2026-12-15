// trailer voice-over for the launch video (ElevenLabs v4, Hebrew, voice "omer" - his pick 15 Dec, a real commercial voice, says שלומיוורס right) -> vo/<id>.mp3
//   node vo.js [id ...]      (key: ELEVENLABS_API_KEY from zoomcut/.env)
const fs = require('fs'), path = require('path');
const env = fs.readFileSync(path.join(__dirname, '../../../../zoomcut/.env'), 'utf8');
const KEY = (/^ELEVENLABS_API_KEY=(.*)$/m.exec(env) || [])[1].trim();
const VOICE = 'k77ZRVqAFg9Hd0ltAuON';
const T = '[energetic Israeli radio commercial, upbeat, fast, cool] ';
const LINES = {
  intro: T + 'מִשְׂחָק חָדָשׁ בִּשְׁלוֹמִיוֶורְס, בְּמִמּוּן מִידְרָג: הַסּוֹכֵן מֵבִין לְבַד!',
  g1: T + 'יָנִיב שׁוֹלֵחַ הוֹדָעָה קוֹלִית, וְאַתֶּם הַסּוֹכֵן!',
  g2: T + 'כָּל מִשְׁפָּט, לְבַעַל הַמִּקְצוֹעַ הַנָּכוֹן!',
  end: T + 'הַסּוֹכֵן מֵבִין לְבַד. עַכְשָׁו בִּשְׁלוֹמִיוֶורְס!',
};
const dir = path.join(__dirname, 'vo'); fs.mkdirSync(dir, { recursive: true });
(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LINES);
  await Promise.all(ids.map(async (id) => {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ text: LINES[id], model_id: 'eleven_v4', language_code: 'he', voice_settings: { stability: 0.35, similarity_boost: 0.75 } }) });
    if (!r.ok) throw new Error(id + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
    fs.writeFileSync(path.join(dir, id + '.mp3'), Buffer.from(await r.arrayBuffer()));
    console.log(id, 'ok');
  }));
})();
