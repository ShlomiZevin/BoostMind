# the video's end poster = the approved story poster B + her page's address under the button (no new picture made)
#   python end_poster.py <out.jpg>
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(D, '../../../..')
im = Image.open(f'{D}/alla-story-B.jpg').convert('RGB')
f = ImageFont.truetype(f'{R}/zoomcut/fonts/Assistant.ttf', 94); f.set_variation_by_axes([800])
t = 'shlomiverse.com/alla'; y = 1432
m = Image.new('L', im.size, 0); ImageDraw.Draw(m).text((540, y), t, font=f, fill=255, anchor='mm')
sh = m.filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * .75))
im.paste((30, 0, 4), (0, 5), sh)
b = m.getbbox(); g = np.zeros((im.height, im.width, 3)); r = np.linspace(0, 1, b[3] - b[1])
stops = [(0, (255, 240, 178)), (.5, (247, 205, 96)), (1, (214, 152, 40))]
for c in range(3): g[b[1]:b[3], :, c] = np.interp(r, [s[0] for s in stops], [s[1][c] for s in stops])[:, None]
im.paste(Image.fromarray(g.astype('uint8')), (0, 0), m); print(b)
im.save(sys.argv[1], quality=94)
