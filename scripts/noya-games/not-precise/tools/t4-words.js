// Every phrase, in every shape that can carry it, on both sides, at 320 / 360 / 390: photographed as the game draws it, and measured.
// Fails on: under 14 px, less than 6 px from the torn edge, more than two lines, squeezed under 80%. Contact sheets: shots/words-<width>.jpg
const path = require('path'), os = require('os'), http = require('http'), fs = require('fs');
const { webkit } = require(path.join(os.homedir(), 'plaxzy-creator/node_modules/playwright-core'));
const PUB = path.join(__dirname, '../../../../public'), SH = path.join(__dirname, '../shots');
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png' };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(PUB, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const br = await webkit.launch(); let failed = 0;
  for (const [w, h] of [[320, 568], [360, 640], [390, 844]]) {
    const p = await (await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage(); await p.goto(`http://localhost:${srv.address().port}/noya-games/not-precise/?solo=1`); await p.waitForFunction(() => window.NOTPRECISE && NOTPRECISE.mode === 'menu');
    const r = await p.evaluate(async () => {
      const W = await (await fetch('words.json')).json(), E = NPEngine, C = NOTPRECISE.geo.C, by = { 1: [], 2: [], 3: [], 4: [] }; for (const k of E.KINDS) { const N = E.NAME[k]; for (const t of W.tiny[N]) by[1].push([k, t]); for (const q of W[N]) { by[2].push([k, q.s]); by[3].push([k, q.l]); by[4].push([k, q.again]); } }
      const jobs = []; for (const n in E.SHAPES) for (const side of [0, 1]) { const a = side ? E.mirror(E.SHAPES[n]) : E.SHAPES[n]; for (const [k, t] of by[E.run(a)[2]]) jobs.push([n, side, a, k, t]); }
      const cw = 1800, cv = document.createElement('canvas'); let x = 6, y = 6, line = 0; const place = [], Z = 1; for (const j of jobs) { const ww = j[2][0].length * C * Z + 10, hh = j[2].length * C * Z + 12; if (x + ww > cw) { x = 6; y += line; line = 0; } place.push([x, y]); x += ww; line = Math.max(line, hh); } cv.width = cw; cv.height = y + line + 8; const g = cv.getContext('2d'); g.fillStyle = '#fdf1e2'; g.fillRect(0, 0, cv.width, cv.height);
      const bad = [], st = { n: jobs.length, f: 99, air: 99, sx: 1, two: 0, C }; jobs.forEach((j, i) => { const q = NOTPRECISE.photo(j[2], j[3], j[4]); g.drawImage(q.s.o, place[i][0] - q.s.P, place[i][1] - q.s.P, q.s.W, q.s.H); st.f = Math.min(st.f, q.f); st.air = Math.min(st.air, q.air); st.sx = Math.min(st.sx, q.sx); if (q.n > 1) st.two++; if (q.f < 14 || q.air < 6 || q.n > 2 || q.sx < .8) { bad.push(`${j[0]}/${j[1]} "${j[4]}" ${q.f.toFixed(1)}px air ${q.air.toFixed(1)} lines ${q.n} width ${(q.sx * 100).toFixed(0)}%`); g.strokeStyle = '#f00'; g.lineWidth = 3; g.strokeRect(place[i][0] - 1, place[i][1] - 1, j[2][0].length * C + 2, j[2].length * C + 2); } });
      return { st, bad, jpg: cv.toDataURL('image/jpeg', .82) };
    });
    fs.writeFileSync(path.join(SH, `words-${w}.jpg`), Buffer.from(r.jpg.split(',')[1], 'base64')); failed += r.bad.length;
    console.log(`${w}: cell ${r.st.C}, ${r.st.n} photos, smallest ${r.st.f.toFixed(1)} px, least air ${r.st.air.toFixed(1)} px, narrowest ${(r.st.sx * 100).toFixed(0)}%, on two lines ${r.st.two}, BAD ${r.bad.length}`); r.bad.slice(0, 14).forEach((b) => console.log('   ', b));
  }
  await br.close(); srv.close(); console.log(failed ? 'FAILED ' + failed : 'ALL FIT');
})();
