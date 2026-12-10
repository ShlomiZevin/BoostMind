// the stamp "נבדק ✓ שמועס" as a transparent PNG (for Hani's story videos in the Studio) - node scripts/shmues/stamp.mjs <out.png>
import puppeteer from '../../zoomcut/render/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 900, height: 300, deviceScaleFactor: 2 });
await p.goto(pathToFileURL(path.join(DIR, 'stamp.html')).href, { waitUntil: 'networkidle0' }); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: process.argv[2], omitBackground: true }); await b.close(); console.log('saved', process.argv[2]);
