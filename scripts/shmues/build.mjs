// שמועס - the kosher messenger of Bnei Brak (his idea 2026-12-10). Builds the company page public/shmues/index.html and the app's
// data public/shmues/app/data.js from the copy (scripts/shmues/copy/*.json - words by Terra, facts in
// zoomcut/episodes/_assets/haredit/shmues/FACTS.md). The app's own page + code: public/shmues/app/ (hand-written).
//   node scripts/shmues/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(DIR, '..', '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DIR, 'copy', f), 'utf8'));
const hask = read('haskamot.json');   // the approbations + the seals (his ask 2026-12-10 - every rabbi and body invented)
const site = read('site.json'), group = read('group.json'), app = read('app.json'), videos = read('videos.json'), members = read('members.json');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const br = (s) => esc(s).replace(/\n/g, '<br>');
const FACE = (id) => `https://storage.googleapis.com/shlomiverse-media/wiki/img/c/${id}.jpg`;
const NAME = { hani: 'חנה פרידמן' };   // she is חנה - never "חני" (her page)
const M = Object.fromEntries(members.map((m) => [m.id, { id: m.id, name: NAME[m.id] || m.name, f: m.f }]));

// icons: one stroke set (no emoji - his rule)
const I = {
  monitor: '<path d="M3 4h18v12H3z"/><path d="M8 20h8M12 16v4"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M9 20v-5h6v5"/>',
  phone: '<path d="M7 2h10v20H7z"/><path d="M10 18h4"/><path d="M9 6h6M9 9h6M9 12h6"/>',
  smart: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/><path d="M9 7l2 2 4-4"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  candle: '<path d="M8 21h8"/><path d="M10 21V11h4v10"/><path d="M12 8c-1.3-1.2-1.3-2.8 0-4 1.3 1.2 1.3 2.8 0 4z"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><path d="M4 4l16 16"/>',
  board: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  ticks: '<path d="M2 13l4 4 8-9"/><path d="M10 15l2 2 8-9"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
};
const icon = (k, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
const featIcons = ['filter', 'video', 'candle', 'eye', 'board', 'key', 'pen', 'mic'];
const wayIcons = ['monitor', 'home', 'phone', 'smart'];

// the hero's phone: the family group as it looks in the app (the last real lines of the group)
const pick = group.lines.filter((l) => l.who !== 'sys' && !l.held && !l.video).slice(-4);
const vid = group.lines.find((l) => l.video);
const vrec = videos.find((v) => v.id === (vid && vid.video));
const COLORS = ['#b4532a', '#2a7f62', '#7a4fb3', '#1f6fb2', '#b23a6e', '#8a6d1a', '#3d7f2f', '#a0442c', '#2b6a8a', '#6b5bb5', '#9b3b3b', '#38766b'];
const color = (id) => COLORS[members.findIndex((m) => m.id === id) % COLORS.length];
const bubble = (l) => `<div class="pb"><b style="color:${color(l.who)}">${esc(M[l.who].name)}</b>${esc(l.text)}<i>${esc(l.time)}</i></div>`;
const phone = `<div class="phone" aria-hidden="true"><div class="ph-top"><span class="ph-av"><img src="img/logo.png" alt=""></span><span><b>${esc(group.info.name)}</b><small>${members.slice(0, 5).map((m) => esc(M[m.id].name.split(' ')[0])).join(', ')}…</small></span></div>
<div class="ph-body">${vrec ? `<div class="pb vb"><b style="color:${color(vid.who)}">${esc(M[vid.who].name)}</b><span class="pv"><img src="${esc(vrec.poster)}" alt="" loading="lazy"><em class="stamp-s">${esc(app.video.stamp)}</em><span class="play"></span></span>${esc(vid.text)}<i>${esc(vid.time)}</i></div>` : ''}
${pick.map(bubble).join('\n')}
<div class="pb me">${esc(site.filter.examples[2].after)}<i>${icon('ticks', 'tk')}</i></div></div>
<div class="ph-in"><span>${esc(app.composer)}</span><span class="send"></span></div></div>`;

let sealN = 0;
function seal({ top, mid, bottom }, color = '#123E66', size = 120, tilt = -8) {
  const id = 'sl' + (sealN++);
  return `<svg class="sealsvg" width="${size}" height="${size}" viewBox="0 0 200 200" style="transform:rotate(${tilt}deg)" role="img" aria-label="${esc([top, mid, bottom].join(' · '))}">
<defs><path id="${id}t" d="M 30 100 A 70 70 0 0 1 170 100"/><path id="${id}b" d="M 25 100 A 75 75 0 0 0 175 100"/></defs>
<circle cx="100" cy="100" r="95" fill="rgba(255,255,255,.55)" stroke="${color}" stroke-width="5"/><circle cx="100" cy="100" r="84" fill="none" stroke="${color}" stroke-width="1.6"/><circle cx="100" cy="100" r="50" fill="none" stroke="${color}" stroke-width="1.6"/>
<g fill="${color}" font-family="Heebo, Arial, sans-serif" font-weight="800">
<text font-size="19" letter-spacing="1"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">${esc(top)}</textPath></text>
<text font-size="17" letter-spacing="1"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${esc(bottom)}</textPath></text>
<text x="100" y="${String(mid).length > 9 ? 106 : 108}" font-size="${String(mid).length > 9 ? 15 : 20}" text-anchor="middle">${esc(mid)}</text>
<text x="38" y="106" font-size="14" text-anchor="middle">★</text><text x="162" y="106" font-size="14" text-anchor="middle">★</text></g></svg>`;
}
const SEALC = ['#123E66', '#7a2a2a', '#2a5a3a', '#4a3a7a'];
const s = site;
const html = `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>שמועס | המסנג׳ר הכשר של בני ברק</title>
<meta name="description" content="${esc(s.hero.sub)}">
<meta name="theme-color" content="#123E66">
<meta property="og:type" content="website">
<meta property="og:locale" content="he_IL">
<meta property="og:site_name" content="שמועס">
<meta property="og:title" content="שמועס | המסנג׳ר הכשר של בני ברק">
<meta property="og:description" content="${esc(s.hero.title)}">
<meta property="og:url" content="https://shlomiverse.com/shmues/">
<meta property="og:image" content="https://shlomiverse.com/shmues/img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="img/icon-192.png">
<link rel="apple-touch-icon" href="img/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@700;900&family=Heebo:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>
  /* שמועס - the company page (scripts/shmues/build.mjs writes this file - edit the copy or the builder, not here) */
  :root { --navy: #123E66; --deep: #0B2A47; --blue: #DCEBFA; --paper: #F4EFE4; --cream: #FBF8F1; --gold: #C9A227; --ink: #18222e; --mute: #5b6673; --line: rgba(18, 62, 102, .16); }
  * { box-sizing: border-box; }
  html, body { overflow-x: clip; }
  body { margin: 0; font-family: Heebo, Arial, sans-serif; color: var(--ink); background: var(--cream); line-height: 1.6; }
  a { color: inherit; }
  img { max-width: 100%; display: block; }
  h1, h2, h3 { font-family: 'Frank Ruhl Libre', serif; line-height: 1.2; margin: 0; color: var(--deep); }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 0 18px; }
  .strip { background: var(--deep); color: #e8eef5; font-size: 13.5px; text-align: center; padding: 6px 54px; position: relative; }
  .strip .bsd { position: absolute; right: 14px; top: 6px; font-family: 'Frank Ruhl Libre', serif; color: var(--gold); font-weight: 700; }
  header { background: #fff; border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 5; }
  header .wrap { display: flex; align-items: center; gap: 14px; min-height: 64px; }
  .brand { display: flex; align-items: center; gap: 8px; text-decoration: none; }
  .brand img { width: 44px; height: 44px; }
  .brand b { font-family: 'Frank Ruhl Libre', serif; font-size: 28px; color: var(--navy); font-weight: 900; letter-spacing: -.5px; }
  nav { display: flex; gap: 2px; margin-inline-start: auto; }
  nav a { text-decoration: none; padding: 8px 10px; border-radius: 8px; font-weight: 500; font-size: 15px; color: var(--mute); }
  nav a:hover { background: var(--blue); color: var(--navy); }
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 0 22px; border-radius: 999px; background: var(--navy); color: #fff; font-weight: 700; text-decoration: none; font-size: 16px; border: 0; cursor: pointer; }
  .btn:hover { background: var(--deep); }
  .btn.ghost { background: transparent; color: var(--navy); border: 2px solid var(--navy); }
  .btn.gold { background: var(--gold); color: var(--deep); }
  header .btn { min-height: 40px; padding: 0 16px; font-size: 15px; }
  @media (max-width: 760px) { nav { display: none; } header .btn { margin-inline-start: auto; } }

  .hero { background: linear-gradient(180deg, #fff 0%, var(--paper) 100%); padding: 44px 0 56px; }
  .hero .wrap { display: grid; grid-template-columns: 1.1fr .9fr; gap: 40px; align-items: center; }
  .kick { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; color: var(--navy); background: var(--blue); border-radius: 999px; padding: 4px 14px; }
  .hero h1 { font-size: clamp(34px, 5.4vw, 58px); margin: 16px 0 14px; font-weight: 900; }
  .hero p { font-size: 19px; color: var(--mute); margin: 0 0 24px; max-width: 34em; }
  .ctas { display: flex; gap: 12px; flex-wrap: wrap; }
  @media (max-width: 860px) { .hero .wrap { grid-template-columns: 1fr; } .hero { padding-top: 28px; } }

  /* the phone in the hero - the app, small */
  .phone { width: min(330px, 100%); margin: 0 auto; border-radius: 34px; background: #0e1720; padding: 10px; box-shadow: 0 30px 60px -20px rgba(11, 42, 71, .45); }
  .phone > * { border-radius: 0; }
  .ph-top { display: flex; align-items: center; gap: 10px; background: var(--navy); color: #fff; padding: 12px 12px 10px; border-radius: 26px 26px 0 0; }
  .ph-top b { display: block; font-size: 15px; } .ph-top small { display: block; font-size: 11.5px; opacity: .8; }
  .ph-av { width: 38px; height: 38px; border-radius: 50%; background: #fff; display: grid; place-items: center; flex: none; }
  .ph-av img { width: 32px; height: 32px; }
  .ph-body { background: #EFE7D8 url(img/wall.jpg) center/cover; padding: 12px 10px; display: flex; flex-direction: column; gap: 6px; min-height: 360px; }
  .pb { align-self: flex-start; max-width: 84%; background: #fff; border-radius: 10px; border-top-right-radius: 2px; padding: 5px 9px 3px; font-size: 13.5px; line-height: 1.45; box-shadow: 0 1px 1px rgba(0,0,0,.08); }
  .pb b { display: block; font-size: 12px; }
  .pb i { display: block; text-align: left; font-style: normal; font-size: 10.5px; color: #8a949e; }
  .pb.me { align-self: flex-end; background: var(--blue); border-radius: 10px; border-top-left-radius: 2px; }
  .tk { width: 15px; height: 15px; color: #3b82c4; display: inline; vertical-align: -3px; }
  .pv { position: relative; display: block; margin: 4px 0; border-radius: 7px; overflow: hidden; aspect-ratio: 9/12; width: 170px; background: #222; }
  .pv img { width: 100%; height: 100%; object-fit: cover; }
  .play { position: absolute; inset: 0; margin: auto; width: 44px; height: 44px; border-radius: 50%; background: rgba(0,0,0,.45); }
  .play::after { content: ''; position: absolute; inset: 0; margin: auto; width: 0; height: 0; border-style: solid; border-width: 9px 0 9px 15px; border-color: transparent transparent transparent #fff; transform: translateX(2px); }
  .stamp-s { position: absolute; top: 7px; left: 7px; font-style: normal; font-weight: 800; font-size: 11px; color: #fff; background: rgba(18, 62, 102, .92); border: 1.5px solid #fff; border-radius: 6px; padding: 1px 6px; transform: rotate(-4deg); }
  .ph-in { display: flex; align-items: center; gap: 8px; background: #EFE7D8; padding: 8px 10px 12px; border-radius: 0 0 26px 26px; }
  .ph-in span:first-child { flex: 1; background: #fff; border-radius: 999px; padding: 8px 14px; font-size: 13px; color: #8a949e; }
  .send { width: 38px; height: 38px; border-radius: 50%; background: var(--navy); flex: none; position: relative; }
  .send::after { content: ''; position: absolute; inset: 0; margin: auto; width: 0; height: 0; border-style: solid; border-width: 7px 12px 7px 0; border-color: transparent #fff transparent transparent; transform: translateX(-1px); }

  section { padding: 60px 0; }
  .sec-h { text-align: center; margin: 0 auto 30px; max-width: 40em; }
  .sec-h h2 { font-size: clamp(28px, 4vw, 40px); }
  .sec-h p { color: var(--mute); margin: 10px 0 0; font-size: 17px; }
  .grid { display: grid; gap: 14px; }
  .g4 { grid-template-columns: repeat(4, 1fr); }
  .g2 { grid-template-columns: repeat(2, 1fr); }
  @media (max-width: 900px) { .g4 { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 520px) { .g4, .g2 { grid-template-columns: 1fr; } }
  .card { background: #fff; border: 1px solid var(--line); border-radius: 16px; padding: 20px; }
  .card h3 { font-size: 21px; margin: 10px 0 6px; }
  .card p { margin: 0; color: var(--mute); font-size: 15.5px; }
  .ic { width: 30px; height: 30px; color: var(--navy); }
  .ways { background: #fff; }
  .ways .card { background: var(--paper); border: 0; text-align: center; }
  .ways .card .ic { margin: 0 auto; width: 36px; height: 36px; }

  .filter { background: var(--deep); color: #e8eef5; }
  .filter .sec-h h2 { color: #fff; } .filter .sec-h p { color: #b9c6d4; }
  .ex { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 10px; }
  .ex .b { background: #fff; color: var(--ink); border-radius: 12px; padding: 8px 12px; text-decoration: line-through; text-decoration-color: rgba(180, 40, 40, .6); opacity: .75; }
  .ex .a { background: var(--blue); color: var(--ink); border-radius: 12px; padding: 8px 12px; font-weight: 500; }
  .ex .a.held { background: #e9e4d6; color: #6b6150; font-style: italic; }
  .ex small { color: #b9c6d4; display: flex; gap: 6px; align-items: flex-start; font-size: 14px; }
  .ex small .ic { width: 18px; height: 18px; color: var(--gold); flex: none; margin-top: 2px; }
  .g3 { grid-template-columns: repeat(3, 1fr); }
  @media (max-width: 860px) { .g3 { grid-template-columns: 1fr; } }

  .stamp { display: grid; grid-template-columns: auto 1fr; gap: 36px; align-items: center; max-width: 900px; margin: 0 auto; }
  .stamp .pv { width: 220px; transform: rotate(2deg); box-shadow: 0 20px 40px -18px rgba(0,0,0,.5); }
  .stamp .stamp-s { font-size: 15px; padding: 3px 10px; top: 12px; left: 12px; }
  .stamp h2 { font-size: clamp(28px, 4vw, 40px); margin-bottom: 12px; }
  .stamp p { color: var(--mute); font-size: 18px; margin: 0; }
  @media (max-width: 640px) { .stamp { grid-template-columns: 1fr; text-align: center; } .stamp .pv { margin: 0 auto; } }

  .plans { background: var(--paper); }
  .plan { position: relative; background: #fff; border: 1px solid var(--line); border-radius: 18px; padding: 24px; display: flex; flex-direction: column; }
  .plan.top { border: 2px solid var(--navy); }
  .plan .badge { position: absolute; top: -12px; right: 20px; background: var(--gold); color: var(--deep); font-weight: 800; font-size: 13px; border-radius: 999px; padding: 2px 12px; }
  .plan h3 { font-size: 24px; }
  .price { font-family: 'Frank Ruhl Libre', serif; font-size: 42px; font-weight: 900; color: var(--navy); margin: 8px 0 0; line-height: 1; }
  .per { color: var(--mute); font-size: 14px; margin-bottom: 14px; }
  .plan ul { list-style: none; margin: 0 0 18px; padding: 0; display: grid; gap: 8px; }
  .plan li { display: flex; gap: 8px; font-size: 15.5px; }
  .plan li .ic { width: 20px; height: 20px; flex: none; margin-top: 3px; }
  .plan .btn { margin-top: auto; }

  .letter { max-width: 720px; margin: 0 auto; background: #fffdf7; border: 1px solid #e3d9c2; box-shadow: 0 14px 40px -24px rgba(0,0,0,.35); padding: 38px 38px 34px; position: relative; font-family: 'Frank Ruhl Libre', serif; font-size: 18px; line-height: 1.85; }
  .letter h2 { text-align: center; font-size: 28px; margin-bottom: 16px; }
  .letter .foot { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 18px; }
  .letter .sign { text-align: left; font-weight: 700; color: var(--deep); }
  .seals { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
  .seals .sealsvg { width: 78px; height: 78px; }
  .hask { background: var(--paper); }
  .hk { background: #fffdf7; border: 1px solid #e3d9c2; box-shadow: 0 10px 30px -22px rgba(0,0,0,.4); padding: 22px 22px 18px; font-family: 'Frank Ruhl Libre', serif; font-size: 16.5px; line-height: 1.8; display: flex; flex-direction: column; }
  .hk .lh { text-align: center; border-bottom: 2px double #c9b98f; padding-bottom: 8px; margin-bottom: 10px; }
  .hk .lh b { display: block; font-size: 19px; color: var(--deep); line-height: 1.3; }
  .hk .lh small { color: #8a7a57; font-family: Heebo, sans-serif; font-size: 13px; }
  .hk .bd { flex: 1; }
  .hk .ft { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; margin-top: 12px; }
  .hk .ft span { font-weight: 700; color: var(--deep); font-style: italic; }
  .hk .sealsvg { width: 86px; height: 86px; flex: none; opacity: .85; }
  .row-seals { display: flex; flex-wrap: wrap; justify-content: center; gap: 22px; margin-top: 30px; }
  .row-seals .sealsvg { width: 120px; height: 120px; }
  .seal-old { display: none; border-radius: 50%; border: 4px double var(--navy); color: var(--navy); display: grid; place-items: center; text-align: center; font-family: Heebo, sans-serif; font-weight: 800; font-size: 12.5px; line-height: 1.25; transform: rotate(-12deg); opacity: .82; padding: 14px; background: rgba(220, 235, 250, .35); }
  @media (max-width: 560px) { .letter { padding: 26px 20px; font-size: 16.5px; } .letter .foot .sealsvg { width: 96px; height: 96px; } .seals .sealsvg { width: 64px; height: 64px; } }

  .quotes blockquote { margin: 0; background: #fff; border-radius: 16px; border: 1px solid var(--line); padding: 22px; font-size: 18px; font-family: 'Frank Ruhl Libre', serif; }
  .quotes cite { display: block; margin-top: 10px; font-style: normal; font-family: Heebo, sans-serif; font-size: 14px; color: var(--mute); }

  .faq { max-width: 780px; margin: 0 auto; display: grid; gap: 10px; }
  .faq details { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 4px 18px; }
  .faq summary { cursor: pointer; font-weight: 700; padding: 14px 0; list-style: none; display: flex; justify-content: space-between; gap: 12px; font-size: 17px; }
  .faq summary::after { content: '+'; color: var(--navy); font-size: 22px; line-height: 1; }
  .faq details[open] summary::after { content: '–'; }
  .faq p { margin: 0 0 16px; color: var(--mute); }

  .join { background: var(--navy); color: #fff; text-align: center; }
  .join h2 { color: #fff; font-size: clamp(28px, 4vw, 42px); }
  .join p { color: #c9d7e6; font-size: 18px; margin: 12px auto 24px; max-width: 32em; }
  .join img { width: 84px; height: 84px; margin: 0 auto 10px; }
  footer { background: var(--deep); color: #b9c6d4; font-size: 14px; padding: 28px 0 40px; text-align: center; }
  footer b { color: #fff; }
  footer p { margin: 4px 0; }
</style>
</head>
<body>
<div class="strip"><span class="bsd">בס״ד</span>${esc(app.seal)}</div>
<header><div class="wrap">
  <a class="brand" href="/shmues/"><img src="img/logo.png" alt=""><b>שמועס</b></a>
  <nav><a href="#ways">${esc(s.ways.title)}</a><a href="#filter">המסנן</a><a href="#plans">${esc(s.plans.title)}</a><a href="#faq">${esc(s.faq.title)}</a></nav>
  <a class="btn" href="/shmues/app/">כניסה</a>
</div></header>

<main>
<section class="hero"><div class="wrap">
  <div>
    <span class="kick">${esc(s.hero.kicker)}</span>
    <h1>${esc(s.hero.title)}</h1>
    <p>${esc(s.hero.sub)}</p>
    <div class="ctas"><a class="btn" href="/shmues/app/" data-t="hero">${esc(s.hero.cta)}</a><a class="btn ghost" href="#plans">${esc(s.hero.cta2)}</a></div>
    <div class="seals">${hask.seals.map((x, i) => seal(x, SEALC[i], 78, [-8, 5, -4, 7][i])).join('')}</div>
  </div>
  ${phone}
</div></section>

<section class="ways" id="ways"><div class="wrap">
  <div class="sec-h"><h2>${esc(s.ways.title)}</h2></div>
  <div class="grid g4">${s.ways.items.map((w, i) => `<div class="card">${icon(wayIcons[i])}<h3>${esc(w.t)}</h3><p>${esc(w.d)}</p></div>`).join('')}</div>
</div></section>

<section><div class="wrap">
  <div class="sec-h"><h2>${esc(s.features.title)}</h2></div>
  <div class="grid g4">${s.features.items.map((f, i) => `<div class="card">${icon(featIcons[i] || 'check')}<h3>${esc(f.t)}</h3><p>${esc(f.d)}</p></div>`).join('')}</div>
</div></section>

<section class="filter" id="filter"><div class="wrap">
  <div class="sec-h"><h2>${esc(s.filter.title)}</h2><p>${esc(s.filter.d)}</p></div>
  <div class="grid g3">${s.filter.examples.map((e) => { const held = !e.after || /עוכבה/.test(e.after); return `<div class="ex"><span class="b">${esc(e.before)}</span><span class="a${held ? ' held' : ''}">${esc(e.after)}</span><small>${icon('filter')}${esc(e.note)}</small></div>`; }).join('')}</div>
</div></section>

<section><div class="wrap"><div class="stamp">
  ${vrec ? `<span class="pv"><img src="${esc(vrec.poster)}" alt="" loading="lazy"><em class="stamp-s">${esc(app.video.stamp)}</em><span class="play"></span></span>` : ''}
  <div><h2>${esc(s.stamp.title)}</h2><p>${esc(s.stamp.d)}</p></div>
</div></div></section>

<section class="plans" id="plans"><div class="wrap">
  <div class="sec-h"><h2>${esc(s.plans.title)}</h2></div>
  <div class="grid g3">${s.plans.items.map((p, i) => `<div class="plan${i === 0 ? ' top' : ''}">${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}<h3>${esc(p.name)}</h3><div class="price">${esc(p.price)}</div><div class="per">${esc(p.per)}</div><ul>${p.points.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul><a class="btn${i === 0 ? '' : ' ghost'}" href="/shmues/app/" data-t="plan-${i}">${i === 0 ? esc(s.join.cta) : 'הצטרפות'}</a></div>`).join('')}</div>
</div></section>

<section><div class="wrap">
  <div class="letter"><h2>${esc(s.letter.title)}</h2>${br(s.letter.body)}<div class="foot">${seal(hask.seals[0], SEALC[0], 120, -10)}<div class="sign">${br(s.letter.sign)}</div></div></div>
</div></section>

<section class="hask" id="haskamot"><div class="wrap">
  <div class="sec-h"><h2>${esc(hask.haskamot.title)}</h2><p>${esc(hask.haskamot.sub)}</p></div>
  <div class="grid g3">${hask.haskamot.items.map((h, i) => { const nm = h.sign.split(',').pop().trim(); const ye = h.head.split(',').pop().trim(); return `<div class="hk"><div class="lh"><b>${esc(h.head)}</b><small>${esc(h.place)}</small></div><div class="bd">${br(h.body)}</div><div class="ft"><span>${esc(h.sign)}</span>${seal({ top: 'הרב ' + nm, mid: 'בס״ד', bottom: ye }, SEALC[(i + 1) % 4], 86, 8 - i * 7)}</div></div>`; }).join('')}</div>
  <div class="row-seals">${hask.seals.map((x, i) => seal(x, SEALC[i], 120, [-8, 5, -4, 7][i])).join('')}</div>
</div></section>

<section class="quotes"><div class="wrap">
  <div class="sec-h"><h2>${esc(s.quotes.title)}</h2></div>
  <div class="grid g3">${s.quotes.items.map((q) => `<blockquote>״${esc(q.q)}״<cite>${esc(q.who)}</cite></blockquote>`).join('')}</div>
</div></section>

<section id="faq" style="padding-top:0"><div class="wrap">
  <div class="sec-h"><h2>${esc(s.faq.title)}</h2></div>
  <div class="faq">${s.faq.items.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
</div></section>

<section class="join"><div class="wrap">
  <img src="img/logo.png" alt="">
  <h2>${esc(s.join.title)}</h2><p>${esc(s.join.d)}</p>
  <a class="btn gold" href="/shmues/app/" data-t="join">${esc(s.join.cta)}</a>
</div></section>
</main>

<footer><div class="wrap">
  <p><b>${esc(s.footer.line)}</b></p><p>${esc(s.footer.address)}</p><p>${esc(s.footer.hours)}</p>
</div></footer>
<script>document.addEventListener('click', function (e) { var a = e.target.closest('[data-t]'); if (a && window.track) try { window.track('shmues_cta', a.getAttribute('data-t')); } catch (x) {} });</script>
<script src="/t.js" data-site="shmues" defer></script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'public', 'shmues', 'index.html'), html);

// the app's data (public/shmues/app/data.js): the members, the group's history, the videos, the words
// the app's group starts empty (his call 2026-12-10) - group.lines feed only the phone in the company page's hero
const data = { members: Object.values(M), group: group.info, lines: [], videos, app,
  dms: ['hani', 'avraham-moshe', 'shindy', 'perel', 'yitzchak', 'shterni'] };
fs.writeFileSync(path.join(ROOT, 'public', 'shmues', 'app', 'data.js'), `// written by scripts/shmues/build.mjs - edit scripts/shmues/copy/*.json\nwindow.SHMUES = ${JSON.stringify(data)};\n`);
console.log('built public/shmues/index.html + app/data.js');
