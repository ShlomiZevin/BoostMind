// The round trip inside the verse's real frame, on a local copy: app -> game -> save -> back; feed -> game -> back.
// The wiki's list gets the game only inside this test. Every write to the outside (functions, t.js) is cut. node t7-verse.js
const path = require('path'), os = require('os'), http = require('http'), fs = require('fs');
const { chromium, webkit } = require(path.join(os.homedir(), 'plaxzy-creator/node_modules/playwright-core'));
const PUB = path.join(__dirname, '../../../../public'), SH = path.join(__dirname, '../shots'); fs.mkdirSync(SH, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png', css: 'text/css', jpg: 'image/jpeg' };
const ID = 'noya-games-not-precise', GJ = JSON.parse(fs.readFileSync(path.join(PUB, 'noya-games/not-precise/game.json'), 'utf8'));
(async () => {
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]), f = path.join(PUB, u);
    if (/^\/(play\/.*|games|c\/.*|videos)?$/.test(u)) f = path.join(PUB, 'wiki/index.html'); else if (f.endsWith(path.sep)) f += 'index.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' });
    if (/wiki\.json$/.test(f)) { const w = JSON.parse(fs.readFileSync(f, 'utf8')); w.games = [{ id: ID, url: '/noya-games/not-precise/', title: GJ.title, tagline: GJ.tagline, img: '/noya-games/not-precise/cover.jpg', chars: [], site: 'noya-games', date: GJ.date, record: GJ.record }, ...w.games.filter((g) => g.id !== ID)]; return r.end(JSON.stringify(w)); }
    fs.createReadStream(f).pipe(r);
  }).listen(0);
  const base = `http://localhost:${srv.address().port}`, bad = []; const ok = (c, m) => { console.log(c ? '  ok  ' : '  FAIL', m); if (!c) bad.push(m); };
  for (const [name, type, w, h] of [['wk390', webkit, 390, 844], ['wk360', webkit, 360, 640], ['ch390', chromium, 390, 844], ['wkDesk', webkit, 1280, 720], ['wkShort', webkit, 1024, 560]]) {
    console.log(name, w, h); const br = await type.launch(type === chromium ? { executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' } : {}), phone = w < 760;
    const mk = async () => { const c = await br.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, deviceScaleFactor: 2, locale: 'he-IL' }); await c.addInitScript(() => { try { localStorage.setItem('t-ignore', '1'); localStorage.setItem('ck-seen', '1'); localStorage.setItem('shlomiverse:not-precise:seen', '1'); } catch (e) {} }); await c.route(/cloudfunctions\.net|run\.app/, (r) => r.abort()); return c; };
    let c = await mk(), p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const game = async () => { for (let i = 0; i < 100; i++) { const f = p.frames().find((q) => q.url().includes("/noya-games/not-precise/")); if (f && await f.evaluate(() => !!(window.NOTPRECISE && NOTPRECISE.mode === 'menu')).catch(() => false)) return f; await p.waitForTimeout(200); } throw new Error(name + ' the game did not open at ' + p.url()); };
    const shot = (t) => p.screenshot({ path: path.join(SH, `t7-${name}-${t}.png`) });
    // the slide's own play button on a phone; a page that went straight in needs nothing
    const enter = async () => { if (phone) { await p.waitForSelector(`[data-gf-play="${ID}"]`, { timeout: 20000 }); await p.waitForTimeout(800); await p.locator(`[data-gf-play="${ID}"]`).click(); } return game(); };
    const back = (f) => f.evaluate(() => { const b = document.getElementById('back'); return [b.textContent.trim(), b.hasAttribute('data-verse-back'), b.getAttribute('href')]; });
    const app = async () => { await p.waitForFunction(() => window.NOYAAPP && NOYAAPP.ready, null, { timeout: 20000 }); await p.waitForTimeout(300); };
    const fromApp = async () => { await p.goto(base + '/hanoya/app/'); await app(); await p.locator('#go').click(); await p.waitForURL(/\/(play|games)/); return enter(); };
    const step = async (what, fn) => { try { await fn(); } catch (e) { ok(false, name + ' ' + what + ': ' + e.message.split('\n')[0]); await shot('fail').catch(() => {}); } };
    await step('app -> game -> save -> back', async () => {
      const f = await fromApp(); let b = await back(f); ok(b[0] === 'אני היום' && !b[1] && b[2] === '/hanoya/app/', name + ' from the app: ' + b); await shot('1start');
      ok(await f.evaluate(() => sessionStorage.getItem('hanoya:from')) === null, name + ' the mark is used up');
      ok(await f.evaluate(() => VerseGame.inVerse), name + ' it is inside the verse');
      await f.evaluate(() => { document.getElementById('play').click(); }); await p.waitForTimeout(400);
      await f.evaluate(() => { NOTPRECISE.manual = true; let n = 0; while (NOTPRECISE.G.x < 3 && NOTPRECISE.shift(1)); NOTPRECISE.slam(); while (!NOTPRECISE.G.over && n++ < 9000) { NOTPRECISE.step(.03); if (NOTPRECISE.mode === 'play' && n % 9 === 0) NOTPRECISE.slam(); } let k = 0; while (NOTPRECISE.mode !== 'end' && k++ < 400) NOTPRECISE.step(.03); NOTPRECISE.manual = false; }); await p.waitForTimeout(1500); await shot('2end');
      const fit = await f.evaluate(() => [innerWidth, innerHeight, ...[...document.querySelectorAll('#end button, #end a')].filter((b) => b.offsetParent !== null).map((b) => { const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { t: b.textContent.trim(), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), on: !!t && (t === b || b.contains(t)), cut: b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1, off: r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || r.top < 0 }; })]);
      console.log('   end screen', JSON.stringify(fit)); ok(fit.slice(2).length >= 3 && fit.slice(2).every((b) => b.on && !b.off && !b.cut && b.h >= 34), name + ' every end button is whole and can be pressed');
      // the longest sentences there are stay on the page and off the score line
      const long = await f.evaluate(() => { const q = document.getElementById('endtxt'), was = q.textContent, out = []; for (const t of ['הקופאית שאלה אם יש לי כרטיס מועדון. בפעם הראשונה הרגשתי שהמחויבות שלי לעצמי גדולה מהמחויבות שלי לגרסה שתכננתי להיות. ציטטתי את זה לעצמי פעמיים. איזו תובנה, ככה, באמצע היום.', was]) { q.textContent = t; dispatchEvent(new Event('resize')); const a = q.getBoundingClientRect(), s = document.querySelector('#end .sig').getBoundingClientRect(), c = document.querySelector('#count').getBoundingClientRect(), x = document.querySelector('#end .tx').getBoundingClientRect(); out.push([t.length, parseFloat(getComputedStyle(q).fontSize), a.top >= x.top - 1 && a.top >= 0 && s.bottom <= c.top + 1 && x.bottom <= c.top + 4]); } return out; }); console.log('   sentences', JSON.stringify(long)); ok(long.every((l) => l[1] >= 13.5 && l[2]), name + ' the longest sentence fits above the score');
      const over = await p.evaluate(() => !!document.querySelector('.vx-sheet')); console.log('   a verse sheet over the end screen:', over);
      if (over) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
      const said = await f.locator('#endtxt').textContent(); await f.locator('#save').click({ timeout: 6000 }); await p.waitForTimeout(250); await shot('3layer');
      if (await f.locator('.nl button').count()) { const l = await f.evaluate(() => [...document.querySelectorAll('.nl button')].every((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })); ok(l, name + ' the layer fits the frame'); await f.locator('.nl button').first().click(); }
      await p.waitForTimeout(200); await f.locator('#menu3').click(); await p.waitForTimeout(300); await f.locator('#back').click(); await p.waitForURL(/\/hanoya\/app\//, { timeout: 8000 }); await app();
      ok(await p.locator('#home').isVisible(), name + ' back in the app, on the first tab'); await p.locator('nav button').nth(3).click(); await p.waitForTimeout(300); ok(!!said && (await p.locator('#insights').textContent()).includes(said), name + ' the insight is there'); await shot('4back');
    });
    await step('reload in place keeps it', async () => { await c.close(); c = await mk(); p = await c.newPage(); let f = await fromApp(); await f.evaluate(() => location.replace(location.href)); await p.waitForTimeout(1200); f = await game(); ok((await back(f))[0] === 'אני היום', name + ' a round reloaded by the verse keeps the way back'); });
    await step('left from the app, then the feed', async () => { await p.evaluate(() => localStorage.removeItem('verse-free'));
      if (!phone) { await p.evaluate(() => document.querySelector('[data-close]').click()); await p.waitForTimeout(800); await p.evaluate((id) => nav('/play/' + id), ID); await p.waitForTimeout(800); }
      else { await p.evaluate(() => history.back()); await p.waitForTimeout(1200); await p.locator(`[data-gf-play="${ID}"]`).click(); }
      const n = p.frames().find((q) => q.url().includes("/noya-games/not-precise/")); if (!n && await p.locator('[data-gate]').count()) { console.log('   (signed out: the sign-in gate stands here)'); return; }
      const f = await game(); ok((await back(f))[0].includes('חזרה למשחקים'), name + ' opened again from the feed: the games button'); });
    await step('feed -> game -> back', async () => {
      await c.close(); c = await mk(); p = await c.newPage(); await p.goto(base + '/hanoya/app/'); await app(); await p.goto(base + '/games?at=' + ID); let f;
      if (phone) f = await enter(); else { await p.waitForFunction(() => window.nav && document.querySelector('#app').innerHTML); await p.waitForTimeout(800); await p.evaluate((id) => nav('/play/' + id), ID); f = await game(); }
      const b = await back(f); ok(b[0].includes('חזרה למשחקים') && b[1], name + ' from the feed, after the app was open: ' + b[0]); await shot('5feed'); await f.locator('#back').click(); await p.waitForURL(/\/games/, { timeout: 8000 }); await p.waitForTimeout(500); ok(!(await p.locator('.vp.vg').count()), name + ' back in the feed'); });
    await step('gate / wandering', async () => {
      await c.close(); c = await mk(); p = await c.newPage(); await p.goto(base + '/hanoya/app/'); await app(); await p.locator('#go').click(); await p.waitForURL(/\/(play|games)/); await p.waitForTimeout(1500); await p.goBack(); await app(); ok(await p.evaluate(() => sessionStorage.getItem('hanoya:from')) === null, name + ' returning to the app clears the mark'); });
    ok(!errs.length, name + ' page errors: ' + errs.join(' ; ')); await br.close();
  }
  srv.close(); console.log(bad.length ? `\n${bad.length} FAILED\n` + bad.join('\n') : '\nALL CLEAN');
})().catch((e) => { console.error(e.message); process.exit(1); });
