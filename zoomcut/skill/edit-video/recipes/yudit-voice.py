# Yudit's voice (his pick on avram-yudit-1, 2026-12-29; her original filter was lost). Makes a ready voice file from a take or
# a voice recording of his: pitch +1 semitone, timbre (formants) +5 - "a small head", not a high voice - then the tone and the
# level that sit with Avram (his filter's recordings have nothing above ~5 kHz, hers were bright: "her sound against his is
# terrible"). Same length as the source, in sync (lag 5 ms).
#   .venv/Scripts/python.exe skill/edit-video/recipes/yudit-voice.py <take.mov | rec.m4a> <out.wav> [--pitch 1] [--timbre 5]
# Then: the file into the project's media/, an audio asset, her voice clips point at it with the SAME `in`; his own voice stays
# on muted rows. Only on footage whose filter does not change the voice.
import argparse, subprocess, wave, numpy as np
ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('--pitch', type=float, default=1); ap.add_argument('--timbre', type=float, default=5)
a = ap.parse_args()
HZ = [125, 200, 315, 500, 800, 1250, 2000, 3150, 5000, 8000]
TONE = np.array([-5.7, -0.7, 2.3, 6.6, 0.0, -2.4, -4.2, -7.1, -18.9, -32.0])   # her approved tone (dB per band, 500-2000 Hz = 0)
LEVEL = -19.0
def pcm(af): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', a.src, '-af', af, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype(float)
def loud(x):
    d = 10 * np.log10((x[:len(x) // 19200 * 19200].reshape(-1, 19200) ** 2).mean(1) + 1e-12); return 10 * np.log10((10 ** (d[d > d.max() - 15] / 10)).mean())
def tone(x):
    n = 2048; S = np.array([np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n))) ** 2 for i in range(0, len(x) - n, 1024)])
    e = 10 * np.log10(S.sum(1) + 1e-12); s = S[e > np.percentile(e, 95) - 18].mean(0); f = np.fft.rfftfreq(n, 1 / 48000)
    b = np.array([10 * np.log10(s[(f >= c / 1.26) & (f < c * 1.26)].mean() + 1e-12) for c in HZ]); return b - b[3:7].mean()
r = lambda s: 2 ** (s / 12)
shift = f'rubberband=pitch={r(a.timbre):.5f}:formant=shifted:pitchq=quality:transients=mixed,rubberband=pitch={r(a.pitch - a.timbre):.5f}:formant=preserved:pitchq=quality:transients=mixed'
x = pcm(shift); eq = np.clip((TONE - tone(x)) * .9, -12, 8)
gain = ';'.join(f'entry({c},{g:.1f})' for c, g in zip(HZ, eq)) + f';entry(14000,{eq[-1] - 4:.1f})'
x = pcm(f"{shift},volume={LEVEL - loud(x):.1f}dB,highpass=f=90,firequalizer=gain_entry='{gain}',acompressor=threshold=-24dB:ratio=2.5:attack=6:release=110")
x = np.clip(x * 10 ** ((LEVEL - loud(x)) / 20), -.97, .97)
w = wave.open(a.out, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
print('OK', a.out, f'{len(x) / 48000:.2f} s, level {loud(x):.1f} dB, eq', dict(zip(HZ, eq.round(1).tolist())), 'tone left', (TONE - tone(x)).round(1).tolist())
