"""A cheap home keyboard (אורגנית) that plays along with his sung melody - the "organ teacher and the kid" video.
  python tools/organ.py <sung take: audio or video> <out folder> [--kid 0..1] [--seed N] [--octave N]
                        [--sound organ|keyboard|both] [--no-chords] [--level -8] [--from S] [--to S]
                        [--min-note 0.16] [--every-note] [--fast]
                        [--project <id> --at <timeline s of the take's second 0> [--layer kid|clean|both]]
  python tools/organ.py <take or -> <out folder> --render <out folder>/events_kid.json   (an edited file, played again)
Writes into <out folder>, for each version (clean = played right, as the teacher would; kid = late, a wrong
neighbour key heard and fixed or kept, a note missed, let go early, the left hand late - --kid = how bad, 0.5):
  <sound>_<version>.wav     - the keyboard alone (organ / keyboard = an FM electric piano), for the editor
  mix_<sound>_<version>.wav - his voice + the keyboard under it (~8 dB under, --level), to listen to
  events_<version>.json     - every note played (t, d, midi, name, hand, and for the kid what went wrong): move a
                              mistake to the word you want, then --render it
  <version>.mid             - the same as MIDI, for any music program
  notes.json                - the melody found: the key, his tuning, each note and what he actually sang
How: pitch per 10 ms (CREPE, the neural tracker; --fast = YIN, numpy) -> notes (steady stretches, a new one where
the loudness dips between syllables) -> quick passing notes folded (a kid plays it simple) -> his tuning taken out ->
snapped to the song's key -> moved to the keyboard's middle (a man sings an octave under it; --octave) -> a left
hand (one chord of I IV V vi per ~2 s, root + fifth) -> drawbar organ with percussion + slow rotary + small room.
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

# ---- the sounds -----------------------------------------------------------------------------------------------
def _env(n, dur, a=0.006, rel=0.08):
    env = np.ones(n); k = min(n, int(a * SR)); env[:k] = np.linspace(0, 1, k)
    r0 = min(n, int(dur * SR))
    if n > r0: env[r0:] = np.linspace(1, 0, n - r0) ** 1.5
    return env

def organ_note(midi, dur, vel=1.0):
    """A home organ: drawbars 16' 8' 4' 2 2/3' 2' 1 3/5', the 3rd-harmonic 'percussion' ping at the start, a key click."""
    rel = 0.09
    f = 440 * 2 ** ((midi - 69) / 12)
    n = int((dur + rel) * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * f * t
    bars = [(0.5, 0.35), (1, 1.0), (2, 0.6), (3, 0.28), (4, 0.25), (5, 0.06), (6, 0.1)]
    y = sum(lv * np.sin(h * ph + h) for h, lv in bars if h * f < 9000)
    y += 0.7 * np.sin(3 * ph) * np.exp(-t / 0.22)                       # percussion (3rd), decays
    click = np.zeros(n); k = min(n, int(0.003 * SR))
    click[:k] = np.random.default_rng(int(midi * 7)).standard_normal(k) * np.linspace(0.5, 0, k)
    return (y * _env(n, dur, 0.004, rel) + click) * vel

def epiano_note(midi, dur, vel=1.0):
    """A cheap keyboard's 'piano' - two-operator FM (a DX-style electric piano): bright at the hit, then mellow."""
    rel = 0.18
    f = 440 * 2 ** ((midi - 69) / 12)
    n = int((dur + rel) * SR); t = np.arange(n) / SR
    idx = 1.8 * np.exp(-t / 0.35) + 0.25                                  # brightness falls after the hit
    y = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    y += 0.25 * np.sin(2 * np.pi * 14 * f * t) * np.exp(-t / 0.015)      # the tine 'tick'
    decay = np.exp(-t / (1.2 * (440 / f) ** 0.3))
    return y * decay * _env(n, dur, 0.002, rel) * vel

VOICES = {'organ': organ_note, 'keyboard': epiano_note}

def room(x, wet=0.16):
    """A small room (Schroeder: 4 combs + 2 allpasses) and a cheap speaker (no deep bass, no air)."""
    def comb(x, d, g):
        y = x.copy()
        for i in range(d, len(y), d): y[i:i + d] += g * y[i - d:i][:len(y[i:i + d])]
        return y
    def allpass(x, d, g):
        y = np.zeros_like(x); buf = np.zeros(len(x) + d)
        for s in range(0, len(x), d):
            e = min(len(x), s + d)
            v = x[s:e] + g * buf[s:e]
            y[s:e] = -g * v + buf[s:e]
            buf[s + d:e + d] = v
        return y
    r = sum(comb(x, int(SR * ms / 1000), 0.72) for ms in (29.7, 37.1, 41.1, 43.7)) / 4
    for ms, g in ((5.0, 0.7), (1.7, 0.7)): r = allpass(r, int(SR * ms / 1000), g)
    y = x + wet * r
    # one-pole low cut ~120 Hz and high cut ~6 kHz
    a = np.exp(-2 * np.pi * 120 / SR); p = 0.0; lp = 0.0
    b = np.exp(-2 * np.pi * 6000 / SR)
    yy = np.empty_like(y)
    for i, v in enumerate(y):
        lp = (1 - b) * v + b * lp
        p = a * p + (1 - a) * lp
        yy[i] = lp - p
    return yy

def leslie(x, rate=0.9, depth=0.18):
    t = np.arange(len(x)) / SR
    return x * (1 - depth / 2 + depth / 2 * np.sin(2 * np.pi * rate * t))

def render(events, total, voice='organ'):
    out = np.zeros(int((total + 1.5) * SR))
    play = VOICES[voice]
    for e in events:
        y = play(e['midi'], e['d'], e.get('vel', 1.0))
        s = max(0, int(e['t'] * SR))
        if s >= len(out): continue
        y = y[:len(out) - s]; out[s:s + len(y)] += y
    if voice == 'organ': out = leslie(out)
    out = room(out / (np.max(np.abs(out)) or 1))
    return out / (np.max(np.abs(out)) or 1) * 0.8

# ---- the left hand and the kid --------------------------------------------------------------------------------
def left_hand(notes, tonic, mode, base=48, bar=2.0):
    """One chord per bar (~2 s): of I IV V vi (minor: i iv v VI) the one whose notes cover most of what's sung."""
    if not notes: return []
    deg = [0, 5, 7, 9] if mode == 'major' else [0, 5, 7, 8]
    chords = []
    for d in deg:
        root = (tonic + d) % 12
        major = (d in (0, 5, 7)) if mode == 'major' else d == 8
        chords.append((root, {root, (root + (4 if major else 3)) % 12, (root + 7) % 12}))
    end = notes[-1]['t'] + notes[-1]['d']
    t, ev, last = notes[0]['t'], [], None
    while t < end:
        inside = [n for n in notes if n['t'] < t + bar and n['t'] + n['d'] > t]
        if inside:
            score = [sum(min(n['t'] + n['d'], t + bar) - max(n['t'], t) for n in inside if n['midi'] % 12 in pcs)
                     + (0.3 if i == 0 else 0) for i, (_, pcs) in enumerate(chords)]
            root = chords[int(np.argmax(score))][0]
            r = base + (root - base) % 12
            if last and last['root'] == root and abs(last['t'] + last['d'] - t) < 0.01:
                for e in ev[-2:]: e['d'] += bar
                last['d'] += bar
            else:
                last = {'root': root, 't': t, 'd': bar}
                ev += [{'t': t, 'd': bar, 'midi': r, 'vel': 0.4, 'hand': 'left'},
                       {'t': t, 'd': bar, 'midi': r + 7, 'vel': 0.3, 'hand': 'left'}]
        t += bar
    return ev

def kidify(events, amount, rng):
    """How a kid plays it: late, sometimes the neighbour key (heard and fixed, or not), a missed note, lets go early;
    the left hand comes in late. Every event says what happened ('kid'), so a mistake can be moved by hand."""
    out = []
    for e in events:
        e = dict(e)
        late = rng.uniform(0.03, 0.1 + 0.25 * amount)
        if e.get('hand') == 'left':
            e['t'] += late * 1.5; e['kid'] = 'late'
            out.append(e); continue
        r = rng.random()
        if r < 0.08 * amount:
            continue                                                       # missed it
        e['t'] += late if rng.random() < 0.7 else -0.04
        e['kid'] = 'late'
        if r < 0.30 * amount:
            wrong = int(e['midi'] + rng.choice([-1, 1, -2, 2]))
            if rng.random() < 0.6 and e['d'] > 0.25:                      # wrong key, heard, fixed
                stumble = min(0.18, e['d'] * 0.4)
                out.append({'t': e['t'], 'd': stumble * 0.8, 'midi': wrong, 'vel': 0.8, 'hand': 'right', 'kid': 'wrong key'})
                e['t'] += stumble; e['d'] -= stumble; e['kid'] = 'fixed it'
            else:
                e['midi'] = wrong; e['kid'] = 'wrong key, kept'
        if rng.random() < 0.3 * amount:
            e['d'] *= rng.uniform(0.45, 0.8); e['kid'] += ', let go early'
        e['vel'] = e.get('vel', 1) * rng.uniform(0.75, 1.0)
        out.append(e)
    return out

# ---- files ----------------------------------------------------------------------------------------------------
def write_midi(path, events, bpm=120):
    """A plain MIDI file (one track, organ = program 17 on channel 1) - opens in any music program."""
    tpq = 480; sec = 60 / bpm / tpq
    msgs = []
    for e in events:
        k = int(np.clip(e['midi'], 0, 127)); v = int(np.clip(100 * e.get('vel', 1), 1, 127))
        msgs.append((round(max(0, e['t']) / sec), 1, k, v)); msgs.append((round(max(0, e['t'] + e['d']) / sec), 0, k, 0))
    msgs.sort(key=lambda m: (m[0], m[1]))
    def vlq(n):
        b = [n & 0x7F]; n >>= 7
        while n: b.append((n & 0x7F) | 0x80); n >>= 7
        return bytes(reversed(b))
    tr = bytearray(vlq(0) + bytes([0xFF, 0x51, 3]) + int(60e6 / bpm).to_bytes(3, 'big') + vlq(0) + bytes([0xC0, 16]))
    now = 0
    for tick, on, k, v in msgs:
        tr += vlq(tick - now) + bytes([0x90 if on else 0x80, k, v]); now = tick
    tr += vlq(0) + bytes([0xFF, 0x2F, 0])
    open(path, 'wb').write(b'MThd' + (6).to_bytes(4, 'big') + (0).to_bytes(2, 'big') + (1).to_bytes(2, 'big')
                           + tpq.to_bytes(2, 'big') + b'MTrk' + len(tr).to_bytes(4, 'big') + bytes(tr))

def name_of(m): return NAMES[int(m) % 12] + str(int(m) // 12 - 1)

def outputs(outdir, versions, voice_src, a, b, total, voices, lvl):
    voice = load(voice_src, SR, a, b) if voice_src else np.zeros(1)
    voice = voice / (np.max(np.abs(voice)) or 1) * 0.9
    for name, ev in versions:
        json.dump([{**e, 't': round(e['t'], 3), 'd': round(e['d'], 3), 'name': name_of(e['midi'])} for e in ev],
                  open(os.path.join(outdir, f'events_{name}.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
        write_midi(os.path.join(outdir, f'{name}.mid'), ev)
        for v in voices:
            org = render(ev, total, v)
            save(os.path.join(outdir, f'{v}_{name}.wav'), org)
            if voice_src:
                mix = np.zeros(max(len(org), len(voice))); mix[:len(voice)] += voice; mix[:len(org)] += org * lvl
                save(os.path.join(outdir, f'mix_{v}_{name}.wav'), mix / max(1, np.max(np.abs(mix)) / 0.95))

def to_project(ep, outdir, versions, voice, at):
    """Each version's keyboard as an audio layer of a studio project (the studio must be running), starting at `at`
    seconds on the timeline - where the take's second 0 sits."""
    import urllib.request
    api = 'http://localhost:4747'
    label = {'kid': 'אורגנית (הילד)', 'clean': 'אורגנית (נכון)'}
    for name in versions:
        f = os.path.join(outdir, f'{voice}_{name}.wav')
        req = urllib.request.Request(f'{api}/api/p/{ep}/assets?name=organ-{name}.wav', data=open(f, 'rb').read())
        aid = json.load(urllib.request.urlopen(req))['id']
        v = json.load(urllib.request.urlopen(f'{api}/api/p/{ep}')); p = v.get('project', v)
        ids = {l['id'] for l in p.get('layers', [])}
        lid = next(f'organ-{name}' + (f'-{i}' if i else '') for i in range(99) if f'organ-{name}' + (f'-{i}' if i else '') not in ids)
        secs = len(load(f, SR_IN)) / SR_IN
        ops = [{'op': 'layer.add', 'layer': {'id': lid, 'kind': 'audio', 'name': label.get(name, name), 'props': {'volume': 0.5},
                'items': [{'id': lid + '-1', 'asset': aid, 'in': 0, 'from': round(at * 30, 2), 'dur': round(secs * 30, 2), 'gain': 1}]}}]
        req = urllib.request.Request(f'{api}/api/p/{ep}/ops', data=json.dumps({'rev': p['rev'], 'ops': ops}).encode(),
                                     headers={'content-type': 'application/json'})
        print(json.load(urllib.request.urlopen(req)).get('ok'), f'- layer "{label.get(name, name)}" added to {ep} at {at:.2f} s')

def main():
    if len(sys.argv) < 3: print(__doc__); sys.exit(1)
    src, outdir = sys.argv[1], sys.argv[2]
    os.makedirs(outdir, exist_ok=True)
    a = float(arg('--from')) if arg('--from') else None
    b = float(arg('--to')) if arg('--to') else None
    voices = list(VOICES) if arg('--sound', 'both') == 'both' else [arg('--sound')]
    lvl = 10 ** (float(arg('--level', -8)) / 20)
    if arg('--render'):                                   # an edited events file -> just play it again
        ev = json.load(open(arg('--render'), encoding='utf-8'))
        total = max(e['t'] + e['d'] for e in ev)
        if src != '-':
            total = max(total, len(load(src, SR_IN, a, b)) / SR_IN)
        name = os.path.splitext(os.path.basename(arg('--render')))[0].replace('events_', '') + '_edited'
        outputs(outdir, [(name, ev)], None if src == '-' else src, a, b, total, voices, lvl)
        if arg('--project'): to_project(arg('--project'), outdir, [name], voices[0], float(arg('--at', 0)))
        print('wrote', outdir); return
    amount = float(arg('--kid', 0.5)); rng = np.random.default_rng(int(arg('--seed', 7)))
    x = load(src, SR_IN, a, b)
    x = x / (np.max(np.abs(x)) or 1)
    total = len(x) / SR_IN
    print(f'{total:.1f} s of voice, finding the melody ({"YIN" if "--fast" in sys.argv else "CREPE"})...')
    midi, rms = yin(x)
    if '--fast' not in sys.argv:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import crepe_pitch
        cm, conf = crepe_pitch.pitch(x, HOP)
        off = 2                                           # YIN frame i is centred 20 ms after CREPE frame i
        cm, conf = cm[off:off + len(rms)], conf[off:off + len(rms)]
        n = min(len(cm), len(rms))
        loud = rms[:n] > max(0.01, 0.12 * np.percentile(rms, 95))
        midi, rms = np.where((conf[:n] > 0.5) & loud, cm[:n], np.nan), rms[:n]
    notes = notes_from(midi, rms)
    if not notes: print('no sung notes found - is it a clean voice take?'); sys.exit(2)
    for i, nt in enumerate(notes):                        # a lone note an octave off its neighbours = a tracking slip
        near = [m['pitch'] for m in notes[max(0, i - 3):i] + notes[i + 1:i + 4]]
        if near:
            c = np.median(near)
            while nt['pitch'] - c > 9: nt['pitch'] -= 12
            while c - nt['pitch'] > 9: nt['pitch'] += 12
    if '--every-note' not in sys.argv:                    # a kid plays it simple: quick passing notes fold into the one before
        simple = []
        for nt in notes:
            if simple and nt['d'] < float(arg('--min-note', 0.16)) and nt['t'] - (simple[-1]['t'] + simple[-1]['d']) < 0.12:
                simple[-1]['d'] = nt['t'] + nt['d'] - simple[-1]['t']
            else:
                simple.append(nt)
        notes = simple
    # his own tuning: a singer without a piano sits a little off A=440 all song long - measured, taken out
    frac = np.array([nt['pitch'] for nt in notes]); w = np.array([nt['d'] for nt in notes])
    tune = float(np.angle(np.sum(w * np.exp(2j * np.pi * frac))) / (2 * np.pi))
    for nt in notes: nt['pitch'] -= tune
    tonic, mode, scale = key_of(notes)
    for nt in notes: nt['midi'] = snap(nt['pitch'], scale)
    shift = int(arg('--octave', 0)) * 12
    if arg('--octave') is None:                           # the melody to the organ's middle (around G4)
        shift = 12 * int(np.floor((67 - np.median([nt['midi'] for nt in notes])) / 12 + 0.5))
    for nt in notes: nt['midi'] += shift
    print(f'{len(notes)} notes, key {NAMES[tonic]} {mode}, his tuning {tune * 100:+.0f} cents, melody moved {shift:+d}')
    lh = [] if '--no-chords' in sys.argv else left_hand(notes, tonic, mode)
    clean = [{'t': nt['t'], 'd': nt['d'], 'midi': int(nt['midi']), 'hand': 'right'} for nt in notes] + lh
    kid = kidify(clean, amount, rng)
    outputs(outdir, [('clean', clean), ('kid', kid)], src, a, b, total, voices, lvl)
    json.dump({'key': f'{NAMES[tonic]} {mode}', 'tuning_cents': round(tune * 100), 'shift': shift,
               'notes': [{'t': round(nt['t'], 3), 'd': round(nt['d'], 3), 'midi': int(nt['midi']), 'name': name_of(nt['midi']),
                          'sung': round(nt['pitch'] + tune, 2)} for nt in notes]},
              open(os.path.join(outdir, 'notes.json'), 'w'), indent=1)
    if arg('--project'):
        to_project(arg('--project'), outdir, ['clean', 'kid'] if arg('--layer') == 'both' else [arg('--layer', 'kid')],
                   voices[0], float(arg('--at', 0)))
    print('wrote', outdir)

if __name__ == '__main__':
    main()
