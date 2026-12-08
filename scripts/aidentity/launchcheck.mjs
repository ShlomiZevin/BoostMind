// Launch-day health check for feiglin-agent-1 / A-Identity / Human Invaders: each page at phone size - final URL, page
// errors, the key element present.  node scripts/aidentity/launchcheck.mjs
import puppeteer from 'file:///C:/workspace/BoostMind/zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
const out = 'C:/workspace/BoostMind/scripts/aidentity/shots/';
const PAGES = [
  ['game (outside link)', 'https://shlomiverse.com/feiglin-games/human-invaders/', () => !!document.querySelector('iframe, canvas')],
  ['game in the verse', 'https://shlomiverse.com/play/feiglin-games-human-invaders', () => !!document.querySelector('iframe, canvas')],
  ['video page', 'https://shlomiverse.com/v/feiglin-agent-1', () => !!document.querySelector('video')],
  ['feiglin page', 'https://shlomiverse.com/c/feiglin', () => document.body.innerText.length > 200],
  ['home', 'https://shlomiverse.com/', () => !!document.querySelector('.aidb')],
  ['party site', 'https://shlomiverse.com/aidentity/', () => !!document.getElementById('aiEnter')],
  ['games list', 'https://shlomiverse.com/games', () => document.body.innerText.includes('Human Invaders')],
];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', ignoreDefaultArgs: ['--hide-scrollbars'] });
for (const [name, url, ok] of PAGES) {
  const p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); } catch (_) {} });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  try { await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); } catch (e) { errs.push('goto: ' + e.message.slice(0, 80)); }
  await new Promise((r) => setTimeout(r, 5000));
  let good = false; try { good = await p.evaluate(ok); } catch (_) {}
  const frames = p.frames().map((f) => f.url()).filter((u) => u && u !== 'about:blank' && !u.startsWith(p.url())).slice(0, 2);
  const slug = name.replace(/\W+/g, '-');
  await p.screenshot({ path: `${out}live-${slug}.png` });
  console.log((good ? 'OK  ' : 'BAD ') + name.padEnd(20), '->', p.url(), frames.length ? 'frames: ' + frames.join(' ') : '', errs.length ? 'ERRORS: ' + JSON.stringify(errs.slice(0, 3)) : '');
  await p.close();
}
await b.close();
