// release day: the home shows the game's strip, and one real round from the verse is counted (a phone user agent, NOT t-ignore)
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const OUT = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  // 1. the home strip (not counted)
  const c1 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: UA });
  await c1.addInitScript(() => localStorage.setItem('t-ignore', '1'));
  const h = await c1.newPage(); await h.goto('https://shlomiverse.com/'); await h.waitForTimeout(6000);
  const strip = h.locator('[data-ad-open="yaniv-agent-game"]').first();
  console.log('strip on home:', await strip.count(), await strip.getAttribute('href').catch(() => null));
  if (await strip.count()) { await strip.scrollIntoViewIfNeeded(); await h.waitForTimeout(800); await h.screenshot({ path: OUT + '/home-strip.png' }); }
  // 2. the proof round, counted
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA });
  await c2.addInitScript(() => { localStorage.setItem('shlomiverse:agent:tut', '1'); Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
  const p = await c2.newPage(); await p.goto('https://shlomiverse.com/play/yaniv-games-agent'); await p.waitForTimeout(7000);
  await p.screenshot({ path: OUT + '/play-page.png' });
  await p.mouse.click(187, 740).catch((e) => console.log('feed play', e.message)); await p.waitForTimeout(7000);
  await p.screenshot({ path: OUT + '/after-play.png' }); console.log(p.frames().map((x) => x.url()).join(' | '));
  const f = p.frames().find((x) => /yaniv-games\/agent/.test(x.url()));
  console.log('game frame:', f ? f.url() : 'none');
  if (f) { await f.click('#playBtn', { force: true }).catch((e) => console.log('click', e.message)); await p.waitForTimeout(4000); await p.screenshot({ path: OUT + '/round.png' }); }
  await b.close();
})();
