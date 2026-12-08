// The home's hero band (the A-Identity strip, aidpanel.js) at phone sizes - a screenshot of the top of the home.
//   node scripts/aidentity/band.mjs <url>
import puppeteer from 'file:///C:/workspace/BoostMind/zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
const url = process.argv[2] || 'https://shlomiverse.com/';
const out = 'C:/workspace/BoostMind/scripts/aidentity/shots/';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', ignoreDefaultArgs: ['--hide-scrollbars'] });
for (const w of [390, 360]) {
  const p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); } catch (_) {} });
  await p.setViewport({ width: w, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 4000));
  const box = await p.evaluate(() => { const e = document.querySelector('.aidb'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { y: r.y, h: r.height, w: r.width, sw: document.documentElement.scrollWidth }; });
  if (process.argv[3] === 'two') await p.evaluate(() => { const g = document.querySelector('.aidb-go'); g.classList.remove('one'); g.innerHTML = '<a class="aidb-b v" href="#"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>לצפייה</a><a class="aidb-b s" href="#">לאתר התנועה</a>'; });
  await new Promise((r) => setTimeout(r, 800));
  await p.screenshot({ path: `${out}band-${w}.png` });
  console.log(w, JSON.stringify(box), 'errors', JSON.stringify(errs.slice(0, 3)));
  await p.close();
}
await b.close();
