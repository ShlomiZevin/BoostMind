# cut the round-2 sheets (new humans, bosses, shots + gifts) into game pieces - by connected shapes, rows then columns
from PIL import Image
import numpy as np
from scipy import ndimage
A = r'c:\workspace\BoostMind\scripts\feiglin-games\human-invaders\art\\'
P = r'c:\workspace\BoostMind\public\feiglin-games\human-invaders\assets\\'

def cut(sheet, names, sizes, rows=2, thr=60, dil=6):
    im = Image.open(A + sheet).convert('RGBA'); a = np.array(im)[:, :, 3]
    lab, n = ndimage.label(ndimage.binary_dilation(a > thr, iterations=dil))
    boxes = []
    for s in ndimage.find_objects(lab):
        if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) < 2500: continue
        boxes.append((s[0].start, s[1].start, s[0].stop, s[1].stop))
    boxes.sort(key=lambda b: (int(((b[0] + b[2]) / 2) // (im.height / rows)), b[1]))
    print(sheet, len(boxes))
    for b, nm, W in zip(boxes, names, sizes):
        if not nm: continue
        y0, x0, y1, x1 = b
        c = im.crop((max(0, x0 - 6), max(0, y0 - 6), min(im.width, x1 + 6), min(im.height, y1 + 6)))
        arr = np.array(c); al = arr[:, :, 3].astype(float); arr[:, :, 3] = np.clip((al - 25) * 1.15, 0, 255).astype('uint8')
        c = Image.fromarray(arr); ys, xs = np.where(arr[:, :, 3] > 40); c = c.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        c.thumbnail((W, W)); c.save(P + nm + '.png', optimize=True); print(' ', nm, c.size)

cut('humans2.png', ['h-captcha', 'h-inject', 'h-red', 'h-it', 'h-erase', 'h-intern'], [240] * 6)
cut('bosses.png', ['b-ceo', 'b-ethics', 'b-kill', 'b-last'], [420] * 4)
cut('props2.png', ['p-captcha', 'p-inject', 'p-restart', 'p-erase', 'pu-gpu', 'pu-fine', 'pu-multi', 'pu-life', 'pu-ctx', 'drone'], [90, 90, 90, 90, 120, 120, 120, 120, 120, 110])
for s in '1234':
    Image.open(A + 'bg-s' + s + '.jpg').convert('RGB').resize((720, 1080)).save(P + 'bg-s' + s + '.jpg', quality=80)
print('bgs ok')
