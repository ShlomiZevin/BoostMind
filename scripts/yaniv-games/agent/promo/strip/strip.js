// the home's thin strip for the game (ads record "yaniv-agent-game", look "strip"): wide 2184x320 + card 1280x200, like the Syncs strip
const { chromium } = require(process.env.HOME + '/plaxzy-creator/node_modules/playwright-core');
const D = __dirname.replace(/\\/g, '/');
const page = (W, H) => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@500;700;900&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
html,body{overflow:clip}
body{width:${W}px;height:${H}px;font-family:Rubik,sans-serif;contain:paint;position:relative;
 background:radial-gradient(120% 160% at 85% 50%,#5a0f30 0%,#2a0818 45%,#14050c 100%)}
.face{position:absolute;right:${H * 0.12}px;top:${H * 0.1}px;width:${H * 0.8}px;height:${H * 0.8}px;border-radius:${H * 0.18}px;overflow:hidden;
 box-shadow:0 0 0 ${H * 0.02}px #fff,0 ${H * 0.04}px ${H * 0.12}px #000a}
.face img{width:100%;height:100%;object-fit:cover}
.txt{position:absolute;right:${H * 1.08}px;top:50%;transform:translateY(-50%);color:#fff;white-space:nowrap}
.k{font-size:${H * 0.15}px;font-weight:700;color:#ffb3cf;display:flex;align-items:center;gap:${H * 0.05}px}
.k img{height:${H * 0.14}px;filter:brightness(0) invert(1)}
.t{font-size:${H * 0.3}px;font-weight:900;line-height:1.1;margin-top:${H * 0.02}px}
.btn{position:absolute;left:${H * 0.12}px;top:50%;transform:translateY(-50%);background:linear-gradient(#e02a6c,#bd1753);color:#fff;font-weight:900;
 font-size:${H * 0.2}px;padding:${H * 0.1}px ${H * 0.3}px;border-radius:${H}px;box-shadow:0 0 ${H * 0.12}px #e02a6c88}
.bar{position:absolute;left:0;right:0;bottom:0;height:${H * 0.03}px;background:linear-gradient(90deg,transparent,#e02a6c,transparent)}
</style></head><body>
<div class="face" style="background:url(data:image/png;base64,${require("fs").readFileSync(D + "/face.png").toString("base64")}) center/cover"></div>
<div class="txt"><div class="k">משחק חדש עם יניב · במימון מידרג</div><div class="t">הסוכן מבין לבד</div></div>
<div class="btn">לשחק</div><div class="bar"></div>
</body></html>`;
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  for (const [name, W, H] of [['wide', 2184, 320], ['card', 1280, 200]]) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.setContent(page(W, H), { waitUntil: 'networkidle' });
    await p.screenshot({ path: `${D}/${name}.jpg`, type: 'jpeg', quality: 90 });
  }
  await b.close();
})();
