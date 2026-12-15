# s?-raw.png (the painted band) -> find where the model drew each real window (multi-scale template match) ->
# paste the REAL pixels there (Yaniv's real face, the real game screen) -> put the band into a 1080x1920 story
# at y 250, on its own edge colour -> s?-art.png
import json, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = {'s1': (os.path.dirname(os.path.abspath(__file__)).replace(chr(92), '/') + '/frames2/laugh-1.25.jpg', 0.04), 's3': (os.path.dirname(os.path.abspath(__file__)).replace(chr(92), '/') + '/frames2/understands-0.95.jpg', 0.0)}

D = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/')
B = json.load(open(D + '/boxes.json'))

def rounded(size, r):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), r, fill=255); return m

for n in sys.argv[1:] or ['s1', 's2', 's3']:
    raw = Image.open(f'{D}/{n}-raw.png').convert('RGB'); raw0 = raw.copy()
    if n in SRC:   # an empty slot was painted around: the tile (real frame + its frame) is drawn here, in code
        x0, y0, w0, h0, r0 = B[n]; bw = 7
        glow = Image.new('L', raw.size, 0); ImageDraw.Draw(glow).rounded_rectangle((x0 - bw, y0 - bw, x0 + w0 + bw, y0 + h0 + bw), r0 + bw, fill=150)
        glow = glow.filter(ImageFilter.GaussianBlur(22)); raw = Image.composite(Image.new('RGB', raw.size, (189, 23, 83)), raw, glow)
        ImageDraw.Draw(raw).rounded_rectangle((x0 - bw, y0 - bw, x0 + w0 + bw - 1, y0 + h0 + bw - 1), r0 + bw, fill=(189, 23, 83))
        raw.paste(Image.open(f'{D}/{n}-win.png'), (x0, y0), Image.open(f'{D}/{n}-winmask.png'))
        if n == 's1':
            d = ImageDraw.Draw(raw); d.ellipse((x0 + 22, y0 + 22, x0 + 48, y0 + 48), fill=(239, 35, 35), outline=(255, 255, 255), width=3)
        a = np.array(raw).astype(float); top = bot = np.array([30., 8., 21.])
        story = np.zeros((1920, 1088, 3)); story[:250] = top; story[250 + 1072:] = bot; band = a.copy(); f = 70
        for i in range(f):
            k = (i + 1) / (f + 1); band[i] = band[i] * k + top * (1 - k); band[-1 - i] = band[-1 - i] * k + bot * (1 - k)
        story[250:250 + 1072] = band
        Image.fromarray(story.clip(0, 255).astype('uint8')).crop((4, 0, 1084, 1920)).save(f'{D}/{n}-art.png'); continue
    win = Image.open(f'{D}/{n}-win.png').convert('RGB'); x0, y0, w0, h0, r0 = B[n]
    R = cv2.cvtColor(np.array(raw), cv2.COLOR_RGB2GRAY)
    best = None
    for s in np.arange(0.70, 1.36, 0.01):
        w, h = round(w0 * s), round(h0 * s)
        if w >= R.shape[1] or h >= R.shape[0]: continue
        # the middle of the window only (the model may round / frame its edges)
        t = cv2.cvtColor(np.array(win.resize((w, h), Image.LANCZOS)), cv2.COLOR_RGB2GRAY)
        mx, my = int(w * 0.12), int(h * 0.12); t = t[my:h - my, mx:w - mx]
        res = cv2.matchTemplate(R, t, cv2.TM_CCOEFF_NORMED); _, v, _, loc = cv2.minMaxLoc(res)
        if best is None or v > best[0]: best = (v, s, loc[0] - mx, loc[1] - my, w, h)
    v, s, x, y, w, h = best
    print(n, 'match %.3f scale %.2f at %d,%d size %dx%d (placed %d,%d %dx%d)' % (v, s, x, y, w, h, x0, y0, w0, h0))
    raw.paste(win.resize((w, h), Image.LANCZOS), (x, y), rounded((w, h), max(8, round(r0 * s))))
    if n in SRC:   # the model drew the photo tile wider than ours: lay the WHOLE real frame under its tile too
        src, cy = SRC[n]; F = Image.open(src).convert('RGB'); sc = max(w0 / F.width, h0 / F.height)
        xc, yc = (F.width * sc - w0) / 2, int((F.height * sc - h0) * cy)
        k = sc * s; FF = F.resize((round(F.width * k), round(F.height * k)), Image.LANCZOS)
        ox, oy = round(x - xc * s), round(y - yc * s)
        cv = Image.new('RGB', raw.size); cv.paste(FF, (ox, oy))
        ins = np.zeros(raw.size[::-1], np.uint8); ins[max(0, oy):oy + FF.height, max(0, ox):ox + FF.width] = 1
        d = np.abs(cv2.GaussianBlur(np.array(cv).astype(np.float32), (21, 21), 0) - cv2.GaussianBlur(np.array(raw0).astype(np.float32), (21, 21), 0)).mean(2)
        m = ((d < 45) & (ins > 0)).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)); cnt, lab, st, _ = cv2.connectedComponentsWithStats(m)
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); m = (lab == big).astype(np.uint8)
        bx, by, bw, bh = cv2.boundingRect(m)   # the model's tile = the box of the area that looks like the real photo
        print('  tile', bx, by, bw, bh)
        tm = np.zeros_like(m); tm[by:by + bh, bx:bx + bw] = 1; tm = cv2.erode(tm, np.ones((5, 5), np.uint8))
        tile = Image.fromarray(tm * 255).filter(ImageFilter.GaussianBlur(1.5))
        rr = Image.new('L', raw.size, 0); ImageDraw.Draw(rr).rounded_rectangle((bx + 2, by + 2, bx + bw - 3, by + bh - 3), max(10, round(r0 * s)), fill=255)
        raw = Image.composite(cv, raw, Image.fromarray(np.minimum(np.array(tile), np.array(rr))))
    # the story: the band's own edge colour above and below, the band faded in at its top and bottom
    a = np.array(raw).astype(float)
    top = bot = np.array([30., 8., 21.])   # one dark plum for the whole story; the band fades into it
    story = np.zeros((1920, 1088, 3)); story[:250] = top; story[250 + 1072:] = bot
    band = a.copy(); f = 70
    for i in range(f):
        k = (i + 1) / (f + 1); band[i] = band[i] * k + top * (1 - k); band[-1 - i] = band[-1 - i] * k + bot * (1 - k)
    story[250:250 + 1072] = band
    Image.fromarray(story.clip(0, 255).astype('uint8')).crop((4, 0, 1084, 1920)).save(f'{D}/{n}-art.png')
