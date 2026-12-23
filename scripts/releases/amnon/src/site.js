// ואנחנו לאוטובוסים - the site's script (menu, the live Poland clock, the packing list, the booking form)
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const T = (e) => { try { window.track && window.track(e); } catch (x) {} };
  const toast = (m) => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); };

  // menu
  const menu = $('#menu'), burger = $('#burger');
  const close = () => { menu.classList.remove('on'); menu.setAttribute('aria-hidden', 'true'); burger && burger.setAttribute('aria-expanded', 'false'); };
  burger && (burger.onclick = () => { menu.classList.add('on'); menu.setAttribute('aria-hidden', 'false'); burger.setAttribute('aria-expanded', 'true'); T('menu'); });
  menu && menu.addEventListener('click', (e) => { if (e.target === menu || e.target.closest('[data-close]') || e.target.closest('a')) close(); });

  // reveal on scroll
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  $$('.rv').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));

  // the sticky booking button: after the hero, never over the form
  const st = $('#sticky'), hero = $('.hero, .pagehead'), form = $('#contact');
  if (st) {
    const upd = () => {
      const past = hero ? hero.getBoundingClientRect().bottom < 0 : scrollY > 300;
      const atForm = form ? form.getBoundingClientRect().top < innerHeight * 0.9 : false;
      st.classList.toggle('hide', !past || atForm);
    };
    addEventListener('scroll', upd, { passive: true }); upd();
  }
  $$('[data-t]').forEach((a) => a.addEventListener('click', () => T(a.dataset.t)));

  // the live card: the time in Poland now, and how long until the next wake-up (05:30, Warsaw time)
  const clock = $('#plClock'), left = $('#plLeft');
  if (clock) {
    const tick = () => {
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      const g = (k) => +(p.find((x) => x.type === k) || { value: 0 }).value;
      const h = g('hour') % 24, m = g('minute'), now = h * 60 + m;
      clock.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
      let d = 330 - now; if (d <= 0) d += 1440;
      left.textContent = `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
    };
    tick(); setInterval(tick, 20000);
  }

  // the packing list - kept on this phone
  const list = $('#pack');
  if (list) {
    const KEY = 'poland.pack', boxes = $$('input', list), bar = $('#packBar'), lbl = $('#packLbl');
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (x) {}
    const sum = () => {
      const n = boxes.filter((b) => b.checked).length;
      bar.style.width = (n / boxes.length * 100) + '%';
      lbl.textContent = n === boxes.length ? 'הכול ארוז. נתראה בשדה התעופה, שלוש שעות לפני הטיסה.' : `ארזתם ${n} מתוך ${boxes.length}`;
    };
    boxes.forEach((b) => {
      b.checked = !!saved[b.value];
      b.onchange = () => { saved[b.value] = b.checked; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (x) {} sum(); if (b.checked) T('pack'); if (boxes.every((x) => x.checked)) { T('pack_done'); toast('הרשימה הושלמה'); } };
    });
    sum();
  }

  // the booking form: a Google account first (/verse/site-signin.js), then siteLead (site "poland")
  const f = $('#form');
  if (f) {
    const API = 'https://europe-west1-boostmind-b052c.cloudfunctions.net/siteLead';
    const err = $('#err'), go = $('#go');
    let opened = false; f.addEventListener('focusin', () => { if (!opened) { opened = true; T('form_open'); } });
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = (n) => (f.elements[n] ? f.elements[n].value.trim() : '');
      if (!v('name')) { err.textContent = 'נא למלא שם מלא.'; f.elements.name.focus(); return; }
      if (!v('school')) { err.textContent = 'נא לציין את שם בית הספר.'; f.elements.school.focus(); return; }
      if (!v('contact')) { err.textContent = 'נא להשאיר טלפון או דוא״ל לחזרה.'; f.elements.contact.focus(); return; }
      if (!window.SiteSignIn) { err.textContent = 'הטופס עדיין נטען. נא לנסות שוב בעוד רגע.'; return; }
      const who = await SiteSignIn.ensure('poland'); if (!who) return;
      go.disabled = true; go.textContent = 'שולח…'; err.textContent = '';
      try {
        const c = v('contact'), isMail = c.includes('@');
        const msg = [`בית הספר: ${v('school')}`, v('city') && `יישוב: ${v('city')}`, v('size') && `מספר תלמידים: ${v('size')}`, v('month') && `חודש מבוקש: ${v('month')}`, v('message')].filter(Boolean).join('\n');
        const fd = new FormData();
        fd.append('site', 'poland'); fd.append('name', v('name'));
        fd.append('email', isMail ? c : ''); fd.append('phone', isMail ? '' : c);
        fd.append('choice', v('choice')); fd.append('website', v('website')); fd.append('message', msg);
        const r = await fetch(API, { method: 'POST', body: fd, headers: { authorization: 'Bearer ' + who.token } });
        if (!r.ok) throw new Error(r.status === 429 ? 'many' : 'send');
        T('form_sent');
        $('#ask').hidden = true; $('#done').hidden = false; f.reset();
      } catch (x) {
        err.textContent = x.message === 'many' ? 'הפנייה כבר התקבלה. נחזור אליכם בהקדם.' : 'הפנייה לא נשלחה. נא לנסות שוב בעוד רגע.';
      } finally { go.disabled = false; go.textContent = 'שליחת הפנייה'; }
    };
  }
})();
