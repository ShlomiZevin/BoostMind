// sharp gameplay screenshots for the stories / video (phone 390x844 @3x)
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await p.addInitScript(() => { localStorage.setItem('t-ignore', '1'); localStorage.setItem('shlomiverse:agent:tut', '1'); });
  await p.goto('http://localhost:5333/yaniv-games/agent/?solo=1'); await p.waitForTimeout(2000);
  await p.screenshot({ path: __dirname + '/shots/menu.png' });
  await p.click('#playBtn', { force: true }); await p.waitForTimeout(800);
  if (await p.evaluate(() => AGENT.S.mode === 'panel')) await p.click('#pNext', { force: true });
  for (let k = 0; k < 40; k++) {
    await p.waitForTimeout(1300);
    await p.screenshot({ path: __dirname + `/shots/g${String(k).padStart(2, '0')}.png` });
    const s = await p.evaluate(() => ({ mode: AGENT.S.mode, f: AGENT.S.card && AGENT.S.card.field, lvl: AGENT.S.lvl }));
    if (s.mode === 'panel') { await p.click('#pNext', { force: true }); continue; }
    if (s.mode === 'play' && s.f) await p.evaluate((f) => { const ok = Math.random() > 0.15; const fs = [...document.querySelectorAll('.bin')].map((b) => b.dataset.f); const g = ok ? f : fs.find((x) => x !== f); AGENT.send(g, document.querySelector(`.bin[data-f="${g}"]`)); }, s.f);
  }
  await b.close();
})();
