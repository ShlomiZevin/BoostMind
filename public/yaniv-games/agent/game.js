// הסוכן מבין לבד - Yaniv's Midrag game. You are Midrag's AI agent: Yaniv's huge voice message arrives in cards,
// send each one to the trade it really needs (rated on Midrag), and Tamir's Zoom shouting to "לא רלוונטי".
// His real face and voice (clips from the video) react to everything. Workshop: scripts/yaniv-games/agent/.
(() => {
'use strict';
const SLUG = 'agent', KEY = 'shlomiverse:agent:';
const AGENT_URL = 'https://wa.me/message/IX7JYZX4A4YOM1';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const FIELDS = window.FIELDS, CARDS = window.CARDS, LEVELS = window.LEVELS;
const LIVES = 3;
const params = new URLSearchParams(location.search);

// ---------- the day's seed (same messages for everyone today) ----------
const dayIL = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
function rngFrom(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- storage ----------
const ls = { get: (k) => { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(KEY + k, v); } catch (e) {} } };
const best = () => +(ls.get('best') || 0);
function saveBest(n) {
  if (n > best()) ls.set('best', String(n));
  const d = dayIL(), was = (ls.get('day') || '').split('|');
  if (was[0] !== d || +was[1] < n) ls.set('day', d + '|' + n);
}

// ---------- sound (WebAudio: wakes on every tap - iPhone) ----------
const SFX = { card: 3, ok: 3, bad: 2, ring: 2, hang: 2, tap: 2, tick: 0, level: 0, over: 0, win: 0, rec: 0 };
const VOICES = ['understands', 'louder', 'echo', 'thousand', 'laugh', 'relevant', 'tamir-stop', 'dont-shout', 'bye', 'more-info'];
let ac = null, master = null, musicGain = null, musicSrc = null, voiceSrc = null;
const buf = {}, lastVariant = {};
let soundOn = ls.get('snd') !== '0';
const fetched = {};
function fetchBytes(url) { return fetched[url] || (fetched[url] = fetch(url).then((r) => r.arrayBuffer())); }
function audioFiles() {
  const list = [];
  for (const [k, n] of Object.entries(SFX)) { if (n) for (let i = 1; i <= n; i++) list.push([k + i, 'assets/sfx/' + k + i + '.mp3']); else list.push([k, 'assets/sfx/' + k + '.mp3']); }
  for (const v of VOICES) list.push(['v:' + v, 'assets/voice/' + v + '.mp3?v=3']);
  list.push(['music', 'assets/sfx/music.mp3']);
  return list;
}
audioFiles().forEach(([, u]) => fetchBytes(u).catch(() => {}));   // download early
function buildAudio() {
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
  master = ac.createGain(); master.gain.value = soundOn ? 1 : 0; master.connect(ac.destination);
  musicGain = ac.createGain(); musicGain.gain.value = 0.55; musicGain.connect(master);
  for (const k of Object.keys(buf)) delete buf[k];
  musicSrc = null;
  audioFiles().forEach(([k, u]) => fetchBytes(u).then((ab) => ac.decodeAudioData(ab.slice(0))).then((b) => { buf[k] = b; if (k === 'music' && wantMusic) startMusic(); }).catch(() => {}));
}
function wake() {
  if (!ac) buildAudio();
  if (!ac) return;
  if (ac.state !== 'running') {
    ac.resume().catch(() => {});
    try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {}
    setTimeout(() => { if (ac && ac.state !== 'running' && ac.state !== 'closed') { try { ac.close(); } catch (e) {} ac = null; buildAudio(); } }, 400);
  }
}
buildAudio();   // (suspended until the first tap - but the sounds are decoded and ready by then)
['pointerdown', 'keydown', 'touchend'].forEach((e) => window.addEventListener(e, wake, { capture: true }));
function play(k, vol = 1) {
  if (!ac || !soundOn) return;
  let name = k;
  if (SFX[k]) { let i; do { i = 1 + Math.floor(Math.random() * SFX[k]); } while (SFX[k] > 1 && i === lastVariant[k]); lastVariant[k] = i; name = k + i; }
  if (window.__sndLog) window.__sndLog.push([performance.now(), name, vol]);   // (the promo recorder mixes the sounds back from this)
  const b = buf[name]; if (!b) return;
  const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = vol; s.buffer = b; s.connect(g); g.connect(master); s.start();
  return s;
}
let wantMusic = false;
function startMusic() { wantMusic = true; if (!ac || musicSrc || !buf.music) return; musicSrc = ac.createBufferSource(); musicSrc.buffer = buf.music; musicSrc.loop = true; musicSrc.connect(musicGain); musicSrc.start(); }
function stopMusic() { wantMusic = false; if (musicSrc) { try { musicSrc.stop(); } catch (e) {} musicSrc = null; } }
function duck(on) { if (musicGain && ac) musicGain.gain.setTargetAtTime(on ? 0.18 : 0.55, ac.currentTime, 0.08); }
function setSound(on) { soundOn = on; ls.set('snd', on ? '1' : '0'); $('#sndBtn').classList.toggle('off', !on); if (master) master.gain.value = on ? 1 : 0; }

// ---------- Yaniv: real clips (silent video) + his voice (WebAudio) ----------
const LINES = {
  understands: 'אתה מתאר לו מה הבעיה, והוא כבר מבין לבד',
  louder: 'דבר קצת יותר חזק, אני לא שומע אותך',
  echo: 'אמרת משהו? אה, לא, זה האקו',
  thousand: 'פי אלף יותר טוב ויותר שימושי מכל הסוכנים הדפוקים',
  laugh: 'מה אתה צוחק, יא טמבל? אתה יודע איזה כאבי תופת זה?',
  relevant: 'או, מצוין. סוף סוף מישהו ששואל אותי שאלות רלוונטיות',
  'tamir-stop': 'תמיר, תמיר, תמיר, תעצור!',
  'dont-shout': 'אל תדבר ככה',
  bye: 'אני יורד מהשיחה! ביי, ביי, ביי, להתראות! …שלחת את זה למידרג?',
  'more-info': 'כמה שיותר מידע אתה נותן לסוכן שלהם, יותר טוב',
};
const LOUD = { laugh: 1, 'tamir-stop': 1, bye: 1, louder: 1 };
const clipUrl = {};
VOICES.concat(['idle', 'idle2']).forEach((n) => { const u = 'assets/clips/' + n + '.mp4?v=3'; clipUrl[n] = u;
  fetch(u).then((r) => r.blob()).then((b) => { clipUrl[n] = URL.createObjectURL(b); }).catch(() => {}); });
const vid = $('#vid');
let clipNow = null, clipEnd = 0, idleN = 0, lastClipAt = {};
function showVid(name, loop) { vid.loop = !!loop; if (vid.dataset.n !== name) { vid.dataset.n = name; vid.src = clipUrl[name]; } try { vid.currentTime = 0; } catch (e) {} const p = vid.play(); if (p) p.catch(() => {}); }
function idle() { clipNow = null; $('#yaniv').classList.remove('talk'); idleN++; showVid(idleN % 2 ? 'idle' : 'idle2', true); hideBubble(); duck(false); }   // (a quiet loop of him listening - never a frozen frame)
vid.addEventListener('ended', () => { if (clipNow) idle(); });
setInterval(() => { if (clipNow && Date.now() > clipEnd + 600) idle(); }, 300);   // (a clip that never fires 'ended')
function say(name, { force = false, min = 0 } = {}) {
  const now = Date.now();
  if (clipNow && !force) return false;
  if (min && now - (lastClipAt[name] || 0) < min * 1000) return false;
  lastClipAt[name] = now;
  if (voiceSrc) { try { voiceSrc.stop(); } catch (e) {} voiceSrc = null; }
  clipNow = name;
  showVid(name, false); $('#yaniv').classList.add('talk');
  voiceSrc = play('v:' + name);
  const dur = buf['v:' + name] ? buf['v:' + name].duration : 3;
  clipEnd = now + dur * 1000;
  duck(true);
  bubble(LINES[name], !!LOUD[name], dur);
  return true;
}
let bubbleT = 0;
function bubble(text, loud, dur) { const b = $('#bubble'); b.textContent = text; b.classList.toggle('loud', loud); b.classList.add('on'); clearTimeout(bubbleT); bubbleT = setTimeout(() => { if (!clipNow) hideBubble(); }, Math.max(1800, dur * 1000 + 300)); }
function hideBubble() { $('#bubble').classList.remove('on'); }

// ---------- the game ----------
const S = {
  mode: 'menu',            // menu | tut | play | panel | over
  lvl: 1, score: 0, lives: LIVES, streak: 0, sent: 0, cleared: 0,
  fields: [], deck: [], card: null, quotes: {}, rng: null, texts: {}, recT: 0, busy: false, tutWant: null,
};
let clock = 0; const timers = [];
const later = (sec, fn) => timers.push({ at: clock + sec, fn });
function runTimers() { for (let i = 0; i < timers.length; i++) if (timers[i].at <= clock) { const t = timers.splice(i--, 1)[0]; t.fn(); } }

// the board of each message: the new trade (ORDER - one more each message) + trades he already met, the ones Midrag's
// brief promotes picked more often; at most 5 trades + "לא רלוונטי"; same for everyone today
const ORDER = window.ORDER, PROMO = new Set(window.PROMO), boards = {};
const freshOf = (lvl) => (lvl >= 2 && lvl < ORDER.length ? [ORDER[lvl]] : []);
function levelFields(lvl) {
  if (boards[lvl]) return boards[lvl].slice();
  if (lvl === 1) return (boards[1] = ORDER.slice(0, 2)).slice();
  const r = rngFrom(SLUG + '|' + dayIL() + '|L' + lvl), fresh = freshOf(lvl);
  const known = ORDER.slice(0, Math.min(ORDER.length, lvl + 1)).filter((x) => !fresh.includes(x));
  const k = Math.min(5, lvl + 1), out = fresh.slice();
  const w = (x) => (PROMO.has(x) ? 3 : x === 'physio' ? 2 : 1) * (boards[lvl - 1] && boards[lvl - 1].includes(x) ? 0.6 : 1);
  while (out.length < k) {
    const pool = known.filter((x) => !out.includes(x)), tot = pool.reduce((s, x) => s + w(x), 0);
    let t = r() * tot, pick = pool[0];
    for (const x of pool) { t -= w(x); if (t <= 0) { pick = x; break; } }
    out.push(pick);
  }
  return (boards[lvl] = shuffle(out, r)).slice();
}
const cardTime = (lvl, tamir) => Math.max(3.6, 7 - 0.35 * (lvl - 1)) * (tamir ? 0.85 : 1);
function nextText(field) {
  const q = S.texts[field];
  if (!q || !q.length) S.texts[field] = shuffle(CARDS[field], S.rng);
  return S.texts[field].pop();
}
function buildLevel() {
  const f = S.fields = levelFields(S.lvl);
  const n = Math.min(14, 5 + S.lvl), nT = Math.max(1, Math.round(n * 0.2));
  const fresh = freshOf(S.lvl);
  const list = [];
  fresh.forEach((x) => { list.push(x, x); });
  for (let i = 0; i < nT; i++) list.push('tamir');
  while (list.length < n) list.push(f[Math.floor(S.rng() * f.length)]);
  let deck = shuffle(list, S.rng);
  if (deck[0] === 'tamir') deck.push(deck.shift());   // never open a message with Tamir
  S.deck = deck.map((field) => ({ field, text: nextText(field) }));
  drawBins(fresh);
}

// ---------- drawing ----------
function drawBins(fresh = []) {
  const all = [...S.fields, 'tamir'], el = $('#bins');
  el.className = all.length === 4 ? 'four' : '';
  el.innerHTML = all.map((k, i) => `<button class="bin ${k === 'tamir' ? 'tamir' : ''} ${fresh.includes(k) ? 'new' : ''}" data-f="${k}" data-k="${i + 1}">
    <img src="assets/pros/${FIELDS[k].pic}.webp?v=1" alt=""><b>${FIELDS[k].name}</b><span class="q">${S.quotes[k] || ''}</span></button>`).join('');
  fit();
}
function fit() {
  const h = innerHeight, rows = Math.ceil(([...S.fields, 'tamir'].length || 3) / ($('#bins').classList.contains('four') ? 2 : 3));
  const pic = Math.round(Math.max(38, Math.min(66, h * (rows > 1 ? 0.068 : 0.085))));
  document.documentElement.style.setProperty('--pic', pic + 'px');
}
addEventListener('resize', fit);
function hud() {
  $('#lvlN').textContent = S.lvl; $('#scoreN').textContent = S.score;
  $$('#lives i').forEach((i, n) => i.classList.toggle('off', n >= S.lives));
  $('#peek').dataset.n = String(Math.min(2, S.deck.length));
}
function showCard(c) {
  const el = $('#card');
  el.classList.remove('gone', 'zoom', 'in', 'shake', 'flying');
  el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; void el.offsetWidth; el.style.transition = '';
  const z = c.field === 'tamir';
  el.classList.toggle('zoom', z); el.classList.add('in');
  $('#cIcon').src = z ? 'assets/pros/tamir.webp?v=1' : 'assets/clips/idle.jpg?v=1';
  const it = z && c.text.startsWith('הסוכן של IT: ');
  $('#cFrom').textContent = it ? 'הסוכן של טקי-טק נדחף' : z ? 'תמיר מתפרץ מהזום' : 'הודעה קולית מיניב';
  $('#cText').textContent = it ? c.text.slice(13) : c.text;
  $('#cTime').style.width = '100%';
}

// ---------- the round ----------
function newGame() {
  Object.assign(S, { lvl: 1, score: 0, lives: LIVES, streak: 0, sent: 0, cleared: 0, quotes: {}, texts: {}, recT: 0, busy: false, card: null });
  S.rng = rngFrom(SLUG + '|' + dayIL()); for (const k in boards) delete boards[k];
  timers.length = 0;
  show('play'); buildLevel(); hud();
  if (window.track) track('game_start', SLUG);
  startMusic();
  levelCard(true);
}
function nextCard() {
  S.busy = false;
  if (!S.deck.length) return levelDone();
  const c = S.deck.shift(); c.T = c.t = cardTime(S.lvl, c.field === 'tamir');
  S.card = c; showCard(c); hud();
  if (c.field === 'tamir') { play('ring', 0.8); say('tamir-stop', { min: 12 }); }
  else play('card', 0.7);
}
function send(field, fromEl) {
  if (S.mode === 'tut' && S.tutWant) return tutSend(field);
  if (S.mode !== 'play' || !S.card || S.busy) return;
  const c = S.card, ok = field === c.field, bin = $(`.bin[data-f="${field}"]`);
  S.busy = true; S.card = null;
  flyTo(bin);
  if (ok) {
    S.streak++; S.sent++;
    const pts = 50 + Math.round((c.t / c.T) * 50) + Math.min(10, S.streak) * 5;
    S.score += pts; pop('+' + pts, bin);
    play('ok'); bin && bin.classList.remove('ok'); void (bin && bin.offsetWidth); bin && bin.classList.add('ok');
    if (field === 'tamir') { play('hang', 0.8); if (S.rng() < 0.5) say('dont-shout', { min: 10 }); }
    else { S.quotes[field] = (S.quotes[field] || 0) + 1; const q = bin && bin.querySelector('.q'); if (q) q.textContent = S.quotes[field]; if (S.streak % 3 === 0) say('relevant', { min: 14 }); }
    $('#score').classList.remove('bump'); void $('#score').offsetWidth; $('#score').classList.add('bump');
  } else {
    S.streak = 0; play('bad');
    bin && bin.classList.remove('no'); void (bin && bin.offsetWidth); bin && bin.classList.add('no');
    const right = $(`.bin[data-f="${c.field}"]`); if (right) { right.classList.remove('ok'); void right.offsetWidth; right.classList.add('ok'); }
    pop(c.field === 'tamir' ? 'זה תמיר!' : 'לא ' + FIELDS[field].name, bin, true);
    say('laugh', { force: true });
    if (loseLife()) return;
  }
  hud();
  later(0.38, nextCard);
}
function timeout() {
  const c = S.card; S.card = null; S.busy = true; S.streak = 0;
  play('bad'); $('#card').classList.add('shake');
  const right = $(`.bin[data-f="${c.field}"]`); if (right) { right.classList.remove('ok'); void right.offsetWidth; right.classList.add('ok'); }
  pop('הפס נגמר', $('#cardWrap'), true);
  say(S.rng() < 0.5 ? 'louder' : 'echo', { force: true });
  if (loseLife()) return;
  hud(); later(0.6, nextCard);
}
function loseLife() {
  S.lives--; hud(); $('#lives').classList.remove('hit'); void $('#lives').offsetWidth; $('#lives').classList.add('hit');
  const f = document.createElement('div'); f.className = 'flash'; $('#fx').appendChild(f); setTimeout(() => f.remove(), 400);
  if (S.lives <= 0) { later(0.2, gameOver); return true; }
  return false;
}
function levelDone() {
  S.cleared++;
  const bonus = 100 * S.lvl; S.score += bonus;
  if (S.lives < LIVES) S.lives++;
  play('level');
  say(S.cleared % 2 ? 'thousand' : 'more-info', { force: true });
  S.lvl++; hud();
  saveBest(S.score);
  later(0.9, () => { buildLevel(); hud(); levelCard(false, bonus); });
}
function levelCard(first, bonus) { $('#card').classList.add('gone'); $('#peek').dataset.n = '0';   // (no empty card behind the message panel)
  const fresh = freshOf(S.lvl);
  const nf = fresh[0];
  panel({
    step: first ? '' : `הודעה ${S.lvl - 1} הגיעה ליעד · +${bonus}`,
    pic: nf ? `assets/pros/${FIELDS[nf].pic}.webp?v=1` : null,
    head: `הודעה ${S.lvl}`,
    text: nf ? `תחום חדש: ${fresh.map((x) => FIELDS[x].name).join(', ')}` : (first ? 'שלחו כל משפט לבעל המקצוע הנכון' : 'יניב ממשיך להקליט'),
    next: 'קדימה', alt: null, agent: false,
    onNext: () => { show('play'); S.mode = 'play'; S.recT = S.recT || 0; play('rec', 0.7); later(0.25, nextCard); },
  });
}
function gameOver() {
  S.mode = 'over'; S.card = null; timers.length = 0;
  play('over'); say('bye', { force: true });
  saveBest(S.score);
  if (window.VerseFrame && S.score > 0) VerseFrame.score(S.score);
  if (window.track) track('game_over', SLUG);
  setTimeout(() => {
    stopMusic(); play('win', 0.8);
    $('#oScore').textContent = S.score;
    const rec = S.score > 0 && S.score >= best();
    $('#oRec').textContent = rec ? 'שיא חדש!' : 'השיא שלכם: ' + best();
    $('#oSub').innerHTML = `משפטים שהגיעו ליעד: <b>${S.sent}</b>`;
    $('#oQuotes').innerHTML = Object.entries(S.quotes).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) =>
      `<li title="${FIELDS[k].name}"><img src="assets/pros/${FIELDS[k].pic}.webp?v=1" alt="${FIELDS[k].name}">${n}</li>`).join('');
    const ov = $('#oVid'); if (ov.dataset.n !== 'idle') { ov.dataset.n = 'idle'; ov.src = clipUrl.idle; } ov.play().catch(() => {});
    show('over');
  }, 3700);   // (after his whole goodbye + 'שלחת את זה למידרג?')
}

// ---------- effects ----------
function pop(text, at, bad) {
  const r = (at || $('#cardWrap')).getBoundingClientRect(), p = document.createElement('div');
  p.className = 'pop' + (bad ? ' bad' : ''); p.textContent = text; p.style.left = Math.max(90, Math.min(innerWidth - 90, r.left + r.width / 2)) + 'px'; p.style.top = (r.top + r.height * 0.25) + 'px';
  $('#fx').appendChild(p); setTimeout(() => p.remove(), 1000);
}
function flyTo(bin) {   // the card itself flies into the pro and fades - no empty boxes left behind
  const card = $('#card'), r = $('#cardWrap').getBoundingClientRect(), b = (bin || card).getBoundingClientRect();   // (from the card's resting place, so a dragged card still lands on the pro)
  const dx = b.left + b.width / 2 - (r.left + r.width / 2), dy = b.top + b.height / 2 - (r.top + r.height / 2);
  card.classList.remove('in', 'shake', 'drag'); card.classList.add('flying');
  card.style.transition = 'transform .3s ease-in, opacity .3s ease-in';
  card.style.transform = `translate(${dx}px, ${dy}px) scale(.18)`; card.style.opacity = '0';
  setTimeout(() => { if (card.classList.contains('flying')) card.classList.add('gone'); }, 300);
}

// ---------- input: tap a pro, or drag the card ----------
$('#bins').addEventListener('click', (e) => { const b = e.target.closest('.bin'); if (b) send(b.dataset.f, b); });
let drag = null;
const card = $('#card');
card.addEventListener('pointerdown', (e) => {
  if (!(S.mode === 'play' && S.card && !S.busy) && !(S.mode === 'tut' && S.tutWant)) return;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, over: null }; card.setPointerCapture(e.pointerId); card.classList.add('drag');
});
card.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  card.style.transform = `translate(${dx}px,${dy}px) rotate(${dx / 30}deg) scale(.92)`;
  const over = binAt(e.clientX, e.clientY);
  if (over !== drag.over) { drag.over && drag.over.classList.remove('hot'); over && over.classList.add('hot'); drag.over = over; }
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const over = drag.over, moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
  over && over.classList.remove('hot'); card.classList.remove('drag'); drag = null;
  if (over) send(over.dataset.f, over);
  else { card.style.transform = ''; if (moved < 8) chipHint(); }
};
card.addEventListener('pointerup', endDrag); card.addEventListener('pointercancel', endDrag);
function binAt(x, y) { return $$('.bin').find((b) => { const r = b.getBoundingClientRect(); return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 10 && y <= r.bottom + 6; }) || null; }
let chipT = 0;
function chipHint() { $('#chip').classList.add('on'); clearTimeout(chipT); chipT = setTimeout(() => $('#chip').classList.remove('on'), 2200); }
addEventListener('keydown', (e) => {
  if (S.mode === 'play' && /^[1-6]$/.test(e.key)) { const b = $(`.bin[data-k="${e.key}"]`); if (b) send(b.dataset.f, b); }
  else if ((e.key === ' ' || e.key === 'Enter') && $('#panel').classList.contains('on') && !$('#pNext').hidden) { e.preventDefault(); $('#pNext').click(); }
  else if (e.key === 'Escape') { if (S.mode === 'tut') endTut(); else if (S.mode === 'play') pause(); }
});

// ---------- screens ----------
function show(id) {
  ['start', 'panel', 'over'].forEach((s) => $('#' + s).classList.toggle('on', s === id));
  $('#play').classList.toggle('on', id === 'play' || id === 'panel' || id === 'tut');
  if (id === 'start') { S.mode = 'menu'; $('#bestTxt').textContent = 'השיא שלכם: ' + best(); fitBadge(); const sv = $('#startVid'); if (sv.paused) sv.play().catch(() => {}); }
}
function fitBadge() { const s = $('#bestTxt'); s.style.fontSize = ''; let f = parseFloat(getComputedStyle(s).fontSize); while (s.scrollWidth > s.clientWidth && f > 9) { f -= 1; s.style.fontSize = f + 'px'; } }
let onNext = null, onAlt = null;
function panel(o) {
  if (o.mode !== 'tut') S.mode = 'panel';
  const p = $('#panel'); p.className = 'screen on' + (o.cls ? ' ' + o.cls : '');
  $('#play').classList.add('on');
  $('#pStep').textContent = o.step || '';
  const pic = $('#pPic'); pic.classList.toggle('on', !!o.pic); if (o.pic) pic.src = o.pic;
  $('#pHead').textContent = o.head || ''; $('#pText').textContent = o.text || '';
  $('#pNext').hidden = !o.next; if (o.next) $('#pNext span').textContent = o.next;
  $('#pAlt').hidden = !o.alt; if (o.alt) $('#pAlt span').textContent = o.alt;
  $('#pAgent').hidden = !o.agent;
  onNext = o.onNext || null; onAlt = o.onAlt || null;
}
$('#pNext').addEventListener('click', () => { play('tap', 0.6); const f = onNext; f && f(); });
$('#pAlt').addEventListener('click', () => { play('tap', 0.6); const f = onAlt; f && f(); });
function pause() {
  if (S.mode !== 'play') return;
  saveBest(S.score);
  panel({ head: 'עצרנו', text: 'יניב מחכה עם המיקרופון', next: 'המשך', alt: 'לתפריט', agent: true,
    onNext: () => { $('#panel').classList.remove('on'); S.mode = 'play'; },
    onAlt: () => { saveBest(S.score); stopMusic(); timers.length = 0; S.card = null; show('start'); } });
}
$('#pauseBtn').addEventListener('click', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (S.mode === 'play') pause(); saveBest(S.score); if (ac && ac.state === 'running') ac.suspend().catch(() => {}); vid.pause(); }
  else { const p = vid.play(); if (p) p.catch(() => {}); }
});
addEventListener('pagehide', () => { saveBest(S.score); stopMusic(); });

$('#playBtn').addEventListener('click', () => { play('tap', 0.6); if (!ls.get('tut')) startTut(true); else newGame(); });
$('#howBtn').addEventListener('click', () => { play('tap', 0.6); startTut(false); });
$('#againBtn').addEventListener('click', () => { play('tap', 0.6); newGame(); });
$('#menuBtn').addEventListener('click', () => { play('tap', 0.6); show('start'); });
$('#sndBtn').addEventListener('click', () => { setSound(!soundOn); play('tap', 0.6); });
setSound(soundOn);

// Midrag's agent: every link counted by its place; it opens a new tab, the game keeps its state (paused)
document.addEventListener('click', (e) => {
  const a = e.target.closest('.mlink'); if (!a) return;
  if (window.track) track('click', 'midrag-agent:' + (a.dataset.place || 'other'));
  if (S.mode === 'play') pause();
}, true);

// ---------- tutorial ----------
const TUT_SAMPLE = { field: 'physio', text: 'כואב לי בישיבה, כואב לי בעמידה, בהליכה. ובשכיבה – הכי כואב' };
const TUT_TAMIR = { field: 'tamir', text: 'יניב, שתף מסך!' };
const STEPS = [
  { head: 'אתם הסוכן של מידרג', text: 'יניב מקליט לכם הודעה קולית ענקית.\nהוא לא יודע איזה בעל מקצוע הוא צריך – אתם כן', spot: '#yaniv', clip: 'understands' },
  { head: 'כל קלף = משפט מההודעה', text: 'קראו מה יניב צריך באמת', spot: '#cardWrap', card: TUT_SAMPLE },
  { head: 'שלחו לבעל המקצוע הנכון', text: 'הקישו עליו – או גררו אליו את הקלף', spot: '#bins' },
  { head: 'שלוש סבלנויות', text: 'טעות, או פס זמן שנגמר – סבלנות אחת פחות.\nנגמרו – ויניב עולה מהשיחה', spot: '#lives' },
  { head: 'תמיר מתפרץ מהזום?', text: 'אותו שולחים ל„לא רלוונטי״', spot: '.bin.tamir' },
  { head: 'נסו עכשיו', text: 'שלחו את הקלף לבעל המקצוע הנכון', spot: '#cardWrap,#bins', card: TUT_SAMPLE, want: 'physio' },
  { head: 'ועכשיו תמיר', text: 'הקישו על „לא רלוונטי״', spot: '#cardWrap,#bins', card: TUT_TAMIR, want: 'tamir' },
  { head: 'הסוכן האמיתי – כאן למטה', text: 'בכל רגע אפשר לשלוח לסוכן ה־AI של מידרג הודעה אמיתית', spot: '#mstrip' },
  { head: 'מוכנים?', text: 'כמה הודעות של יניב תעבירו?', next: 'מתחילים' },
];
let tutI = 0, tutFirst = false;
function startTut(first) {
  tutFirst = first; tutI = 0; S.mode = 'tut'; S.quotes = {}; S.fields = ['physio', 'network']; S.lvl = 1; S.lives = LIVES; S.score = 0; S.deck = [];
  show('tut'); drawBins(); hud(); startMusic();
  tutStep();
}
function tutStep() {
  const s = STEPS[tutI]; S.tutWant = s.want || null;
  if (s.card) { showCard(s.card); $('#cTime').style.width = '100%'; } else if (tutI === 0) { $('#card').classList.add('gone'); }
  if (s.clip) say(s.clip, { force: true });
  spot(s.spot);
  const r = s.spot ? unionRect(s.spot) : null, low = r && (r.top + r.bottom) / 2 < innerHeight * 0.45;
  panel({ mode: 'tut', cls: 'clear ' + (r ? (low ? 'low' : 'high') : ''), step: `${tutI + 1} / ${STEPS.length}`, head: s.head, text: s.text,
    next: s.want ? null : (s.next || 'הבא'), alt: tutI < STEPS.length - 1 ? 'דלגו' : null,
    onNext: () => { tutI++; if (tutI >= STEPS.length) endTut(); else tutStep(); }, onAlt: endTut });
}
function tutSend(field) {
  if (field !== S.tutWant) { play('bad'); const b = $(`.bin[data-f="${S.tutWant}"]`); if (b) { b.classList.remove('ok'); void b.offsetWidth; b.classList.add('ok'); } $('#card').style.transform = ''; return; }
  const bin = $(`.bin[data-f="${field}"]`); flyTo(bin); play('ok'); pop('יפה!', bin);
  S.tutWant = null; setTimeout(() => { tutI++; tutStep(); }, 700);
}
function endTut() {
  ls.set('tut', '1'); S.tutWant = null; spot(null); $('#panel').classList.remove('on');
  if (tutFirst || S.mode === 'tut') newGame();
}
function unionRect(sel) {
  const rs = sel.split(',').map((x) => document.querySelector(x)).filter(Boolean).map((e) => e.getBoundingClientRect());
  if (!rs.length) return null;
  return { left: Math.min(...rs.map((r) => r.left)), top: Math.min(...rs.map((r) => r.top)), right: Math.max(...rs.map((r) => r.right)), bottom: Math.max(...rs.map((r) => r.bottom)) };
}
function spot(sel) {
  const t = $('#tut'), h = t.querySelector('.hole');
  if (!sel) { t.classList.remove('on'); return; }
  const r = unionRect(sel); if (!r) { t.classList.remove('on'); return; }
  t.classList.add('on'); const pad = 6;
  Object.assign(h.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.right - r.left + pad * 2) + 'px', height: (r.bottom - r.top + pad * 2) + 'px' });
}

// ---------- the loop ----------
let last = performance.now(), tickWarned = false;
function step(dt) {
  if (S.mode !== 'play') return;
  clock += dt; runTimers();
  S.recT += dt;
  if (S.card) {
    S.card.t -= dt;
    $('#cTime').style.width = Math.max(0, S.card.t / S.card.T * 100) + '%';
    if (S.card.t < 1.6 && !tickWarned) { tickWarned = true; play('tick', 0.5); }
    if (S.card.t <= 0) { tickWarned = false; timeout(); }
  } else tickWarned = false;
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; step(dt);
  const s = Math.floor(S.recT); $('#recT').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// start screen: his face, looping
const sv = $('#startVid'); sv.src = 'assets/clips/idle.mp4?v=2';   // (the menu's hero: his face, moving)
idle();
show('start');
if (params.get('tut') === '0') ls.set('tut', '1');

// test hook
window.AGENT = { S, FIELDS, send, newGame, levelFields, freshOf, tick: (sec) => { for (let t = 0; t < sec; t += 0.05) step(0.05); }, best, startTut, get tutI() { return tutI; } };
})();
