// plays the whole run as a phone: 4 stages x (3 waves + boss) + upgrade picks, new-human cards, gifts, dives, kill beams, the 2nd cycle
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const OUT = __dirname + '/../shots/', BASE = process.env.BASE || 'http://localhost:5321';
const [W, H] = (process.env.SIZE || '390x844').split('x').map(Number);
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('t-ignore', '1'); localStorage.setItem('shlomiverse:human-invaders:tut', '1'); } catch {} });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + '/feiglin-games/human-invaders/?solo=1'); await p.waitForTimeout(1500);
  const tag = `s${W}`;
  const cardOn = () => p.evaluate(() => document.getElementById('card').classList.contains('on'));
  const shot = (n) => p.screenshot({ path: OUT + tag + '-' + n + '.png' });
  const next = async () => { if (await p.isVisible('#cNext')) await p.tap('#cNext', { force: true }); await p.waitForTimeout(350); };
  await p.tap('#playBtn', { force: true }); await p.waitForTimeout(900);
  const log = [];
  for (let stage = 0; stage < 4; stage++) {
    await shot(`st${stage + 1}-0-card`); await next(); // stage card
    for (let w = 0; w < 3; w++) {
      let k = 0; while (await cardOn() && k++ < 4) { if (stage >= 1 && w === 2 && k === 1) await shot(`st${stage + 1}-w3-newhuman`); await next(); }
      await p.waitForTimeout(stage >= 2 ? 3500 : 2000);
      if (w === 1) { await p.evaluate(() => { AGENTS.give('gpu'); AGENTS.give('multi'); AGENTS.give('ctx'); }); await p.waitForTimeout(900); await shot(`st${stage + 1}-w2-play`); }
      const st = await p.evaluate(() => ({ mode: AGENTS.G.mode, n: AGENTS.humans.filter((h) => h.alive).length, dives: AGENTS.humans.filter((h) => h.alive && h.dive).length, lives: AGENTS.G.lives }));
      log.push(`stage ${stage + 1} wave ${w + 1}: mode=${st.mode} humans=${st.n} diving=${st.dives} lives=${st.lives}`);
      await p.evaluate(() => { AGENTS.G.lives = 9; AGENTS.killAll(); }); await p.waitForTimeout(2900);
    }
    // boss
    let k = 0; while (await cardOn() && k++ < 3) { if (k === 1) await shot(`st${stage + 1}-boss-card`); await next(); }
    await p.waitForTimeout(4500); await shot(`st${stage + 1}-boss-fight`);
    const bs = await p.evaluate(() => AGENTS.boss && { hp: AGENTS.boss.hp, max: AGENTS.boss.max, k: AGENTS.boss.k });
    log.push(`stage ${stage + 1} boss: ${JSON.stringify(bs)}`);
    await p.evaluate(() => { AGENTS.G.lives = 9; AGENTS.hurtBoss(9999); }); await p.waitForTimeout(2800);
    await shot(`st${stage + 1}-upgrade`);
    const perks = await p.$$eval('.perk', (a) => a.map((e) => e.querySelector('b').textContent));
    log.push(`stage ${stage + 1} upgrade choices: ${perks.join(' / ')}`);
    await p.tap('.perk', { force: true }); await p.waitForTimeout(600);
  }
  // after stage 4: the cycle card
  await shot('cycle-card'); const cyc = await p.evaluate(() => document.getElementById('cHead').textContent); log.push('after 4 bosses: ' + cyc);
  await next(); await next(); await p.waitForTimeout(1500); await shot('cycle2');
  log.push('cycle=' + await p.evaluate(() => AGENTS.G.cycle) + ' perks=' + JSON.stringify(await p.evaluate(() => AGENTS.G.perks)));
  console.log(log.join('\n')); console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no errors');
  await b.close();
})();
