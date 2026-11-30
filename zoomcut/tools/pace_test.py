"""The sound's speeds in the EXPORT, measured: python tools/pace_test.py   (nothing of his is touched - a temp folder)
Each source is a tone whose pitch says where in the source it is (a rising / falling chirp), and every speed but `rate`
keeps the pitch - so the pitch heard at a moment of the mix IS the place in the source being played. Every clip is
measured at many moments and compared to the editor's own formula (render/src/layers/AudioTrack.tsx perSec, written out
again here): a clip's own speed (pace) alone / under a project speed / with the row's tempo / with a tape rate / with its
own cleaning / in an own_pace row / two paces of one asset / none - in the mix, the older fallback mix, the editor's
stems, the socials' window, the 15 fps phone test, and after the final speed-up (real time). And: ducks land where they
should, the speech level reaches a paced clip, a clip sounds to its last frame (not cut in the middle of its line)."""
import copy
import json
import os
import subprocess
import sys
import tempfile

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.stdout.reconfigure(encoding="utf-8")
from pipeline import audio, audio_render, export_layers, layers_audio  # noqa: E402
from pipeline.common import FFMPEG, SR, Episode  # noqa: E402
from pipeline.media import read_wav  # noqa: E402

F0, SLOPE, LEN, FPS = 300.0, 70.0, 40.0, 30   # the chirp: F0 + SLOPE x second of the source (Hz)
HOP = 0.05
bad = []


def chirp(path, sign=1):
    t = np.arange(int(LEN * SR)) / SR
    f = F0 + SLOPE * t if sign > 0 else F0 + SLOPE * (LEN - t)
    audio._write_mono(path, (0.4 * np.sin(2 * np.pi * np.cumsum(f) / SR)).astype(np.float32))


def pitch(x, t, win=0.06):
    a = int((t - win / 2) * SR)
    s = x[max(0, a):a + int(win * SR)]
    if len(s) < int(win * SR) // 2 or np.sqrt(np.mean(s ** 2)) < 1e-4:
        return None
    n = 1 << 16
    m = np.abs(np.fft.rfft(s * np.hanning(len(s)), n))
    m[: int(100 * n / SR)] = 0
    return np.argmax(m) * SR / n


ROWS = {"plain": {}, "tempo": {"tempo": 1.2}, "own": {"own_pace": True}, "owntempo": {"own_pace": True, "tempo": 1.25}, "voice": {}}
CLIPS = [  # (row, asset, settings, in, frames)
    ("plain", "up", {}, 3.0, 60), ("plain", "up", {"pace": 1.85}, 2.0, 60), ("plain", "up", {"pace": 1.3}, 2.0, 60),
    ("plain", "up", {"pace": 0.8}, 6.0, 45), ("plain", "down", {"pace": 1.85}, 1.0, 45), ("plain", "up", {"rate": 1.25}, 4.0, 45),
    ("plain", "up", {"pace": 1.6, "rate": 1.25}, 4.0, 45), ("plain", "up", {"pace": 1.5, "clean": "mild"}, 5.0, 45),
    ("plain", "up", {"pace": 1.5, "fx": {"level": -2}}, 5.0, 45), ("plain", "up", {"pace": 2.6}, 1.0, 45),
    ("tempo", "up", {}, 3.0, 45), ("tempo", "up", {"pace": 1.4}, 3.0, 45), ("tempo", "down", {"pace": 1.4, "rate": 0.8}, 3.0, 45),
    ("own", "up", {}, 3.0, 45), ("own", "up", {"pace": 1.4}, 3.0, 45), ("own", "up", {"rate": 1.2}, 3.0, 45),
    ("owntempo", "up", {}, 3.0, 45), ("owntempo", "up", {"pace": 1.4}, 3.0, 45), ("voice", "up", {"pace": 1.7}, 3.0, 60)]


def project(speed):
    at, layers = 6, {k: {"id": k, "kind": "audio", "props": dict(v), "items": []} for k, v in ROWS.items()}
    for k, (row, aid, o, i, n) in enumerate(CLIPS):
        layers[row]["items"].append({"id": f"c{k}", "from": at, "dur": n, "in": i, "asset": aid, **o})
        at += n + 9
    return {"format": "sketch-studio/1", "canvas": {"w": 1080, "h": 1920, "fps": FPS}, "speed": speed, "duration": at + 6,
            "assets": {"up": {"kind": "audio", "src": "up.wav"}, "down": {"kind": "audio", "src": "down.wav"}},
            "layers": list(layers.values())}


def per_sec(p, l, it):  # (the editor: seconds of the source per second of the timeline)
    pr, sp = l.get("props") or {}, p.get("speed") or 1
    k = it["pace"] / sp if it.get("pace") else 1 / (sp if pr.get("own_pace") else 1)
    return it.get("rate", 1) * (pr.get("tempo") or 1) * k


def measure(name, x, p, at0=0.0, div=1.0):
    """x = the sound; at0 = the timeline second it starts at; div = it plays div x faster than the timeline."""
    fails, n = [], 0
    for l in p["layers"]:
        for it in l["items"]:
            a, z, k = it["from"] / FPS, (it["from"] + it["dur"]) / FPS, per_sec(p, l, it)
            ts = np.arange(max(a, at0) + 0.15, z - 0.07, HOP)
            if not len(ts):
                continue
            n += 1
            worst = 0.0
            for t in ts:
                f = pitch(x, (t - at0) / div)
                if f is None:
                    worst = 9.0
                    break
                s = (f / it.get("rate", 1) - F0) / SLOPE
                worst = max(worst, abs((s if it["asset"] == "up" else LEN - s) - (it["in"] + (t - a) * k)))
            if worst > 0.15:
                fails.append(f"{l['id']}/{it['id']} pace={it.get('pace')} rate={it.get('rate')} clean={it.get('clean')}: "
                             + ("silent in places" if worst >= 9 else f"off by {worst:.2f} s of the source"))
    print(f"{'FAIL' if fails or not n else 'ok  '} {name}: {n - len(fails)} of {n} clips in their place", flush=True)
    for f in fails:
        print("       " + f, flush=True)
    bad.extend(f"{name}: {f}" for f in (fails or ([] if n else ["nothing measured"])))


def faster(x, s):
    r = subprocess.run([FFMPEG, "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={s}", "-f", "f32le", "-"],
                       input=np.asarray(x, dtype="<f4").tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype="<f4")


def left(path):  # (the mix is stereo, both ears the same)
    return read_wav(path)[0][::2]


def window(p, a, b):
    """The project as the window [a, b) should sound: the same clips at the same places, ending at b."""
    out = {**p, "layers": []}
    for l in p["layers"]:
        its = [{**i, "dur": min(i["dur"], b - i["from"])} for i in l["items"] if i["from"] < b and i["from"] + i["dur"] > a]
        out["layers"].append({**l, "items": its})
    return out


def check(name, ok, what):
    print(f"{'ok  ' if ok else 'FAIL'} {name}: {what}", flush=True)
    if not ok:
        bad.append(name)


def db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def main():
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(os.path.join(d, "_pace-test"))
        ep = Episode(os.path.join(d, "_pace-test"))
        with open(ep.p("episode.json"), "w") as fh:
            json.dump({}, fh)
        chirp(ep.p("up.wav"))
        chirp(ep.p("down.wav"), -1)
        wav = ep.work("layers", "export.wav")
        stems = ep.work("public", "layers", "stems", "x")[:-2]
        for sp in (1.0, 1.25, 0.9):
            p = project(sp)
            layers_audio.mix(ep, p, wav, stems_dir=stems if sp == 1.25 else None)
            assert not audio_render.FAILED, "the sound graph failed"
            x = left(wav)
            measure(f"mix, project x{sp}", x, p)
            if sp != 1:
                measure(f"after the speed-up, project x{sp}", faster(x, sp), p, div=sp)
            if sp == 1.25:
                for l in p["layers"]:
                    measure(f"stem {l['id']}", read_wav(os.path.join(stems, l["id"] + ".wav"))[0], {**p, "layers": [l]})
            for k in (3, 10, 11, 13, 14, 17):  # the socials' part: it begins inside a clip, 0.5 s in
                it = next(i for l in p["layers"] for i in l["items"] if i["id"] == f"c{k}")
                a = it["from"] + 15
                b = min(a + 100, p["duration"])
                layers_audio.mix(ep, export_layers.version_of(p, "window", a, b), wav)
                measure(f"socials' part from c{k} + 0.5 s, project x{sp}", left(wav), window(p, a, b), at0=a / FPS)
        p = project(1.25)
        layers_audio.mix(ep, export_layers.at_fps(copy.deepcopy(p), 2), wav)
        measure("the phone test (15 fps)", left(wav), p)
        # ducking: a duck over the paced clip of 'voice' dips it there and only there
        p = project(1.25)
        v = next(l for l in p["layers"] if l["id"] == "voice")["items"][0]
        p["layers"] = [l for l in p["layers"] if l["id"] == "voice"] + [{"id": "d", "kind": "audio", "props": {}, "items": [
            {"id": "d1", "from": v["from"] + 20, "dur": 20, "in": 0, "asset": "down", "gain": 0.0, "duck": -12}]}]
        y = audio_render.render(ep, p, int(p["duration"] / FPS * SR))["voice"]
        part = lambda a, z: db(y[int((v["from"] + a) / FPS * SR):int((v["from"] + z) / FPS * SR)])
        dips = [part(23, 38) - part(5, 16), part(45, 58) - part(5, 16)]
        check("ducking a paced clip", abs(dips[0] + 12) < 1.5 and abs(dips[1]) < 1.5, f"{dips[0]:.1f} dB under the duck, {dips[1]:+.1f} dB after it")
        # the speech level reaches a paced clip like any other
        p = project(1.0)
        p["layers"] = [{"id": "lv", "kind": "audio", "props": {"level": "speech"}, "items": [
            {"id": "a", "from": 0, "dur": 45, "in": 3, "asset": "up"}, {"id": "b", "from": 60, "dur": 45, "in": 3, "asset": "up", "pace": 1.5}]}]
        y = audio_render.render(ep, p, int(p["duration"] / FPS * SR))["lv"]
        r = [db(y[int(a * SR):int((a + 1) * SR)]) for a in (0.2, 2.2)]
        check("the speech level on a paced clip", abs(r[0] - r[1]) < 1, f"x1 {r[0]:.1f} dB, paced {r[1]:.1f} dB")
        # the older mix (when the sound graph fails)
        audio_render.render = lambda *a, **k: None
        for sp in (1.0, 1.25):
            p = project(sp)
            layers_audio.mix(ep, p, wav)
            measure(f"the older fallback mix, project x{sp}", left(wav), p)
    print("\nALL OK" if not bad else f"\n{len(bad)} FAILED", flush=True)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
