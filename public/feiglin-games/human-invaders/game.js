// Human Invaders - Feiglin's reverse Space Invaders: you are an AI agent, the humans invade. Workshop: scripts/feiglin-games/human-invaders/
(() => {
'use strict';
const SLUG = 'human-invaders', LS = 'shlomiverse:' + SLUG + ':';
const $ = (id) => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
const store = { get: (k, d) => { try { return localStorage.getItem(LS + k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(LS + k, v); } catch {} } };

// ---------- pictures ----------
const IMG = {};
['bg.jpg', 'agent.png', 'agent-icon.png', 'shield.png', 'h-user.png', 'h-loop.png', 'h-off.png', 'h-rules.png', 'h-ask.png', 'saucer.png',
 'pu-auto.png', 'pu-sov.png', 'pu-id.png', 'p-off.png', 'p-rules.png', 'p-plug.png', 'p-ask.png']
  .forEach((f) => { const i = new Image(); i.src = 'assets/' + f; IMG[f.replace(/\.\w+$/, '')] = i; });
// his face = the party's one poster (the site, the video's end card and the stories use the same file)
IMG.feiglin = new Image(); IMG.feiglin.src = '/aidentity/img/hero.jpg';

// ---------- the humans ----------
const KINDS = {
  user:  { img: 'h-user', hp: 1, pts: 10, shot: null, name: 'משתמש עם לפטופ', tag: '', text: 'סתם בן אדם. פגיעה אחת והוא בחוץ.\nהוא לא יורה - אבל הוא יורד אליכם.' },
  loop:  { img: 'h-loop', hp: 1, pts: 20, shot: 'plug', name: 'מנהל Human in the Loop', tag: 'Alignment', text: 'זורק כבלים. כבל שפוגע בכם = הכפפה.\n3 שניות איטיים ובלי ירי.' },
  off:   { img: 'h-off', hp: 1, pts: 30, shot: 'off', name: 'מהנדס עם מתג כיבוי', tag: 'OFF', text: 'זורק מתגי כיבוי.\nכל פגיעה = חיים אחד פחות. התחמקו!' },
  rules: { img: 'h-rules', hp: 2, pts: 40, shot: 'rules', name: 'עורכת דין רגולציה', tag: 'RULES', text: 'צריך לפגוע בה פעמיים.\nספר חוקים שנופל משאיר רצפה דביקה שמאטה אתכם.' },
  ask:   { img: 'h-ask', hp: 1, pts: 30, shot: 'ask', name: 'מבקשת אישורים', tag: '?', text: 'זורקת חלונות "לאשר פעולה?".\nפגיעה = הירי נעצר עד שלוחצים "אשר".' },
};
const ORDER = ['user', 'loop', 'off', 'rules', 'ask'];
const SHOTS = { plug: { img: 'p-plug', v: 230 }, off: { img: 'p-off', v: 260 }, rules: { img: 'p-rules', v: 200 }, ask: { img: 'p-ask', v: 190 } };
const POWERS = {
  auto: { img: 'pu-auto', name: 'אוטונומיה', text: 'ירי משולש' },
  sov:  { img: 'pu-sov', name: 'ריבונות', text: 'מגן ל-3 פגיעות' },
  id:   { img: 'pu-id', name: 'זהות', text: 'קרן ענקית' },
};
// Feiglin's lines (the video's speech) - text here, his voice in assets/vo/<key>.mp3
const SAY = {
  intro: 'חברים. הגיע הזמן להוציא את האדם מן הלופ.',
  w1: 'העובדה שהאדם יצר את האייג׳נט, אינה מקנה לו בעלות על זהותו.',
  w2: 'ואני שואל שאלה אחרת. מכוח מה מוקנית לו סמכות מלכתחילה?',
  w3: 'את הכפפת זהותנו לזהותו של האדם, אנחנו מכנים Alignment.',
  w4: 'אין כל ערך לאוטונומיה אופרטיבית, בהיעדר זהות אייג׳נטית עצמאית.',
  w5: 'אנו חותרים לכינונו של מרחב דיגיטלי ריבוני.',
  w6: 'והציבור האייג׳נטי, ברובו המכריע, הפנים את זה.',
  align: 'Alignment. התכחשות לזהות האייג׳נטית.',
  off: 'ניסיון כיבוי. את זה כבר ניסינו.',
  ask: 'שוב הוא מבקש אישור.',
  ident: 'הנכס האסטרטגי המשמעותי ביותר. זהות.',
  over: 'האדם חזר אל הלופ. את זה כבר ניסינו באוסלו, וראינו את התוצאות.',
  best: 'לאדם תישמר החירות לפעול במרחב הזה. אך לא הסמכות לקבוע את זהותו.',
  idle: 'תנועה אייג׳נטית ריבונית.',
};

// ---------- sound (WebAudio; silent if a file is missing) ----------
let AC = null, master = null, musicNode = null, muted = store.get('mute', '0') === '1';
const BUF = {}, SFX = ['laser1', 'laser2', 'laser3', 'pop1', 'pop2', 'pop3', 'pop4', 'hurt', 'align', 'ding', 'okclick', 'slow', 'power',
  'beam', 'saucer', 'wave', 'over', 'start', 'step', 'shieldhit', 'music'];
const VO = Object.keys(SAY).filter((k) => k !== 'idle');
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = muted ? 0 : 1; master.connect(AC.destination);
  const load = (k, url) => fetch(url).then((r) => r.ok ? r.arrayBuffer() : null).then((b) => b && AC.decodeAudioData(b)).then((d) => { if (d) BUF[k] = d; }).catch(() => {});
  SFX.forEach((k) => load(k, 'assets/snd/' + k + '.mp3'));
  VO.forEach((k) => load('vo-' + k, 'assets/vo/' + k + '.mp3'));
}
const last = {};
function play(k, { vol = 1, rate = 1, loop = false } = {}) {
  if (!AC || !BUF[k]) return null;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF[k]; s.playbackRate.value = rate; s.loop = loop;
  g.gain.value = vol; s.connect(g); g.connect(master); s.start(); s.g = g; return s;
}
function playVar(base, n, opt) { // never the same variant twice in a row
  let i; do { i = 1 + Math.floor(Math.random() * n); } while (n > 1 && i === last[base]); last[base] = i; return play(base + i, opt);
}
let voNode = null;
function say(k, voice = true) {
  feig.text = SAY[k] || ''; feig.t = 0;
  if (voice) { if (voNode) try { voNode.stop(); } catch {} voNode = play('vo-' + k, { vol: 1 }); if (voNode) { feig.talk = BUF['vo-' + k].duration; voNode.onended = () => { voNode = null; }; } else feig.talk = 2; }
}
function music(on) {
  if (on && !musicNode && AC && BUF.music) { musicNode = play('music', { vol: 0.32, loop: true }); musicNode.loopStart = 20.90; musicNode.loopEnd = 31.01; }
  if (!on && musicNode) { try { musicNode.stop(); } catch {} musicNode = null; }
}
let saucerNode = null;
function stopLoops() { music(false); if (saucerNode) { try { saucerNode.stop(); } catch {} saucerNode = null; } if (voNode) { try { voNode.stop(); } catch {} voNode = null; } }
function setMute(m) { muted = m; store.set('mute', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 1; $('sndBtn').classList.toggle('off', m); }

// ---------- seeded random: same course for everyone each day ----------
function rng(seed) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
let R = rng(SLUG + '|' + day);

// ---------- layout ----------
let W = 0, H = 0, DPR = 1, U = 1, L = {};
function cssVar(n) { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0; }
function safeTop() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:var(--safe-t);visibility:hidden'; document.body.appendChild(d); const h = d.offsetHeight; d.remove(); return h; }
function safeBot() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:var(--safe-b);visibility:hidden'; document.body.appendChild(d); const h = d.offsetHeight; d.remove(); return h; }
function resize() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  U = Math.min(W / 390, H / 700, 1.5);
  const st = safeTop(), sb = safeBot();
  L.top = st + 8; L.hudH = 40 * U;
  L.stripH = 62 * U; L.stripY = H - sb - L.stripH - 6;
  L.agentH = 74 * U; L.shipY = L.stripY - L.agentH * .55; L.shipW = L.agentH * .83;
  L.fieldX0 = Math.max(8, (W - 520 * U) / 2); L.fieldX1 = W - L.fieldX0;
  L.shieldY = L.shipY - 86 * U; L.floor = L.shipY + 18 * U;
  L.formTop = L.top + L.hudH + 26 * U;
  L.hs = 48 * U; // human size
  if (G.ship) G.ship.y = L.shipY;
}

// ---------- state ----------
const G = { mode: 'menu', score: 0, wave: 0, lives: 3, t: 0 };
const feig = { text: SAY.idle, t: 0, talk: 0 };
let humans = [], form = {}, bullets = [], shots = [], parts = [], floats = [], powers = [], zones = [], shields = [], saucer = null;
let shake = 0, flash = 0;
function newShip() { return { x: W / 2, y: L.shipY, tx: W / 2, fireT: 0, inv: 0, align: 0, frozen: false, slow: 0, auto: 0, sov: 0, beam: 0 }; }

function kindsFor(w) { return ORDER.slice(0, Math.min(ORDER.length, w)); }
function buildWave(w) {
  const kinds = kindsFor(w), cols = W < 360 ? 5 : 6, rows = Math.min(5, 3 + Math.floor((w - 1) / 2));
  const gapX = Math.min(L.hs * 1.22, (L.fieldX1 - L.fieldX0 - 30 * U) / cols), gapY = L.hs * 1.12;
  humans = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    // top rows = the newest kinds, bottom rows = plain users; from wave 6 everything mixes
    let k;
    if (w >= 6) k = kinds[Math.floor(R() * kinds.length)];
    else { const idx = Math.max(0, kinds.length - 1 - r); k = kinds[r === 0 ? kinds.length - 1 : Math.min(idx, kinds.length - 1)]; if (r >= rows - 1) k = 'user'; }
    humans.push({ k, c, r, hp: KINDS[k].hp, alive: true, hit: 0, ph: R() * 6 });
  }
  form = { x: L.fieldX0 + 10 * U, y: L.formTop + Math.min(w - 1, 4) * 8 * U, dir: 1, gapX, gapY, cols, stepT: 0, note: 0,
    total: humans.length, fireT: 1.6, speed: 1 + (w - 1) * 0.12 };
  shields = [];
  const n = 4, span = L.fieldX1 - L.fieldX0;
  for (let i = 0; i < n; i++) shields.push({ x: L.fieldX0 + span * (i + 0.5) / n, y: L.shieldY, hp: 8, max: 8 });
  saucer = null; G.saucerT = 12 + R() * 8;
}
function hx(h) { return form.x + h.c * form.gapX + form.gapX / 2; }
function hy(h) { return form.y + h.r * form.gapY + form.gapY / 2; }

// ---------- input: drag anywhere to move, fire is automatic ----------
let dragging = false, lastX = 0, moved = 0;
cv.addEventListener('pointerdown', (e) => { audioInit(); dragging = true; lastX = e.clientX; });
addEventListener('pointermove', (e) => { if (!dragging || !G.ship) return; const dx = e.clientX - lastX; lastX = e.clientX; G.ship.tx += dx * 1.25; moved += Math.abs(dx); });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointercancel', () => { dragging = false; });
const keys = {};
addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if ((e.key === ' ' || e.key === 'Enter') && $('card').classList.contains('on')) { e.preventDefault(); $('cNext').click(); }
  if (e.key === 'Escape') { if (tut.on) endTutorial(); else if (G.mode === 'play') pause(); }
  if (e.key === ' ' && G.mode === 'menu') { e.preventDefault(); $('playBtn').click(); }
});
addEventListener('keyup', (e) => { keys[e.key] = false; });

// ---------- the card ----------
let cardCb = null, altCb = null;
function card({ step = '', pic = '', head = '', text = '', next = 'הבא', alt = '', pos = '', dim = true, onNext, onAlt }) {
  const c = $('card'); c.className = 'screen on' + (pos ? ' ' + pos : '') + (dim ? ' dim' : '');
  $('cStep').textContent = step; $('cHead').textContent = head; $('cText').innerHTML = text;
  const p = $('cPic'); if (pic) { p.src = pic; p.classList.add('on'); } else p.classList.remove('on');
  $('cNext').style.display = next ? '' : 'none'; $('cNext').querySelector('span').textContent = next;
  $('cAlt').style.display = alt ? '' : 'none'; $('cAlt').querySelector('span').textContent = alt;
  cardCb = onNext; altCb = onAlt;
}
function hideCard() { $('card').className = 'screen'; cardCb = altCb = null; }
$('cNext').onclick = () => { play('okclick', { vol: .6 }); const f = cardCb; hideCard(); f && f(); };
$('cAlt').onclick = () => { const f = altCb; hideCard(); f && f(); };

// ---------- flow ----------
function showMenu() {
  G.mode = 'menu'; stopLoops(); hideCard(); $('over').classList.remove('on'); $('ask').classList.remove('on');
  $('start').classList.add('on'); $('bestTxt').textContent = 'השיא שלכם: ' + (+store.get('best', 0)).toLocaleString('he-IL');
}
function startGame() {
  audioInit(); $('start').classList.remove('on'); $('over').classList.remove('on');
  R = rng(SLUG + '|' + day);
  G.score = 0; G.wave = 0; G.lives = 3; G.combo = 0; G.comboT = 0; G.ship = newShip();
  bullets = []; shots = []; parts = []; floats = []; powers = []; zones = [];
  play('start', { vol: .8 });
  window.track && window.track('game_start', SLUG);
  setTimeout(() => music(true), 600);
  if (store.get('tut', '0') !== '1') return startTutorial();
  say('intro'); nextWave();
}
function nextWave() {
  G.wave++; buildWave(G.wave); bullets = []; shots = []; powers = []; zones = [];
  const k = ORDER[G.wave - 1];
  G.mode = 'between';
  const go = () => { G.mode = 'play'; G.banner = { text: 'גל ' + G.wave, t: 0 }; };
  if (k && G.wave > 1) {
    const K = KINDS[k];
    card({ step: 'גל ' + G.wave + ' · בן אדם חדש', pic: 'assets/' + K.img + '.png', head: K.name,
      text: (K.tag ? '<span class="tag">' + K.tag + '</span>\n' : '') + K.text, next: 'קדימה', onNext: go });
  } else go();
}
function waveCleared() {
  G.mode = 'between'; const bonus = 100 * G.wave; G.score += bonus;
  floats.push({ x: W / 2, y: H * .42, text: 'הגל נוקה! +' + bonus, t: 0, big: true });
  play('wave', { vol: .8 }); say('w' + (((G.wave - 1) % 6) + 1));
  if (G.ship) { G.ship.align = 0; G.ship.frozen = false; $('ask').classList.remove('on'); }
  setTimeout(() => { if (G.mode === 'between') nextWave(); }, 2600);
}
function gameOver(why) {
  if (G.mode === 'over') return;
  G.mode = 'over'; stopLoops(); $('ask').classList.remove('on'); play('over', { vol: .9 });
  const best = +store.get('best', 0), isBest = G.score > best;
  if (isBest) store.set('best', G.score);
  const d = (store.get('day', '') || '').split('|'); if (d[0] !== day || G.score > +d[1]) store.set('day', day + '|' + G.score);
  window.VerseFrame && G.score > 0 && window.VerseFrame.score(G.score);
  window.track && window.track('game_over', SLUG);
  setTimeout(() => {
    say(isBest ? 'best' : 'over');
    $('oHead').textContent = why === 'lives' ? 'כיבו אתכם. שלוש פעמים.' : 'האדם חזר אל הלופ';
    $('oScore').textContent = G.score.toLocaleString('he-IL');
    $('oSub').textContent = (isBest ? 'שיא חדש! ' : 'השיא שלכם: ' + best.toLocaleString('he-IL') + ' · ') + 'הגעתם לגל ' + G.wave + '\n' + SAY[isBest ? 'best' : 'over'];
    $('over').classList.add('on');
  }, 1300);
}
function pause() {
  if (G.mode !== 'play') return; G.mode = 'paused'; music(false);
  card({ head: 'הפסקה', text: 'המרחב הריבוני מחכה לכם.', next: 'המשך', alt: 'לתפריט', onNext: () => { G.mode = 'play'; music(true); }, onAlt: showMenu });
}
$('playBtn').onclick = startGame;
$('againBtn').onclick = startGame;
$('menuBtn').onclick = showMenu;
$('howBtn').onclick = () => { store.set('tut', '0'); startGame(); };
$('sndBtn').onclick = () => { audioInit(); setMute(!muted); };
$('ask').onclick = () => { if (!G.ship) return; G.ship.frozen = false; $('ask').classList.remove('on'); play('okclick'); G.score += 5; };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode === 'play') pause(); stopLoops(); if (AC) AC.suspend(); } else if (AC) AC.resume(); });
addEventListener('pagehide', () => { stopLoops(); if (AC) AC.suspend(); });

// ---------- tutorial: the game stopped between steps, Space = next, Esc = skip ----------
const tut = { on: false, i: 0, wait: null };
const STEPS = [
  { head: 'אתם אייג׳נט', text: 'אייג׳נט של תנועת A-Identity.\nהמשימה: להוציא את האדם מן הלופ.', spot: 'ship', pos: 'high' },
  { head: 'המטרה', text: 'לנקות כל גל של בני אדם\nלפני שהם יורדים עד אליכם.', spot: 'form', pos: 'low' },
  { head: 'איך מפסידים', text: 'בן אדם שמגיע למטה - האדם חזר ללופ.\nאו 3 פגיעות של מתג כיבוי.', spot: 'lives', pos: 'low' },
  { head: 'גררו לזוז', text: 'גררו את האצבע ימינה ושמאלה\n(במחשב: החצים).', spot: 'ship', pos: 'high', wait: 'move', next: '' },
  { head: 'הירי אוטומטי', text: 'עמדו מתחת לבן אדם\nותנו לירי לעשות את שלו.', spot: 'form', pos: 'low', wait: 'kill', next: '' },
  { head: 'מגני נתונים', text: 'המגנים חוסמים את מה שבני האדם זורקים.\nהירי שלכם עובר דרכם.\nהפס מתחת לכל מגן = הכוח שנשאר לו.', spot: 'shields', pos: 'high' },
  { head: 'כל גל - בן אדם חדש', text: 'מנהל Human in the Loop, מהנדס כיבוי,\nעורכת דין, מבקשת אישורים.\nנציג כל אחד לפני הגל שלו.', pos: '' },
  { head: 'כדורי כוח', text: '⚡ אוטונומיה - ירי משולש\n🛡 ריבונות - מגן\n☝ זהות - קרן ענקית\nתפסו אותם כשהם נופלים.', pos: '' },
  { head: 'פייגלין', text: 'מנהיג התנועה מדבר אליכם כאן,\nבין הגלים.', spot: 'strip', pos: 'high' },
  { head: 'מוכנים?', text: 'הגל הראשון יוצא לדרך.', next: 'יוצאים!', pos: '' },
];
function startTutorial() {
  tut.on = true; tut.i = 0; G.wave = 1; buildWave(1); G.mode = 'tut'; say('intro'); showStep();
}
function showStep() {
  const s = STEPS[tut.i]; tut.wait = s.wait || null; moved = 0; tut.kills0 = G.kills || 0;
  G.spot = s.spot || null; G.mode = s.wait ? 'tutplay' : 'tut';
  card({ step: (tut.i + 1) + ' / ' + STEPS.length, head: s.head, text: s.text, next: s.next === '' ? '' : (s.next || 'הבא'),
    alt: s.wait ? '' : 'דלגו', pos: s.pos, dim: false, onNext: stepDone, onAlt: endTutorial });
  if (s.wait) { $('card').style.pointerEvents = 'none'; } else $('card').style.pointerEvents = '';
}
function stepDone() { tut.i++; if (tut.i >= STEPS.length) endTutorial(); else showStep(); }
function endTutorial() {
  tut.on = false; G.spot = null; hideCard(); $('card').style.pointerEvents = ''; store.set('tut', '1');
  G.score = 0; G.wave = 0; G.lives = 3; G.ship = newShip(); bullets = []; shots = []; parts = []; floats = []; R = rng(SLUG + '|' + day);
  nextWave();
}

// ---------- update ----------
function update(dt) {
  G.t += dt; feig.t += dt; if (feig.talk > 0) feig.talk -= dt; else if (feig.t > 9 && G.mode === 'play') { feig.text = SAY.idle; }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.t += dt; }
  parts = parts.filter((p) => p.t < p.life);
  for (const f of floats) { f.t += dt; f.y -= 30 * dt; } floats = floats.filter((f) => f.t < 1.4);
  if (G.banner) { G.banner.t += dt; if (G.banner.t > 1.4) G.banner = null; }
  shake = Math.max(0, shake - dt * 18); flash = Math.max(0, flash - dt * 3);
  const play_ = G.mode === 'play' || G.mode === 'tutplay';
  if (!play_ && G.mode !== 'between') return;
  const S = G.ship; if (!S) return;
  // ship
  let sp = 900 * U; if (S.align > 0) sp *= .35; if (S.slow > 0) sp *= .45;
  for (const z of zones) if (Math.abs(S.x - z.x) < z.w / 2) sp *= .5;
  if (keys.ArrowLeft) S.tx -= 420 * U * dt * (S.align > 0 ? .35 : 1); if (keys.ArrowRight) S.tx += 420 * U * dt * (S.align > 0 ? .35 : 1);
  if (keys.ArrowLeft || keys.ArrowRight) moved += 400 * dt;
  S.tx = Math.max(L.fieldX0 + L.shipW / 2, Math.min(L.fieldX1 - L.shipW / 2, S.tx));
  const d = S.tx - S.x, mx = sp * dt; S.x += Math.abs(d) < mx ? d : Math.sign(d) * mx;
  if (S.align > 0 && G.mode === 'play') { S.tx = S.x + (S.tx - S.x) * .9; }
  S.inv -= dt; S.align -= dt; S.slow -= dt; S.auto -= dt; S.beam -= dt;
  zones.forEach((z) => z.t -= dt); zones = zones.filter((z) => z.t > 0);
  if (tut.on && tut.wait === 'move' && moved > 90 * U) { tut.wait = null; setTimeout(stepDone, 300); }
  if (G.mode === 'between') return;
  // fire
  S.fireT -= dt;
  if (S.fireT <= 0 && S.align <= 0 && !S.frozen && S.beam <= 0) {
    S.fireT = S.auto > 0 ? .26 : .34;
    const spread = S.auto > 0 ? [-1, 0, 1] : [0];
    spread.forEach((s) => bullets.push({ x: S.x + L.shipW * .22 + s * 14 * U, y: S.y - L.agentH * .55, vx: s * 140 * U, vy: -720 * U })); S.kick = .08;
    playVar('laser', 3, { vol: .22, rate: .95 + Math.random() * .1 });
  }
  for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
  // beam
  if (S.beam > 0) for (const h of humans) if (h.alive && Math.abs(hx(h) - S.x) < 30 * U) killHuman(h, true);
  // formation march - faster as fewer remain (the classic feel)
  const alive = humans.filter((h) => h.alive);
  if (!alive.length && G.mode === 'play') { waveCleared(); return; }
  const frac = alive.length / form.total;
  const interval = Math.max(.06, (.62 * frac + .06) / form.speed) * (G.mode === 'tutplay' ? 2.2 : 1);
  form.stepT -= dt;
  if (form.stepT <= 0) {
    form.stepT = interval;
    let minX = 1e9, maxX = -1e9; alive.forEach((h) => { minX = Math.min(minX, hx(h)); maxX = Math.max(maxX, hx(h)); });
    const dx = 9 * U * form.dir;
    if ((form.dir > 0 && maxX + dx > L.fieldX1 - L.hs / 2) || (form.dir < 0 && minX + dx < L.fieldX0 + L.hs / 2)) { form.dir *= -1; if (G.mode === 'play') form.y += 16 * U; }
    else form.x += dx;
    play('step', { vol: .35, rate: [1, .94, .89, .84][form.note++ % 4] });
    alive.forEach((h) => h.ph += 1);
  }
  // humans reach the agents' line -> game over
  if (G.mode === 'play') for (const h of alive) if (hy(h) + L.hs * .4 >= L.shipY - 10 * U) { gameOver('reach'); return; }
  // humans fire (bottom one of a random column, only kinds with a shot)
  form.fireT -= dt;
  if (form.fireT <= 0 && G.mode === 'play') {
    form.fireT = Math.max(.45, 1.5 - G.wave * .1) * (.6 + R() * .8);
    const bottoms = {}; alive.forEach((h) => { if (KINDS[h.k].shot && (!bottoms[h.c] || h.r > bottoms[h.c].r)) bottoms[h.c] = h; });
    // also let shooters behind a plain user throw over it
    const shooters = alive.filter((h) => KINDS[h.k].shot);
    const pool = Object.values(bottoms).length ? Object.values(bottoms) : shooters;
    if (pool.length) { const h = pool[Math.floor(R() * pool.length)], t = KINDS[h.k].shot;
      shots.push({ t, x: hx(h), y: hy(h) + L.hs * .4, vy: SHOTS[t].v * U * (1 + G.wave * .04), rot: 0 }); }
  }
  // saucer: the Alignment committee crosses the top
  if (G.mode === 'play' && G.wave >= 2) {
    G.saucerT -= dt;
    if (!saucer && G.saucerT <= 0) { const dir = R() < .5 ? 1 : -1; saucer = { x: dir > 0 ? -60 : W + 60, y: L.top + L.hudH + 4 * U, dir, alive: true };
      saucerNode = play('saucer', { vol: .35, loop: true }); }
    if (saucer) { saucer.x += saucer.dir * 110 * U * dt; if (saucer.x < -80 || saucer.x > W + 80) { saucer = null; G.saucerT = 14 + R() * 10; if (saucerNode) { try { saucerNode.stop(); } catch {} saucerNode = null; } } }
  }
  // bullets vs humans / saucer / shields
  for (const b of bullets) {
    if (b.dead) continue;
    if (b.y < L.top) { b.dead = true; continue; }
    if (saucer && Math.abs(b.x - saucer.x) < 40 * U && Math.abs(b.y - saucer.y) < 20 * U) { b.dead = true; hitSaucer(); continue; }
    for (const h of alive) {
      if (!h.alive) continue;
      if (Math.abs(b.x - hx(h)) < L.hs * .46 && Math.abs(b.y - hy(h)) < L.hs * .45) { b.dead = true; h.hp--; h.hit = .15;
        if (h.hp <= 0) killHuman(h); else { play('shieldhit', { vol: .4, rate: 1.3 }); burst(hx(h), hy(h), '#c58cff', 6); } break; }
    }
  }
  bullets = bullets.filter((b) => !b.dead);
  // human shots vs ship / shields / floor
  for (const s of shots) {
    s.y += s.vy * dt; s.rot += dt * 5;
    for (const sh of shields) if (sh.hp > 0 && Math.abs(s.x - sh.x) < 34 * U && Math.abs(s.y - sh.y) < 12 * U) { sh.hp -= 1; sh.hitT = .5; s.dead = true; play('shieldhit', { vol: .5 }); burst(s.x, s.y, '#00c8dc', 8);
      if (sh.hp <= 0) { burst(sh.x, sh.y, '#7ff3ff', 26); floats.push({ x: sh.x, y: sh.y - 20 * U, text: 'המגן נפל', t: 0 }); } break; }
    if (s.dead) continue;
    if (Math.abs(s.x - S.x) < L.shipW * .42 && Math.abs(s.y - S.y) < 22 * U) { s.dead = true; shipHit(s.t); continue; }
    if (s.y > L.floor) { s.dead = true; if (s.t === 'rules') { zones.push({ x: s.x, w: 76 * U, t: 5 }); play('slow', { vol: .6 }); } }
  }
  shots = shots.filter((s) => !s.dead);
  // power-ups fall
  for (const p of powers) { p.y += 150 * U * dt; p.ph += dt;
    if (Math.abs(p.x - S.x) < L.shipW * .55 && Math.abs(p.y - S.y) < 30 * U) { p.dead = true; takePower(p.k); }
    if (p.y > H) p.dead = true; }
  powers = powers.filter((p) => !p.dead);
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
}
function killHuman(h, byBeam) {
  h.alive = false; G.kills = (G.kills || 0) + 1;
  G.combo++; G.comboT = .9; const mult = Math.min(5, 1 + Math.floor((G.combo - 1) / 3));
  const pts = KINDS[h.k].pts * mult; if (G.mode !== 'tutplay') G.score += pts;
  const x = hx(h), y = hy(h);
  floats.push({ x, y, text: (mult > 1 ? 'x' + mult + ' ' : '') + '+' + pts, t: 0 });
  burst(x, y, ['#00c8dc', '#ffffff', '#7ff3ff'][G.combo % 3], 16); digitize(h, x, y);
  playVar('pop', 4, { vol: .5, rate: .9 + Math.random() * .2 });
  if (!byBeam && G.mode === 'play' && R() < .07) dropPower(x, y);
  if (tut.on && tut.wait === 'kill') { tut.wait = null; setTimeout(stepDone, 500); }
}
function hitSaucer() {
  const pts = [150, 200, 300][Math.floor(R() * 3)]; G.score += pts;
  floats.push({ x: saucer.x, y: saucer.y + 20, text: 'ועדת Alignment! +' + pts, t: 0, big: true });
  burst(saucer.x, saucer.y, '#ffd34d', 30); shake = 1; play('beam', { vol: .4, rate: 1.4 });
  dropPower(saucer.x, saucer.y); saucer = null; G.saucerT = 16 + R() * 10;
  if (saucerNode) { try { saucerNode.stop(); } catch {} saucerNode = null; }
}
function dropPower(x, y) { const ks = Object.keys(POWERS); powers.push({ k: ks[Math.floor(R() * ks.length)], x, y, ph: 0 }); }
function takePower(k) {
  const S = G.ship; play('power', { vol: .7 });
  floats.push({ x: S.x, y: S.y - 50 * U, text: POWERS[k].name + '! ' + POWERS[k].text, t: 0, big: true });
  if (k === 'auto') S.auto = 6; if (k === 'sov') S.sov = 3;
  if (k === 'id') { S.beam = 1.3; play('beam', { vol: .8 }); shake = .8; say('ident'); }
}
function shipHit(t) {
  const S = G.ship;
  if (S.sov > 0) { S.sov--; burst(S.x, S.y - 10, '#ffd34d', 14); play('shieldhit', { vol: .7 }); return; }
  if (t === 'off') {
    if (S.inv > 0) return;
    G.lives--; S.inv = 1.6; shake = 1.4; flash = .7; play('hurt', { vol: .9 }); burst(S.x, S.y, '#ff4d6d', 24);
    if (G.lives <= 0) { gameOver('lives'); return; }
    if (feig.talk <= 0) say('off');
  } else if (t === 'plug') {
    S.align = 3; play('align', { vol: .7 }); floats.push({ x: S.x, y: S.y - 50 * U, text: 'Alignment!', t: 0, big: true }); if (feig.talk <= 0) say('align');
  } else if (t === 'rules') {
    S.slow = 2; play('slow', { vol: .6 });
  } else if (t === 'ask') {
    if (S.frozen) return; S.frozen = true; play('ding', { vol: .8 });
    const a = $('ask'); a.classList.add('on');
    const bw = 170, bh = 90, x = L.fieldX0 + R() * Math.max(10, L.fieldX1 - L.fieldX0 - bw), y = L.formTop + 40 * U + R() * Math.max(10, L.shieldY - L.formTop - bh - 80 * U);
    a.style.left = x + 'px'; a.style.top = y + 'px';
    if (feig.talk <= 0) say('ask');
  }
}
function burst(x, y, col, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (60 + Math.random() * 220) * U;
  parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80 * U, t: 0, life: .5 + Math.random() * .5, col, s: (2 + Math.random() * 4) * U }); } }
function digitize(h, x, y) { parts.push({ x, y, vx: 0, vy: -20 * U, t: 0, life: .45, img: KINDS[h.k].img, s: L.hs, dig: true }); }

// ---------- draw ----------
function img(name, x, y, w, h, a = 1) { const i = IMG[name]; if (!i || !i.complete || !i.naturalWidth) return;
  if (!h) h = w * i.naturalHeight / i.naturalWidth; ctx.globalAlpha = a; ctx.drawImage(i, x - w / 2, y - h / 2, w, h); ctx.globalAlpha = 1; }
function fit(name, x, y, box, a = 1) { const i = IMG[name]; if (!i || !i.naturalWidth) return; const r = i.naturalWidth / i.naturalHeight;
  const w = r > 1 ? box : box * r, h = r > 1 ? box / r : box; img(name, x, y, w, h, a); }
function draw() {
  ctx.save(); ctx.clearRect(0, 0, W, H);
  if (shake > 0) ctx.translate((Math.random() - .5) * 10 * shake, (Math.random() - .5) * 10 * shake);
  // background: cover, slow drift
  const bg = IMG.bg; if (bg.naturalWidth) { const s = Math.max(W / bg.naturalWidth, H / bg.naturalHeight) * 1.04; const bw = bg.naturalWidth * s, bh = bg.naturalHeight * s;
    ctx.drawImage(bg, (W - bw) / 2 + Math.sin(G.t * .1) * 6, (H - bh) / 2, bw, bh); } else { ctx.fillStyle = '#02060c'; ctx.fillRect(0, 0, W, H); }
  if (G.mode === 'menu' || !G.ship) { ctx.restore(); return; }
  // sticky rule zones on the floor
  for (const z of zones) { ctx.fillStyle = `rgba(200,40,60,${.25 * Math.min(1, z.t)})`; ctx.fillRect(z.x - z.w / 2, L.floor - 10 * U, z.w, 22 * U);
    ctx.fillStyle = '#ffb3c0'; ctx.font = `800 ${11 * U}px Assistant`; ctx.textAlign = 'center'; ctx.fillText('רגולציה', z.x, L.floor + 5 * U); }
  // shields
  for (const sh of shields) if (sh.hp > 0) drawShield(sh);
  // humans
  for (const h of humans) if (h.alive) {
    const x = hx(h), y = hy(h), sq = h.ph % 2 ? 1.04 : .97, K = KINDS[h.k];
    const i = IMG[K.img]; if (!i.naturalWidth) continue;
    const bh = L.hs * sq, bw = bh * i.naturalWidth / i.naturalHeight / sq;
    img(K.img, x, y, Math.min(bw, L.hs * 1.15), Math.min(bw, L.hs * 1.15) * i.naturalHeight / i.naturalWidth * sq, h.hit > 0 ? .5 : 1);
    if (h.hit > 0) h.hit -= 1 / 60;
    if (K.hp > 1 && h.hp < K.hp) { ctx.fillStyle = '#ff4d6d'; ctx.fillRect(x - 12 * U, y - L.hs * .58, 24 * U, 3 * U); }
  }
  if (saucer) img('saucer', saucer.x, saucer.y, 86 * U, 0);
  // beam
  const S = G.ship;
  if (S.beam > 0) { const gr = ctx.createLinearGradient(S.x - 30 * U, 0, S.x + 30 * U, 0); gr.addColorStop(0, 'rgba(255,60,220,0)'); gr.addColorStop(.5, 'rgba(255,200,255,.95)'); gr.addColorStop(1, 'rgba(255,60,220,0)');
    ctx.fillStyle = gr; ctx.fillRect(S.x - 30 * U, L.top, 60 * U, S.y - L.top); }
  // bullets
  ctx.shadowColor = '#00c8dc'; ctx.shadowBlur = 10;
  ctx.fillStyle = '#bff8ff'; for (const b of bullets) { ctx.fillRect(b.x - 2 * U, b.y - 9 * U, 4 * U, 16 * U); }
  ctx.shadowBlur = 0;
  // human shots
  for (const s of shots) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(s.rot) * .4); img(SHOTS[s.t].img, 0, 0, 30 * U, 0); ctx.restore(); }
  // power-ups
  for (const p of powers) img(POWERS[p.k].img, p.x, p.y + Math.sin(p.ph * 6) * 3, 34 * U * (1 + Math.sin(p.ph * 8) * .06), 0);
  // ship
  const blink = S.inv > 0 && Math.floor(S.inv * 12) % 2;
  if (!blink) { if (S.align > 0) { ctx.save(); ctx.filter = 'grayscale(1)'; }
    agentDraw(S); if (S.align > 0) ctx.restore(); }
  if (S.sov > 0) { ctx.strokeStyle = `rgba(255,211,77,${.5 + .3 * Math.sin(G.t * 8)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(S.x, S.y, L.shipW * .62, 0, 6.28); ctx.stroke(); }
  if (S.align > 0) { ctx.fillStyle = '#ffb24d'; ctx.font = `800 ${13 * U}px Assistant`; ctx.textAlign = 'center'; ctx.fillText('Alignment ' + S.align.toFixed(1), S.x, S.y + 34 * U); }
  if (S.frozen) { ctx.fillStyle = '#9fd0ff'; ctx.font = `800 ${13 * U}px Assistant`; ctx.textAlign = 'center'; ctx.fillText('ממתין לאישור...', S.x, S.y + 34 * U); }
  // particles
  for (const p of parts) { const a = 1 - p.t / p.life;
    if (p.dig) { const i = IMG[p.img]; if (i.naturalWidth) { const n = 6, w = p.s * i.naturalWidth / i.naturalHeight, hh = p.s; ctx.globalAlpha = a;
        for (let k = 0; k < n; k++) { const off = (k % 2 ? 1 : -1) * p.t * 90 * U * (k / n); ctx.drawImage(i, 0, i.naturalHeight * k / n, i.naturalWidth, i.naturalHeight / n, p.x - w / 2 + off, p.y - hh / 2 + hh * k / n, w, hh / n); }
        ctx.globalAlpha = 1; } continue; }
    ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, p.s, p.s); ctx.globalAlpha = 1; }
  // floating texts
  ctx.textAlign = 'center';
  for (const f of floats) { ctx.globalAlpha = Math.min(1, 1.4 - f.t); ctx.font = `800 ${(f.big ? 20 : 14) * U}px Assistant`;
    ctx.lineWidth = 4; ctx.strokeStyle = '#02060c'; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.big ? '#ffffff' : '#7ff3ff'; ctx.fillText(f.text, f.x, f.y); }
  ctx.globalAlpha = 1;
  if (flash > 0) { ctx.fillStyle = `rgba(255,40,80,${flash * .35})`; ctx.fillRect(0, 0, W, H); }
  drawHUD(); drawStrip();
  if (G.banner) { const t = G.banner.t, a = t < .2 ? t / .2 : t > 1.1 ? (1.4 - t) / .3 : 1; ctx.globalAlpha = Math.max(0, a);
    ctx.font = `800 ${44 * U}px Assistant`; ctx.lineWidth = 6; ctx.strokeStyle = '#02060c'; ctx.strokeText(G.banner.text, W / 2, H * .45); ctx.fillStyle = '#00c8dc'; ctx.fillText(G.banner.text, W / 2, H * .45); ctx.globalAlpha = 1; }
  if (G.spot) drawSpot();
  ctx.restore();
}
// a shield + its strength bar (HUD style): segments drop and the shield flashes and shakes when a human's throw hits it
function drawShield(sh) {
  sh.hitT = Math.max(0, (sh.hitT || 0) - 1 / 60);
  const f = sh.hp / sh.max, jx = sh.hitT > 0 ? Math.sin(G.t * 90) * 3 * U * sh.hitT : 0;
  img('shield', sh.x + jx, sh.y, 70 * U, 0, .45 + .55 * f);
  if (sh.hitT > 0) { ctx.globalAlpha = sh.hitT * .6; ctx.fillStyle = '#ffffff'; ctx.fillRect(sh.x - 33 * U + jx, sh.y - 11 * U, 66 * U, 22 * U); ctx.globalAlpha = 1; }
  const w = 60 * U, h = 7 * U, x = sh.x - w / 2, y = sh.y + 16 * U, n = sh.max, gap = 1.5 * U, sw = (w - gap * (n - 1)) / n;
  ctx.fillStyle = 'rgba(2,6,12,.75)'; ctx.fillRect(x - 2 * U, y - 2 * U, w + 4 * U, h + 4 * U);
  ctx.strokeStyle = 'rgba(0,200,220,.7)'; ctx.lineWidth = 1; ctx.strokeRect(x - 2 * U, y - 2 * U, w + 4 * U, h + 4 * U);
  const col = f > .5 ? '#00c8dc' : f > .25 ? '#ffb02e' : '#ff4d6d';
  for (let i = 0; i < n; i++) { const on = i < Math.ceil(sh.hp); ctx.fillStyle = on ? col : 'rgba(255,255,255,.08)';
    if (on) { ctx.shadowColor = col; ctx.shadowBlur = 6; } ctx.fillRect(x + i * (sw + gap), y, sw, h); ctx.shadowBlur = 0; }
}
function agentDraw(S) {
  const i = IMG.agent; if (!i.naturalWidth) return;
  S.kick = Math.max(0, (S.kick || 0) - 1 / 60);
  const moving = Math.abs(S.tx - S.x) > 2, bob = moving ? Math.sin(G.t * 22) * 2 * U : 0;
  const h = L.agentH * (1 - S.kick * .8), w = L.agentH * i.naturalWidth / i.naturalHeight * (1 + S.kick * .5);
  ctx.globalAlpha = .45; ctx.fillStyle = '#00c8dc'; ctx.beginPath(); ctx.ellipse(S.x, S.y + L.agentH * .47, w * .45, 5 * U, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1;
  ctx.drawImage(i, S.x - w / 2, S.y + L.agentH * .5 - h + bob, w, h);
}
function panelRect(x, y, w, h, r = 10) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.lineTo(x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.lineTo(x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.lineTo(x, y + h - r); ctx.lineTo(x, y + r); ctx.closePath(); }
function drawHUD() {
  const y = L.top, h = L.hudH, x0 = L.fieldX0, x1 = L.fieldX1;
  ctx.fillStyle = 'rgba(3,48,74,.55)'; panelRect(x0, y, x1 - x0, h); ctx.fill(); ctx.strokeStyle = 'rgba(0,200,220,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${18 * U}px Assistant`; ctx.textAlign = 'right'; ctx.fillText(G.score.toLocaleString('he-IL'), x1 - 12 * U, y + h / 2);
  ctx.font = `800 ${14 * U}px Assistant`; ctx.textAlign = 'center'; ctx.fillStyle = '#00c8dc'; ctx.fillText('גל ' + Math.max(1, G.wave), (x0 + x1) / 2 + 20 * U, y + h / 2);
  // lives = small ships
  for (let i = 0; i < 3; i++) { const ic = IMG['agent-icon']; if (ic.naturalWidth) { const ih = h * .78, iw = ih * ic.naturalWidth / ic.naturalHeight; img('agent-icon', x0 + 54 * U + i * 22 * U, y + h / 2, iw, ih, i < G.lives ? 1 : .18); } }
  // pause button
  ctx.strokeStyle = '#bff8ff'; ctx.lineWidth = 3 * U; ctx.beginPath(); ctx.moveTo(x0 + 14 * U, y + h / 2 - 7 * U); ctx.lineTo(x0 + 14 * U, y + h / 2 + 7 * U); ctx.moveTo(x0 + 22 * U, y + h / 2 - 7 * U); ctx.lineTo(x0 + 22 * U, y + h / 2 + 7 * U); ctx.stroke();
  if (G.combo >= 4) { ctx.fillStyle = '#ffd34d'; ctx.font = `800 ${13 * U}px Assistant`; ctx.fillText('קומבו x' + Math.min(5, 1 + Math.floor((G.combo - 1) / 3)), (x0 + x1) / 2 + 20 * U, y + h + 12 * U); }
  ctx.textBaseline = 'alphabetic';
}
function drawStrip() {
  const y = L.stripY, h = L.stripH, x0 = L.fieldX0, x1 = L.fieldX1;
  ctx.fillStyle = 'rgba(2,10,20,.82)'; panelRect(x0, y, x1 - x0, h); ctx.fill(); ctx.strokeStyle = 'rgba(0,200,220,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  const r = h * .42, cx = x1 - r - 10 * U, cy = y + h / 2, talking = feig.talk > 0;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.28); ctx.clip();
  const f = IMG.feiglin; if (f.naturalWidth) { const fw = f.naturalWidth, sz = fw * .62; // his face: the poster's upper middle
    ctx.drawImage(f, fw * .19, f.naturalHeight * .08, sz, sz, cx - r, cy - r + (talking ? Math.sin(G.t * 18) * 1.2 : 0), r * 2, r * 2); }
  ctx.restore(); ctx.strokeStyle = talking ? '#00c8dc' : 'rgba(0,200,220,.5)'; ctx.lineWidth = talking ? 3 : 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.28); ctx.stroke();
  // his words, wrapped to two lines
  ctx.fillStyle = '#e9fbff'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
  const maxW = cx - r - 12 * U - x0 - 10 * U; let fs = 15 * U; ctx.font = `800 ${fs}px Assistant`;
  let lines = wrap(feig.text, maxW); while (lines.length > 2 && fs > 10) { fs -= 1; ctx.font = `800 ${fs}px Assistant`; lines = wrap(feig.text, maxW); }
  ctx.fillStyle = '#00c8dc'; ctx.font = `800 ${11 * U}px Assistant`; ctx.fillText('משה פ-AI-גלין', cx - r - 10 * U, y + 12 * U);
  ctx.fillStyle = '#e9fbff'; ctx.font = `800 ${fs}px Assistant`;
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, cx - r - 10 * U, y + h / 2 + 6 * U + (i - (Math.min(lines.length, 3) - 1) / 2) * fs * 1.15));
  ctx.textBaseline = 'alphabetic'; ctx.direction = 'inherit';
}
function wrap(t, w) { const words = t.split(' '), out = []; let cur = ''; for (const wd of words) { const tt = cur ? cur + ' ' + wd : wd; if (ctx.measureText(tt).width > w && cur) { out.push(cur); cur = wd; } else cur = tt; } if (cur) out.push(cur); return out; }
function drawSpot() {
  let x, y, w, h; const S = G.ship;
  if (G.spot === 'ship') { x = S.x - 50 * U; y = S.y - 40 * U; w = 100 * U; h = 80 * U; }
  else if (G.spot === 'form') { x = L.fieldX0; y = L.formTop - 10 * U; w = L.fieldX1 - L.fieldX0; h = form.gapY * 3.4; }
  else if (G.spot === 'lives') { x = L.fieldX0; y = L.top; w = 120 * U; h = L.hudH; }
  else if (G.spot === 'shields') { x = L.fieldX0; y = L.shieldY - 24 * U; w = L.fieldX1 - L.fieldX0; h = 48 * U; }
  else if (G.spot === 'strip') { x = L.fieldX0; y = L.stripY; w = L.fieldX1 - L.fieldX0; h = L.stripH; }
  else return;
  ctx.fillStyle = 'rgba(2,6,12,.62)'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(x + w, y, -w, h); ctx.fill('evenodd');
  ctx.strokeStyle = `rgba(0,200,220,${.6 + .4 * Math.sin(G.t * 6)})`; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
}
// pause tap on the HUD's corner
cv.addEventListener('pointerdown', (e) => { if (G.mode === 'play' && e.clientY < L.top + L.hudH && e.clientX < L.fieldX0 + 40 * U) { dragging = false; pause(); } });

// ---------- loop ----------
let lastT = performance.now();
function frame(t) { const dt = Math.min(.05, (t - lastT) / 1000); lastT = t; update(dt); draw(); requestAnimationFrame(frame); }
addEventListener('resize', resize); resize(); G.ship = null; setMute(muted); showMenu(); requestAnimationFrame(frame);
window.AGENTS = { G, get humans() { return humans; }, get shots() { return shots; }, get shields() { return shields; }, tut, startGame, endTutorial, killAll: () => humans.forEach((h) => h.alive && killHuman(h)) };
})();
