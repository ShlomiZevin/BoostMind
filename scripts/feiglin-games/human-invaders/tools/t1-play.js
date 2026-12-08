// plays human-invaders as a phone: start screen, the whole tutorial by touch, waves, a wave card, game over - on several phone sizes
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const OUT = __dirname + '/../shots/', BASE = process.env.BASE || 'http://localhost:5321';
const sizes = process.env.ALL ? [['se', 320, 568], ['small', 360, 640], ['iphone', 390, 844], ['tall', 412, 915], ['desk', 1280, 800]] : [['iphone', 390, 844], ['se', 320, 568]];
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  for (const [name, w, h] of sizes) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 800 });
    await ctx.addInitScript(() => { try { localStorage.setItem('t-ignore', '1'); } catch {} });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + '/feiglin-games/human-invaders/?solo=1'); await p.waitForTimeout(1800);
    await p.screenshot({ path: OUT + name + '-0-start.png' });
    const menuOk = await p.evaluate(() => [...document.querySelectorAll('#start .kit,#start .badge')].map((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height >= 40; }).every(Boolean));
    await p.tap('#playBtn', { force: true }); await p.waitForTimeout(700);
    // tutorial
    let steps = 0;
    for (let i = 0; i < 14; i++) {
      const st = await p.evaluate(() => ({ on: AGENTS.tut.on, wait: AGENTS.tut.wait, mode: AGENTS.G.mode }));
      if (!st.on) break; steps++;
      if (i === 3) await p.screenshot({ path: OUT + name + '-1-tut-move.png' });
      if (st.wait === 'move') { await p.mouse.move(w / 2, h * .8); await p.mouse.down(); for (let k = 0; k < 10; k++) { await p.mouse.move(w / 2 - k * 12, h * .8); await p.waitForTimeout(30); } await p.mouse.up(); await p.waitForTimeout(800); continue; }
      if (st.wait === 'kill') { for (let k = 0; k < 40 && await p.evaluate(() => AGENTS.tut.wait === 'kill'); k++) await p.waitForTimeout(500); await p.waitForTimeout(800); continue; }
      if (i === 1) await p.screenshot({ path: OUT + name + '-1-tut-goal.png' });
      if (!await p.isVisible('#cNext')) { await p.waitForTimeout(700); continue; }
      await p.tap('#cNext', { force: true }); await p.waitForTimeout(400);
    }
    await p.waitForTimeout(1500); await p.screenshot({ path: OUT + name + '-2-wave1.png' });
    await p.evaluate(() => AGENTS.killAll()); await p.waitForTimeout(3600);
    await p.screenshot({ path: OUT + name + '-3-newhuman.png' });
    await p.tap('#cNext', { force: true }); await p.waitForTimeout(5000);
    await p.screenshot({ path: OUT + name + '-4-wave2.png' });
    await p.evaluate(() => { const sh = AGENTS.shields[0]; for (let k = 0; k < 5; k++) AGENTS.shots.push({ t: 'plug', x: sh.x, y: sh.y - 40 - k * 30, vy: 400, rot: 0 }); });
    await p.waitForTimeout(700); await p.screenshot({ path: OUT + name + '-4b-shield.png' });
    // lose: drop the formation onto the agents
    await p.evaluate(() => { AGENTS.G.lives = 1; }); await p.evaluate(() => { const S = AGENTS.G.ship; AGENTS.shots.push({ t: 'off', x: S.x, y: S.y - 30, vy: 200, rot: 0 }); });
    await p.waitForTimeout(3200); await p.screenshot({ path: OUT + name + '-5-over.png' });
    const over = await p.evaluate(() => document.getElementById('over').classList.contains('on'));
    console.log(name, w + 'x' + h, '| menu fits:', menuOk, '| tutorial steps:', steps, '| game over:', over, '| score', await p.evaluate(() => AGENTS.G.score), errs.length ? 'ERR ' + errs.join(' / ') : '');
    await ctx.close();
  }
  await b.close();
})();
