// "זה מדויק לי" - drawing, touch, sound, screens. The rules are in engine.js.
(() => {
  const V = 9, SLUG = 'not-precise', E = window.NPEngine, S = window.NPSpeed, $ = (i) => document.getElementById(i);
  const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} } };
  const app = $('app'), cv = $('c'), g = cv.getContext('2d'), HE = "Noya,system-ui,sans-serif";
  const INK = { m: '#4a1425', l: '#fff1e6', g: '#4a1425' };
  // the day's insight: app.json daily[], one a day by the date in Israel; today is the first one until release day is set in it
  let APP = { daily: ['האם את באמת במקום שאת רוצה להיות בו, או במקום שבו את רוצה לרצות להיות?'], release: null };
  const daily = () => { const n = APP.release ? Math.max(0, Math.round((Date.parse(day()) - Date.parse(APP.release)) / 864e5)) : 0; return APP.daily[n % APP.daily.length]; };
  const day = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
  let words, img = {}, pat = {}, VW, VH, C, BX, BY, top, bot, dpr, mode = 'load', G, fx = [], fly = [], later = [], clock = 0, acc = 0, rest = 0, say = null, tut = null, shown = 0, warnAt = 0, drop = null;

  // ---- sound: wake it on every tap; build a new context when the old one won't run (iPhone)
  const SND = { ctx: null, buf: {}, raw: {}, on: LS.get('shlomiverse:not-precise:mute') !== '1', last: {}, music: null, gain: null };
  const FILES = ['slide1', 'slide2', 'turn1', 'turn2', 'land1', 'land2', 'land3', 'tear1', 'tear2', 'pen1', 'pen2', 'no', 'chord1', 'chord2', 'chord3', 'loose', 'warn', 'end', 'go', 'music'];
  const fetchSounds = () => FILES.forEach((n) => fetch(`assets/sfx/${n}.mp3?v=${V}`).then((r) => r.arrayBuffer()).then((b) => { SND.raw[n] = b; decode(n); }).catch(() => {}));
  const LOOP = [.25, 61]; // tools/sound.py: the file is a period with half a second of itself on each side, so the mp3's padding never reaches the loop point
  const decode = (n) => { if (SND.ctx && SND.raw[n] && !SND.buf[n]) { const c = SND.ctx; c.decodeAudioData(SND.raw[n].slice(0), (b) => { if (c === SND.ctx) { SND.buf[n] = b; if (n === 'music') music(); } }, () => {}); } };
  function build() { try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } SND.buf = {}; SND.music = null; SND.gain = SND.ctx.createGain(); SND.gain.gain.value = SND.on ? 1 : 0; SND.gain.connect(SND.ctx.destination); FILES.forEach(decode); }
  function wake() {
    if (!SND.ctx) build(); const c = SND.ctx; if (!c) return;
    if (c.state !== 'running') { c.resume && c.resume().catch(() => {}); try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(); } catch (e) {} setTimeout(() => { if (SND.ctx === c && c.state !== 'running' && !document.hidden) { try { c.close(); } catch (e) {} SND.ctx = null; SND.stale = true; } }, 400); }
    if (SND.stale && SND.ctx) SND.stale = false; music();
  }
  function music() { if (SND.music || !SND.buf.music || mode === 'menu' || mode === 'load') return; const s = SND.ctx.createBufferSource(), v = SND.ctx.createGain(); s.buffer = SND.buf.music; s.loop = true; s.loopStart = LOOP[0]; s.loopEnd = LOOP[0] + LOOP[1]; v.gain.value = .5; s.connect(v); v.connect(SND.gain); s.start(0, LOOP[0]); SND.music = s; SND.mv = v; }
  const stopMusic = () => { if (SND.music) { try { SND.music.stop(); } catch (e) {} SND.music = null; } };
  function play(n, vol, many) { let f = n; if (many) { let i; do i = 1 + Math.random() * many | 0; while (many > 1 && SND.last[n] === i); SND.last[n] = i; f = n + i; } const b = SND.buf[f]; if (!b || !SND.ctx || SND.ctx.state !== 'running') return; const s = SND.ctx.createBufferSource(), v = SND.ctx.createGain(); s.buffer = b; v.gain.value = vol || 1; s.connect(v); v.connect(SND.gain); s.start(); API.played.push(f); if (API.played.length > 60) API.played.shift(); }
  const ICON = (on) => `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${on ? '<path d="M16 8c2 2 2 6 0 8M18.500 5.500c3.500 3.500 3.500 9.500 0 13" fill="none" stroke="#fff3ea" stroke-width="2"/>' : '<path d="M16 9l6 6M22 9l-6 6" stroke="#fff3ea" stroke-width="2"/>'}</svg>`;
  function mute(t) { if (t) { SND.on = !SND.on; LS.set('shlomiverse:not-precise:mute', SND.on ? 0 : 1); if (SND.gain) SND.gain.gain.value = SND.on ? 1 : 0; } $('snd').innerHTML = ICON(SND.on); $('snd2').innerHTML = ICON(SND.on) + (SND.on ? 'צליל' : 'בלי צליל'); }

  // ---- layout: the page takes all the room between two thin strips
  const inset = (v) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;height:var(${v})`; document.body.append(d); const h = d.offsetHeight; d.remove(); return h; };
  function layout() {
    if (!img.page || !img['paper-m'] || !img['paper-l'] || !img['paper-g']) return; // a resize can come before the pictures
    VW = app.clientWidth; VH = app.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = VW * dpr; cv.height = VH * dpr;
    const low = VH < 600; app.classList.toggle('low', low); top = inset('--safe-t') + (low ? 54 : 60); bot = inset('--safe-b') + (low ? 52 : 64);
    C = Math.floor(Math.min((VW - 14) / E.W, (VH - top - bot) / E.H)); BX = Math.round((VW - C * E.W) / 2); BY = VH - bot - C * E.H; sprites.clear();
    for (const k of 'mlg') pat[k] = g.createPattern(img['paper-' + k], 'repeat');
  }

  // ---- a note: one torn silhouette around its cells, the painted paper, its kind's mark, its words on the longest run
  const sprites = new Map();
  function outline(cells, seed) {
    const has = new Set(cells.map(String)), R = E.rng(seed), next = new Map(), add = (p, n) => next.set(p + '', [...(next.get(p + '') || []), n]), out = [];
    for (const [x, y] of cells) { if (!has.has([x, y - 1] + '')) add([x, y], [x + 1, y]); if (!has.has([x + 1, y] + '')) add([x + 1, y], [x + 1, y + 1]); if (!has.has([x, y + 1] + '')) add([x + 1, y + 1], [x, y + 1]); if (!has.has([x - 1, y] + '')) add([x, y + 1], [x, y]); }
    const st = [...next.keys()][0]; let p = st.split(',').map(Number), n = 0;
    do { const list = next.get(p + ''); if (!list || !list.length) break; const q = list.shift(), dx = q[0] - p[0], dy = q[1] - p[1]; for (let i = 0; i < 8; i++) { const t = i / 8, j = .01 + R() * .03; out.push([p[0] + dx * t - dy * j, p[1] + dy * t + dx * j]); } p = q; } while (p + '' !== st && n++ < 60);
    return out;
  }
  let LASTFIT = null; const AIR = () => 6.3 + C * .04, room = (n) => n * C - 2 * (6.5 + C * .04 + (n === 1 ? (C < 55 ? .2 : 1.6) : 0));
  const lines = (c, t, w) => { const L = ['']; for (const q of t.split(' ')) { const n = (L[L.length - 1] + ' ' + q).trim(); if (L[L.length - 1] === '' || c.measureText(n).width <= w) L[L.length - 1] = n; else L.push(q); } return L; };
  // the real ink is what must fit (a lamed or a kuf is taller than its size says): two lines at most, 14 px at least, then a little narrower
  function fit(c, t, w, h) {
    let f = C * (w < C ? .29 : .33), L, sx = 1, mid = 0; const GAP = .98;
    const ok = () => { c.font = `600 ${f}px ${HE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; L = lines(c, t, w / sx); const M = L.map((q) => c.measureText(q)), n = L.length, up = Math.max(...M.map((m, i) => m.actualBoundingBoxAscent - (i - (n - 1) / 2) * f * GAP)), dn = Math.max(...M.map((m, i) => m.actualBoundingBoxDescent + (i - (n - 1) / 2) * f * GAP)); mid = (up - dn) / 2; return n <= 2 && M.every((m) => 2 * Math.max(m.actualBoundingBoxLeft, m.actualBoundingBoxRight) * sx <= w && m.width * sx <= w + 1) && up + dn <= h; };
    while (!ok() && f > 14) f = Math.max(14, f - .5);
    while (!ok() && sx > .7) sx = Math.round(sx * 100 - 2) / 100;
    return { f, L, sx, mid, gap: GAP };
  }
  function sprite(cells, k, t, run, seed) {
    const key = cells.join(';') + k + t + seed + C; if (sprites.has(key)) return sprites.get(key);
    const w = Math.max(...cells.map((q) => q[0])) + 1, h = Math.max(...cells.map((q) => q[1])) + 1, P = Math.ceil(C * .16), o = document.createElement('canvas'); o.width = (w * C + 2 * P) * dpr; o.height = (h * C + 2 * P) * dpr;
    LASTFIT = null; const c = o.getContext('2d'); c.scale(dpr, dpr); c.translate(P, P);
    const p = new Path2D(); outline(cells, seed).forEach(([x, y], i) => (i ? p.lineTo(x * C, y * C) : p.moveTo(x * C, y * C))); p.closePath();
    c.save(); c.shadowColor = 'rgba(60,10,25,.45)'; c.shadowBlur = C * .12 * dpr; c.shadowOffsetY = C * .05 * dpr; c.fillStyle = '#fff4e8'; c.fill(p); c.restore();
    c.save(); c.clip(p); c.save(); c.scale(.8, .8); c.fillStyle = pat[k]; c.fillRect(-20, -20, w * C * 1.3 + 60, h * C * 1.3 + 60); c.restore(); if (!t) { c.fillStyle = 'rgba(253,241,226,.42)'; c.fillRect(-9, -9, w * C + 20, h * C + 20); } c.strokeStyle = 'rgba(255,250,240,.75)'; c.lineWidth = C * .06; c.stroke(p); c.restore();
    if (t) {
      const bx = run[0] * C, by = run[1] * C, bw = run[2] * C, cx = bx + bw / 2;
      if (k === 'm') { c.save(); c.translate(cx, by + C * .05); c.rotate(-.05); c.fillStyle = 'rgba(255,244,220,.8)'; c.fillRect(-C * .2, -C * .06, C * .4, C * .13); c.restore(); }
      if (k === 'l') { c.strokeStyle = '#f0cd88'; c.lineWidth = C * .03; const two = fit(c, t, room(run[2]), C - 2 * AIR()).L.length > 1; for (const d of two ? [.935] : [.85, .91]) { c.beginPath(); c.moveTo(bx + bw * .16, by + C * d); c.quadraticCurveTo(cx, by + C * (d - .03), bx + bw * .84, by + C * d); c.stroke(); } }
      if (k === 'g') { c.save(); c.translate(bx + bw - C * .12, by + C * .13); c.fillStyle = '#7a1f38'; for (let i = 0; i < 5; i++) { c.rotate(Math.PI * .4); c.beginPath(); c.arc(0, -C * .05, C * .04, 0, 7); c.fill(); } c.fillStyle = '#fff1e6'; c.beginPath(); c.arc(0, 0, C * .028, 0, 7); c.fill(); c.restore(); }
      const { f, L, sx, mid, gap } = fit(c, t, room(run[2]), C - 2 * AIR()); c.fillStyle = INK[k]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; const cy = by + C * .5 + mid - (k === 'l' && L.length === 1 ? C * .03 : 0); c.save(); c.translate(cx, cy); c.scale(sx, 1); L.forEach((q, i) => c.fillText(q, 0, (i - (L.length - 1) / 2) * f * gap)); c.restore(); LASTFIT = { f, L, sx, cx, cy, gap };
    }
    const r = { o, P, w, h, W: o.width / dpr, H: o.height / dpr }; if (sprites.size > 260) sprites.clear(); sprites.set(key, r); return r;
  }
  const ofSide = (s, seed) => sprite(E.cellsOf(s.a), s.k, s.t, s.run, seed);
  function ofPiece(p) { const x0 = Math.min(...p.c.map((q) => q[0])), y0 = Math.min(...p.c.map((q) => q[1])); return [sprite(p.c.map(([x, y]) => [x - x0, y - y0]), p.k, p.t, p.run && [p.run[0] - x0, p.run[1] - y0, p.run[2]], p.t ? 7 : 1 + (p.id || 0) % 5), x0, y0]; }
  const put = (s, x, y, a) => { if (a !== undefined) g.globalAlpha = a; g.drawImage(s.o, x - s.P, y - s.P, s.W, s.H); g.globalAlpha = 1; };

  // ---- draw
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW, VH); if (!G) return;
    const px = BX - 4, pw = C * E.W + 8, py = top, ph = BY + C * E.H + 4 - top;
    frame9(BX - 10, py - 6, C * E.W + 20, ph + 12); g.save(); rr(BX - 3, py, C * E.W + 6, ph, 3); g.clip();
    g.strokeStyle = 'rgba(143,58,73,.16)'; g.lineWidth = 1; for (let i = 1; i < E.W; i++) { g.beginPath(); g.moveTo(BX + i * C + .5, BY); g.lineTo(BX + i * C + .5, py + ph); g.stroke(); }
    const sp = g.createLinearGradient(BX + 3 * C - 22, 0, BX + 3 * C + 22, 0); sp.addColorStop(0, 'rgba(120,60,40,0)'); sp.addColorStop(.5, 'rgba(120,60,40,.2)'); sp.addColorStop(1, 'rgba(120,60,40,0)'); g.fillStyle = sp; g.fillRect(BX + 3 * C - 22, py, 44, ph);
    for (const p of G.pieces) { const [s, x, y] = ofPiece(p); put(s, BX + x * C, BY + y * C - (p.lift || 0) * C); }
    if (G.cur && mode === 'play') {
      const s = G.cur.s[G.cur.f], gy = G.ghost(); g.strokeStyle = '#a8741a'; g.lineWidth = 2; g.setLineDash([5, 5]); g.fillStyle = 'rgba(217,167,72,.17)'; for (const [x, y] of E.cellsOf(s.a)) { g.fillRect(BX + (G.x + x) * C + 2, BY + (gy + y) * C + 2, C - 4, C - 4); g.strokeRect(BX + (G.x + x) * C + 3, BY + (gy + y) * C + 3, C - 6, C - 6); } g.setLineDash([]);
      const part = Math.min(1, acc / rowT()), can = G.fits(s.a, G.x, G.y + 1), q = Math.min(1, (clock - (G.turnAt || -9)) / .14), spn = ofSide(s, 7); const cx = BX + (G.x + spn.w / 2) * C;
      g.save(); g.translate(cx, 0); g.scale(Math.max(.05, Math.abs(Math.cos((1 - q) * Math.PI / 2))), 1); g.translate(-cx, 0); put(spn, BX + (G.x + (G.slide || 0)) * C, BY + (G.y + (can ? part : 0)) * C); g.restore();
    }
    g.restore();
    if (drop) for (const d of drop) { const k = Math.min(1, (clock - d.t) / .4); if (k < 1) { g.save(); g.translate(d.x, d.y - 90 * k + 420 * k * k); g.rotate(k * 3 * d.r); g.globalAlpha = 1 - k * k; g.drawImage(d.s.o, -d.s.W / 2, -d.s.H / 2, d.s.W, d.s.H); g.restore(); } }
    if (G.glow) { const k = (clock - G.glow.t) / .3; if (k < 1) { g.fillStyle = `rgba(243,213,148,${.75 * Math.sin(Math.min(1, k) * Math.PI)})`; for (const y of G.glow.rows) g.fillRect(BX, BY + y * C, C * E.W, C); } }
    for (const f of fly) { const k = Math.max(0, Math.min(1, (clock - f.t) / f.d)), e = 1 - Math.pow(1 - k, 3); if (k >= 1 && f.gone) continue; g.save(); g.globalAlpha = f.gone ? 1 - k : 1; const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(k * Math.PI) * 24, z = 1 + .12 * Math.sin(k * Math.PI); g.translate(x, y); g.scale(z, z); g.drawImage(f.s.o, -f.s.W / 2, -f.s.H / 2, f.s.W, f.s.H); g.restore(); }
    for (const p of fx) { const k = (clock - p.t) / p.d; if (k < 0 || k > 1) continue; g.globalAlpha = 1 - k; g.fillStyle = p.c; g.save(); g.translate(p.x + p.vx * k, p.y + p.vy * k + 160 * k * k); g.rotate(k * p.r); g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); g.restore(); g.globalAlpha = 1; }
    // the next note, both its sides, pinned at the page's top corner
    if (G.next && (mode === 'play' || mode === 'say')) { const z = BY - py > C * 1.1 ? .62 : .4, N = G.next; g.save(); g.globalAlpha = .95; let x = px + pw - 8; const y = py + 5; N.s.forEach((s) => { const sp2 = ofSide(s, 7); x -= sp2.w * C * z; g.drawImage(sp2.o, x - sp2.P * z, y - sp2.P * z, sp2.W * z, sp2.H * z); x -= 9; }); g.restore(); }
  }
  // the painted journal page in nine parts: corners and the cover's edge keep their shape, the paper stretches
  function frame9(x, y, w, h) { const I = img.page, d = 40, a = Math.min(240, h - 80), sx = [0, 120, I.width - 120], sw = [120, I.width - 240, 120], dx = [x, x + d, x + w - d], dw = [d, w - 2 * d, d], sy = [0, 720, I.height - 120], sh = [720, I.height - 840, 120], dy = [y, y + a, y + h - d], dh = [a, h - a - d, d]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.drawImage(I, sx[i], sy[j], sw[i], sh[j], dx[i], dy[j], dw[i] + .5, dh[j] + .5); }
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const burst = (x, y, n, cols) => { for (let i = 0; i < n; i++) fx.push({ x, y, vx: (Math.random() - .5) * 320, vy: -60 - Math.random() * 200, t: clock, d: .7 + Math.random() * .5, r: 8 * (Math.random() - .5), s: 5 + Math.random() * 7, c: cols[i % cols.length] }); if (fx.length > 200) fx.splice(0, 80); };

  // ---- her
  const lastLine = {}, line = (k) => { const L = words.reactions[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && lastLine[k] === i); lastLine[k] = i; return L[i]; };
  const face = (n) => { $('face').style.backgroundImage = `url(assets/face${n}.webp?v=${V})`; $('face').classList.toggle('on', n > 1); };
  function speak(t, n, host) { $('say').textContent = t; $('say').style.opacity = t ? 1 : 0; $('say').classList.toggle('host', !!host); { const e = $('say'); let f = 15; e.style.fontSize = f + 'px'; while ((e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth) && f > 10) e.style.fontSize = (f -= .5) + 'px'; } if (n) face(n); }
  const hudScore = () => { $('score').firstElementChild.textContent = G.score; $('score').lastElementChild.textContent = 'תובנות ' + G.lines; $('toss').querySelector('i').innerHTML = [1, 2, 3].map((i) => `<b class="${i <= G.throws ? 'on' : ''}"></b>`).join(''); };
  const in_ = (s, f) => later.push({ at: clock + s, f });

  // ---- the round
  const rowT = () => (tut ? 1e9 : S.rowTime(G.lines, G.n));
  function spawn() { acc = 0; rest = 0; G.slide = 0; if (!G.spawn()) return full(); if (G.cur.again) speak(line('came_back'), 2); mode = 'play'; drag = null; }
  function newRound() {
    G = new E.Game(words, SLUG + '|' + day()); G.opening(); fx = []; fly = []; later = []; drop = null; tut = null; say = null; show(null); hudScore(); speak('', 1);
    window.track && window.track('game_start', SLUG); play('go', .8); spawn(); mode = 'play'; music();
    if (!LS.get('shlomiverse:not-precise:seen')) startTut();
  }
  function land(hard) {
    const s = G.cur.s[G.cur.f], x = BX + (G.x + s.a[0].length / 2) * C, y = BY + (G.y + s.a.length) * C; G.lock(); play('land', hard ? 1 : .7, 3); if (hard) burst(x, y, 5, ['#fff4e8', '#f4c9c9']);
    drag = null; check();
  }
  function check() {
    const before = G.pieces.slice(), out = G.clear(); if (!out) { hudScore(); if (tut) return tut.landed(); return spawn(); }
    mode = 'say'; if (tut) { $('tut').hidden = true; $('hand').hidden = true; } const rows = out.map((o) => o.y); G.glow = { rows, t: clock }; play('pen', .9, 2); burst(BX + C * 3, BY + (rows[0] + .5) * C, 12, ['#f3d594', '#f4c9c9', '#7a1f38']);
    for (const p of G.swept || []) { const [s, x, y] = ofPiece(p); fly.push({ s, x0: BX + (x + .5) * C, y0: BY + (y + .5) * C, x1: BX + (x + .5) * C, y1: BY - C, t: clock + .5, d: .7, gone: true }); }
    sayLine(out, 0, before);
  }
  // the reward: the fall stops, the notes lift into her order, the sentence stands big, then she reacts
  function sayLine(out, i) {
    if (i >= out.length) { fly = []; $('sent').hidden = true; return settleThen(); }
    const o = out[i]; G.lastText = o.text; fly = fly.filter((f) => f.gone); hudScore(); shown++;
    if (!o.text) { speak('', 1); return in_(.4, () => sayLine(out, i + 1)); }
    const my = VH * .44, order = o.parts.map((p) => o.notes.find((n) => n.k === p.k && n.t === p.t)), H0 = order.length * C * 1.25;
    order.forEach((n, j) => { const [s, x, y] = ofPiece({ c: n.c, k: n.k, t: n.t, run: n.run }); fly.push({ s, x0: BX + (x + s.w / 2) * C, y0: BY + (y + s.h / 2) * C, x1: VW / 2, y1: my - H0 / 2 + (j + .5) * C * 1.25, t: clock + .12 + j * .12, d: .42 }); });
    for (const n of o.notes) if (!order.includes(n)) { const [s, x, y] = ofPiece({ c: n.c, k: n.k, t: n.t, run: n.run }); fly.push({ s, x0: BX + (x + s.w / 2) * C, y0: BY + (y + s.h / 2) * C, x1: VW / 2, y1: my, t: clock + .1, d: .5, gone: true }); }
    const at = .62 + order.length * .12, read = Math.min(6, .75 + Math.max(1.6, o.text.length / 19)); // long enough to read; a tap skips
    in_(at, () => {
      const b = $('sent'); b.className = 'k' + o.kinds; b.innerHTML = `<div class="w"><div class="f" style="background-image:url(assets/face${o.kinds + 1}.webp?v=${V})"></div><div class="pg"><p></p><div class="pt"></div></div></div>`;
      // the headlines you placed light up first, then the sentence they were the headlines of takes their place
      const p = b.querySelector('p'), pg = b.querySelector('.pg'), seen = new Set(), grow = []; b.hidden = false; p.textContent = o.text;
      { let f = o.text.length > 110 ? 29 : 33; const room = .94 * VH - 2 * top - b.querySelector('.f').offsetHeight + 28; /* face and page are centred together, under the strip */ const big = () => { p.style.fontSize = f + 'px'; return pg.offsetHeight > room || p.scrollWidth > p.clientWidth + 1; }; while (big() && f > 15) f -= .5; pg.style.height = Math.max(pg.offsetHeight, 0) + 'px'; }
      p.textContent = '';
      for (const tok of o.tpl.split(/(\{\w+\})/)) { const q = o.parts.find((z) => tok === `{${z.key}}`); if (!q) { const e = document.createElement('span'); e.textContent = tok; e.hidden = true; grow.push([e, null]); p.append(e); continue; } const e = document.createElement('i'); e.className = 's'; e.textContent = seen.has(q.key) ? '' : q.t; seen.add(q.key); grow.push([e, q]); p.append(e); }
      in_(.75, () => { for (const [e, q] of grow) { if (!q) e.hidden = false; else { e.textContent = q.long; e.className = 'g'; } } }); // (Element.part is taken by the browser)
      b.querySelector('.pt').textContent = '\u200e+' + o.points + '\u200f' + (o.combo > 1 ? ` · ברצף ${Math.min(o.combo, 4)}×` : ''); void b.offsetWidth; b.classList.add('on'); fly = fly.filter((f) => f.gone); play('chord' + o.kinds, 1);
      if (o.kinds === 3) { burst(VW / 2, my, 60, ['#f3d594', '#d9a748', '#fff4e8', '#f4c9c9']); in_(.5, () => burst(VW / 2, my - 90, 40, ['#f3d594', '#fbe6b4'])); }
      say = { skip: clock + 1.0, end: clock + read, next: () => { say = null; b.hidden = true; sayLine(out, i + 1); } };
      in_(.55, () => { if (o.combo > 1 && Math.random() < .6) speak(line('combo_host'), o.kinds === 3 ? 4 : 2, true); else speak(line(o.kinds === 3 ? 'full' : o.kinds === 2 ? 'two' : 'one'), o.kinds === 3 ? (o.combo > 1 ? 4 : 3) : 2); if (o.gift) { $('toss').classList.remove('gift'); void $('toss').offsetWidth; $('toss').classList.add('gift'); } });
    });
  }
  function settleThen() { const from = new Map(G.pieces.map((p) => [p, p.c[0][1]])); while (G.settle()); let moved = false; for (const p of G.pieces) { const d = p.c[0][1] - from.get(p); if (d) { p.lift = d; moved = true; } } if (moved) play('loose', .7); in_(moved ? .3 : .02, () => { G.pieces.forEach((p) => (p.lift = 0)); check(); }); }
  function toss() {
    if (mode !== 'play' || (tut && !tut.can('toss'))) return; const s = G.cur.s[G.cur.f], sp = ofSide(s, 7), x = BX + (G.x + sp.w / 2) * C, y = BY + (G.y + sp.h / 2) * C;
    if (!G.toss()) { play('no', .9); $('toss').classList.remove('shake'); void $('toss').offsetWidth; $('toss').classList.add('shake'); speak(line('throw_empty'), 1); return; }
    play('tear', .9, 2); drop = [{ s: sp, x, y, t: clock, r: Math.random() < .5 ? 1 : -1 }]; speak(line('throw'), 1); hudScore(); if (tut) return tut.did('toss'); spawn();
  }
  function full() {
    mode = 'over'; hudScore(); stopMusic(); play('end', 1); speak('', 4); window.track && window.track('game_over', SLUG); if (G.score > 0 && window.VerseFrame) window.VerseFrame.score(G.score);
    const best = +LS.get('shlomiverse:not-precise:best') || 0, rec = G.score > best; if (rec) LS.set('shlomiverse:not-precise:best', G.score); const [dd, dv] = (LS.get('shlomiverse:not-precise:day') || '|0').split('|'); if (dd !== day() || +dv < G.score) LS.set('shlomiverse:not-precise:day', day() + '|' + G.score);
    in_(1.1, () => { fx = []; fly = []; $('endt').textContent = line('page_full'); $('endt').style.fontSize = $('endt').textContent.length > 26 ? 'clamp(15px,4.3vw,22px)' : 'clamp(18px,5.2vw,27px)'; $('endtxt').textContent = G.best ? G.best.text : line('page_blank'); $('end').querySelector('.sig').hidden = !G.best; $('share').hidden = !G.best; $('count').innerHTML = `היום סידרתם לנויה <b>${G.lines}</b> ${G.lines === 1 ? 'תובנה' : 'תובנות'}<small>${G.score} נקודות${rec && G.score ? ' · שיא אישי' : ''}</small>`; show('end'); mode = 'end'; saved(); heroes(); });
  }
  const turn = () => { if (mode === 'play' && (!tut || tut.can('turn'))) { if (G.turn()) { G.turnAt = clock; rest = 0; play('turn', .8, 2); if (tut) tut.did('turn'); } else play('no', .75); } };
  const shift = (d) => { if (mode === 'play' && (!tut || tut.can('move')) && G.move(d)) { G.slide = -d * .6; rest = 0; play('slide', .75, 2); if (tut) tut.did('move'); return true; } return false; };
  const slam = () => { if (mode === 'play' && (!tut || tut.can('drop'))) { while (G.down()); acc = 0; land(true); if (tut) tut.did('drop'); } };

  // ---- one thumb: drag = move, tap = the other side, swipe down = put down
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { wake(); if (mode === 'say') { if (say && clock > say.skip) say.end = clock; return; } if (mode !== 'play') return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: G.x, t: performance.now(), far: false, used: false }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || mode !== 'play' || drag.used) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 11) drag.far = true;
    if (dy > 46 && dy > Math.abs(dx) * 1.4 && performance.now() - drag.t < 420) { drag.used = true; return slam(); }
    const want = drag.x0 + Math.round(dx / (C * .92)); let n = 0; while (drag && G.cur && want !== G.x && n++ < 6 && shift(Math.sign(want - G.x)));
    if (drag && performance.now() - drag.t > 420 && Math.abs(dy) > 20) { drag.y = e.clientY; drag.t = performance.now(); drag.far = true; }
  });
  const up = (e) => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (e.type === 'pointerup' && !d.far && !d.used && performance.now() - d.t < 450) turn(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') { if (tut) return endTut(); if (mode === 'play') return pause(); if (mode === 'pause') return resume(); }
    if ((e.code === 'Space' || e.code === 'Enter') && tut && tut.btn) { e.preventDefault(); return tut.nextStep(); }
    if (e.code === 'ArrowLeft') shift(-1); else if (e.code === 'ArrowRight') shift(1); else if (e.code === 'ArrowDown') { e.preventDefault(); slam(); } else if (e.code === 'Space' && mode === 'play') { e.preventDefault(); turn(); } else if (e.code === 'KeyX') toss();
  });

  // ---- the tutorial: her first line in a few seconds, every move tried for real, its own page, no score kept
  function startTut() {
    const real = G; const T = new E.Game(words, 'tut'); G = T; T.throws = 3; fly = []; fx = [];
    const side = (a, k, id, f) => { const L = E.run(a)[2]; return { a, k, run: E.run(a), e: id, t: words[E.NAME[k]][+id.slice(1)][E.FORM[L]] }; };
    T.put(side(['xxx'], 'm', 'm0'), 0, E.H - 1); T.put(side(['x'], 'g', 'g0'), 5, E.H - 1);
    const note = (a, b) => ({ name: 'two', s: [a, b], f: 0 });
    T.cur = note(side(['xx'], 'l', 'l0'), side(['xx'], 'g', 'g3')); T.x = 1; T.y = 1; T.next = note(side(['xx'], 'm', 'm3'), side(['xx'], 'l', 'l4')); mode = 'play'; acc = 0;
    const steps = [
      { t: 'גררו את המחשבה לרווח', do: 'move', ok: () => T.x === 3, hand: 'drag' },
      { t: 'החלקה למטה מניחה', do: 'drop', hand: 'down', land: true },
      { t: 'הקשה הופכת את הפתק', do: 'turn', hand: 'tap', pre: () => { T.spawn(); } },
      { t: 'שלושה צבעים בשורה - תובנה שלמה', btn: true, legend: true },
      { t: 'לא מתאים? זה לא מדויק לי', do: 'toss', spot: 'bar' },
    ];
    let i = -1; const hand = $('hand');
    tut = {
      btn: false, steps, at: () => i, can: (a) => steps[i] && steps[i].do === a,
      did(a) { const s = steps[i]; if (!s || s.do !== a || (s.ok && !s.ok()) || s.land) return; play('pen', .8, 2); drag = null; in_(.25, () => tut && tut.nextStep()); s.do = null; hand.hidden = true; },
      landed() { in_(.1, () => tut && tut.nextStep()); },
      nextStep() { i++; if (i >= steps.length) return endTut(); const s = steps[i]; tut.btn = !!s.btn; mode = 'play'; if (s.pre) s.pre(); card(s); },
      real,
    };
    function card(s) {
      const el = $('tut'); el.innerHTML = `<div class="paper"><b></b><div class="lg"></div><div class="r">${s.btn ? `<button id="tnext">${s.last ? 'התחלה' : 'הבא'}</button>` : ''}<span>${i + 1} / ${steps.length}</span><button id="tskip">דילוג</button></div></div>`;
      el.querySelector('b').textContent = s.t; el.style.top = ''; el.style.bottom = ''; if (s.btn) el.style.top = BY + C * 2 + 'px'; else el.style.top = BY + C * 3.4 + 'px'; el.hidden = false;
      if (s.legend) { const d = document.createElement('div'); d.style.cssText = 'display:flex;justify-content:center;gap:10px;margin-top:8px'; [['m', 'הרגע'], ['l', 'הקפיצה'], ['g', 'הנחיתה']].forEach(([k, t]) => { const sp = sprite([[0, 0], [1, 0]], k, t, [0, 0, 2], 7), c = sp.o; const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; q.style.cssText = 'position:static;width:92px;height:auto'; q.getContext('2d').drawImage(c, 0, 0); d.append(q); }); el.querySelector('b + div').after(d); }
      const n = $('tnext'); if (n) n.onclick = () => { wake(); tut && tut.nextStep(); }; $('tskip').onclick = () => { wake(); endTut(); };
      hand.hidden = !s.hand; tut.hand = s.hand; tut.h0 = clock;
      $('bar').style.boxShadow = s.spot === 'bar' ? '0 0 0 4px #f3d594,0 0 40px #f3d594' : ''; $('bar').style.borderRadius = '18px';
    }
    tut.nextStep();
  }
  function endTut() { if (!tut) return; const again = tut.real; tut = null; say = null; later = []; fly = []; drop = null; $('tut').hidden = true; $('hand').hidden = true; $('sent').hidden = true; $('bar').style.boxShadow = ''; LS.set('shlomiverse:not-precise:seen', 1); G = again; mode = 'play'; acc = 0; rest = 0; drag = null; speak('', 1); hudScore(); if (!G.cur) spawn(); }
  function hands() { if (!tut || $('hand').hidden || mode !== 'play' || !G.cur) return; const k = ((clock - tut.h0) % 1.6) / 1.6, e = Math.min(1, k * 1.6), h = $('hand'), x = BX + (G.x + 1) * C, y = BY + (G.y + .6) * C; const tx = tut.hand === 'drag' ? (3 - G.x) * C * e : 0, ty = tut.hand === 'down' ? C * 2.4 * e : 0; h.style.left = x + tx + 'px'; h.style.top = y + ty + 'px'; h.style.transform = tut.hand === 'tap' ? `scale(${k < .3 ? .8 : 1})` : ''; h.style.opacity = k > .8 ? 1 - (k - .8) * 5 : 1; }

  // ---- screens
  function show(id) { for (const s of ['menu', 'paused', 'end']) $(s).hidden = s !== id; const play_ = id !== 'menu' && id !== 'end'; $('hud').hidden = !play_; $('bar').hidden = !play_; if (id) { $('sent').hidden = true; } }
  function menu() { mode = 'menu'; G = null; tut = null; say = null; later = []; $('tut').hidden = true; $('hand').hidden = true; stopMusic(); const b = +LS.get('shlomiverse:not-precise:best') || 0; $('rec').textContent = b ? `השיא: ${b} נקודות` : ''; show('menu'); heroes(); }
  // a painted screen: the picture covers the phone, the words sit in its empty faces (boxes in parts of the picture); a short screen slides the picture up
  const FACES = { menu: { tt: [.497, .014, .99, .29], tx: [.145, .468, .855, .705], need: 128, foot: .715 }, end: { tt: [.54, .012, .97, .175], tx: [.17, .365, .87, .575], need: 176, foot: .637 } };
  function heroes() {
    for (const id of ['menu', 'end']) {
      const el = $(id); if (el.hidden) continue;
      const F = FACES[id], W = app.clientWidth, H = app.clientHeight, sT = inset('--safe-t'), sB = inset('--safe-b'), bt = el.querySelector('.btns'), need = Math.max(H < 600 ? 0 : F.need, [...bt.children].filter((c) => c.offsetHeight).reduce((n, c) => n + c.offsetHeight + (H < 600 ? 6 : 10), 8)) + sB, w = Math.max(W, H / 2), h = w * 2, x0 = (W - w) / 2;
      const up = Math.max(0, Math.min(F.foot * h + 4 - (H - need), F.tx[1] * h - sT - 8)), y0 = -up;
      el.style.backgroundImage = `url(assets/hero-${id === 'menu' ? 'start' : 'end'}.webp?v=${V})`; el.style.backgroundSize = `${w}px ${h}px`; el.style.backgroundPosition = `${x0}px ${y0}px`;
      const box = (q, b, lim) => { const l = Math.max(8, x0 + b[0] * w), r = Math.min(W - 8, x0 + b[2] * w), t = y0 + b[1] * h, m = Math.min(y0 + b[3] * h, lim || 1e9); q.style.cssText = `left:${l}px;width:${r - l}px;top:${t}px;height:${m - t}px`; };
      el.querySelector('.tx').classList.remove('sheet'); const tt = el.querySelector('.tt'), tx = el.querySelector('.tx');
      box(tt, F.tt); tt.style.top = Math.max(y0 + F.tt[1] * h, sT + 8) + 'px'; tt.style.visibility = up > h * .06 ? 'hidden' : ''; box(tx, F.tx, H - need - 4);
      bt.style.top = Math.min(y0 + F.foot * h + 4, H - need) + 'px'; bt.style.bottom = sB + 8 + 'px';
      const ts = id === 'menu' ? [$('note')] : [$('endtxt')], ok = () => [...tx.children].reduce((n, c) => n + c.offsetHeight, 0) + 6 <= tx.clientHeight - (tx.classList.contains('sheet') ? 34 : 0) && ts.every((q) => q.scrollWidth <= q.clientWidth + 1), size = (f) => ts.forEach((q, i) => (q.style.fontSize = f * (i ? 1.12 : 1) + 'px'));
      ts[0].hidden = false; let f = id === 'menu' ? 34 : 40; size(f); while (!ok() && f > 14) size(f -= .5);
      // a small phone: the whole note on a bigger torn page of its own, her picture above it
      tx.classList.remove('sheet'); if ((!ok() || W / H > .75) && id === 'menu' && H >= 480) { const k = W / H > .75 ? .4 : .345; el.style.backgroundPosition = `${x0}px 0px`; tt.style.visibility = ''; tt.style.top = sT + 6 + 'px'; tt.style.height = H * .325 + 'px'; tx.classList.add('sheet'); tx.style.cssText = `left:4px;right:4px;width:auto;top:${Math.round(H * k)}px;height:${Math.round(H - need - 2 - H * k)}px`; bt.style.top = H - need + 'px'; f = W / H > .75 ? 30 : 20; size(f); while (!ok() && f > 13.5) size(f -= .25); }
      // the verse's frame on a computer, wide and short: her sentence on a page of its own, her face above it when there's room
      const floor = () => { const y = H - need - 34; el.style.backgroundImage = `linear-gradient(#5a1a2c00 ${y}px,#5a1a2c ${y + 34}px),` + el.style.backgroundImage; el.style.backgroundSize = `100% 100%,${w}px ${h}px`; el.style.backgroundPosition = `0 0,${x0}px 0px`; };
      if (id === 'menu' && tx.classList.contains('sheet') && W / H > .75) floor();
      if (id === 'end' && W / H > .75) { const t = H >= 480 ? Math.round(H * .4) : 4; el.style.backgroundPosition = `${x0}px 0px`; tt.style.visibility = 'hidden'; tx.classList.add('sheet'); tx.style.cssText = `left:${x0 < 0 ? 4 : 10}px;right:10px;width:auto;top:${t}px;height:${Math.round(H - need - 2 - t)}px`; bt.style.top = H - need + 'px'; f = 34; size(f); while (!ok() && f > 13.5) size(f -= .25); floor(); }
      if (!ok() && id === 'menu') { ts[0].hidden = true; f = 24; size(f); while (!ok() && f > 14) size(f -= .5); }
    }
  }
  let was = 'play';
  function pause() { if (mode !== 'play' && mode !== 'say') return; was = mode; mode = 'pause'; drag = null; show('paused'); if (SND.mv) SND.mv.gain.value = .12; }
  function resume() { if (mode !== 'pause') return; mode = was; show(null); if (was === 'say' && say) $('sent').hidden = false; if (SND.mv) SND.mv.gain.value = .5; wake(); }
  // fromApp: the app's button leaves a mark; it's read once and removed, and counts only in the page that button opened, straight away
  // (a phone: the game's slide + its play button = two steps of history). Kept on the frame itself, so a round reloaded in place keeps it.
  // Noya's app: one more layer before a simple action (never before a first game), the saved insight, and the way back to the app
  const NL = (a, f) => (window.Noya ? Noya.ask(a, f) : f()), saved = () => { const t = G && G.best ? $('endtxt').textContent : '', on = !!(window.Noya && t && Noya.has(t)); $('save').hidden = !window.Noya || !t; $('save').disabled = on; $('save').textContent = on ? (Noya.words && Noya.words.saved_where) || 'נשמר' : 'לשמור'; };
  const act = (a) => window.track && track('act', SLUG + '-' + a);   // counted: what was done
  const fromApp = () => {
    try {
      const raw = sessionStorage.getItem('hanoya:from'), f = JSON.parse(raw), me = window.frameElement; sessionStorage.removeItem('hanoya:from'); if (!me) return false;
      if (me.dataset.hanoya) return true;
      const tw = window.top, nv = tw.performance.getEntriesByType('navigation')[0];
      if (!f || Date.now() - f.t > 180000 || tw.history.length > f.n + 2 || !/\/play\/noya-games-not-precise/.test(nv.name)) return false;
      me.dataset.hanoya = 1; return true;
    } catch (e) { return false; }
  };
  if (fromApp()) { act('from-app'); const b = $('back'); b.href = '/hanoya/app/'; b.removeAttribute('data-verse-back'); b.lastChild.textContent = 'אני היום'; b.querySelector('img').src = `assets/logo.webp?v=${V}`; }
  const tap = (id, f) => $(id).addEventListener('click', () => { wake(); f(); });
  tap('play', newRound); tap('again', () => NL('again', () => { act('again'); newRound(); })); tap('save', () => NL('save', () => { if (window.Noya && Noya.save($('endtxt').textContent)) { act('save'); saved(); } })); tap('again2', () => { tut = null; $('tut').hidden = true; $('hand').hidden = true; newRound(); }); tap('cont', resume); tap('pause', pause); tap('menu2', menu); tap('menu3', menu); tap('toss', toss); tap('snd', () => mute(1)); tap('snd2', () => mute(1)); tap('how', () => { newRound(); if (!tut) startTut(); });
  // the share picture: her sentence on the page, signed, and the game's title under it
  function card() {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), bg = x.createLinearGradient(0, 0, 0, 1350); bg.addColorStop(0, '#a8485a'); bg.addColorStop(1, '#5a1a2c'); x.fillStyle = bg; x.fillRect(0, 0, 1080, 1350); x.drawImage(img.page, 110, 50, 860, 930);
    x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#7a1f38'; let f = 98, L; const t = $('endtxt').textContent; do { f -= 2; x.font = `700 ${f}px Print,serif`; L = lines(x, t, 690); } while (L.length * f * 1.22 > 560 || L.some((q) => x.measureText(q).width > 690)); L.forEach((q, i) => x.fillText(q, 540, 470 + f * .3 + (i - (L.length - 1) / 2) * f * 1.22));
    x.fillStyle = '#a8741a'; x.font = '700 64px Print,serif'; x.fillText('נויה', 540, 880); const w = 390, h = w * img.title.height / img.title.width; x.drawImage(img.title, 540 - w / 2, 1010, w, h); return c;
  }
  tap('share', () => NL('share', async () => { act('share'); if (window.Noya) return Noya.share(card(), 'noya.png');
    const c = card();
    const b = await new Promise((r) => c.toBlob(r, 'image/png')), file = new File([b], 'noya.png', { type: 'image/png' }); try { if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'noya.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }));
  addEventListener('pointerdown', wake, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (SND.ctx) SND.ctx.suspend().catch(() => {}); } else if (SND.ctx) SND.ctx.resume().catch(() => {}); });
  addEventListener('pagehide', () => { if (SND.ctx) SND.ctx.suspend().catch(() => {}); });
  const re = () => { layout(); heroes(); }; addEventListener('resize', re); addEventListener('verseframe', () => setTimeout(re, 30));
  document.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  // ---- the clock: everything runs on game time, so pause stops all of it and tests can fast-forward
  function step(dt) {
    if (mode === 'load' || mode === 'menu' || mode === 'pause' || mode === 'end' || !G) return; clock += dt;
    for (const p of G.pieces) if (p.lift) p.lift = Math.max(0, p.lift - dt * 12); if (G.slide) G.slide = Math.abs(G.slide) < .05 ? 0 : G.slide * Math.pow(.0001, dt * 2);
    const due = later.filter((l) => l.at <= clock); later = later.filter((l) => l.at > clock); due.forEach((l) => l.f());
    if (say && clock >= say.end) { const n = say.next; n(); }
    if (mode === 'play' && G.cur) {
      acc += dt; const r = rowT(); if (acc >= r) { if (G.down()) { acc -= r; rest = 0; if (acc > r) acc = 0; } else { rest += dt; acc = r; if (rest > .4) land(false); } }
      const high = G.pieces.reduce((m, p) => Math.min(m, ...p.c.map((q) => q[1])), E.H); if (!tut && high <= 1 && clock > warnAt) { warnAt = clock + 2.2; play('warn', .8); }
    }
    fx = fx.filter((p) => clock - p.t < p.d);
  }
  let lastT = 0; function frame(t) { const dt = Math.min(.05, (t - lastT) / 1000 || 0); lastT = t; if (!API.manual) step(dt); if (mode !== 'menu' && mode !== 'load') { draw(); hands(); } requestAnimationFrame(frame); }
  const API = window.NOTPRECISE = { speak, played: [], SND, get mode() { return mode; }, get G() { return G; }, get tut() { return tut; }, get say() { return say; }, get shown() { return shown; }, get line() { return G && G.lastText; }, get geo() { return { C, BX, BY, VW, VH, top, bot }; }, photo: (a, k, t) => { const cells = E.cellsOf(a); sprites.clear(); const s = sprite(cells, k, t, E.run(a), 7), F = LASTFIT, out = outline(cells, 7), m = document.createElement('canvas').getContext('2d'); m.font = `600 ${F.f}px ${HE}`; m.direction = 'rtl'; m.textAlign = 'center'; m.textBaseline = 'middle'; let air = 1e9; F.L.forEach((q, i) => { const b = m.measureText(q), y = F.cy + (i - (F.L.length - 1) / 2) * F.f * F.gap, l = F.cx - b.actualBoundingBoxLeft * F.sx, r = F.cx + b.actualBoundingBoxRight * F.sx, u = y - b.actualBoundingBoxAscent, d = y + b.actualBoundingBoxDescent; for (let n = 0; n < out.length; n++) { const A = out[n], B = out[(n + 1) % out.length]; for (let z = 0; z < 4; z++) { const x = (A[0] + (B[0] - A[0]) * z / 4) * C, yy = (A[1] + (B[1] - A[1]) * z / 4) * C; const dx = Math.max(l - x, 0, x - r), dy = Math.max(u - yy, 0, yy - d); air = Math.min(air, Math.hypot(dx, dy)); } } }); return { s, f: F.f, sx: F.sx, n: F.L.length, air }; },
    card: () => card().toDataURL('image/png'), step, fit: (t, run) => { const c = document.createElement('canvas').getContext('2d'); return fit(c, t, room(run), C - 2 * AIR()); }, newRound, menu, endTut, shift, turn, slam, toss, manual: false };
  const load = (n, u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[n] = i; ok(); }; i.onerror = () => no(new Error(u)); i.src = u; });
  Promise.all([fetch(`words.json?v=${V}`).then((r) => r.json()).then((w) => (words = w)), fetch('/hanoya/app/app.json?v=2').then((r) => r.json()).then((a) => { if (a.daily && a.daily.length) APP = a; }).catch(() => {}), ...['page', 'paper-m', 'paper-l', 'paper-g'].map((n) => load(n, `assets/${n}.webp?v=${V}`)), document.fonts.load('600 20px Noya', 'שלום'), document.fonts.load('700 20px Print', 'שלום'), load('title', `assets/title.webp?v=${V}`), load('hero', `assets/hero-start.webp?v=${V}`)]).then(() => {
    $('note').textContent = daily(); ['panel-plain', 'panel-rich', 'hero-end'].forEach((n) => { new Image().src = `assets/${n}.webp?v=${V}`; }); [1, 2, 3, 4].forEach((n) => { new Image().src = `assets/face${n}.webp?v=${V}`; }); layout(); mute(); $('load').hidden = true; menu(); requestAnimationFrame(frame); fetchSounds();
  }).catch((e) => { $('load').textContent = 'לא נטען. אפשר לרענן.'; console.error(e); });
})();
