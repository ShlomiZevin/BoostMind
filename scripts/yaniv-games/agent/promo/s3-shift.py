# story 3: the Midrag logo row (painted) sat right on the photo's frame - move it down, a little smaller (his note 17 Dec).
# The background under the photo is rebuilt as a smooth blend; only the row's things (bubble, logo, line, words) move.
from PIL import Image, ImageFilter, ImageChops
import numpy as np, os
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 's3-art.png')
im = np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
TOP, BOT, END, D, S = 1018, 1275, 1350, 75, .9
a, b = im[TOP], im[END]
t = np.linspace(0, 1, END - TOP)[:, None, None]
bg = a[None] * (1 - t) + b[None] * t                      # smooth background, TOP..END
# the row's things: far from their own smooth background
band = im[TOP:BOT]
tb = np.linspace(0, 1, BOT - TOP)[:, None, None]
bband = im[TOP][None] * (1 - tb) + im[BOT][None] * tb
diff = np.abs(band - bband).max(axis=2)
m = Image.fromarray(np.clip((diff - 18) * 6, 0, 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))
w, h = int(1080 * S), int((BOT - TOP) * S)
bandI = Image.fromarray(band.astype(np.uint8)).resize((w, h), Image.LANCZOS); m = m.resize((w, h), Image.LANCZOS)
out = im.copy(); out[TOP:END] = bg
O = Image.fromarray(out.astype(np.uint8))
x0, y0 = (1080 - w) // 2, TOP + D
O.paste(bandI, (x0, y0), m)
O.save(p)
