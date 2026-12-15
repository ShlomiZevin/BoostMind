"""Shared helpers: paths, ffmpeg discovery, json io, logging."""
import glob
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30
W, H = 1080, 1920
SR = 48000


def _find_ff(name):
    p = shutil.which(name)
    if p:
        return p
    hits = glob.glob(os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages",
                                  "Gyan.FFmpeg*", "ffmpeg-*", "bin", name + ".exe"))
    if hits:
        return hits[0]
    sys.exit(f"✖ {name} not found. Install with: winget install Gyan.FFmpeg")


FFMPEG = _find_ff("ffmpeg")
FFPROBE = _find_ff("ffprobe")


def run(cmd, quiet=True):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        tail = (r.stderr or "")[-1500:]
        raise RuntimeError(f"command failed: {' '.join(map(str, cmd[:6]))} …\n{tail}")
    return r.stdout


def ffprobe(path):
    out = run([FFPROBE, "-v", "error", "-show_streams", "-show_format", "-of", "json", path])
    return json.loads(out)


def load_json(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def log(msg):
    print(msg, flush=True)


_HOME_RE = re.compile(r"^[a-zA-Z]:[\\/]users[\\/][^\\/]+[\\/](.+)$", re.I)


def local_path(p):
    """A path written on another of his computers (C:/Users/<someone else>/Downloads/...) -> the same place under THIS
    computer's home, when it isn't there as written (the studio online: render/cloud/layout.mjs localPath)."""
    if not p or os.path.exists(p):
        return p
    m = _HOME_RE.match(os.path.normpath(os.path.abspath(p)))
    return os.path.join(os.path.expanduser("~"), m.group(1)) if m else p


class Episode:
    """Folder layout of one sketch:
        episode.json, script.txt, input/ (raw footage, any structure),
        corrections.json (optional, hand fixes), backgrounds/ (optional, <char>.jpg)
        work/ (generated; safe to delete), out/ (final mp4)
    """

    def __init__(self, path):
        self.dir = os.path.abspath(path)
        self.cfg = load_json(self.p("episode.json"), {})
        if self.cfg.get("input_dir"):
            self.cfg["input_dir"] = local_path(self.cfg["input_dir"])
        preset_name = self.cfg.get("preset", "zoom-he")
        self.preset = load_json(os.path.join(ROOT, "presets", preset_name + ".json"), {})
        # an episode can override single timing values (e.g. a longer hold after the removal for an end card)
        self.preset["timing"] = {**self.preset.get("timing", {}), **self.cfg.get("timing", {})}
        self.id = os.path.basename(self.dir)

    def p(self, *parts):
        return local_path(os.path.join(self.dir, *parts))

    def work(self, *parts):
        d = self.p("work", *parts[:-1]) if len(parts) > 1 else self.p("work")
        os.makedirs(d, exist_ok=True)
        return self.p("work", *parts)

    @property
    def public(self):
        """Folder Remotion serves as its public dir."""
        d = self.p("work", "public")
        os.makedirs(d, exist_ok=True)
        return d

    @property
    def characters(self):
        return self.cfg["characters"]

    def char(self, cid):
        return next(c for c in self.characters if c["id"] == cid)


class remotion_env:
    """`with remotion_env("export") as env: subprocess.run([... remotion ...], env=env)` - a Remotion run with its own
    temp folder (%TEMP%\\zc-remotion\\<tag>-<pid>-<n>), deleted when it ends. Remotion's own delete fails on Windows (the
    browser still holds the files), so every run left ~120 MB in %TEMP% - 69 GB filled his C: (2026-12-15). Whatever a
    killed run leaves, the studio sweeps (render/temp-sweep.mjs). Same idea as tools/stills.mjs for Node."""

    def __init__(self, tag="run"):
        self.tag = tag

    def __enter__(self):
        import tempfile
        root = os.path.join(tempfile.gettempdir(), "zc-remotion")
        os.makedirs(root, exist_ok=True)
        self.dir = tempfile.mkdtemp(prefix=f"{self.tag}-{os.getpid()}-", dir=root)
        return {**os.environ, "TEMP": self.dir, "TMP": self.dir, "TMPDIR": self.dir}

    def __exit__(self, *exc):
        import time
        for _ in range(5):  # (the browser may hold a file a moment after the run ends)
            shutil.rmtree(self.dir, ignore_errors=True)
            if not os.path.exists(self.dir):
                break
            time.sleep(0.5)
        return False
