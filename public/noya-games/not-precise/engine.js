// "זה מדויק לי" - the rules, no drawing. Runs in the page and in node (the bots).
(function (root) {
  const W = 6, H = 9, MAXTHROW = 3;
  const SHAPES = { one: ['x'], two: ['xx'], three: ['xxx'], corner: ['x.', 'xx'], bite: ['x.x', 'xxx'], tab: ['xx.', 'xxx'], step: ['xx..', '.xxx'], four: ['xxxx'], resh: ['xxx', '..x'], vav: ['xx', '.x', '.x'] }; // four: only a thrown note that came back
  const WEIGHT = { one: 9, two: 6.3, three: 2.3, corner: .4, bite: .09, tab: .09, step: .09, resh: 1.8, vav: 1.8 }, SMALL = { one: 1, two: 1, three: 1 };
  const BIGGER = { one: 'two', two: 'three', three: 'four', corner: 'three', bite: 'four', tab: 'four', step: 'four', four: 'four', resh: 'four', vav: 'three' };
  const NAME = { m: 'moment', l: 'leap', g: 'landing' }, FORM = { 2: 's', 3: 'l', 4: 'again' };
  let SUM = Object.values(WEIGHT).reduce((x, y) => x + y, 0);
  const shuffle = (p, r) => { for (let i = p.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } return p; };
  const KINDS = ['m', 'l', 'g'];
  const LIMIT = { 1: 5, 2: 17, 3: 31, 4: 46 };
  const mirror = (a) => a.map((r) => [...r].reverse().join(''));
  const cellsOf = (a) => a.flatMap((r, y) => [...r].map((c, x) => (c === 'x' ? [x, y] : 0)).filter(Boolean));
  const run = (a) => { let b = [0, 0, 0]; a.forEach((r, j) => { for (const m of r.matchAll(/x+/g)) if (m[0].length >= b[2]) b = [m.index, j, m[0].length]; }); return b; };
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  const rng = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const bottom = (p) => Math.max(...p.c.map((q) => q[1]));

  class Game {
    constructor(words, seed) {
      Object.assign(this, { words, r: rng(hash(seed)), pieces: [], id: 0, n: 0, lines: 0, score: 0, combo: 0, throws: MAXTHROW, full: 0, best: null, back: [], over: false, bag: {}, cur: null, x: 0, y: 0 });
      this.next = this.make();
    }
    // an entry of the bank (kind + number), whole, in the form of its run (1 tiny, 2 s, 3 l, 4 again); never one that is on the page now
    onPage() { const s = new Set(this.pieces.filter((p) => p.t).map((p) => p.e)); for (const q of [this.cur, this.next]) if (q) q.s.forEach((x) => s.add(x.e)); for (const b of this.back) s.add(b.e); return s; }
    pick(k, len, taken) {
      const W1 = this.words, n = len === 1 ? W1.tiny[NAME[k]].length : W1[NAME[k]].length;
      // a tiny word belongs to the entry with the same root (or, when there is none, to a free entry of its kind)
      const e = (i) => { if (len > 1) return k + i; const w = W1.tiny[NAME[k]][i], root = w.replace(/(תי|ו)$/, ''), L = W1[NAME[k]]; let j = L.findIndex((q) => q.s === w); if (j < 0) j = L.findIndex((q) => q.s.includes(root)); if (j < 0) j = L.findIndex((q, n2) => !taken.has(k + n2)); return k + Math.max(j, 0); };
      const key = k + (len === 1 ? 't' : 'e'), bag = this.bag[key] = this.bag[key] && this.bag[key].length ? this.bag[key] : shuffle(Array.from({ length: n }, (_, i) => i), this.r);
      let at = bag.findIndex((i) => !taken.has(e(i))); if (at < 0) at = 0;
      const i = bag.splice(at, 1)[0], id = e(i); taken.add(id); return { e: id, t: len === 1 ? W1.tiny[NAME[k]][i] : W1[NAME[k]][i][FORM[len]] };
    }
    form(id, len) { const k = id[0], q = this.words[NAME[k]][+id.slice(1)]; return q ? q[FORM[len]] : null; }
    make() {
      const taken = this.onPage(), due = this.back.findIndex((b) => b.at <= this.n), bk = due >= 0 ? this.back.splice(due, 1)[0] : null;
      // the first notes, and the one after a letter, are small
      const small = this.n < 3 || (this.next && !SMALL[this.next.name]), from = Object.keys(WEIGHT).filter((p) => !small || SMALL[p]); let t = this.r() * from.reduce((x, p) => x + WEIGHT[p], 0); const name = bk ? bk.name : from.find((p) => (t -= WEIGHT[p]) < 0) || 'two';
      const ka = bk ? bk.k : KINDS[this.r() * 3 | 0], kb = KINDS.filter((q) => q !== ka)[this.r() * 2 | 0], a = this.r() < .5 ? SHAPES[name] : mirror(SHAPES[name]);
      const side = (sh, k, id) => { const b = run(sh), own = id && b[2] > 1 && this.form(id, b[2]); return { a: sh, k, run: b, ...(own ? { e: id, t: own } : this.pick(k, b[2], taken)) }; };
      return { name, s: [side(a, ka, bk && bk.e), side(mirror(a), kb)], f: 0, again: !!bk };
    }
    // every round opens with a line that its first note completes into a whole sentence
    opening() {
      const t = new Set(), s = (a, k) => ({ a, k, run: run(a), ...this.pick(k, a[0].length, t) });
      this.put(s(['xxx'], 'm'), 0, H - 1); this.put(s(['x'], 'g'), 5, H - 1);
      this.next = { name: 'two', s: [s(['xx'], 'l'), s(['xx'], 'g')], f: 0 };
    }
    grid() { const g = Array.from({ length: H }, () => Array(W).fill(null)); for (const p of this.pieces) for (const [x, y] of p.c) if (y >= 0) g[y][x] = p; return g; }
    shape(f) { return this.cur.s[f === undefined ? this.cur.f : f].a; }
    fits(a, x, y, g) { g = g || this.grid(); return cellsOf(a).every(([i, j]) => i + x >= 0 && i + x < W && j + y < H && (j + y < 0 || !g[j + y][i + x])); }
    spawn() {
      this.cur = this.next; this.n++; this.next = this.make(); if (this.force) this.force();
      const a = this.shape(), mid = (W - a[0].length) >> 1, free = [];
      for (let x = 0; x + a[0].length <= W; x++) if (this.fits(a, x, 0)) free.push(x);
      if (!free.length) { this.over = true; return false; }
      this.x = free.sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid))[0]; this.y = 0;
      return true;
    }
    move(d) { if (this.cur && this.fits(this.shape(), this.x + d, this.y)) { this.x += d; return true; } return false; }
    turn() {
      if (!this.cur) return false;
      const a = this.shape(1 - this.cur.f);
      for (const d of [0, -1, 1]) if (this.fits(a, this.x + d, this.y)) { this.x += d; this.cur.f = 1 - this.cur.f; return true; }
      return false;
    }
    down() { if (this.cur && this.fits(this.shape(), this.x, this.y + 1)) { this.y++; return true; } return false; }
    ghost() { const g = this.grid(), a = this.shape(); let y = this.y; while (this.fits(a, this.x, y + 1, g)) y++; return y; }
    toss() { if (!this.cur || this.throws < 1) return false; this.throws--; this.back.push({ at: this.n + 5, name: BIGGER[this.cur.name], k: this.cur.s[this.cur.f].k, e: this.cur.s[this.cur.f].e }); this.cur = null; return true; }
    put(s, x, y) { const p = { id: ++this.id, c: cellsOf(s.a).map(([i, j]) => [i + x, j + y]), k: s.k, t: s.t, e: s.e, run: [s.run[0] + x, s.run[1] + y, s.run[2]] }; this.pieces.push(p); return p; }
    lock() { const p = this.put(this.cur.s[this.cur.f], this.x, this.y); this.cur = null; this.cleared = false; return p; }
    // the full lines now (top first), each with its sentence; null when there are none
    clear() {
      const g = this.grid(), rows = [];
      for (let y = 0; y < H; y++) if (g[y].every(Boolean)) rows.push(y);
      if (!rows.length) { if (!this.cleared) this.combo = 0; return null; }
      this.cleared = true;
      const used = new Set(), out = [];
      for (const y of rows) {
        const notes = [...new Set(g[y])].filter((p) => p.t && !used.has(p));
        notes.forEach((p) => used.add(p));
        out.push({ y, notes: notes.map((p) => ({ k: p.k, t: p.t, run: p.run.slice(), c: p.c.map((q) => q.slice()) })), ...this.say(notes) });
      }
      const touched = new Set(rows.flatMap((y) => g[y]));
      this.pieces = this.pieces.filter((p) => !touched.has(p));
      for (const p of touched) for (const c of p.c) if (!rows.includes(c[1])) this.pieces.push({ id: ++this.id, c: [c], k: p.k, t: '' });
      if (out.some((o) => o.kinds === 3)) { this.swept = this.pieces.filter((p) => !p.t); this.pieces = this.pieces.filter((p) => p.t); } else this.swept = []; // a whole sentence clears the loose paper
      for (const o of out) {
        this.lines++; this.combo++; o.combo = this.combo;
        o.points = [5, 10, 20, 30][o.kinds] * Math.min(this.combo, 4); this.score += o.points;
        if (o.kinds === 3) this.full++;
        if (o.text && (!this.best || o.kinds > this.best.kinds || (o.kinds === this.best.kinds && o.text.length > this.best.text.length))) this.best = o;
        if (o.kinds === 3 && this.throws < MAXTHROW) { this.throws++; o.gift = true; }
      }
      return out;
    }
    // Noya edits the line: moment -> leap -> landing, one note of each kind, each grown into its LONG form; one kind alone = she repeats herself
    long(p) { const q = this.words[NAME[p.k]][+p.e.slice(1)]; return p.run && p.run[2] === 4 ? q.again : q.l; }
    say(notes) {
      const pick = (k) => notes.filter((p) => p.k === k).sort((a, b) => this.long(b).length - this.long(a).length)[0], J = this.words.join;
      const P = KINDS.map(pick).filter(Boolean), kinds = P.length, R = this.words.reactions.one_repeat;
      const tpl = !kinds ? '' : kinds === 1 ? R[this.r() * (R.length - 1) | 0].replaceAll('{p}', `{${NAME[P[0].k]}}`) : J[kinds === 3 ? 'all' : P.map((p) => NAME[p.k]).join('_')];
      const parts = P.map((p) => ({ k: p.k, t: p.t, long: this.long(p), key: NAME[p.k] }));
      let text = tpl; for (const p of parts) text = text.replaceAll(`{${p.key}}`, () => p.long);
      return { kinds, text, tpl, parts };
    }
    // everything unsupported drops one line (loose paper cell by cell, a whole note as one piece); false when all rest
    settle() {
      let any = false;
      for (const p of this.pieces.slice().sort((a, b) => bottom(b) - bottom(a))) {
        const g = this.grid();
        if (p.c.every(([x, y]) => y + 1 < H && (!g[y + 1][x] || g[y + 1][x] === p))) { p.c.forEach((q) => q[1]++); if (p.run) p.run[1]++; any = true; }
      }
      return any;
    }
  }
  const reweigh = (w) => { Object.assign(WEIGHT, w); SUM = Object.values(WEIGHT).reduce((x, y) => x + y, 0); };
  const API = { reweigh, W, H, SHAPES, LIMIT, KINDS, MAXTHROW, mirror, cellsOf, run, rng, hash, Game, WEIGHT, NAME, FORM };
  if (typeof module !== 'undefined') module.exports = API; else root.NPEngine = API;
})(typeof window === 'undefined' ? globalThis : window);
