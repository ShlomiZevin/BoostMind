// The game card on /aidentity/ (shown with ?preview until the launch) at 390 wide.
import puppeteer from 'file:///C:/workspace/BoostMind/zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--allow-file-access-from-files'] });
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto(process.argv[2] || 'file:///C:/workspace/BoostMind/public/aidentity/index.html?preview', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 2500)); await p.click('#aiEnter'); await new Promise((r) => setTimeout(r, 900));
console.log(await p.evaluate(() => [document.getElementById('aiGame').hidden, location.search])); await p.evaluate(() => document.getElementById('aiGame').scrollIntoView()); await new Promise((r) => setTimeout(r, 1500));
await p.screenshot({ path: 'C:/workspace/BoostMind/scripts/aidentity/shots/game.png' }); await b.close();
