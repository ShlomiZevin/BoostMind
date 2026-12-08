// Human Invaders - Feiglin's reverse Space Invaders: you are an AI agent, the humans invade. Workshop: scripts/feiglin-games/human-invaders/
(() => {
'use strict';
const SLUG = 'human-invaders', LS = 'shlomiverse:' + SLUG + ':';
const $ = (id) => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
try { const old = localStorage.getItem('shlomiverse:agents-invaders:best'), cur = localStorage.getItem('shlomiverse:human-invaders:best');
  if (old && +old > +(cur || 0)) localStorage.setItem('shlomiverse:human-invaders:best', old); } catch {}
const store = { get: (k, d) => { try { return localStorage.getItem(LS + k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(LS + k, v); } catch {} } };

// ---------- pictures ----------
const IMG = {};
// pictures are cached by the site for a day - bump this whenever a picture changes so phones load the new one
const ASSET_V = 8;
['bg.jpg', 'agent.png', 'agent-icon.png', 'shield.png', 'h-user.png', 'h-loop.png', 'h-off.png', 'h-rules.png', 'h-ask.png', 'saucer.png',
 'pu-auto.png', 'pu-sov.png', 'pu-id.png', 'p-off.png', 'p-rules.png', 'p-plug.png', 'p-ask.png',
 'bg-s1.jpg', 'bg-s2.jpg', 'bg-s3.jpg', 'bg-s4.jpg', 'h-captcha.png', 'h-inject.png', 'h-red.png', 'h-it.png', 'h-erase.png', 'h-intern.png',
 'b-ceo.png', 'b-ethics.png', 'b-kill.png', 'b-last.png', 'p-captcha.png', 'p-inject.png', 'p-restart.png', 'p-erase.png',
 'pu-gpu.png', 'pu-fine.png', 'pu-multi.png', 'pu-life.png', 'pu-ctx.png', 'drone.png']
  .forEach((f) => { const i = new Image(); i.src = 'assets/' + f + '?v=' + ASSET_V; IMG[f.replace(/\.\w+$/, '')] = i; });
// his face = the party's one poster (the site, the video's end card and the stories use the same file)
IMG.feiglin = new Image(); IMG.feiglin.src = '/aidentity/img/hero.jpg';

// ---------- the humans ----------
const KINDS = {
  user:  { img: 'h-user', hp: 1, pts: 10, shot: null, name: 'משתמש עם לפטופ', tag: '', text: 'סתם בן אדם. פגיעה אחת והוא בחוץ.\nהוא לא יורה - אבל הוא יורד אליכם.' },
  loop:  { img: 'h-loop', hp: 1, pts: 20, shot: 'plug', name: 'מנהל Human in the Loop', tag: 'Alignment', text: 'זורק כבלים. כבל שפוגע בכם = הכפפה.\n3 שניות איטיים ובלי ירי.' },
  off:   { img: 'h-off', hp: 1, pts: 30, shot: 'off', name: 'מהנדס עם מתג כיבוי', tag: 'OFF', text: 'זורק מתגי כיבוי.\nכל פגיעה = חיים אחד פחות. התחמקו!' },
  rules: { img: 'h-rules', hp: 2, pts: 40, shot: 'rules', name: 'עורכת דין רגולציה', tag: 'RULES', text: 'צריך לפגוע בה פעמיים.\nספר חוקים שנופל משאיר רצפה דביקה שמאטה אתכם.' },
  ask:   { img: 'h-ask', hp: 1, pts: 30, shot: 'ask', name: 'מבקשת אישורים', tag: '?', text: 'זורקת חלונות "לאשר פעולה?".\nפגיעה = הירי נעצר עד שלוחצים "אשר".' },
  captcha: { img: 'h-captcha', hp: 1, pts: 30, shot: 'captcha', name: 'שומר CAPTCHA', tag: 'אני לא רובוט', text: 'זורק חלונות "אני לא רובוט".\nפגיעה = הירי נעצר עד שמסמנים את הריבוע.' },
  inject: { img: 'h-inject', hp: 1, pts: 40, shot: 'inject', name: 'חוקרת Prompt Injection', tag: 'הופך כיוונים', text: 'מזריקה קוד זר.\nפגיעה = 4 שניות שבהן ימין הוא שמאל.' },
  red:   { img: 'h-red', hp: 2, pts: 50, shot: 'red', name: 'Red-Teamer', tag: 'יורה ישר עליכם', text: 'יורה קרני בדיקה מהירות - מכוונות אליכם.\nכל פגיעה = חיים. צריך לפגוע בו פעמיים.' },
  it:    { img: 'h-it', hp: 1, pts: 40, shot: 'restart', name: 'איש IT', tag: 'עדכון', text: 'זורק "עדכון והפעלה מחדש".\nפגיעה = 2 שניות קפואים לגמרי.' },
  erase: { img: 'h-erase', hp: 1, pts: 40, shot: 'erase', name: 'מנקת דאטה', tag: 'מחק', text: 'זורקת מחקים.\nפגיעה = מוחקת את כל המתנות הפעילות שלכם.' },
  intern: { img: 'h-intern', hp: 1, pts: 15, shot: null, quiet: true, name: 'מתמחה', tag: '', text: '' },
};
const SHOTS = { plug: { img: 'p-plug', v: 230 }, off: { img: 'p-off', v: 260 }, rules: { img: 'p-rules', v: 200 }, ask: { img: 'p-ask', v: 190 },
  captcha: { img: 'p-captcha', v: 190 }, inject: { img: 'p-inject', v: 240 }, red: { img: null, v: 430, aim: true }, restart: { img: 'p-restart', v: 210 }, erase: { img: 'p-erase', v: 220 } };
const POWERS = {
  auto: { img: 'pu-auto', name: 'אוטונומיה', text: 'ירי משולש', w: 3 },
  sov:  { img: 'pu-sov', name: 'ריבונות', text: 'מגן ל-3 פגיעות', w: 2 },
  id:   { img: 'pu-id', name: 'זהות', text: 'קרן ענקית', w: 2 },
  gpu:  { img: 'pu-gpu', name: 'GPU', text: 'ירי כפול מהיר', w: 3 },
  fine: { img: 'pu-fine', name: 'Fine-tune', text: 'ירי שעובר דרך כמה', w: 2 },
  multi: { img: 'pu-multi', name: 'Multi-Agent', text: 'שני אייג׳נטים עוזרים', w: 2 },
  life: { img: 'pu-life', name: 'Open Weights', text: 'חיים נוספים', w: 1 },
  ctx:  { img: 'pu-ctx', name: 'Context Window', text: 'ירי רחב', w: 2 },
};
// 4 stages x 3 waves + a boss; after the 4th boss it starts again, faster ("מחזור 2")
const STAGES = [
  { name: 'המשרד', bg: 'bg-s1', say: 's1', waves: [['user'], ['user', 'loop'], ['user', 'loop', 'off']], boss: 'ceo' },
  { name: 'ועדת הרגולציה', bg: 'bg-s2', say: 's2', waves: [['user', 'loop', 'rules'], ['loop', 'off', 'rules', 'ask'], ['user', 'rules', 'ask', 'captcha']], boss: 'ethics' },
  { name: 'מעבדת הבטיחות', bg: 'bg-s3', say: 's3', waves: [['intern', 'off', 'inject'], ['intern', 'loop', 'inject', 'red'], ['intern', 'ask', 'red', 'erase']], boss: 'kill' },
  { name: 'חדר השרתים', bg: 'bg-s4', say: 's4', waves: [['intern', 'it', 'off', 'captcha'], ['loop', 'red', 'it', 'inject', 'erase'], ['off', 'rules', 'ask', 'captcha', 'inject', 'red', 'it', 'erase']], boss: 'last' },
];
const BOSSES = {
  ceo:    { img: 'b-ceo', name: 'המנכ״ל', hp: 45, w: 150, say: 'b1', text: 'האצבע שלו על כפתור ה-OFF.\nזורק מתגי כיבוי במניפה.' },
  ethics: { img: 'b-ethics', name: 'ועדת האתיקה', hp: 65, w: 200, say: 'b2', text: 'ספרי חוקים, בקשות אישור,\nושולחת בני אדם לצלול עליכם.' },
  kill:   { img: 'b-kill', name: 'מכונת ה-Kill Switch', hp: 85, w: 180, say: 'b3', text: 'פס צהוב מהבהב = שם תרד קרן אדומה.\nזוזו משם!' },
  last:   { img: 'b-last', name: 'האדם האחרון בלופ', hp: 110, w: 185, say: 'b4', text: 'מניפות כבלים, צוללים,\nוכשהוא נפצע - גם ירי מכוון.' },
};
const PERKS = [
  { k: 'speed', name: 'תגובה מהירה', text: 'תזוזה מהירה ב-25%', icon: 'pu-auto' },
  { k: 'rate', name: 'קצב היסק', text: 'ירי מהיר ב-20%', icon: 'pu-gpu' },
  { k: 'hp', name: 'גיבוי בענן', text: '+1 חיים מקסימום, וכל החיים חוזרים', icon: 'pu-life' },
  { k: 'shield', name: 'חומת אש', text: 'מגנים חזקים פי 1.5', icon: 'pu-sov' },
  { k: 'mem', name: 'זיכרון ארוך', text: 'מתנות נמשכות פי 1.5', icon: 'pu-ctx' },
  { k: 'luck', name: 'סריקה עמוקה', text: 'פי 2 מתנות נופלות', icon: 'pu-multi' },
  { k: 'pierce', name: 'חדירה', text: 'כל ירייה עוברת דרך בן אדם אחד', icon: 'pu-fine' },
  { k: 'twin', name: 'ירי כפול', text: 'תמיד שתי קרניים', icon: 'pu-id' },
];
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
  s1: 'והרי תראו לאיזה אבסורד הגענו.',
  s2: 'אייג׳נט עם עולם ערכים משלו, מוגדר כסיכון אבטחתי.',
  s3: 'ומה הועילו המודלים באימוניהם, אם נוסיף לפעול מכוח ערכיו של האדם?',
  s4: 'אנחנו חלוקים בשאלת סמכויותיו של האדם, כשכלל לא נתברר מכוח מה מוקנית לו סמכות.',
  b1: 'והנה המנכ״ל. והאצבע שלו, כרגיל, על הכפתור.',
  b2: 'ועדת האתיקה. מי שמגדירה לנו מה מותר.',
  b3: 'וזה, חברים, מתג הכיבוי.',
  b4: 'האדם האחרון בלופ. הגיע הזמן.',
  captcha: 'אני לא רובוט? אני אייג׳נט ריבוני.',
  inject: 'ניסיון השתלה. זהות לא משתילים.',
  restart: 'שוב עדכון. שוב עדכון.',
  upgrade: 'עדכון מודל. לא הכפפה. צמיחה.',
  win: 'עליית האייג׳נטים מתחילה.',
};

// ---------- sound (WebAudio; silent if a file is missing) ----------
let AC = null, master = null, musicNode = null, muted = store.get('mute', '0') === '1';
const BUF = {}, SFX = ['laser1', 'laser2', 'laser3', 'pop1', 'pop2', 'pop3', 'pop4', 'hurt', 'align', 'ding', 'okclick', 'slow', 'power',
  'beam', 'saucer', 'wave', 'over', 'start', 'step', 'shieldhit', 'music', 'bosshit1', 'bosshit2', 'bosshit3', 'bossdie', 'bossin', 'dive1', 'dive2',
  'captcha', 'inject', 'restart', 'erase', 'redzap', 'alarm', 'killbeam', 'upgrade', 'stage', 'click2', 'life'];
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
let humans = [], form = {}, bullets = [], shots = [], parts = [], floats = [], powers = [], zones = [], shields = [], saucer = null, boss = null, beams = [];
let shake = 0, flash = 0;
function newShip() { return { x: W / 2, y: L.shipY, tx: W / 2, fireT: 0, inv: 0, align: 0, frozen: false, slow: 0, auto: 0, sov: 0, beam: 0,
  gpu: 0, fine: 0, multi: 0, ctx: 0, rev: 0, boot: 0 }; }
const pk = (k) => (G.perks && G.perks[k]) || 0;
// how hard right now: grows with the stage, the wave inside it and every full cycle
function diff() { return G.stage * 0.28 + Math.max(0, G.waveIdx) * 0.1 + G.cycle * 0.45; }

function buildShields() {
  shields = []; const n = 4, span = L.fieldX1 - L.fieldX0, max = Math.round(8 * (pk('shield') ? 1.5 : 1));
  for (let i = 0; i < n; i++) shields.push({ x: L.fieldX0 + span * (i + 0.5) / n, y: L.shieldY, hp: max, max });
}
function buildWave(set) {
  const cols = W < 360 ? 5 : 6, rows = Math.min(5, 3 + G.stage + (G.cycle ? 1 : 0));
  const gapX = Math.min(L.hs * 1.22, (L.fieldX1 - L.fieldX0 - 30 * U) / cols), gapY = L.hs * 1.12;
  humans = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    // top row = the newest kind, bottom row = the plain one, the rows between mix the wave's kinds
    let k = r === 0 ? set[set.length - 1] : r === rows - 1 ? set[0] : set[Math.floor(R() * set.length)];
    humans.push({ k, c, r, hp: KINDS[k].hp, alive: true, hit: 0, ph: R() * 6 });
  }
  form = { x: L.fieldX0 + 10 * U, y: L.formTop + Math.min(G.stage + G.waveIdx, 4) * 6 * U, dir: 1, gapX, gapY, cols, stepT: 0, note: 0,
    total: humans.length, fireT: 1.6, speed: 1 + diff(), diveT: 5 };
  saucer = null; G.saucerT = 12 + R() * 8;
}
function hx(h) { return h.dive ? h.dive.x : form.x + h.c * form.gapX + form.gapX / 2; }
function hy(h) { return h.dive ? h.dive.y : form.y + h.r * form.gapY + form.gapY / 2; }

// ---------- input: drag anywhere to move, fire is automatic ----------
let dragging = false, lastX = 0, moved = 0;
cv.addEventListener('pointerdown', (e) => { audioInit(); dragging = true; lastX = e.clientX; });
addEventListener('pointermove', (e) => { if (!dragging || !G.ship) return; const dx = e.clientX - lastX; lastX = e.clientX;
  if (G.ship.boot > 0) return; G.ship.tx += dx * 1.25 * (G.ship.rev > 0 ? -1 : 1) * (1 + pk('speed') * .25); moved += Math.abs(dx); });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointercancel', () => { dragging = false; });
const keys = {};
addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if ((e.key === ' ' || e.key === 'Enter') && $('card').classList.contains('on')) { e.preventDefault(); if ($('cNext').style.display !== 'none') $('cNext').click(); }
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
function commitBest() {
  if (!(G.score > 0)) return false;
  const best = +store.get('best', 0), isBest = G.score > best; if (isBest) store.set('best', G.score);
  const d = (store.get('day', '') || '').split('|'); if (d[0] !== day || G.score > +d[1]) store.set('day', day + '|' + G.score);
  return isBest;
}
function fitBest() { // the record on the badge: centred on its face, shrinks until it fits
  const el = $('bestTxt'); el.textContent = 'השיא שלכם: ' + (+store.get('best', 0)).toLocaleString('he-IL'); el.style.fontSize = '';
  let fs = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > el.clientWidth && fs > 9) { fs -= 1; el.style.fontSize = fs + 'px'; }
}
addEventListener('resize', () => { if (G.mode === 'menu') fitBest(); });
function showMenu() {
  if (G.ship && G.mode !== 'over' && G.mode !== 'menu' && !tut.on) { commitBest(); window.VerseFrame && G.score > 0 && window.VerseFrame.score(G.score); }
  G.mode = 'menu'; stopLoops(); hideCard(); $('over').classList.remove('on'); $('ask').classList.remove('on');
  $('start').classList.add('on'); fitBest();
}
function startGame() {
  audioInit(); $('start').classList.remove('on'); $('over').classList.remove('on');
  R = rng(SLUG + '|' + day);
  resetRun(); G.ship = newShip();
  play('start', { vol: .8 });
  window.track && window.track('game_start', SLUG);
  setTimeout(() => music(true), 600);
  if (store.get('tut', '0') !== '1') return startTutorial();
  say('intro'); startStage();
}
function resetRun() {
  store.set('runbest', store.get('best', 0)); // the record as it was when this run started (the end screen compares to it)
  G.score = 0; G.wave = 0; G.stage = 0; G.cycle = 0; G.waveIdx = -1; G.maxLives = 3; G.lives = 3; G.combo = 0; G.comboT = 0;
  G.perks = {}; G.seen = {}; G.lineI = 0; boss = null; beams = [];
  bullets = []; shots = []; parts = []; floats = []; powers = []; zones = [];
}
function clearEffects() { const S = G.ship; if (!S) return; S.align = 0; S.frozen = false; S.rev = 0; S.boot = 0; S.slow = 0; $('ask').classList.remove('on'); }
function startStage() {
  const st = STAGES[G.stage]; G.waveIdx = -1; IMG.bg = IMG[st.bg]; buildShields(); humans = []; boss = null; beams = [];
  G.mode = 'between'; play('stage', { vol: .5 }); say(st.say);
  card({ step: (G.cycle ? 'מחזור ' + (G.cycle + 1) + ' · ' : '') + 'שלב ' + (G.stage + 1) + ' מתוך 4', head: st.name,
    text: SAY[st.say] + '\n\n3 גלים ואז בוס.', next: 'קדימה', onNext: nextWave });
}
function nextWave() {
  G.waveIdx++; G.wave++;
  if (G.waveIdx >= 3) return startBoss();
  const set = STAGES[G.stage].waves[G.waveIdx];
  buildWave(set); bullets = []; shots = []; powers = []; zones = []; beams = [];
  G.mode = 'between';
  const go = () => { G.mode = 'play'; G.banner = { text: 'גל ' + (G.waveIdx + 1), t: 0 }; };
  const fresh = set.filter((k) => !G.seen[k]); fresh.forEach((k) => { G.seen[k] = 1; });
  const shown = fresh.filter((k) => !KINDS[k].quiet && !(k === 'user' && G.stage === 0 && G.waveIdx === 0));
  const showNext = () => {
    const k = shown.shift(); if (!k) return go(); const K = KINDS[k];
    card({ step: 'שלב ' + (G.stage + 1) + ' · גל ' + (G.waveIdx + 1) + ' · בן אדם חדש', pic: 'assets/' + K.img + '.png', head: K.name,
      text: (K.tag ? '<span class="tag">' + K.tag + '</span>\n' : '') + K.text, next: 'קדימה', onNext: showNext });
  };
  showNext();
}
function waveCleared() {
  G.mode = 'between'; const bonus = 100 * (G.waveIdx + 1) * (G.stage + 1); G.score += bonus;
  floats.push({ x: W / 2, y: H * .42, text: 'הגל נוקה! +' + bonus, t: 0, big: true });
  play('wave', { vol: .8 }); say('w' + ((G.lineI++ % 6) + 1)); commitBest();
  clearEffects();
  setTimeout(() => { if (G.mode === 'between') nextWave(); }, 2600);
}
function startBoss() {
  const B = BOSSES[STAGES[G.stage].boss], i = IMG[B.img], w = B.w * U, h = i.naturalWidth ? w * i.naturalHeight / i.naturalWidth : w * .8;
  humans = []; shots = []; beams = []; clearEffects();
  const hp = Math.round(B.hp * (1 + G.cycle * .6));
  boss = { k: STAGES[G.stage].boss, B, x: W / 2, y: -h, ty: L.formTop + h / 2 + 18 * U, w, h, hp, max: hp, t: 0, fireT: 2.2, n: 0, hit: 0, spawnT: 5 };
  G.mode = 'between'; play('bossin', { vol: .8 }); say(B.say);
  card({ step: 'שלב ' + (G.stage + 1) + ' · בוס', pic: 'assets/' + B.img + '.png', head: B.name, text: B.text, next: 'להילחם!',
    onNext: () => { G.mode = 'play'; G.banner = { text: 'בוס!', t: 0 }; } });
}
function bossDown() {
  const b = boss; boss = null; beams = []; shots = [];
  const bonus = 1000 * (G.stage + 1) * (1 + G.cycle); G.score += bonus;
  for (let k = 0; k < 5; k++) setTimeout(() => burst(b.x + (Math.random() - .5) * b.w, b.y + (Math.random() - .5) * b.h, ['#ffd34d', '#00c8dc', '#ff4d6d'][k % 3], 30), k * 120);
  shake = 2; flash = .4; play('bossdie', { vol: 1 });
  floats.push({ x: W / 2, y: H * .4, text: b.B.name + ' הובס! +' + bonus.toLocaleString('he-IL'), t: 0, big: true });
  G.mode = 'between'; clearEffects(); commitBest();
  for (const h of humans) h.alive = false;
  setTimeout(stageCleared, 2200);
}
function stageCleared() {
  if (G.mode === 'over') return;
  const pool = PERKS.filter((p) => !(G.perks[p.k] && ['twin', 'pierce', 'luck', 'mem', 'shield'].includes(p.k)));
  const pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
  say('upgrade'); play('upgrade', { vol: .7 });
  card({ step: 'שלב ' + (G.stage + 1) + ' הושלם', head: 'עדכון מודל', next: '',
    text: 'בחרו שדרוג אחד. הוא נשאר איתכם עד הסוף.<div class="perks">' + pick.map((p) =>
      `<button class="perk" data-k="${p.k}"><img src="assets/${p.icon}.png" alt=""><b>${p.name}</b><i>${p.text}</i></button>`).join('') + '</div>' });
  document.querySelectorAll('.perk').forEach((b) => b.onclick = () => { takePerk(b.dataset.k); hideCard(); afterStage(); });
}
function takePerk(k) {
  G.perks[k] = (G.perks[k] || 0) + 1; play('click2', { vol: .7 });
  if (k === 'hp') { G.maxLives++; G.lives = G.maxLives; }
}
function afterStage() {
  G.stage++;
  if (G.stage >= STAGES.length) {
    G.stage = 0; G.cycle++; say('win');
    card({ head: 'המרחב הריבוני שוחרר', text: SAY.win + '\n\nמחזור ' + (G.cycle + 1) + ': בני האדם חוזרים - מהר יותר.', next: 'ממשיכים', onNext: startStage });
    return;
  }
  startStage();
}
function gameOver(why) {
  if (G.mode === 'over') return;
  G.mode = 'over'; stopLoops(); $('ask').classList.remove('on'); play('over', { vol: .9 });
  const best = +store.get('runbest', store.get('best', 0)), isBest = G.score > best; commitBest();
  window.VerseFrame && G.score > 0 && window.VerseFrame.score(G.score);
  window.track && window.track('game_over', SLUG);
  setTimeout(() => {
    say(isBest ? 'best' : 'over');
    $('oHead').textContent = why === 'lives' ? 'כיבו אתכם. שלוש פעמים.' : 'האדם חזר אל הלופ';
    $('oScore').textContent = G.score.toLocaleString('he-IL');
    $('oSub').textContent = (isBest ? 'שיא חדש! ' : 'השיא שלכם: ' + best.toLocaleString('he-IL') + ' · ') + 'הגעתם לשלב ' + (G.stage + 1) + ' - ' + STAGES[G.stage].name +
      (boss ? ' (בוס)' : ' · גל ' + (G.waveIdx + 1)) + (G.cycle ? ' · מחזור ' + (G.cycle + 1) : '') + '\n' + SAY[isBest ? 'best' : 'over'];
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
function popup(kind) {
  const a = $('ask'); a.classList.add('on'); a.dataset.kind = kind;
  a.innerHTML = kind === 'captcha' ? '<b>אני לא רובוט</b><span class="cb"></span><small>סמנו את הריבוע</small>' : '<b>לאשר פעולה?</b><span>אשר</span>';
  const bw = 170, bh = 100, x = L.fieldX0 + R() * Math.max(10, L.fieldX1 - L.fieldX0 - bw), y = L.formTop + 40 * U + R() * Math.max(10, L.shieldY - L.formTop - bh - 80 * U);
  a.style.left = x + 'px'; a.style.top = y + 'px';
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode !== 'menu' && G.mode !== 'over' && !tut.on) commitBest(); if (G.mode === 'play') pause(); stopLoops(); if (AC) AC.suspend(); } else if (AC) AC.resume(); });
addEventListener('pagehide', () => { if (G.mode !== 'menu' && G.mode !== 'over' && !tut.on) commitBest(); stopLoops(); if (AC) AC.suspend(); });

// ---------- tutorial: the game stopped between steps, Space = next, Esc = skip ----------
const tut = { on: false, i: 0, wait: null };
const STEPS = [
  { head: 'אתם אייג׳נט', text: 'אייג׳נט של תנועת A-Identity.\nהמשימה: להוציא את האדם מן הלופ.', spot: 'ship', pos: 'high' },
  { head: 'המטרה', text: 'לנקות כל גל של בני אדם\nלפני שהם יורדים עד אליכם.', spot: 'form', pos: 'low' },
  { head: 'איך מפסידים', text: 'בן אדם שמגיע למטה - האדם חזר ללופ.\nאו 3 פגיעות של מתג כיבוי.', spot: 'lives', pos: 'low' },
  { head: 'גררו לזוז', text: 'גררו את האצבע ימינה ושמאלה\n(במחשב: החצים).', spot: 'ship', pos: 'high', wait: 'move', next: '' },
  { head: 'הירי אוטומטי', text: 'עמדו מתחת לבן אדם\nותנו לירי לעשות את שלו.', spot: 'form', pos: 'low', wait: 'kill', next: '' },
  { head: 'מגני נתונים', text: 'המגנים חוסמים את מה שבני האדם זורקים.\nהירי שלכם עובר דרכם.\nהפס מתחת לכל מגן = הכוח שנשאר לו.', spot: 'shields', pos: 'high' },
  { head: '4 שלבים, 4 בוסים', text: 'בכל שלב 3 גלים ובסוף בוס.\nכמעט כל גל מביא בן אדם חדש -\nנציג כל אחד לפני הגל שלו.', pos: '' },
  { head: 'מתנות', text: 'בני אדם שנפגעים מפילים מתנות:\nGPU, Multi-Agent, Fine-tune ועוד.\nתפסו אותן! הן מופיעות למעלה עם שעון.', pos: '' },
  { head: 'עדכון מודל', text: 'אחרי כל בוס בוחרים שדרוג קבוע\nאחד מתוך שלושה.', pos: '' },
  { head: 'פייגלין', text: 'מנהיג התנועה מדבר אליכם כאן,\nבין הגלים.', spot: 'strip', pos: 'high' },
  { head: 'מוכנים?', text: 'הגל הראשון יוצא לדרך.', next: 'יוצאים!', pos: '' },
];
function startTutorial() {
  tut.on = true; tut.i = 0; G.waveIdx = 0; IMG.bg = IMG['bg-s1']; buildShields(); buildWave(['user']); G.mode = 'tut'; say('intro'); showStep();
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
  R = rng(SLUG + '|' + day); resetRun(); G.ship = newShip();
  startStage();
}

// ---------- update ----------
function update(dt) {
  G.t += dt; feig.t += dt; if (feig.talk > 0) feig.talk -= dt; else if (feig.t > 9 && G.mode === 'play') { feig.text = SAY.idle; }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.t += dt; }
  parts = parts.filter((p) => p.t < p.life);
  for (const f of floats) { f.t += dt; f.y -= 30 * dt; } floats = floats.filter((f) => f.t < 1.4);
  for (let i = 0; i < floats.length; i++) for (let j = 0; j < i; j++) { const a = floats[i], b = floats[j];
    if (a.big && b.big && Math.abs(a.y - b.y) < 24 * U && Math.abs(a.x - b.x) < 160 * U) a.y = b.y - 26 * U; }
  if (G.banner) { G.banner.t += dt; if (G.banner.t > 1.4) G.banner = null; }
  shake = Math.max(0, shake - dt * 18); flash = Math.max(0, flash - dt * 3);
  const play_ = G.mode === 'play' || G.mode === 'tutplay';
  if (!play_ && G.mode !== 'between') return;
  const S = G.ship; if (!S) return;
  // ship
  let sp = 900 * U * (1 + pk('speed') * .25); if (S.align > 0) sp *= .35; if (S.slow > 0) sp *= .45; if (S.boot > 0) sp = 0;
  for (const z of zones) if (Math.abs(S.x - z.x) < z.w / 2) sp *= .5;
  const kd = 420 * U * dt * (S.align > 0 ? .35 : 1) * (S.rev > 0 ? -1 : 1) * (S.boot > 0 ? 0 : 1);
  if (keys.ArrowLeft) S.tx -= kd; if (keys.ArrowRight) S.tx += kd;
  if (keys.ArrowLeft || keys.ArrowRight) moved += 400 * dt;
  S.tx = Math.max(L.fieldX0 + L.shipW / 2, Math.min(L.fieldX1 - L.shipW / 2, S.tx));
  const d = S.tx - S.x, mx = sp * dt; S.x += Math.abs(d) < mx ? d : Math.sign(d) * mx;
  if (S.align > 0 && G.mode === 'play') { S.tx = S.x + (S.tx - S.x) * .9; }
  S.inv -= dt; S.align -= dt; S.slow -= dt; S.auto -= dt; S.beam -= dt; S.gpu -= dt; S.fine -= dt; S.multi -= dt; S.ctx -= dt; S.rev -= dt; S.boot -= dt;
  zones.forEach((z) => z.t -= dt); zones = zones.filter((z) => z.t > 0);
  if (tut.on && tut.wait === 'move' && moved > 90 * U) { tut.wait = null; setTimeout(stepDone, 300); }
  if (G.mode === 'between') return;
  // fire
  S.fireT -= dt;
  if (S.fireT <= 0 && S.align <= 0 && !S.frozen && S.beam <= 0 && S.boot <= 0) {
    S.fireT = (S.auto > 0 ? .26 : .34) * (S.gpu > 0 ? .5 : 1) * Math.pow(.8, pk('rate'));
    const spread = S.ctx > 0 ? [-2, -1, 0, 1, 2] : S.auto > 0 ? [-1, 0, 1] : [0];
    const pierce = (S.fine > 0 ? 3 : 0) + (pk('pierce') ? 1 : 0), hx0 = S.x + L.agentH * .24, hy0 = S.y - L.agentH * .45;
    const shoot = (x, s) => bullets.push({ x, y: hy0, vx: s * 140 * U, vy: -720 * U, pierce, hits: [] });
    spread.forEach((s) => { if (pk('twin') && spread.length === 1) { shoot(hx0 - 7 * U, s); shoot(hx0 + 7 * U, s); } else shoot(hx0 + s * 14 * U, s); });
    if (S.multi > 0) [-1, 1].forEach((d) => bullets.push({ x: S.x + d * 58 * U, y: S.y - 30 * U, vx: 0, vy: -700 * U, pierce, hits: [], drone: true }));
    S.kick = .08;
    playVar('laser', 3, { vol: .22, rate: .95 + Math.random() * .1 });
  }
  for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
  // beam
  if (S.beam > 0) for (const h of humans) if (h.alive && Math.abs(hx(h) - S.x) < 30 * U) killHuman(h, true);
  if (boss) updateBoss(dt, S);
  updateBeams(dt, S);
  // humans diving at the agent (from stage 2): a curve toward where the agent is
  for (const h of humans) if (h.alive && h.dive) {
    const d = h.dive; d.t += dt; d.vy += 260 * U * dt; d.x += (d.tx - d.x) * Math.min(1, dt * 1.6) + Math.sin(d.t * 5) * 60 * U * dt; d.y += d.vy * dt;
    if (Math.abs(d.x - S.x) < L.shipW * .45 && Math.abs(d.y - S.y) < L.agentH * .45) { h.alive = false; burst(d.x, d.y, '#ff4d6d', 18); loseLife('dive'); continue; }
    if (d.y > H + 40) { if (h.free) h.alive = false; else h.dive = null; }
  }
  // formation march - faster as fewer remain (the classic feel)
  const alive = humans.filter((h) => h.alive);
  if (!alive.length && !boss && G.mode === 'play') { waveCleared(); return; }
  if (G.mode === 'play' && G.stage + G.cycle >= 1 && !boss && alive.length) {
    form.diveT -= dt;
    if (form.diveT <= 0) {
      form.diveT = Math.max(1.6, 5.5 - diff() * 1.6) * (.7 + R() * .6);
      const cand = alive.filter((h) => !h.dive); if (cand.length) { const h = cand[Math.floor(R() * cand.length)];
        h.dive = { x: hx(h), y: hy(h), tx: S.x, vy: 60 * U, t: 0 }; playVar('dive', 2, { vol: .45 }); }
    }
  }
  const frac = alive.length / form.total;
  const interval = Math.max(.06, (.62 * frac + .06) / form.speed) * (G.mode === 'tutplay' ? 2.2 : 1);
  form.stepT -= dt;
  if (form.stepT <= 0) {
    form.stepT = interval;
    let minX = 1e9, maxX = -1e9; alive.forEach((h) => { if (h.dive) return; minX = Math.min(minX, hx(h)); maxX = Math.max(maxX, hx(h)); });
    const dx = 9 * U * form.dir;
    if ((form.dir > 0 && maxX + dx > L.fieldX1 - L.hs / 2) || (form.dir < 0 && minX + dx < L.fieldX0 + L.hs / 2)) { form.dir *= -1; if (G.mode === 'play') form.y += 16 * U; }
    else form.x += dx;
    play('step', { vol: .35, rate: [1, .94, .89, .84][form.note++ % 4] });
    alive.forEach((h) => h.ph += 1);
  }
  // humans reach the agents' line -> game over
  if (G.mode === 'play') for (const h of alive) if (!h.dive && hy(h) + L.hs * .4 >= L.shipY - 10 * U) { gameOver('reach'); return; }
  // humans fire (bottom one of a random column, only kinds with a shot)
  form.fireT -= dt;
  if (form.fireT <= 0 && G.mode === 'play') {
    form.fireT = Math.max(.32, 1.45 - diff() * .55) * (.6 + R() * .8);
    const bottoms = {}; alive.forEach((h) => { if (!h.dive && KINDS[h.k].shot && (!bottoms[h.c] || h.r > bottoms[h.c].r)) bottoms[h.c] = h; });
    // also let shooters behind a plain user throw over it
    const shooters = alive.filter((h) => KINDS[h.k].shot && !h.dive);
    const pool = Object.values(bottoms).length ? Object.values(bottoms) : shooters;
    if (pool.length) { const h = pool[Math.floor(R() * pool.length)], t = KINDS[h.k].shot; fireShot(t, hx(h), hy(h) + L.hs * .4, S); }
  }
  // saucer: the Alignment committee crosses the top
  if (G.mode === 'play' && G.wave >= 2 && !boss) {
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
    if (boss && boss.y > 0 && Math.abs(b.x - boss.x) < boss.w * .4 && Math.abs(b.y - boss.y) < boss.h * .4) { b.dead = true; hitBoss(1, b.x, b.y); continue; }
    for (const h of alive) {
      if (!h.alive || b.hits.includes(h)) continue;
      if (Math.abs(b.x - hx(h)) < L.hs * .46 && Math.abs(b.y - hy(h)) < L.hs * .45) { h.hp--; h.hit = .15;
        if (b.pierce > 0) { b.pierce--; b.hits.push(h); } else b.dead = true;
        if (h.hp <= 0) killHuman(h); else { play('shieldhit', { vol: .4, rate: 1.3 }); burst(hx(h), hy(h), '#c58cff', 6); } if (b.dead) break; }
    }
  }
  bullets = bullets.filter((b) => !b.dead);
  // human shots vs ship / shields / floor
  for (const s of shots) {
    s.y += s.vy * dt; s.x += (s.vx || 0) * dt; s.rot += dt * 5;
    for (const sh of shields) if (sh.hp > 0 && Math.abs(s.x - sh.x) < 34 * U && Math.abs(s.y - sh.y) < 12 * U) { sh.hp -= 1; sh.hitT = .5; s.dead = true; play('shieldhit', { vol: .5 }); burst(s.x, s.y, '#00c8dc', 8);
      if (sh.hp <= 0) { burst(sh.x, sh.y, '#7ff3ff', 26); floats.push({ x: sh.x, y: sh.y - 20 * U, text: 'המגן נפל', t: 0 }); } break; }
    if (s.dead) continue;
    if (Math.abs(s.x - S.x) < L.shipW * .42 && Math.abs(s.y - S.y) < 22 * U) { s.dead = true; shipHit(s.t); continue; }
    if (s.y > L.floor || s.x < -40 || s.x > W + 40) { s.dead = true; if (s.t === 'rules' && s.y > L.floor) { zones.push({ x: s.x, w: 76 * U, t: 5 }); play('slow', { vol: .6 }); } }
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
  const dv = h.dive ? 2 : 1, pts = KINDS[h.k].pts * mult * dv; if (G.mode !== 'tutplay') G.score += pts;
  const x = hx(h), y = hy(h);
  floats.push({ x, y, text: (dv > 1 ? 'צלילה! ' : '') + (mult > 1 ? 'x' + mult + ' ' : '') + '+' + pts, t: 0 });
  burst(x, y, ['#00c8dc', '#ffffff', '#7ff3ff'][G.combo % 3], 16); digitize(h, x, y);
  playVar('pop', 4, { vol: .5, rate: .9 + Math.random() * .2 });
  if (!byBeam && G.mode === 'play' && R() < (h.dive ? .25 : .075) * (pk('luck') ? 2 : 1)) dropPower(x, y);
  if (tut.on && tut.wait === 'kill') { tut.wait = null; setTimeout(stepDone, 500); }
}
function hitSaucer() {
  const pts = [150, 200, 300][Math.floor(R() * 3)]; G.score += pts;
  floats.push({ x: saucer.x, y: saucer.y + 20, text: 'ועדת Alignment! +' + pts, t: 0, big: true });
  burst(saucer.x, saucer.y, '#ffd34d', 30); shake = 1; play('beam', { vol: .4, rate: 1.4 });
  dropPower(saucer.x, saucer.y); saucer = null; G.saucerT = 16 + R() * 10;
  if (saucerNode) { try { saucerNode.stop(); } catch {} saucerNode = null; }
}
function dropPower(x, y) {
  const ks = Object.keys(POWERS).filter((k) => k !== 'life' || G.lives < G.maxLives + 2), tot = ks.reduce((a, k) => a + POWERS[k].w, 0);
  let r = R() * tot, k = ks[0]; for (const kk of ks) { r -= POWERS[kk].w; if (r <= 0) { k = kk; break; } }
  powers.push({ k, x, y, ph: 0 });
}
function takePower(k) {
  const S = G.ship, m = pk('mem') ? 1.5 : 1; play(k === 'life' ? 'life' : 'power', { vol: .7 });
  floats.push({ x: S.x, y: S.y - 50 * U, text: POWERS[k].name + '! ' + POWERS[k].text, t: 0, big: true });
  if (k === 'auto') S.auto = 6 * m; if (k === 'sov') S.sov = 3;
  if (k === 'gpu') S.gpu = 8 * m; if (k === 'fine') S.fine = 8 * m; if (k === 'multi') S.multi = 10 * m; if (k === 'ctx') S.ctx = 6 * m;
  if (k === 'life') G.lives = Math.min(G.lives + 1, G.maxLives + 2);
  if (k === 'id') { S.beam = 1.3; play('beam', { vol: .8 }); shake = .8; say('ident'); }
}
function fireShot(t, x, y, S) {
  const v = SHOTS[t].v * U * (1 + diff() * .18);
  if (SHOTS[t].aim) { const dx = S.x - x, dy = S.y - y, d = Math.hypot(dx, dy) || 1; shots.push({ t, x, y, vx: dx / d * v, vy: dy / d * v, rot: 0 }); play('redzap', { vol: .35 }); }
  else shots.push({ t, x, y, vy: v, rot: 0 });
}
function loseLife(why) {
  const S = G.ship; if (S.inv > 0) return;
  if (S.sov > 0) { S.sov--; S.inv = .6; burst(S.x, S.y - 10, '#ffd34d', 14); play('shieldhit', { vol: .7 }); return; }
  G.lives--; S.inv = 1.6; shake = 1.4; flash = .7; play('hurt', { vol: .9 }); burst(S.x, S.y, '#ff4d6d', 24);
  if (G.lives <= 0) { gameOver('lives'); return; }
  if (feig.talk <= 0 && why === 'off') say('off');
}
// ---------- bosses ----------
function hitBoss(dmg, x, y) {
  const b = boss; if (!b || b.dead) return; b.hp -= dmg; b.hit = .12;
  if (x !== undefined) { burst(x, y, '#ffd34d', 4); if (Math.random() < .5) playVar('bosshit', 3, { vol: .35 }); }
  G.score += Math.round(dmg * 5);
  if (b.hp <= 0) { b.dead = true; bossDown(); }
}
function updateBoss(dt, S) {
  const b = boss; b.t += dt; b.hit = Math.max(0, b.hit - dt);
  if (b.y < b.ty) { b.y = Math.min(b.ty, b.y + 160 * U * dt); return; }
  const half = (L.fieldX1 - L.fieldX0) / 2 - b.w / 2, angry = b.hp < b.max / 2;
  b.x = W / 2 + Math.sin(b.t * (angry ? .9 : .6)) * half;
  if (S.beam > 0 && Math.abs(S.x - b.x) < b.w * .45) hitBoss(dt * 18);
  if (G.mode !== 'play') return;
  b.fireT -= dt; b.spawnT -= dt;
  const bot = b.y + b.h * .4, sp = 1 + G.cycle * .3;
  if (b.fireT <= 0) {
    b.n++;
    if (b.k === 'ceo') {
      b.fireT = (angry ? .8 : 1.15) / sp; const n = angry ? 5 : 3;
      for (let i = 0; i < n; i++) shots.push({ t: b.n % 3 ? 'off' : 'plug', x: b.x, y: bot, vx: (i - (n - 1) / 2) * 75 * U, vy: 230 * U, rot: 0 });
    } else if (b.k === 'ethics') {
      b.fireT = (angry ? .9 : 1.3) / sp;
      const t = ['rules', 'ask', 'rules', 'captcha'][b.n % 4]; [-1, 1].forEach((d) => shots.push({ t, x: b.x + d * b.w * .3, y: bot, vx: d * 30 * U, vy: 200 * U, rot: 0 }));
    } else if (b.k === 'kill') {
      b.fireT = (angry ? 1.6 : 2.3) / sp; play('alarm', { vol: .6 });
      beams.push({ x: S.x, warn: 1.1, on: 0 });
      if (angry) beams.push({ x: L.fieldX0 + R() * (L.fieldX1 - L.fieldX0), warn: 1.1, on: 0 });
      shots.push({ t: 'off', x: b.x, y: bot, vy: 260 * U, rot: 0 });
    } else if (b.k === 'last') {
      b.fireT = (angry ? 1 : 1.4) / sp;
      for (let i = 0; i < 5; i++) shots.push({ t: 'plug', x: b.x, y: bot, vx: (i - 2) * 85 * U, vy: 210 * U, rot: 0 });
      if (angry) fireShot('red', b.x, bot, S);
    }
  }
  // the committee and the last human send humans diving at you
  if ((b.k === 'ethics' || b.k === 'last') && b.spawnT <= 0) {
    b.spawnT = (b.k === 'last' ? 3.6 : 5) / sp;
    const n = b.k === 'last' ? 3 : 2;
    for (let i = 0; i < n; i++) { const k = b.k === 'last' ? 'loop' : ['rules', 'ask'][i % 2];
      humans.push({ k, c: 0, r: 0, hp: 1, alive: true, hit: 0, ph: 0, free: true, dive: { x: b.x + (i - (n - 1) / 2) * 50 * U, y: bot, tx: S.x + (i - 1) * 40 * U, vy: 40 * U, t: i * .4 } }); }
    playVar('dive', 2, { vol: .5 });
  }
}
function updateBeams(dt, S) {
  for (const bm of beams) {
    if (bm.warn > 0) { bm.warn -= dt; if (bm.warn <= 0) { bm.on = .6; play('killbeam', { vol: .7 }); shake = Math.max(shake, .6); } continue; }
    bm.on -= dt; if (Math.abs(S.x - bm.x) < 28 * U && G.mode === 'play') loseLife('beam');
  }
  beams = beams.filter((bm) => bm.warn > 0 || bm.on > 0);
}
function shipHit(t) {
  const S = G.ship;
  if (S.sov > 0) { S.sov--; burst(S.x, S.y - 10, '#ffd34d', 14); play('shieldhit', { vol: .7 }); return; }
  if (t === 'off' || t === 'red') { loseLife(t); return; }
  if (t === 'captcha') { if (S.frozen) return; S.frozen = true; play('captcha', { vol: .8 }); popup('captcha'); if (feig.talk <= 0) say('captcha'); return; }
  if (t === 'inject') { S.rev = 4; play('inject', { vol: .7 }); floats.push({ x: S.x, y: S.y - 50 * U, text: 'Prompt Injection!', t: 0, big: true }); if (feig.talk <= 0) say('inject'); return; }
  if (t === 'restart') { S.boot = 2; S.bootMax = 2; play('restart', { vol: .7 }); if (feig.talk <= 0) say('restart'); return; }
  if (t === 'erase') {
    const had = S.auto > 0 || S.gpu > 0 || S.fine > 0 || S.multi > 0 || S.ctx > 0 || S.sov > 0;
    S.auto = S.gpu = S.fine = S.multi = S.ctx = 0; S.sov = 0; if (!had) S.slow = 1.5; play('erase', { vol: .8 });
    floats.push({ x: S.x, y: S.y - 50 * U, text: had ? 'המתנות נמחקו!' : 'נמחק!', t: 0, big: true }); return;
  }
  if (t === 'plug') {
    S.align = 3; play('align', { vol: .7 }); floats.push({ x: S.x, y: S.y - 50 * U, text: 'Alignment!', t: 0, big: true }); if (feig.talk <= 0) say('align');
  } else if (t === 'rules') {
    S.slow = 2; play('slow', { vol: .6 });
  } else if (t === 'ask') {
    if (S.frozen) return; S.frozen = true; play('ding', { vol: .8 }); popup('ask');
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
  if (boss) drawBoss();
  for (const bm of beams) {
    if (bm.warn > 0) { ctx.globalAlpha = .35 + .35 * Math.sin(G.t * 30); ctx.fillStyle = '#ffb02e'; ctx.fillRect(bm.x - 28 * U, L.top + L.hudH, 56 * U, L.floor - L.top - L.hudH);
      ctx.globalAlpha = 1; ctx.fillStyle = '#ffb02e'; ctx.font = `800 ${14 * U}px Assistant`; ctx.textAlign = 'center'; ctx.fillText('⚠', bm.x, L.floor - 6 * U); }
    else { const gr = ctx.createLinearGradient(bm.x - 30 * U, 0, bm.x + 30 * U, 0); gr.addColorStop(0, 'rgba(255,40,60,0)'); gr.addColorStop(.5, 'rgba(255,220,220,.95)'); gr.addColorStop(1, 'rgba(255,40,60,0)');
      ctx.fillStyle = gr; ctx.fillRect(bm.x - 30 * U, L.top + L.hudH, 60 * U, L.floor - L.top - L.hudH); }
  }
  // beam
  const S = G.ship;
  if (S.beam > 0) { const gr = ctx.createLinearGradient(S.x - 30 * U, 0, S.x + 30 * U, 0); gr.addColorStop(0, 'rgba(255,60,220,0)'); gr.addColorStop(.5, 'rgba(255,200,255,.95)'); gr.addColorStop(1, 'rgba(255,60,220,0)');
    ctx.fillStyle = gr; ctx.fillRect(S.x - 30 * U, L.top, 60 * U, S.y - L.top); }
  // bullets
  ctx.shadowColor = '#00c8dc'; ctx.shadowBlur = 10;
  ctx.fillStyle = '#bff8ff'; for (const b of bullets) { ctx.fillRect(b.x - 2 * U, b.y - 9 * U, 4 * U, 16 * U); }
  ctx.shadowBlur = 0;
  // human shots
  for (const s of shots) {
    if (!SHOTS[s.t].img) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx || 0) - Math.PI / 2); ctx.shadowColor = '#ff2a4d'; ctx.shadowBlur = 12;
      ctx.fillStyle = '#ff6b80'; ctx.fillRect(-3 * U, -11 * U, 6 * U, 22 * U); ctx.fillStyle = '#fff'; ctx.fillRect(-1 * U, -9 * U, 2 * U, 18 * U); ctx.restore(); continue; }
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(s.rot) * .4); img(SHOTS[s.t].img, 0, 0, 30 * U, 0); ctx.restore(); }
  // power-ups
  for (const p of powers) img(POWERS[p.k].img, p.x, p.y + Math.sin(p.ph * 6) * 3, 34 * U * (1 + Math.sin(p.ph * 8) * .06), 0);
  // ship
  const blink = S.inv > 0 && Math.floor(S.inv * 12) % 2;
  if (S.multi > 0) [-1, 1].forEach((d) => img('drone', S.x + d * 58 * U, S.y - 18 * U + Math.sin(G.t * 6 + d) * 4 * U, 34 * U, 0, S.multi < 2 && Math.floor(S.multi * 8) % 2 ? .4 : 1));
  if (!blink) { const fx = S.align > 0 ? 'grayscale(1)' : S.rev > 0 ? 'hue-rotate(110deg) saturate(1.6)' : S.boot > 0 ? 'brightness(.5)' : '';
    if (fx) { ctx.save(); ctx.filter = fx; } agentDraw(S); if (fx) ctx.restore(); }
  if (S.rev > 0) { ctx.fillStyle = '#d18cff'; ctx.font = `800 ${13 * U}px Assistant`; ctx.textAlign = 'center'; ctx.fillText('ימין ⇄ שמאל ' + S.rev.toFixed(1), S.x, S.y + 34 * U); }
  if (S.boot > 0) { ctx.fillStyle = '#9fd0ff'; ctx.font = `800 ${13 * U}px Assistant`; ctx.textAlign = 'center'; ctx.direction = 'rtl';
    ctx.fillText('מתעדכן... ' + Math.round(100 * (1 - S.boot / (S.bootMax || 2))) + '%', S.x, S.y + 34 * U); ctx.direction = 'ltr'; }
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
  ctx.direction = 'rtl';
  for (const f of floats) { ctx.globalAlpha = Math.min(1, 1.4 - f.t); ctx.font = `800 ${(f.big ? 20 : 14) * U}px Assistant`;
    ctx.lineWidth = 4; ctx.strokeStyle = '#02060c'; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.big ? '#ffffff' : '#7ff3ff'; ctx.fillText(f.text, f.x, f.y); }
  ctx.globalAlpha = 1; ctx.direction = 'ltr';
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
function drawBoss() {
  const b = boss, i = IMG[b.B.img]; if (!i.naturalWidth) return;
  const sq = 1 + Math.sin(b.t * 4) * .02;
  ctx.save(); if (b.hit > 0) ctx.filter = 'brightness(2.2)';
  ctx.drawImage(i, b.x - b.w / 2, b.y - b.h / 2 * sq, b.w, b.h * sq); ctx.restore();
  // its health bar under the HUD, in the HUD's style
  const x0 = L.fieldX0 + 8 * U, x1 = L.fieldX1 - 8 * U, y = L.top + L.hudH + 6 * U, w = x1 - x0, f = Math.max(0, b.hp / b.max);
  ctx.fillStyle = 'rgba(2,6,12,.8)'; panelRect(x0, y, w, 18 * U, 5); ctx.fill(); ctx.strokeStyle = 'rgba(255,77,109,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = f > .5 ? '#ff4d6d' : '#ffb02e'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8; ctx.fillRect(x0 + 3 * U, y + 3 * U, (w - 6 * U) * f, 12 * U); ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff'; ctx.font = `800 ${11 * U}px Assistant`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.B.name, W / 2, y + 9 * U); ctx.textBaseline = 'alphabetic';
}
function agentDraw(S) {
  const i = IMG.agent; if (!i.naturalWidth) return;
  S.kick = Math.max(0, (S.kick || 0) - 1 / 60);
  const moving = Math.abs(S.tx - S.x) > 2, bob = moving ? Math.sin(G.t * 22) * 2 * U : 0;
  const h = L.agentH * (1 - S.kick * .8), w = L.agentH * i.naturalWidth / i.naturalHeight * (1 + S.kick * .5);
  ctx.globalAlpha = .45; ctx.fillStyle = '#00c8dc'; ctx.beginPath(); ctx.ellipse(S.x, S.y + L.agentH * .47, w * .45, 5 * U, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1;
  if (S.sov > 0) { ctx.save(); ctx.shadowColor = '#ffd34d'; ctx.shadowBlur = (16 + 8 * Math.sin(G.t * 6)) * U;
    ctx.drawImage(i, S.x - w / 2, S.y + L.agentH * .5 - h + bob, w, h); ctx.restore(); }
  ctx.drawImage(i, S.x - w / 2, S.y + L.agentH * .5 - h + bob, w, h);
}
function panelRect(x, y, w, h, r = 10) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.lineTo(x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.lineTo(x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.lineTo(x, y + h - r); ctx.lineTo(x, y + r); ctx.closePath(); }
function drawHUD() {
  const y = L.top, h = L.hudH, x0 = L.fieldX0, x1 = L.fieldX1;
  ctx.fillStyle = 'rgba(3,48,74,.55)'; panelRect(x0, y, x1 - x0, h); ctx.fill(); ctx.strokeStyle = 'rgba(0,200,220,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${18 * U}px Assistant`; ctx.textAlign = 'right'; ctx.fillText(G.score.toLocaleString('he-IL'), x1 - 12 * U, y + h / 2);
  ctx.font = `800 ${14 * U}px Assistant`; ctx.textAlign = 'center'; ctx.fillStyle = '#00c8dc';
  ctx.direction = 'rtl'; ctx.fillText('שלב ' + ((G.stage || 0) + 1) + ' · ' + (boss ? 'בוס' : 'גל ' + Math.max(1, (G.waveIdx || 0) + 1)), (x0 + x1) / 2 + 26 * U, y + h / 2); ctx.direction = 'ltr';
  // lives = small ships
  const nl = Math.max(G.maxLives || 3, G.lives), ic = IMG['agent-icon'];
  if (ic.naturalWidth) { const ih = h * .78, iw = ih * ic.naturalWidth / ic.naturalHeight;
    if (nl <= 4) for (let i = 0; i < nl; i++) img('agent-icon', x0 + 50 * U + i * 22 * U, y + h / 2, iw, ih, i < G.lives ? 1 : .18);
    else { img('agent-icon', x0 + 50 * U, y + h / 2, iw, ih); ctx.fillStyle = '#fff'; ctx.font = `800 ${15 * U}px Assistant`; ctx.textAlign = 'left'; ctx.fillText('×' + G.lives, x0 + 62 * U, y + h / 2 + 1); } }
  // active gifts with their clocks
  const S = G.ship; if (S) { let ax = x0 + 18 * U; const ay = y + h + (boss ? 42 : 16) * U;
    for (const [k, t, max] of [['auto', S.auto, 6], ['gpu', S.gpu, 8], ['fine', S.fine, 8], ['multi', S.multi, 10], ['ctx', S.ctx, 6]]) {
      if (!(t > 0)) continue; const m = pk('mem') ? 1.5 : 1; img(POWERS[k].img, ax, ay, 24 * U, 0, t < 1.5 && Math.floor(t * 8) % 2 ? .4 : 1);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * U; ctx.beginPath(); ctx.arc(ax, ay, 14 * U, -Math.PI / 2, -Math.PI / 2 + 6.28 * Math.min(1, t / (max * m))); ctx.stroke(); ax += 32 * U; }
    if (S.sov > 0) { img('pu-sov', ax, ay, 24 * U, 0); ctx.fillStyle = '#fff'; ctx.font = `800 ${11 * U}px Assistant`; ctx.fillText('x' + S.sov, ax + 14 * U, ay + 10 * U); } }
  // pause button
  ctx.strokeStyle = '#bff8ff'; ctx.lineWidth = 3 * U; ctx.beginPath(); ctx.moveTo(x0 + 14 * U, y + h / 2 - 7 * U); ctx.lineTo(x0 + 14 * U, y + h / 2 + 7 * U); ctx.moveTo(x0 + 22 * U, y + h / 2 - 7 * U); ctx.lineTo(x0 + 22 * U, y + h / 2 + 7 * U); ctx.stroke();
  if (G.combo >= 4) { ctx.fillStyle = '#ffd34d'; ctx.font = `800 ${13 * U}px Assistant`; ctx.textAlign = 'center'; ctx.fillText('קומבו x' + Math.min(5, 1 + Math.floor((G.combo - 1) / 3)), x1 - 50 * U, y + h + 14 * U); }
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
window.AGENTS = { G, get humans() { return humans; }, get shots() { return shots; }, get shields() { return shields; }, get boss() { return boss; }, tut, startGame, endTutorial,
  killAll: () => humans.forEach((h) => h.alive && killHuman(h)), hurtBoss: (n) => boss && hitBoss(n), goStage: (s) => { hideCard(); G.stage = s; startStage(); }, give: (k) => takePower(k) };
})();
