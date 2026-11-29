"""The end prospectus of zugiyut-2 (Shlomi 2026-11-30: "עם פרוספקט לאפליקציה שלה בסוף הסרטון"). GPT Image: p.txt -> A.png, p2.txt -> D.png,
wide.py + p3.txt -> D-wide.png (room around it, everything inside the phones' safe zone). Here: D's own pixels back in the middle,
the real vision board on the phone, the app's line above the logo -> end-app.jpg 1080x1920"""
from PIL import Image, ImageFilter
import numpy as np, subprocess, os
S, X, Y, k = .875, 64, 121, 3
wd = Image.open('D-wide.png').convert('RGB'); d = Image.open('D.png').convert('RGB'); w, h = round(1024*S), round(1824*S); s0 = d.resize((w, h), Image.LANCZOS)
A0 = np.array(s0).astype(int)[60:-60, 60:-60]
best = min(((np.abs(np.array(wd.crop((X+dx, Y+dy, X+dx+w, Y+dy+h))).astype(int)[60:-60, 60:-60]-A0).mean(), dx, dy) for dx in range(-4, 5, 1) for dy in range(-4, 5, 1))); print('align', best)
X += best[1]; Y += best[2]
wc = wd.crop((X, Y, X+w, Y+h)); lo = lambda im: np.stack([np.array(c.filter(ImageFilter.GaussianBlur(60))).astype(float) for c in Image.merge('RGB', im.split()).convert('RGB').split()], -1)
s0 = Image.fromarray(np.clip(np.array(s0)+lo(wc)-lo(s0), 0, 255).astype('uint8'))   # D's detail in D-wide's light - no edge shows
fm = Image.new('L', (w, h), 0); fm.paste(255, (26, 26, w-26, h-26)); fm = fm.filter(ImageFilter.GaussianBlur(12)); a = wd.copy(); a.paste(s0, (X, Y), fm)
n = np.array(a).astype(int); r, g, b = n[..., 0], n[..., 1], n[..., 2]
m = (g > 150) & (r < 110) & (b < 110); ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
e = (g > r*1.15) & (g > b*1.15) & (g > 45); q = np.zeros_like(e); q[y0-4:y1+4, x0-4:x1+4] = e[y0-4:y1+4, x0-4:x1+4]
s = Image.open('../posters/sc-vis.png').convert('RGB')
A = a.resize((a.width*k, a.height*k), Image.LANCZOS); M = Image.fromarray((q*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).resize(A.size, Image.LANCZOS)
L = Image.new('RGB', A.size, (90, 10, 26)); L.paste(s.resize(((x1-x0+2)*k, (y1-y0+2)*k), Image.LANCZOS), ((x0-1)*k, (y0-1)*k)); A.paste(L, (0, 0), M)
A.resize((1080, 1920), Image.LANCZOS).save('base.png')
open('end.html', 'w', encoding='utf8').write('''<!doctype html><meta charset=utf-8><link href="https://fonts.googleapis.com/css2?family=Suez+One&display=block" rel=stylesheet><style>*{margin:0}body{width:1080px;height:1920px;position:relative;overflow:hidden}img{position:absolute;left:0;top:0}div{position:absolute;left:0;right:0;top:205px;text-align:center;direction:rtl;font:62px 'Suez One';color:#ffe2a6;text-shadow:0 4px 16px #2a0812cc}</style><img src=base.png><div>האפליקציה של נויה שנקר</div>''')
