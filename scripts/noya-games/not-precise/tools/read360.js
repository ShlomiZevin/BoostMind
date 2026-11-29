
// node read360.js : the letter limits per run (320 / 360 px) in each candidate font, and a picture at 360.
const path = require('path'), os = require('os');
const { chromium } = require(path.join(os.homedir(), 'plaxzy-creator/node_modules/playwright-core'));
const url = 'file:///' + path.join(__dirname, 'read360.html').split(path.sep).join('/');
// real Hebrew phrases of every length, to wrap like the game does (up to 2 lines in a cell-high run, 14 px at least)
const WORDS = 'מי אני כשאני כבר בתוך הרגע שאני רואה לבין הזמן שאני נוכחת בו השכנה שאלה אותי במעלית איזו קומה ואמרתי לה תודה יום טוב מישהי בתור מה השעה עשר וחצי לא תודה רק מסתכלת'.split(' ');
(async () => { const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const f of ['Gveret Levin', 'Playpen Sans Hebrew']) {
  const p = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
  await p.goto(url + '?f=' + encodeURIComponent(f)); await p.evaluate(f => document.fonts.load(`600 20px "${f}"`, 'שלום'), f); await p.waitForTimeout(800); await p.reload(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200);
  console.log(f, 'loaded:', await p.evaluate(f => [...document.fonts].some(x => x.family.includes(f) && x.status === 'loaded'), f));
  await p.screenshot({ path: path.join(__dirname, '../shots/read360-' + f.split(' ')[0] + '.png') });
  // letters (spaces counted) that fit in at most TWO lines, 6 px of torn edge each side: every 1-6 word window of real text
  for (const vw of [320, 360]) console.log('  ', vw, await p.evaluate(({ f, vw }) => { const C = Math.floor((vw - 12) / 6); const T = ('השכנה שאלה אותי במעלית איזו קומה ואני חושבת שהיא לא באמת שאלה לאן אני עולה היא שאלה אם אני יודעת לתת כיוון בלי לספר את כל הדרך על דלת החנות היה שלט פתוח ועמדתי מולו ואמרתי רגע לא מספיק להיות פתוחה למפגש השאלה היא מי אני כשאני כבר בתוכו נכנסתי והמוכר שאל אם אפשר לעזור אני רק מסתכלת בתור מישהי שאלה אותי מה השעה והבנתי שיש הבדל בין הזמן שאני רואה לבין הזמן שאני נוכחת בו שרוב הנשים בכלל לא יודעות שאלה שני זמנים השכנה עמדה ליד תיבות הדואר ולא אמרה כלום ויש שקט שהוא היעדר של שיחה ויש שקט שאני מנחה היא הוציאה מכתב סגרה את התיבה ועלתה במדרגות').split(' ');
    return 'cell ' + C + ' | ' + [14, 15, 16].flatMap(px => [1, 2, 3, 4].map(run => { const d = document.createElement('b'); d.style.cssText = `position:absolute;display:block;box-sizing:border-box;width:${run * C}px;padding:0 6px;font:600 ${px}px/1.1 '${f}'`; document.body.append(d); const by = {};
      for (let i = 0; i < T.length; i++) for (let k = 1; k <= 12 && i + k <= T.length; k++) { const t = T.slice(i, i + k).join(' '); d.textContent = t; const c = by[t.length] = by[t.length] || [0, 0]; c[1]++; if (d.scrollWidth <= d.clientWidth && d.offsetHeight <= Math.ceil(px * 2.2) + 1) c[0]++; }
      d.remove(); let safe = 0; for (const n of Object.keys(by).map(Number).sort((a, b) => a - b)) { if (by[n][0] / by[n][1] >= .95) safe = n; else break; } return `${px}px run${run} ${safe}`; })).join(' | '); }, { f, vw }));
} await b.close(); })();
