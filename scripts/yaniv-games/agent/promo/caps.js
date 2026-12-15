// the launch video's designed texts (transparent PNGs, the game's look): numbered captions + the title card's lines -> video/cap-*.png
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const fs = require('fs');
const D = __dirname.replace(/\\/g, '/');
const CAPS = [
  ['cap-1', '<span class="n">1</span><span>יניב שולח הודעה קולית</span>'],
  ['cap-2', '<span class="n">2</span><span>כל משפט לבעל המקצוע הנכון</span>'],
  ['cap-3', '<span class="n">3</span><span>טעית? יניב צוחק עליך</span>'],
  ['new', '<span class="pill">משחק חדש עם יניב</span>'],
  ['funded', '<span class="part big"><span>במימון מידרג</span><img src="ref-midrag.png"></span>'],
  ['hook', '<div class="hk"><div class="stamp">משחק חדש!</div><div class="sub">יניב שלח לך הודעה קולית</div></div>'],
  ['newgame', '<div class="hk"><div class="stamp">משחק חדש!</div></div>'],
  ['hookline', '<div class="hl">למה העליתם אותי<br>לשיחה?</div>'],
  ['partner', '<span class="part"><span>בשיתוף מידרג</span><img src="ref-midrag.png"></span>'],
];
const page = (inner) => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@700;900&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
html,body{background:transparent}
body{width:1000px;height:100vh;display:flex;align-items:center;justify-content:center;font-family:Rubik,sans-serif}
.c{display:flex;align-items:center;gap:22px;background:#fff;color:#123a63;font-weight:900;font-size:52px;padding:18px 34px 22px 26px;border-radius:30px;
   border:6px solid #bd1753;box-shadow:0 0 0 4px #fff,0 0 34px #ff2d7a99,0 10px 24px #0009;white-space:nowrap}
.n{display:inline-flex;align-items:center;justify-content:center;width:74px;height:74px;border-radius:50%;background:#bd1753;color:#fff;font-size:48px;flex:none}
.pill{background:#fff;color:#bd1753;font-weight:900;font-size:54px;padding:10px 40px 14px;border-radius:44px;box-shadow:0 0 30px #ff2d7a88,0 8px 20px #0009;white-space:nowrap}
.part{display:flex;align-items:center;gap:16px;color:#fff;font-weight:700;font-size:44px;text-shadow:0 2px 10px #000}
.part.big{font-size:56px;font-weight:900}.part.big img{width:96px;height:96px}
.hk{display:flex;flex-direction:column;align-items:center;gap:18px}
.stamp{font-weight:900;font-size:118px;color:#fff;background:#bd1753;padding:4px 44px 16px;border-radius:34px;transform:rotate(-4deg);
  border:8px solid #fff;box-shadow:0 0 50px #ff2d7acc,0 14px 30px #000a;letter-spacing:-.02em}
.sub{font-weight:900;font-size:50px;color:#123a63;background:#fff;padding:8px 32px 12px;border-radius:24px;box-shadow:0 8px 22px #0009}
.hl{font-weight:900;font-size:104px;line-height:1.08;text-align:center;color:#fff;-webkit-text-stroke:0;
  text-shadow:0 0 0 #bd1753,4px 4px 0 #bd1753,-4px 4px 0 #bd1753,4px -4px 0 #bd1753,-4px -4px 0 #bd1753,0 6px 0 #bd1753,0 -6px 0 #bd1753,6px 0 0 #bd1753,-6px 0 0 #bd1753,0 14px 0 #5a0a28,0 0 40px #ff2d7a,0 18px 30px #000c}
.part img{width:72px;height:72px;border-radius:14px;box-shadow:0 4px 14px #0008}
</style></head><body>${inner}</body></html>`;
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  for (const [n, inner] of CAPS) {
    const p = await b.newPage({ viewport: { width: 1000, height: ({hook: 420, hookline: 330, newgame: 260})[n] || 200 } });
    const wrapped = n.startsWith('cap') ? `<div class="c">${inner}</div>` : inner;
    fs.writeFileSync(D + '/caps.html', page(wrapped));
    await p.goto('file:///' + D + '/caps.html'); await p.waitForTimeout(900);
    await p.screenshot({ path: `${D}/video/${n}.png`, omitBackground: true }); await p.close();
  }
  await b.close();
})();
