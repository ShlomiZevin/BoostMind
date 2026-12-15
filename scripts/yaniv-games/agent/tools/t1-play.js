// plays הסוכן מבין לבד as a phone: start screen, the whole tutorial by touch, rounds (right, wrong, timeouts), a level card, the end
//   BASE=http://localhost:5333 node scripts/yaniv-games/agent/tools/t1-play.js    (ALL=1 for every phone size)
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const OUT = __dirname + '/../shots/', BASE = process.env.BASE || 'http://localhost:5333';
const sizes = process.env.ALL ? [['se', 320, 568], ['small', 360, 640], ['iphone', 390, 844], ['tall', 412, 915], ['desk', 1280, 800]] : [['iphone', 390, 844], ['se', 320, 568]];
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = [];
  for (const [name, w, h] of sizes) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 800 });
    await ctx.addInitScript(() => { try { localStorage.setItem('t-ignore', '1'); } catch {} });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(BASE + '/yaniv-games/agent/?solo=1'); await p.waitForTimeout(2500);
    await p.screenshot({ path: OUT + name + '-0-start.png' });
    const menu = await p.evaluate(() => [...document.querySelectorAll('#start .kit,#start .badge,#mstrip')].map((e) => { const r = e.getBoundingClientRect(); return { c: e.className || e.id, ok: r.top >= 0 && r.bottom <= innerHeight + 1 && r.height >= 40 }; }));
    await p.tap('#playBtn', { force: true }); await p.waitForTimeout(900);
    for (let i = 0; i < 14; i++) {
      const st = await p.evaluate(() => ({ mode: AGENT.S.mode, want: AGENT.S.tutWant, i: AGENT.tutI }));
      if (st.mode !== 'tut') break;
      if ([0, 1, 2, 4, 5, 7].includes(st.i)) await p.screenshot({ path: OUT + `${name}-1-tut${st.i}.png` });
      if (st.want) {
        if (st.want === 'physio') { // drag the card onto the pro
          const c = await p.locator('#card').boundingBox(), t = await p.locator('.bin[data-f="physio"]').boundingBox();
          await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.down();
          for (let k = 1; k <= 12; k++) { await p.mouse.move(c.x + c.width / 2 + (t.x + t.width / 2 - c.x - c.width / 2) * k / 12, c.y + c.height / 2 + (t.y + t.height / 2 - c.y - c.height / 2) * k / 12); await p.waitForTimeout(25); }
          await p.mouse.up();
        } else await p.tap(`.bin[data-f="${st.want}"]`, { force: true });
        await p.waitForTimeout(1000); continue;
      }
      await p.tap('#pNext', { force: true }); await p.waitForTimeout(500);
    }
    await p.waitForTimeout(600); await p.screenshot({ path: OUT + name + '-2-level1.png' });
    await p.tap('#pNext', { force: true }); await p.waitForTimeout(900);
    await p.screenshot({ path: OUT + name + '-3-play.png' });
    // play level 1 right, by reading the card
    for (let k = 0; k < 30; k++) {
      const s = await p.evaluate(() => ({ mode: AGENT.S.mode, f: AGENT.S.card && AGENT.S.card.field, lvl: AGENT.S.lvl }));
      if (s.mode !== 'play') break;
      if (!s.f) { await p.waitForTimeout(200); continue; }
      if (k === 2) await p.screenshot({ path: OUT + name + '-4-card.png' });
      await p.tap(`.bin[data-f="${s.f}"]`, { force: true }); await p.waitForTimeout(450);
    }
    await p.waitForTimeout(800); await p.screenshot({ path: OUT + name + '-5-level2.png' });
    const afterL1 = await p.evaluate(() => ({ lvl: AGENT.S.lvl, score: AGENT.S.score, lives: AGENT.S.lives }));
    await p.tap('#pNext', { force: true }); await p.waitForTimeout(900);
    // one wrong on purpose, then hands off until it ends
    const f = await p.evaluate(() => AGENT.S.card && AGENT.S.card.field);
    const wrong = await p.evaluate((f) => [...document.querySelectorAll('.bin')].map((b) => b.dataset.f).find((x) => x !== f), f);
    await p.tap(`.bin[data-f="${wrong}"]`, { force: true }); await p.waitForTimeout(400);
    await p.screenshot({ path: OUT + name + '-6-wrong.png' });
    const t0 = Date.now();
    for (let k = 0; k < 80 && await p.evaluate(() => AGENT.S.mode === 'play'); k++) await p.waitForTimeout(500);
    const handsOff = (Date.now() - t0) / 1000;
    await p.waitForTimeout(3200); await p.screenshot({ path: OUT + name + '-7-over.png' });
    const over = await p.evaluate(() => ({ on: document.querySelector('#over').classList.contains('on'), best: AGENT.best(), fits: [...document.querySelectorAll('#over .oagent,#over .obtn,#over .who')].every((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) }));
    report.push({ name, menu: menu.filter((m) => !m.ok), afterL1, handsOffSec: Math.round(handsOff), over, errs });
    await ctx.close();
  }
  console.log(JSON.stringify(report, null, 1));
  await b.close();
})();
