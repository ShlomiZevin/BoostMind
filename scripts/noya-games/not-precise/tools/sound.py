# Level and measure every sound, and bake a click-free music loop. Run from the repo root: python tools/sound.py [source music]
# Effects: active loudness (the mean level of the 50 ms windows within 20 dB of the loudest one) to one level, true peak limited. Music: 14 dB under, as heard in the game.
import glob, os, subprocess, sys, tempfile
import numpy as np
D = 'public/noya-games/not-precise/assets/sfx/'; SRC = 'scripts/noya-games/not-precise/sfx/'; SR = 44100
TARGET, PEAK, MUSIC_GAIN = -21.0, -4.5, .5      # MUSIC_GAIN = the game's own gain on the music
def dec(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
def enc(x, f): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-b:a', '128k', f], input=x.astype(np.float32).tobytes(), check=True)
db = lambda v: 20 * np.log10(max(v, 1e-9))
def loud(x):
    n = int(SR * .05); w = [np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, max(1, len(x) - n + 1), n)] or [0]
    w = np.array(w); a = w[w > w.max() / 10]; return db(np.sqrt((a ** 2).mean()))
def limit(x, peak):  # a soft knee near the ceiling, so short hits can reach the level
    c = 10 ** (peak / 20); k = c * .6; a = np.abs(x); y = np.where(a > k, k + (c - k) * np.tanh((a - k) / (c - k)), a); return np.sign(x) * y
for f in sorted(glob.glob(SRC + '*.mp3')):
    x = dec(f); on = np.where(np.abs(x).max(1) > 10 ** (-48 / 20))[0]; x = x[max(0, on[0] - 200):on[-1] + 2000] if len(on) else x
    n = min(len(x) // 4, int(SR * .02)); x[-n:] *= np.linspace(1, 0, n)[:, None]
    y, pk = x, PEAK
    for _ in range(8):   # the mp3 itself may overshoot: measure the decoded file, lower the ceiling until it is under -3.5
        y = x
        for _ in range(12): y = limit(y * 10 ** ((TARGET - loud(y)) / 20), pk)
        enc(y, D + os.path.basename(f)); p = db(np.abs(dec(D + os.path.basename(f))).max())
        if p <= -3.5: break
        pk -= 1
if len(sys.argv) > 1:
    x = dec(sys.argv[1]); sec = np.array([db(np.sqrt((x[i:i + SR] ** 2).mean())) for i in range(0, len(x) - SR + 1, SR)]); med = np.median(sec)
    good = np.where(sec > med - 8)[0]; a, b = good[0] * SR, (good[-1] + 1) * SR; print('music seconds used', good[0], '-', good[-1] + 1, 'of', len(sec)); x = x[a:b]
    F = 3 * SR; t = np.linspace(0, np.pi / 2, F)[:, None]; L = x[:-F].copy(); L[:F] = x[:F] * np.sin(t) + x[-F:] * np.cos(t)      # the end melts into the start: a period
    L = L * 10 ** ((TARGET - 16 - db(MUSIC_GAIN) - loud(L)) / 20); R = SR // 2; enc(np.concatenate([L[-R:], L, L[:R]]), D + 'music.mp3'); open(D + 'loop.json', 'w').write('{"start":0.25,"len":%.6f}' % (len(L) / SR)); print('loop', len(L) / SR)
import re
GAIN = {}   # the quietest volume the game plays each effect at
for n, v in re.findall(r"play\('([a-z]+)', ([.\d]+)", open('public/noya-games/not-precise/game.js', encoding='utf-8').read()): GAIN[n] = min(float(v), GAIN.get(n, 1))
GAIN['land'] = .7
res = {}
for f in sorted(glob.glob(D + '*.mp3')):
    x = dec(f); g = MUSIC_GAIN if f.endswith('music.mp3') else GAIN.get(''.join(c for c in os.path.basename(f)[:-4] if not c.isdigit()), 1); res[os.path.basename(f)] = (db(np.abs(x).max()), loud(x) + db(g))
for k, (p, l) in res.items(): print(f'{k:12} peak {p:6.1f} dBFS   as heard {l:6.1f} dB')
E = [l for k, (p, l) in res.items() if k != 'music.mp3']; print(f'effects: {min(E):.1f} .. {max(E):.1f} (spread {max(E) - min(E):.1f} dB), highest peak {max(p for p, _ in res.values()):.1f}, music {np.mean(E) - res["music.mp3"][1]:.1f} dB under')
import json
if os.path.exists(D + 'loop.json'):
    J = json.load(open(D + 'loop.json')); x = dec(D + 'music.mp3').mean(1); s = int(J['start'] * SR); e = s + int(round(J['len'] * SR)); n = 2000
    c = np.corrcoef(x[s - n:s + n], x[e - n:e + n])[0, 1]; step = abs(x[e - 1] - x[s]); d = np.abs(np.diff(x[max(0, s - 20000):s + 20000])); print(f'loop point: the two ends correlate {c:.4f}, jump {step:.5f} vs a normal sample step of {np.percentile(d, 99):.5f} (99%)')
