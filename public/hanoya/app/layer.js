// Noya's app, shared by the shell and the game: the extra layer of looking inward, and the saved insights (on this phone only).
(() => {
  const K = 'hanoya:insights', MAX = 200;
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let words = null; const ready = fetch('/hanoya/app/app.json?v=4').then((r) => r.json()).then((w) => (words = w)).catch(() => null);
  const seen = (a) => { try { return sessionStorage.getItem('hanoya:layer:' + a); } catch (e) { return 1; } }, mark = (a) => { try { sessionStorage.setItem('hanoya:layer:' + a, 1); } catch (e) {} };
  const css = document.createElement('style');
  css.textContent = `.nl{position:fixed;inset:0;z-index:60;background:#3d0f1ec9;display:flex;align-items:center;justify-content:center;padding:20px;font:700 22px/1.25 Print,'Frank Ruhl Libre',serif;direction:rtl;animation:nlin .18s}@keyframes nlin{from{opacity:0}}
.nl>div{width:100%;max-width:400px;background:url(/noya-games/not-precise/assets/panel-plain.webp?v=5) center/100% 100%;padding:44px 30px 40px;text-align:center;color:#5a1a2c}
.nl p{margin:0 0 20px;font-size:25px}.nl button{display:block;width:100%;min-height:52px;margin-top:10px;border-radius:999px;border:2px solid #d9a748;background:#fff8ee;color:#5a1a2c;font:inherit;font-size:20px;padding:6px 14px;cursor:pointer}`;
  document.head.append(css);
  // ask(action, next): once a visit per action; both answers go on. next() runs inside the tap, so sharing still works on iPhone
  function ask(action, next) {
    const list = words && words.layers && words.layers[action]; if (!list || seen(action)) return next();
    mark(action); const q = list[Math.random() * list.length | 0], el = document.createElement('div'); el.className = 'nl'; el.setAttribute('role', 'dialog');
    const box = document.createElement('div'), p = document.createElement('p'); p.textContent = q[0]; box.append(p);
    for (const a of q.slice(1)) { const b = document.createElement('button'); b.textContent = a; b.onclick = () => { el.remove(); next(); }; box.append(b); }
    el.append(box); document.body.append(el); el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }
  const list = () => get(K, []).filter((q) => q && typeof q.t === 'string');
  window.Noya = {
    ask, ready, get words() { return words; }, get, set, insights: list,
    save(t) { const L = list(); if (L.some((q) => q.t === t)) return true; L.unshift({ t, d: Date.now() }); return set(K, L.slice(0, MAX)); },
    has: (t) => list().some((q) => q.t === t), remove(t) { set(K, list().filter((q) => q.t !== t)); },
    day: () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date()),
    nth() { const r = words && words.release; return r ? Math.max(0, Math.round((Date.parse(this.day()) - Date.parse(r)) / 864e5)) : 0; },
    async share(canvas, name) { const bin = atob(canvas.toDataURL('image/png').split(',')[1]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const file = new File([u], name, { type: 'image/png' }); try { if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); },
  };
})();
