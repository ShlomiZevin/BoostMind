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
// every note on every run belongs to an entry, its words are that entry's, and the sentence is made of f only
for (const k of E.KINDS) for (const len of [1, 2, 3, 4]) { const G = new E.Game(words, 'x' + k + len), seen = new Set(), L = words[E.NAME[k]]; for (let i = 0; i < 300; i++) { const q = G.pick(k, len, new Set()); if (L[+q.e.slice(1)][E.FORM[len]] !== q.t || !q.t) { bad++; console.log('wrong', k, len, q); } seen.add(q.e); } const want = L.filter((q) => q[E.FORM[len]]).length; if (seen.size !== want) { bad++; console.log('never drawn', k, len, seen.size, want); } console.log(E.NAME[k], 'run', len, want, 'entries'); }
{ let mx = 0, ex = ''; const all = new Set(E.KINDS.flatMap((k) => words[E.NAME[k]].map((q) => q.f))); for (let s2 = 0; s2 < 300; s2++) { const G = new E.Game(words, 'z' + s2), t = new Set(), P = E.KINDS.map((k, i) => G.put({ a: ['xx'], k, run: [0, 0, 2], ...G.pick(k, 2, t) }, i * 2, 8)); const o = G.say(P); if (!o.parts.every((q) => all.has(q.long)) || o.text !== o.parts.map((q) => q.long).join(' ')) { bad++; console.log('not f', o.text); } if (o.text.length > mx) { mx = o.text.length; ex = o.text; } } console.log('longest of 300 random:', mx, ex); }
// no entry twice on the page, over whole random rounds (tiny words repeat only when every tiny is out)
{ let dup = 0, notes = 0; for (let z = 0; z < 60; z++) { const G = new E.Game(words, 'd' + z); G.opening(); while (G.n < 60 && G.spawn()) { for (let m = 0; m < 4; m++) G.move(G.r() < .5 ? 1 : -1); while (G.down()); G.lock(); while (G.clear()) while (G.settle()); const on = G.pieces.filter((p) => p.t), ids = on.map((p) => p.e); notes++; if (new Set(ids).size !== ids.length) { const d = on.filter((p, i) => ids.indexOf(p.e) !== i); if (d.some((p) => p.run[2] > 1)) { dup++; } } } } console.log(notes, 'placements, same entry twice on the page:', dup); if (dup) bad++; }
console.log(n, 'lines,', bad ? bad + ' WRONG' : 'all right'); process.exit(bad ? 1 : 0);
