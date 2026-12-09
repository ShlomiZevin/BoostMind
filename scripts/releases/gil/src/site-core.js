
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
