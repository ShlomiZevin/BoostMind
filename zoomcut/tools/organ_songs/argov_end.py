"""Alla's fourth lesson - THE END: she plays "מה לך ילדה" and he sings. Rebuilt from the published score (avivmusic.com,
arr. Tom Cohen: A minor, 6/8 slow rock, one chord a bar) after his note on the first try (2026-12-15: "it comes in late, it
doesn't flow, 'על מה את חולמת אני גם חולם' is a mess"): the pickup "מה לך יל-" is the last three eighths of an E bar, every
note and rhythm from the score's voice line (the G melisma on "חולמת", "אני גם חולם" = F F G A | E), the closing tag
"אני גם חולם" with the score's ornaments and molto rit. Tempo = the recording's (64.76 dotted-quarter bpm).
She plays it as a trained pianist: a broken-chord left hand, a sixth under held notes, short runs in his rests, octaves the
second time, a rolled last chord.     python tools/organ_songs/argov_end.py <out folder>"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import argov_play as A          # the sounds, the MIDI writer, the chords (C), m()
m, C = A.m, A.C
BAR6 = A.BAR / 2; E = BAR6 / 6; LEAD = 0.25
def warp(x, rit_from):           # x in eighths -> seconds; a molto rit. from rit_from on
    extra = 0 if x <= rit_from else 0.55 * (x - rit_from) ** 2 / 6
    return LEAD + (x + extra) * E
# ---- the voice line (bar-relative eighth, length, note) - from the score; she plays it an octave as written (A4 = the score's A4)
PICK = [(3, 1, 'A4'), (4, 1, 'B4'), (5, 1, 'C5')]                                      # מה לך יל- / מה לך קט-
R = {
 'dah':   [(0, 6, 'A4')],                                                               # -דה / -נה
 'nah':   [(0, 6, 'A4')],                                                               # -נה (round 4, 2026-12-27: "an extra show-off note at the end of קטנה" - plain, no ornament, no harmony note)
 # these two lines are sung AS THE RECORDING HAS THEM, not as the score (his note 2026-12-15, second round: "על מה את חולמת
 # אני גם חולם - a real mess, learn from the original"): read off Argov's voice drawn over the grid (scratchpad roll.png) -
 # a scoop into "על מה", "את" half an eighth late, "חו" just before the bar line, "ל" after it, the G melisma, and
 # "אני גם חו-" F F G A with "חו" over the bar line, then D# -> E
 # THE SCORE'S notes and rhythm, plain, with the score's F under "וליבי" - his pick 2026-12-15 (A/B/C samples: "A and C are
 # perfect"; B = the recording's late syllables + ornaments was not). An earlier try added the score's ornaments here - "too many"
 'al':    [(2, 1, 'A4'), (3, 1, 'A4'), (4, 1, 'B4'), (5, 1, 'C5')],                    # על מה את חו-
 'mel':   [(0, 1, 'B4'), (1, 5, 'G4')],                                                # -ל-מת
 'ani':   [(2, 1, 'F4'), (3, 1, 'F4'), (4, 1, 'G4'), (5, 1, 'A4')],                    # ול-יבי גם חו-
 'lam':   [(0, 6, 'E4')],                                                              # -לם
}
ROUND = [('Am', R['dah']), ('Am', PICK), ('F', R['nah']), ('F', R['al']), ('G', R['mel']), ('F', R['ani']), ('E', R['lam'])]
ROUND2 = [('Am', R['dah']), ('Am', PICK), ('F', R['nah']), ('F', R['al']), ('G', R['mel']), ('F', R['ani']), ('E', R['lam'])]
TAG = [('E', [(2.5, .5, 'A4'), (3, 1, 'A4'), (4, 1, 'A4'), (5, 1, 'C5')]),        # וליבי גם חו-
       ('Am', [(0, 6, 'E5')]),                                                       # -לם  (round 4: the score's run here -> single notes)
       ('Am', [(0, 3, 'D5'), (3, 3, 'C5')]),
       ('Am', [(0, 6, 'A4')])]
# round 4 (his note 2026-12-27: "על מה את חולמת - way too complicated, single notes; אני גם חולם the same"): these lines are
# the melody ALONE - no sixth under a held note, no octave the second time
PLAIN = [R['nah'], R['al'], R['mel'], R['ani'], R['lam']] + [mel for _, mel in TAG]
# her own bars in: the intro's last figure (F, then E rising), then the E bar that holds his pickup
LEADIN = [('F', [(0, 6, 'F4')]),
          ('F', [(0, 3, 'F4'), (3, 1, 'F4'), (4, 1, 'G4'), (5, 1, 'F4')]),
          ('E', [(0, .75, 'E4'), (.75, .25, 'E4'), (1, 2, 'E4'), (3, .75, 'G#4'), (3.75, .25, 'G#4'), (4, 2, 'G#4')]),
          ('E', [(0, 3, 'B4')] + PICK + [(3, 1, 'C5'), (4, 1, 'D5'), (5, 1, 'E5')])]
FILL = {   # her runs in his rests (the first three eighths of a pickup bar), over the chord there
 'Am': [(0, .5, 'E5'), (.5, .5, 'D5'), (1, .5, 'C5'), (1.5, .5, 'B4'), (2, 1, 'G#4')],
 'E':  [(0, .5, 'G#4'), (.5, .5, 'B4'), (1, .5, 'D5'), (1.5, .5, 'C5'), (2, 1, 'B4')],
 'F':  [(0, .5, 'C5'), (.5, .5, 'F5'), (1, 1, 'E5')],
}
def six_below(note, chord):
    """a chord tone 7-9 semitones under the melody note (a sixth), else a third"""
    tones = [m(x) % 12 for x in C[chord][2].split()]; k = m(note)
    for d in (9, 8, 7, 4, 3):
        if (k - d) % 12 in tones: return k - d
def song(bars, octave_from=10 ** 9, rit_from=None):
    """bars: [(chord, [(eighth, len, note)], fill?)] -> notes per part"""
    rng = np.random.default_rng(11); n = {'lh': [], 'mel': [], 'pad': [], 'gbass': []}; drums = []; ped = []
    rf = rit_from * 6 if rit_from is not None else 10 ** 9
    T = lambda b, e: warp(b * 6 + e, rf)
    for b, (ch, mel, fill) in enumerate(bars):
        halves = [(0, 6, ch)] if '|' not in ch else [(0, 3, ch.split('|')[0]), (3, 3, ch.split('|')[1])]
        t0 = T(b, 0); ped.append(t0)
        for h0, hl, hc in halves:
            bs, arp, rh = C[hc]; a = [m(x) for x in arp.split()]; th = T(b, h0); te = T(b, h0 + hl)
            if h0: ped.append(th)
            n['lh'] += [(th, te - th, m(bs) + 12, 74), (th, te - th, m(bs), 50)]
            for k, p in ((1, a[0]), (2, a[1]), (3, a[2]), (4, a[1]), (5, a[0])):
                if h0 <= k < h0 + hl and not (hl == 3 and k == h0): n['lh'].append((T(b, k), (T(b, k + 1.6) - T(b, k)), p, 46 + (6 if k == 3 else 0) + int(rng.integers(-3, 4))))
            n['pad'] += [(th, te - th, m(x), 58) for x in rh.split()]
        bs = C[halves[0][2]][0]; bs2 = C[halves[-1][2]][0]
        n['gbass'] += [(t0, (T(b, 3) - t0) * .9, m(bs) + 12, 88), (T(b, 3), (T(b, 6) - T(b, 3)) * .8, m(bs2) + 12, 70)]
        drums += [(T(b, k), .1, 42, 30 + (10 if k in (0, 3) else 0)) for k in range(6)] + [(t0, .2, 36, 76), (T(b, 3), .2, 38, 62)]
        notes = list(mel) + (FILL.get(ch.split('|')[0], []) if fill else [])
        for e, ln, nt in notes:
            t, d = T(b, e), (T(b, e + ln) - T(b, e)) * .96; v = 84 if ln >= 1 else 72
            v = int(v + rng.integers(-3, 4)); k = m(nt)
            n['mel'].append((t, d, k, v))
            plain = any(mel is x for x in PLAIN)
            if b >= octave_from and not plain: n['mel'].append((t, d, k + 12, v - 16))
            if ln >= 3 and not plain: n['mel'].append((t + .03, d, six_below(nt, ch.split('|')[0 if e < 3 else -1]), v - 22))
    end = T(len(bars), 0)
    # the last chord, rolled from A3 to A5, held
    for i, x in enumerate('A2 E3 A3 C4 E4 A4 C5 E5 A5'.split()): n['mel'].append((end + .07 * i, 5.0, m(x), 50 + 3 * i))
    n['lh'].append((end, 5.0, m('A1'), 64)); ped.append(end); drums.append((end, .3, 49, 46))
    return n, drums, ped, end
def render(name, bars, octave_from=10 ** 9, rit_from=None):
    n, drums, ped, end = song(bars, octave_from, rit_from); total = end + 5.5
    # the piano with a pedal change on every bar
    p = os.path.join(A.OUT, 'stems', name + '-piano'); A.midi(p + '.mid', [(0, 0, n['lh'] + n['mel'], {91: 48})], ped, end)
    import subprocess
    subprocess.run([A.FS, '-ni', '-q', '-g', '0.5', '-r', str(A.SR), '-o', 'synth.reverb.room-size=0.55', '-o', 'synth.reverb.level=0.38',
                    '-o', 'synth.reverb.width=0.9', '-O', 'float', '-F', p + '.wav', A.GRAND, p + '.mid'], check=True, capture_output=True)
    yy = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p + '.wav', '-ac', '2', '-ar', str(A.SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)
    y = np.zeros((int(total * A.SR), 2)); k = min(len(yy), len(y)); y[:k] = yy[:k]; y /= np.sqrt(np.mean(y ** 2)) + 1e-9
    y = y + A.db(-13) * A.play(name + '-str', A.GU, [(0, 48, n['pad'], {91: 70, 11: 90})], total, room=(.7, .5))
    y = y + A.db(-10) * A.play(name + '-bass', A.GU, [(0, 33, n['gbass'], {91: 10})], total) + A.db(-12) * A.play(name + '-dr', A.GU, [(9, 0, drums, {91: 40})], total)
    f = int(1.5 * A.SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5; y = y / np.abs(y).max() * .7
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(A.SR), '-ac', '2', '-i', '-', '-af',
                    f'acompressor=threshold=-20dB:ratio=1.8:attack=25:release=250,loudnorm=I=-16:TP=-1.5:LRA=11:linear=true,aresample={A.SR}',
                    os.path.join(A.OUT, name + '.wav')], input=y.astype(np.float32).tobytes(), check=True)
    return end, total
if __name__ == '__main__':
    lead = [(c, mel, False) for c, mel in LEADIN]
    r1 = [(c, mel, c == 'Am' and mel is PICK) for c, mel in ROUND]
    r2 = [(c, mel, c == 'Am' and mel is PICK) for c, mel in ROUND2]
    tag = [(c, mel, False) for c, mel in TAG]
    once = lead + r1 + tag
    twice = lead + r1 + [('E', PICK, True)] + r2 + tag
    sing_at = LEAD + (3 * 6 + 3) * E
    for name, bars, octv in (('end-once', once, 10 ** 9), ('end-twice', twice, len(lead) + len(r1) + 1)):
        end, total = render(name, bars, octv, rit_from=len(bars) - 2)
        print(f'{name}: {total:.1f} s, he sings "מה לך יל-" from {sing_at:.2f} s, "דה" on {LEAD + 24 * E:.2f} s, last chord {end:.2f}')
