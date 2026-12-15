// the boards of messages 1..60: size, the new trade on it, every trade has cards and a picture; plays 12 messages by a perfect bot
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const BASE = process.env.BASE || 'http://localhost:5333';
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('t-ignore', '1'); localStorage.setItem('shlomiverse:agent:tut', '1'); });
  await p.goto(BASE + '/yaniv-games/agent/?solo=1'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const out = []; for (let l = 1; l <= 60; l++) { const f = AGENT.levelFields(l); out.push([l, f.length, AGENT.freshOf(l)[0] || '', f.every((x) => CARDS[x] && CARDS[x].length >= 4)]); } return out; });
  const imgs = await p.evaluate(async () => { const bad = []; for (const k of Object.keys(FIELDS)) { const ok = await new Promise((res) => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = 'assets/pros/' + k + '.webp?v=1'; }); if (!ok) bad.push(k); } return bad; });
  console.log('boards', r.filter((x) => !x[3] || x[1] < 2 || x[1] > 5).length ? r : 'all ok', '| new trades by message:', r.map((x) => x[2]).filter(Boolean).length, '| missing pictures:', imgs);
  await p.click('#playBtn', { force: true }); await p.waitForTimeout(600);
  let lvl = 1;
  for (let k = 0; k < 600 && lvl <= 12; k++) {
    const s = await p.evaluate(() => ({ mode: AGENT.S.mode, f: AGENT.S.card && AGENT.S.card.field, lvl: AGENT.S.lvl }));
    lvl = s.lvl;
    if (s.mode === 'panel') { await p.click('#pNext', { force: true }); await p.waitForTimeout(300); continue; }
    if (s.mode === 'play' && s.f) { await p.evaluate((f) => AGENT.send(f), s.f); }
    await p.waitForTimeout(420);
    if (k % 60 === 0 && lvl >= 6) await p.screenshot({ path: __dirname + `/../shots/lvl${lvl}.png` });
  }
  console.log('reached message', lvl, 'score', await p.evaluate(() => AGENT.S.score), 'errors', errs);
  await b.close();
})();
