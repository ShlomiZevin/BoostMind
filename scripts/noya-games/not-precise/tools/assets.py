# The draft's assets from the gate-1 sheet, the sounds (levelled) and the music. Run from the repo root.
import glob, os, subprocess, tempfile
from PIL import Image
D = 'public/noya-games/not-precise/assets/'
A = 'scripts/noya-games/not-precise/art/'
os.makedirs(D + 'sfx', exist_ok=True)
for i in range(1, 5):
    Image.open(A + f'face{i}.png').convert('RGB').crop((52, 0, 286, 234)).resize((300, 300), 1).save(D + f'face{i}.webp', quality=86)
for k in 'mlg':
    Image.open(A + f'paper-{k}.png').save(D + f'paper-{k}.webp', quality=90)
# clean journal paper between the painted lines, mirrored so it tiles
t = Image.open(A + 'sheet1.png').convert('RGB').crop((160, 150, 228, 850))
s = Image.new('RGB', (136, 700)); s.paste(t, (0, 0)); s.paste(t.transpose(0), (68, 0)); s.save(D + 'page.webp', quality=88)
for f in glob.glob('scripts/noya-games/not-precise/sfx/*.mp3'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-18:TP=-2:LRA=7', '-ar', '44100', '-b:a', '96k', D + 'sfx/' + os.path.basename(f)], check=True)
m = os.path.join(tempfile.gettempdir(), 'perf.mp3')
if os.path.exists(m):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', m, '-af', 'loudnorm=I=-24:TP=-3', '-ar', '44100', '-b:a', '96k', D + 'sfx/music.mp3'], check=True)
for r, _, fs in os.walk(D):
    for f in fs: print(os.path.getsize(os.path.join(r, f)), os.path.join(r, f))
