// screenshots of /shmues/ (served at http://127.0.0.1:8765 from public/) + the og picture - node scripts/shmues/shots/shoot.mjs
import puppeteer from '../../../zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', ignoreDefaultArgs: ['--hide-scrollbars'] });
const og = await b.newPage(); await og.setViewport({ width: 1200, height: 630 });
await og.goto(pathToFileURL(path.join(DIR, '..', 'og.html')).href, { waitUntil: 'networkidle0' }); await og.evaluate(() => document.fonts.ready); await sleep(300);
await og.screenshot({ path: path.join(DIR, '..', '..', '..', 'public', 'shmues', 'img', 'og.jpg'), type: 'jpeg', quality: 86 });
const open = async (url, w, h) => {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: w < 900, hasTouch: w < 900 });
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); localStorage.setItem('t-ignore', '1'); } catch (e) {} });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  await p.goto(url, { waitUntil: 'networkidle0' }); await p.evaluate(() => document.fonts.ready); await sleep(500); p.errs = errs; return p;
};
const wide = (p) => p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed'; }).slice(0, 5).map((e) => e.tagName + '.' + e.className));
for (const w of [360, 390]) {
  const p = await open('http://127.0.0.1:8765/shmues/', w, 780);
  const H = await p.evaluate(() => document.documentElement.scrollHeight); let n = 0;
  for (let y = 0; y < H; y += 720) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await sleep(250); await p.screenshot({ path: path.join(DIR, `home-${w}-${String(n++).padStart(2, '0')}.png`) }); }
  console.log('home', w, H, n, 'wide:', JSON.stringify(await wide(p)), 'errs:', p.errs.join(' | '));
  const a = await open('http://127.0.0.1:8765/shmues/app/', w, 780);
  await a.screenshot({ path: path.join(DIR, `app-${w}-list.png`) });
  await a.click('[data-open="g:friedman"]'); await sleep(600); await a.screenshot({ path: path.join(DIR, `app-${w}-group.png`) });
  await a.evaluate(() => { const m = document.getElementById('msgs'); m.scrollTop = m.scrollHeight - m.clientHeight - 1400; }); await sleep(300); await a.screenshot({ path: path.join(DIR, `app-${w}-group-up.png`) });
  await a.click('#who'); await sleep(500); await a.screenshot({ path: path.join(DIR, `app-${w}-info.png`) });
  await a.evaluate(() => history.back()); await sleep(400);
  await a.evaluate(() => history.back()); await sleep(400);
  await a.click('[data-tab="board"]'); await sleep(300); await a.screenshot({ path: path.join(DIR, `app-${w}-board.png`) });
  console.log('app', w, 'wide:', JSON.stringify(await wide(a)), 'errs:', a.errs.join(' | '));
}
const d = await open('http://127.0.0.1:8765/shmues/app/', 1400, 860); await d.screenshot({ path: path.join(DIR, 'app-desktop.png') });
const dh = await open('http://127.0.0.1:8765/shmues/', 1400, 860); await dh.screenshot({ path: path.join(DIR, 'home-desktop.png') });
console.log('desktop errs:', d.errs.join(' | '), dh.errs.join(' | '));
await b.close();
