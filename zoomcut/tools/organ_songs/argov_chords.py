"""Alla's fourth lesson (Zohar Argov, 2026-12-15): the chords she plays while she explains, in A minor as she names them
(la, sol, fa, mi). Piano (Salamander), each chord a block with the pedal, room like the other lessons.
    python tools/organ_songs/argov_chords.py <out folder> [--bpm 84]
Out: cadence.wav (Am G F E Am), cadence-2x.wav (twice, to run under her talk), e7-hold.wav, e7-to-am.wav, am.wav."""
import os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import organ as K
def arg(k, d): return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
OUT = sys.argv[1]; BPM = float(arg('--bpm', 84)); SR = 48000
BEAT = 60 / BPM
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def m(s): return N[s[0]] + (1 if '#' in s else 0) + 12 * (int(s[-1]) + 1)
CH = {  # left hand octave + right hand voicing (close, smooth voice leading down the cadence)
    'Am': ('A2', 'A3 C4 E4 A4'), 'G': ('G2', 'G3 B3 D4 G4'), 'F': ('F2', 'F3 A3 C4 F4'),
    'E': ('E2', 'E3 G#3 B3 E4'), 'E7': ('E2', 'E3 G#3 B3 D4'),
}
def vlq(n):
    b = [n & 127]; n >>= 7
    while n: b.append((n & 127) | 128); n >>= 7
    return bytes(reversed(b))
def midi(path, seq):
    """seq: [(chord, beats)] - each a block chord, the left hand a little before, pedal changed on each chord"""
    tick = lambda t: round(t * 960); ev = [(0, 0, bytes([0xB0, 0, 0])), (0, 1, bytes([0xC0, 0])), (0, 2, bytes([0xB0, 91, 45]))]; t = 0.0
    for c, beats in seq:
        lh, rh = CH[c]; d = beats * BEAT
        ev += [(tick(max(0, t - .02)), 2, bytes([0xB0, 64, 0])), (tick(t + .07), 4, bytes([0xB0, 64, 110]))]
        for i, k in enumerate([m(lh), m(lh) + 12] + [m(x) for x in rh.split()]):
            on = t + (0 if i < 2 else .012 * (i - 1)); v = 84 if i < 2 else 74
            ev += [(tick(on), 5, bytes([0x90, k, v])), (tick(t + d - .03), 3, bytes([0x80, k, 0]))]
        t += d
    ev += [(tick(t + 2.5), 2, bytes([0xB0, 64, 0]))]
    ev.sort(key=lambda e: (e[0], e[1])); tr = bytearray(vlq(0) + bytes([0xFF, 0x51, 3]) + (500000).to_bytes(3, 'big')); now = 0
    for tt, _, dd in ev: tr += vlq(tt - now) + dd; now = tt
    tr += vlq(0) + bytes([0xFF, 0x2F, 0])
    open(path, 'wb').write(b'MThd' + (6).to_bytes(4, 'big') + bytes([0, 0, 0, 1]) + (480).to_bytes(2, 'big') + b'MTrk' + len(tr).to_bytes(4, 'big') + bytes(tr))
    return t
FS, GU = K.fluidsynth(); GRAND = os.path.join(K.FS_DIR, 'piano', 'salamander.sf2')
os.makedirs(os.path.join(OUT, 'stems'), exist_ok=True)
def render(name, seq):
    p = os.path.join(OUT, 'stems', name); end = midi(p + '.mid', seq)
    subprocess.run([FS, '-ni', '-q', '-g', '0.5', '-r', str(SR), '-o', 'synth.reverb.room-size=0.5', '-o', 'synth.reverb.level=0.35',
                    '-o', 'synth.reverb.width=0.9', '-O', 'float', '-F', p + '.wav', GRAND, p + '.mid'], check=True, capture_output=True)
    total = end + 3.0
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p + '.wav', '-t', f'{total:.2f}', '-af',
                    f'afade=t=out:st={total - 1.2:.2f}:d=1.2,loudnorm=I=-16:TP=-1.5:LRA=11:linear=true,aresample={SR}', '-ac', '2',
                    os.path.join(OUT, name + '.wav')], check=True)
    print(f'{name}.wav  {total:.1f} s  (chords end {end:.2f} s)')
if __name__ == '__main__':
    render('cadence', [('Am', 2), ('G', 2), ('F', 2), ('E', 2), ('Am', 4)])
    render('cadence-2x', [('Am', 2), ('G', 2), ('F', 2), ('E', 2)] * 2 + [('Am', 4)])
    render('e7-hold', [('E7', 6)])
    render('e7-to-am', [('E7', 4), ('Am', 4)])
    render('am', [('Am', 4)])
