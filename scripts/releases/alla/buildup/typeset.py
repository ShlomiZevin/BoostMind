"""The words of the build-up posters set by hand (the image model kept misspelling her name): the model's words are painted
out with the panel's own colour, row by row, and the exact words are set in Frank Ruhl Libre, inside the safe band
(y 250-1500 of 1920 = 200-1200 of 1536).   python typeset.py <folder with A-final.png / C-final.png>"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]
INK = (122, 28, 30)
def font(size, w=800, name='FrankRuhlLibre.ttf'):
    f = ImageFont.truetype(os.path.join(HERE, name), size)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
def rtl(s):    # no RTL shaping here: reverse a Hebrew line, keep Latin / digit runs in their order
    import re
    parts = re.split(r'([A-Za-z0-9./:]+(?:[ .][A-Za-z0-9./]+)*)', s)
    return ''.join(p if re.fullmatch(r'[A-Za-z0-9./:]+(?:[ .][A-Za-z0-9./]+)*', p or 'x') and p else p[::-1] for p in reversed(parts))
def clean(im, x0, y0, x1, y1):
    a = np.asarray(im).astype(float)
    for y in range(y0, y1):
        row = a[y, x0:x1]; light = row[row.sum(1) > 600]
        c = np.median(light, 0) if len(light) > 20 else a[y, x0]
        a[y, x0:x1] = c
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def line(d, W, y, s, f, fill=INK):
    t = rtl(s); w = d.textlength(t, font=f); d.text(((W - w) / 2, y), t, font=f, fill=fill)
    return y + f.size
POSTERS = {   # (text, size, weight, gap after); the panel is cleaned edge to edge so none of the model's letters stay
 'A': dict(box=(0, 808, 864, 1214), lines=[('קונצרט תלמידים', 86, 850, 16), ('10.01.27', 96, 860, 22), ('בבית של אלה רומנובה קלימנקו', 44, 700, 20),
                                             ('rule', 0, 0, 20), ('בתוכנית: באך, שופן וזוהר ארגוב', 38, 600, 16), ('shlomiverse.com/alla', 28, 700, 0)], top=830),
 'C': dict(box=(0, 945, 864, 1292), lines=[('קונצרט תלמידים', 72, 850, 10), ('10.01.27', 80, 860, 12), ('בבית של אלה רומנובה קלימנקו', 38, 700, 12),
                                              ('ההורים מוזמנים. הנוכחות חובה.', 34, 600, 12), ('shlomiverse.com/alla', 26, 700, 0)], top=944),
}
for k, P in POSTERS.items():
    im = Image.open(os.path.join(D, k + '-final.png')).convert('RGB')
    im = clean(im, *P['box']); d = ImageDraw.Draw(im); W = im.width; y = P['top']
    for s, size, w, gap in P['lines']:
        if s == 'rule':
            d.line([(W / 2 - 230, y + 4), (W / 2 - 24, y + 4)], fill=INK, width=2); d.line([(W / 2 + 24, y + 4), (W / 2 + 230, y + 4)], fill=INK, width=2)
            d.ellipse([W / 2 - 6, y - 2, W / 2 + 6, y + 10], fill=INK); y += gap; continue
        f = font(size, w, 'Assistant.ttf' if s.startswith('shlomiverse') else 'FrankRuhlLibre.ttf')
        if s[0].isdigit(): f = font(size, w)
        x0, top, x1, bot = d.textbbox((0, 0), rtl(s), font=f)
        line(d, W, y - top, s, f); y += (bot - top) + gap
    print(k, 'words end at y =', y, '(must be < 1200)')
    out = os.path.join(D, k + '-poster.png'); im.save(out)
    im.resize((1080, 1920), Image.LANCZOS).save(os.path.join(D, k + '-poster-1080.jpg'), quality=92)
