// Every line of the home's A-Identity strip fits whole, at phone widths (both the one-button and the two-button state).
//   node scripts/aidentity/bandfit.mjs <url>
import puppeteer from 'file:///C:/workspace/BoostMind/zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
const url = process.argv[2] || 'https://shlomiverse.com/';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', ignoreDefaultArgs: ['--hide-scrollbars'] });
let bad = 0;
for (const w of [430, 390, 375, 360, 320]) {
  const p = await b.newPage();
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); } catch (_) {} });
  await p.setViewport({ width: w, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 3500));
  const measure = () => p.evaluate(() => [...document.querySelectorAll('.aidb-flip > span, .aidb-brand')].map((s) => ({ t: s.textContent.trim(), sw: s.scrollWidth, cw: s.clientWidth, f: getComputedStyle(s).fontSize })));
  const one = await measure();
  // the two-button state (once the video is on the verse)
  await p.evaluate(() => { const g = document.querySelector('.aidb-go'); if (!g) return; g.classList.remove('one'); g.innerHTML = '<a class="aidb-b v" href="#">לצפייה</a><a class="aidb-b s" href="#">לאתר התנועה</a>'; dispatchEvent(new Event('resize')); });
  await new Promise((r) => setTimeout(r, 400));
  const two = await measure();
  for (const [k, m] of [['one', one], ['two', two]]) for (const x of m) if (x.sw > x.cw + 1) { bad++; console.log('CUT', w, k, x); }
  console.log(w, 'one', one.map((x) => x.f).join(','), 'two', two.map((x) => x.f).join(','));
  await p.close();
}
await b.close();
console.log(bad ? `${bad} cut` : 'every line whole');
