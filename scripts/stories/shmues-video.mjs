// A real שמועס conversation as a story video, in שמועס's own look - exactly like the launch ad (his rule, 2026-12-11: "anything
// that happens in שמועס = שמועס's look and style, like the advertisement"): the ad's navy art (../ad/raw-f5.png), its Suez headline
// in white + gold with the gold rule, the REAL app recorded inside the ad's phone (the family group, its own typing dots and
// "ברכי מקלידה..." in the header), the cream address pill, and the ad's own end card. WhatsApp sounds from the Studio library:
// keys while the guest types, the send pop, the incoming ding for each family message.
//   node scripts/stories/shmues-video.mjs spec.json out.mp4
// spec: { "h": "אורח נכנס לקבוצה", "h2": "והתחזה לאמא!", "cps": 35, "chat": "g:friedman" | "dm:hani", "layout": "ad" | "side", "hSize": 78,
//         "hook": { "img": "zoomcut/episodes/_assets/haredit/shmues/hani-phone/hani-phone-B.png", "sec": 2.8, "kicker": "מהנעשה בשמועס" },
//         "turns": [ { "v": "the guest's line", "replies": [ { "who": "chaimi", "t": "..." }, { "who": "brachi", "t": "..." } ] } ] }
// who = a member id of public/shmues/app/data.js (hani, avraham-moshe, shterni, brachi, chaimi, ..., yitzchak, perel).
// A family-only chat (his ask, hani-kitchen-midrag 2026-12-17: "a family conversation" - no guest): "familyOnly": true - each turn's
//   guest line is sent unseen (no typing, no sound, its bubble hidden), only the family writes. In a reply: "[[pic:/__pic/<file>]]" = a
//   picture message (spec.pics {"<file>": "<path>"}; it shows when its turn ends - put it last in a turn); who "sys" = the app's grey
//   centred line (the filter holding a message), no typing dots.
// The app is served from public/ on a free local port by this script (python http.server) and its server (wikiChat) is played by this script,
// the way scripts/shmues/shots/launch.mjs shot the ad's screens.
import puppeteer from '../../zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn, execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SH = path.join(ROOT, 'zoomcut/episodes/_assets/haredit/shmues'), SND = path.join(ROOT, 'zoomcut/library/sounds');
const [specFile, out] = process.argv.slice(2);
if (!specFile || !out) { console.error('usage: shmues-video.mjs spec.json out.mp4'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
const PORT = 8790 + Math.floor(Math.random() * 100);   // 8765 is often taken by another local server
const FPS = 30, CPS = spec.cps || 35, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shvid-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b64 = (f) => fs.readFileSync(f).toString('base64');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

// ---- the ad's frame around the phone (compose.mjs "phone" frames: raw-f5 at .85, the Suez head in white + gold, the phone) ----
// The phone is always the ad's big one (his note 2026-12-11: "the phone as you sent it before the logo" - a smaller phone looked
// terrible). Two headers:
//   "ad" (default) - the ad's centred head, 108px, nothing else (the impostor story, as he posted it)
//   "side" - one row: the head smaller and to the right, the Shlomiverse logo in שמועס's blue on the left (same height, no extra row),
//            and the kosher stamp "נבדק ✓ שמועס" on the phone's top-left corner.
const SIDE = spec.layout === 'side';
const PH = { top: 400, h: 1256 }, SCR = { x: 190, y: PH.top + 18, w: 700, h: PH.h };
const frameHtml = (mode) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Suez; src: url(data:font/ttf;base64,${b64(path.join(SH, 'ad/fonts/SuezOne-Regular.ttf'))}); }
* { margin: 0; box-sizing: border-box; } html, body { width: 1080px; height: 1920px; overflow: hidden; }
body { position: relative; direction: rtl; font-family: Suez, serif; color: #fff; background: ${mode === 'top' ? 'transparent' : '#0B2A47'}; }
.bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: brightness(.85); }
.h { position: absolute; left: 40px; right: 40px; text-align: center; line-height: 1.08; text-shadow: 0 6px 22px rgba(0,0,0,.55); }
.gold { color: #F2CD5C; } .rule { width: 300px; height: 6px; margin: 26px auto 0; background: linear-gradient(90deg, transparent, #C9A227, transparent); }
.hs { position: absolute; top: 58px; right: 64px; left: 300px; text-align: right; line-height: 1.1; text-shadow: 0 6px 22px rgba(0,0,0,.55); }
.hs .rule { width: 260px; margin: 22px 0 0 auto; background: linear-gradient(270deg, #C9A227, transparent); }
.logo { position: absolute; top: 46px; left: 56px; width: 210px;
  filter: hue-rotate(190deg) saturate(1.3) brightness(1.15) drop-shadow(0 0 18px rgba(90,160,255,.55)); }
.phone { position: absolute; left: 172px; top: ${PH.top}px; width: 736px; height: ${PH.h + 36}px; padding: 18px; background: #0d0d10; border-radius: 70px;
  box-shadow: 0 30px 80px rgba(0,0,0,.6), 0 0 0 3px #3a3a42 inset; }
.scr { width: ${SCR.w}px; height: ${SCR.h}px; border-radius: 52px; background: ${mode === 'mask' ? '#fff' : '#000'}; }
.stamp { position: absolute; left: 40px; top: ${PH.top - 46}px; width: 290px; transform: rotate(-10deg); filter: drop-shadow(0 10px 22px rgba(0,0,0,.6)); }
.pill { position: absolute; top: 1728px; left: 50%; transform: translateX(-50%); padding: 14px 50px; border-radius: 999px; background: #F4EFE4; color: #123E66;
  font-size: 60px; border: 6px solid #C9A227; white-space: nowrap; direction: ltr; box-shadow: 0 18px 40px rgba(0,0,0,.55); }
</style></head><body>${mode === 'mask' ? `<div style="position:absolute;left:${SCR.x}px;top:${SCR.y}px"><div class="scr"></div></div>`
  : mode === 'top' ? (SIDE ? `<img class="stamp" src="data:image/png;base64,${b64(path.join(SH, 'stamp.png'))}">` : '') : `
<img class="bg" src="data:image/png;base64,${b64(path.join(SH, 'ad/raw-f5.png'))}">
${SIDE ? `<img class="logo" src="data:image/png;base64,${b64(path.join(ROOT, 'public/verse/logo-512.png'))}">
<div class="hs" style="font-size:${spec.hSize || 78}px">${spec.h}<br><span class="gold">${spec.h2}</span><div class="rule"></div></div>`
  : `<div class="h" style="top:70px;font-size:${spec.adSize || 108}px;white-space:nowrap">${spec.h}<br><span class="gold">${spec.h2}</span><div class="rule"></div></div>`}
<div class="phone"><div class="scr"></div></div>
<div class="pill">${spec.url || 'shlomiverse.com/shmues'}</div>`}</body></html>`;

// ---- the hook (his note 2026-12-11): "מהנעשה בשמועס" + the story's head over a poster photo of Hani with a kosher phone
// (spec.hook.img - zoomcut/episodes/_assets/haredit/shmues/hani-phone/), the Shlomiverse logo, and the kashrut stamp
// (kosher-stamp.png, scripts/stories/kosher-stamp.mjs) landing on it with a thud. Drawn frame by frame: a slow push-in on the photo.
const HOOK = spec.hook ? { sec: 2.8, stampAt: 0.7, ...spec.hook } : null;
const hookHtml = () => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Suez; src: url(data:font/ttf;base64,${b64(path.join(SH, 'ad/fonts/SuezOne-Regular.ttf'))}); }
@font-face { font-family: Frank; src: url(data:font/ttf;base64,${b64(path.join(SH, 'ad/fonts/FrankRuhlLibre.ttf'))}); }
* { margin:0; box-sizing:border-box } html,body { width:1080px; height:1920px; overflow:hidden }
body { position:relative; direction:rtl; font-family:Suez,serif; color:#fff; background:#0B2A47 }
#ph { position:absolute; left:0; top:${HOOK.top ?? 300}px; width:1080px; transform-origin:50% 40% }
.shade { position:absolute; left:0; right:0; top:0; height:${(HOOK.top ?? 300) + 420}px; background:linear-gradient(#0B2A47 0%, #0B2A47 ${Math.round(((HOOK.top ?? 300) / ((HOOK.top ?? 300) + 420)) * 100)}%, rgba(11,42,71,.55) 85%, rgba(11,42,71,0)) }
.h { position:absolute; left:40px; right:40px; text-align:center; line-height:1.08; text-shadow:0 6px 22px rgba(0,0,0,.6) }
.gold { color:#F2CD5C } .rule { width:300px; height:6px; margin:24px auto 0; background:linear-gradient(90deg,transparent,#C9A227,transparent) }
.kick { position:absolute; top:200px; left:50%; transform:translateX(-50%); white-space:nowrap; font-family:Frank,serif; font-weight:700; font-size:58px; color:#0B2A47;
  background:linear-gradient(#F6D978,#C9A227); padding:6px 40px 10px; border-radius:14px; box-shadow:0 10px 28px rgba(0,0,0,.5) }
.logo { position:absolute; top:40px; left:50%; transform:translateX(-50%); width:140px; filter:hue-rotate(190deg) saturate(1.3) brightness(1.15) drop-shadow(0 0 16px rgba(90,160,255,.55)) }
#st { position:absolute; left:${HOOK.stampX ?? 40}px; top:${HOOK.stampY ?? 1560}px; width:300px; opacity:0; filter:drop-shadow(0 12px 24px rgba(0,0,0,.6)) }
</style></head><body>
<img id="ph" src="data:image/png;base64,${b64(path.resolve(ROOT, HOOK.img))}"><div class="shade"></div>
<img class="logo" src="data:image/png;base64,${b64(path.join(ROOT, 'public/verse/logo-512.png'))}">
<div class="kick">${HOOK.kicker || 'מהנעשה בשמועס'}</div>
<div class="h" style="top:330px;font-size:104px">${spec.h}<br><span class="gold">${spec.h2}</span><div class="rule"></div></div>
<img id="st" src="data:image/png;base64,${b64(path.join(SH, HOOK.stamp || 'kosher-stamp-paper.png'))}">
</body></html>`;

const srv = spawn('python', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(ROOT, 'public'), stdio: 'ignore' });
try {
  await sleep(1200);
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
  // the frame + the screen's rounded mask
  const fp = await br.newPage(); await fp.setViewport({ width: 1080, height: 1920 });
  await fp.setContent(frameHtml('bg'), { waitUntil: 'load' }); await fp.evaluate(() => document.fonts.ready); await fp.screenshot({ path: path.join(tmp, 'bg.png') });
  await fp.setContent(frameHtml('mask'), { waitUntil: 'load' }); await fp.screenshot({ path: path.join(tmp, 'mask.png'), clip: { x: SCR.x, y: SCR.y, width: SCR.w, height: SCR.h } });
  await fp.setContent(frameHtml('top'), { waitUntil: 'load' }); await fp.screenshot({ path: path.join(tmp, 'top.png'), omitBackground: true });
  const hookFrames = [];
  if (HOOK) {
    await fp.setContent(hookHtml(), { waitUntil: 'load' }); await fp.evaluate(() => document.fonts.ready);
    const n = Math.round(HOOK.sec * FPS);
    for (let i = 0; i < n; i++) {
      const t = i / FPS, k = Math.min(1, Math.max(0, (t - HOOK.stampAt) / 0.14));   // the stamp drops from 1.6x to 1x in 0.14 s
      await fp.evaluate((z, sc, op) => { document.getElementById('ph').style.transform = `scale(${z})`; const st = document.getElementById('st'); st.style.opacity = op; st.style.transform = `rotate(-8deg) scale(${sc})`; },
        1 + 0.06 * (t / HOOK.sec), 1.6 - 0.6 * k, t < HOOK.stampAt ? 0 : 1);
      const f = path.join(tmp, `h${String(i).padStart(4, '0')}.jpg`); await fp.screenshot({ path: f, type: 'jpeg', quality: 90 }); hookFrames.push(f);
    }
    fs.writeFileSync(path.join(tmp, 'hook.txt'), hookFrames.map((f) => `file '${f.replace(/\\/g, '/')}'\nduration ${(1 / FPS).toFixed(5)}`).join('\n') + `\nfile '${hookFrames[hookFrames.length - 1].replace(/\\/g, '/')}'\n`);
  }
  await fp.close();
  // the real app, its server played from here (334 css px wide = the ad's text size in a 700 px screen)
  const p = await br.newPage(); await p.setViewport({ width: 334, height: Math.round(334 * SCR.h / SCR.w), deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument(() => {
    try { localStorage.setItem('ck-seen', '1'); localStorage.setItem('t-ignore', '1'); } catch (e) {}
    const real = window.fetch.bind(window);
    window.__q = []; window.__done = false; window.__wake = null;
    window.__push = (t) => { window.__q.push(t); window.__wake && window.__wake(); };
    window.__end = () => { window.__done = true; window.__wake && window.__wake(); };
    window.fetch = (url, o) => {
      if (!/wikiChat/.test(String(url))) return real(url, o);
      window.__q = []; window.__done = false;
      const enc = new TextEncoder();
      const body = new ReadableStream({ async pull(c) {
        while (!window.__q.length && !window.__done) await new Promise((r) => { window.__wake = r; });
        if (window.__q.length) c.enqueue(enc.encode(window.__q.shift())); else c.close();
      } });
      return Promise.resolve(new Response(body, { status: 200, headers: { 'content-type': 'text/plain' } }));
    };
  });
  const frames = [], ev = [];   // frames: { f, n } (a screen and how many video frames it stays); ev: sounds { at, k, dur }
  const now = () => frames.reduce((a, x) => a + x.n, 0) / FPS;
  const shot = async (n = 1, wait = 30) => { await sleep(wait); const f = path.join(tmp, `s${String(frames.length).padStart(5, '0')}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 90 }); frames.push({ f, n }); };
  const hold = (s) => { frames[frames.length - 1].n += Math.round(s * FPS); };
  const push = (t) => p.evaluate((x) => window.__push(x), t);
  if (spec.pics) {   // picture messages: /__pic/<file> served from the spec's files, nothing written into public/
    await p.setRequestInterception(true);
    p.on('request', (rq) => { const m = rq.url().match(/\/__pic\/([^?#]+)$/); if (m && spec.pics[m[1]]) rq.respond({ status: 200, contentType: /\.png$/i.test(m[1]) ? 'image/png' : 'image/jpeg', body: fs.readFileSync(path.resolve(ROOT, spec.pics[m[1]])) }); else rq.continue(); });
  }
  await p.goto(`http://127.0.0.1:${PORT}/shmues/app/#${spec.chat || 'g:friedman'}`, { waitUntil: 'networkidle0' });
  if (spec.familyOnly) {   // no guest at all: its bubbles and the 'X added you to the group' line are hidden
    await p.addStyleTag({ content: '.m.me{display:none!important}' });
    await p.evaluate(() => { const hide = () => document.querySelectorAll('.sys').forEach((e) => { if (/אותך/.test(e.textContent)) e.style.display = 'none'; });
      new MutationObserver(hide).observe(document.body, { childList: true, subtree: true }); hide(); });
  }
  await p.evaluate(() => { window.SiteSignIn = { ensure: async () => ({ token: 'test' }) }; });
  await sleep(900);
  if (await p.$('#join')) { await p.click('#join'); await sleep(700); }
  await shot(1, 200); hold(0.6);
  for (const turn of spec.turns) {
    // the guest types it in the box (keys), sends it (pop)
    if (spec.familyOnly) {   // the guest line goes unseen: no typing, no sound
      await p.evaluate(() => { const t = document.querySelector('#ta'); t.value = '.'; t.dispatchEvent(new Event('input', { bubbles: true })); });
      await p.click('#send'); await sleep(150);
      await push(`[[shmues:${JSON.stringify({ status: 'ok', text: '.', note: '', who: turn.replies[0].who })}]]\n`);
    } else {
    await p.click('#ta');
    const v = Array.from(turn.v), nF = Math.max(3, Math.round((v.length / CPS) * FPS)), at = now(); let typed = 0;   // code points: an emoji is never cut in half
    for (let f = 1; f <= nF; f++) { const n = Math.round((v.length * f) / nF); if (n > typed) { await p.keyboard.type(v.slice(typed, n).join('')); typed = n; } await shot(1, 10); }
    ev.push({ at, k: 'keys', dur: now() - at });
    hold(0.25);
    await p.click('#send'); ev.push({ at: now(), k: 'sent' });
    await shot(1, 120); hold(0.35);   // the line, being checked
    // the family: the filter's verdict, then each member types (the app's dots + "X מקליד/ה...") and writes
    await push(`[[shmues:${JSON.stringify({ status: 'ok', text: turn.v, note: '', who: turn.replies[0].who })}]]\n`);
    }
    for (let i = 0; i < turn.replies.length; i++) {
      const r = turn.replies[i];
      if (i > 0) await push(`\n[[shmues-next:${JSON.stringify({ who: r.who })}]]\n`);
      const pic = /^\s*\[\[pic:[^\]]+\]\]\s*$/.test(r.t);
      if (r.who !== 'sys') for (let d = 0; d < (pic ? 8 : 6); d++) await shot(4, 120);   // ~0.8 s of the typing dots (a picture: a little longer)
      if (r.who !== 'sys' && !pic) ev.push({ at: now(), k: 'in' });
      if (pic) { await push(r.t); continue; }   // shows when the turn ends
      const rt = Array.from(r.t), len = rt.length, nR = Math.max(3, Math.round((len / CPS) * FPS)); let sent = 0;
      for (let f = 1; f <= nR; f++) { const n = Math.round((len * f) / nR); if (n > sent) { await push(rt.slice(sent, n).join('')); sent = n; } await shot(1, 25); }
      hold(0.7);
    }
    await p.evaluate(() => window.__end()); await sleep(250);
    if (turn.replies.some((r) => /\[\[pic:/.test(r.t))) { await sleep(700); ev.push({ at: now(), k: 'in' }); await shot(1, 100); hold(1.6); } else { await shot(1, 100); hold(0.3); }
  }
  hold(1.6);
  await br.close();
  const T = now(), OUTRO = spec.outroSec || 3.5, HS = HOOK ? hookFrames.length / FPS : 0, total = HS + T + OUTRO;
  if (HOOK) { ev.forEach((e) => { e.at += HS; }); ev.push({ at: HOOK.stampAt, k: 'thud' }); }
  fs.writeFileSync(path.join(tmp, 'list.txt'), frames.map((x) => `file '${x.f.replace(/\\/g, '/')}'\nduration ${(x.n / FPS).toFixed(4)}`).join('\n') + `\nfile '${frames[frames.length - 1].f.replace(/\\/g, '/')}'\n`);
  // sounds: each library sound delayed to its moment (keys looped for the typing time; the incoming = the first ding only)
  const ms = (t) => Math.max(0, Math.round(t * 1000)), keys = ev.filter((e) => e.k === 'keys' && e.dur > 0.05), sent = ev.filter((e) => e.k === 'sent'), inn = ev.filter((e) => e.k === 'in'), thud = ev.filter((e) => e.k === 'thud');
  const F = [`[0:v]fps=${FPS},scale=${SCR.w}:${SCR.h},format=rgba[s]`, `[2:v]scale=${SCR.w}:${SCR.h},format=gray[m]`, `[s][m]alphamerge[sm]`, `[1:v]fps=${FPS},format=rgba[bg]`,
    `[bg][sm]overlay=${SCR.x}:${SCR.y}:shortest=1[c1]`, `[8:v]fps=${FPS},format=rgba[top]`, `[c1][top]overlay=0:0:shortest=1,format=yuv420p,setsar=1[chat]`, `[3:v]fps=${FPS},scale=1080:1920,format=yuv420p,setsar=1[end]`,
    ...(HOOK ? [`[9:v]fps=${FPS},scale=1080:1920,format=yuv420p,setsar=1[hk]`, `[hk][chat][end]concat=n=3:v=1:a=0[v]`] : [`[chat][end]concat=n=2:v=1:a=0[v]`])];
  const lab = [], split = (src, list, pre, name) => { if (list.length) F.push(`[${src}:a]${pre}aresample=44100,aformat=channel_layouts=stereo,asplit=${list.length}${list.map((_, j) => `[${name}${j}]`).join('')}`); };
  split(4, keys, '', 'k'); split(5, sent, '', 'p'); split(6, inn, 'atrim=0.25:1.95,asetpts=PTS-STARTPTS,', 'r');
  keys.forEach((e, j) => { F.push(`[k${j}]atrim=0:${e.dur.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=out:st=${Math.max(0, e.dur - 0.08).toFixed(3)}:d=0.08,volume=0.55,adelay=${ms(e.at)}|${ms(e.at)}[kk${j}]`); lab.push(`[kk${j}]`); });
  sent.forEach((e, j) => { F.push(`[p${j}]volume=0.9,adelay=${ms(e.at)}|${ms(e.at)}[pp${j}]`); lab.push(`[pp${j}]`); });
  thud.forEach((e) => { F.push(`[10:a]atrim=0:1.2,asetpts=PTS-STARTPTS,afade=t=out:st=0.9:d=0.3,volume=0.7,aresample=44100,aformat=channel_layouts=stereo,adelay=${ms(e.at)}|${ms(e.at)}[th]`); lab.push('[th]'); });
  inn.forEach((e, j) => { F.push(`[r${j}]volume=0.8,adelay=${ms(e.at)}|${ms(e.at)}[rr${j}]`); lab.push(`[rr${j}]`); });
  F.push(`[7:a]${lab.join('')}amix=inputs=${lab.length + 1}:duration=first:normalize=0[a]`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'),
    '-loop', '1', '-t', T.toFixed(3), '-i', path.join(tmp, 'bg.png'), '-i', path.join(tmp, 'mask.png'),
    '-loop', '1', '-t', OUTRO.toFixed(3), '-i', path.join(SH, 'launch/frames/end-fine.png'),
    '-stream_loop', '-1', '-i', path.join(SND, 'typing.mp3'), '-i', path.join(SND, 'whatsapp-sent.wav'), '-i', path.join(SND, 'whatsapp received.mp3'),
    '-f', 'lavfi', '-i', `anullsrc=r=44100:cl=stereo:d=${total.toFixed(2)}`, '-loop', '1', '-t', T.toFixed(3), '-i', path.join(tmp, 'top.png'),
    ...(HOOK ? ['-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'hook.txt'), '-i', path.join(SND, 'impact.mp3')] : []),
    '-filter_complex', F.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k',
    '-movflags', '+faststart', '-t', total.toFixed(2), out]);
  console.log(out, `${Math.round(total)} s (${HOOK ? `hook ${HS.toFixed(1)} s + ` : ''}chat ${Math.round(T)} s + the ad's end card ${OUTRO} s), ${frames.length} screens, ${ev.length} sounds`);
} finally {
  srv.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
}
