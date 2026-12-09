// screenshots of public/gil/ (served at http://127.0.0.1:8765 from public/) - node scripts/releases/gil/shots/shoot.mjs [names,comma]
import puppeteer from '../../../../zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import path from 'path'; import { fileURLToPath } from 'url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const BASE = 'http://127.0.0.1:8765/gil/';
const only = process.argv[2] ? process.argv[2].split(',') : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', ignoreDefaultArgs: ['--hide-scrollbars'] });
const wake = async (p) => { // load every lazy image, fire every reveal, back to the top
  await p.evaluate(async () => { document.querySelectorAll('img[loading=lazy]').forEach((i) => i.loading = 'eager'); for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } scrollTo(0, 0); document.querySelectorAll('.rv').forEach((e) => e.classList.add('in')); });
  await sleep(1500);
};
const open = async (w, h, q = '') => {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); } catch (e) {} });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  p.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  await p.goto(BASE + q, { waitUntil: 'networkidle0' }); await p.evaluate(() => document.fonts.ready);
  p.errs = errs; return p;
};
const segs = async (p, name, h) => { // viewport-sized screenshots down the page (a DPR-2 full page passes Chrome's texture limit)
  const H = await p.evaluate(() => document.documentElement.scrollHeight); let n = 0;
  for (let y = 0; y < H; y += h - 60) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await sleep(380); await p.screenshot({ path: path.join(DIR, `${name}-${String(n++).padStart(2, '0')}.png`) }); }
  return [H, n];
};
// tap targets under 44px + anything sticking out sideways
const audit = (p) => p.evaluate(() => {
  const bad = [];
  document.querySelectorAll('a,button,input,select,textarea,summary').forEach((el) => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || cs.visibility === 'hidden' || el.closest('[aria-hidden=true],.nightbox:not(.on),.sticky.hide,.legal') || el.classList.contains('hp')) return;
    if (r.height < 44 && r.width < 44 * 6) bad.push((el.textContent || el.name || el.tagName).trim().slice(0, 30) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
  });
  const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).filter((e) => !e.closest('.revs,.sheet,.toast,svg,.pagehead,.hero-photo')).slice(0, 5).map((e) => e.className || e.tagName);
  return { sw: document.documentElement.scrollWidth, bad: bad.slice(0, 12), wide };
});
const PAGES = [['home', ''], ['test', 'test/'], ['protocol', 'protocol/'], ['services', 'services/'], ['journal', 'journal/'], ['coffee', 'journal/coffee/'], ['about', 'about/']];
const shots = {};
for (const [name, url] of PAGES) for (const [w, h] of [[390, 844], [360, 780]]) {
  shots[`${name}${w}`] = async () => {
    const p = await open(w, h, url + '?t=11:20&night=0'); await wake(p);
    const a = await audit(p); const [H, n] = await segs(p, `${name}-${w}`, h);
    console.log(`${name} ${w}: height ${H}, ${n} shots, scrollWidth ${a.sw}`, a.bad.length ? '\n  SMALL: ' + a.bad.join(' | ') : '', a.wide.length ? '\n  WIDE: ' + a.wide.join(',') : '', p.errs.length ? '\n  ERR: ' + p.errs.join(' | ') : '');
    await p.close();
  };
}
Object.assign(shots, {
  async quiz() {
    const p = await open(390, 844, 'test/?t=09:40&night=0'); await p.screenshot({ path: path.join(DIR, 'quiz-0-open.png') });
    await p.type('#age', '42'); await p.click('#qStart'); await sleep(900);
    for (let i = 0; i < 4; i++) { await p.click(`.opt[data-k="${i % 4}"]`); await sleep(650); }
    await p.click('.opt[data-k="2"]'); await sleep(120);
    await p.screenshot({ path: path.join(DIR, 'quiz-1-mid.png') }); await sleep(600);
    for (const k of [1, 2, 1, 2, 1]) { await p.click(`.opt[data-k="${k}"]`); await sleep(650); }
    await sleep(2000); await p.screenshot({ path: path.join(DIR, 'quiz-2-result.png') });
    await p.evaluate(() => scrollBy(0, 500)); await sleep(400); await p.screenshot({ path: path.join(DIR, 'quiz-3-result-low.png') });
    await p.click('#qAgain'); await sleep(500); await p.$eval('#age', (e) => e.value = ''); await p.click('#qStart'); await sleep(700);
    for (let i = 0; i < 10; i++) { await p.click('.opt[data-k="3"]'); await sleep(600); }
    await sleep(2000); await p.screenshot({ path: path.join(DIR, 'quiz-4-result-top-noage.png') });
    console.log('quiz errs', p.errs);
  },
  async quiz360() { const p = await open(360, 780, 'test/?t=09:40&night=0'); await p.screenshot({ path: path.join(DIR, 'quiz-360-open.png') }); await p.click('#qStart'); await sleep(900); await p.screenshot({ path: path.join(DIR, 'quiz-360-q1.png') }); },
  async night() {
    const p = await open(390, 844, '?night=1&t=20:40'); await sleep(800);
    await p.screenshot({ path: path.join(DIR, 'night-1-notice.png') });
    await p.click('#nGo'); await wake(p); await p.screenshot({ path: path.join(DIR, 'night-2-top.png') });
    await p.evaluate(() => scrollTo(0, document.querySelector('#now').offsetTop - 40)); await sleep(500); await p.screenshot({ path: path.join(DIR, 'night-3-now.png') });
    const q = await open(390, 844, 'protocol/?t=22:10'); await sleep(800); await q.screenshot({ path: path.join(DIR, 'night-4-protocol-notice.png') });
    console.log('night errs', p.errs, q.errs);
  },
  async form() {
    const p = await open(390, 844, 'services/?s=walk&t=11:20&night=0'); await wake(p);
    await p.evaluate(() => scrollTo(0, document.querySelector('#contact').offsetTop)); await sleep(600);
    await p.type('input[name=name]', 'ישראל ישראלי'); await p.type('input[name=contact]', '050-1234567');
    await p.evaluate(() => scrollTo(0, document.querySelector('#contact').offsetTop)); await sleep(400);
    await p.screenshot({ path: path.join(DIR, 'form-1-services.png') });
    console.log('preselected:', await p.$eval('#choice', (e) => e.value));
    await p.evaluate(() => document.querySelector('#go').scrollIntoView({ block: 'center' })); await sleep(300); await p.screenshot({ path: path.join(DIR, 'form-2-button.png') });
  },
  async menu() { const p = await open(360, 780, '?t=11:20&night=0'); await p.click('#burger'); await sleep(600); await p.screenshot({ path: path.join(DIR, 'menu-360.png') }); },
  async desktop() {
    for (const [name, url] of [['home', ''], ['protocol', 'protocol/'], ['services', 'services/']]) {
      const p = await b.newPage(); await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); } catch (e) {} }); await p.setViewport({ width: 1366, height: 900 });
      await p.goto(BASE + url + '?t=11:20&night=0', { waitUntil: 'networkidle0' }); await wake(p); await p.screenshot({ path: path.join(DIR, `desktop-${name}.png`), fullPage: true }); await p.close();
    }
  },
});
for (const [k, f] of Object.entries(shots)) if (!only || only.some((o) => k === o || (k.startsWith(o) && /^\d+$/.test(k.slice(o.length))))) { try { await f(); } catch (e) { console.log('FAIL', k, e.message); } }
await b.close();
