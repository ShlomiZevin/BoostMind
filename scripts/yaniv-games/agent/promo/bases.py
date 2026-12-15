# The three story "bands" (1088x1072 = the story's y 250-1322, where words and faces may be): the REAL frames of
# Yaniv / the real game screen placed in code + a mask that lets the image model paint the rest.
# After painting, stories.js finds where the model put each window (template match) and puts the real pixels back.
import json, os
from PIL import Image, ImageDraw

D = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/')
W, H = 1088, 1072
BG = (42, 10, 28)

def rounded(size, r):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), r, fill=255); return m

def crop_to(im, w, h, cy=0.4):
    s = max(w / im.width, h / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = (im.width - w) // 2; y = int((im.height - h) * cy); return im.crop((x, y, x + w, y + h))

STORIES = {
    # name: (source, (x, y, w, h), radius, vertical focus)
    's1': (D + '/frames2/laugh-1.25.jpg', (264, 340, 560, 490), 44, 0.04),
    's2': (D + '/shots/g04.png', (606, 250, 360, 742), 34, 0.0),
    's3': (D + '/frames2/understands-0.95.jpg', (234, 260, 620, 500), 40, 0.0),
}
boxes = {}
for name, (src, (x, y, w, h), r, cy) in STORIES.items():
    base = Image.new('RGB', (W, H), BG); mask = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    im = crop_to(Image.open(src).convert('RGB'), w, h, cy); m = rounded((w, h), r)
    base.paste(im, (x, y), m); mask.paste(Image.new('RGBA', (w, h), (0, 0, 0, 255)), (x, y), m)
    im.save(f'{D}/{name}-win.png'); m.save(f'{D}/{name}-winmask.png')
    boxes[name] = [x, y, w, h, r]
    base.save(f'{D}/{name}-base.png'); mask.save(f'{D}/{name}-mask.png')
json.dump(boxes, open(D + '/boxes.json', 'w'))
print(boxes)
