# A TikTok export's broken audio clock: the sound's offset from the picture, ONE number per TikTok clip (naomi-midrag, 2026-12-15).
# The drift is a step at every stop/continue join, constant inside a clip. Picture `in` = sound second + the clip's number.
#   python tools/tiktok_drift.py <video.mp4>      -> join times (scdet threshold 3) + per clip: start/mid/end offset (correlation)
import subprocess, sys, re, numpy as np
F = sys.argv[1]; SR = 8000
def dec(args):
    a = subprocess.run(['ffmpeg', '-v', 'error'] + args + ['-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(a, dtype=np.float32)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', F], capture_output=True, text=True).stdout)
log = subprocess.run(['ffmpeg', '-v', 'info', '-i', F, '-vf', 'scdet=threshold=3', '-an', '-f', 'null', '-'], capture_output=True, text=True).stderr
J = [0] + [float(m) for m in re.findall(r'lavfi\.scd\.time: ([\d.]+)', log)] + [dur]
seq = dec(['-i', F])
def meas(T, L=2.5):
    w = dec(['-ss', str(T), '-t', str(L), '-i', F]); s0 = max(0, int((T - 1.3) * SR))
    seg = seq[s0:int((T + .5) * SR) + len(w)]
    c = np.correlate(seg, w, 'valid'); n = np.sqrt(np.convolve(seg ** 2, np.ones(len(w)), 'valid')) * np.linalg.norm(w) + 1e-9
    r = c / n; i = int(np.argmax(r)); return round(T - (s0 + i) / SR, 3), round(float(r[i]), 2)
print('joins', [round(j, 3) for j in J])
for k in range(len(J) - 1):
    a, b = J[k], J[k + 1]; pts = [a + .8, (a + b) / 2, b - 3.2] if b - a > 6 else [a + .8]
    print(k + 1, ' '.join(f'{t:.0f}s:{d}(r{c})' for t, (d, c) in [(t, meas(t)) for t in pts]), flush=True)
