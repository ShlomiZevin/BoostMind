"""The end prospectus of zugiyut-2, all GPT Image (Shlomi 2026-11-30: the whole prospectus by the models - "ג'יפיטי מעולה בטיפוגרפיה ודברים מורכבים"). full/d.txt -> d2.png (the page),
note.txt -> n-sunburst.png (his whole daily insight on the note), wide.txt -> w-*.png (the velvet continued, so the phones' buttons cover nothing).
Here only: the page's sharp pixels back on the widened picture -> end-app.jpg 1080x1920"""
import sys; from PIL import Image, ImageFilter; import numpy as np
S = .84; d = Image.open('full/page.png').convert('RGB'); w, h = round(1088*S), round(1920*S); X, Y = (1088-w)//2, 78
s = d.resize((w, h), Image.LANCZOS); W = Image.open('full/w-%s.png' % (sys.argv[1] if len(sys.argv) > 1 else 'flare')).convert('RGB'); B = np.array(s).astype(int)[60:-260, 40:-40]
e, dx, dy = min((np.abs(np.array(W.crop((X+i, Y+j, X+i+w, Y+j+h))).astype(int)[60:-260, 40:-40]-B).mean(), i, j) for i in range(-6, 7) for j in range(-6, 7)); print('align', e, dx, dy); X += dx; Y += dy
lo = lambda im: np.stack([np.array(c.filter(ImageFilter.GaussianBlur(50))).astype(float) for c in im.split()], -1)
s = Image.fromarray(np.clip(np.array(s)+lo(W.crop((X, Y, X+w, Y+h)))-lo(s), 0, 255).astype('uint8'))
m = Image.new('L', (w, h), 0); m.paste(255, (22, 92, w-22, h-118)); m.paste(255, (150, 24, 420, 120)); W.paste(s, (X, Y), m.filter(ImageFilter.GaussianBlur(4)))
o = W.crop((4, 0, 1084, 1920)); f = Image.new('RGB', (1080, 1920)); f.paste(o, (0, -40)); f.paste(o.crop((0, 1880, 1080, 1920)).transpose(Image.FLIP_TOP_BOTTOM), (0, 1880)); f.save('keep/sheet-four-panels.jpg', quality=95)
