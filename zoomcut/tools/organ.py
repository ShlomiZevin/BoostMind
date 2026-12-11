"""A cheap home keyboard (אורגנית) that plays along with his sung melody - the "organ teacher and the kid" video.
  python tools/organ.py <sung take: audio or video> <out folder> [--kid 0..1] [--seed N] [--octave N]
                        [--sound organ,piano | all | any of the list below] [--no-chords] [--level -8] [--from S]
                        [--to S] [--hold 0.35] [--staccato]
                        [--min-note 0.16] [--every-note] [--fast]
                        [--project <id> --at <timeline s of the take's second 0> [--layer kid|clean|both]]
                        [--song <chords file> [--transpose N]]
  python tools/organ.py --project <id> --notes [--song ...] [--sound organ] [--layer kid|clean|both]
    = every open range note of his (Shift+drag on the ruler) that says אורגנית / ניגון / ליווי: his voice under it
      -> the keyboard -> a layer right there, and the note answered.
  --song: a known song's chords, as on the chords site, each on the word it sits on ('מול:Fm נרטב:Bbm', or
  '@3.5:Bbm' at a time) + 'key: Fm'. The words are found in the take (Whisper), the key he sang in is found from his
  notes against those chords (he sang 'מאוהב בגשם' a semitone up, in F#m), the left hand plays the full chords and
  the melody keys stay on the song's scale + the chord under them. Without it: chords guessed (I IV V vi).
  python tools/organ.py <take or -> <out folder> --render <out folder>/events_kid.json   (an edited file, played again)
Writes into <out folder>, for each version (clean = played right, as the teacher would; kid = late, a wrong
neighbour key heard and fixed or kept, a note missed, let go early, the left hand late - --kid = how bad, 0.5):
  <sound>_<version>.wav     - the keyboard alone, for the editor. Sounds (real samples, GeneralUser GS through
                              FluidSynth - fetched into models/organ/ the first time): organ (percussive, the home
                              organ), tonewheel, rock-organ, church, reed, accordion, piano, epiano, fm-piano, honky;
                              built in (numpy, no download): synth-organ, synth-keys
  mix_<sound>_<version>.wav - his voice + the keyboard under it (~8 dB under, --level), to listen to
  events_<version>.json     - every note played (t, d, midi, name, hand, and for the kid what went wrong): move a
                              mistake to the word you want, then --render it
  <version>.mid             - the same as MIDI, for any music program
  notes.json                - the melody found: the key, his tuning, each note and what he actually sang
How: pitch per 10 ms (CREPE, the neural tracker; --fast = YIN, numpy) -> notes (steady stretches, a new one where
the loudness dips between syllables) -> quick passing notes folded (a kid plays it simple) -> his tuning taken out ->
snapped to the song's key -> moved to the keyboard's middle (a man sings an octave under it; --octave) -> each key
held until the next (gaps under 0.35 s; --staccato) -> a left hand (one chord of I IV V vi per ~2 s, root + fifth).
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

SYNTH = {'synth-organ': organ_note, 'synth-keys': epiano_note}      # built in (numpy) - the fallback
GM = {'organ': 17, 'tonewheel': 16, 'rock-organ': 18, 'church': 19, 'reed': 20, 'accordion': 21,   # GeneralUser GS
      'piano': 0, 'epiano': 4, 'fm-piano': 5, 'honky': 3}
VOICES = list(GM) + list(SYNTH)

FS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models', 'organ')
FS_URL = 'https://github.com/FluidSynth/fluidsynth/releases/download/v2.6.3/fluidsynth-v2.6.3-win10-x64-cpp11.zip'
SF_URL = 'https://github.com/mrbumpy409/GeneralUser-GS/raw/main/GeneralUser-GS.sf2'

def fluidsynth():
    """(fluidsynth.exe, GeneralUser-GS.sf2) in models/organ/ (git-ignored) - fetched the first time on any computer
    (his OK, 2026-12-11). None if it can't be had: the built-in synth plays instead."""
    import glob, urllib.request, zipfile, io
    os.makedirs(FS_DIR, exist_ok=True)
    sf = os.path.join(FS_DIR, 'GeneralUser-GS.sf2')
    try:
        exe = glob.glob(os.path.join(FS_DIR, 'fluidsynth', '*', 'bin', 'fluidsynth.exe'))
        if not exe:
            print('first time: fetching FluidSynth 2.6.3...')
            zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(FS_URL).read())).extractall(os.path.join(FS_DIR, 'fluidsynth'))
            exe = glob.glob(os.path.join(FS_DIR, 'fluidsynth', '*', 'bin', 'fluidsynth.exe'))
        if not os.path.exists(sf) or os.path.getsize(sf) < 30e6:
            print('first time: fetching the GeneralUser GS sound bank (32 MB)...')
            open(sf + '.part', 'wb').write(urllib.request.urlopen(SF_URL).read()); os.replace(sf + '.part', sf)
        return exe[0], sf
    except Exception as e:
        print('no FluidSynth (' + str(e)[:80] + ') - the built-in synth plays'); return None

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
    if voice in GM:
        fs = fluidsynth()
        if fs:
            import tempfile
            d = tempfile.mkdtemp(); mid, wav = os.path.join(d, 'a.mid'), os.path.join(d, 'a.wav')
            write_midi(mid, events, GM[voice])
            subprocess.run([fs[0], '-ni', '-q', '-g', '0.5', '-r', str(SR), '-F', wav, fs[1], mid], check=True,
                           capture_output=True)
            y = load(wav, SR)
            out = np.zeros(int((total + 1.5) * SR)); out[:min(len(y), len(out))] = y[:len(out)]
            return out / (np.max(np.abs(out)) or 1) * 0.8
        voice = 'synth-organ' if 'organ' in voice or voice in ('church', 'reed', 'accordion') else 'synth-keys'
    out = np.zeros(int((total + 1.5) * SR))
    play = SYNTH[voice]
    for e in events:
        y = play(e['midi'], e['d'], e.get('vel', 1.0))
        s = max(0, int(e['t'] * SR))
        if s >= len(out): continue
        y = y[:len(out) - s]; out[s:s + len(y)] += y
    if voice == 'synth-organ': out = leslie(out)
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
def write_midi(path, events, program=17, bpm=120):
    """A plain MIDI file - the right hand on channel 1, the left on 2, both the same sound (General MIDI `program`,
    17 = percussive organ), a little reverb. Opens in any music program; FluidSynth plays it to ~3 ms."""
    tpq = 480; sec = 60 / bpm / tpq
    msgs = []
    for e in events:
        k = int(np.clip(e['midi'], 0, 127)); v = int(np.clip(100 * e.get('vel', 1), 1, 127))
        ch = 1 if e.get('hand') == 'left' else 0
        msgs.append((round(max(0, e['t']) / sec), 1, k, v, ch)); msgs.append((round(max(0, e['t'] + e['d']) / sec), 0, k, 0, ch))
    msgs.sort(key=lambda m: (m[0], m[1]))
    def vlq(n):
        b = [n & 0x7F]; n >>= 7
        while n: b.append((n & 0x7F) | 0x80); n >>= 7
        return bytes(reversed(b))
    tr = bytearray(vlq(0) + bytes([0xFF, 0x51, 3]) + int(60e6 / bpm).to_bytes(3, 'big'))
    for ch in (0, 1):
        tr += vlq(0) + bytes([0xC0 | ch, program]) + vlq(0) + bytes([0xB0 | ch, 91, 35]) + vlq(0) + bytes([0xB0 | ch, 93, 0])
    now = 0
    for tick, on, k, v, ch in msgs:
        tr += vlq(tick - now) + bytes([(0x90 if on else 0x80) | ch, k, v]); now = tick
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
        write_midi(os.path.join(outdir, f'{name}.mid'), ev, GM.get(voices[0], 17))
        for v in voices:
            org = render(ev, total, v)
            save(os.path.join(outdir, f'{v}_{name}.wav'), org)
            if voice_src:
                mix = np.zeros(max(len(org), len(voice))); mix[:len(voice)] += voice; mix[:len(org)] += org * lvl
                save(os.path.join(outdir, f'mix_{v}_{name}.wav'), mix / max(1, np.max(np.abs(mix)) / 0.95))

def to_project(ep, outdir, versions, voice, at, tag=''):
    """Each version's keyboard as an audio layer of a studio project (the studio must be running), starting at `at`
    seconds on the timeline - where the take's second 0 sits."""
    import urllib.request
    api = 'http://localhost:4747'
    label = {'kid': 'אורגנית (הילד)', 'clean': 'אורגנית (נכון)'}
    for name in versions:
        f = os.path.join(outdir, f'{voice}_{name}.wav')
        req = urllib.request.Request(f'{api}/api/p/{ep}/assets?name=organ-{name}-{int(at * 1000)}.wav', data=open(f, 'rb').read())
        aid = json.load(urllib.request.urlopen(req))['id']
        v = json.load(urllib.request.urlopen(f'{api}/api/p/{ep}')); p = v.get('project', v)
        ids = {l['id'] for l in p.get('layers', [])}
        lid = next(f'organ-{name}' + (f'-{i}' if i else '') for i in range(99) if f'organ-{name}' + (f'-{i}' if i else '') not in ids)
        secs = len(load(f, SR_IN)) / SR_IN
        ops = [{'op': 'layer.add', 'layer': {'id': lid, 'kind': 'audio', 'name': label.get(name, name) + tag, 'props': {'volume': 0.5},
                'items': [{'id': lid + '-1', 'asset': aid, 'in': 0, 'from': round(at * 30, 2), 'dur': round(secs * 30, 2), 'gain': 1}]}}]
        req = urllib.request.Request(f'{api}/api/p/{ep}/ops', data=json.dumps({'rev': p['rev'], 'ops': ops}).encode(),
                                     headers={'content-type': 'application/json'})
        print(json.load(urllib.request.urlopen(req)).get('ok'), f'- layer "{label.get(name, name)}{tag}" added to {ep} at {at:.2f} s')

# ---- a known song: its chords, tied to the words they sit on ----------------------------------------------------
import re
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

def parse_chord(c):
    m = re.match(r'^([A-G])([#b]?)(maj7|m7|m|7|dim|sus4|sus2)?', c.strip())
    if not m: raise ValueError(f'not a chord: {c}')
    root = (PC[m.group(1)] + {'#': 1, 'b': -1, '': 0}[m.group(2)]) % 12
    q = m.group(3) or ''
    iv = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11],
          'dim': [0, 3, 6], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7]}[q]
    return root, iv, c.strip()

def read_song(path):
    """A song file: a 'key: Fm' line (optional - else the first chord), then chords as on the chords site, each tied
    to the word it sits on - 'מול:Fm נרטב:Bbm' - or to a time in the take - '@3.5:Bbm'. Lines starting # = notes."""
    key, marks = None, []
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'): continue
        if line.lower().startswith('key:'): key = line.split(':', 1)[1].strip(); continue
        for tok in line.split():
            w, _, c = tok.rpartition(':')
            marks.append((w, parse_chord(c)))
    k = parse_chord(key) if key else marks[0][1]
    minor = 3 in k[1] and 4 not in k[1]
    scale = sorted((k[0] + s) % 12 for s in ([0, 2, 3, 5, 7, 8, 10] if minor else [0, 2, 4, 5, 7, 9, 11]))
    return k, minor, scale, marks

FINAL = str.maketrans('ךםןףץ', 'כמנפצ')
def norm(w): return re.sub(r'[^א-תa-z0-9]', '', w.lower()).translate(FINAL)

def sung_words(x):
    """Whisper's word times on the take (the studio's Hebrew model, ivrit-ai turbo)."""
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    from pipeline.transcribe import _get_model
    segs, _ = _get_model().transcribe(x.astype(np.float32), language='he', beam_size=5, word_timestamps=True, vad_filter=False)
    return [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]

def place_chords(marks, words, notes):
    """Each chord at its word (in order; a near spelling is fine), then onto the note that starts there."""
    import difflib
    out, j = [], 0
    onsets = [n['t'] for n in notes]
    for w, ch in marks:
        if w.startswith('@'):
            out.append((float(w[1:]), ch)); continue
        best = None
        for k in range(j, len(words)):
            r = difflib.SequenceMatcher(None, norm(w), norm(words[k][0])).ratio()
            if r >= 0.6 and (best is None or r > best[0] + 0.15): best = (r, k)
            if best and k > best[1] + 3: break
        if best is None:
            if not out and onsets:                         # the stretch starts inside that word - the chord from the first note
                print(f'  ! the word "{w}" was not heard - its chord {ch[2]} starts on the first note'); out.append((onsets[0], ch)); continue
            print(f'  ! the word "{w}" was not heard - its chord {ch[2]} is left out'); continue
        j = best[1] + 1
        t = words[best[1]][1]
        near = [o for o in onsets if t - 0.3 <= o <= t + 0.9]
        out.append((near[0] if near else t, ch))
    return sorted(out, key=lambda z: z[0])

def find_transpose(notes, chords, scale):
    """Which key he sang in: the transposition (and his tuning) where his notes sit best on the song's scale + the
    chord under them (the scale counts double - it doesn't depend on where Whisper put the words; on his first take
    the chords alone flipped between F#m and C#m with a 0.4 s shift of the word times, the scale held F#m)."""
    best = None
    dist = lambda v, S: min(abs(((v - p) % 12 + 6) % 12 - 6) for p in S)
    for t in range(-6, 6):
        sc = [(p + t) % 12 for p in scale]
        for tune in np.linspace(-0.5, 0.5, 21):
            err = w = 0.0
            for n in notes:
                cur = [c for c in chords if c[0] <= n['t'] + 0.05]
                ct = [(cur[-1][1][0] + t + i) % 12 for i in cur[-1][1][1]] if cur else sc
                v = n['pitch'] - tune
                err += (0.5 * min(dist(v, ct), 1.5) + dist(v, ct + sc)) * n['d']; w += n['d']
            if w and (best is None or err / w < best[0]): best = (err / w, t, tune)
    return best[1], best[2]

def chord_name(ch, t):
    r, _, name = ch
    return NAMES[(r + t) % 12] + re.sub(r'^[A-G][#b]?', '', name)

def song_hands(notes, chords, t, scale, end):
    """The melody onto the song's scale + the chord under it; a left hand of full chords (root position, C3-B3)."""
    for n in notes:
        cur = [c for c in chords if c[0] <= n['t'] + 0.05]
        ct = {(cur[-1][1][0] + t + i) % 12 for i in cur[-1][1][1]} if cur else set()
        allowed = ct | {(s + t) % 12 for s in scale}
        cands = [p + 12 * o for p in allowed for o in range(0, 11)]
        n['midi'] = min(cands, key=lambda c: (abs(c - n['pitch']) - (0.15 if c % 12 in ct else 0)))
    lh = []
    for i, (ts, ch) in enumerate(chords):
        r, iv, name = ch
        te = chords[i + 1][0] if i + 1 < len(chords) else end
        root = 48 + (r + t) % 12
        for k, step in enumerate(iv):
            lh.append({'t': ts, 'd': max(0.2, te - ts - 0.03), 'midi': root + step, 'vel': 0.42 if k == 0 else 0.32,
                       'hand': 'left', 'chord': chord_name(ch, t)})
    return lh

MARK = re.compile(r'אורגנית|ניגון|נגינה|ליווי|organ', re.I)

def from_notes(ep):
    """His range notes in the editor (Shift+drag on the ruler) whose words say אורגנית / ניגון / ליווי: for each, his
    voice under that stretch (the take's own audio, not the mix) -> the keyboard -> a layer at exactly that place;
    the note is answered (notes.mjs done). The other flags (--song, --sound, --kid, --layer...) pass through."""
    import urllib.request
    api = 'http://localhost:4747'
    v = json.load(urllib.request.urlopen(f'{api}/api/p/{ep}')); p = v.get('project', v)
    marks = [n for n in p.get('notes', []) if n.get('end') and MARK.search(n.get('text', '')) and not n.get('done')]
    if not marks: print('no open range notes saying אורגנית / ניגון / ליווי in', ep); return
    fps = p['canvas']['fps']
    voices = [(l, it) for l in p['layers'] if l['kind'] == 'audio' and not l['id'].startswith('organ')
              for it in l.get('items', []) if str(it.get('asset', '')).startswith('t.') or l['id'].startswith('voice')]
    home = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'episodes', ep)
    passed, skip = [], {'--notes'}
    rest = sys.argv[1:]
    for k, a in enumerate(rest):                       # pass every flag on except --project / --notes / --at
        if a in ('--project', '--at'): skip.add(k + 1); continue
        if k in skip or a == '--notes': continue
        passed.append(a)
    for n in marks:
        s0, e0 = n['at'], n['end']
        parts = []
        for l, it in voices:                            # every clip of his voice the stretch crosses
            a, b = max(s0, it['from']), min(e0, it['from'] + it['dur'])
            if b - a > fps * 0.5: parts.append((a, b, l, it))
        if not parts: print(f'  ! note {n["id"]}: no voice clip under {s0 / fps:.1f}-{e0 / fps:.1f} s'); continue
        if len({id(it) for *_, it in parts}) > 1: print(f'  note {n["id"]}: crosses {len(parts)} clips - one keyboard per clip')
        for a, b, l, it in parts:
            if it.get('rate', 1) != 1 or it.get('tempo', 1) != 1: print('  ! this clip is sped up on its own - the keyboard may drift')
            src = os.path.join(home, p['assets'][it['asset']]['src'])
            t0 = it.get('in', 0) + (a - it['from']) / fps
            out = os.path.join(home, 'work', 'organ', f'{n["id"]}-{int(a)}')
            cmd = [sys.executable, os.path.abspath(__file__), src, out, '--from', f'{t0:.3f}', '--to', f'{t0 + (b - a) / fps:.3f}',
                   '--project', ep, '--at', f'{a / fps:.3f}', '--tag', f' · {int(a / fps / (p.get("speed") or 1) // 60)}:{a / fps / (p.get("speed") or 1) % 60:04.1f}'] + passed
            print(f'note {n["id"]} "{n.get("text", "")[:30]}": {l.get("name", l["id"])} {t0:.2f}s of the take -> timeline {a / fps:.2f}s')
            subprocess.run(cmd, check=True)
        done = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'notes.mjs')
        subprocess.run(['node', done, ep, 'done', n['id'], 'הוספתי ליווי אורגנית מתחת לשירה בקטע הזה - שכבה נפרדת, הקול שלך לא שונה. אפשר להחליף צליל / להשתיק בשכבה.'],
                       check=False)

def main():
    if '--notes' in sys.argv and arg('--project'): from_notes(arg('--project')); return
    if len(sys.argv) < 3: print(__doc__); sys.exit(1)
    src, outdir = sys.argv[1], sys.argv[2]
    os.makedirs(outdir, exist_ok=True)
    a = float(arg('--from')) if arg('--from') else None
    b = float(arg('--to')) if arg('--to') else None
    want = arg('--sound', 'organ,piano')
    voices = VOICES if want == 'all' else want.split(',')
    bad = [v for v in voices if v not in VOICES]
    if bad: print('no such sound:', bad, '- there are:', ', '.join(VOICES)); sys.exit(1)
    lvl = 10 ** (float(arg('--level', -8)) / 20)
    if arg('--render'):                                   # an edited events file -> just play it again
        ev = json.load(open(arg('--render'), encoding='utf-8'))
        total = max(e['t'] + e['d'] for e in ev)
        if src != '-':
            total = max(total, len(load(src, SR_IN, a, b)) / SR_IN)
        name = os.path.splitext(os.path.basename(arg('--render')))[0].replace('events_', '') + '_edited'
        outputs(outdir, [(name, ev)], None if src == '-' else src, a, b, total, voices, lvl)
        if arg('--project'): to_project(arg('--project'), outdir, [name], voices[0], float(arg('--at', 0)), arg('--tag', ''))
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
    lh_song = None
    if arg('--song'):                                     # a known song: its own chords, on its words
        k, minor, scale, marks = read_song(arg('--song'))
        print('listening for the words...')
        words = sung_words(x)
        print('  heard:', ' '.join(w for w, _, _ in words))
        chords = place_chords(marks, words, notes)
        if not chords: print('  ! none of the chord words were heard here - chords guessed instead (add these lines to the song file)')
    if arg('--song') and chords:
        t, tune = find_transpose(notes, chords, scale)
        if arg('--transpose') is not None: t = int(arg('--transpose'))
        for nt in notes: nt['pitch'] -= tune
        end = notes[-1]['t'] + notes[-1]['d']
        lh_song = song_hands(notes, chords, t, scale, end)
        tonic, mode = (k[0] + t) % 12, 'minor' if minor else 'major'
        print('  chords: ' + '  '.join(f'{c:.2f} {chord_name(ch, t)}' for c, ch in chords) + f'  (transposed {t:+d})')
    else:
        # his own tuning: a singer without a piano sits a little off A=440 all song long - measured, taken out
        frac = np.array([nt['pitch'] for nt in notes]); w = np.array([nt['d'] for nt in notes])
        tune = float(np.angle(np.sum(w * np.exp(2j * np.pi * frac))) / (2 * np.pi))
        for nt in notes: nt['pitch'] -= tune
        tonic, mode, scale = key_of(notes)
        for nt in notes: nt['midi'] = snap(nt['pitch'], scale)
    shift = int(arg('--octave', 0)) * 12
    if arg('--octave') is None:                           # the melody to the organ's middle
        shift = 12 * int(np.ceil((62 - np.median([nt['midi'] for nt in notes])) / 12))   # median into D4-C#5: the same octave for every stretch
    for nt in notes: nt['midi'] += shift
    print(f'{len(notes)} notes, key {NAMES[tonic]} {mode}, his tuning {tune * 100:+.0f} cents, melody moved {shift:+d}')
    if '--staccato' not in sys.argv:                      # a player holds the key until the next one (not blips)
        for i in range(len(notes) - 1):
            gap = notes[i + 1]['t'] - (notes[i]['t'] + notes[i]['d'])
            if 0 < gap < float(arg('--hold', 0.35)): notes[i]['d'] += gap - 0.02
    if '--no-chords' in sys.argv: lh = []
    elif lh_song is not None: lh = lh_song
    else: lh = left_hand(notes, tonic, mode)
    clean = [{'t': nt['t'], 'd': nt['d'], 'midi': int(nt['midi']), 'hand': 'right'} for nt in notes] + lh
    kid = kidify(clean, amount, rng)
    outputs(outdir, [('clean', clean), ('kid', kid)], src, a, b, total, voices, lvl)
    json.dump({'key': f'{NAMES[tonic]} {mode}', 'tuning_cents': round(tune * 100), 'shift': shift,
               'notes': [{'t': round(nt['t'], 3), 'd': round(nt['d'], 3), 'midi': int(nt['midi']), 'name': name_of(nt['midi']),
                          'sung': round(nt['pitch'] + tune, 2)} for nt in notes]},
              open(os.path.join(outdir, 'notes.json'), 'w'), indent=1)
    if arg('--project'):
        to_project(arg('--project'), outdir, ['clean', 'kid'] if arg('--layer') == 'both' else [arg('--layer', 'kid')],
                   voices[0], float(arg('--at', 0)), arg('--tag', ''))
    print('wrote', outdir)

if __name__ == '__main__':
    main()
