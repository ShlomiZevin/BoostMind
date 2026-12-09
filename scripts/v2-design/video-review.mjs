// The customer's video review page (/collab/<c>/videos/<n>) - his ask 2026-12-09: "the screen looks messy - design it all with
// an image model". Concept prompt = what the page is for and what is on it, never how it looks (his rule). One LOW round, one sheet.
//   node scripts/v2-design/video-review.mjs <current-screen.png> <midrag-logo.png> [--sheet]
// -> Documents/shlomiverse-v2-design/video-review/review-1..3.jpg + review-mockups.jpg (labelled A, B, C)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('C:/workspace/BoostMind/techietech-api/package.json');
const OUT = 'C:/Users/shazbak/Documents/shlomiverse-v2-design/video-review';
fs.mkdirSync(OUT, { recursive: true });
const envKey = (file, name) => fs.readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.startsWith(name + '='))?.slice(name.length + 1).trim().replace(/^["']|["']$/g, '');
const OAI = envKey('C:/workspace/BoostMind/scripts/design.env', 'OPENAI_API_KEY');
const blob = (p, type) => new Blob([fs.readFileSync(p)], { type });
const PROMPT = `A desktop web page (1440px wide, Hebrew, right-to-left; spell every Hebrew word exactly as given here): the page where a business customer of the Shlomiverse (a comedy studio that makes sponsored comedy videos) watches the first cut of the video made for them and leaves notes on it. The attached "current-screen" is this page today - it works, but it looks messy; design it again as one calm, premium, clear page. Keep the brand: the Shlomiverse logo and the customer's logo are attached ("shlomiverse-logo", "customer-logo" - the customer is מידרג); the Shlomiverse's colours are dark with orange.
What the page is for: the customer opens it from a link, watches the vertical video, pauses at a moment and writes a note on that exact moment (or on the whole video). Everything should fit in one screen: the video and the notes side by side, the notes scrolling by themselves.
What is on the page:
- The two logos, "סרטון 1 · גרסה 1" and the title "יניב סקיוריטי - מחפש פיזיותרפיסט".
- The vertical video (9:16, a man in a video-call comedy sketch) with its player controls. Over the video, the post text it will have on Instagram / TikTok, under the handle "shlomizevin" ("יניב מחפש פיזיותרפיסט ועדיין לא מבין למה מעלים אותו לשיחה..."), so the customer sees how it will look on social - with a small switch to hide it ("בלי הפוסט").
- Along the video's timeline: numbered marks where notes were left (1 at 0:02, 2 at 0:50); clicking a number goes to that note. It must be obvious these are notes.
- The notes ("הערות", 4):
  · First, pinned to this version, the studio's own note: "שלומיוורס" - "הנה הגרסה הראשונה. שימו לב במיוחד לפתיחה - רצינו שבשלוש השניות הראשונות כבר יהיה ברור שמדובר בחיפוש בעל מקצוע." with two link buttons: "הקובץ באיכות מלאה" (a download) and "התסריט המאושר".
  · Note 1 at 0:02 by "שירה הדס נקר": "הפתיחה מעולה! אפשר להגדיל קצת את הכיתוב?" and under it the studio's answer "שלומיוורס": "בטח, מגדיל בגרסה הבאה".
  · Note 2 at 0:50 by "שירה הדס נקר": "כאן הלוגו שלנו צריך להופיע קצת יותר מוקדם".
  · A folded line "טופלו (1)".
  · The box to write a note: who is writing - a choice of the customer's people ("מי כותב/ת?" with "שירה הדס נקר"), the moment it will be saved at ("ההערה תישמר ב-0:37" or "על כל הסרטון"), the text field "כתבו הערה…" and a send button.`;
const files = [];
const SHEET_ONLY = process.argv.includes('--sheet');
if (SHEET_ONLY) for (let i = 1; i <= 3; i++) files.push(path.join(OUT, `review-${i}.jpg`));
let cost = 0;
for (let i = 1; i <= (SHEET_ONLY ? 0 : 3); i++) {
  const f = new FormData();
  f.append('model', 'gpt-image-2.6-sunburst'); f.append('prompt', PROMPT); f.append('size', '1536x1024');
  f.append('quality', 'low'); f.append('n', '1'); f.append('output_format', 'jpeg');
  f.append('image[]', blob(process.argv[2], 'image/png'), 'current-screen.png');
  f.append('image[]', blob('C:/workspace/BoostMind/public/verse/logo-160.png', 'image/png'), 'shlomiverse-logo.png');
  f.append('image[]', blob(process.argv[3], 'image/png'), 'customer-logo.png');
  const res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: `Bearer ${OAI}` }, body: f });
  const j = await res.json();
  if (!res.ok) { console.log('FAILED', i, res.status, j.error?.message); continue; }
  const u = j.usage || {}, d = u.input_tokens_details || {};
  const c = ((d.text_tokens || 0) * 5 + (d.image_tokens || 0) * 8 + (u.output_tokens || 0) * 30) / 1e6; cost += c;
  const p = path.join(OUT, `review-${i}.jpg`);
  fs.writeFileSync(p, Buffer.from(j.data[0].b64_json, 'base64'));
  files.push(p); console.log('ok', p, '$' + c.toFixed(3));
}
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const W = 900, H = 600, PAD = 30, TOP = 110;
const cv = createCanvas(PAD + files.length * (W + PAD), TOP + H + PAD), x = cv.getContext('2d');
x.fillStyle = '#18181c'; x.fillRect(0, 0, cv.width, cv.height);
x.fillStyle = '#fff'; x.font = 'bold 30px Arial'; x.fillText('Video review page - customer view (gpt-image-2.6-sunburst, low)', PAD, 46);
for (let i = 0; i < files.length; i++) {
  const im = await loadImage(fs.readFileSync(files[i]));
  const left = PAD + i * (W + PAD);
  x.drawImage(im, left, TOP, W, H);
  x.fillStyle = '#ff6a1f'; x.fillRect(left, TOP - 52, 64, 42); x.fillStyle = '#fff'; x.font = 'bold 28px Arial'; x.fillText('ABC'[i], left + 22, TOP - 20);
}
fs.writeFileSync(path.join(OUT, 'review-mockups.jpg'), cv.toBuffer('image/jpeg', 90));
console.log('sheet', path.join(OUT, 'review-mockups.jpg'), 'total $' + cost.toFixed(3));
