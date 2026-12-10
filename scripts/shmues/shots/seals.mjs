// the hero seals, the vaad's letter and the approbations at 390 + desktop - node scripts/shmues/shots/seals.mjs
import puppeteer from '../../../zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import path from 'path'; import { fileURLToPath } from 'url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
for (const [w, h, m] of [[390, 800, true], [1366, 900, false]]) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: m ? 2 : 1, isMobile: m, hasTouch: m });
  await p.evaluateOnNewDocument(() => { localStorage.setItem('ck-seen', '1'); localStorage.setItem('t-ignore', '1'); });
  await p.goto('http://127.0.0.1:8765/shmues/', { waitUntil: 'networkidle0' }); await p.evaluate(() => document.fonts.ready); await sleep(400);
  await p.screenshot({ path: path.join(DIR, `seals-${w}-hero.png`) });
  for (const sel of ['.letter', '#haskamot']) {
    const el = await p.$(sel); await el.evaluate((e) => e.scrollIntoView({ block: 'start' })); await sleep(300);
    await p.screenshot({ path: path.join(DIR, `seals-${w}-${sel.replace(/\W/g, '')}.png`) });
    if (sel === '#haskamot') { await p.evaluate(() => scrollBy(0, innerHeight - 80)); await sleep(300); await p.screenshot({ path: path.join(DIR, `seals-${w}-haskamot2.png`) }); }
  }
  const wide = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  console.log(w, 'sideways scroll:', wide);
}
const a = await b.newPage(); await a.setViewport({ width: 1366, height: 800 });
await a.evaluateOnNewDocument(() => { localStorage.setItem('ck-seen', '1'); localStorage.setItem('t-ignore', '1'); });
await a.goto('http://127.0.0.1:8765/shmues/app/', { waitUntil: 'networkidle0' }); await sleep(500);
await a.screenshot({ path: path.join(DIR, 'seals-app-desktop.png') });
await a.click('#who'); await sleep(600); await a.screenshot({ path: path.join(DIR, 'seals-app-info.png') });
await b.close();
