// the launch video's end card: story 1's art, the site address where the link box was, the brand row -> video/endcard.jpg
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const fs = require('fs');
const D = __dirname.replace(/\\/g, '/');
const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@500;700;900&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
html,body{overflow:clip}
body{width:1080px;height:1920px;font-family:Rubik,sans-serif;background:#1a0712;position:relative;contain:paint}
.art{position:absolute;left:0;top:0;width:1080px;height:1920px}
.tab{position:absolute;top:566px;left:50%;transform:translateX(-50%);background:#fff;color:#bd1753;font-weight:900;font-size:36px;padding:6px 26px 8px;border-radius:30px;box-shadow:0 6px 18px #0008;white-space:nowrap}
.url{position:absolute;top:1356px;left:50%;transform:translateX(-50%);background:#ff6a1f;color:#fff;font-weight:900;font-size:50px;padding:14px 46px 18px;border-radius:50px;box-shadow:0 8px 24px #0009;direction:ltr;white-space:nowrap}
.brand{position:absolute;top:1480px;left:0;right:0;display:flex;justify-content:center;align-items:center;gap:22px;color:#fff}
.vx{display:flex;align-items:center;gap:10px}
.vx img{width:46px;height:46px;filter:drop-shadow(0 0 10px #ff6a1f66)}
.wm{font-weight:900;font-size:34px;letter-spacing:-.02em}.wm b{color:#ff6a1f;font-weight:900}
.sep{width:2px;height:36px;background:#ffffff55}
.md{display:flex;align-items:center;gap:10px;font-weight:700;font-size:28px}
.md img{width:44px;height:44px;border-radius:9px}
</style></head><body>
<img class="art" src="s1-art.png">
<div class="tab">משחק חדש עם יניב</div>
<div class="url">shlomiverse.com</div>
<div class="brand"><div class="vx"><img src="logo.png"><span class="wm">שלומי<b>וורס</b></span></div><div class="sep"></div><div class="md"><span>בשיתוף מידרג</span><img src="ref-midrag.png"></div></div>
</body></html>`;
(async () => {
  fs.writeFileSync(D + '/endcard.html', html);
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file:///' + D + '/endcard.html'); await p.waitForTimeout(1200);
  await p.screenshot({ path: D + '/video/endcard.jpg', type: 'jpeg', quality: 92 });
  await b.close();
})();
