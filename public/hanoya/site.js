(() => {
  const m = document.getElementById('menu'), b = document.getElementById('burger');
  const open = (on) => { m.classList.toggle('on', on); b.setAttribute('aria-expanded', on); document.body.style.overflow = on ? 'hidden' : ''; };
  b.onclick = () => open(true);
  m.onclick = (e) => { if (e.target.closest('a,button')) open(false); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
})();
