// the promo recording: the real game, played by a bot, filmed in real time (CDP screenshots as fast as they come,
// each stamped with its time) + a log of every sound it played. Then frames.py makes a steady 30 fps video.
//   node record.js [seconds]   -> rec/f*.jpg + rec/times.json + rec/sounds.json
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const fs = require('fs'), path = require('path');
const SECS = +(process.argv[2] || 16);
const OUT = path.join(__dirname, 'rec'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  await p.addInitScript(() => { localStorage.setItem('t-ignore', '1'); localStorage.setItem('shlomiverse:agent:tut', '1'); window.__sndLog = []; });
  await p.goto('http://localhost:5333/yaniv-games/agent/?solo=1', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  // a finger ring on every tap
  await p.evaluate(() => {
    const fin = document.createElement('div');
    fin.style.cssText = 'position:fixed;z-index:99;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:5px solid #fff;background:rgba(37,211,102,.45);pointer-events:none;opacity:0;transition:opacity .45s,transform .45s';
    document.documentElement.appendChild(fin);
    window.__tap = (el) => { const r = el.getBoundingClientRect(); fin.style.transition = 'none'; fin.style.left = (r.left + r.width / 2) + 'px'; fin.style.top = (r.top + r.height / 2) + 'px'; fin.style.opacity = '1'; fin.style.transform = 'scale(.7)'; void fin.offsetWidth; fin.style.transition = 'opacity .45s,transform .45s'; fin.style.opacity = '0'; fin.style.transform = 'scale(1.3)'; };
  });
  await p.click('#playBtn', { force: true }); await p.waitForTimeout(700);
  if (await p.evaluate(() => AGENT.S.mode === 'panel')) await p.click('#pNext', { force: true });
  const t0 = await p.evaluate(() => performance.now());
  const cdp = await ctx.newCDPSession(p);
  const times = []; let i = 0, stop = false, wrongDone = false, next = 1.4;
  // the screencast pushes every frame the page draws, with its own timestamp
  cdp.on('Page.screencastFrame', (f) => {
    if (!stop) { fs.writeFileSync(path.join(OUT, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(f.data, 'base64')); times.push(f.metadata.timestamp); i++; }
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  const wall0 = await p.evaluate(() => Date.now() / 1000 - performance.now() / 1000);   // performance.now -> epoch seconds
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
  const shoot = Promise.resolve();
  const start = Date.now();
  while ((Date.now() - start) / 1000 < SECS) {
    await p.waitForTimeout(100);
    const el = (Date.now() - start) / 1000; if (el < next) continue;
    const s = await p.evaluate(() => ({ mode: AGENT.S.mode, f: AGENT.S.card && AGENT.S.card.field, busy: AGENT.S.busy }));
    if (s.mode === 'panel') { await p.click('#pNext', { force: true }); next = el + 1.6; continue; }
    if (s.mode !== 'play' || !s.f || s.busy) continue;
    // one wrong answer around 6 s (Yaniv yells), the rest right; Tamir to the bin
    let g = s.f;
    if (!wrongDone && el > 6 && s.f !== 'tamir') { g = await p.evaluate((f) => [...document.querySelectorAll('.bin')].map((b) => b.dataset.f).find((x) => x !== f && x !== 'tamir'), s.f); wrongDone = true; }
    await p.evaluate((g) => { const bin = document.querySelector(`.bin[data-f="${g}"]`); __tap(bin); AGENT.send(g, bin); }, g);
    next = el + 1.25 + Math.random() * 0.4;
  }
  stop = true; await cdp.send('Page.stopScreencast');
  const snd = await p.evaluate((t0) => __sndLog.filter((s) => s[0] >= t0 - 200).map(([t, n, v]) => [(t - t0) / 1000, n, v]), t0);
  fs.writeFileSync(path.join(OUT, 'times.json'), JSON.stringify(times.map((t) => t - wall0 - t0 / 1000))); fs.writeFileSync(path.join(OUT, 'sounds.json'), JSON.stringify(snd));
  console.log('frames', i, 'fps', (i / SECS).toFixed(1), 'sounds', snd.length);
  await b.close();
})();
