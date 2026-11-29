"""The end poster of zugiyut-2, all GPT Image (his word 2026-11-30, round 3: "הכל עם gpt models flare sunburst"): gpt/p5.txt -> gpt/5-sunburst.png (sunburst), gpt/wide.txt -> gpt/5-wide.png
(the marble continued around it, so nothing is under the phones' buttons). Here only: the sharp original pixels of the middle back, scaled to 1080x1920 -> end-app.jpg"""
from PIL import Image, ImageFilter
import numpy as np
S = .8; d = Image.open('gpt/5-sunburst.png').convert('RGB'); w, h = round(1024*S), round(1824*S); X, Y = (1024-w)//2, 118
s = d.resize((w, h), Image.LANCZOS); W = Image.open('gpt/5-wide.png').convert('RGB'); B = np.array(s).astype(int)[60:-60, 60:560]
e, dx, dy = min((np.abs(np.array(W.crop((X+i, Y+j, X+i+w, Y+j+h))).astype(int)[60:-60, 60:560]-B).mean(), i, j) for i in range(-6, 7) for j in range(-6, 7)); print('align', e, dx, dy); X += dx; Y += dy
lo = lambda im: np.stack([np.array(c.filter(ImageFilter.GaussianBlur(50))).astype(float) for c in im.split()], -1)
s = Image.fromarray(np.clip(np.array(s)+lo(W.crop((X, Y, X+w, Y+h)))-lo(s), 0, 255).astype('uint8'))
m = Image.new('L', (w, h), 0); m.paste(255, (60, 10, 612, h-60)); m.paste(255, (60, h-190, 760, h-60)); m = m.filter(ImageFilter.GaussianBlur(5)); W.paste(s, (X, Y), m)
o = W.resize((1080, 1924), Image.LANCZOS); f = Image.new('RGB', (1080, 1920)); f.paste(o, (0, -44)); t = o.crop((0, 1884, 1080, 1924)).transpose(Image.FLIP_TOP_BOTTOM); f.paste(t, (0, 1880)); f.save('end-app.jpg', quality=95)
