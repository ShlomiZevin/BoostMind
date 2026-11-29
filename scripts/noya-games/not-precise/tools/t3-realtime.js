// Three bots in the real page, real clock, real pointer drags / taps / swipes (no fast-forward). node t3-realtime.js [rounds]
const path = require('path'), os = require('os'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(os.homedir(), 'plaxzy-creator/node_modules/playwright-core'));
const PUB = path.join(__dirname, '../../../../public'), N = +process.argv[2] || 3;
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png' };
const BOTS = { careless: [.5, 1.1, 80], normal: [.7, 1.5, 30], careful: [.5, 1.1, 4] };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(PUB, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const br = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const one = async (name, k) => {
    const [a, b, noise] = BOTS[name], ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await ctx.addInitScript(() => { localStorage.setItem('t-ignore', '1'); localStorage.setItem('shlomiverse:not-precise:seen', '1'); });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(`http://localhost:${srv.address().port}/noya-games/not-precise/?solo=1`); await p.waitForFunction(() => window.NOTPRECISE && NOTPRECISE.mode === 'menu');
    await p.evaluate(() => { let n = 0, t0 = 0, worst = 0, last = 0; const f = (t) => { if (last) { n++; worst = Math.max(worst, t - last); } else t0 = t; last = t; window.__fps = [n / ((t - t0) / 1000), worst]; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await p.evaluate((seed) => { Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', { configurable: true, get() { return () => 'bot-' + seed; } }); }, name + k);
    const t0 = Date.now(); await p.locator('#play').click({ force: true }); let first = 0, seen = -1;
    while (Date.now() - t0 < 1200000) {
      const s = await p.evaluate((noise) => {
        const A = NOTPRECISE, G = A.G; if (A.mode === 'over' || A.mode === 'end') return { over: 1 }; if (A.mode !== 'play' || !G.cur) return { n: -1, lines: G ? G.lines : 0 };
        const E = NPEngine, holes = (g) => { let h = 0; for (let i = 0; i < E.W; i++) { let t = 0; for (let j = 0; j < E.H; j++) { if (g[j][i]) t = 1; else if (t) h++; } } return h; }, g0 = G.grid(); let best = null;
        for (const f of [0, 1]) { const a = G.cur.s[f].a, c = E.cellsOf(a); for (let x = 0; x + a[0].length <= E.W; x++) { if (!G.fits(a, x, 0, g0)) continue; let y = 0; while (G.fits(a, x, y + 1, g0)) y++; const q = g0.map((l) => l.map(Boolean)); c.forEach(([i, j]) => { q[y + j][x + i] = true; }); let ks = 0; q.forEach((l, yy) => { if (l.every(Boolean)) ks = Math.max(ks, new Set([...g0[yy].filter(Boolean).filter((z) => z.t).map((z) => z.k), G.cur.s[f].k]).size); }); const left = q.filter((l) => !l.every(Boolean)), cl = E.H - left.length; while (left.length < E.H) left.unshift(Array(E.W).fill(false)); let agg = 0, bump = 0, prev = null; for (let i = 0; i < E.W; i++) { const t = left.findIndex((l) => l[i]), h = t < 0 ? 0 : E.H - t; agg += h; if (prev !== null) bump += Math.abs(h - prev); prev = h; } const sc = cl * 7.6 - agg * 5.1 - holes(left) * 8 - bump * 1.8 + (noise < 60 ? ks * 4 : 0) + (Math.random() - .5) * noise; if (!best || sc > best.sc) best = { sc, x, f, w: holes(left) > holes(g0) }; } }
        return best && { n: G.n, x: G.x, f: G.cur.f, ...best, f2: best.f, curf: G.cur.f, curx: G.x, y: G.y, lines: G.lines, throws: G.throws, geo: A.geo };
      }, noise);
      if (!s) { await p.waitForTimeout(60); continue; } if (s.over) break; if (s.lines && !first) first = Date.now() - t0;
      if (s.n < 0 || s.n === seen) { await p.waitForTimeout(40); continue; } seen = s.n; await p.waitForTimeout((a + Math.random() * (b - a)) * 1000);
      if (await p.evaluate((n) => NOTPRECISE.mode !== 'play' || NOTPRECISE.G.n !== n, s.n)) continue;
      if (noise < 60 && s.w && s.throws) { await p.locator('#toss').click({ force: true }); await p.waitForTimeout(120); continue; }
      const C = s.geo.C, px = (x) => s.geo.BX + (x + .5) * C, Y = s.geo.BY + C * 4; if (s.f2 !== s.curf) { await p.mouse.click(px(3), Y); await p.waitForTimeout(90); }
      const nowx = await p.evaluate(() => NOTPRECISE.G.x), d = s.sc !== undefined ? s.x - nowx : 0; if (d) { await p.mouse.move(195, Y); await p.mouse.down(); for (let i = 1; i <= 5; i++) { await p.mouse.move(195 + d * C * .95 * i / 5, Y); await p.waitForTimeout(18); } await p.mouse.up(); await p.waitForTimeout(40); }
      if (await p.evaluate((n) => NOTPRECISE.mode === 'play' && NOTPRECISE.G.n === n, s.n)) { await p.mouse.move(195, Y); await p.mouse.down(); for (let i = 1; i <= 4; i++) { await p.mouse.move(195, Y + 18 * i); await p.waitForTimeout(8); } await p.mouse.up(); }
      await p.waitForTimeout(40);
    }
    const t = (Date.now() - t0) / 1000, r = await p.evaluate(() => ({ n: NOTPRECISE.G.n, lines: NOTPRECISE.G.lines, full: NOTPRECISE.G.full, score: NOTPRECISE.G.score, fps: window.__fps })); console.log(`${name} #${k}: ${t.toFixed(0)} s, ${r.n} notes, ${r.lines} lines (${r.full} whole), score ${r.score}, first line at ${(first / 1000).toFixed(1)} s, ${r.fps[0].toFixed(0)} fps (worst frame ${r.fps[1].toFixed(0)} ms)${errs.length ? ' ERRORS ' + errs : ''}`); await ctx.close(); return t;
  };
  for (const name in BOTS) { const OFF = +process.argv[3] || 0, T = []; for (let i = 0; i < N; i += 5) T.push(...await Promise.all(Array.from({ length: Math.min(5, N - i) }, (_, k) => one(name, OFF + i + k)))); console.log(`  ${name}: median ${T.sort((x, y) => x - y)[N >> 1].toFixed(0)} s`); }
  await br.close(); srv.close();
})();
