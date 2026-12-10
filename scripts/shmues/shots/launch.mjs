// the launch video's app screens: the real app (served locally from public/ on :8765), its server played by this script
// (window.fetch for wikiChat is replaced by a stream this script feeds), each moment shot at 390x700 x3.
//   (cd public && python -m http.server 8765) ; node scripts/shmues/shots/launch.mjs <out dir>
import puppeteer from '../../../zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const T = JSON.parse(fs.readFileSync(path.join(DIR, 'launch-text.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 390, height: 700, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await p.evaluateOnNewDocument(() => {
  try { localStorage.setItem('ck-seen', '1'); localStorage.setItem('t-ignore', '1'); } catch (e) {}
  const real = window.fetch.bind(window);
  window.__q = []; window.__done = false; window.__wake = null;
  window.__push = (t) => { window.__q.push(t); window.__wake && window.__wake(); };
  window.__end = () => { window.__done = true; window.__wake && window.__wake(); };
  window.fetch = (url, o) => {
    if (!/wikiChat/.test(String(url))) return real(url, o);
    window.__q = []; window.__done = false;
    const enc = new TextEncoder();
    const body = new ReadableStream({ async pull(c) {
      while (!window.__q.length && !window.__done) await new Promise((r) => { window.__wake = r; });
      if (window.__q.length) c.enqueue(enc.encode(window.__q.shift())); else c.close();
    } });
    return Promise.resolve(new Response(body, { status: 200, headers: { 'content-type': 'text/plain' } }));
  };
});
const shot = async (n) => { await sleep(350); await p.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
const push = (t) => p.evaluate((x) => window.__push(x), t);
const end = () => p.evaluate(() => window.__end());
const head = (o) => `[[shmues:${JSON.stringify(o)}]]\n`;
const type = async (t) => { await p.click('#ta'); await p.keyboard.type(t, { delay: 0 }); };

await p.goto('http://127.0.0.1:8765/shmues/app/#g:friedman', { waitUntil: 'networkidle0' });
await p.evaluate(() => { window.SiteSignIn = { ensure: async () => ({ token: 'test' }) }; });
await sleep(800);
await shot('s1-join');
await p.click('#join'); await sleep(600);
await type(T.msg1); await shot('s2-typed');
await p.click('#send'); await sleep(300);
await push(head({ status: 'ok', text: T.msg1, note: '', who: 'chaimi' })); await shot('s3-sent');
await push(T.r1); await sleep(200);
await push('\n[[shmues-next:{"who":"yitzchak"}]]\n'); await shot('s4-chaimi');
await push(T.r2); await end(); await shot('s5-saba');
await type(T.msg2); await p.click('#send'); await sleep(300);
await push(head({ status: 'held', text: '', note: T.heldNote, who: '' })); await end(); await shot('s6-held');
await type(T.msg3); await p.click('#send'); await sleep(300);
await push(head({ status: 'fixed', text: T.fixed3, note: T.note3, who: 'hani' })); await shot('s7-fixed');
await end(); await sleep(400);
await p.setViewport({ width: 390, height: 789, deviceScaleFactor: 3, isMobile: true, hasTouch: true });   // the end frame's phone (the hand in raw-f2)
await shot('s8-tall');
await b.close();
