// The best sentence of a round: whole > two kinds > one kind, whatever the order and the length. And a tiny word grows into its own entry.
const P = '../../../../public/noya-games/not-precise/', E = require(P + 'engine.js'), words = require(P + 'words.json');
let bad = 0, n = 0;
for (let seed = 0; seed < 400; seed++) {
  const G = new E.Game(words, 't' + seed), seen = [], r = E.rng(seed);
  for (let i = 0; i < 12; i++) {
    const kinds = 1 + (r() * 3 | 0), ks = E.KINDS.slice().sort(() => r() - .5).slice(0, kinds); G.pieces = []; const t = new Set();
    for (let x = 0; x < 6; x += 2) { const a = ['xx']; G.put({ a, k: ks[(x / 2) % kinds], run: E.run(a), ...G.pick(ks[(x / 2) % kinds], 2, t) }, x, 8); }
    G.cleared = false; const o = G.clear()[0]; seen.push(o); n++;
    const top = Math.max(...seen.map((q) => q.kinds)); if (G.best.kinds !== top) bad++;
    const longest = Math.max(...seen.filter((q) => q.kinds === top).map((q) => q.text.length)); if (G.best.text.length !== longest) bad++;
  }
}
for (const k of E.KINDS) for (const w of words.tiny[E.NAME[k]]) { const G = new E.Game(words, 'x'), root = w.replace(/(תי|ו)$/, ''); let q = null; for (let i = 0; i < 60 && (!q || q.t !== w); i++) q = G.pick(k, 1, new Set()); const L = words[E.NAME[k]][+q.e.slice(1)]; if (!L.s.includes(root) && !L.l.includes(root)) { bad++; console.log('no own entry:', w, '->', L.l); } else console.log(w, '->', L.l); }
console.log(n, 'lines,', bad ? bad + ' WRONG' : 'all right'); process.exit(bad ? 1 : 0);
