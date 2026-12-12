# the short poster (864x1088, button last) + the calm bottom of the first full version = 1080x1920 with the link-sticker zone clear
#   python extend.py <scratch dir> <out dir>
import sys, numpy as np
from PIL import Image
S, O = sys.argv[1:3]
H, T = 1536, 1088
def blur(v, n=61):
    k = np.ones(n) / n
    return np.stack([np.convolve(np.pad(v[:, c], n // 2, mode='edge'), k, 'valid') for c in range(3)], 1)
for k in 'ABC':
    top = np.asarray(Image.open(f'{S}/top-{k}.png').convert('RGB')).astype(float)
    old = Image.open(f'{S}/story-{k}.png').convert('RGB').crop((0, 1225, 864, 1536))
    ov = 10 if k == 'A' else 24
    ext = np.asarray(old.resize((864, H - T + ov), Image.LANCZOS)).astype(float)
    if k == 'C':  # the notebook's holes go on down the left side (the clear ones from the top of the page); the grid as faint as above
        w, n = 41, ext.shape[0]
        ext = ext.mean((0, 1)) * .55 + ext * .45
        side = np.vstack([top[T - ov:T, :w], top[:n - ov, :w]])
        a = np.clip((w - np.arange(w)) / 4, 0, 1)[None, :, None]
        ext[:, :w] = side * a + ext[:, :w] * (1 - a)
    d = blur(top[T - ov:T].mean(0) - ext[:ov].mean(0))
    if k == 'C': d[:41] = 0
    fade = np.linspace(1, .15, ext.shape[0])[:, None, None]
    ext = ext + d[None] * fade
    r = np.linspace(0, 1, ov)[:, None, None]
    seam = top[T - ov:T] * (1 - r) + ext[:ov] * r
    img = np.vstack([top[:T - ov], seam, ext[ov:]])
    Image.fromarray(np.clip(img, 0, 255).astype('uint8')).resize((1080, 1920), Image.LANCZOS).save(f'{O}/alla-story-{k}.png')
