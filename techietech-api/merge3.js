// A three-way merge of two edits to the same script, line by line (customer scripts, 2026-12-04): `base` is the text both
// sides started from, `mine` and `theirs` are the two edits. A line changed on one side only takes that side's change;
// the same change on both is taken once; a line both changed differently takes `prefer`'s version and counts as a
// conflict. Used by verseScript (a web edit patched into the Studio's text) and by the Studio (its edit vs the web's).
// Pure, no dependencies - the Studio requires this same file.

function split(t) { return String(t == null ? '' : t).replace(/\r\n/g, '\n').split('\n'); }

// the edits that turn a into b: [{s, e, lines}] = a[s..e) becomes lines (LCS, scripts are a few hundred lines)
function hunks(a, b) {
  const n = a.length, m = b.length;
  // trim the common head and tail first (most edits touch one line)
  let h = 0; while (h < n && h < m && a[h] === b[h]) h++;
  let t = 0; while (t < n - h && t < m - h && a[n - 1 - t] === b[m - 1 - t]) t++;
  const A = a.slice(h, n - t), B = b.slice(h, m - t);
  const N = A.length, M = B.length;
  const L = Array.from({ length: N + 1 }, () => new Int32Array(M + 1));
  for (let i = N - 1; i >= 0; i--) for (let j = M - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0, cur = null;
  const flush = () => { if (cur) { out.push(cur); cur = null; } };
  while (i < N || j < M) {
    if (i < N && j < M && A[i] === B[j]) { flush(); i++; j++; continue; }
    if (!cur) cur = { s: h + i, e: h + i, lines: [] };
    if (j < M && (i >= N || L[i][j + 1] >= L[i + 1][j])) { cur.lines.push(B[j]); j++; }
    else { i++; cur.e = h + i; }
  }
  flush();
  return out;
}

function merge3(base, mine, theirs, prefer = 'mine') {
  const O = split(base), A = split(mine), B = split(theirs);
  if (A.join('\n') === O.join('\n')) return { text: B.join('\n'), conflicts: 0 };
  if (B.join('\n') === O.join('\n') || A.join('\n') === B.join('\n')) return { text: A.join('\n'), conflicts: 0 };
  const ha = hunks(O, A).map((x) => ({ ...x, side: 'a' })), hb = hunks(O, B).map((x) => ({ ...x, side: 'b' }));
  const all = [...ha, ...hb].sort((x, y) => x.s - y.s || x.e - y.e);
  const out = [];
  let pos = 0, conflicts = 0, k = 0;
  while (k < all.length) {
    // a group of hunks that overlap in the base (two inserts at the same place overlap too)
    const g = [all[k]];
    const s = all[k].s;
    let e = all[k].e;
    k++;
    const touches = (y) => y.s < e || (y.s === y.e && g.some((x) => x.s === x.e && x.s === y.s));
    while (k < all.length && touches(all[k])) {
      g.push(all[k]); e = Math.max(e, all[k].e); k++;
    }
    for (let x = pos; x < s; x++) out.push(O[x]);
    // each side's version of the base range [s, e)
    const version = (side) => {
      const hs = g.filter((x) => x.side === side);
      if (!hs.length) return O.slice(s, e);
      const v = []; let p = s;
      for (const x of hs) { for (let y = p; y < x.s; y++) v.push(O[y]); v.push(...x.lines); p = x.e; }
      for (let y = p; y < e; y++) v.push(O[y]);
      return v;
    };
    const va = version('a'), vb = version('b');
    const onlyA = g.every((x) => x.side === 'a'), onlyB = g.every((x) => x.side === 'b');
    if (onlyA) out.push(...va);
    else if (onlyB) out.push(...vb);
    else if (va.join('\n') === vb.join('\n')) out.push(...va);
    else { conflicts++; out.push(...(prefer === 'theirs' ? vb : va)); }
    pos = e;
  }
  for (let x = pos; x < O.length; x++) out.push(O[x]);
  return { text: out.join('\n'), conflicts };
}

module.exports = { merge3, hunks };
