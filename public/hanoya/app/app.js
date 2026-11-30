// Noya's app: four tabs. Every word comes from app.json (his words are exact) and episodes.json.
// the mark that says 'came from the app' is the game's to read; standing in the app again, it is gone (before any wait: pageshow may pass first)
const unmark = () => { try { sessionStorage.removeItem('hanoya:from'); } catch (_) {} }; unmark(); addEventListener('pageshow', unmark);
(async () => {
  const $ = (i) => document.getElementById(i), N = window.Noya, G = '/noya-games/not-precise/', TABS = ['home', 'vision', 'episodes', 'insights'];
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const [W, EPS] = await Promise.all([N.ready, fetch('episodes.json?v=1').then((r) => r.json())]);
  if (!W) { $('home').append(el('p', 'lead', 'לא נטען. אפשר לרענן.')); return; }
  const IM = {}, img = (n, src) => IM[n] || (IM[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
  const act = (a) => window.track && track('act', 'hanoya-app-' + a);   // counted: what was done, never what was written
  const loaded = {}, keep = (n, src) => img(n, src).then((i) => (loaded[n] = i));
  const n = N.nth(), btn = (cls, t, f) => { const b = el('button', cls, t); b.type = 'button'; b.onclick = f; return b; };

  // ---- אני היום
  {
    const H = $('home'), pic = el('div', 'pic'), lg = el('img'); lg.src = G + 'assets/logo.webp?v=5'; lg.alt = 'הנויה'; pic.append(lg);
    const inn = el('div', 'in'), note = el('div', 'note'); note.append(el('small', '', W.home.daily_label), el('div', '', W.daily[n % W.daily.length]));
    const game = el('div', 'game'), ti = el('img'); ti.src = G + 'assets/title.webp?v=5'; ti.alt = W.home.game_title; const go = el('a', 'gold', W.home.game_button); go.href = '/play/noya-games-not-precise'; go.id = 'go'; go.onclick = () => { act('game'); try { sessionStorage.setItem('hanoya:from', JSON.stringify({ t: Date.now(), n: history.length })); } catch (e) {} }; game.append(ti, el('p', '', W.home.game_sub), go);
    const last = el('div', 'card'), im = el('div', 'im'), tx = el('div', 'tx'); im.style.backgroundImage = 'url(img/ep0.webp?v=1)'; tx.append(el('small', '', W.home.last_episode), el('div', '', EPS[0].title), btn('go', W.buttons.episode, () => openEp(EPS[0]))); last.append(im, tx);
    inn.append(note, game, last); H.append(pic, inn);
  }
  function openEp(e) { N.ask('episode', () => { act('episode'); location.href = `/hanoya/episodes/${e.n}/`; }); }
  // ---- הפרקים
  {
    const P = $('episodes'); P.append(el('h1', '', W.tabs[2]), el('p', 'lead', W.episodes_sub));
    EPS.forEach((e, i) => { const c = el('div', 'card'), im = el('div', 'im'), tx = el('div', 'tx'); im.style.backgroundImage = `url(img/ep${i % 4}.webp?v=1)`; tx.append(el('div', '', e.title), btn('go', W.buttons.episode, () => openEp(e))); c.append(im, tx); P.append(c); });
  }
  // ---- התובנות שלי
  function insights() {
    const P = $('insights'); P.textContent = ''; P.append(el('h1', '', W.tabs[3])); const mine = N.insights();
    const card = (t, own) => { const c = el('div', 'ins'), r = el('div', 'r'); c.append(el('div', '', t)); r.append(btn('line', W.buttons.share, () => N.ask('share', () => { act('insight-share'); shareText(t); }))); if (own) r.append(btn('line', W.buttons.delete, () => { act('insight-delete'); N.remove(t); insights(); })); c.append(r); return c; };
    const today = W.insights_daily[n % W.insights_daily.length];
    [today, ...W.insights_fixed].forEach((t) => P.append(card(t)));
    const s = el('div', 'sec', W.insights_saved_label); s.append(el('small', '', W.saved_where)); P.append(s);
    if (!mine.length) { const c = el('div', 'ins'); c.append(el('div', '', W.insights_empty)); P.append(c); } else mine.forEach((q) => P.append(card(q.t, true)));
  }
  const wrap = (x, t, w) => { const L = ['']; for (const q of t.split(' ')) { const m = (L[L.length - 1] + ' ' + q).trim(); if (L[L.length - 1] === '' || x.measureText(m).width <= w) L[L.length - 1] = m; else L.push(q); } return L; };
  function text(x, t, cx, cy, w, h, max, color) { let f = max + 2, L; do { f -= 2; x.font = `700 ${f}px Print,serif`; L = wrap(x, t, w); } while (f > 16 && (L.length * f * 1.2 > h || L.some((q) => x.measureText(q).width > w))); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; L.forEach((q, i) => x.fillText(q, cx, cy + (i - (L.length - 1) / 2) * f * 1.2)); return f; }
  const sheet = () => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#a8364c'); g.addColorStop(1, '#4c1022'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350); return [c, x]; };
  function textCard(t) { const [c, x] = sheet(); if (loaded.page) x.drawImage(loaded.page, 110, 60, 860, 960); text(x, t, 540, 480, 690, 600, 84, '#7a1f38'); x.font = '700 62px Print,serif'; x.fillStyle = '#a8741a'; x.fillText('נויה', 540, 890); if (loaded.logo) x.drawImage(loaded.logo, 350, 1050, 380, 380 * loaded.logo.height / loaded.logo.width); return c; }
  const shareText = (t) => N.share(textCard(t), 'noya.png');

  // ---- הוויז׳ן שלי: six places around her photo
  const PL = [[2, 2, 46.5, 28], [51.5, 2, 46.5, 28], [1, 33.5, 31.5, 36], [67.5, 33.5, 31.5, 36], [2, 72.5, 46.5, 26.5], [51.5, 72.5, 46.5, 26.5]], ME = [34, 33, 32, 36.5], VK = 'hanoya:vision';
  const blank = () => ({ s: [null, null, null, null, null, null], done: null }); let V = N.get(VK, null); if (!V || !Array.isArray(V.s) || V.s.length !== 6) V = blank(); V.s = V.s.map((q) => (q && W.vision.wishes[q.w] && W.vision.who[q.a] ? q : null));
  const saveV = () => N.set(VK, V), full = () => V.s.every(Boolean); let lastReply = -1;
  function vision() {
    const P = $('vision'); P.textContent = ''; P.classList.toggle('done', !!V.done); P.append(el('h1', '', W.vision.title)); if (!V.done) P.append(el('p', 'lead', W.vision.line));
    const B = el('div'); B.id = 'board';
    V.s.forEach((q, i) => { const s = el('div', 'slot' + (q ? ' on' : '')); s.dataset.i = i; const [l, t, w, h] = PL[i]; s.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${h}%`; if (q) { const c = el('div', 'pc'), im = el('div', 'im'); if (V.fresh !== i) c.style.animation = 'none'; im.style.backgroundImage = `url(img/wish${q.w}.webp?v=1)`; c.append(im, el('b', '', W.vision.wishes[q.w][0]), el('i', '', W.vision.who[q.a])); s.append(el('div', 'pin'), c); } B.append(s); });
    delete V.fresh; const me = el('div'); me.id = 'me'; me.style.cssText = `left:${ME[0]}%;top:${ME[1]}%;width:${ME[2]}%;height:${ME[3]}%`; me.append(el('div', 'pin')); me.setAttribute('role', 'img'); me.setAttribute('aria-label', 'נויה שנקר'); me.addEventListener('pointerdown', (e) => { e.preventDefault(); const x = e.clientX, y = e.clientY, id = e.pointerId, mv = (m) => { if (m.pointerId === id && Math.hypot(m.clientX - x, m.clientY - y) > 8) { off(); me.classList.remove('shake'); void me.offsetWidth; me.classList.add('shake'); } }, off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); }; addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off); }); B.append(me); P.append(B);
    if (V.done) { const v = el('div'); v.id = 'vend'; const note = el('div', 'note'); note.append(el('div', '', V.done), el('div', 'sig', 'נויה')); const r = el('div', 'r'); r.append(btn('gold', W.buttons.share, () => N.ask('share', () => { act('vision-share'); N.share(visionCard(), 'noya-vision.png'); })), btn('line', W.buttons.vision_again, wipe)); v.append(note, r); P.append(v); }
    else if (full()) { const v = el('div'); v.id = 'vend'; v.append(btn('gold', W.vision.done_button, () => { act('vision-done'); V.done = W.vision.done[Math.random() * W.vision.done.length | 0]; saveV(); vision(); })); P.append(v); }
    else { const T = el('div'); T.id = 'tray'; W.vision.wishes.forEach((w, i) => { if (V.s.some((q) => q && q.w === i)) return; const b = el('button', 'w'), im = el('div', 'im'); b.type = 'button'; b.dataset.w = i; im.style.backgroundImage = `url(img/wish${i}.webp?v=1)`; b.append(im, el('b', '', w[0])); drag(b, i); T.append(b); }); P.append(T); T.scrollLeft = scrollAt; T.onscroll = () => (scrollAt = T.scrollLeft); }
  }
  let scrollAt = 0;
  // tap a wish = the first free place; lift it up onto the board = the nearest free place (sideways scrolls the tray)
  function drag(b, w) {
    let st = null;
    b.addEventListener('pointerdown', (e) => { st = { x: e.clientX, y: e.clientY, id: e.pointerId, g: null, t: Date.now() }; });
    b.addEventListener('pointermove', (e) => { if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; if (!st.g && dy < -14 && Math.abs(dy) > Math.abs(dx)) { const r = b.getBoundingClientRect(); st.g = b.cloneNode(true); st.g.classList.add('ghost'); st.g.style.width = r.width + 'px'; st.g.style.height = r.height + 'px'; st.ox = st.x - r.left; st.oy = st.y - r.top; document.body.append(st.g); b.style.opacity = .35; try { b.setPointerCapture(st.id); } catch (_) {} } if (st.g) { e.preventDefault(); st.g.style.left = e.clientX - st.ox + 'px'; st.g.style.top = e.clientY - st.oy + 'px'; } });
    const end = (ok) => (e) => { if (!st || e.pointerId !== st.id) return; const s = st; st = null; b.style.opacity = ''; if (s.g) { s.g.remove(); b.dataset.drag = 1; setTimeout(() => delete b.dataset.drag, 50); const r = $('board').getBoundingClientRect(); if (ok && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { const fr = [...document.querySelectorAll('.slot:not(.on)')].map((q) => { const z = q.getBoundingClientRect(); return [Math.hypot(z.left + z.width / 2 - e.clientX, z.top + z.height / 2 - e.clientY), +q.dataset.i]; }).sort((p, q) => p[0] - q[0])[0]; if (fr) ask(w, fr[1]); } } };
    b.addEventListener('pointerup', end(true)); b.addEventListener('pointercancel', end(false));
    b.addEventListener('click', () => { if (!b.dataset.drag) ask(w, V.s.findIndex((q) => !q)); });
    b.addEventListener('touchmove', (e) => { if (st && st.g) e.preventDefault(); }, { passive: false });
  }
  function ask(w, i) {
    if (i < 0 || V.s[i] || document.querySelector('.ov')) return; const o = el('div', 'ov'), box = el('div'); box.append(el('p', '', W.vision.ask));
    const pool = W.vision.who.map((_, k) => k).sort(() => Math.random() - .5).slice(0, 4);
    pool.forEach((a) => box.append(btn('', W.vision.who[a], () => { let k; do k = Math.random() * W.vision.who_replies.length | 0; while (k === lastReply); lastReply = k; box.textContent = ''; box.append(el('p', 'rep', W.vision.who_replies[k])); let fin = false; const go = () => { if (fin) return; fin = true; o.remove(); V.s[i] = { w, a }; saveV(); act('wish'); V.fresh = i; vision(); }; setTimeout(() => (o.onclick = go), 350); setTimeout(go, 2200); })));
    o.append(box); $('app').append(o);
  }
  // a new board asks first: the place the wishes took is not given back
  function wipe() { if (document.querySelector('.ov')) return; const o = el('div', 'ov'), box = el('div'); box.append(el('p', '', 'להתחיל לוח חדש? הלוח הזה יימחק.'), btn('', 'לוח חדש', () => { act('vision-new'); o.remove(); V = blank(); saveV(); vision(); }), btn('', 'להשאיר', () => o.remove())); o.append(box); $('app').append(o); }
  function visionCard() {
    const [c, x] = sheet(), bx = 70, by = 50, bw = 940, bh = 930, I = loaded.board; if (I) { const s = 46, d = 46, sx = [0, s, I.width - s], sw = [s, I.width - 2 * s, s], dx = [bx, bx + d, bx + bw - d], dw = [d, bw - 2 * d, d], sy = [0, s, I.height - s], sh = [s, I.height - 2 * s, s], dy = [by, by + d, by + bh - d], dh = [d, bh - 2 * d, d]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) x.drawImage(I, sx[i], sy[j], sw[i], sh[j], dx[i], dy[j], dw[i] + 1, dh[j] + 1); }
    const ix = bx + 40, iy = by + 40, iw = bw - 80, ih = bh - 80, cover = (im, X, Y, Wd, Hd, top) => { if (!im) return; const k = Math.max(Wd / im.width, Hd / im.height), w = Wd / k, h = Hd / k; x.drawImage(im, (im.width - w) / 2, top ? 0 : (im.height - h) / 2, w, h, X, Y, Wd, Hd); }, pin = (X, Y) => loaded.pin && x.drawImage(loaded.pin, X - 20, Y - 20, 40, 40);
    V.s.forEach((q, i) => { if (!q) return; const X = ix + PL[i][0] / 100 * iw, Y = iy + PL[i][1] / 100 * ih, w = PL[i][2] / 100 * iw, h = PL[i][3] / 100 * ih; x.save(); x.shadowColor = '#2a0813aa'; x.shadowBlur = 16; x.shadowOffsetY = 6; x.fillStyle = '#fdf1e2'; x.fillRect(X, Y, w, h); x.restore(); const t = h * .36; cover(loaded['w' + q.w], X + 9, Y + 9, w - 18, h - t - 9); text(x, W.vision.wishes[q.w][0], X + w / 2, Y + h - t * .66, w - 18, t * .5, 34, '#5a1a2c'); text(x, W.vision.who[q.a], X + w / 2, Y + h - t * .22, w - 14, t * .42, 25, '#9b5a1c'); pin(X + w / 2, Y); });
    { const X = ix + ME[0] / 100 * iw, Y = iy + ME[1] / 100 * ih, w = ME[2] / 100 * iw, h = ME[3] / 100 * ih; x.fillStyle = '#d9a748'; x.fillRect(X - 8, Y - 8, w + 16, h + 16); cover(loaded.noya, X, Y, w, h, true); pin(X + w / 2, Y - 4); }
    text(x, V.done || '', 540, 1050, 900, 110, 46, '#fff3da'); x.font = '700 42px Print,serif'; x.fillStyle = '#f3cf82'; x.textAlign = 'center'; x.fillText('נויה', 540, 1138); if (loaded.logo) x.drawImage(loaded.logo, 430, 1172, 220, 220 * loaded.logo.height / loaded.logo.width); return c;
  }

  // ---- tabs (the address keeps the tab, so back and refresh work)
  const nav = document.querySelector('nav'); W.tabs.forEach((t, i) => { const b = btn('', '', () => { if (cur() !== i) { act('tab-' + TABS[i]); location.hash = TABS[i]; } }), im = el('img'); im.src = `img/tab${i}.webp?v=1`; im.alt = ''; b.append(im, el('span', '', t)); nav.append(b); });
  const cur = () => Math.max(0, TABS.indexOf(location.hash.slice(1)));
  function show() { const i = cur(); document.querySelectorAll('.ov').forEach((o) => o.remove()); TABS.forEach((t, k) => ($(t).hidden = k !== i)); [...nav.children].forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-current', k === i ? 'page' : 'false'); }); if (i === 1) { vision(); W.vision.wishes.forEach((_, k) => keep('w' + k, `img/wish${k}.webp?v=1`)); keep('board', 'img/board.webp?v=1'); keep('noya', 'img/noya.webp?v=1'); keep('pin', 'img/pin.webp?v=1'); } if (i === 3) insights(); $(TABS[i]).scrollTop = 0; }
  addEventListener('hashchange', show); addEventListener('pageshow', (e) => { if (e.persisted) show(); });
  keep('page', G + 'assets/page.webp?v=5'); keep('logo', G + 'assets/logo.webp?v=5'); document.fonts.load('700 20px Print', 'שלום'); show();
  window.NOYAAPP = { W, EPS, get V() { return V; }, textCard, visionCard, loaded, ready: true };
})();
