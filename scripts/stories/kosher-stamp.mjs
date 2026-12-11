// שמועס's kashrut stamp - a round red rubber stamp ("כשר למהדרין · בהשגחת ועד הדיבור הכשר · בני ברק"), drawn as SVG so the Hebrew is exact,
// with an ink texture. His ask 2026-12-11: "a חותמת כשרות that looks like a חותמת". Transparent PNG, 700x700.
//   node scripts/stories/kosher-stamp.mjs out.png [--paper]      (the made one: zoomcut/episodes/_assets/haredit/shmues/kosher-stamp.png)
// Hebrew on an SVG textPath comes out word-reversed in Chrome, so the arc lines are written in reverse word order.
import puppeteer from '../../zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import fs from 'fs';
const [out] = process.argv.slice(2), PAPER = process.argv.includes('--paper');   // --paper: on a cream round label (reads on a dark picture)
const SH = 'zoomcut/episodes/_assets/haredit/shmues', b64 = (f) => fs.readFileSync(f).toString('base64');
const INK = '#b3122a';
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Frank; src: url(data:font/ttf;base64,${b64(SH + '/ad/fonts/FrankRuhlLibre.ttf')}); }
@font-face { font-family: Suez; src: url(data:font/ttf;base64,${b64(SH + '/ad/fonts/SuezOne-Regular.ttf')}); }
html,body { margin:0; background:transparent; width:700px; height:700px }
</style></head><body>
<svg width="700" height="700" viewBox="0 0 700 700" xmlns="http://www.w3.org/2000/svg">
<defs>
  <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.55" result="holes"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="big"/>
    <feColorMatrix in="big" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.4" result="patch"/>
    <feComposite in="SourceGraphic" in2="holes" operator="in" result="a"/>
    <feComposite in="a" in2="patch" operator="in" result="b"/>
    <feTurbulence type="turbulence" baseFrequency="0.05" numOctaves="1" seed="2" result="w"/>
    <feDisplacementMap in="b" in2="w" scale="3"/>
  </filter>
  <path id="top" d="M 90 350 A 260 260 0 0 1 610 350"/>
  <path id="bot" d="M 120 350 A 230 230 0 0 0 580 350"/>
</defs>
${PAPER ? `<circle cx="350" cy="350" r="340" fill="#F4EFE4"/><circle cx="350" cy="350" r="340" fill="none" stroke="#d9cfb8" stroke-width="3"/>` : ''}
<g filter="url(#ink)" fill="${INK}" stroke="${INK}" transform="rotate(-12 350 350)">
  <circle cx="350" cy="350" r="318" fill="none" stroke-width="14"/>
  <circle cx="350" cy="350" r="296" fill="none" stroke-width="4"/>
  <circle cx="350" cy="350" r="196" fill="none" stroke-width="4"/>
  <text font-family="Frank" font-weight="700" font-size="50" stroke="none" letter-spacing="2"><textPath href="#top" startOffset="50%" text-anchor="middle">הכשר הדיבור ועד בהשגחת</textPath></text>
  <text font-family="Frank" font-weight="700" font-size="46" stroke="none" letter-spacing="3"><textPath href="#bot" startOffset="50%" text-anchor="middle">תשפ״ז · בני ברק</textPath></text>
  <text x="122" y="366" font-size="34" stroke="none" text-anchor="middle">★</text><text x="578" y="366" font-size="34" stroke="none" text-anchor="middle">★</text>
  <text x="350" y="345" font-family="Suez" font-size="150" stroke="none" text-anchor="middle">כשר</text>
  <rect x="200" y="368" width="300" height="5" stroke="none"/>
  <text x="350" y="428" font-family="Frank" font-weight="700" font-size="52" stroke="none" text-anchor="middle">למהדרין</text>
  <text x="350" y="490" font-family="Suez" font-size="40" stroke="none" text-anchor="middle">שמועס</text>
</g>
</svg></body></html>`;
const br = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await br.newPage(); await p.setViewport({ width: 700, height: 700 });
await p.setContent(html, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await new Promise((r) => setTimeout(r, 300));
await p.screenshot({ path: out, omitBackground: true }); await br.close();
