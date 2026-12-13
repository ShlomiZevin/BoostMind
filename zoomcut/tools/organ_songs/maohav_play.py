"""מאוהב בגשם, the chorus "מול ביתך" - played WELL (the teacher herself, the sequel; his ask 2026-12-13): a two-hand
keyboard arrangement he sings on top of. Measured from his karaoke file: F minor, 68.5 bpm (a chord a bar, 3.504 s),
Bbm | Fm | C | Fm F7 | Bbm | Fm | C | Fm; the opening = the song's own guitar theme, read off the karaoke.
  python tools/organ_songs/maohav_play.py <out folder> [--key 0] [--bpm 68.5] [--demo = נר-טב alone, for the lesson]
--outro: she plays on after the singing (the theme again, one more bar) before the last chord - for the end poster; everything
up to there stays the same, note for note.
--key: semitones up / down from F minor. The fills sit only where the karaoke has no words.
Writes piano.wav (a real grand + soft strings), organ.wav (the home organ), band.wav (the piano with the keyboard's own
rhythm: drums + bass), stems/ and play.mid. Sounds: Salamander Grand (CC BY 3.0, Alexander Holm - models/organ/piano/
salamander.sf2, freepats.zenvoid.org) + GeneralUser GS."""
import os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import organ as K
def arg(k, d): return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
OUT = sys.argv[1]; KEY = int(arg('--key', 0)); BPM = float(arg('--bpm', 68.5))
U = 60 / BPM / 4                       # a sixteenth; 16 to a bar
LEAD = 0.25                            # silence before the first note
SR = K.SR
OUTRO = '--outro' in sys.argv
class Hand:                            # the small human unevenness; it counts its draws, so --outro never shifts the bars before it
    def __init__(s, seed): s.g = np.random.default_rng(seed); s.n = 0
    def normal(s, a, b): s.n += 1; return s.g.normal(a, b)
    def burn(s, n):
        for _ in range(n): s.normal(0, 1)
BURN = (54, 30)  # what the short ending draws: its chords, its melody
rng = main_hand = Hand(5); outro_hand = Hand(6)
P = {n: i for i, n in enumerate('C Db D Eb E F Gb G Ab A Bb B'.split())}
def m(s): return P[s[:-1]] + 12 * (int(s[-1]) + 1)
def ms(s): return [m(x) for x in s.split()]

# each chord: the bass, the left hand's broken chord, the right hand's soft middle chord
C = {
 'Bbm': ('Bb1', 'F2 Bb2 Db3 F3 Db3 Bb2 F2', 'Db4 F4 Bb4'),
 'Fm':  ('F1',  'C2 F2 Ab2 C3 Ab2 F2 C2',   'C4 F4 Ab4'),
 'C':   ('C2',  'G2 C3 E3 G3 E3 C3 G2',     'C4 E4 G4'),
 'C7':  ('C2',  'G2 Bb2 E3 G3 E3 Bb2 G2',   'Bb3 E4 G4'),
 'F7':  ('F1',  'C2 F2 A2 Eb3 A2 F2 C2',    'C4 Eb4 A4'),
 'Db':  ('Db2', 'Ab2 Db3 F3 Ab3 F3 Db3 Ab2', 'Db4 F4 Ab4'),
 'Eb':  ('Eb2', 'Bb2 Eb3 G3 Bb3 G3 Eb3 Bb2', 'Bb3 Eb4 G4'),
}
# bar -> [(sixteenth, length, chord)]
BARS = [[(0, 16, 'Bbm')], [(0, 8, 'Fm'), (8, 8, 'Db')], [(0, 8, 'Bbm'), (8, 8, 'Eb')], [(0, 8, 'Fm'), (8, 8, 'F7')],   # the opening
        [(0, 16, 'Bbm')], [(0, 16, 'Fm')], [(0, 8, 'C'), (8, 8, 'C7')], [(0, 8, 'Fm'), (8, 8, 'F7')],                  # מול ביתך ... מאוהב
        [(0, 16, 'Bbm')], [(0, 16, 'Fm')], [(0, 8, 'C'), (8, 8, 'C7')], [(0, 16, 'Fm')],                                # אין מילים ... שובר
        [(0, 8, 'Bbm'), (8, 8, 'C7')]]                                                                                  # the ending, then the last Fm
SING = range(4, 12)
# the right hand's melody: (bar, sixteenth, length, notes, loudness)
MEL = [
 # the pickup + the song's own opening theme
 (0,0,3,'Db5',84),(0,3,1,'C5',66),(0,4,2,'Bb4',74),(0,6,1,'Bb4',62),(0,7,2,'Ab4',60),(0,9,1,'Ab4',58),(0,10,1,'Bb4',70),(0,11,1,'Ab4',60),(0,12,3,'Bb4',74),(0,15,1,'Ab4',60),
 (1,1,1,'C5',72),(1,2,.5,'Db5',70),(1,2.5,.5,'C5',66),(1,3,1,'Bb4',68),(1,4,3,'Ab4',76),(1,7,2,'G4',60),(1,9,1,'Ab4',66),(1,10,2,'Ab4',70),(1,12,3,'Ab4',72),(1,15,1,'G4',60),
 (2,0,2,'Db4 Bb4',80),(2,2,1,'Bb4',64),(2,3,1,'Ab4',66),(2,4,1.6,'G4',70),(2,5.6,.4,'Ab4',60),(2,6,1,'G4',64),(2,7,1,'F4',62),(2,8,3,'Eb4 G4',72),(2,11,1,'G4',58),(2,12,2,'G4 Bb4',72),(2,14,.5,'Ab4',66),(2,14.5,.5,'G4',62),(2,15,1,'F4',62),
 (3,0,6,'Ab4 F5',80),
 (3,8,1,'A4',66),(3,9,1,'Bb4',68),(3,10,1,'C5',72),(3,11,1,'Eb5',76),(3,12,.5,'Db5',74),(3,12.5,.5,'C5',70),(3,13,1,'Bb4',68),(3,14,2,'A4 C5',72),
 # after נרטב
 (5,10,1,'C5',66),(5,11,1,'F5',72),(5,12,.5,'G5',74),(5,12.5,.5,'Ab5',78),(5,13,1,'G5',74),(5,14,1,'F5',70),(5,15,1,'Db5',66),(6,0,3,'C5 E5',70),
 # after מאוהב - the turn back, in the song's own colour (F, the raised third)
 (7,9,1,'A4',66),(7,10,.5,'Bb4',68),(7,10.5,.5,'C5',70),(7,11,1,'Db5',74),(7,12,.5,'Eb5',78),(7,12.5,.5,'Db5',74),(7,13,1,'C5',72),(7,14,1,'Bb4',68),(7,15,1,'A4',66),
 # two small answers inside the second half
 (8,13,1,'F5',52),(8,14,2,'Db5',50),
 (10,0,2,'E5',54),(10,14,1,'Bb4',56),(10,15,1,'G4',54),
 # after שובר - the theme again, down to the end
 (11,8,2,'C5 Ab5',76),(11,10,1,'G5',68),(11,11,1,'F5',68),(11,12,2,'Ab4 Eb5',72),(11,14,1,'Db5',66),(11,15,1,'C5',64),
 (12,0,3,'F4 Db5',78),(12,3,1,'C5',66),(12,4,2,'Db4 Bb4',72),(12,6,1,'Ab4',62),(12,7,1,'Bb4',64),(12,8,2,'E4 G4',70),(12,10,1,'Ab4',62),(12,11,1,'G4',62),(12,12,2,'E4 Bb4',66),(12,14,2,'E4 G4',60),
]
ENDBAR = 12                              # the singing is over, the ending starts
if OUTRO:
    old = [x for x in MEL if x[0] == ENDBAR]
    BARS[ENDBAR:] = [[(0, 16, 'Bbm')], [(0, 8, 'Fm'), (8, 8, 'C7')]]
    MEL = ([x for x in MEL if x[0] < ENDBAR] + [(12, *x[1:]) for x in MEL if x[0] == 0]
           + [(13, *x[1:]) for x in MEL if x[0] == 1 and x[1] < 8] + [(13, *x[1:]) for x in old if x[1] >= 8])
LASTBAR = len(BARS)

def t_of(bar, u):
    """A player breathes: the last two beats before the final chord slow down a little."""
    x = bar * 16 + u; hold = (LASTBAR - 1) * 16 + 8
    extra = 0.0
    if x > hold: extra = 0.30 * ((x - hold) / 8) ** 2 * 8 * 0.35 if x <= hold + 8 else 0.30 * 8 * 0.35
    return LEAD + (x + extra) * U
END = t_of(LASTBAR, 0)

notes = {'lh': [], 'mid': [], 'mel': [], 'bass': [], 'pad': [], 'organ_hold': []}
def add(part, bar, u, d, k, v, roll=0.0):
    t = t_of(bar, u) + roll + rng.normal(0, .006)
    e = t_of(bar, u + d)
    notes[part].append((max(0, t), max(.06, e - t), k + KEY, float(np.clip(v + rng.normal(0, 2.5), 12, 124))))

fill = {(b, int(u)) for b, u, *_ in MEL}
for b, chords in enumerate(BARS):
    if OUTRO and b == ENDBAR: rng = outro_hand
    sing = b in SING
    for u0, ln, ch in chords:
        bass, arp, mid = C[ch]; arp = ms(arp); mid = ms(mid); r = m(bass)
        # left hand: the bass, then the broken chord in eighths
        add('lh', b, u0, min(ln, 15.5), r, 62 if sing else 66)
        if u0 == 0: add('lh', b, u0, ln - .5, r + 12, 46)
        for i in range(1, ln // 2):
            k = arp[(i - 1) % 7] if ln == 16 else arp[(i - 1)]
            add('lh', b, u0 + 2 * i, 2 if i < ln // 2 - 1 else 1.8, k, (40 if sing else 44) + (5 if i == 4 else 0) + (2 - abs(i - 3)))
        # right hand under the singing: a soft chord on the 2nd and 4th beats, out of the way of the fills
        if sing:
            for u in ([4, 12] if ln == 16 else [u0 + 4] if u0 else [4]):
                busy = any(f[0] == b and u - 1 <= f[1] < u + 3 for f in fill)
                if busy: continue
                for j, k in enumerate(mid): add('mid', b, u, 4, k, 45 + 3 * j, roll=.012 * j)
            if u0 == 0 and (b, 0) not in fill:
                for j, k in enumerate(mid): add('mid', b, 0, 4, k, 50 + 3 * j, roll=.014 * j)
        # the soft strings behind (and the organ's held left-hand chord)
        for k in mid: add('pad', b, u0, ln + .3, k, 52); 
        add('pad', b, u0, ln + .3, r + 12, 50)
        for k in mid: add('organ_hold', b, u0, ln - .25, k - 12 if k - 12 >= 50 else k, 54)
        # the rhythm version's bass: long, a push into the 3rd beat
        pat = [(0, 5, 0), (6, 2, 0), (8, 5, 0), (14, 2, 7)] if ln == 16 else [(0, 5, 0), (6, 2, 7)]
        for u, d, s in pat: add('bass', b, u0 + u, d - .2, r + 12 + s - (12 if r + 12 + s > 50 else 0), 88 if u % 8 == 0 else 74)
if OUTRO: rng = main_hand; rng.burn(BURN[0])
for b, u, d, s, v in MEL:
    if OUTRO and b == ENDBAR: rng = outro_hand
    ks = ms(s)
    for j, k in enumerate(ks):
        add('mel', b, u, d + .15, k, v if j == len(ks) - 1 else v - 16, roll=.01 * j)
    if v >= 78 and d >= 2:                 # a quick grace note from above into the long ones
        t, dd, k, vv = notes['mel'][-1]; notes['mel'].append((max(0, t - .055), .06, k + 1 if (k - KEY) % 12 in (0, 7) else k + 2, vv - 22))
# "נר-טָ-אב" exactly as HE sings it (his own take over the track, Drop "מורה נגינה" rec-143733.m4a, 2026-12-13 - CREPE on his
# separated voice, seconds on the track's clock): נר = G, then a half step down to Gb; טָ = F, another half step; אב = a fast slide
# down to C, held, a small turn around it at the end. An octave above his voice. (Before that I had guessed Db -> C: wrong notes.)
NAR = [(17.23, .20, 'G5', 98), (17.43, .22, 'Gb5', 90), (17.85, .44, 'F5', 102), (18.28, .06, 'Eb5', 76), (18.335, .06, 'Db5', 78),
       (18.39, .84, 'C5', 100), (19.22, .13, 'Db5', 74), (19.35, .32, 'C5', 82)]
sung = lambda t: LEAD + (t - .25) * 68.5 / BPM
for t, d, n, v in NAR: notes['mel'].append((sung(t), d * 68.5 / BPM, m(n) + KEY, v))
REPEDAL = [sung(17.43), sung(18.39)]                     # each half step clean of the one before
# the last chord, rolled from the bottom up
for j, k in enumerate(ms('F1 C2 F2 Ab2 C3 F3 Ab3 C4 F4 Ab4 C5 F5')):
    notes['lh' if j < 5 else 'mid'].append((END + .05 * j, 4.2 - .05 * j, k + KEY, 60 + j * 1.2))
for k in ms('F2 Ab3 C4 F4'): notes['pad'].append((END, 3.4, k + KEY, 50)); notes['organ_hold'].append((END, 3.2, k + KEY, 54))
notes['bass'].append((END, 3.2, m('F1') + KEY, 84))
TOTAL = END + 5.5

if OUTRO: rng = main_hand; rng.burn(BURN[1])
drums = []
def hit(b, u, k, v): drums.append((t_of(b, u) + rng.normal(0, .004), .1, k, float(np.clip(v + rng.normal(0, 4), 10, 120))))
for b in range(LASTBAR):
    if b < 2: 
        for u in range(0, 16, 2): hit(b, u, 42, 34 + (8 if u % 4 == 0 else 0))
        continue
    for u in range(0, 16, 1 if b in (8, 9, 10, 11) else 2): hit(b, u, 42, (52 if u % 4 == 0 else 42 if u % 2 == 0 else 26))
    for u, v in ((0, 92), (7, 58), (8, 84), (10, 66)): hit(b, u, 36, v)
    for u in (4, 12): hit(b, u, 37 if b < 8 else 38, 74)
    if b in (3, 7, 11):
        for u, k, v in ((13, 47, 62), (14, 45, 70), (15, 43, 78)): hit(b, u, k, v)
    if b in (4, 8): hit(b, 0, 49, 66)
hit(LASTBAR, 0, 49, 76); hit(LASTBAR, 0, 36, 92)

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
            for t in REPEDAL: ev += [(tick(t - .02), 2, bytes([0xB0 | ch, 64, 0])), (tick(t + .07), 4, bytes([0xB0 | ch, 64, 100]))]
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
def main():
    grand = play('piano', GRAND, [(0, 0, 0, notes['lh'] + notes['mid'] + notes['mel'], {91: 45})], True)
    strings = play('strings', GU, [(0, 0, 48, notes['pad'], {91: 70, 11: 90}), (1, 0, 89, notes['pad'], {91: 60, 11: 60})], room=(.7, .5))
    org = play('organ', GU, [(0, 0, 17, notes['mel'] + [n for n in notes['mid']], {91: 45, 1: 18}), (1, 0, 16, notes['organ_hold'], {91: 45, 1: 25, 11: 62}),
                             (2, 0, 32, [(t, d, k + (12 if k < 36 else 0), v + 22) for t, d, k, v in notes['lh'] if k < 38 + KEY], {91: 25}),
                             (3, 0, 17, [(t, d * .8, k, v * .8) for t, d, k, v in notes['lh'] if k >= 38 + KEY], {91: 45, 11: 70})])
    bass = play('bass', GU, [(0, 0, 33, notes['bass'], {91: 10})])
    dr = play('drums', GU, [(9, 0, 0, drums, {91: 40})])
    master('piano.wav', grand + db(-13) * strings)
    master('organ.wav', org + db(-17) * strings)
    master('band.wav', grand * db(1) + db(-11) * strings + db(-8) * bass + db(-9) * dr)
    print(f'{TOTAL:.1f} s; the singing starts at {t_of(4, 0):.2f} s; the last chord {END:.2f} s; key {KEY:+d}')
def demo():
    """--demo: the teacher shows the pupil the way down in נר-טב, keys only (no rhythm): 1 the notes alone, slowly (נר = G, Gb;
    טָ = F; אב = C); 2 the same with the chords (Bbm, then Fm on the טָ); 3 at the real speed, with the slide and the turn."""
    global TOTAL
    slow = [(.1, .80, m('G5'), 92), (.92, .95, m('Gb5'), 88), (1.95, 1.0, m('F5'), 98), (2.98, 2.0, m('C5'), 92)]
    chords = [(.1 + .012 * j, 1.8, k, 36) for j, k in enumerate(ms('Bb2 F3 Db4'))] + [(1.95 + .012 * j, 3.0, k, 36) for j, k in enumerate(ms('F2 F3 Ab3'))]
    real = [(t - 17.13, d, m(n), v) for t, d, n, v in NAR] + [(17.23 - 17.13 + .012 * j, .6, k, 34) for j, k in enumerate(ms('Bb2 F3 Db4'))] + [(17.80 - 17.13 + .012 * j, 2.6, k, 36) for j, k in enumerate(ms('F2 F3 Ab3'))]
    one, two, turn = slow, chords + slow, real
    for name, ns, length in (('demo-1-notes', one, 5.8), ('demo-2-chords', two, 5.8), ('demo-3-turn', turn, 4.4)):
        TOTAL = length
        ns = [(t, d, k + KEY, v) for t, d, k, v in ns]
        y = play(name, GRAND, [(0, 0, 0, ns, {91: 45})])
        master(name + '.wav', y, -18)
if __name__ == '__main__': demo() if '--demo' in sys.argv else main()
