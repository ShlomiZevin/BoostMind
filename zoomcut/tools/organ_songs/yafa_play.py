"""אהבה בת עשרים (Brel / Jouannest, Hebrew Naomi Shemer; "יפה שלי") - the chorus on the home keyboard, the organ teacher's
third lesson (his ask, 2026-12-14). Measured from Yishai Levi's performance he downloaded: F# minor, 108 bpm 4/4, chorus =
F#m | F#m | G#m7b5 | C#7 | F#m F#m/E | D Bm | C#7sus4 C#7 | F#m; melody = his sung line (the same in all three choruses, and the song's
own opening plays it).   python tools/organ_songs/yafa_play.py <out folder> [--key 0] [--bpm 108]
Writes full.wav (the one to film with: opening, the chorus with her playing the melody, the opening again), sing.wav (opening, accompaniment to sing on, the opening again; no melody under the singing), play.wav (she plays
the chorus herself, no words) and play-rhythm.wav. Sounds as maohav_play.py (Salamander Grand CC BY 3.0 + GeneralUser GS)."""
import os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import organ as K
def arg(k, d): return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
OUT = sys.argv[1]; KEY = int(arg('--key', 0)); BPM = float(arg('--bpm', 108))
U = 60 / BPM / 4                       # a sixteenth; 16 to a bar
LEAD = 0.25
SR = K.SR
P = {n: i for i, n in enumerate('C Db D Eb E F Gb G Ab A Bb B'.split())}
P.update({'C#': 1, 'D#': 3, 'F#': 6, 'G#': 8, 'A#': 10})
def m(s): return P[s[:-1]] + 12 * (int(s[-1]) + 1)
def ms(s): return [m(x) for x in s.split()]
# each chord: the bass, the left hand's broken chord, the right hand's soft middle chord
C = {
 'F#m':  ('F#1', 'C#3 F#3 A3 C#4 A3 F#3 C#3', 'C#4 F#4 A4'),
 'E':    ('E2',  'B2 E3 G#3 B3 G#3 E3 B2',    'B3 E4 G#4'),
 'E/G#': ('G#1', 'B2 E3 G#3 B3 G#3 E3 B2',    'B3 E4 G#4'),
 'F#m/E': ('E2', 'C#3 F#3 A3 C#4 A3 F#3 C#3', 'C#4 F#4 A4'),
 'G#m7b5': ('G#1', 'D3 F#3 B3 D4 B3 F#3 D3',  'B3 D4 F#4'),
 'C#7sus4': ('C#2', 'G#2 B2 F#3 G#3 F#3 B2 G#2', 'B3 F#4 G#4'),
 'C#7':  ('C#2', 'G#2 B2 F3 G#3 F3 B2 G#2',   'B3 F4 G#4'),
 'D':    ('D2',  'A2 D3 F#3 A3 F#3 D3 A2',    'A3 D4 F#4'),
 'Bm':   ('B1',  'F#2 B2 D3 F#3 D3 B2 F#2',   'B3 D4 F#4'),
}
def bar(*c): return [(0, 16, c[0])] if len(c) == 1 else [(0, 8, c[0]), (8, 8, c[1])]
CHORUS = [bar('F#m'), bar('F#m'), bar('G#m7b5'), bar('C#7'), bar('F#m', 'F#m/E'), bar('D', 'Bm'), bar('C#7sus4', 'C#7'), bar('F#m')]
# the melody, (sixteenth, length, notes, loudness) per bar. ONE NOTE PER SYLLABLE, where HE puts it (read off his separated
# voice on the beat grid - spectrogram + pitch, two choruses that agree). "יָ-" is ON the first beat of bar 1, not a pickup.
CHORUS_MEL = [
 [(0,3,'C#5',82),(4,1,'C#5',76),(5,4,'D5',80),(9,1,'C#5',66),(10,2,'C#5',72),(12,4,'C#5',80)],          # יָ-פָה שֶׁ-לִּי
 [(6,2,'C#5',74),(8,3,'C#5',78),(11,1,'C#5',68),(12,5,'C#5',80)],                                       # אַתְּ יְ-חִי-דָה
 [(1,1,'C#5',66),(2,4,'E5',86),(6,2,'D5',76),(8,3,'C#5',74),(11,1,'C#5',68),(12,4,'B4',76)],            # וּמְ-כֻ-שָּׁ-פָה שֶׁ-לִּי
 [(0,2,'C#5',66),(2,4,'B4',68),(6,2,'A#4',68),(8,2,'C#5',80),(10,1,'B4',66),(11,1,'B4',68),(12,2,'C#5',78),(14,2,'B4',72)],  # מְאוֹר הַ-שַּׁ-חַר עַד
 [(0,2,'C#5',68),(2,2,'D5',80),(4,2,'C#5',74),(6,5,'B4',78),(11,5,'A4',76)],                            # לְ-בוֹא לַיְ-לִי
 [(0,2,'A4',76),(2,2,'A4',68),(4,1,'A4',74),(5,4,'A4',76),(10,4,'A4',80),(14,2,'A4',70)],               # אוֹ-הֵב אוֹ-תָךְ אוֹ-הֵב
 [(0,4,'A4',80),(4,1,'B4',72),(5,1,'C#5',70),(6,4,'A4',76),(10,6,'G#4',76)],                            # עֲדַ-יִן
 [(0,14,'A4',78)],
]
# the opening and the ending = the chorus's own last line (לבוא לילי ... עדיין), with C#7 at the end to lead him in
THEME = CHORUS[4:7] + [bar('F#m', 'C#7')]
THEME_MEL = CHORUS_MEL[4:7] + [[(0,7,'A4',76)]]
FILLS = {0: [(10,2,'F#5',46),(12,3,'C#5',42)], 7: [(8,2,'E5',54),(10,2,'C#5',50),(12,4,'A4',52)]}   # only where he holds a note


def build(BARS, MEL, SING):
    """MEL: (bar, sixteenth, length, notes, loudness)"""
    global rng
    rng = np.random.default_rng(5)
    LAST = len(BARS)
    def t_of(b, u):
        x = b * 16 + u; hold = (LAST - 1) * 16 + 8
        extra = 0.0 if x <= hold else 0.35 * 8 * min(1.0, (x - hold) / 8) ** 2 * 0.35 * 3
        return LEAD + (x + extra) * U
    END = t_of(LAST, 0)
    notes = {'lh': [], 'mid': [], 'mel': [], 'bass': [], 'pad': []}
    def add(part, b, u, d, k, v, roll=0.0):
        t = t_of(b, u) + roll + rng.normal(0, .006)
        notes[part].append((max(0, t), max(.06, t_of(b, u + d) - t), k + KEY, float(np.clip(v + rng.normal(0, 2.5), 12, 124))))
    fill = {(b, int(u)) for b, u, *_ in MEL}
    for b, chords in enumerate(BARS):
        sing = b in SING
        for u0, ln, ch in chords:
            bass, arp, mid = C[ch]; arp = ms(arp); mid = ms(mid); r = m(bass)
            add('lh', b, u0, min(ln, 15.5), r, 62 if sing else 66)
            if u0 == 0: add('lh', b, u0, ln - .5, r + 12, 46)
            for i in range(1, ln // 2):
                add('lh', b, u0 + 2 * i, 2 if i < ln // 2 - 1 else 1.8, arp[(i - 1) % 7], (40 if sing else 44) + (5 if i == 4 else 0) + (2 - abs(i - 3)))
            # the right hand's soft chord on the 2nd and 4th beats
            for u in ([4, 12] if ln == 16 else [u0 + 4]):
                if sing and any(f[0] == b and u - 1 <= f[1] < u + 3 for f in fill): continue
                for j, k in enumerate(mid): add('mid', b, u, 4, k, (45 if sing else 36) + 3 * j, roll=.012 * j)
            for k in mid: add('pad', b, u0, ln + .3, k, 52)
            add('pad', b, u0, ln + .3, r + 12, 50)
            pat = [(0, 5, 0), (6, 2, 0), (8, 5, 0), (14, 2, 7)] if ln == 16 else [(0, 5, 0), (6, 2, 7)]
            for u, d, s in pat: add('bass', b, u0 + u, d - .2, r + 12 + s - (12 if r + 12 + s > 50 else 0), 88 if u % 8 == 0 else 74)
    for b, u, d, s, v in MEL:
        ks = ms(s)
        for j, k in enumerate(ks): add('mel', b, u, d + .15, k, v if j == len(ks) - 1 else v - 16, roll=.01 * j)
    for j, k in enumerate(ms('F#1 C#2 F#2 A2 C#3 F#3 A3 C#4 F#4 A4 C#5 F#5')):
        notes['lh' if j < 5 else 'mid'].append((END + .05 * j, 4.2 - .05 * j, k + KEY, 60 + j * 1.2))
    for k in ms('F#2 A3 C#4 F#4'): notes['pad'].append((END, 3.4, k + KEY, 50))
    notes['bass'].append((END, 3.2, m('F#1') + KEY, 84))
    drums = []
    def hit(b, u, k, v): drums.append((t_of(b, u) + rng.normal(0, .004), .1, k, float(np.clip(v + rng.normal(0, 4), 10, 120))))
    for b in range(LAST):
        for u in range(0, 16, 2): hit(b, u, 42, 52 if u % 4 == 0 else 34)
        for u, v in ((0, 92), (8, 84), (10, 62)): hit(b, u, 36, v)
        for u in (4, 12): hit(b, u, 37, 74)
        if b % 4 == 3:
            for u, k, v in ((13, 47, 56), (14, 45, 64), (15, 43, 70)): hit(b, u, k, v)
    hit(LAST, 0, 49, 70); hit(LAST, 0, 36, 90)
    return notes, drums, t_of, END

# ---- MIDI with a pedal, and the sounds ------------------------------------------------------------------------------
def vlq(n):
    b = [n & 127]; n >>= 7
    while n: b.append((n & 127) | 128); n >>= 7
    return bytes(reversed(b))
def midi(path, tracks, pedal=False):
    """tracks: [(channel, bank, program, notes, {cc: value})]"""
    tick = lambda t: round(t * 960)          # 120 bpm, 480 to a quarter
    ev = []
    for ch, bank, prog, ns, cc in tracks:
        if ch != 9: ev += [(0, 0, bytes([0xB0 | ch, 0, bank])), (0, 1, bytes([0xC0 | ch, prog]))]
        for c, v in cc.items(): ev.append((0, 2, bytes([0xB0 | ch, c, v])))
        for t, d, k, v in ns:
            ev += [(tick(t), 5, bytes([0x90 | ch, int(k), int(v)])), (tick(t + d), 3, bytes([0x80 | ch, int(k), 0]))]
        if pedal:
            for b, cs in enumerate(BARS):
                for u0, ln, _ in cs:
                    t = t_of(b, u0); ev += [(tick(max(0, t - .02)), 2, bytes([0xB0 | ch, 64, 0])), (tick(t + .07), 4, bytes([0xB0 | ch, 64, 100]))]
            ev += [(tick(END - .02), 2, bytes([0xB0 | ch, 64, 0])), (tick(END + .03), 4, bytes([0xB0 | ch, 64, 127])), (tick(END + 4.6), 2, bytes([0xB0 | ch, 64, 0]))]
    ev.sort(key=lambda e: (e[0], e[1])); tr = bytearray(vlq(0) + bytes([0xFF, 0x51, 3]) + (500000).to_bytes(3, 'big')); now = 0
    for t, _, d in ev: tr += vlq(t - now) + d; now = t
    tr += vlq(0) + bytes([0xFF, 0x2F, 0])
    open(path, 'wb').write(b'MThd' + (6).to_bytes(4, 'big') + bytes([0, 0, 0, 1]) + (480).to_bytes(2, 'big') + b'MTrk' + len(tr).to_bytes(4, 'big') + bytes(tr))

FS, GU = K.fluidsynth(); GRAND = os.path.join(K.FS_DIR, 'piano', 'salamander.sf2')
os.makedirs(os.path.join(OUT, 'stems'), exist_ok=True)
def play(name, sf, tracks, pedal=False, room=(.5, .35)):
    p = os.path.join(OUT, 'stems', name); midi(p + '.mid', tracks, pedal)
    subprocess.run([FS, '-ni', '-q', '-g', '0.5', '-r', str(SR), '-o', f'synth.reverb.room-size={room[0]}', '-o', f'synth.reverb.level={room[1]}', '-o', 'synth.reverb.width=0.9',
                    '-O', 'float', '-F', p + '.wav', sf, p + '.mid'], check=True, capture_output=True)
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p + '.wav', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)
    out = np.zeros((int(TOTAL * SR), 2)); n = min(len(y), len(out)); out[:n] = y[:n]
    r = np.sqrt(np.mean(out ** 2)); return out / r            # every part at the same loudness before the mix
db = lambda d: 10 ** (d / 20)
def master(name, y, lufs=-16):
    f = int(1.2 * SR); y = y.copy(); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    y = y / np.abs(y).max() * .7; w = os.path.join(OUT, name)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
                    f'acompressor=threshold=-20dB:ratio=1.8:attack=25:release=250,loudnorm=I={lufs}:TP=-1.5:LRA=11:linear=true,aresample={SR}', w], input=y.astype(np.float32).tobytes(), check=True)

def render(name, BARS_, MEL, SING, rhythm):
    global BARS, END, TOTAL
    BARS = BARS_
    notes, drums, t_of, END = build(BARS_, MEL, SING)
    globals()['t_of'] = t_of
    TOTAL = END + 5.5
    grand = play('piano', GRAND, [(0, 0, 0, notes['lh'] + notes['mid'] + notes['mel'], {91: 45})], True)
    strings = play('strings', GU, [(0, 0, 48, notes['pad'], {91: 70, 11: 90}), (1, 0, 89, notes['pad'], {91: 60, 11: 60})], room=(.7, .5))
    y = grand * db(1) + db(-11) * strings
    if rhythm:
        y = y + db(-8) * play('bass', GU, [(0, 0, 33, notes['bass'], {91: 10})]) + db(-9) * play('drums', GU, [(9, 0, 0, drums, {91: 40})])
    else: y = grand + db(-13) * strings
    master(name + '.wav', y)
    return t_of, END

def main():
    at = lambda bars_mel, start: [(start + i, *x) for i, bm in enumerate(bars_mel) for x in bm]
    # to sing on: the opening theme (4 bars), the chorus, the theme again
    bars = THEME + CHORUS + THEME[:3] + [bar('F#m')]
    mel = at(THEME_MEL, 0) + [(4 + b, *x) for b, l in FILLS.items() for x in l] + at(THEME_MEL, 12)
    t_of, END = render('sing', bars, mel, range(4, 12), True)
    print(f'sing: {END + 5.5:.1f} s; singing from {t_of(4, 0):.2f} s to {t_of(12, 0):.2f} s')
    # THE one he films with: the opening, then she PLAYS the chorus melody while he sings on it, then the opening again
    full = at(THEME_MEL, 0) + at(CHORUS_MEL, 4) + at(THEME_MEL, 12)
    t_of, END = render('full', THEME + CHORUS + THEME[:3] + [bar('F#m')], full, range(4, 12), True)
    print(f'full: {END + 5.5:.1f} s; sing from {t_of(4, 0):.2f} s to {t_of(12, 0):.2f} s')
    # she plays it herself, no words
    bars = [bar('C#7')] + CHORUS
    mel = at(CHORUS_MEL, 1)
    for name, rhythm in (('play', False), ('play-rhythm', True)):
        t_of, END = render(name, bars, mel, (), rhythm)
    print(f'play: {END + 5.5:.1f} s')
if __name__ == '__main__': main()
