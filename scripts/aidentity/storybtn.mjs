// Open Feiglin's stories, go to the newest (the game), tap its button: the story must close and the game must show.
import puppeteer from 'file:///C:/workspace/BoostMind/zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', ignoreDefaultArgs: ['--hide-scrollbars'] });
const p = await b.newPage(); const errs = [];
p.on('pageerror', (e) => errs.push(e.message.slice(0, 100)));
await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); } catch (_) {} });
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto('https://shlomiverse.com/story/feiglin', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 4000));
let label = null;
for (let i = 0; i < 6 && label !== 'לשחק עכשיו'; i++) {
  label = await p.evaluate(() => { const a = [...document.querySelectorAll('a, button')].find((x) => x.offsetParent && /לשחק עכשיו|לצפייה בנאום|למבחן הזהות/.test(x.textContent)); return a ? a.textContent.trim() : null; });
  if (label !== 'לשחק עכשיו') { await p.mouse.click(40, 420); await new Promise((r) => setTimeout(r, 1500)); }
}
await p.evaluate(() => { const a = [...document.querySelectorAll('a, button')].find((x) => x.offsetParent && /לשחק עכשיו/.test(x.textContent)); a && a.click(); });
await new Promise((r) => setTimeout(r, 6000));
const gameFrame = p.frames().some((f) => /feiglin-games\/human-invaders/.test(f.url()));
const storyOpen = await p.evaluate(() => !!document.querySelector('[class*=story][class*=open], .st-view.on, .sv.on'));
await p.screenshot({ path: 'C:/workspace/BoostMind/scripts/aidentity/shots/storybtn.png' });
console.log('label', label, '| url', p.url(), '| game frame', gameFrame, '| story still open?', storyOpen, '| errors', JSON.stringify(errs));
await b.close();
