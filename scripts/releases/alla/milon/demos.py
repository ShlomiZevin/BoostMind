"""The piano that SHOWS a term, played on top of her minuet (his note 2026-12-15: changing the minuet's pace / pitch / stopping it
is terrible; adding on top of it - a metronome, chords - is nice, and the minuet getting quieter under it is fine).
The minuet is in E major, 111.97 BPM, 3/4 (measured) - every demo is in E (the cadence ends on E) and on its beat.
   python demos.py   -> sfx/demo/<key>.wav ; each starts on a beat, BEATS[key] beats long"""
import os, sys, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.join(HERE, '..', '..', '..', '..', 'zoomcut', 'tools'); sys.path.insert(0, TOOLS)
import organ as K
OUT = os.path.join(HERE, 'sfx', 'demo'); os.makedirs(OUT, exist_ok=True)
SR = 48000; B = 60 / 111.97
P = {n: i for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}
def m(s): return P[s[:-1]] + 12 * (int(s[-1]) + 1)
def vlq(x):
    b = [x & 127]; x >>= 7
    while x: b.append((x & 127) | 128); x >>= 7
    return bytes(reversed(b))
def midi(path, notes):
    tick = lambda t: round(t * 960); ev = [(0, 0, bytes([0xB0, 0, 0])), (0, 1, bytes([0xC0, 0])), (0, 2, bytes([0xB0, 91, 40]))]
    for t, d, k, v in notes: ev += [(tick(t), 5, bytes([0x90, k, v])), (tick(t + d), 3, bytes([0x80, k, 0]))]
    ev.sort(key=lambda e: (e[0], e[1])); tr = bytearray(vlq(0) + bytes([0xFF, 0x51, 3]) + (500000).to_bytes(3, 'big')); now = 0
    for t, _, d in ev: tr += vlq(t - now) + d; now = t
    tr += vlq(0) + bytes([0xFF, 0x2F, 0])
    open(path, 'wb').write(b'MThd' + (6).to_bytes(4, 'big') + bytes([0, 0, 0, 1]) + (480).to_bytes(2, 'big') + b'MTrk' + len(tr).to_bytes(4, 'big') + bytes(tr))
FS, GU = K.fluidsynth(); GRAND = os.path.join(K.FS_DIR, 'piano', 'salamander.sf2')
def chord(at, beats, names, v=78): return [(at, beats, n, v) for n in names.split()]
def line(at, step, names, v=80, ln=None): return [(at + i * step, ln or step, n, v) for i, n in enumerate(names.split())]
E, A, B7, Cm = 'E2 B3 E4 G#4', 'A2 A3 C#4 E4', 'B1 B3 D#4 A4', 'C#3 G#3 C#4 E4'
D = {   # key: (notes as (beat, beats, name, velocity), its length in beats)
 'akord': (chord(0, 2.6, E, 84) + chord(3, 2.6, A, 80) + chord(6, 2.6, B7, 82) + chord(9, 3, E, 86), 12),
 'harmonia': (line(0, 1, 'G#4 F#4 E4', 82) + line(3, 1, 'G#4 F#4 E4', 82) + chord(3, 1, 'E3 B3', 64) + chord(4, 1, 'B2 A3', 64) + chord(5, 1, 'E3 G#3', 66)
              + line(6, 1, 'A4 G#4 F#4', 82) + chord(6, 3, 'A2 C#4', 62) + line(9, 3, 'E4', 84) + chord(9, 3, 'E2 B3 G#3', 66), 12),
 'dominanta': (chord(0, 8.6, 'B1 B3 D#4 F#4', 82), 9),
 'dominanta7': (chord(0, 3, 'B1 B3 D#4 F#4', 78) + [(3, 5.6, m('A4'), 92)] + chord(3, 5.6, 'B1 B3 D#4', 70), 9),
 'pitaron': (chord(0, 2.9, B7, 82) + chord(3, 5, E, 88), 9),
 'tonika': (chord(0, 2.9, E, 84) + line(3, 1, 'E4 E4', 74) + chord(5, 4, 'E2 B3 E4 G#4 B4', 86), 9),
 'kadentsa': (chord(0, 2.9, 'A2 A3 C4 E4', 82) + chord(3, 2.9, 'G2 G3 B3 D4', 80) + chord(6, 2.9, 'F2 F3 A3 C4', 80) + chord(9, 3, 'E2 E3 G#3 B3', 88), 12),
 'chatzi_ton': (line(0, 1.5, 'E4 F4 E4 F4', 84, 1.4) + line(6, 1, 'E4 F4 E4', 70), 9),
 'minor': (chord(0, 2.9, 'E3 G#3 B3 E4', 76) + chord(3, 5.6, 'E3 G3 B3 E4', 82), 9),
 'major_rel': (chord(0, 2.9, Cm, 80) + chord(3, 5.6, 'E2 B3 E4 G#4', 82), 9),
 'sulam': (line(0, 0.5, 'E4 F#4 G#4 A4 B4 C#5 D#5 E5', 80) + [(4, 4.6, m('E5'), 88)] + chord(4, 4.6, 'E3 B3', 60), 9),
 'dinamika': ([(i, 0.9, m('E4'), 24 + i * 11) for i in range(9)] + [(i, 0.9, m('G#4'), 24 + i * 11) for i in range(9)], 9),
 'accent': (line(0, 1, 'B4 B4 B4', 58) + [(3, 1, m('B4'), 118), (3, 1, m('E5'), 112)] + line(4, 1, 'B4 B4 B4 B4 B4', 58), 9),
 'kishutim': (line(0, 0.25, 'E5 F#5 E5 D#5', 80) + [(1, 2, m('E5'), 84)] + line(3, 1 / 6, 'G#5 A5 G#5 A5 G#5 F#5', 76) + [(4, 2, m('G#5'), 84)]
              + line(6, 0.5, 'B5 A5 G#5 F#5', 74) + [(8, 1, m('E5'), 80)], 9),
 'salsul': (line(0, 0.25, 'E5 F5 E5 D#5', 80) + [(1, 1, m('E5'), 84)] + line(2, 1 / 3, 'F5 E5 D#5', 76) + [(3, 3, m('E5'), 84)] + chord(0, 6, 'E3 B3', 56), 6),
 'melisma': ([(0, 3, m('B4'), 86)] + line(3, 0.25, 'B4 C#5 B4 A4 G#4 A4 B4 C#5 B4 A4 G#4 F#4', 80) + [(6, 3, m('E4'), 84)], 9),
 'tzlilei_maavar': ([(0, 1.5, m('E4'), 82), (1.5, 1.5, m('B4'), 82)] + line(3, 0.5, 'E4 F#4 G#4 A4 B4', 80) + [(5.5, 0.5, m('C#5'), 76), (6, 3, m('B4'), 84)], 9),
 'tzfifut': ([(i, 0.9, m('E5'), 74) for i in range(3)] + [(3 + i / 2, 0.45, m('E5'), 74) for i in range(6)] + [(6 + i / 4, 0.24, m('E5'), 72) for i in range(12)], 9),
}
for k, (ns, beats) in D.items():
    notes = [(t * B, d * B, (n if isinstance(n, int) else m(n)), v) for t, d, n, v in ns]
    p = os.path.join(OUT, k); midi(p + '.mid', notes)
    subprocess.run([FS, '-ni', '-q', '-g', '0.6', '-r', str(SR), '-o', 'synth.reverb.room-size=0.5', '-o', 'synth.reverb.level=0.3',
                    '-O', 'float', '-F', p + '.raw.wav', GRAND, p + '.mid'], check=True, capture_output=True)
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p + '.raw.wav', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                                     capture_output=True).stdout, np.float32).reshape(-1, 2)
    y = y[:int((beats * B + 0.9) * SR)]; f = np.ones(len(y)); r = int(0.3 * SR); f[-r:] = np.linspace(1, 0, r); y = y * f[:, None]
    y = y / (np.abs(y).max() + 1e-9) * 0.85
    K.save(p + '.wav', y, SR) if False else subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', p + '.wav'],
                                                           input=y.astype(np.float32).tobytes(), check=True)
    for x in (p + '.mid', p + '.raw.wav'): os.remove(x)
    print(k, beats, 'beats', round(len(y) / SR, 2), 's')
