// the contact form: a Google account first (/verse/site-signin.js), then siteLead (site "hanoya")
(() => {
  const $ = (s) => document.querySelector(s);
  const pick = $('#choice'), topic = new URLSearchParams(location.search).get('topic');
  if (topic && pick.options[+topic]) pick.selectedIndex = +topic;
  $('#form').addEventListener('focusin', () => window.track && track('act', 'hanoya-form-start'), { once: true });
  $('#form').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, v = (n) => f.elements[n].value.trim(), err = $('#err'), go = $('#go');
    if (!v('name')) { err.textContent = 'אשמח לדעת איך לפנות אלייך.'; f.elements.name.focus(); return; }
    if (!window.SiteSignIn) { err.textContent = 'רגע, הטופס עוד נטען. נסי שוב.'; return; }
    const who = await SiteSignIn.ensure('hanoya'); if (!who) return;
    go.disabled = true; go.textContent = 'שולחת...'; err.textContent = '';
    try {
      const c = v('contact'), mail = c.includes('@'), d = new FormData();
      const fields = { site: 'hanoya', name: v('name'), email: mail ? c : '', phone: mail ? '' : c, choice: v('choice'), website: v('website'), message: v('message') };
      for (const k of Object.keys(fields)) d.append(k, fields[k]);
      const r = await fetch('https://europe-west1-boostmind-b052c.cloudfunctions.net/siteLead', { method: 'POST', body: d, headers: { authorization: 'Bearer ' + who.token } });
      if (!r.ok) throw new Error(r.status === 429 ? 'many' : 'send');
      window.track && track('act', 'hanoya-form-sent');
      f.hidden = true; $('#done').hidden = false;
    } catch (x) {
      err.textContent = x.message === 'many' ? 'הפנייה כבר התקבלה. אחזור אלייך בהקדם.' : 'משהו לא עבר. נסי שוב בעוד רגע.';
    } finally { go.disabled = false; go.textContent = 'שלחי פנייה'; }
  };
})();
