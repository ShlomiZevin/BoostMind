# The Noya app's assets and data from the art sheets and v3's words. Run from the repo root: python scripts/hanoya-app/build.py
import json, os, shutil
from PIL import Image
A = 'scripts/hanoya-app/art/'; D = 'public/hanoya/app/'; G = 'public/noya-games/not-precise/assets/'
os.makedirs(D + 'img', exist_ok=True)
shutil.copy('scripts/releases/noya/covers/app.jpg', D + 'img/share.jpg')
shutil.copy('scripts/releases/noya/app/v3/app.json', D + 'app.json')
for n in (0, 1):
    im = Image.open(A + f'wish{n + 1}.png').convert('RGB'); w, h = im.width / 4, im.height / 2
    for i in range(8):
        x, y = (i % 4) * w, (i // 4) * h
        im.crop((int(x + 9), int(y + 9), int(x + w - 9), int(y + h - 9))).resize((300, 410), 1).save(D + f'img/wish{n * 8 + i}.webp', quality=82)
def bands(im, axis):
    al = im.split()[3].point(lambda v: 255 if v > 40 else 0); n = im.width if axis == 'x' else im.height; out = []; st = None
    for i in range(n + 1):
        on = i < n and (al.crop((i, 0, i + 1, im.height)) if axis == 'x' else al.crop((0, i, im.width, i + 1))).getbbox() is not None
        if on and st is None: st = i
        if not on and st is not None:
            if i - st > 12: out.append((st, i))
            st = None
    return out, al
im = Image.open(A + 'icons.png').convert('RGBA'); B, al = bands(im, 'x'); print('icons', B)
for k, (a, b) in enumerate(B[:4]):
    c = al.crop((a, 0, b, im.height)).getbbox(); p = im.crop((a + c[0], c[1], a + c[2], c[3])); s = max(p.size); q = Image.new('RGBA', (s, s)); q.paste(p, ((s - p.width) // 2, (s - p.height) // 2)); q.resize((120, 120), 1).save(D + f'img/tab{k}.webp', quality=92)
im = Image.open(A + 'frame.png').convert('RGBA'); B, al = bands(im, 'y'); print('frame', B)
for n, (a, b) in zip(('board', 'pin'), B[:2]):
    c = al.crop((0, a, im.width, b)).getbbox(); p = im.crop((c[0], a, c[2], b)); (p if n == 'board' else p.resize((72, 72), 1)).save(D + f'img/{n}.webp', quality=88); print(n, p.size)
Image.open(A + 'bg.png').convert('RGB').resize((780, 1560), 1).save(D + 'img/bg.webp', quality=82)
h = Image.open('scripts/noya-games/not-precise/art/hero-start.png').convert('RGB')
h.crop((0, 60, 1024, 860)).resize((860, 672), 1).save(D + 'img/home.webp', quality=84)
h.crop((120, 100, 620, 640)).resize((420, 454), 1).save(D + 'img/noya.webp', quality=88)          # the photo at the board's centre
for i in range(4): Image.open(f'scripts/noya-games/not-precise/art/face{i + 1}.png').convert('RGB').resize((316, 234)).save(D + f'img/ep{i}.webp', quality=84)
eps = {e['n']: e['title'] for e in json.load(open('scripts/releases/noya/copy/a.json', encoding='utf-8'))['episodes']}
E = [{'n': n, 'title': eps[n]} for n in range(76, 68, -1)]
for e in E: assert os.path.exists(f"public/hanoya/episodes/{e['n']}/index.html"), e
json.dump(E, open(D + 'episodes.json', 'w', encoding='utf-8'), ensure_ascii=False); print([e['title'] for e in E])
