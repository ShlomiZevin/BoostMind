"""A cheap home organ that plays along with his sung melody - for the "organ teacher and the kid" video.
  python tools/organ.py <sung take: audio or video> <out folder> [--kid 0..1] [--seed N] [--octave N]
                        [--no-chords] [--level -8] [--from S] [--to S] [--min-note 0.16] [--every-note]
Writes into <out folder>:
  organ_clean.wav  - the melody right (as the teacher would play it) + a soft left hand (root + fifth)
  organ_kid.wav    - the same notes the way a kid plays them: late, a wrong neighbour note, a stumble and a
                     retry, a note missed, the left hand a beat behind (--kid = how bad, default 0.5)
  mix_clean.wav / mix_kid.wav - his voice + the organ under it, to listen to (the organ ~8 dB under, --level)
  notes.json       - the notes found (time, length, midi) and the key
How: pitch per 10 ms (YIN, numpy only) -> notes (steady stretches, rounded to semitones) -> snapped to the song's
key (a kid's organ plays the scale, not his in-between notes) -> moved up to the organ's middle (a man sings an
octave under it; --octave to move) -> drawbar organ (16' 8' 4' 2 2/3' 2', slow vibrato, key click).
The organ follows his timing exactly - he sings, the kid 'plays'. One clean take of the voice works best (no music
under it); a video works too (its sound is taken)."""
import json, os, subprocess, sys
import numpy as np

SR_IN, SR = 16000, 48000
HOP = 160                     # 10 ms at 16 kHz
def arg(k, d=None): return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d

def load(path, sr, a=None, b=None):
    cmd = ['ffmpeg', '-v', 'error']
    if a is not None: cmd += ['-ss', str(a)]
    if b is not None: cmd += ['-to', str(b)]
    cmd += ['-i', path, '-vn', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).astype(np.float64)

def save(path, x, sr=SR):
    x = np.clip(x, -1, 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', path],
                   input=x.astype(np.float32).tobytes(), check=True)

# ---- pitch: YIN per 10 ms -------------------------------------------------------------------------------------
def yin(x, fmin=70, fmax=800, W=640, thr=0.15):
    n = (len(x) - W - SR_IN // fmin) // HOP
    tmax = SR_IN // fmin
    tmin = SR_IN // fmax
    f0 = np.zeros(n); conf = np.zeros(n); rms = np.zeros(n)
    for i in range(n):
        seg = x[i * HOP: i * HOP + W + tmax]
        w = seg[:W]
        rms[i] = np.sqrt(np.mean(w ** 2))
        # difference function by FFT: d(t) = sum w^2 + sum shifted^2 - 2 * corr
        N = 1 << int(np.ceil(np.log2(len(seg) + W)))
        corr = np.fft.irfft(np.fft.rfft(seg, N) * np.conj(np.fft.rfft(w, N)), N)[:tmax + 1]
        cs = np.concatenate([[0], np.cumsum(seg ** 2)])
        e = cs[np.arange(tmax + 1) + W] - cs[np.arange(tmax + 1)]
        d = cs[W] + e - 2 * corr
        d[0] = 0
        cm = d[1:] * np.arange(1, tmax + 1) / np.maximum(np.cumsum(d[1:]), 1e-12)   # cumulative mean normalised
        cm = np.concatenate([[1], cm])
        below = np.where(cm[tmin:] < thr)[0]
        if len(below):
            t = tmin + below[0]
            while t + 1 <= tmax and cm[t + 1] < cm[t]: t += 1
        else:
            t = tmin + int(np.argmin(cm[tmin:]))
        if 1 <= t < tmax:                       # parabolic refinement
            a, b, c = cm[t - 1], cm[t], cm[t + 1]
            den = a - 2 * b + c
            tt = t + (0.5 * (a - c) / den if abs(den) > 1e-12 else 0)
        else:
            tt = t
        f0[i] = SR_IN / tt; conf[i] = 1 - cm[t]
    voiced = (conf > 0.75) & (rms > max(0.01, 0.12 * np.percentile(rms, 95)))
    midi = np.where(voiced, 69 + 12 * np.log2(np.maximum(f0, 1) / 440), np.nan)
    return midi, rms

def median_nan(m, k=5):
    out = m.copy(); h = k // 2
    for i in range(len(m)):
        w = m[max(0, i - h): i + h + 1]; w = w[~np.isnan(w)]
        if not np.isnan(m[i]) and len(w): out[i] = np.median(w)
    return out

# ---- notes ----------------------------------------------------------------------------------------------------
def notes_from(midi, rms, min_len=0.09, gap_join=0.03):
    m = median_nan(midi, 7)
    # a new syllable on the same note: the loudness dips (an 'l', 'm', 'n' between them) and comes back
    db = 20 * np.log10(np.convolve(rms, np.ones(3) / 3, 'same') + 1e-6)
    dip = np.zeros(len(m), bool)
    for i in range(4, len(m) - 4):
        if db[i] == db[i - 4:i + 5].min() and db[i - 4:i].max() - db[i] > 5 and db[i + 1:i + 5].max() - db[i] > 5:
            dip[i] = True
    notes, cur = [], None             # cur = [start frame, [values]]
    for i, v in enumerate(m):
        if np.isnan(v) or dip[i]:
            if cur: notes.append(cur); cur = None
            continue
        if cur and abs(v - np.median(cur[1][-8:])) > 0.7:
            # a real change only if it holds for 6 frames
            ahead = m[i:i + 6]
            if np.all(~np.isnan(ahead)) and np.all(np.abs(ahead - np.median(cur[1][-8:])) > 0.6):
                notes.append(cur); cur = None
        if cur is None: cur = [i, []]
        cur[1].append(v)
    if cur: notes.append(cur)
    out = []
    for s, vals in notes:
        t, d = s * HOP / SR_IN, len(vals) * HOP / SR_IN
        if d < min_len: continue
        out.append({'t': t, 'd': d, 'pitch': float(np.median(vals))})
    joined = []                       # the same note broken by a consonant = one note
    for n in out:
        if joined and n['t'] - (joined[-1]['t'] + joined[-1]['d']) < gap_join and abs(n['pitch'] - joined[-1]['pitch']) < 0.6:
            joined[-1]['d'] = n['t'] + n['d'] - joined[-1]['t']
        else:
            joined.append(dict(n))
    return joined

MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
NAMES = 'C C# D D# E F F# G G# A A# B'.split()

def key_of(notes):
    h = np.zeros(12)
    for n in notes: h[int(round(n['pitch'])) % 12] += n['d']
    best = None
    for tonic in range(12):
        for mode, prof in (('major', MAJ), ('minor', MIN)):
            r = np.corrcoef(h, np.roll(prof, tonic))[0, 1]
            if best is None or r > best[0]: best = (r, tonic, mode)
    _, tonic, mode = best
    steps = [0, 2, 4, 5, 7, 9, 11] if mode == 'major' else [0, 2, 3, 5, 7, 8, 10]
    return tonic, mode, sorted((tonic + s) % 12 for s in steps)

def snap(p, scale):
    cands = [b + 12 * o for b in scale for o in range(-1, 11)]
    return min(cands, key=lambda c: abs(c - p))

# ---- the organ ------------------------------------------------------------------------------------------------
DRAW = [(0.5, 0.45), (1, 1.0), (2, 0.55), (3, 0.30), (4, 0.22), (6, 0.08)]   # (harmonic of 8', level) - home organ

def organ_note(midi, dur, vel=1.0, rel=0.07):
    f = 440 * 2 ** ((midi - 69) / 12)
    n = int((dur + rel) * SR); t = np.arange(n) / SR
    vib = 1 + 0.0035 * np.sin(2 * np.pi * 5.8 * t)          # slow 'leslie'
    ph = 2 * np.pi * f * np.cumsum(vib) / SR
    y = sum(lv * np.sin(h * ph) for h, lv in DRAW if h * f < SR / 2 - 500)
    env = np.ones(n)
    a = int(0.008 * SR); env[:a] = np.linspace(0, 1, a)
    r0 = int(dur * SR); env[r0:] = np.linspace(1, 0, n - r0) if n > r0 else env[r0:]
    click = np.zeros(n); k = min(n, int(0.004 * SR))
    click[:k] = np.random.default_rng(int(midi * 7)).standard_normal(k) * np.linspace(0.25, 0, k)  # key click
    return (y * env * (1 + 0.15 * np.sin(2 * np.pi * 6.5 * t)) + click) * vel   # + a little tremolo

def render(events, total):
    out = np.zeros(int((total + 1.5) * SR))
    for e in events:
        y = organ_note(e['midi'], e['d'], e.get('vel', 1.0))
        s = max(0, int(e['t'] * SR))
        if s >= len(out): continue
        y = y[:len(out) - s]; out[s:s + len(y)] += y
    peak = np.max(np.abs(out)) or 1
    return out / peak * 0.8

def left_hand(notes, tonic, mode, scale, base=48):
    """One chord per ~2 s: of I IV V (vi / i iv v VI) the one whose notes cover most of what's sung there."""
    if not notes: return []
    deg = [0, 5, 7, 9] if mode == 'major' else [0, 5, 7, 8]
    chords = []
    for d in deg:
        root = (tonic + d) % 12
        third = root + (4 if (mode == 'major') == (d in (0, 5, 7)) else 3)
        if mode == 'minor' and d == 8: third = root + 4
        chords.append((root, {root, third % 12, (root + 7) % 12}))
    end = notes[-1]['t'] + notes[-1]['d']
    t, ev, last = notes[0]['t'], [], None
    while t < end:
        inside = [n for n in notes if n['t'] < t + 2 and n['t'] + n['d'] > t]
        if inside:
            score = [sum(n['d'] for n in inside if n['midi'] % 12 in pcs) + (0.3 if i == 0 else 0)
                     for i, (_, pcs) in enumerate(chords)]
            root = chords[int(np.argmax(score))][0]
            r = base + (root - base) % 12
            if last and last['root'] == root and abs(last['t'] + last['d'] - t) < 0.01:
                for e in ev[-2:]: e['d'] += 2
                last['d'] += 2
            else:
                last = {'root': root, 't': t, 'd': 2}
                ev += [{'t': t, 'd': 2, 'midi': r, 'vel': 0.45}, {'t': t, 'd': 2, 'midi': r + 7, 'vel': 0.35}]
        t += 2
    return ev

def kidify(events, scale, amount, rng, chords=False):
    """How a kid plays it: late, sometimes the neighbour key, a stumble + retry, a missed note, short notes."""
    out = []
    for e in events:
        e = dict(e)
        late = rng.uniform(0.03, 0.1 + 0.25 * amount)
        if chords:                                 # the left hand comes in late and sometimes forgets to change
            e['t'] += late * 1.5
            out.append(e); continue
        r = rng.random()
        if r < 0.08 * amount:                       # missed it
            continue
        e['t'] += late if rng.random() < 0.7 else -0.04
        if r < 0.30 * amount:                       # a wrong neighbour key...
            wrong = e['midi'] + rng.choice([-1, 1, -2, 2])
            if rng.random() < 0.6 and e['d'] > 0.25:   # ...noticed and fixed
                stumble = min(0.18, e['d'] * 0.4)
                out.append({'t': e['t'], 'd': stumble * 0.8, 'midi': wrong, 'vel': 0.8})
                e['t'] += stumble; e['d'] -= stumble
            else:                                    # ...or kept
                e['midi'] = wrong
        if rng.random() < 0.3 * amount:              # lets go too early
            e['d'] *= rng.uniform(0.45, 0.8)
        e['vel'] = e.get('vel', 1) * rng.uniform(0.75, 1.0)
        out.append(e)
    return out

def main():
    if len(sys.argv) < 3: print(__doc__); sys.exit(1)
    src, outdir = sys.argv[1], sys.argv[2]
    os.makedirs(outdir, exist_ok=True)
    a = float(arg('--from')) if arg('--from') else None
    b = float(arg('--to')) if arg('--to') else None
    amount = float(arg('--kid', 0.5)); rng = np.random.default_rng(int(arg('--seed', 7)))
    x = load(src, SR_IN, a, b)
    x = x / (np.max(np.abs(x)) or 1)
    print(f'{len(x) / SR_IN:.1f} s of voice, finding the melody...')
    notes = notes_from(*yin(x))
    if not notes: print('no sung notes found - is it a clean voice take?'); sys.exit(2)
    for i, n in enumerate(notes):                   # a lone note an octave off its neighbours = a tracking slip
        near = [m['pitch'] for m in notes[max(0, i - 3):i] + notes[i + 1:i + 4]]
        if near:
            c = np.median(near)
            while n['pitch'] - c > 9: n['pitch'] -= 12
            while c - n['pitch'] > 9: n['pitch'] += 12
    if '--every-note' not in sys.argv:              # a kid plays it simple: quick passing notes fold into the one before
        simple = []
        for n in notes:
            if simple and n['d'] < float(arg('--min-note', 0.16)) and n['t'] - (simple[-1]['t'] + simple[-1]['d']) < 0.12:
                simple[-1]['d'] = n['t'] + n['d'] - simple[-1]['t']
            else:
                simple.append(n)
        notes = simple
    tonic, mode, scale = key_of(notes)
    for n in notes: n['midi'] = snap(n['pitch'], scale)
    shift = int(arg('--octave', 0)) * 12
    if arg('--octave') is None:                     # move the melody to the organ's middle (around G4)
        med = np.median([n['midi'] for n in notes])
        shift = 12 * round((67 - med) / 12)
    for n in notes: n['midi'] += shift
    print(f'{len(notes)} notes, key {NAMES[tonic]} {mode}, melody moved {shift:+d} semitones')
    total = len(x) / SR_IN
    lh = [] if '--no-chords' in sys.argv else left_hand(notes, tonic, mode, scale)
    clean = [{'t': n['t'], 'd': n['d'], 'midi': n['midi']} for n in notes] + lh
    kid = kidify(clean[:len(notes)], scale, amount, rng) + kidify(lh, scale, amount, rng, chords=True)
    voice = load(src, SR, a, b); voice = voice / (np.max(np.abs(voice)) or 1) * 0.9
    lvl = 10 ** (float(arg('--level', -8)) / 20)
    for name, ev in (('clean', clean), ('kid', kid)):
        org = render(ev, total)
        save(os.path.join(outdir, f'organ_{name}.wav'), org)
        mix = np.zeros(max(len(org), len(voice))); mix[:len(voice)] += voice; mix[:len(org)] += org * lvl
        save(os.path.join(outdir, f'mix_{name}.wav'), mix / max(1, np.max(np.abs(mix)) / 0.95))
    json.dump({'key': f'{NAMES[tonic]} {mode}', 'shift': shift,
               'notes': [{'t': round(n['t'], 3), 'd': round(n['d'], 3), 'midi': n['midi'],
                          'name': NAMES[n['midi'] % 12] + str(n['midi'] // 12 - 1), 'sung': round(n['pitch'], 2)} for n in notes]},
              open(os.path.join(outdir, 'notes.json'), 'w'), indent=1)
    print('wrote', outdir)

if __name__ == '__main__':
    main()
