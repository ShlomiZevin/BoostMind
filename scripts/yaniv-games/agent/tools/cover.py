# the cover / share / hero: a REAL frame of Yaniv (no AI on his face) + the painted title + Midrag's mark, laid out in code
#   python scripts/yaniv-games/agent/tools/cover.py
from PIL import Image, ImageDraw, ImageFilter, ImageFont
A = 'scripts/yaniv-games/agent/'; P = 'public/yaniv-games/agent/'
frame = Image.open(A + 'art/cover-frame.png').convert('RGB')          # 720x1280
title = Image.open(P + 'assets/title.png').convert('RGBA')
logo = Image.open(A + 'src/midrag-logo.png').convert('RGBA')
font = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 30)
def heb(s): return s[::-1]   # pure Hebrew, no numbers - reversed for PIL's left-to-right drawing

def make(W, H, out, q=86):
    bg = Image.new('RGB', (W, H), (42, 10, 26)); d = ImageDraw.Draw(bg)
    for y in range(H):  # crimson glow from the top
        t = y / H; d.line([(0, y), (W, y)], fill=(int(120 - 70 * t), int(16 - 6 * t), int(52 - 22 * t)))
    # his face: the frame cut to the face, full height, on the left, fading into the crimson
    fh = H; fw = int(fh * 720 / 900)
    face = frame.crop((0, 0, 720, 900)).resize((fw, fh), Image.LANCZOS)
    m = Image.new('L', (fw, fh), 255); md = ImageDraw.Draw(m)
    for x in range(int(fw * 0.28)): md.line([(fw - 1 - x, 0), (fw - 1 - x, fh)], fill=int(255 * x / (fw * 0.28)))
    bg.paste(face, (0, 0), m)
    # the title on the right
    tw = int(W * 0.5); t = title.resize((tw, int(title.height * tw / title.width)), Image.LANCZOS)
    tx, ty = W - tw - int(W * 0.03), int(H * 0.12)
    bg.paste(t, (tx, ty), t)
    # paid partnership: Midrag's logo + words, under the title
    ls = int(H * 0.15); lg = logo.resize((ls, ls), Image.LANCZOS)
    ly = ty + t.height + int(H * 0.06)
    words = heb('בשיתוף')
    fw2 = d.textlength(words, font=font)
    cx = tx + tw // 2; total = ls + 14 + fw2; x0 = int(cx - total / 2)
    bg.paste(lg, (x0, ly), lg)   # RTL: the word on the right, then the logo
    ImageDraw.Draw(bg).text((x0 + ls + 14, ly + ls / 2), words, font=font, fill='white', anchor='lm')
    bg.save(out, quality=q)

make(1200, 630, P + 'cover.jpg')
make(1200, 630, P + 'assets/share.jpg')
print('ok')
