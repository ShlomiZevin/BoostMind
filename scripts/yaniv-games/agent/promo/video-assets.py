# the launch video's own pictures: the phone frame (screen hole), the blurred Yaniv background, the end card
import json, subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
D = 'C:/workspace/BoostMind/scripts/yaniv-games/agent/promo'
OUT = D + '/video'
import os; os.makedirs(OUT, exist_ok=True)

# the screen window inside the phone (canvas px) - the gameplay video sits exactly here
SX, SY, SW, SH = 280, 400, 520, 1126
PAD = 18
W, H = 1080, 1920

ph = Image.new('RGBA', (W, H), (0, 0, 0, 0))
sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
ImageDraw.Draw(sh).rounded_rectangle((SX - PAD, SY - PAD + 16, SX + SW + PAD, SY + SH + PAD + 16), 64, fill=(0, 0, 0, 170))
sh = sh.filter(ImageFilter.GaussianBlur(26))
ph.alpha_composite(sh)
d = ImageDraw.Draw(ph)
d.rounded_rectangle((SX - PAD, SY - PAD, SX + SW + PAD, SY + SH + PAD), 64, fill=(18, 18, 22, 255), outline=(70, 70, 80, 255), width=3)
# cut the screen hole
hole = Image.new('L', (W, H), 0)
ImageDraw.Draw(hole).rounded_rectangle((SX, SY, SX + SW, SY + SH), 44, fill=255)
a = ph.getchannel('A')
a.paste(0, mask=hole)
ph.putalpha(a)
ph.save(OUT + '/phone.png')

# blurred background: a frame of Yaniv, dark
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '1.0', '-i', 'C:/workspace/BoostMind/scripts/yaniv-games/agent/src/clips/idle.mp4',
                '-frames:v', '1', OUT + '/bgsrc.png'], check=True)
im = Image.open(OUT + '/bgsrc.png').convert('RGB')
s = max(W / im.width, H / im.height)
im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
l, t = (im.width - W) // 2, (im.height - H) // 2
im = im.crop((l, t, l + W, t + H)).filter(ImageFilter.GaussianBlur(28))
im = ImageEnhance.Brightness(im).enhance(0.42)
plum = Image.new('RGB', (W, H), (42, 10, 28))
im = Image.blend(im, plum, 0.35)
im.save(OUT + '/bg.jpg', quality=90)
print(json.dumps({'screen': [SX, SY, SW, SH]}))
