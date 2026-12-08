// Phone-size screenshots of public/aidentity/ (390 / 360 wide), opened from the file - for the lead's pixel check.
import puppeteer from 'file:///C:/workspace/BoostMind/zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import fs from 'node:fs';
const out = 'C:/workspace/BoostMind/scripts/aidentity/shots/';
fs.mkdirSync(out, { recursive: true });
const url = process.argv[2] || 'file:///C:/workspace/BoostMind/public/aidentity/index.html';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--allow-file-access-from-files'] });
for (const w of [390, 360]) {
  const p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.setViewport({ width: w, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ck-seen', '1'); } catch (_) {} });
  await p.goto(url, { waitUntil: 'load' });
  await wait(2400); await p.screenshot({ path: `${out}${w}-0boot.png` });
  await p.click('#aiEnter'); await wait(1200); await p.screenshot({ path: `${out}${w}-1hero.png` });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  await p.evaluate(() => document.getElementById('aiMan').scrollIntoView()); await wait(1800); await p.screenshot({ path: `${out}${w}-2man.png` });
  await p.evaluate(() => scrollBy(0, 700)); await wait(1800); await p.screenshot({ path: `${out}${w}-3man2.png` });
  await p.evaluate(() => document.getElementById('quiz').scrollIntoView()); await wait(600); await p.screenshot({ path: `${out}${w}-4quiz.png` });
  await p.click('#aiQGo'); await wait(500); await p.screenshot({ path: `${out}${w}-5q1.png` });
  for (let i = 0; i < 5; i++) { await p.evaluate(() => document.querySelector('.ai-ans button[data-s="2"]').click()); await wait(700); }
  await wait(2800); await p.evaluate(() => document.getElementById('quiz').scrollIntoView()); await p.screenshot({ path: `${out}${w}-6res.png` });
  await p.type('#aiCName', 'בוט קוד מאשדוד'); await p.click('#aiMake'); await wait(1500);
  await p.evaluate(() => document.getElementById('aiQCard').scrollIntoView({ block: 'center' })); await wait(400); await p.screenshot({ path: `${out}${w}-7card.png` });
  await p.evaluate(() => document.getElementById('join').scrollIntoView()); await wait(900); await p.screenshot({ path: `${out}${w}-8join.png` });
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await wait(900); await p.screenshot({ path: `${out}${w}-9foot.png` });
  console.log(w, 'scrollWidth', sw, 'errors', JSON.stringify(errs));
  await p.close();
}
await b.close();
