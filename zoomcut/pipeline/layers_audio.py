"""Sound of a layered project: every audio layer becomes one track - each item's piece of its source (a take's sound,
a sound file) placed on the timeline with its gain and fades, through the layer's filters - and the tracks are mixed
with ONE fixed gain to -14 LUFS and a limiter that only catches the rare peak (the level never rides).

Layer props (skill/edit-video/layers.md):
  volume  0..2 (live in the editor)          mute / hidden   silent
  clean   off | mild | strong | nn (RNNoise)  presence        dB at 2.8 kHz (clarity)
  level   "speech" = even out each source by its speech level, measured on the pieces used (voices)
  tempo   0.5..2 - the row's own speed, pitch kept, on top of the project's (alone with own_pace): its sources are
          stretched (atempo) and each item's `in` read in the stretched source (in / tempo) - `tempo_of`, `stretched`
Item: asset, in (s), from / dur (frames), gain, fade_in / fade_out (s), soften (a shouted line made easier), pace (a
group's own speed, pitch kept - played pace x real time whatever the project's speed).

The editor plays the stems (work/public/layers/stems/<layer>.wav, after the shared gain, before the layer's volume)
and applies the volume live; the export mixes the same tracks here."""
import hashlib
import json
import os

import numpy as np

from . import audio, audio_render, voice_chain
from .common import FFMPEG, SR, load_json, log, run, save_json
from .media import read_wav


def _write_float(path, x):
    """A source the editor plays, as 32-bit float wav: it carries the mix's shared gain, so a 16-bit file clipped his
    loudest syllables in the editor while the export (float) didn't (haredit-3, 2026-11-01) - now the same samples."""
    import struct
    b = np.ascontiguousarray(x, dtype="<f4").tobytes()
    with open(path, "wb") as fh:
        fh.write(b"RIFF" + struct.pack("<I", 36 + len(b)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 3, 1, SR, SR * 4, 4, 32)
                 + b"data" + struct.pack("<I", len(b)) + b)


def live_channel(ep, src):
    """A recording heard in ONE ear only - a phone that records just its left channel (Omer's takes on rosenblum-1-v3,
    2026-11-11: weak, and in one ear): the channel that has the sound (0 / 1), else None (mono, or both have it).
    Measured once per file (its first minute) and remembered with its date in work/layers/audio/channels.json."""
    import re
    import subprocess
    try:
        st = os.stat(src)
    except OSError:
        return None
    memo_p = ep.work("layers", "audio", "channels.json")
    memo = load_json(memo_p, {}) if os.path.exists(memo_p) else {}
    key = f"{os.path.normpath(src)}|{int(st.st_mtime)}|{st.st_size}"
    if key in memo:
        return memo[key]
    r = subprocess.run([FFMPEG, "-v", "info", "-t", "60", "-i", src, "-vn", "-af", "astats=measure_overall=none:measure_perchannel=RMS_level",
                        "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    rms = [float(x) if x not in ("-inf", "inf", "nan") else -200.0 for x in re.findall(r"RMS level dB: (\S+)", r.stderr)]
    ch = None
    if len(rms) == 2 and max(rms) > -60 and abs(rms[0] - rms[1]) > 30:  # (one side 30 dB+ under the other: not a mix)
        ch = 0 if rms[0] > rms[1] else 1
        log(f"  · {os.path.basename(src)}: sound in the {'left' if ch == 0 else 'right'} ear only - played from that channel in both ears")
    memo[key] = ch
    save_json(memo_p, memo)
    return ch


def _src(ep, project, aid):
    """The asset's sound as 48 kHz mono wav (a take's own audio, or the file decoded once). A recording with sound in one
    ear only (live_channel) is read from that channel - not the two averaged, which halved it (-6 dB)."""
    a = project["assets"][aid]
    src = os.path.normpath(ep.p(a["src"])) if a.get("src") else None
    ch = live_channel(ep, src) if src and os.path.exists(src) else None
    if ch is None and a.get("audio") and os.path.exists(ep.p(a["audio"])):
        return ep.p(a["audio"])
    tag = src if ch is None else f"{src}|c{ch}"
    out = ep.work("layers", "audio", f"{aid.replace('/', '_')}.{hashlib.sha1(tag.encode()).hexdigest()[:8]}.wav")
    if not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(src):
        mono = ["-ac", "1"] if ch is None else ["-af", f"pan=mono|c0=c{ch}"]
        run([FFMPEG, "-y", "-v", "error", "-i", src, "-vn", *mono, "-ar", str(SR), out])
    return out


def _filtered(ep, path, props):
    chain = audio._voice_chain({"clean": props.get("clean", "off"), "presence": props.get("presence", 0), "clean_filter": props.get("clean_filter")})
    if not chain:
        return path
    out = ep.work("layers", "audio", f"{os.path.basename(path)[:-4]}.f{hashlib.sha1(chain.encode()).hexdigest()[:8]}.wav")
    if not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(path):
        run([FFMPEG, "-y", "-v", "error", "-i", path, "-af", chain, "-ar", str(SR), "-ac", "1", out])
    return out


def tempo_of(layer):
    """A sound row's own speed (props.tempo, 2026-11-06 - render/src/layers/clock.js tempoOf, the same): 1 = off."""
    try:
        t = float((layer.get("props") or {}).get("tempo") or 1) if layer.get("kind") == "audio" else 1.0
    except (TypeError, ValueError):
        return 1.0
    return min(2.0, max(0.5, t)) if t > 0 else 1.0


def atempo(s):
    """ffmpeg's atempo for any speed, in steps of 0.5-2 (render/server.mjs atempoChain, the same chain)."""
    f = []
    while s > 2:
        f.append(2.0)
        s /= 2
    while s < 0.5:
        f.append(0.5)
        s /= 0.5
    f.append(s)
    return ",".join(f"atempo={x:.6f}" for x in f)


def stretched(ep, x, t):
    """Samples x played t x faster, pitch kept (ffmpeg atempo - the filter the editor's sped-up copies are made with,
    /pm-tempo). Cached by content."""
    if abs(t - 1) < 1e-4 or not len(x):
        return x
    x = np.ascontiguousarray(x, dtype=np.float32)
    d = ep.work("layers", "tempo")
    os.makedirs(d, exist_ok=True)
    key = hashlib.sha1(x[::997].tobytes() + str(len(x)).encode() + f"{t:.4f}".encode()).hexdigest()[:12]
    src, dst = os.path.join(d, key + ".in.f32"), os.path.join(d, key + ".f32")
    if not os.path.exists(dst):
        x.tofile(src)
        run([FFMPEG, "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", src, "-af", atempo(t), "-f", "f32le", "-ac", "1", "-ar", str(SR), dst])
        os.remove(src)
    return np.fromfile(dst, dtype=np.float32)


def stretch_of(project, layer, it):
    """How much faster a clip's source is played in the mix, pitch kept: the row's tempo, or a clip's own speed (item.pace,
    2026-11-11) x the tempo / the project's speed - the mix is sped up by the project's speed afterwards, so it lands at
    exactly `pace` (the editor: AudioTrack tightOf / perSec). Its source is stretched by this and its `in` read there
    (in / this). THE one place: the sound graph (audio_render) and the older mix (track) both ask here - the graph knew
    only the tempo, so a paced clip was exported at x1 and cut in the middle (zugiyut-2, 2026-11-30)."""
    pace = float(it.get("pace") or 0)
    return tempo_of(layer) * (pace / float(project.get("speed") or 1) if pace > 0 else 1.0)


CLEAN_VARIANTS = ("off", "mild", "strong", "fft", "nn")  # the Noise switch's choices made up front: switching plays another file, at once


def layer_sources(ep, project, layer, clean=None):
    """({asset id: samples}, {asset id: level gain}) - each source of an audio layer through ONLY its cleaning (`clean`,
    or the layer's own): the editor applies clarity, the speech level, gains and fades live on top. The level gain is
    each source's speech level evened out (when the layer asks), measured on the pieces it uses."""
    fps = project["canvas"]["fps"]
    props = dict(layer.get("props") or {})
    if clean is not None:
        props["clean"] = clean
    props["presence"] = 0  # (clarity is live)
    items = [it for it in layer.get("items", []) if not it.get("hidden")]
    cache, levels = {}, {}
    for it in items:
        aid = it.get("asset") or props.get("asset")
        if aid not in cache:
            cache[aid], _ = read_wav(_filtered(ep, _src(ep, project, aid), props))
    for aid, x in cache.items():
        pieces = [x[int(it.get("in", 0) * SR):int((it.get("in", 0) + it["dur"] / fps) * SR)] for it in items if (it.get("asset") or props.get("asset")) == aid]
        whole = np.concatenate(pieces) if pieces else x
        levels[aid] = audio.speech_gain(whole if len(whole) > SR // 2 else x)
    return cache, levels


def is_voice(project, layer):
    """A layer of takes' sound (a person speaking) - the one the Noise switch is for."""
    return any(project["assets"].get(it.get("asset"), {}).get("kind") == "video" for it in layer.get("items", []))


def track(ep, project, layer, n, sources=None):
    """One audio layer as a mono float track of n samples (before its volume). sources: a dict that gets each source
    of the layer as the editor should play it - filtered, evened out ({asset id: samples})."""
    fps = project["canvas"]["fps"]
    props = layer.get("props") or {}
    out = np.zeros(n, dtype=np.float32)
    items = [it for it in layer.get("items", []) if not it.get("hidden")]
    cache, level = {}, {}
    for it in items:
        aid = it.get("asset") or props.get("asset")
        if aid not in cache:
            cache[aid], _ = read_wav(_filtered(ep, _src(ep, project, aid), props))
    if props.get("level") == "speech":  # each source evened out on the pieces this layer USES (not the whole take)
        for aid, x in cache.items():
            pieces = [x[int(it.get("in", 0) * SR):int((it.get("in", 0) + it["dur"] / fps) * SR)] for it in items if (it.get("asset") or props.get("asset")) == aid]
            whole = np.concatenate(pieces) if pieces else x
            level[aid] = audio.speech_gain(whole if len(whole) > SR // 2 else x)
    if sources is not None:
        for aid, x in cache.items():
            sources[aid] = x * level.get(aid, 1.0)
        for it in items:  # a softened item plays its own prepared piece in the editor (soften is per item)
            if it.get("soften"):
                aid = it.get("asset") or props.get("asset")
                a = int(it.get("in", 0) * SR)
                z = a + int(round(it["dur"] / fps * SR))
                sources[f"{aid}@{it['id']}"] = audio.soften(cache[aid][a:z].copy() * level.get(aid, 1.0))
    for it in items:  # (the row's tempo / a clip's own speed: its piece comes from the source sped up, pitch kept)
        aid = it.get("asset") or props.get("asset")
        tt = stretch_of(project, layer, it)
        x = stretched(ep, cache[aid], tt)
        a = int(it.get("in", 0) / tt * SR)
        n_out = int(round(it["dur"] / fps * SR))
        rate = float(it.get("rate", 1) if it.get("rate") is not None else 1)
        if rate <= 1e-6:  # a held frame: no sound
            continue
        if abs(rate - 1) > 1e-4:  # slow / fast motion: rate x the length of source, stretched to the item (pitch follows)
            src_n = max(2, int(round(n_out * rate)))
            seg = x[a:a + src_n]
            piece = np.interp(np.linspace(0, max(0, len(seg) - 1), n_out), np.arange(len(seg)), seg).astype(np.float32) * level.get(aid, 1.0) if len(seg) > 1 else np.zeros(0, np.float32)
        else:
            piece = x[a:a + n_out].copy() * level.get(aid, 1.0)
        if it.get("soften"):
            piece = audio.soften(piece)
        piece = piece * float(it.get("gain", 1.0))
        if not len(piece):
            continue
        fi = min(len(piece), max(1, int(float(it.get("fade_in", 0.012)) * SR)))
        piece[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(piece), int(float(it.get("fade_out", 0)) * SR))
        if fo > 0:
            piece[-fo:] *= np.linspace(1, 0, fo) ** 1.5
        at = int(it["from"] / fps * SR)
        if at >= n:
            continue
        out[at:at + len(piece)] += piece[: n - at]
    return voice_chain.apply(ep, layer["id"], out, props.get("voice"))  # the editor's voice chain (sound.ts), same code


def _audible(l):
    return l["kind"] == "audio" and not l.get("hidden") and not l.get("muted")


def _own_pace(ep, project, own, n, sp):
    """Own pace (props.own_pace - music he wants at its real tempo while the project is sped up, 2026-10-25): its sound
    is made in REAL time - every item's place on the timeline divided by the speed, so the ducks under the voices land
    where they will be heard - then stretched to the project's timeline keeping its pitch (atempo 1/speed). The export's
    speed-up (atempo speed, export_layers) brings it back to exactly its own tempo and pitch. {layer id: n samples}."""
    import copy
    real = copy.deepcopy(project)
    real["duration"] = max(1, int(round(project["duration"] / sp)))
    real["speed"] = 1  # (its timeline is real time already: a clip's own speed is that speed, nothing speeds it up after)
    for l in real["layers"]:
        for it in l.get("items") or []:
            f0 = it.get("from", 0)
            f1 = f0 + it.get("dur", 0)
            it["from"] = int(round(f0 / sp))
            it["dur"] = max(1, int(round(f1 / sp)) - it["from"])
    n_real = int(round(n / sp))
    rendered = audio_render.render(ep, real, n_real) or {}
    out = {}
    d = ep.work("layers", "own_pace")
    os.makedirs(d, exist_ok=True)
    for l in own:
        x = rendered.get(l["id"])
        if x is None:
            x = track(ep, real, next(r for r in real["layers"] if r["id"] == l["id"]), n_real, {})
        src, dst = os.path.join(d, l["id"] + ".wav"), os.path.join(d, l["id"] + ".f32")
        audio._write_mono(src, np.asarray(x, dtype=np.float32))
        run([FFMPEG, "-y", "-v", "error", "-i", src, "-af", f"atempo={1.0 / sp:.6f}", "-f", "f32le", "-ac", "1", "-ar", str(SR), dst])
        y = np.fromfile(dst, dtype=np.float32)
        y = y[:n] if len(y) >= n else np.pad(y, (0, n - len(y)))
        out[l["id"]] = y
    log(f"  · own pace: {', '.join(l['id'] for l in own)} at its real tempo (the project x{sp})")
    return out


LAST_GAIN = [None]  # the gain the last mix used - the socials' ending is mixed at the full video's gain (export_layers.social_cut)


def mix(ep, project, out_wav, stems_dir=None, speed=1.0):
    """All audio layers -> out_wav (stereo, -14 LUFS). stems_dir: also one file per layer for the editor."""
    fps = project["canvas"]["fps"]
    total = project["duration"] / fps
    n = int(round(total * SR))
    srcs = {}
    tracks = {l["id"]: track(ep, project, l, n, srcs.setdefault(l["id"], {})) for l in project["layers"] if l["kind"] == "audio"}
    rendered = audio_render.render(ep, project, n)  # the editor's own graph (clip fx, clarity, voice chain): what he heard
    if rendered:
        tracks.update(rendered)
    sp = float(project.get("speed") or 1)
    own = [l for l in project["layers"] if l["kind"] == "audio" and (l.get("props") or {}).get("own_pace")]
    if own and abs(sp - 1) > 1e-3:
        tracks.update(_own_pace(ep, project, own, n, sp))
    buf = np.zeros(n, dtype=np.float32)
    for l in project["layers"]:
        if _audible(l):
            buf += tracks[l["id"]] * float((l.get("props") or {}).get("volume", 1.0))
    raw = out_wav.replace(".wav", ".raw.wav")
    audio._write_mono(raw, buf)
    if project.get("_gain_db") is not None:  # a part joined to a whole video (the socials' ending): the whole's own gain
        gain_db = float(project["_gain_db"])
    elif np.abs(buf).max() < 1e-6:  # silence (no audio layers yet)
        gain_db = 0.0
    else:
        r = audio.run_capture([FFMPEG, "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"])
        import re
        meas = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r, re.S).group(0))
        gain_db = -14.0 - float(meas["input_i"]) if meas["input_i"] not in ("-inf", "inf") else 0.0
    af = f"volume={gain_db:.2f}dB,alimiter=limit=0.84:attack=3:release=50:level=false"
    run([FFMPEG, "-y", "-v", "error", "-i", raw, "-af", af, "-ar", str(SR), "-ac", "2", out_wav])
    if stems_dir:
        g = 10 ** (gain_db / 20)
        os.makedirs(stems_dir, exist_ok=True)
        index = {}
        for lid, tr in tracks.items():
            p = os.path.join(stems_dir, lid + ".wav")
            audio._write_mono(p, tr * g)
            index[lid] = int(os.path.getmtime(p) * 1000)
        # each layer's sources as the editor plays them live (an item = a piece of one, at its gain / fades / volume):
        # filtered, evened out and at the shared gain - only the changed ones are written again
        sdir = os.path.join(os.path.dirname(stems_dir), "src")
        os.makedirs(sdir, exist_ok=True)
        sources = {}
        for lid, per in srcs.items():
            for aid, x in per.items():
                name = f"{lid}__{aid}".replace("/", "_") + ".wav"
                p = os.path.join(sdir, name)
                y = (x * g).astype(np.float32)
                sig = "f" + hashlib.sha1(np.round(y[::997] * 1e4).tobytes()).hexdigest()[:11]
                if not (os.path.exists(p) and os.path.exists(p + ".sig") and open(p + ".sig").read() == sig):
                    _write_float(p, y)
                    open(p + ".sig", "w").write(sig)
                sources[f"{lid}|{aid}"] = {"file": name, "v": int(os.path.getmtime(p) * 1000)}
        # a voice's Noise switch: every cleaning made up front ("<layer>|<asset>|<clean>") - switching swaps the file.
        # These are cleaning ONLY, at the shared gain: clarity (presence), the speech level (levels[key]), gains, fades
        # and the voice chain are applied live by the editor.
        levels = {}
        for l in project["layers"]:
            if l["kind"] != "audio" or not is_voice(project, l):
                continue
            for v in sorted(set(CLEAN_VARIANTS) | {(l.get("props") or {}).get("clean") or "off"}):
                srcs_v, lv = layer_sources(ep, project, l, v)
                for aid, x in srcs_v.items():
                    levels[f"{l['id']}|{aid}|{v}"] = round(float(lv[aid]), 5)  # x this live when the layer's level is "speech"
                    name = f"{l['id']}__{aid}__{v}".replace("/", "_") + ".wav"
                    p = os.path.join(sdir, name)
                    y = (x * g).astype(np.float32)
                    sig = "f" + hashlib.sha1(np.round(y[::997] * 1e4).tobytes()).hexdigest()[:11]
                    if not (os.path.exists(p) and os.path.exists(p + ".sig") and open(p + ".sig").read() == sig):
                        _write_float(p, y)
                        open(p + ".sig", "w").write(sig)
                    sources[f"{l['id']}|{aid}|{v}"] = {"file": name, "v": int(os.path.getmtime(p) * 1000)}
        save_json(os.path.join(stems_dir, "stems.json"), {"gain_db": round(gain_db, 2), "stems": index, "sources": sources, "levels": levels})
    log(f"  · sound mixed ({total:.1f}s, {len(tracks)} audio layers, {gain_db:+.1f} dB to -14 LUFS)")
    LAST_GAIN[0] = gain_db
    return out_wav


def stems(ep, project=None):
    """The editor's sound: one file per audio layer (work/public/layers/stems), seconds."""
    from . import project as projectlib
    project = project or projectlib.load(ep)
    return mix(ep, project, ep.work("layers", "mix.wav"), stems_dir=ep.work("public", "layers", "stems", "x")[:-2])


if __name__ == "__main__":
    import sys
    from .common import Episode
    stems(Episode(sys.argv[1]))
