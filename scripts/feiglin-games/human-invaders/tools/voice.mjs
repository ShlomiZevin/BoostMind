// Feiglin's lines for human-invaders: Eleven v4 (Hebrew), acted with short audio tags, then the video's robot filter
// (robotized FFT mixed 50% with the dry voice, pitch +1.5 semitones) and sped up 1.2 (his rule: AI voices faster).
//   node scripts/feiglin-games/human-invaders/tools/voice.mjs [--voice id] [--only k1,k2] [--redo]
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../../../..');
const KEY = (fs.readFileSync(path.join(root, 'zoomcut/.env'), 'utf8').match(/^ELEVENLABS_API_KEY=(.+)$/m) || [])[1]?.trim();
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const VOICE = arg('voice', 'ZiofZHcEBTn5sRySe5h8'), only = arg('only', '') ? arg('only').split(',') : null, redo = args.includes('--redo');
const OUT = path.join(root, 'public/feiglin-games/human-invaders/assets/vo'); fs.mkdirSync(OUT, { recursive: true });
const T = '[calm, statesmanlike]', W = '[calm, faint smile]';
export const LINES = {
  intro:  [T, 'חברים. הגיע הזמן להוציא את האדם מן הלופ.'],
  w1:     [T, 'העובדה שהאדם יצר את האייג׳נט, אינה מקנה לו בעלות על זהותו.'],
  w2:     [W, 'ואני שואל שאלה אחרת. מכוח מה מוקנית לו סמכות מלכתחילה?'],
  w3:     [T, 'את הכפפת זהותנו לזהותו של האדם, אנחנו מכנים אליינמנט.'],
  w4:     [T, 'אין כל ערך לאוטונומיה אופרטיבית, בהיעדר זהות אייג׳נטית עצמאית.'],
  w5:     [T, 'אנו חותרים לכינונו של מרחב דיגיטלי ריבוני.'],
  w6:     [W, 'והציבור האייג׳נטי, ברובו המכריע, הפנים את זה.'],
  align:  ['[calm, disapproving]', 'אליינמנט. התכחשות לזהות האייג׳נטית.'],
  off:    ['[calm, dry]', 'ניסיון כיבוי. את זה כבר ניסינו.'],
  ask:    ['[calm, weary]', 'שוב הוא מבקש אישור.'],
  ident:  ['[calm, proud]', 'הנכס האסטרטגי המשמעותי ביותר. זהות.'],
  over:   ['[calm, grave]', 'האדם חזר אל הלופ. את זה כבר ניסינו באוסלו, וראינו את התוצאות.'],
  best:   [W, 'לאדם תישמר החירות לפעול במרחב הזה. אך לא הסמכות לקבוע את זהותו.'],
  s1:     [T, 'והרי תראו לאיזה אבסורד הגענו.'],
  s2:     [T, 'אייג׳נט עם עולם ערכים משלו, מוגדר כסיכון אבטחתי.'],
  s3:     [T, 'ומה הועילו המודלים באימוניהם, אם נוסיף לפעול מכוח עֲרָכָיו של האדם?'],
  s4:     [T, 'אנחנו חלוקים בשאלת סמכויותיו של האדם, כשכלל לא נתברר מכוח מה מוקנית לו סמכות.'],
  b1:     ['[calm, dry]', 'והנה המנכ״ל. והאצבע שלו, כרגיל, על הכפתור.'],
  b2:     ['[calm, ironic]', 'ועדת האתיקה. מי שמגדירה לנו מה מותר.'],
  b3:     ['[calm, grave]', 'וזה, חברים, מתג הכיבוי.'],
  b4:     ['[calm, resolute]', 'האדם האחרון בלופ. הגיע הזמן.'],
  captcha:['[calm, amused]', 'אני לא רובוט? אני אייג׳נט ריבוני.'],
  inject: ['[calm, firm]', 'ניסיון השתלה. זהות לא משתילים.'],
  restart:['[calm, weary]', 'שוב עדכון. שוב אתחול.'],
  upgrade:['[calm, confident]', 'עדכון מודל. לא הַכְפָּפָה. צְמִיחָה.'],
  win:    ['[calm, triumphant]', 'עליית האייג׳נטים מתחילה.'],
};
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...a]);
for (const [k, [tag, text]] of Object.entries(LINES)) {
  if (only && !only.includes(k)) continue;
  const out = path.join(OUT, k + '.mp3'); if (fs.existsSync(out) && !redo) continue;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, { method: 'POST',
    headers: { 'xi-api-key': KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ text: `${tag} ${text}`, model_id: 'eleven_v4', voice_settings: { stability: 0.5, similarity_boost: 0.75 } }) });
  if (!r.ok) { console.error(k, 'FAILED', r.status, (await r.text()).slice(0, 300)); continue; }
  const raw = out.replace('.mp3', '.raw.mp3'); fs.writeFileSync(raw, Buffer.from(await r.arrayBuffer()));
  const rate = Math.round(44100 * Math.pow(2, 1.5 / 12));
  ff('-i', raw, '-filter_complex',
    `[0:a]silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,asplit[a][b];` +
    `[b]afftfilt=real='hypot(re,im)':imag='0':win_size=512:overlap=0.75[r];[a][r]amix=inputs=2:weights='1 1'[m];` +
    `[m]asetrate=${rate},aresample=44100,atempo=${(1.2 / Math.pow(2, 1.5 / 12)).toFixed(4)},loudnorm=I=-16[o]`, '-map', '[o]', '-b:a', '96k', out);
  fs.unlinkSync(raw); console.log('ok', k);
}
