// The REAL engine with bots on a human clock: thinking and dragging take time while the note falls; a late bot gets what it gets.
// node t1-balance.js [rounds]
const P = '../../../../public/noya-games/not-precise/';
const E = require(P + 'engine.js'), C = require(P + 'speed.js'), words = require(P + 'words.json');
if (process.env.WT) E.reweigh(JSON.parse(process.env.WT)); if (process.env.SP) { const [a, b, c] = JSON.parse(process.env.SP); C.rowTime = (l, n) => Math.max(.15, a * Math.pow(b, Math.max(n - 4, 0)) * Math.pow(c, l)); }
const N = +process.argv[2] || 60;
const BOTS = { nohands: null, careless: { think: [.5, 1.1], step: .13, noise: 80 }, normal: { think: [.7, 1.5], step: .11, noise: 30 }, careful: { think: [.5, 1.1], step: .09, noise: 4 } };
const holes = (g) => { let h = 0; for (let i = 0; i < E.W; i++) { let top = 0; for (let j = 0; j < E.H; j++) { if (g[j][i]) top = 1; else if (top) h++; } } return h; };

function best(G, b, r) {
  let out = null; const g0 = G.grid();
  for (const f of [0, 1]) {
    const a = G.cur.s[f].a, c = E.cellsOf(a);
    for (let x = 0; x + a[0].length <= E.W; x++) {
      if (!G.fits(a, x, 0, g0)) continue;
      let y = 0; while (G.fits(a, x, y + 1, g0)) y++;
      const q = g0.map((l) => l.map(Boolean)); c.forEach(([i, j]) => { q[y + j][x + i] = true; });
      let ks = 0; q.forEach((l, yy) => { if (l.every(Boolean)) ks = Math.max(ks, new Set([...g0[yy].filter(Boolean).filter((p) => p.t).map((p) => p.k), G.cur.s[f].k]).size); });
      const left = q.filter((l) => !l.every(Boolean)), cl = E.H - left.length; while (left.length < E.H) left.unshift(Array(E.W).fill(false));
      let agg = 0, bump = 0, prev = null;
      for (let i = 0; i < E.W; i++) { const top = left.findIndex((l) => l[i]), h = top < 0 ? 0 : E.H - top; agg += h; if (prev !== null) bump += Math.abs(h - prev); prev = h; }
      const sc = cl * 7.6 - agg * 5.1 - holes(left) * 8 - bump * 1.8 + (b.noise < 60 ? ks * 4 : 0) + (r() - .5) * b.noise;
      if (!out || sc > out.sc) out = { sc, x, f, worse: holes(left) > holes(g0) };
    }
  }
  return out;
}
function play(b, seed) {
  const G = new E.Game(words, 'bot' + seed), r = E.rng(seed * 77 + 1); let t = 0, late = 0; G.opening();
  while (G.n < 800 && G.spawn()) {
    const row = C.rowTime(G.lines, G.n), m = b && best(G, b, r);
    if (m && b.noise < 60 && m.worse && G.throws > 0) { G.toss(); t += .9; continue; }
    if (m) {
      const act = b.think[0] + r() * (b.think[1] - b.think[0]) + Math.abs(m.x - G.x) * b.step + (m.f !== G.cur.f ? .2 : 0);
      let spent = 0, stuck = false; while (spent + row <= act) { spent += row; if (!G.down()) { stuck = true; break; } }
      t += stuck ? spent : act + .15;
      if (stuck) late++; else { if (m.f !== G.cur.f) G.turn(); while (G.x !== m.x && G.move(Math.sign(m.x - G.x))); }
    } else t += row * (G.ghost() - G.y + 1);
    while (G.down());
    G.lock(); let o; while ((o = G.clear())) { t += o.length * C.SENTENCE; while (G.settle()); }
  }
  return { n: G.n, lines: G.lines, full: G.full, t, score: G.score, late };
}
for (const k in BOTS) {
  const R = Array.from({ length: N }, (_, i) => play(BOTS[k], i + 1)), m = (f) => R.map((x) => x[f]).sort((a, b) => a - b)[N >> 1], w = R.map((x) => x.t).sort((a, b) => a - b);
  console.log(k.padEnd(9), `median ${m('n')} notes, ${m('lines')} lines (${m('full')} full), ${m('t').toFixed(0)} s, score ${m('score')}, late ${m('late')} | shortest ${w[0].toFixed(0)} s, longest ${w[N - 1].toFixed(0)} s`);
}
