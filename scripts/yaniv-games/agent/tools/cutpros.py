# cut a 4x3 sheet of round badges by their shapes into public/yaniv-games/agent/assets/pros/<name>.webp
#   python cutpros.py <sheet.png> name1,name2,...
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
src, names = sys.argv[1], sys.argv[2].split(',')
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int)
bg = np.median(a[5:30, 5:30].reshape(-1, 3), axis=0)
m = ndimage.binary_fill_holes(ndimage.binary_closing(np.abs(a - bg).sum(2) > 40, iterations=4))
lab, n = ndimage.label(m)
boxes = [(s[0].start, s[1].start, s[0].stop, s[1].stop) for s in ndimage.find_objects(lab) if (s[0].stop - s[0].start) > 200 and (s[1].stop - s[1].start) > 200]
boxes.sort(key=lambda b: (round(b[0] / 300), b[1]))
print(len(boxes), 'badges')
mask = Image.new('L', (1024, 1024), 0); ImageDraw.Draw(mask).ellipse((6, 6, 1018, 1018), fill=255); mask = mask.resize((256, 256), Image.LANCZOS)
for nm, (y0, x0, y1, x1) in zip(names, boxes):
    if nm == '-': continue
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, min(x1 - x0, y1 - y0) / 2
    c = im.crop((int(cx - r), int(cy - r), int(cx + r), int(cy + r))).resize((256, 256), Image.LANCZOS); c.putalpha(mask)
    c.save(f'public/yaniv-games/agent/assets/pros/{nm}.webp', quality=88); print(nm, x1 - x0, y1 - y0)
