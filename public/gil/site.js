// Gil Naveh's site - shared by every page (built by scripts/releases/gil/build.py; edit src/site-core.js there)
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const T = (x) => { try { window.track && window.track('click', x); } catch (e) {} };
const qs = new URLSearchParams(location.search);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = (id, cls = '') => `<svg class="ico ${cls}"><use href="#${id}"/></svg>`;
// ---- Israel time (?t=HH:MM to test) ----
const ilMinutes = () => {
  const f = qs.get('t'); if (f && /^\d{1,2}:\d{2}$/.test(f)) { const [h, m] = f.split(':').map(Number); return h * 60 + m; }
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const g = (k) => +p.find((x) => x.type === k).value; return (g('hour') % 24) * 60 + g('minute');
};
const hhmm = (m) => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

const P = [
  ['05:20', 'i-alarm', 'יקיצה', 'אותה שעה, כל יום. עוגן יציב לשעון הביולוגי.'],
  ['05:25', 'i-feet', 'בחוץ, יחף, בלי טלפון', 'אני רוצה שהאינפורמציה הראשונה שהגוף שלי מקבל תהיה מהטבע, לא מקבוצת הוואטסאפ של משפחה או עבודה או בניין.', 'said'],
  ['05:35', 'i-wind', 'נשימות', 'עשר דקות של נשימה מודעת. היום נפתח מתוך נוכחות, לא מתוך תגובה.'],
  ['05:45', 'i-person', 'מוביליטי', 'עשרים דקות של תנועה מפרקית. הגוף מתכונן לתנועה של היום.'],
  ['06:05', 'i-snow', 'טבילה בקרח', 'שתי דקות. בלי קפה ובלי גירוי חיצוני, הגוף מתעורר לבד.'],
  ['06:15', 'i-leaf', 'התאוששות', 'מתייבש, מתחמם בהדרגה ונותן לגוף לחזור לקצב שלו.'],
  ['06:45', 'i-sunrise', 'חלון אור יום', 'בחוץ, באור הבוקר. אחר כך שלוש דקות עם נתוני הלילה מהשעון.'],
  ['07:15', 'i-book', 'זמן אישי', 'קריאה, סידורים שקטים, ישיבה בחוץ. יום העבודה עוד לא נפתח.'],
  ['09:00', 'i-utensils', 'פתיחת חלון אכילה', 'הארוחה הראשונה. קבועה ומסודרת, כדי שלא אצטרך לנהל משא ומתן עם החשק בכל בוקר.', 'key'],
  ['09:30', 'i-walk', 'הליכה גליקמית', 'עשרים דקות אחרי הארוחה. חברים מוזמנים להצטרף.'],
  ['09:55', 'i-bulb', 'אור אדום', 'עשר דקות מול המכשיר הביתי, כחלק משגרת ההתאוששות.'],
  ['10:10', 'i-pause', 'מרווח', 'זמן שקט בין הבוקר הגופני לבין חלון העבודה.'],
  ['11:00', 'i-laptop', 'חלון עבודה', 'פגישות, שיחות וליווי. שעה ורבע מרוכזת, והעבודה לא מתפשטת על פני היום.', 'key'],
  ['12:15', 'i-clock', 'סיום עבודה', 'אני צריך לתת למערכת העצבים שלי להבין שסיימנו לעבוד. יש אנשים שאוכלים תוך כדי שהם עונים למייל. הגוף בכלל לא יודע אם הוא באירוע של אכילה או באירוע של הישרדות.', 'said'],
  ['13:00', 'i-utensils', 'ארוחה שנייה', 'בלי מסכים ובנוכחות מלאה. גם לעיכול מגיעה סביבה ברורה.'],
  ['13:30', 'i-walk', 'הליכה שנייה', 'עוד עשרים דקות של תנועה קלה בתוך היום.'],
  ['14:00', 'i-dumbbell', 'אימון התנגדות', '45 דקות של כוח ותפקוד, לפי תוכנית אישית.'],
  ['15:00', 'i-flame', 'סאונה', 'חום, ואחריו זמן להתקררות ולשתייה.'],
  ['15:30', 'i-leaf', 'ריקאברי', 'מנוחה, מתיחות קלות וניטור תחושתי.'],
  ['16:15', 'i-utensils', 'ארוחה אחרונה', 'קטנה, לפי הצורך.'],
  ['16:30', 'i-lock', 'סגירת חלון אכילה', 'מכאן הגוף מקבל מרווח קבוע בלי אכילה, עד תשע בבוקר.', 'key'],
  ['18:00', 'i-lamp', 'הורדת תאורה', 'האורות בבית יורדים. הערב מתחיל.'],
  ['19:00', 'i-screenoff', 'ניתוק מסכים', 'בשבע מנתק מסכים. אני גם מבקש מבת זוגתי לא להעלות נושאים מורכבים אחרי שבע. אני לא רוצה להיכנס לשינה עם קורטיזול גבוה.', 'key said'],
  ['19:15', 'i-pen', 'מחברת ערב', 'חמש דקות לרישום ולהנחת מחשבות להמשך.'],
  ['20:30', 'i-moon', 'שגרת שינה', 'החדר מוכן, האור נמוך, הבית שקט.'],
  ['21:15', 'i-bed', 'שינה', 'באותה שעה בכל לילה. חלון המנוחה שלי מוגן.'],
].map(([t, i, h, p, k = '']) => ({ t, m: toMin(t), i, h, p, k }));

const Q = [
  ['i-coffee', 'מה קורה עם הקפה הראשון של היום?', ['אני צריך אותו כדי להתחיל לתפקד.', 'אני שותה אותו כמעט כל בוקר.', 'אני שותה מדי פעם, בלי שעה קבועה.', 'אני לא זקוק לקפה בבוקר.']],
  ['i-phone', 'מה הדבר הראשון שאתם עושים אחרי שקמים?', ['בודקים הודעות ומיילים.', 'מסתכלים בטלפון ואז יוצאים מהמיטה.', 'מחכים קצת לפני שפותחים את הטלפון.', 'יוצאים לאור יום, בלי הטלפון.']],
  ['i-alarm', 'איך נראית שעת היקיצה שלכם?', ['היא משתנה מאוד לפי היום.', 'בימי עבודה קבועה, בסוף השבוע לא.', 'היא דומה ברוב ימות השבוע.', 'היא קבועה, גם בשבת ובחופשה.']],
  ['i-users', 'מה קורה בארוחת שישי משפחתית?', ['אני אוכל עם כולם, בשעה שנוחה למשפחה.', 'אני מגיע ומשתדל לאכול קצת מוקדם יותר.', 'אני מבקש להקדים כשאפשר.', 'אני מגיע רק אם הארוחה מתאימה לחלון האכילה שלי.']],
  ['i-moon', 'איך אתם מחליטים מתי ללכת לישון?', ['לפי מה שקורה באותו ערב.', 'יש לי שעה מועדפת, אבל היא משתנה הרבה.', 'אני שומר על שעה דומה ברוב הימים.', 'שגרת שינה קבועה, גם בסופי שבוע ובחופשות.']],
  ['i-wine', 'מה המקום של יין בסוף היום?', ['כוס יין היא הדרך שלי להירגע.', 'אני שותה כמה ערבים בשבוע.', 'אני שותה באירועים בלבד.', 'אני לא צריך יין כדי לסיים את היום.']],
  ['i-utensils', 'חבר מציע מסעדה בערב. מה תעשו?', ['אזמין מקום וניפגש.', 'אגיע ואבחר משהו שמתאים לי.', 'אציע להיפגש מוקדם יותר.', 'אציע לו להצטרף להליכה שכבר מתוכננת לי.']],
  ['i-screenoff', 'מה קורה עם מסכים בערב?', ['אני צופה או עובד עד סמוך לשינה.', 'אני משתדל לצמצם, אבל בלי שעה ברורה.', 'בחלק מהערבים אני מנתק בשעה קבועה.', 'המסכים מנותקים בכל ערב, משעה קבועה.']],
  ['i-laptop', 'איך נראית ארוחת הצהריים שלכם?', ['מול המחשב או בין פגישות.', 'אני מפסיק לעבוד, אבל נשאר זמין להודעות.', 'רוב הימים אני אוכל בלי מסכים.', 'מסיים לעבוד מראש, משאיר מרווח ואוכל בלי מסכים.']],
  ['i-cal', 'כמה מקום יש לספונטניות ביום שלכם?', ['אני משנה תוכניות לפי מה שמתחשק לי.', 'לרוב אני זורם, עם כמה הרגלים קבועים.', 'אני משתדל לשמור על העוגנים העיקריים.', 'מפגשים ותוכניות נכנסים רק בתוך העוגנים שכבר קבעתי.']],
];
const TIERS = [
  { id: 'reactive', max: 7, pct: 15, shift: 7, name: 'עדיין בתוך התגובה',
    text: 'אני מכיר את זה. הייתי שם. הקפה מתחיל לכם את הבוקר, היין מסיים לכם את הערב, והטלפון מחליט מה יקרה בין לבין. ואתם קוראים לזה חיים רגילים. תתחילו מדבר אחד: מחר בבוקר, לפני הטלפון, צאו החוצה.',
    share: 'קיבלתי 15% במבחן החופש של גיל נווה. יש לי מקום לבנות עוגן ראשון.' },
  { id: 'noticing', max: 15, pct: 40, shift: 3, name: 'מתחילים להבחין',
    text: 'יש לכם כמה גבולות, וזו התחלה. אבל חלק ממה שאתם קוראים לו בחירה מופיע אצלכם כל יום בלי שבחרתם בו מחדש. תתחילו מהבוקר. הבוקר קובע את כל השאר.',
    share: 'קיבלתי 40% במבחן החופש של גיל נווה. אני מתחיל לפנות מקום לגוף.' },
  { id: 'building', max: 23, pct: 70, shift: 0, name: 'מרחב בבנייה',
    text: 'יש לכם שגרה שיש בה הקשבה. עכשיו בדקו איפה אתם עדיין משאירים את הבריאות פתוחה למשא ומתן: בסוף השבוע, בארוחה משפחתית, כשחבר מציע תוכנית אחרת. שם החופש שלכם נגמר.',
    share: 'קיבלתי 70% במבחן החופש של גיל נווה. העוגנים שלי כבר מחזיקים חלק גדול מהיום.' },
  { id: 'anchored', max: 30, pct: 95, shift: -5, name: 'חופש מעוגן',
    text: 'אתם מבינים את מה שרוב האנשים לא מבינים: חופש הוא לא לוח ריק. כשהעוגנים קבועים, לא צריך לשאול כל יום מחדש מה נכון לכם. נשאר רק לחיות.',
    share: 'קיבלתי 95% במבחן החופש של גיל נווה. היום שלי בנוי סביב מה שחשוב לי.' },
];

// ---- the protocol on the page: the live "now" card, the hero's line, the day (full or a short window) ----
const tl = $('#tl'), teaser = tl && tl.dataset.mode === 'teaser';
const rowHtml = (r, n) => `<li class="${r.k.includes('key') ? 'key' : ''}" data-n="${n}"><div class="rail"><span class="dot"></span></div><div class="bd"><div class="hd"><span class="tm">${r.t}</span><h4>${r.h}</h4>${ico(r.i)}</div><p class="${r.k.includes('said') ? 'said' : ''}">${r.k.includes('said') ? '״' + r.p + '״' : r.p}</p></div></li>`;
const nowIndex = (m) => { let idx = P.length - 1; for (let i = 0; i < P.length; i++) if (P[i].m <= m) idx = i; return idx; };
const until = (d) => d < 60 ? `בעוד ${d} דק׳` : `בעוד ${Math.floor(d / 60)} ש׳ ו־${d % 60} דק׳`.replace(' ו־0 דק׳', '');
const isNight = (m) => m >= 19 * 60 || m < 5 * 60 + 20;
const set = (sel, fn) => { const el = $(sel); if (el) fn(el); };
let lastIdx = -1;
function tick() {
  const m = ilMinutes(), i = nowIndex(m), cur = P[i], nx = P[(i + 1) % P.length];
  const start = cur.m, end = nx.m > start ? nx.m : nx.m + 1440, mm = m < start ? m + 1440 : m;
  set('#nowClock', (e) => e.textContent = hhmm(m)); set('#nClock', (e) => e.textContent = hhmm(m));
  set('#heroNow', (e) => e.textContent = cur.h);
  set('#nowTitle', (e) => e.textContent = cur.h);
  set('#nowIco', (e) => e.innerHTML = `<use href="#${cur.i}"/>`);
  set('#nowSince', (e) => e.innerHTML = `מאז <span class="t">${cur.t}</span>`);
  set('#nowText', (e) => e.textContent = cur.k.includes('said') ? '״' + cur.p + '״' : cur.p);
  set('#nowProg', (e) => e.style.width = Math.min(100, Math.max(3, (mm - start) / (end - start) * 100)) + '%');
  set('#nextTitle', (e) => e.innerHTML = `${nx.h} ב־<span class="t">${nx.t}</span>`);
  set('#nextIn', (e) => e.textContent = until(end - mm));
  if (tl && i !== lastIdx) {
    lastIdx = i;
    if (teaser) { // the row before, now, and the next three
      const ids = [-1, 0, 1, 2, 3].map((d) => (i + d + P.length) % P.length);
      tl.innerHTML = ids.map((n) => rowHtml(P[n], n)).join('');
    } else if (!tl.children.length) tl.innerHTML = P.map(rowHtml).join('');
    $$('li', tl).forEach((li) => {
      const n = +li.dataset.n;
      li.classList.toggle('now', n === i);
      li.classList.toggle('past', m >= P[0].m && n < i);
      const old = $('.nowtag', li); if (old) old.remove();
      if (n === i) $('h4', li).insertAdjacentHTML('beforeend', `<span class="nowtag">עכשיו</span>`);
    });
  }
}
tick(); setInterval(tick, 30000);

// ---- night mode notice (the class itself is set in <head>, before paint) ----
if (document.documentElement.classList.contains('night')) {
  let seen = false; try { seen = sessionStorage.getItem('gil-night') === '1'; } catch (e) {}
  if (!seen || qs.get('night') === '1') { $('#nightbox').classList.add('on'); document.body.style.overflow = 'hidden'; }
}
$('#nGo').onclick = () => { $('#nightbox').classList.remove('on'); document.body.style.overflow = ''; try { sessionStorage.setItem('gil-night', '1'); } catch (e) {} T('night_continue'); };

// ---- header, menu ----
const top0 = $('#top');
const onScroll = () => top0.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const menu = $('#menu'), burger = $('#burger');
const openMenu = (on) => { menu.classList.toggle('on', on); menu.setAttribute('aria-hidden', on ? 'false' : 'true'); burger.setAttribute('aria-expanded', on ? 'true' : 'false'); document.body.style.overflow = on ? 'hidden' : ''; };
burger.onclick = () => openMenu(true);
menu.addEventListener('click', (e) => { if (e.target === menu || e.target.closest('[data-close]') || e.target.closest('a')) openMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') openMenu(false); });
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-choice]'); if (a && $('#choice')) $('#choice').value = a.dataset.choice;
  const s = e.target.closest('[data-svc]'); if (s) T('service:' + s.dataset.svc);
  const t = e.target.closest('[data-t]'); if (t) T(t.dataset.t);
  const v = e.target.closest('[data-video]'); if (v) { try { window.track && window.track('video', v.dataset.video); } catch (x) {} }
});

// ---- sticky CTA: after the first screen, hidden over the form ----
const sticky = $('#sticky');
if (sticky) {
  const first = $('main > section'), form0 = $('#contact');
  const place = () => { const h = first.getBoundingClientRect(), c = form0 && form0.getBoundingClientRect(); sticky.classList.toggle('hide', h.bottom > 120 || (c && c.top < innerHeight && c.bottom > 0)); };
  addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); place();
}

// ---- reveal + numbers count-up ----
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); if (e.target.id === 'numcard') countUp(); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.rv').forEach((el) => io.observe(el));
function countUp() {
  $$('[data-count]').forEach((el) => {
    const to = +el.dataset.count, dec = +(el.dataset.dec || 0), sep = el.dataset.sep, t0 = performance.now(), dur = 1300;
    const f = (now) => { const k = Math.min(1, (now - t0) / dur), v = to * (1 - Math.pow(1 - k, 3)); let s = v.toFixed(dec); if (sep) s = Math.round(v).toLocaleString('en-US'); el.textContent = s; if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}

// ---- toast ----
let tt; function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); }

// ---- the freedom test (/gil/test/) ----
const quiz = $('#quiz');
if (quiz) {
  const S = { age: null, a: Array(Q.length).fill(null), i: 0 };
  const SHARE_URL = 'https://shlomiverse.com/gil/test/';
  const toTop = () => { const r = quiz.getBoundingClientRect(); if (r.top < 70 || r.top > innerHeight * .5) scrollTo({ top: scrollY + r.top - 76, behavior: 'smooth' }); };
  const qIntro = () => {
    quiz.innerHTML = `<div class="screen qintro">
      <div class="bigico">${ico('i-sprout')}</div>
      <h3>מבחן החופש</h3>
      <p>סמנו את התשובה הכי נכונה לכם, לא את זו שהייתם רוצים שתהיה נכונה.</p>
      <ul><li>${ico('i-layers')}10 שאלות</li><li>${ico('i-clock')}2 דקות</li><li>${ico('i-dna')}גיל ביולוגי</li></ul>
      <div class="agebox"><label for="age">בני כמה אתם?</label><input id="age" type="number" inputmode="numeric" min="16" max="99" placeholder="גיל" value="${S.age || ''}"><small>לא חובה. עם הגיל נראה לכם את הגיל הביולוגי במספר.</small></div>
      <button class="btn btn-green btn-block" id="qStart">להתחיל את המבחן${ico('i-chev')}</button>
    </div>`;
    $('#qStart').onclick = () => { const v = parseInt($('#age').value, 10); S.age = v >= 16 && v <= 99 ? v : null; S.i = 0; S.a.fill(null); T('test_start'); qShow(); toTop(); };
  };
  const qShow = () => {
    const [ic, q, os] = Q[S.i], n = S.i + 1;
    quiz.innerHTML = `<div class="screen">
      <div class="qtop"><span>שאלה ${n} מתוך ${Q.length}</span><span class="t">${Math.round(S.i / Q.length * 100)}%</span></div>
      <div class="qbar"><i style="width:${S.i / Q.length * 100}%"></i></div>
      <div class="qq"><div class="bigico">${ico(ic)}</div><h3>${q}</h3></div>
      <div class="opts" role="radiogroup" aria-label="${esc(q)}">${os.map((o, k) => `<button class="opt${S.a[S.i] === k ? ' on' : ''}" role="radio" aria-checked="${S.a[S.i] === k}" data-k="${k}"><span class="rd"></span>${o}</button>`).join('')}</div>
      <div class="qnav">${S.i ? `<button class="back" id="qBack">${ico('i-chev')}לשאלה הקודמת</button>` : '<span></span>'}<span class="hint">בחירה מעבירה לשאלה הבאה</span></div>
    </div>`;
    requestAnimationFrame(() => { $('.qbar i', quiz).style.width = (n / Q.length * 100) + '%'; });
    $$('.opt', quiz).forEach((b) => b.onclick = () => {
      S.a[S.i] = +b.dataset.k; $$('.opt', quiz).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      setTimeout(() => { if (S.i < Q.length - 1) { S.i++; qShow(); } else { qResult(); toTop(); } }, 320);
    });
    const bk = $('#qBack'); if (bk) bk.onclick = () => { S.i--; qShow(); };
  };
  const qResult = () => {
    const score = S.a.reduce((s, v) => s + (v || 0), 0), t = TIERS.find((x) => score <= x.max);
    const sh = t.shift, shTxt = sh ? `<span class="t">${sh > 0 ? '+' + sh : '−' + -sh}</span> שנים` : '';
    const bio = S.age
      ? `<b>גיל ביולוגי: ${S.age + sh}</b><span>גיל כרונולוגי ${S.age}${sh ? ', ' + (sh > 0 ? 'ועוד ' + sh : 'פחות ' + -sh) + ' שנים' : '. אין פער'}</span>`
      : `<b>${sh ? shTxt : 'אין פער'}</b><span>${sh ? 'לגיל הביולוגי שלכם, ביחס לגיל הכרונולוגי' : 'הגיל הביולוגי שלכם כמו הגיל הכרונולוגי'}</span>`;
    quiz.innerHTML = `<div class="screen res">
      <div class="ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="54"/><circle class="fg" cx="60" cy="60" r="54"/></svg><div class="in"><span class="pc">0%</span><small>אחוז חופש</small></div></div>
      <div class="tier">${score} מתוך 30 נקודות</div>
      <h3>${t.name}</h3>
      <div class="bioline">${ico('i-dna')}<div>${bio}</div></div>
      <p class="gp">${t.text}<cite>גיל</cite></p>
      <div class="resbtns">
        <button class="btn btn-green" id="qShare">${ico('i-share')}שיתוף</button>
        <button class="btn btn-soft" id="qAgain">${ico('i-redo')}למילוי מחדש</button>
        <a class="btn btn-gold wide" href="/gil/services/?s=program#contact" id="qCta">לליווי אישי – 90 יום${ico('i-chev')}</a>
      </div>
    </div>`;
    T('test_done:' + t.id);
    const fg = $('.fg', quiz), pc = $('.pc', quiz);
    requestAnimationFrame(() => requestAnimationFrame(() => { fg.style.strokeDashoffset = 339.3 * (1 - t.pct / 100); }));
    const t0 = performance.now(); const f = (now) => { const k = Math.min(1, (now - t0) / 1500); pc.textContent = Math.round(t.pct * (1 - Math.pow(1 - k, 3))) + '%'; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
    $('#qAgain').onclick = () => { T('test_retry'); qIntro(); toTop(); };
    $('#qCta').onclick = () => T('test_cta');
    $('#qShare').onclick = async () => {
      T('test_share');
      if (navigator.share) { try { await navigator.share({ title: 'מבחן החופש של גיל נווה', text: t.share, url: SHARE_URL }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(t.share + '\n' + SHARE_URL); toast('הקישור הועתק. אפשר להדביק ולשלוח.'); }
      catch (e) { prompt('להעתקה:', t.share + ' ' + SHARE_URL); }
    };
  };
  qIntro();
}

// ---- reviews carousel dots ----
const revs = $('#revs');
if (revs) {
  const cards = [...revs.children];
  $('#dots').innerHTML = cards.map((_, i) => `<button aria-label="המלצה ${i + 1}"><i></i></button>`).join('');
  const dots = $$('#dots button');
  const markDot = () => { const mid = revs.getBoundingClientRect().left + revs.clientWidth / 2; let best = 0, d = 1e9; cards.forEach((c, i) => { const r = c.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - mid); if (x < d) { d = x; best = i; } }); dots.forEach((t, i) => t.classList.toggle('on', i === best)); };
  revs.addEventListener('scroll', markDot, { passive: true }); markDot();
  dots.forEach((b, i) => b.onclick = () => revs.scrollTo({ left: cards[i].offsetLeft - (revs.clientWidth - cards[i].offsetWidth) / 2, behavior: 'smooth' }));
}

// ---- the contact form: a Google account first (/verse/site-signin.js), then siteLead (site "gil") ----
const form = $('#form');
if (form) {
  const API = 'https://europe-west1-boostmind-b052c.cloudfunctions.net/siteLead';
  const err = $('#err'), go = $('#go'), pick = $('#choice');
  const SVC = { program: 'ליווי אישי – 90 יום', workshop: 'סדנת עוגנים יומיים', walk: 'הליכה קבוצתית', talk: 'הרצאה לארגונים', other: 'שאלה אחרת' };
  const ID = Object.fromEntries(Object.entries(SVC).map(([k, v]) => [v, k]));
  const s0 = qs.get('s'); if (s0 && SVC[s0]) pick.value = SVC[s0];
  let opened = false; form.addEventListener('focusin', () => { if (!opened) { opened = true; T('form_open'); } });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const v = (n) => form.elements[n].value.trim();
    if (!v('name')) { err.textContent = 'איך לפנות אליכם?'; form.elements.name.focus(); return; }
    if (!v('contact')) { err.textContent = 'השאירו טלפון או דוא״ל, כדי שאוכל לחזור אליכם.'; form.elements.contact.focus(); return; }
    if (!window.SiteSignIn) { err.textContent = 'רגע, הטופס עוד נטען. נסו שוב.'; return; }
    const who = await SiteSignIn.ensure('gil'); if (!who) return;
    go.disabled = true; go.textContent = 'שולח…'; err.textContent = '';
    try {
      const c = v('contact'), isMail = c.includes('@');
      const fd = new FormData();
      fd.append('site', 'gil'); fd.append('name', v('name'));
      fd.append('email', isMail ? c : ''); fd.append('phone', isMail ? '' : c);
      fd.append('choice', v('choice')); fd.append('website', v('website')); fd.append('message', v('message'));
      const r = await fetch(API, { method: 'POST', body: fd, headers: { authorization: 'Bearer ' + who.token } });
      if (!r.ok) throw new Error(r.status === 429 ? 'many' : 'send');
      T('form_sent:' + (ID[v('choice')] || 'other'));
      $('#ask').hidden = true; $('#done').hidden = false; form.reset();
    } catch (x) {
      err.textContent = x.message === 'many' ? 'הפנייה כבר התקבלה. אחזור אליכם בחלון העבודה הקרוב.' : 'משהו לא עבר. נסו שוב בעוד רגע.';
    } finally { go.disabled = false; go.innerHTML = ico('i-send') + 'שליחת פנייה'; }
  };
}
