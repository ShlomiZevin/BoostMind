// A LONG chat as a story video (his ask, 2026-11-19): numbered parts (1/5 beside the date), every bubble TYPED fast
// like someone writing, the whole thing under a minute (one story clip; his note: "much, much faster, typing animation").
// Same look as chat-poster.cjs (the chat-story skill says how a chat is picked and cleaned).
//   node scripts/stories/chat-video.cjs spec.json out.mp4 [--max 55] [--silent]
// spec = a chat-poster spec, but "parts": [ [msgs of part 1], [msgs of part 2], ... ] instead of "msgs".
// Pace: typing speed is set so the whole video fits --max seconds (default 55); after each bubble a short beat
// (visitor 0.3 s, resident 0.7 s), the end of a part +0.5 s, the very end +2 s.
// Like a real chat (his ask, 2026-12-11 - "you see someone typing"): before every resident bubble the pill in the header
// turns into "<name> מקליד/ה..." and the bubble shows the three moving dots (0.8 s); the WhatsApp sounds from the Studio
// library play - keyboard clicks while the visitor types, the send pop when the visitor's bubble is sent, the incoming ding
// when a resident's bubble arrives. --silent = the old silent track. A group chat (spec.cast, msgs with "as") names the
// one typing; "g": "f" makes it מקלידה (a single resident: spec.g).
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { buildHtml, chrome, puppeteer } = require('./chat-poster.cjs');
const ROOT = path.join(__dirname, '..', '..'), SND = path.join(ROOT, 'zoomcut/library/sounds');
const args = process.argv.slice(2), [specFile, out] = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--'));
const MAX = Number(args.includes('--max') ? args[args.indexOf('--max') + 1] : 55) || 55, SILENT = args.includes('--silent');
if (!specFile || !out) { console.error('usage: chat-video.cjs spec.json out.mp4 [--max 55] [--silent]'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
const FPS = 30, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chatvid-'));
const N = spec.parts.length, all = spec.parts.flat();
const TYPING = 0.8;   // the dots before a resident's bubble
const beat = (m) => (m.who === 'c' ? 0.7 : 0.3);
const fixed = all.reduce((a, m) => a + beat(m) + (m.who === 'c' ? TYPING : 0), 0) + N * 0.5 + 2;
const letters = all.reduce((a, m) => a + m.t.length, 0);
const CPS = Math.max(35, letters / Math.max(10, MAX - fixed));   // letters per second (never slower than 35)
const who = (m) => { const c = m.as && spec.cast ? spec.cast[m.as] : { name: spec.first || spec.name, g: spec.g }; return `${c.name} ${c.g === 'f' ? 'מקלידה' : 'מקליד'}...`; };
(async () => {
  const b = await puppeteer.launch({ executablePath: chrome() });
  const frames = [];   // { f, n } - a picture and how many video frames it stays
  const ev = [];       // sounds: { at (s), k: 'keys' | 'sent' | 'in', dur }
  const now = () => frames.reduce((a, x) => a + x.n, 0) / FPS;
  const shot = async (p, n) => { const f = path.join(tmp, `f${String(frames.length).padStart(5, '0')}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 90 }); frames.push({ f, n }); };
  for (let i = 0; i < N; i++) {
    const msgs = spec.parts[i];
    const p = await b.newPage(); await p.setViewport({ width: 1080, height: 1920 });   // a fresh page per part (a second setContent hangs on networkidle)
    await p.setContent(buildHtml({ ...spec, msgs }, { part: N > 1 ? `${i + 1}/${N}` : "" }), { waitUntil: 'networkidle0' });
    await p.evaluate(() => document.fonts.ready);
    // the size that fits the WHOLE part; laid out top-down from where the full part sits centred, so nothing moves
    const fsz = await p.evaluate(() => {
      const c = document.getElementById('chat'); let s;
      for (s = 46; s >= 26; s -= 1) { c.style.setProperty('--fs', s + 'px'); c.style.setProperty('--g', Math.round(s * 0.7) + 'px'); if (c.scrollHeight <= c.clientHeight) break; }
      // the bubbles' own height (scrollHeight is never below clientHeight, so it can't centre a short part)
      const rows = c.querySelectorAll('.row'), contentH = rows[rows.length - 1].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top;
      c.style.justifyContent = 'flex-start'; c.style.boxSizing = 'border-box'; c.style.paddingTop = Math.max(0, (c.clientHeight - contentH) / 2) + 'px';
      const st = document.createElement('style'); st.textContent = '.caret{display:inline-block;width:.08em;height:1em;margin-inline-start:.06em;vertical-align:-.12em;background:currentColor;opacity:.8}'; document.head.appendChild(st);
      window.__full = [...document.querySelectorAll('#chat .row .tx')].map((e) => e.textContent);
      // the dots bubble keeps the full bubble's place (no jump when the words arrive): it sits in a copy that holds the width
      document.querySelectorAll('#chat .row').forEach((r) => { r.style.visibility = 'hidden'; });
      return s;
    });
    console.log(`part ${i + 1}/${N}: letters ${fsz}px${fsz < 30 ? ' (small - shorten or split)' : ''}`);
    if (i > 0) await shot(p, 1);   // the new part's empty screen, one frame
    for (let k = 0; k < msgs.length; k++) {
      const m = msgs[k];
      if (m.who === 'c') {   // "<name> מקליד/ה..." + the moving dots
        const steps = Math.round(TYPING * FPS / 4);
        for (let d = 0; d < steps; d++) {
          await p.evaluate((k, d, label) => {
            const r = document.querySelectorAll('#chat .row')[k], tx = r.querySelector('.tx'), nm = r.querySelector('.nm');
            r.style.visibility = 'visible'; if (nm) nm.style.visibility = 'hidden';
            tx.innerHTML = `<span class="dots">${[0, 1, 2].map((j) => `<i class="${j === d % 3 ? 'on' : ''}"></i>`).join('')}</span>`;
            const pill = document.querySelector('.head .d'), ty = document.getElementById('ty');
            pill.style.display = 'none'; ty.style.display = 'flex'; ty.textContent = label;
          }, k, d, who(m));
          await shot(p, 4);
        }
        await p.evaluate(() => { document.querySelector('.head .d').style.display = ''; document.getElementById('ty').style.display = 'none'; });
        ev.push({ at: now(), k: 'in' });
      } else ev.push({ at: now(), k: 'keys', dur: 0 });
      const len = m.t.length, nF = Math.max(3, Math.round((len / CPS) * FPS));
      for (let f = 1; f <= nF; f++) {
        const n = Math.round((len * f) / nF), done = f === nF;
        await p.evaluate((k, n, done) => {
          const r = document.querySelectorAll('#chat .row')[k], tx = r.querySelector('.tx'), nm = r.querySelector('.nm');
          r.style.visibility = 'visible'; if (nm) nm.style.visibility = 'visible';
          tx.textContent = window.__full[k].slice(0, n);
          if (!done) { const c = document.createElement('span'); c.className = 'caret'; tx.appendChild(c); }
        }, k, n, done);
        await shot(p, 1);
      }
      if (m.who !== 'c') { const e = ev[ev.length - 1]; e.dur = now() - e.at; ev.push({ at: now(), k: 'sent' }); }
      let hold = beat(m); if (k === msgs.length - 1) hold += i === N - 1 ? 2 : 0.5;
      frames[frames.length - 1].n += Math.round(hold * FPS);
    }
    await p.close();
  }
  await b.close();
  // "outro": { "img": "cover.jpg", "sec": 3 } - a 1080x1920 picture after the chat (his Yotam story, 2026-11-20: the chat types,
  // then the GTA-style cover). The chat's last hold is cut to 2 s so the cover comes right after the last bubble.
  if (spec.outro && spec.outro.img) {
    frames[frames.length - 1].n = Math.min(frames[frames.length - 1].n, Math.round(2 * FPS));
    frames.push({ f: path.resolve(spec.outro.img), n: Math.round((spec.outro.sec || 3) * FPS) });
  }
  const total = frames.reduce((a, x) => a + x.n, 0) / FPS;
  const list = frames.map((x) => `file '${x.f.replace(/\\/g, '/')}'\nduration ${(x.n / FPS).toFixed(4)}`).join('\n') + `\nfile '${frames[frames.length - 1].f.replace(/\\/g, '/')}'\n`;
  fs.writeFileSync(path.join(tmp, 'list.txt'), list);
  // the sound track: each event is the library sound delayed to its moment (keys looped for the typing time, the incoming
  // ding = the first ding of "whatsapp received.mp3" only), mixed without level scaling
  let audioIn = ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo'], amap = ['-map', '1:a'], filter = [];
  if (!SILENT && ev.length) {
    const keys = ev.filter((e) => e.k === 'keys' && e.dur > 0.05), sent = ev.filter((e) => e.k === 'sent'), inn = ev.filter((e) => e.k === 'in');
    audioIn = ['-stream_loop', '-1', '-i', path.join(SND, 'typing.mp3'), '-i', path.join(SND, 'whatsapp-sent.wav'), '-i', path.join(SND, 'whatsapp received.mp3'), '-f', 'lavfi', '-i', `anullsrc=r=44100:cl=stereo:d=${total.toFixed(2)}`];
    const lab = [], ms = (t) => Math.max(0, Math.round(t * 1000));
    const split = (src, list, pre, name) => { if (!list.length) return; filter.push(`[${src}:a]${pre}aresample=44100,aformat=channel_layouts=stereo,asplit=${list.length}${list.map((_, j) => `[${name}${j}]`).join('')}`); };
    split(1, keys, '', 'k'); split(2, sent, '', 's'); split(3, inn, 'atrim=0.25:1.95,asetpts=PTS-STARTPTS,', 'r');
    keys.forEach((e, j) => { filter.push(`[k${j}]atrim=0:${e.dur.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=out:st=${Math.max(0, e.dur - 0.08).toFixed(3)}:d=0.08,volume=0.55,adelay=${ms(e.at)}|${ms(e.at)}[kk${j}]`); lab.push(`[kk${j}]`); });
    sent.forEach((e, j) => { filter.push(`[s${j}]volume=0.9,adelay=${ms(e.at)}|${ms(e.at)}[ss${j}]`); lab.push(`[ss${j}]`); });
    inn.forEach((e, j) => { filter.push(`[r${j}]volume=0.8,adelay=${ms(e.at)}|${ms(e.at)}[rr${j}]`); lab.push(`[rr${j}]`); });
    filter.push(`[4:a]${lab.join('')}amix=inputs=${lab.length + 1}:duration=first:normalize=0[aout]`);
    amap = ['-map', '[aout]'];
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), ...audioIn,
    ...(filter.length ? ['-filter_complex', filter.join(';')] : []), '-map', '0:v', ...amap,
    '-vf', `fps=${FPS},format=yuv420p`, '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', total.toFixed(2), out]);   // -t: the repeated last file would add its own hold
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(out, `${Math.round(total)} s, typing ${Math.round(CPS)} letters/s${SILENT ? ', silent' : `, ${ev.length} sounds`}`);
})();
