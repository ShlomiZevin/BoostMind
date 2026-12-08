// Tap "לשחק" on Human Invaders in the verse and check the game frame loads and draws.
import puppeteer from 'file:///C:/workspace/BoostMind/zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', ignoreDefaultArgs: ['--hide-scrollbars'] });
const p = await b.newPage(); const errs = [];
p.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); } catch (_) {} });
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto('https://shlomiverse.com/feiglin-games/human-invaders/', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 4000));
const clicked = await p.evaluate(() => { const b = [...document.querySelectorAll('button, a')].find((x) => /לשחק/.test(x.textContent) && x.offsetParent); if (b) { b.click(); return b.textContent.trim(); } return null; });
await new Promise((r) => setTimeout(r, 7000));
const fr = p.frames().map((f) => f.url()).filter((u) => /human-invaders/.test(u));
let inner = null;
const f = p.frames().find((x) => /feiglin-games\/human-invaders/.test(x.url()));
if (f) inner = await f.evaluate(() => ({ canvas: !!document.querySelector('canvas'), text: document.body.innerText.slice(0, 120) })).catch((e) => 'err ' + e.message);
await p.screenshot({ path: 'C:/workspace/BoostMind/scripts/aidentity/shots/play.png' });
console.log('clicked', clicked, '| url', p.url(), '| game frames', fr, '| inner', JSON.stringify(inner), '| errors', JSON.stringify(errs));
await b.close();
