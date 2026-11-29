"""The end prospectus of zugiyut-2 (Shlomi 2026-11-30: "עם פרוספקט לאפליקציה שלה בסוף הסרטון"; round 2, the same day: the first one had a giant
phone and a huge hand - "תיצור חדש זה מעוות"). H.png = a natural photo, true proportions (q.txt -> F.png, q2.txt -> H.png). Here: the real vision
board on the phone's screen, the words in HTML -> end.html (shot at 1080x1920 = end-app.jpg)"""
import cv2, numpy as np
from PIL import Image
DY = 74
a = cv2.resize(cv2.imread('H.png'), (2160, 3840), interpolation=cv2.INTER_CUBIC); b, g, r = [a[..., i].astype(int) for i in range(3)]
m = ((g > 150) & (r < 110) & (b < 110)).astype('uint8'); c = max(cv2.findContours(m, 0, 2)[0], key=cv2.contourArea)
box = cv2.boxPoints(cv2.minAreaRect(c)); s_ = box.sum(1); d_ = np.diff(box, axis=1)[:, 0]; q = np.array([box[s_.argmin()], box[d_.argmin()], box[s_.argmax()], box[d_.argmax()]], 'f4')
wq, hq = np.linalg.norm(q[1]-q[0]), np.linalg.norm(q[3]-q[0]); print('screen', q.tolist(), wq/hq)
s = cv2.cvtColor(np.array(Image.open('../posters/sc-vis.png').convert('RGB')), cv2.COLOR_RGB2BGR); h, w = s.shape[:2]; print('shot', w/h)
f = cv2.resize(s, (int(wq*1.5), int(hq*1.5)), interpolation=cv2.INTER_AREA); h, w = f.shape[:2]
M = cv2.getPerspectiveTransform(np.array([[0, 0], [w, 0], [w, h], [0, h]], 'f4'), q); L = cv2.warpPerspective(f, M, (2160, 3840), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
e = ((g > r*1.12) & (g > b*1.12) & (g > 45)).astype('uint8')*255; z = np.zeros_like(e); x, y, ww, hh = cv2.boundingRect(c); p = 16; z[y-p:y+hh+p, x-p:x+ww+p] = e[y-p:y+hh+p, x-p:x+ww+p]
k = cv2.GaussianBlur(cv2.dilate(z, np.ones((5, 5))), (0, 0), 1.2)[..., None]/255.; o = (a*(1-k)+L*k).astype('uint8'); o = cv2.resize(o, (1080, 1920), interpolation=cv2.INTER_AREA)
t = cv2.resize(o[:8], (1080, DY)); o = np.vstack([t, o])[:1920]; cv2.imwrite('base.png', o)
ic = Image.open('icons.png').convert('RGBA'); A = np.array(ic); al = A[..., 3]; print('alpha', al[250, 200], al[40, 250], al[500, 10], al[230, 590])
A[..., 3] = np.clip((al.astype(int)-200)*255//50, 0, 255).astype('uint8'); Image.fromarray(A).save('ic-cut.png')
cell = lambda i, t, d: f'<div class=c><i style="background-position:{-i*92}px 0"></i><div><b>{t}</b><p>{d}</p></div></div>'
open('end.html', 'w', encoding='utf8').write('''<!doctype html><meta charset=utf-8><link href="https://fonts.googleapis.com/css2?family=Suez+One&family=Heebo:wght@500;600&display=block" rel=stylesheet><style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;position:relative;overflow:hidden;font-family:'Suez One'}
img{position:absolute}.x{position:absolute;left:0;right:0;text-align:center;direction:rtl;color:#fff3ea;text-shadow:0 3px 14px #4a0f1ecc;line-height:1.16}
.sh{position:absolute;inset:0;background:linear-gradient(#5b0a1acc 0,#5b0a1a55 24%,#5b0a1a00 32% 50%,#4a0a1ae6 68%,#4a0a1a 73%,#3a0612 100%)}
.p{position:absolute;left:60px;top:1030px;width:960px;height:352px;background:url(/C:/workspace/BoostMind/public/noya-games/not-precise/assets/panel-plain.webp) center/100% 100%;filter:drop-shadow(0 16px 30px #2a0812aa);direction:rtl;padding:30px 46px 26px;display:grid;grid-template:1fr 1fr/1fr 1fr;gap:4px 18px}
.c{display:flex;align-items:center;gap:10px}.c i{width:92px;height:92px;flex:none;background:url(ic-cut.png) 0 0/368px 123px}.c b{display:block;font-weight:400;font-size:47px;line-height:1.05;white-space:nowrap;color:#6d1029}.c p{font:600 29px/1.15 Heebo;color:#4a1425;margin-top:6px;white-space:nowrap}
.pill{position:absolute;left:150px;width:780px;top:1404px;height:104px;border-radius:99px;background:linear-gradient(#f8e0a6,#dba845 60%,#c4902f);color:#4a1425;font:600 60px/100px Heebo;text-align:center;box-shadow:0 10px 26px #2a0812aa}</style>
<img src=base.png style="left:0;top:0"><div class=sh></div>
<div class=x style="top:128px;font-size:50px;color:#ffe2a6">האפליקציה של נויה שנקר</div><img src=../posters/logo.png style="left:410px;top:182px;width:260px;filter:drop-shadow(0 8px 16px #3d0f1eaa)">
<div class=x style="top:388px;font-size:58px">לפני שאת בוחרת מה את רוצה,<br>תבדקי מי בתוכך רוצה את זה.</div>
<div class=p>'''+cell(0, 'הוויז׳ן שלי', 'לוח ויז׳ן, ונויה במרכז.')+cell(1, 'התובנה היומית', 'תובנה של נויה בכל יום.')+cell(2, 'זה מדויק לי', 'המשחק. כל שורה, תובנה.')+cell(3, 'הפרקים', 'הפודקאסט הנויה, במלואו.')+'''</div><div class=pill>shlomiverse.com/hanoya</div>''')
