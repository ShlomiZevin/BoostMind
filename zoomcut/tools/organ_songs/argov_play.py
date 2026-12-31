"""Alla's fourth lesson (his ask, 2026-12-15): "מה לך ילדה" (Zohar Argov). Measured from the recording he downloaded
(Demucs stems + chroma per beat + the singer's pitch per eighth): A minor, 12/8, 64.76 dotted-quarter bpm (a bar = 3.706 s),
chords change on the half bar. Intro = Am | G | F | E twice; verse 1's last line = Am F | G Am | Am F | G E7 (left on E7 at
"שואל"); chorus = E7 Am | Am F | F G | G E7, twice - the two questions = the same melody (A B C A / A B B A), first over Am,
then over F.
Middle of the lesson: he HUMS, she accompanies - chords only, piano, the song's own 12/8 broken-chord pattern (his word:
"chords that accompany a longer passage, not notes"). The end: she plays the chorus melody + sings (as lessons 2-3).
    python tools/organ_songs/argov_play.py <out folder>"""
import os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import organ as K
OUT = sys.argv[1]; SR = 48000
BAR = 3.706; E = BAR / 12; LEAD = 0.25
P = {n: i for i, n in enumerate('C Db D Eb E F Gb G Ab A Bb B'.split())}; P.update({'C#': 1, 'D#': 3, 'F#': 6, 'G#': 8, 'A#': 10})
def m(s): return P[s[:-1]] + 12 * (int(s[-1]) + 1)
# chord: bass, three notes the left hand breaks, the right hand's soft chord
C = {'Am': ('A1', 'E3 A3 C4', 'A3 C4 E4'), 'G': ('G1', 'D3 G3 B3', 'G3 B3 D4'), 'F': ('F1', 'C3 F3 A3', 'F3 A3 C4'),
     'E': ('E1', 'B2 E3 G#3', 'G#3 B3 E4'), 'E7': ('E1', 'B2 D3 G#3', 'G#3 B3 D4'), 'Dm': ('D2', 'A2 D3 F3', 'F3 A3 D4')}
def bar(a, b=None): return [(0, 12, a)] if b is None else [(0, 6, a), (6, 6, b)]
INTRO = [bar('Am'), bar('G'), bar('F'), bar('E')]
VERSE_END = [bar('Am', 'F'), bar('G', 'Am'), bar('Am', 'F'), bar('G', 'E7')]
CHORUS = [bar('E7', 'Am'), bar('Am', 'F'), bar('F', 'G'), bar('G', 'E7')]
# THE END - she plays the chorus as a trained pianist (his note on the first try, 2026-12-15: "the notes are bad, not in time,
# very plain - she has a diploma, she plays it much more beautifully; the chords are fine"). The melody = the singer's own,
# read off his separated voice per SIXTEENTH (24 to a 12/8 bar), both choruses, with his ornaments (the slide into "מה", the
# chromatic passing note, the G-A trill at the end of "חולמת", A -> D# -> E); every note on the grid. In his rests her right
# hand fills with harmonic-minor runs; the second time the melody is in octaves. (cell, length in cells, note, loudness)
S16 = lambda l: [(c / 2, ln / 2, nt, v) for c, ln, nt, v in l]
MEL1 = [
 [(6, 2, 'A4', 84), (8, 2, 'B4', 80), (10, 2, 'C5', 90), (12, 6, 'A4', 86), (18, 1, 'B4', 62), (19, 1, 'A4', 66)],                  # מה לך יל-דה
 [(5, 1, 'G#4', 62), (6, 2, 'A4', 84), (8, 3, 'B4', 80), (11, 1, 'C5', 86), (12, 1, 'A#4', 70), (13, 7, 'A4', 84)],                   # מה לך קט-נה
 [(4, 2, 'F4', 70), (6, 3, 'A4', 84), (9, 2, 'B4', 80), (11, 2, 'C5', 90), (13, 2, 'B4', 80), (15, 1, 'A4', 74), (16, 1, 'G4', 72),
  (17, 2, 'G#4', 74), (19, 1, 'G4', 76), (20, 1, 'A4', 64), (21, 1, 'G4', 70), (22, 1, 'A4', 64), (23, 1, 'G4', 72)],                # על מה את חו-ל-מת ~
 [(4, 2, 'F4', 72), (6, 3, 'F4', 78), (9, 3, 'G4', 82), (12, 1, 'A4', 84), (13, 2, 'D#4', 74), (15, 6, 'E4', 84)],                   # ... (E held)
]
FILL = [   # her right hand in his rests, over the chord under it
 [(20, 1, 'C5', 58), (21, 1, 'E5', 64), (22, 1, 'D5', 60), (23, 1, 'C5', 58)],                       # bar 1 end (Am)  -> into bar 2
 [(20, 1, 'C5', 58), (21, 1, 'F5', 66), (22, 1, 'E5', 62), (23, 1, 'D5', 58)],                       # bar 2 end (F)
 [],
 [(21, 1, 'G#4', 56), (22, 1, 'B4', 60), (23, 1, 'D5', 64)],                                         # bar 4 end (E7) -> back to the top
]
FILL_NEXT = {0: [(0, 1, 'B4', 56), (1, 1, 'A4', 54), (2, 2, 'G#4', 56)], 1: [(0, 1, 'C5', 56), (1, 2, 'A4', 54)]}
def chorus_mel(start, octave=False):
    out = []
    for i in range(4):
        for c, ln, nt, v in MEL1[i]:
            out.append((start + i, c / 2, ln / 2, nt, v))
            if octave: out.append((start + i, c / 2, ln / 2, nt[:-1] + str(int(nt[-1]) + 1), v - 14))
        for c, ln, nt, v in FILL[i]: out.append((start + i, c / 2, ln / 2, nt, v))
        for c, ln, nt, v in FILL_NEXT.get(i, []): out.append((start + i + 1, c / 2, ln / 2, nt, v))
    return out
# the way in: F, then E with a harmonic-minor run down from E6 to the singer's first note
LEAD_IN = [(1, 0, 1, 'C5', 60), (1, 1, 1, 'A4', 56), (1, 1.5, .5, 'F4', 50), (1, 3, 3, 'C5', 62), (1, 6, 1, 'A5', 58),
           (1, 7.5, .5, 'F5', 54), (1, 9, 1, 'E5', 58), (1, 10, 1, 'C5', 54), (1, 11, 1, 'A4', 52)][:0] + \
          [(1, c / 2, .5, nt, v) for c, nt, v in zip(range(12, 24), 'E6 D6 C6 B5 A5 G#5 F5 E5 D5 C5 B4 G#4'.split(), range(70, 46, -2))]
rng = np.random.default_rng(7)
def build(bars, mel=None, rhythm=False, ring='last'):
    n = {'bass': [], 'lh': [], 'rh': [], 'mel': [], 'pad': [], 'gbass': []}; drums = []; ch_t = []
    T = lambda b, e: LEAD + (b * 12 + e) * E
    for b, cs in enumerate(bars):
        for e0, ln, c in cs:
            bs, arp, rh = C[c]; arp = [m(x) for x in arp.split()]; t0 = T(b, e0); ch_t.append(t0)
            n['bass'].append((t0, ln * E, m(bs) + 12, 72)); n['gbass'].append((t0, ln * E * .9, m(bs) + 12, 88))
            pat = [None, arp[0], arp[1], arp[2], arp[1], arp[0]]
            for k in range(ln):
                p = pat[k % 6]
                if p is not None: n['lh'].append((T(b, e0 + k), E * 1.6, p, 52 + (6 if k % 3 == 0 else 0) + int(rng.integers(-3, 4))))
            for k in (range(0, ln, 3) if not mel else ()):
                for x in rh.split(): n['rh'].append((T(b, e0 + k) + .01, E * 2.6, m(x), (40 if mel else 50) + int(rng.integers(-3, 3))))
            n['pad'] += [(t0, ln * E, m(x), 60) for x in rh.split()]
        if rhythm:
            for k in range(12):
                drums.append((T(b, k), .1, 42, 34 + (10 if k % 3 == 0 else 0)))
            drums += [(T(b, 0), .2, 36, 78), (T(b, 6), .2, 38, 64), (T(b, 9), .2, 36, 50)]
    if mel:
        for b, e, ln, nt, v in mel: n['mel'].append((T(b, e), ln * E * .96, m(nt), v))
    end = T(len(bars), 0)
    if ring:   # held on the next downbeat: the last chord itself (verse 1 hangs on E7), or the chord it resolves to (the end)
        bs, arp, rh = C[bars[-1][-1][2] if ring == 'last' else ring]
        n['bass'].append((end, 4.5, m(bs) + 12, 70)); n['rh'] += [(end, 4.5, m(x), 52) for x in rh.split()]
        n['lh'] += [(end, 4.5, m(x), 50) for x in arp.split()]; n['pad'] += [(end, 4.5, m(x), 55) for x in rh.split()]
        if rhythm: drums.append((end, .3, 49, 50))
        ch_t.append(end)
    return n, drums, end, ch_t
def vlq(x):
    b = [x & 127]; x >>= 7
    while x: b.append((x & 127) | 128); x >>= 7
    return bytes(reversed(b))
def midi(path, tracks, pedal_at=None, end=0):
    tick = lambda t: round(t * 960); ev = []
    for ch, prog, ns, cc in tracks:
        if ch != 9: ev += [(0, 0, bytes([0xB0 | ch, 0, 0])), (0, 1, bytes([0xC0 | ch, prog]))]
        for c, v in cc.items(): ev.append((0, 2, bytes([0xB0 | ch, c, v])))
        for t, d, k, v in ns: ev += [(tick(t), 5, bytes([0x90 | ch, int(k), int(v)])), (tick(t + d), 3, bytes([0x80 | ch, int(k), 0]))]
        if pedal_at:
            for t in pedal_at: ev += [(tick(max(0, t - .02)), 2, bytes([0xB0 | ch, 64, 0])), (tick(t + .07), 4, bytes([0xB0 | ch, 64, 100]))]
            ev.append((tick(end + 4.6), 2, bytes([0xB0 | ch, 64, 0])))
    ev.sort(key=lambda e: (e[0], e[1])); tr = bytearray(vlq(0) + bytes([0xFF, 0x51, 3]) + (500000).to_bytes(3, 'big')); now = 0
    for t, _, d in ev: tr += vlq(t - now) + d; now = t
    tr += vlq(0) + bytes([0xFF, 0x2F, 0])
    open(path, 'wb').write(b'MThd' + (6).to_bytes(4, 'big') + bytes([0, 0, 0, 1]) + (480).to_bytes(2, 'big') + b'MTrk' + len(tr).to_bytes(4, 'big') + bytes(tr))
FS, GU = K.fluidsynth(); GRAND = os.path.join(K.FS_DIR, 'piano', 'salamander.sf2')
os.makedirs(os.path.join(OUT, 'stems'), exist_ok=True)
def play(name, sf, tracks, total, pedal_at=None, end=0, room=(.5, .35)):
    p = os.path.join(OUT, 'stems', name); midi(p + '.mid', tracks, pedal_at, end)
    subprocess.run([FS, '-ni', '-q', '-g', '0.5', '-r', str(SR), '-o', f'synth.reverb.room-size={room[0]}', '-o', f'synth.reverb.level={room[1]}',
                    '-o', 'synth.reverb.width=0.9', '-O', 'float', '-F', p + '.wav', sf, p + '.mid'], check=True, capture_output=True)
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p + '.wav', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)
    out = np.zeros((int(total * SR), 2)); k = min(len(y), len(out)); out[:k] = y[:k]
    return out / (np.sqrt(np.mean(out ** 2)) + 1e-9)
db = lambda d: 10 ** (d / 20)
def render(name, bars, mel=None, rhythm=False, strings=False, ring='last', tail=5.0):
    n, drums, end, ch_t = build(bars, mel, rhythm, ring); total = end + tail
    y = play(name + '-piano', GRAND, [(0, 0, n['bass'] + n['lh'] + n['rh'] + n['mel'], {91: 45})], total, ch_t, end)
    if strings: y = y + db(-12) * play(name + '-str', GU, [(0, 48, n['pad'], {91: 70, 11: 90})], total, room=(.7, .5))
    if rhythm: y = y + db(-9) * play(name + '-bass', GU, [(0, 33, n['gbass'], {91: 10})], total) + db(-11) * play(name + '-dr', GU, [(9, 0, drums, {91: 40})], total)
    f = int(1.5 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5; y = y / np.abs(y).max() * .7
    w = os.path.join(OUT, name + '.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
                    f'acompressor=threshold=-20dB:ratio=1.8:attack=25:release=250,loudnorm=I=-16:TP=-1.5:LRA=11:linear=true,aresample={SR}', w],
                   input=y.astype(np.float32).tobytes(), check=True)
    return end, total
if __name__ == '__main__':
    # the demos under his hum, SHORT (his note 2026-12-31: "not much playing - a few seconds each"; the opening hum has no
    # backing at all): 4 chords down + back to A minor / the verse end hanging on E7 / E7 -> A minor / the two phrases (Am, F)
    for name, bars, ring in (('demo-chords', [bar('Am', 'G'), bar('F', 'E')], 'Am'), ('demo-dominant', [bar('G', 'E7')], 'last'),
                             ('demo-tonic', [bar('E7', 'Am')], 'last'), ('demo-phrases', [bar('E7', 'Am'), bar('Am', 'F')], 'last')):
        end, total = render(name, bars, ring=ring, tail=3.0); print(f'{name}: {total:.1f} s (chords {LEAD:.2f}-{end:.2f})')
    # one chord each (the footage, 2026-12-31: he names / plays the chords at his own pace - each sits on its own word)
    for c in ('Am', 'G', 'F', 'E', 'E7'):
        render('chord-' + c, [bar(c)], ring=None, tail=1.2)
    if 'demos' in sys.argv: sys.exit()
    for name, bars in (('hum-intro', INTRO * 2), ('cadence-song', INTRO), ('hum-verse-end', VERSE_END),
                       ('hum-tonic', [bar('E7', 'Am')]), ('hum-questions', CHORUS[:2])):
        end, total = render(name, bars); print(f'{name}: {total:.1f} s (chords {LEAD:.2f}-{end:.2f})')
    # the end: F, E (her run down), then she plays the chorus melody while he sings; once / twice (octaves the second time)
    lead = [bar('F'), bar('E')]
    # the last chord: rolled up from A3 to A5 and held, as a pianist ends
    roll = lambda nb: [(nb, i * .2, 12, nt, 58 + 3 * i) for i, nt in enumerate('A3 C4 E4 A4 C5 E5 A5'.split())]
    for name, bars, mel in (('end-once', lead + CHORUS, LEAD_IN + chorus_mel(2) + roll(6)),
                            ('end-twice', lead + CHORUS * 2, LEAD_IN + chorus_mel(2) + chorus_mel(6, octave=True) + roll(10))):
        end, total = render(name, bars, mel, rhythm=True, strings=True, ring='Am')
        print(f'{name}: {total:.1f} s, he sings from {LEAD + (2 * 12 + 3) * E:.2f} s, last chord {end:.2f}')
        render(name + '-backing', bars, None, rhythm=True, strings=True, ring='Am')
