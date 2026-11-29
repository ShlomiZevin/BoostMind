// Bots on the bare board: is the set playable without rotation? how long do a careless / normal / careful player last?
const { S, mirror, cells } = require('./shapes');
const MAX = 600;
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// loose: after a line clears, what is left of the notes is loose paper - every column drops, and may fill more lines
function settle(q, W, H, loose) { let cl = 0; for (;;) { const left = q.filter(l => !l.every(Boolean)), c = H - left.length; if (!c) return [q, cl]; cl += c; while (left.length < H) left.unshift(Array(W).fill(0)); q = left;
  if (loose) for (let i = 0; i < W; i++) { const col = q.map(l => l[i]).filter(Boolean).length; for (let j = 0; j < H; j++) q[j][i] = j >= H - col ? 1 : 0; } } }
function play(W, H, w, skill, seed, loose) {
  const r = rng(seed), P = Object.keys(w), tot = P.reduce((s, k) => s + w[k], 0); let thr = THROWS, hadL = 0; const holesOf = q => { let h = 0; for (let i = 0; i < W; i++) { let t = 0; for (let j = 0; j < H; j++) { if (q[j][i]) t = 1; else if (t) h++; } } return h; }; let g = Array.from({ length: H }, () => Array(W).fill(0)), lines = 0, n = 0;
  const fits = (c, x, y) => c.every(([a, b]) => a + x >= 0 && a + x < W && y + b < H && (y + b < 0 || !g[y + b][a + x]));
  for (; n < MAX; n++) {
    let t = r() * tot, k = P.find(p => (t -= w[p]) < 0), best = null;
    for (const a of [S[k], mirror(S[k])]) { const c = cells(a), wd = a[0].length;
      for (let x = 0; x + wd <= W; x++) { let y = 0; if (!fits(c, x, 0)) continue; while (fits(c, x, y + 1)) y++;
        const q = g.map(l => l.slice()); c.forEach(([a, b]) => q[y + b][a + x] = 1);
        const [left, cl] = settle(q, W, H, loose);
        let holes = 0, agg = 0, bump = 0, prev = null;
        for (let i = 0; i < W; i++) { let top = H; for (let j = 0; j < H; j++) { if (left[j][i] && top === H) top = j; if (!left[j][i] && top < j) holes++; } const h = H - top; agg += h; if (prev !== null) bump += Math.abs(h - prev); prev = h; }
        const sc = cl * 7.6 - agg * 5.1 - holes * 8 - bump * 1.8 + (skill === 2 ? 0 : (r() - .5) * (skill ? 30 : 80));
        if (!best || sc > best.sc) best = { sc, left, cl }; } }
    if (!best) break; if (thr > 0 && skill && holesOf(best.left) > holesOf(g)) { thr--; continue; } if (((lines + best.cl) / 3 | 0) > (lines / 3 | 0)) thr = Math.min(3, thr + 1); g = best.left; lines += best.cl;
  }
  return [n, lines];
}
const THROWS = 3;
// order: one two three corner bite tab step hook
const sets = { easier: [3,4,4,3,.7,1,.6,.3], soft: [3,5,5,3,.4,.6,.4,0], softer: [4,5,4,2.5,.25,.4,.25,0], small: [4,5,3,2.5,.1,.2,.1,0] };
for (const loose of [0, 1]) for (const W of [6]) for (const H of [9, 10]) for (const s in sets) { const w = Object.fromEntries(Object.keys(S).map((k, i) => [k, sets[s][i]]));
  console.log(loose ? 'LOOSE' : 'rigid', 'W', W, 'H', H, s.padEnd(7), [0, 1, 2].map(sk => { const R = Array.from({ length: 40 }, (_, i) => play(W, H, w, sk, i + 1, loose)); const q = i => R.map(x => x[i]).sort((a, b) => a - b); return ['careless', 'normal', 'careful'][sk] + ` ${q(0)[20]} notes ${q(1)[20]} lines (worst ${q(0)[0]})`; }).join(' | ')); }
