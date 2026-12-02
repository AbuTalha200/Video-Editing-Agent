#!/usr/bin/env python3
"""StyleClone v3 Forensic Video Engine (forensic_engine.py).

Pure Python 3.8+ standard library (zero mandatory pip packages).
Auto-discovers ffmpeg via PATH, FFMPEG_PATH, or imageio_ffmpeg, and gracefully
falls back to parsing `ffmpeg -i` when ffprobe is unavailable.

Measures all 12 video-editing dimensions:
  1. Container & Canvas          7. Layout & Caption Zones
  2. Cuts & Transitions          8. Typography (via high-res stills)
  3. Pacing & Hook Curve         9. Captions (via zoomed caption_crops)
  4. Shot-Interior Motion/Smooth 10. Speech & Waveform VAD Pauses
  5. CIELAB Color & Polarity     11. EBU R128 Loudness & Adaptive Music Bed
  6. Grading, Contrast & Texture 12. 3-Band Spectral SFX Signature

Emits one canonical `style-dna.json` (schema `styleclone/3.0`) across both
single-video `measure` and multi-video `batch`, plus tagged `evidence.md`
(`SEEN` / `INFERRED` / `UNKNOWN`), 4-tier inspection sheets, 18-metric
`compare` (with 0–100 Style Fidelity Score), and style-only `compile-skill`.
"""

import argparse
import array
import bisect
import collections
import json
import math
import operator
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import zipfile

VERSION = "3.0.0"
SCHEMA = "styleclone/3.0"

# Cut detector thresholds (calibrated on real timelines)
P = dict(
    px=12,
    hard=0.25,
    rel=0.20,
    win=8,
    steady=0.60,
    soft=0.05,
    sharp=0.40,
    fade_min=1.2,
    fade_len=6,
    fade_max=75,
    fade_total=10.0,
    fade_lin=0.35,
    fade_area=0.35,
)

SHEET_COLS, SHEET_ROWS, SWEEP_STEP = 4, 4, 3.0
# 7-frame micro-motion strips @ 0.067s (2 frames at 30fps) around each edit
EDIT_STEP, EDIT_SPAN, EDIT_ROWS, EDIT_SHEETS = 0.067, 3, 5, 8
GW, GH = 64, 36
CW, CH, CFPS = 96, 54, 2
BED_RISE, BED_ABS = 6.0, 26.0
HIT_DB = 14.0

MODEL_URL = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/{}"
MODEL_DIRS = [
    "~/.cache/style-cloner",
    "~/.cache/reverse-any-video",
    "~/.cache/whisper",
    "~/.cache/whisper.cpp",
    "~/.cache/hyperframes/whisper/models",
    "/opt/homebrew/share/whisper-cpp",
    "/usr/local/share/whisper-cpp",
    "~/whisper.cpp/models",
]
MODEL_ORDER = [
    "ggml-small.en.bin", "ggml-small.bin",
    "ggml-medium.en.bin", "ggml-medium.bin",
    "ggml-base.en.bin", "ggml-base.bin",
    "ggml-large-v3-turbo.bin", "ggml-large-v3.bin",
    "ggml-tiny.en.bin",
]


def log(msg: str):
    print(f"[styleclone {time.strftime('%H:%M:%S')}] {msg}", flush=True)


def find_ffmpeg():
    env = os.environ.get("FFMPEG_PATH")
    if env and os.path.isfile(env):
        return env
    p = shutil.which("ffmpeg")
    if p:
        return p
    try:
        import imageio_ffmpeg  # type: ignore
        exe = imageio_ffmpeg.get_ffmpeg_exe()
        if exe and os.path.isfile(exe):
            return exe
    except Exception:
        pass
    return None


def find_ffprobe():
    env = os.environ.get("FFPROBE_PATH")
    if env and os.path.isfile(env):
        return env
    return shutil.which("ffprobe")


def require_ffmpeg() -> str:
    exe = find_ffmpeg()
    if not exe:
        sys.exit(
            "ffmpeg not found. Install ffmpeg (or `pip install imageio-ffmpeg`) "
            "or set FFMPEG_PATH. Run: python3 tools/style_cloner/cloner.py doctor"
        )
    return exe


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


# ------------------------------------------------------------------ math helpers

def pct(xs, q):
    if not xs:
        return None
    s = sorted(xs)
    k = (len(s) - 1) * q
    a = int(k)
    b = min(a + 1, len(s) - 1)
    return s[a] + (s[b] - s[a]) * (k - a)


def r(x, n=2):
    return None if x is None else round(float(x), n)


def db(p):
    return 10.0 * math.log10(p) if p > 0 else -120.0


def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def rate(s):
    if not s or s == "0/0":
        return 0.0
    if "/" in str(s):
        n, d = str(s).split("/")
        return float(n) / float(d) if float(d) else 0.0
    return float(s)


def _med(vals, n=2):
    clean = sorted(v for v in vals if v is not None)
    if not clean:
        return None
    m = len(clean)
    val = clean[m // 2] if m % 2 else (clean[m // 2 - 1] + clean[m // 2]) / 2.0
    return r(val, n)


def _slugify(name):
    s = re.sub(r"[^a-z0-9]+", "-", (name or "creator").lower()).strip("-")
    return s or "creator"


def find_model(explicit=None, lang="en"):
    if explicit:
        return explicit if os.path.isfile(explicit) else None
    env = os.environ.get("STYLECLONE_WHISPER_MODEL") or os.environ.get("RAV_WHISPER_MODEL")
    if env and os.path.isfile(env):
        return env
    for name in MODEL_ORDER:
        if lang != "en" and ".en." in name:
            continue
        for d in MODEL_DIRS:
            p = os.path.expanduser(os.path.join(d, name))
            if os.path.isfile(p):
                return p
    return None


# ------------------------------------------------------------------ doctor / get

def cmd_doctor(a):
    ok = True
    print(f"StyleClone Forensic Engine {VERSION} (schema {SCHEMA}), Python {sys.version.split()[0]}")
    ff = find_ffmpeg()
    fp = find_ffprobe()
    print(f"  {'ok ' if ff else 'NO '} {'ffmpeg':14s} {ff or 'missing: required (install ffmpeg or pip install imageio-ffmpeg)'}")
    ok &= bool(ff)
    print(f"  {'ok ' if fp else 'FB '} {'ffprobe':14s} {fp or 'missing: will use ffmpeg -i metadata fallback'}")
    for tool, why in (
        ("whisper-cli", "optional speech transcription (waveform VAD fallback active)"),
        ("yt-dlp", "optional URL download (only for get command)"),
        ("node", "optional headless MP4 rendering / VideoHub bridge"),
    ):
        p = shutil.which(tool)
        print(f"  {'ok ' if p else 'OPT'} {tool:14s} {p or why}")
    if ff:
        f_out = run([ff, "-hide_banner", "-filters"]).stdout
        for flt in ("ebur128", "loudnorm", "scale", "tile", "select", "metadata"):
            good = re.search(r"\s" + flt + r"\s", f_out) is not None
            print(f"  {'ok ' if good else 'NO '} ffmpeg filter  {flt}")
            if flt in ("scale", "tile", "select"):
                ok &= good
    m = find_model()
    if not m and getattr(a, "get_model", False):
        d = os.path.expanduser(os.environ.get("RAV_MODEL_DIR", MODEL_DIRS[0]))
        os.makedirs(d, exist_ok=True)
        name = getattr(a, "model_name", "ggml-small.en.bin")
        m = os.path.join(d, name)
        print(f"  downloading {name} to {d} ...")
        urllib.request.urlretrieve(MODEL_URL.format(name), m + ".part")
        os.replace(m + ".part", m)
    print(f"  {'ok ' if m else 'OPT'} {'whisper model':14s} {m or 'not installed (waveform VAD fallback active)'}")
    print("READY" if ok else "NOT READY: install ffmpeg first")
    return 0 if ok else 1


def cmd_get(a):
    yt = shutil.which("yt-dlp")
    if not yt:
        sys.exit("yt-dlp not found. Install yt-dlp to download URLs.")
    os.makedirs(a.out, exist_ok=True)
    tpl = os.path.join(a.out, "%(id)s.%(ext)s")
    cmd = [
        yt, "-f", "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080]/b",
        "--merge-output-format", "mp4", "-o", tpl, "--no-playlist",
        "--print", "after_move:filepath", a.url,
    ]
    if a.section:
        cmd[1:1] = ["--download-sections", f"*{a.section}", "--force-keyframes-at-cuts"]
    p = run(cmd)
    if p.returncode:
        sys.exit(p.stderr[-800:])
    print(p.stdout.strip().splitlines()[-1])
    return 0


# ------------------------------------------------------------------ container probe (ffprobe + ffmpeg fallback)

def probe(path: str) -> dict:
    fp = find_ffprobe()
    if fp:
        p = run([fp, "-v", "error", "-show_format", "-show_streams", "-of", "json", path])
        if p.returncode == 0 and p.stdout.strip():
            j = json.loads(p.stdout)
            v = next((s for s in j.get("streams", []) if s.get("codec_type") == "video" and s.get("disposition", {}).get("attached_pic") != 1), None)
            au = next((s for s in j.get("streams", []) if s.get("codec_type") == "audio"), None)
            if v:
                f = j.get("format", {})
                avg, rr = rate(v.get("avg_frame_rate")), rate(v.get("r_frame_rate"))
                rot = 0
                for sd in v.get("side_data_list", []):
                    rot = int(sd.get("rotation", rot) or 0)
                w, h = int(v["width"]), int(v["height"])
                if abs(rot) in (90, 270):
                    w, h = h, w
                out = dict(
                    file=os.path.basename(path),
                    bytes=int(f.get("size", os.path.getsize(path))),
                    duration=float(f.get("duration") or v.get("duration") or 0.0),
                    container=f.get("format_name"),
                    bitrate_kbps=r(float(f.get("bit_rate", 0)) / 1000.0, 0),
                    width=w, height=h,
                    aspect="9:16" if h > w else ("1:1" if w == h else "16:9"),
                    fps=r(avg or rr or 30.0, 3),
                    fps_str=v.get("avg_frame_rate") if avg else (v.get("r_frame_rate") or "30"),
                    vfr=bool(avg and rr and abs(avg - rr) > 0.02),
                    vcodec=v.get("codec_name"),
                    profile=v.get("profile"),
                    pix_fmt=v.get("pix_fmt"),
                    rotation=rot,
                    encoder=(f.get("tags") or {}).get("encoder") or (v.get("tags") or {}).get("encoder"),
                    probe_method="ffprobe",
                )
                if au:
                    out.update(
                        acodec=au.get("codec_name"),
                        sample_rate=int(au.get("sample_rate", 0) or 0),
                        channels=au.get("channels"),
                        abitrate_kbps=r(float(au.get("bit_rate", 0) or 0) / 1000.0, 0),
                    )
                return out

    # Fallback: parse `ffmpeg -i` stderr when ffprobe is unavailable (Auditor fix B2)
    ff = require_ffmpeg()
    p = run([ff, "-hide_banner", "-i", os.path.abspath(path)])
    txt = p.stderr
    m_dur = re.search(r"Duration:\s*(\d+):(\d+):([\d.]+)", txt)
    dur = (int(m_dur.group(1)) * 3600 + int(m_dur.group(2)) * 60 + float(m_dur.group(3))) if m_dur else 0.0
    m_br = re.search(r"bitrate:\s*(\d+)\s*kb/s", txt)
    m_v = re.search(r"Stream #[^\n]*Video:\s*([^,\s]+)[^\n]*?(\d{2,5})x(\d{2,5})", txt)
    if not m_v:
        sys.exit("Could not read video stream via ffmpeg -i: " + txt[-400:])
    vcodec, w, h = m_v.group(1), int(m_v.group(2)), int(m_v.group(3))
    m_fps = re.search(r"([\d.]+)\s*fps", txt[m_v.start():m_v.start() + 300])
    fps = float(m_fps.group(1)) if m_fps else 30.0
    m_rot = re.search(r"rotation of\s*(-?\d+)", txt)
    rot = int(m_rot.group(1)) if m_rot else 0
    if abs(rot) in (90, 270):
        w, h = h, w
    out = dict(
        file=os.path.basename(path),
        bytes=os.path.getsize(path),
        duration=r(dur, 3),
        container=os.path.splitext(path)[1].lstrip(".") or "mp4",
        bitrate_kbps=float(m_br.group(1)) if m_br else None,
        width=w, height=h,
        aspect="9:16" if h > w else ("1:1" if w == h else "16:9"),
        fps=r(fps, 3),
        fps_str=f"{fps:.3f}".rstrip("0").rstrip("."),
        vfr=False,
        vcodec=vcodec,
        profile=None,
        pix_fmt=None,
        rotation=rot,
        encoder=None,
        probe_method="ffmpeg_fallback",
    )
    m_a = re.search(r"Stream #[^\n]*Audio:\s*([^,\s]+)[^\n]*?,\s*(\d+)\s*Hz,\s*([^,\n]+)", txt)
    if m_a:
        ch_txt = m_a.group(3).lower()
        ch = 1 if "mono" in ch_txt else (2 if "stereo" in ch_txt else 2)
        out.update(acodec=m_a.group(1), sample_rate=int(m_a.group(2)), channels=ch, abitrate_kbps=None)
    return out


# ------------------------------------------------------------------ single-pass video decode

def sweep_step(duration, per_sheet, max_sheets=40):
    step = SWEEP_STEP
    if duration <= 0:
        return step
    while duration / step / per_sheet > max_sheets:
        step *= 2
    return step


def video_pass(path, info, work, sheets, make_sheets=True):
    ff = require_ffmpeg()
    fps_str = info["fps_str"] or "30"
    fr = rate(fps_str) or float(info.get("fps") or 30.0)
    w, h = info["width"], info["height"]
    cols, rows, cell = (SHEET_COLS, SHEET_ROWS, 384) if w >= h else (6, 2, 216)
    step = sweep_step(info["duration"], cols * rows)
    every = max(1, round(fr * step))
    cevery = max(1, round(fr / CFPS))
    fc = [
        f"[0:v]fps={fps_str},split={3 if make_sheets else 2}[a][b]" + ("[c]" if make_sheets else ""),
        f"[a]scale=160:90,select='gte(scene\\,0)',metadata=print:key=lavfi.scene_score:file=scene.txt,scale={GW}:{GH}:flags=area,format=gray[g]",
        f"[b]select='not(mod(n\\,{cevery}))',scale={CW}:{CH}:flags=area,format=rgb24[col]",
    ]
    if make_sheets:
        fc.append(f"[c]select='not(mod(n\\,{every}))',scale={cell}:-2,tile={cols}x{rows}[sh]")
    cmd = [
        ff, "-nostdin", "-v", "error", "-y", "-i", os.path.abspath(path),
        "-filter_complex", ";".join(fc),
        "-map", "[g]", "-f", "rawvideo", "pipe:1",
        "-map", "[col]", "-fps_mode", "passthrough", "-f", "rawvideo", "colour.rgb",
    ]
    if make_sheets:
        cmd += ["-map", "[sh]", "-fps_mode", "passthrough", "-q:v", "5", os.path.join(os.path.abspath(sheets), "sweep_%03d.jpg")]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=work)
    size = GW * GH
    lut = [0] * 511
    for d in range(-255, 256):
        lut[d] = 1 if abs(d) >= P["px"] else 0
    get = lut.__getitem__
    sub = operator.sub
    frames, mad, chg, luma = [], [], [], []
    prev = None
    while True:
        b = proc.stdout.read(size)
        if len(b) < size:
            break
        frames.append(b)
        luma.append(sum(b) / size)
        if prev is None:
            mad.append(0.0)
            chg.append(0.0)
        else:
            d = list(map(sub, b, prev))
            mad.append(sum(map(abs, d)) / size)
            chg.append(sum(map(get, d)) / size)
        prev = b
    err = proc.stderr.read().decode("utf8", "replace")
    if proc.wait() != 0 or not frames:
        sys.exit("ffmpeg failed on video pass: " + err[-500:])
    scene = [0.0] * len(frames)
    sc = os.path.join(work, "scene.txt")
    if os.path.exists(sc):
        i = -1
        with open(sc, encoding="utf8", errors="replace") as fh:
            for line in fh:
                if line.startswith("frame:"):
                    i = int(line[6:].split()[0])
                elif line.startswith("lavfi.scene_score=") and 0 <= i < len(scene):
                    scene[i] = float(line.split("=")[1])
    return dict(
        fps=fr, frames=frames, mad=mad, chg=chg, luma=luma, scene=scene,
        n=len(frames), colour_step=cevery / fr,
        sweep=dict(step=every / fr, cols=cols, rows=rows, cell=cell),
    )


# ------------------------------------------------------------------ cuts & pacing

def frame_mad(a, b):
    return sum(map(abs, map(operator.sub, a, b))) / len(a)


def local_norm(x, i, w):
    lo, hi = max(0, i - w), min(len(x), i + w + 1)
    s = sorted(x[lo:max(lo, i - 1)] + x[min(hi, i + 2):hi])
    return s[len(s) // 2] if s else 0.0


GRADUAL = ("fade_black", "fade_white", "dissolve", "wipe")


def detect_edits(sig, prm=None):
    p = dict(P)
    if prm:
        p.update(prm)
    fps, chg, mad, luma, scene, g = sig["fps"], sig["chg"], sig["mad"], sig["luma"], sig["scene"], sig["frames"]
    n = len(chg)
    edits = []
    for i in range(1, n):
        c = chg[i]
        if c < p["soft"]:
            continue
        if c < max(chg[max(1, i - 2):i + 3]):
            continue
        base = local_norm(chg, i, p["win"])
        steady = max(chg[i - 1], chg[min(i + 1, n - 1)]) >= p["steady"] * c
        if c >= p["hard"] and c - base >= p["rel"] and not steady:
            kind = "cut"
        elif max(chg[i - 2] if i >= 2 else 0, chg[i - 1], chg[min(i + 1, n - 1)], chg[min(i + 2, n - 1)]) <= p["sharp"] * c:
            kind = "soft"
        else:
            continue
        edits.append(dict(f=i, t=round(i / fps, 3), kind=kind, chg=round(c, 3), scene=round(scene[i], 3)))

    cuts = [e for e in edits if e["kind"] == "cut"]
    for a, b in zip(cuts, cuts[1:]):
        if b["f"] - a["f"] <= 3 and a["f"] >= 2 and b["f"] + 1 < n and frame_mad(g[a["f"] - 1], g[b["f"]]) < 4:
            a["kind"] = "flash"
            b["kind"] = "drop"
    edits = [e for e in edits if e["kind"] != "drop"]

    i = 1
    busy = sorted(e["f"] for e in edits if e["kind"] in ("cut", "flash"))
    while i < n:
        if mad[i] < p["fade_min"]:
            i += 1
            continue
        j = i
        while j + 1 < n and mad[j + 1] >= p["fade_min"] * 0.6 and j - i < p["fade_max"]:
            j += 1
        while j > i and mad[j] < p["fade_min"] * 0.5:
            j -= 1
        k = bisect.bisect_left(busy, i)
        clash = k < len(busy) and busy[k] <= j
        L = j - i + 1
        if L >= p["fade_len"] and not clash:
            a, b = g[max(0, i - 1)], g[j]
            total = frame_mad(a, b)
            if total >= p["fade_total"]:
                m = g[(i + j) // 2]
                mix = bytes((x + y) >> 1 for x, y in zip(a, b))
                lin = frame_mad(m, mix) / total
                sweep = sum(chg[i:j + 1])
                area = sum(1 for x, y in zip(a, b) if abs(x - y) >= p["px"]) / len(a)
                dark = min(range(max(0, i - 1), j + 1), key=luma.__getitem__)
                light = max(range(max(0, i - 1), j + 1), key=luma.__getitem__)
                kind = None
                if max(g[dark]) < 48 and max(luma[max(0, i - 1)], luma[j]) > luma[dark] + 8:
                    kind = "fade_black"
                elif min(g[light]) > 200 and min(luma[max(0, i - 1)], luma[j]) < luma[light] - 8:
                    kind = "fade_white"
                elif area >= p["fade_area"] and lin <= p["fade_lin"]:
                    kind = "dissolve"
                elif area >= p["fade_area"] and 0.5 <= sweep <= 1.6:
                    kind = "wipe"
                if kind:
                    edits.append(dict(
                        f=(i + j) // 2, t=round((i + j) / 2 / fps, 3), kind=kind,
                        chg=round(total / 255, 3), scene=0.0,
                        dur=round(L / fps, 3), start=round(i / fps, 3),
                        end=round(j / fps, 3), linearity=round(lin, 3),
                    ))
        i = j + 1

    edits.sort(key=lambda e: e["f"])
    out = []
    for e in edits:
        last = out[-1] if out else None
        if last and e["kind"] == "fade_black" and last["kind"] == "fade_black" and e["start"] - last["end"] <= 0.5:
            last.update(
                end=e["end"],
                dur=round(e["end"] - last["start"], 3),
                t=round((last["start"] + e["end"]) / 2, 3),
                f=int((last["start"] + e["end"]) / 2 * fps),
            )
        else:
            out.append(e)
    return out


def shot_edges(edits, dur):
    pts = [0.0] + [e["t"] for e in edits if e["kind"] in ("cut", "flash") + GRADUAL] + [dur]
    return [(a, b) for a, b in zip(pts, pts[1:]) if b - a > 0.0]


def pacing(edits, dur, t0=0.0, t1=None):
    t1 = dur if t1 is None else t1
    ed = [e for e in edits if t0 <= e["t"] < t1]
    shots = [(max(a, t0), min(b, t1)) for a, b in shot_edges(edits, dur) if b > t0 and a < t1]
    L = [b - a for a, b in shots]
    span = max(t1 - t0, 0.001)
    hard = [e for e in ed if e["kind"] in ("cut", "flash")]
    grad = [e for e in ed if e["kind"] in GRADUAL]
    soft = [e for e in ed if e["kind"] == "soft"]
    pm = collections.Counter(int((e["t"] - t0) // 60) for e in hard + grad)
    return dict(
        duration=r(span),
        shots=len(L),
        hard_cuts=len(hard),
        gradual=len(grad),
        soft_edits=len(soft),
        cuts_per_min=r((len(hard) + len(grad)) / span * 60.0, 1),
        soft_per_min=r(len(soft) / span * 60.0, 1),
        shot_median_s=r(pct(L, 0.5)),
        shot_p10_s=r(pct(L, 0.1)),
        shot_p90_s=r(pct(L, 0.9)),
        shot_mean_s=r(sum(L) / len(L)) if L else None,
        shot_max_s=r(max(L)) if L else None,
        per_minute=[pm.get(i, 0) for i in range(int(span // 60) + 1)],
        gradual_kinds=dict(collections.Counter(e["kind"] for e in grad)),
    )


def hook_curve(edits, dur):
    if dur <= 20:
        h_end = min(5.0, dur * 0.35)
        hook = pacing(edits, dur, 0.0, h_end)
        body = pacing(edits, dur, h_end, dur)
        label = f"0-{r(h_end, 1)}s"
    else:
        h_end = 15.0
        hook = pacing(edits, dur, 0.0, h_end)
        body = pacing(edits, dur, h_end, dur)
        label = "0-15s"
    ratio = None
    if body["cuts_per_min"] and body["cuts_per_min"] > 0:
        ratio = r(hook["cuts_per_min"] / body["cuts_per_min"], 2)
    elif hook["cuts_per_min"] > 0:
        ratio = 2.0
    first_60 = pacing(edits, dur, 0.0, 60.0) if dur > 75 else None
    rest_60 = pacing(edits, dur, 60.0, dur) if dur > 75 else None
    return dict(
        hook_window=label,
        hook_cuts_per_min=hook["cuts_per_min"],
        body_cuts_per_min=body["cuts_per_min"],
        hook_ratio=ratio,
        first_60s=first_60,
        rest_after_60s=rest_60,
    )


# ------------------------------------------------------------------ shot-interior motion & smoothness (Auditor fix B3)

def motion_analysis(sig, edits):
    """Measure motion energy, jerk-based smoothness (0-100), and coarse 8x4 camera class
    strictly inside shot interiors (excluding +/-2 frames around every cut/flash/transition)."""
    n = sig["n"]
    mad = sig["mad"]
    frames = sig["frames"]
    # Build exclusion mask around edits
    excluded = set()
    for e in edits:
        if e["kind"] in ("cut", "flash") + GRADUAL:
            f0 = int(e.get("start", e["t"]) * sig["fps"]) if "start" in e else e["f"]
            f1 = int(e.get("end", e["t"]) * sig["fps"]) if "end" in e else e["f"]
            for k in range(max(0, f0 - 2), min(n, f1 + 3)):
                excluded.add(k)

    interior_v = []
    jerks = []
    prev_v = None
    for i in range(1, n):
        if i in excluded or (i - 1) in excluded:
            prev_v = None
            continue
        v = mad[i]
        interior_v.append(v)
        if prev_v is not None:
            jerks.append(abs(v - prev_v))
        prev_v = v

    if not interior_v:
        return dict(
            energy_median=0.0, energy_p90=0.0, active_motion_share=0.0,
            smoothness_index=80.0, camera_class="static", recommended_easing="cubicOut",
            whip_or_burst_count=0,
        )

    v_med = pct(interior_v, 0.5)
    v_p90 = pct(interior_v, 0.9)
    active_share = sum(1 for v in interior_v if v >= 1.2) / len(interior_v)
    j_med = pct(jerks, 0.5) if jerks else 0.0
    # Relative jerk: low jerk/velocity ratio => silky eased or continuous drift motion
    rel_jerk = j_med / max(v_med + 0.6, 0.6)
    smoothness = clamp(100.0 - rel_jerk * 65.0, 15.0, 99.0)

    # Coarse 8x4 block energy: outer ring vs center distinguishes camera pan/zoom from talking-head lip movement
    outer_diffs, center_diffs = [], []
    step_f = max(1, n // 120)
    bw, bh = GW // 8, GH // 4
    for i in range(step_f, n, step_f):
        if i in excluded or (i - 1) in excluded:
            continue
        a, b = frames[i - 1], frames[i]
        o_sum, o_cnt, c_sum, c_cnt = 0.0, 0, 0.0, 0
        for by in range(4):
            for bx in range(8):
                acc = 0
                for y in range(by * bh, (by + 1) * bh):
                    row = y * GW
                    for x in range(bx * bw, (bx + 1) * bw):
                        acc += abs(a[row + x] - b[row + x])
                val = acc / (bw * bh)
                if 2 <= bx <= 5 and 1 <= by <= 2:
                    c_sum += val
                    c_cnt += 1
                else:
                    o_sum += val
                    o_cnt += 1
        if o_cnt and c_cnt:
            outer_diffs.append(o_sum / o_cnt)
            center_diffs.append(c_sum / c_cnt)

    outer_med = pct(outer_diffs, 0.5) if outer_diffs else 0.0
    center_med = pct(center_diffs, 0.5) if center_diffs else 0.0
    outer_center_ratio = outer_med / max(center_med, 0.15)
    bursts = sum(1 for v in interior_v if v > max(8.0, v_p90 * 1.8))

    if v_med < 0.8 and v_p90 < 2.2:
        cam_class = "static"
        easing = "cubicOut"
    elif outer_center_ratio < 0.55 and v_med < 4.5:
        cam_class = "locked_talking_head"
        easing = "expoOut"
    elif outer_center_ratio >= 0.75 and v_med < 3.5 and smoothness >= 68:
        cam_class = "ken_burns_drift"
        easing = "inOutCubic"
    elif v_p90 >= 7.0 and smoothness >= 65:
        cam_class = "kinetic_motion"
        easing = "expoOut"
    elif bursts >= 4 and smoothness < 65:
        cam_class = "snappy_punch_in"
        easing = "backOut"
    else:
        cam_class = "dynamic_camera"
        easing = "spring" if smoothness >= 70 else "quartOut"

    return dict(
        energy_median=r(v_med, 2),
        energy_p90=r(v_p90, 2),
        active_motion_share=r(active_share, 3),
        smoothness_index=r(smoothness, 1),
        outer_center_ratio=r(outer_center_ratio, 2),
        whip_or_burst_count=bursts,
        camera_class=cam_class,
        recommended_easing=easing,
    )


# ------------------------------------------------------------------ CIELAB colour, grading & texture (Auditor fix M4)

def srgb_lab(c):
    def lin(u):
        u /= 255.0
        return u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4
    rr, gg, bb = lin(c[0]), lin(c[1]), lin(c[2])
    x = (0.4124 * rr + 0.3576 * gg + 0.1805 * bb) / 0.95047
    y = 0.2126 * rr + 0.7152 * gg + 0.0722 * bb
    z = (0.0193 * rr + 0.1192 * gg + 0.9505 * bb) / 1.08883
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    return (116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z)))


def de(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def hexc(c):
    return "#%02X%02X%02X" % tuple(max(0, min(255, int(round(v)))) for v in c)


def rgb_of(h):
    h = (h or "#0B0F1A").lstrip("#")
    if len(h) != 6:
        return (11, 15, 26)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_luma(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


Q = bytes(((i >> 2) << 2) + 2 for i in range(256))
Q16 = bytes(i >> 4 for i in range(256))


def merge_lab(hist, tol=9.0, top=600, keep=8):
    items = sorted(hist.items(), key=lambda kv: -kv[1])[:top]
    total = sum(hist.values()) or 1
    cl = []
    for c, w in items:
        lab = srgb_lab(c)
        for k in cl:
            if de(k["lab"], lab) < tol:
                k["w"] += w
                k["sum"] = [s + v * w for s, v in zip(k["sum"], c)]
                break
        else:
            cl.append(dict(lab=lab, w=w, sum=[v * w for v in c]))
    cl.sort(key=lambda k: -k["w"])
    return [dict(hex=hexc([s / k["w"] for s in k["sum"]]), share=r(k["w"] / total, 3)) for k in cl[:keep]]


def derive_polarity_ramp(bg_hex, acc1_hex, acc2_hex, flat_share):
    bg_rgb = rgb_of(bg_hex)
    luma = rgb_luma(bg_rgb)
    if 0.22 <= (flat_share or 0.0) <= 0.78 and luma > 125:
        polarity = "dual_world"
    elif luma >= 145:
        polarity = "light"
    else:
        polarity = "dark"

    if polarity in ("light", "dual_world") and luma >= 145:
        return dict(
            polarity=polarity,
            background=bg_hex,
            bg_alt=hexc((max(0, bg_rgb[0] - 14), max(0, bg_rgb[1] - 14), max(0, bg_rgb[2] - 14))),
            card_bg="#FFFFFF",
            card_border="#D1D5DB",
            text_primary="#111827",
            text_muted="#4B5563",
            accent_primary=acc1_hex,
            accent_secondary=acc2_hex,
            shadow="rgba(15, 23, 42, 0.14)",
        )
    return dict(
        polarity=polarity,
        background=bg_hex,
        bg_alt=hexc((min(255, bg_rgb[0] + 16), min(255, bg_rgb[1] + 18), min(255, bg_rgb[2] + 24))),
        card_bg=hexc((min(255, bg_rgb[0] + 18), min(255, bg_rgb[1] + 22), min(255, bg_rgb[2] + 30))),
        card_border="rgba(255, 255, 255, 0.14)",
        text_primary="#F8FAFC",
        text_muted="#94A3B8",
        accent_primary=acc1_hex,
        accent_secondary=acc2_hex,
        shadow="rgba(0, 0, 0, 0.45)",
    )


def colour_and_grading_pass(work, dur, shots, step=1 / CFPS):
    path = os.path.join(work, "colour.rgb")
    size = CW * CH * 3
    frames = []
    overall = collections.Counter()
    flat_hist = collections.Counter()
    footage_hist = collections.Counter()
    accent = collections.Counter()
    accent_frames = collections.Counter()

    luma_p5s, luma_p95s, temps, sats, vig_ratios, grains = [], [], [], [], [], []
    with open(path, "rb") as f:
        i = 0
        while True:
            b = f.read(size)
            if len(b) < size:
                break
            rs, gs, bs = b[0::3], b[1::3], b[2::3]
            rq, gq, bq = rs.translate(Q), gs.translate(Q), bs.translate(Q)
            h = collections.Counter(zip(rq, gq, bq))
            coarse = collections.Counter(zip(rs.translate(Q16), gs.translate(Q16), bs.translate(Q16)))
            top = sum(w for _, w in coarse.most_common(3)) / (CW * CH)
            flat = top >= 0.60
            frames.append(dict(t=round(i * step, 2), flat=flat, hist=h))
            overall.update(h)
            if flat:
                flat_hist.update(h)
            else:
                footage_hist.update(h)

            # Grading metrics sampled every 2nd colour frame
            if i % 2 == 0:
                lumas = [0.299 * r0 + 0.587 * g0 + 0.114 * b0 for r0, g0, b0 in zip(rs, gs, bs)]
                luma_p5s.append(pct(lumas, 0.05))
                luma_p95s.append(pct(lumas, 0.95))
                temps.append((sum(rs) - sum(bs)) / len(rs))
                sat_vals = [(max(r0, g0, b0) - min(r0, g0, b0)) / max(max(r0, g0, b0), 1) for r0, g0, b0 in zip(rs[::4], gs[::4], bs[::4])]
                sats.append(sum(sat_vals) / len(sat_vals))
                # Vignette: 4 corners vs center box
                c_luma = []
                e_luma = []
                for y in range(0, CH, 2):
                    for x in range(0, CW, 2):
                        lv = lumas[y * CW + x]
                        if CW * 0.25 <= x <= CW * 0.75 and CH * 0.25 <= y <= CH * 0.75:
                            c_luma.append(lv)
                        elif (x < CW * 0.15 or x > CW * 0.85) and (y < CH * 0.15 or y > CH * 0.85):
                            e_luma.append(lv)
                if c_luma and e_luma:
                    vig_ratios.append((sum(e_luma) / len(e_luma)) / max(sum(c_luma) / len(c_luma), 1.0))
                # Spatial high-freq grain proxy (row diffs in center band)
                mid_row = (CH // 2) * CW
                diffs = [abs(lumas[mid_row + x] - lumas[mid_row + x - 1]) for x in range(2, CW - 2)]
                grains.append(pct(diffs, 0.25))

            seen = set()
            for c, w in (h.items() if flat else h.items()):
                hi = max(c)
                if hi > 40 and hi - min(c) >= 65 and (hi - min(c)) / hi >= 0.45:
                    # Prefer graphic accents 3x over footage saturation
                    accent[c] += w * (3 if flat else 1)
                    seen.add((c[0] >> 4, c[1] >> 4, c[2] >> 4))
            for k in seen:
                accent_frames[k] += 1
            i += 1

    per_shot = []
    for a, b in shots:
        fs = [fr for fr in frames if a <= fr["t"] < b]
        if not fs and frames:
            fs = [frames[min(len(frames) - 1, int((a + b) / 2 / step))]]
        h = collections.Counter()
        for fr in fs:
            h.update(fr["hist"])
        if h:
            per_shot.append(dict(t0=r(a), t1=r(b), palette=merge_lab(h, keep=5)))

    n = len(frames) or 1
    ov_pal = merge_lab(overall)
    gr_pal = merge_lab(flat_hist) if flat_hist else []
    ft_pal = merge_lab(footage_hist) if footage_hist else []
    ac_pal = merge_lab(accent, keep=6) if accent else []
    flat_share = r(sum(1 for fr in frames if fr["flat"]) / n, 3)

    bg_hex = (gr_pal[0]["hex"] if gr_pal and flat_share >= 0.25 else (ov_pal[0]["hex"] if ov_pal else "#0B0F1A"))
    acc1_hex = ac_pal[0]["hex"] if ac_pal else "#38BDF8"
    acc2_hex = ac_pal[1]["hex"] if len(ac_pal) > 1 else "#10B981"
    ramp = derive_polarity_ramp(bg_hex, acc1_hex, acc2_hex, flat_share)

    contrast_span = r((pct(luma_p95s, 0.5) or 180) - (pct(luma_p5s, 0.5) or 20), 1)
    temp_bias = r(pct(temps, 0.5) or 0.0, 1)
    sat_med = r(pct(sats, 0.5) or 0.25, 3)
    vig_med = r(pct(vig_ratios, 0.5) or 0.9, 2)
    grain_med = r(pct(grains, 0.5) or 1.0, 2)

    grading = dict(
        contrast_luma_span=contrast_span,
        contrast_class="high_punch" if contrast_span >= 175 else ("balanced" if contrast_span >= 115 else "soft_filmic"),
        color_temp_bias=temp_bias,
        temperature="warm" if temp_bias >= 8.0 else ("cool" if temp_bias <= -8.0 else "neutral"),
        saturation_median=sat_med,
        saturation_class="monochrome" if sat_med < 0.08 else ("desaturated" if sat_med < 0.22 else ("vivid" if sat_med > 0.45 else "balanced")),
        vignette_ratio=vig_med,
        vignette="strong" if vig_med < 0.65 else ("subtle" if vig_med < 0.85 else "none"),
        grain_floor=grain_med,
        grain="heavy" if grain_med >= 4.0 else ("subtle" if grain_med >= 1.5 else "clean"),
        protect_skin_tones=True,
    )

    colour_out = dict(
        overall=ov_pal,
        graphics=gr_pal,
        footage=ft_pal,
        accent=ac_pal,
        flat_frames_share=flat_share,
        tokens=ramp,
        shots=per_shot,
        sample_fps=CFPS,
        frames=[dict(t=fr["t"], flat=fr["flat"]) for fr in frames],
    )
    return colour_out, grading


# ------------------------------------------------------------------ layout & caption zone detector (Auditor fix M2)

def layout_and_zones(sig, col):
    frames = sig["frames"]
    n = len(frames)
    if not n:
        return dict(world_mode="footage_dominant", letterbox_top_frac=0.0, primary_text_band="lower_80_100", caption_zone_y_pct=82, band_edge_density={})

    step = max(1, n // 90)
    # Detect letterbox (top & bottom rows near black)
    top_dark, bot_dark = [], []
    bands = {"top_0_20": [], "upper_20_40": [], "center_40_60": [], "chest_60_80": [], "lower_80_100": []}
    for i in range(0, n, step):
        fr = frames[i]
        t_rows = 0
        for y in range(GH // 3):
            if sum(fr[y * GW:(y + 1) * GW]) / GW < 14:
                t_rows += 1
            else:
                break
        b_rows = 0
        for y in range(GH - 1, GH * 2 // 3, -1):
            if sum(fr[y * GW:(y + 1) * GW]) / GW < 14:
                b_rows += 1
            else:
                break
        top_dark.append(t_rows / GH)
        bot_dark.append(b_rows / GH)

        # Horizontal edge density per 20% vertical band (captions & titles produce strong horizontal strokes)
        for bi, bname in enumerate(("top_0_20", "upper_20_40", "center_40_60", "chest_60_80", "lower_80_100")):
            y0 = int(bi * GH / 5)
            y1 = int((bi + 1) * GH / 5)
            edges = 0.0
            cnt = 0
            for y in range(y0, y1):
                row = y * GW
                for x in range(4, GW - 4):
                    edges += abs(fr[row + x] - fr[row + x - 1])
                    cnt += 1
            bands[bname].append(edges / max(cnt, 1))

    band_med = {k: r(pct(v, 0.5), 2) for k, v in bands.items()}
    # Captions usually sit in chest (60-80%) or lower (80-100%)
    cap_candidates = {k: band_med[k] for k in ("center_40_60", "chest_60_80", "lower_80_100")}
    primary_band = max(cap_candidates, key=cap_candidates.get)
    y_map = {"top_0_20": 12, "upper_20_40": 30, "center_40_60": 52, "chest_60_80": 72, "lower_80_100": 84}

    flat_sh = col.get("flat_frames_share", 0.0) or 0.0
    if flat_sh >= 0.65:
        world = "graphic_dominant"
    elif flat_sh >= 0.22:
        world = "dual_world"
    else:
        world = "footage_dominant"

    return dict(
        world_mode=world,
        flat_frames_share=flat_sh,
        letterbox_top_frac=r(pct(top_dark, 0.5), 3),
        letterbox_bottom_frac=r(pct(bot_dark, 0.5), 3),
        primary_text_band=primary_band,
        caption_zone_y_pct=y_map[primary_band],
        band_edge_density=band_med,
    )


# ------------------------------------------------------------------ 4-tier visual inspection sheets

def pick_edits(edits, cap):
    grad = [e for e in edits if e["kind"] not in ("cut", "soft")]
    cuts = [e for e in edits if e["kind"] == "cut"]
    soft = [e for e in edits if e["kind"] == "soft"]
    chosen = list(grad)[:cap // 3]
    room = cap - len(chosen)
    n_soft = min(len(soft), room // 4)
    n_cut = room - n_soft

    def spread(xs, k):
        if k >= len(xs):
            return list(xs)
        return [xs[int((i + 0.5) * len(xs) / k)] for i in range(k)] if k else []
    chosen += spread(cuts, n_cut) + spread(soft, n_soft)
    return sorted(chosen, key=lambda e: e["f"])


def edit_sheets(path, info, edits, work, sheets):
    """7-frame micro-motion strips @ 0.067s (2 frames) around each edit."""
    ff = require_ffmpeg()
    cap = EDIT_ROWS * EDIT_SHEETS
    chosen = pick_edits(edits, cap)
    if not chosen:
        return []
    span = EDIT_SPAN * EDIT_STEP
    cols = 2 * EDIT_SPAN + 1  # 7 frames per edit
    d = os.path.join(work, "ef")
    os.makedirs(d, exist_ok=True)
    k = 0
    for e in chosen:
        for j in range(cols):
            t = max(0.0, e["t"] - span + j * EDIT_STEP)
            k += 1
            run([
                ff, "-nostdin", "-v", "error", "-y", "-ss", f"{t:.3f}",
                "-i", os.path.abspath(path), "-frames:v", "1",
                "-vf", "scale=260:-2", "-q:v", "5", os.path.join(d, f"e{k:05d}.jpg"),
            ])
    index = []
    per = EDIT_ROWS * cols
    for s in range((k + per - 1) // per):
        name = f"edits_{s + 1:03d}.jpg"
        run([
            ff, "-nostdin", "-v", "error", "-y", "-framerate", "1",
            "-start_number", str(s * per + 1), "-i", os.path.join(d, "e%05d.jpg"),
            "-frames:v", "1", "-vf", f"tile={cols}x{EDIT_ROWS}", "-q:v", "5",
            os.path.join(sheets, name),
        ])
        rows_slice = chosen[s * EDIT_ROWS:(s + 1) * EDIT_ROWS]
        index.append(dict(
            sheet=name,
            step_s=EDIT_STEP,
            frames_per_edit=cols,
            rows=[dict(row=i + 1, t=e["t"], kind=e["kind"], frames_at=[r(max(0.0, e["t"] - span + j * EDIT_STEP), 3) for j in range(cols)]) for i, e in enumerate(rows_slice)],
        ))
    shutil.rmtree(d, ignore_errors=True)
    return index


def stills_and_caption_crops(path, info, edits, colour, layout, sheets, n=8):
    ff = require_ffmpeg()
    flat = [f["t"] for f in colour["frames"] if f["flat"]]
    soft = [e["t"] + 0.4 for e in edits if e["kind"] == "soft"]
    picks = []
    for pool, want in ((flat, n // 2), (soft, n - n // 2)):
        if pool:
            step = max(1, len(pool) // max(1, want))
            picks += pool[step // 2::step][:want]
    if len(picks) < n:
        picks += [info["duration"] * (i + 0.5) / n for i in range(n - len(picks))]
    picks = sorted(picks)[:n]

    stills_out, crops_out = [], []
    # Crop active caption band (35% of height centered on detected caption_zone_y_pct)
    cy = clamp((layout.get("caption_zone_y_pct", 80) or 80) / 100.0, 0.25, 0.85)
    crop_h = max(120, int(info["height"] * 0.35))
    crop_y = max(0, min(info["height"] - crop_h, int(info["height"] * cy - crop_h / 2)))
    for i, t in enumerate(picks):
        sname = f"still_{i + 1:02d}.jpg"
        run([
            ff, "-nostdin", "-v", "error", "-y", "-ss", f"{t:.2f}",
            "-i", os.path.abspath(path), "-frames:v", "1",
            "-vf", "scale='min(1280,iw)':-2", "-q:v", "5", os.path.join(sheets, sname),
        ])
        stills_out.append(dict(still=sname, t=r(t, 2)))
        if i < 4:
            cname = f"caption_crop_{i + 1:02d}.jpg"
            run([
                ff, "-nostdin", "-v", "error", "-y", "-ss", f"{t:.2f}",
                "-i", os.path.abspath(path), "-frames:v", "1",
                "-vf", f"crop=iw:{crop_h}:0:{crop_y},scale='min(1080,iw)':-2",
                "-q:v", "4", os.path.join(sheets, cname),
            ])
            crops_out.append(dict(crop=cname, t=r(t, 2), band_y_pct=int(cy * 100)))
    return stills_out, crops_out


# ------------------------------------------------------------------ speech, VAD, 3-band SFX & adaptive music bed (Auditor fix M1)

def speech_pass(path, work, model, lang):
    ff = require_ffmpeg()
    wav = os.path.join(work, "voice16k.wav")
    p = run([ff, "-nostdin", "-v", "error", "-y", "-i", os.path.abspath(path), "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav])
    if p.returncode:
        return None
    base = os.path.join(work, "whisper")
    cmd = ["whisper-cli", "-m", model, "-f", wav, "-l", lang, "-ml", "1", "-sow", "-oj", "-of", base, "-np"]
    log("whisper-cli: transcribing word timings...")
    p = run(cmd)
    if p.returncode or not os.path.exists(base + ".json"):
        log("whisper failed: " + p.stderr[-250:])
        return None
    raw = json.load(open(base + ".json", encoding="utf8", errors="replace"))
    words = []
    for s in raw.get("transcription", []):
        t = s.get("text", "").strip()
        if not t or re.fullmatch(r"[\[\(].*[\]\)]", t) or t.startswith("["):
            continue
        a, b = s["offsets"]["from"] / 1000.0, s["offsets"]["to"] / 1000.0
        if not re.search(r"\w", t) and words:
            words[-1]["w"] += t
            continue
        words.append(dict(w=t, s=round(a, 3), e=round(b, 3)))
    return words


def loudness(path):
    ff = require_ffmpeg()
    p = run([ff, "-nostdin", "-nostats", "-hide_banner", "-i", os.path.abspath(path), "-vn", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"])
    t = p.stderr
    g = lambda pat: (lambda m: float(m[-1]) if m else None)(re.findall(pat, t))
    return dict(lufs=g(r"I:\s+(-?[\d.]+) LUFS"), lra=g(r"LRA:\s+(-?[\d.]+) LU"), true_peak_dbtp=g(r"Peak:\s+(-?[\d.]+) dBFS"))


def envelopes_4band(path, hop=0.02, sr=16000):
    """Single-pass 4-channel 20ms power envelopes:
      ch0 = full K-weighted (loudness & bed)
      ch1 = sub <180 Hz (booms, bass drops, thumps)
      ch2 = mid 180-2500 Hz (whooshes, hits, voice body)
      ch3 = high >2500 Hz (clicks, pops, shimmers)
    """
    ff = require_ffmpeg()
    fc = (
        "[0:a]aformat=sample_rates=16000:channel_layouts=mono,asplit=4[a][b][c][d];"
        "[a]highpass=f=60,treble=g=4:f=1500[f0];"
        "[b]lowpass=f=180,lowpass=f=180[f1];"
        "[c]highpass=f=180,lowpass=f=2500[f2];"
        "[d]highpass=f=2500,highpass=f=2500[f3];"
        "[f0][f1][f2][f3]amerge=inputs=4[o]"
    )
    cmd = [ff, "-nostdin", "-v", "error", "-i", os.path.abspath(path), "-filter_complex", fc, "-map", "[o]", "-f", "s16le", "-acodec", "pcm_s16le", "pipe:1"]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    n = int(hop * sr)
    full, sub_b, mid_b, high_b = [], [], [], []
    mul = operator.mul
    sc = 1.0 / (32768.0 * 32768.0 * n)
    chunk_bytes = n * 4 * 2
    while True:
        b = proc.stdout.read(chunk_bytes)
        if len(b) < chunk_bytes:
            break
        x = array.array("h", b)
        if sys.byteorder == "big":
            x.byteswap()
        c0, c1, c2, c3 = x[0::4], x[1::4], x[2::4], x[3::4]
        full.append(sum(map(mul, c0, c0)) * sc)
        sub_b.append(sum(map(mul, c1, c1)) * sc)
        mid_b.append(sum(map(mul, c2, c2)) * sc)
        high_b.append(sum(map(mul, c3, c3)) * sc)
    proc.wait()
    return dict(hop=hop, full=full, sub=sub_b, mid=mid_b, high=high_b)


def otsu(vals, lo, hi, bins=60):
    if not vals or hi <= lo:
        return lo
    h = [0] * bins
    w = (hi - lo) / bins
    for v in vals:
        h[min(bins - 1, max(0, int((v - lo) / w)))] += 1
    tot, sum_all = sum(h), sum(i * c for i, c in enumerate(h))
    best, cut, wb, sb = -1.0, lo, 0, 0.0
    for i, c in enumerate(h):
        wb += c
        sb += i * c
        wf = tot - wb
        if wb == 0 or wf == 0:
            continue
        v = wb * wf * (sb / wb - (sum_all - sb) / wf) ** 2
        if v > best:
            best, cut = v, lo + (i + 1) * w
    return cut


def speech_gaps_or_vad(env, words, min_gap=0.08):
    """Extract speech pauses using Whisper words when present, or waveform Otsu VAD fallback when offline."""
    hop, E = env["hop"], env["full"]
    if not E:
        return [], None, [], "none"
    D = [db(x + 1e-12) for x in E]
    Ds = [max(D[max(0, i - 1):i + 2]) for i in range(len(D))]

    if words:
        i0, i1 = int(words[0]["s"] / hop), min(len(D), int(words[-1]["e"] / hop) + 1)
        inside = []
        for w in words:
            inside.extend(D[int(w["s"] / hop):int(w["e"] / hop) + 1])
        vmed = pct(inside, 0.5) if inside else pct(Ds, 0.75)
        thr = min(vmed - 8.0, max(vmed - 30.0, otsu(Ds[i0:i1], vmed - 50.0, vmed + 5.0)))
        mode = "whisper_waveform"
        active_spans = [(w["s"], w["e"]) for w in words]
    else:
        # Waveform VAD fallback (mid-band voice energy)
        Dm = [db(x + 1e-12) for x in env["mid"]]
        Dms = [max(Dm[max(0, i - 1):i + 2]) for i in range(len(Dm))]
        vmed = pct(Dms, 0.80)
        if vmed < -55.0:
            return [], None, [], "silent"
        thr = min(vmed - 7.0, max(vmed - 26.0, otsu(Dms, vmed - 45.0, vmed + 4.0)))
        Ds = Dms
        i0, i1 = 0, len(Ds)
        mode = "waveform_vad"
        active_spans = []
        s_act = None
        for i in range(i0, i1 + 1):
            hi_v = i < i1 and Ds[i] >= thr
            if hi_v and s_act is None:
                s_act = i
            elif not hi_v and s_act is not None:
                if (i - s_act) * hop >= 0.12:
                    active_spans.append((round(s_act * hop, 3), round(i * hop, 3)))
                s_act = None

    gaps, s = [], None
    for i in range(i0, i1 + 1):
        low = i < i1 and Ds[i] < thr
        if low and s is None:
            s = i
        elif not low and s is not None:
            if (i - s) * hop >= min_gap:
                gaps.append((round(s * hop, 3), round(i * hop, 3)))
            s = None
    return gaps, r(vmed - thr, 1), active_spans, mode


def speech_stats(words, t0, t1, gaps=(), active_spans=(), vad_mode="none"):
    span = max(t1 - t0, 0.001)
    mins = span / 60.0
    gp = [e - s for s, e in gaps if t0 <= s and e <= t1 and e - s < 3.0]
    if words:
        ws = [w for w in words if t0 <= w["s"] < t1]
        if not ws:
            return dict(words=0, mode=vad_mode)
        a, b = ws[0]["s"], ws[-1]["e"]
        hold = sum(e - s for s, e in gaps if a <= s and e <= b and e - s >= 1.0)
        talk = max(b - a - hold, 0.001)
        tight = max(b - a - sum(x for x in gp if x >= 0.15), 0.001)
        return dict(
            mode=vad_mode, words=len(ws),
            wpm_overall=r(len(ws) / mins, 1),
            wpm_no_holds=r(len(ws) / talk * 60.0, 1),
            wpm_tight=r(len(ws) / tight * 60.0, 1),
            first_word_s=r(ws[0]["s"]),
            pause_median_s=r(pct(gp, 0.5)),
            pause_p90_s=r(pct(gp, 0.9)),
            pauses_over_0_3_per_min=r(sum(1 for g in gp if g >= 0.3) / mins, 1),
            holds_over_1s=sum(1 for g in gp if g >= 1.0),
            longest_pause_s=r(max(gp)) if gp else None,
            talk_share=r(talk / span, 3),
        )
    # Offline VAD stats (still gives talk_share & pause cadence!)
    talk = sum(min(e, t1) - max(s, t0) for s, e in active_spans if e > t0 and s < t1)
    return dict(
        mode=vad_mode, words=None, wpm_overall=None, wpm_no_holds=None, wpm_tight=None,
        first_word_s=r(active_spans[0][0]) if active_spans else None,
        pause_median_s=r(pct(gp, 0.5)),
        pause_p90_s=r(pct(gp, 0.9)),
        pauses_over_0_3_per_min=r(sum(1 for g in gp if g >= 0.3) / mins, 1),
        holds_over_1s=sum(1 for g in gp if g >= 1.0),
        longest_pause_s=r(max(gp)) if gp else None,
        talk_share=r(talk / span, 3),
    )


def adaptive_bed_estimate(env, active_spans, gaps, dur):
    """Adaptive block sizing (10s for >=60s, 4s for 20-60s, 2s for <20s) so Shorts/Reels get real bed readings."""
    hop, E = env["hop"], env["full"]
    if not active_spans or not gaps:
        return None
    block = 10.0 if dur >= 60.0 else (4.0 if dur >= 20.0 else 2.0)
    min_gaps_per_block = 3 if dur >= 60.0 else 1
    idx = lambda t: min(len(E), max(0, int(t / hop)))
    vw, lv = [], []
    for s, e in active_spans:
        vw.extend(E[idx(s):idx(e)])
    for s, e in gaps:
        s2, e2 = s + 0.03, min(e - 0.03, s + 2.0)
        if e2 - s2 >= 0.10:
            seg = E[idx(s2):idx(e2)]
            if seg:
                lv.append(((s2 + e2) / 2.0, sorted(seg)[len(seg) // 2]))
    if not vw or not lv:
        return None
    vdb = db(sum(vw) / len(vw))
    blocks = []
    for k in range(int(dur // block) + 1):
        x = [v for t, v in lv if k * block <= t < (k + 1) * block]
        blocks.append(dict(t=r(k * block, 1), gap_lu_under_voice=r(vdb - db(pct(x, 0.5)), 1) if len(x) >= min_gaps_per_block else None, gaps=len(x)))
    known = [b["gap_lu_under_voice"] for b in blocks if b["gap_lu_under_voice"] is not None]
    if len(known) < 2:
        return None
    floor = pct(known, 0.9)
    for b in blocks:
        x = b["gap_lu_under_voice"]
        b["bed"] = None if x is None else bool(floor - x >= BED_RISE or x < BED_ABS)
    on = [b["gap_lu_under_voice"] for b in blocks if b["bed"]]
    conf = "high" if len(known) >= 6 else ("medium" if len(known) >= 3 else "low")
    return dict(
        voice_dbfs=r(vdb, 1),
        block_s=block,
        gaps=len(lv),
        confidence=conf,
        floor_lu_under_voice=r(floor, 1),
        bed_lu_under_voice=r(pct(on, 0.5), 1) if on else None,
        bed_share=r(len(on) / len(known), 2),
        blocks=blocks,
    )


def sfx_3band_hits(env, times, gaps, seed=7, n_rand=250):
    """Detect sub (<180Hz), mid (180-2500Hz), and high (>2500Hz) transient hits at pause-aligned cuts."""
    hop = env["hop"]
    starts = [g[0] for g in gaps]

    def in_gap(t):
        i = bisect.bisect_right(starts, t + 0.02) - 1
        return i >= 0 and t <= gaps[i][1]

    ts = sorted(times)
    usable = [t for t in ts if in_gap(t)]
    if not usable or not gaps:
        return dict(cuts_checked=len(usable), cuts_total=len(ts), confidence="none", profile="unknown", at_cuts=None, bands={})

    rnd = random.Random(seed)
    rand_ts = []
    for _ in range(n_rand * 10):
        s, e = gaps[rnd.randrange(len(gaps))]
        t = rnd.uniform(s, e)
        i = bisect.bisect_left(ts, t)
        if (i < len(ts) and ts[i] - t < 0.35) or (i > 0 and t - ts[i - 1] < 0.35):
            continue
        rand_ts.append(t)
        if len(rand_ts) >= n_rand:
            break

    bands_res = {}
    for bname in ("sub", "mid", "high"):
        track = env[bname]

        def rise(t):
            a = int(t / hop)
            pre = track[max(0, a - 25):max(0, a - 4)]
            post = track[max(0, a - 2):a + 14]
            if len(pre) < 8 or not post:
                return None
            return db(max(post) + 1e-12) - db(sorted(pre)[len(pre) // 2] + 1e-12)

        at = [x for x in map(rise, usable) if x is not None]
        base = [x for x in map(rise, rand_ts) if x is not None]
        hit_r = sum(1 for x in at if x >= HIT_DB) / len(at) if at else None
        base_r = sum(1 for x in base if x >= HIT_DB) / len(base) if base else None
        lift = r((hit_r or 0.0) - (base_r or 0.0), 3) if hit_r is not None and base_r is not None else None
        bands_res[bname] = dict(at_cuts=r(hit_r, 3), elsewhere=r(base_r, 3), lift=lift, median_rise_db=r(pct(at, 0.5), 1))

    # Classify dominant SFX profile
    sub_l = bands_res["sub"]["lift"] or 0.0
    mid_l = bands_res["mid"]["lift"] or 0.0
    hi_l = bands_res["high"]["lift"] or 0.0
    overall_hit = max(bands_res[k]["at_cuts"] or 0.0 for k in ("sub", "mid", "high"))
    if len(usable) < 4:
        profile = "unknown"
        conf = "insufficient"
    else:
        conf = "high" if len(usable) >= 10 else "low"
        if sub_l >= 0.14 and mid_l >= 0.12:
            profile = "punchy_sub_and_whoosh"
        elif sub_l >= 0.14:
            profile = "cinematic_booms"
        elif hi_l >= 0.14 and sub_l < 0.08:
            profile = "dry_clicks_and_pops"
        elif mid_l >= 0.14:
            profile = "whoosh_and_swish"
        else:
            profile = "minimal_or_none"

    return dict(
        threshold_db=HIT_DB,
        cuts_checked=len(usable),
        cuts_total=len(ts),
        confidence=conf,
        at_cuts=r(overall_hit, 3),
        profile=profile,
        bands=bands_res,
    )


# ------------------------------------------------------------------ canonical style-dna.json (schema styleclone/3.0)

def infer_typography_and_captions(layout, colour, motion):
    """Reasoned defaults from measured signals — tagged INFERRED until visual sheets refine them."""
    pol = (colour.get("tokens") or {}).get("polarity", "dark")
    world = layout.get("world_mode", "footage_dominant")
    if world == "dual_world":
        font_preset = "editorial_sans"
        cap_archetype = "neon_accent_script" if pol == "dual_world" else "word_pop_bounce"
    elif motion.get("camera_class") in ("kinetic_motion", "snappy_punch_in"):
        font_preset = "viral_bold"
        cap_archetype = "hormozi_stacked"
    else:
        font_preset = "editorial_sans"
        cap_archetype = "karaoke_highlight" if (colour.get("accent") or []) else "editorial_pill"
    return (
        dict(
            font_preset=font_preset,
            primary_font="PlusJakartaSans",
            accent_font="KaushanScript" if world == "dual_world" else "BarlowCondensed",
            heading_weight=800,
            uppercase_titles=(motion.get("camera_class") in ("kinetic_motion", "snappy_punch_in")),
            tracking_em=-0.03,
            evidence_tag="INFERRED",
        ),
        dict(
            archetype=cap_archetype,
            zone_y_pct=layout.get("caption_zone_y_pct", 80),
            max_words_per_line=4 if world != "footage_dominant" else 5,
            highlight_active_word=True,
            safe_margin_x_pct=8,
            evidence_tag="INFERRED",
        ),
    )


def build_style_dna(creator, info, pace, hook, motion, col, grading, layout, sp, loud, bed, sfx, videos_analyzed=1):
    typo, caps = infer_typography_and_captions(layout, col, motion)
    surface_style = "graph_paper" if (col["tokens"]["polarity"] == "dual_world") else (
        "warm_paper" if (col["tokens"]["polarity"] == "light" and grading["temperature"] == "warm") else (
            "clean_light" if col["tokens"]["polarity"] == "light" else "dark_studio"
        )
    )
    return dict(
        schema=SCHEMA,
        originality_policy="style-only",
        creator=creator,
        videos_analyzed=videos_analyzed,
        source=dict(file=info["file"], duration_s=r(info["duration"], 3), probe_method=info.get("probe_method")),
        canvas=dict(width=info["width"], height=info["height"], fps=info["fps"], aspect=info["aspect"]),
        pacing=pace,
        hook_curve=hook,
        motion=motion,
        colour=dict(
            polarity=col["tokens"]["polarity"],
            background=col["tokens"]["background"],
            primary_accent=col["tokens"]["accent_primary"],
            secondary_accent=col["tokens"]["accent_secondary"],
            tokens=col["tokens"],
            overall=col["overall"],
            graphics=col["graphics"],
            footage=col["footage"],
            accent=col["accent"],
            flat_frames_share=col["flat_frames_share"],
            surface_style=surface_style,
        ),
        grading=grading,
        layout=layout,
        typography=typo,
        captions=caps,
        speech=sp,
        sound=dict(
            loudness=loud,
            bed=None if not bed else {k: v for k, v in bed.items() if k != "blocks"},
        ),
        sfx=sfx,
        storytelling=dict(
            hook_cuts_per_min=hook["hook_cuts_per_min"],
            body_cuts_per_min=hook["body_cuts_per_min"],
            hook_acceleration_ratio=hook["hook_ratio"],
            world_mode=layout["world_mode"],
            mapping_rules="Fill from visual sheets + narrative-architect",
        ),
        look=dict(
            type="PENDING_VISUAL_SHEETS",
            layout="PENDING_VISUAL_SHEETS",
            motion="PENDING_VISUAL_SHEETS",
            transitions="PENDING_VISUAL_SHEETS",
            devices="PENDING_VISUAL_SHEETS",
            corrections=[],
        ),
    )


def render_evidence_md(dna, edits):
    S = lambda s: f"- [SEEN] {s}"
    I = lambda s, why: f"- [INFERRED] {s} Because: {why}"
    U = lambda s: f"- [UNKNOWN] {s}"
    c = dna["canvas"]
    p = dna["pacing"]
    h = dna["hook_curve"]
    m = dna["motion"]
    col = dna["colour"]
    g = dna["grading"]
    ly = dna["layout"]
    sp = dna["speech"] or {}
    snd = dna["sound"] or {}
    loud = snd.get("loudness") or {}
    bed = snd.get("bed")
    sfx = dna["sfx"] or {}

    hr_txt = f"{h['hook_ratio']}x" if h["hook_ratio"] is not None else "N/A"
    L = [
        f"# StyleClone v3 Forensic Evidence: {dna['creator']} ({dna['source']['file']})",
        "",
        "Every claim is tagged: `[SEEN]` measured/visible, `[INFERRED]` reasoned from evidence, `[UNKNOWN]` not knowable from a finished file.",
        "",
        "## 1. Container & Canvas",
        S(f"{c['width']}x{c['height']} ({c['aspect']}), {c['fps']} fps, {dna['source']['duration_s']} s (via {dna['source'].get('probe_method')})."),
        U("Project software, timeline layers, raw source footage, and exact font license files."),
        "",
        "## 2. Pacing, Cuts & Hook Curve",
        S(f"{p['hard_cuts']} hard cuts, {p['gradual']} gradual transitions, {p['soft_edits']} soft edits; {p['cuts_per_min']} cuts/min ({p['soft_per_min']} soft/min)."),
        S(f"Shot length: median {p['shot_median_s']}s | p10 {p['shot_p10_s']}s | p90 {p['shot_p90_s']}s | max {p['shot_max_s']}s."),
        S(f"Hook ({h['hook_window']}): {h['hook_cuts_per_min']} cuts/min vs. body {h['body_cuts_per_min']} cuts/min (ratio: {hr_txt})."),
        I("Cut count is a reliable floor (~82% recall on locked-off jump cuts); verify micro-edits on 7-frame `edits_*.jpg` strips.", "pixel-change thresholds miss subtle locked-off talking-head cuts."),
        "",
        "## 3. Shot-Interior Motion & Smoothness",
        S(f"Interior motion energy median {m['energy_median']}, p90 {m['energy_p90']}, active share {int((m['active_motion_share'] or 0)*100)}%, smoothness index {m['smoothness_index']}/100 (excluding ±2 frames around cuts)."),
        I(f"Camera motion class `{m['camera_class']}`; recommended animation easing `{m['recommended_easing']}`.", f"outer/center block motion ratio {m.get('outer_center_ratio')} and jerk smoothness {m['smoothness_index']}/100."),
        "",
        "## 4. Perceptual Color (CIELAB), Grading & Texture",
        S(f"Polarity `{col['polarity']}`; BG `{col['background']}`, Primary Accent `{col['primary_accent']}`, Secondary Accent `{col['secondary_accent']}`, flat graphic share {int((col['flat_frames_share'] or 0)*100)}%."),
        S(f"Contrast span {g['contrast_luma_span']} ({g['contrast_class']}), temperature {g['temperature']} (R-B {g['color_temp_bias']}), saturation {g['saturation_median']} ({g['saturation_class']}), vignette {g['vignette']} (ratio {g['vignette_ratio']}), grain {g['grain']} ({g['grain_floor']})."),
        "",
        "## 5. Layout & Typography / Caption Zones",
        S(f"World mode `{ly['world_mode']}`; letterbox top {ly['letterbox_top_frac']}, bottom {ly['letterbox_bottom_frac']}; highest text/edge band `{ly['primary_text_band']}` (~{ly['caption_zone_y_pct']}% frame height)."),
        I(f"Inferred font preset `{dna['typography']['font_preset']}` and caption archetype `{dna['captions']['archetype']}` — refine from `still_*.jpg` and `caption_crop_*.jpg`.", "derived from world polarity and motion energy."),
        "",
        "## 6. Speech, Loudness, Music Bed & 3-Band SFX",
    ]
    if sp.get("words"):
        L.append(S(f"{sp['words']} words via Whisper: {sp['wpm_no_holds']} WPM (no holds), median pause {sp['pause_median_s']}s, talk share {int((sp['talk_share'] or 0)*100)}%."))
    elif sp.get("talk_share") is not None:
        L.append(S(f"Offline waveform VAD: talk share {int(sp['talk_share']*100)}%, median pause {sp['pause_median_s']}s, {sp['pauses_over_0_3_per_min']} pauses/min >0.3s."))
        L.append(U("Exact word count and WPM (whisper-cli/model not installed)."))
    else:
        L.append(U("Speech timing (no voice audio detected)."))

    if loud.get("lufs") is not None:
        L.append(S(f"Loudness {loud['lufs']} LUFS, LRA {loud['lra']} LU, true peak {loud['true_peak_dbtp']} dBTP (ebur128)."))
    if bed and bed.get("bed_lu_under_voice") is not None:
        blk_lbl = f"{bed.get('block_s')}s" if bed.get("block_s") else "adaptive"
        L.append(I(f"Music bed plays in {int((bed.get('bed_share') or 0)*100)}% of {blk_lbl} blocks at ~{bed['bed_lu_under_voice']} LU under voice (confidence: {bed.get('confidence', 'medium')}).", "measured in inter-word pauses."))
    else:
        L.append(U("Music bed under voice (insufficient pause blocks or no music detected)."))

    if sfx and sfx.get("profile") and sfx["profile"] != "unknown":
        L.append(I(f"3-band SFX cut signature: `{sfx['profile']}` ({sfx['cuts_checked']}/{sfx['cuts_total']} pause-aligned cuts, confidence: {sfx['confidence']}, peak hit rate {int((sfx['at_cuts'] or 0)*100)}%).", "compared sub/mid/high transient rise at cuts vs random pauses."))
    else:
        L.append(U(f"SFX on cuts ({sfx.get('cuts_checked', 0)} pause-aligned cuts; need >=4)."))

    L += [
        "",
        "## 7. Visual Inspection Sheet Notes (Fill from `sheets/`) ",
        "- Type (`still_*.jpg`):",
        "- Captions (`caption_crop_*.jpg`):",
        "- Motion & Transitions (`edits_*.jpg` 7-frame @ 0.067s):",
        "- Storytelling / Repeated Devices (`sweep_*.jpg`):",
        "",
    ]
    return "\n".join(L)


# ------------------------------------------------------------------ core measure

def measure(path, out, creator=None, model=None, lang="en", speech=True, sound=True, make_sheets=True):
    require_ffmpeg()
    t0 = time.time()
    os.makedirs(out, exist_ok=True)
    sheets = os.path.join(out, "sheets")
    if make_sheets:
        os.makedirs(sheets, exist_ok=True)
    work = tempfile.mkdtemp(prefix="work_", dir=out)
    try:
        info = probe(path)
        json.dump(info, open(os.path.join(out, "probe.json"), "w"), indent=2)
        log(f"{info['file']}: {info['width']}x{info['height']} ({info['aspect']}) @ {info['fps']} fps, {info['duration']}s")

        sig = video_pass(path, info, work, sheets, make_sheets)
        dur = sig["n"] / sig["fps"]
        edits = detect_edits(sig)
        pace = pacing(edits, dur)
        hook = hook_curve(edits, dur)
        mot = motion_analysis(sig, edits)
        json.dump(dict(fps=sig["fps"], frames=sig["n"], settings=P, edits=edits), open(os.path.join(out, "cuts.json"), "w"))
        log(f"cuts={pace['hard_cuts']} gradual={pace['gradual']} soft={pace['soft_edits']} | smoothness={mot['smoothness_index']}/100 ({mot['camera_class']})")

        shots = shot_edges(edits, dur)
        col, grading = colour_and_grading_pass(work, dur, shots, sig["colour_step"])
        json.dump(col, open(os.path.join(out, "colour.json"), "w"))
        layout = layout_and_zones(sig, col)

        words, sp, loud, bed, sfx = [], dict(mode="none", words=None), {}, None, {}
        has_audio = bool(info.get("acodec"))
        if speech and has_audio:
            m = find_model(model, lang)
            if m and shutil.which("whisper-cli"):
                words = speech_pass(path, work, m, lang) or []
            else:
                log("whisper-cli/model absent -> using offline waveform VAD fallback")
        if sound and has_audio:
            loud = loudness(path)
            env = envelopes_4band(path)
            gaps, drop, active_spans, vad_mode = speech_gaps_or_vad(env, words)
            sp = speech_stats(words, 0.0, dur, gaps, active_spans, vad_mode)
            bed = adaptive_bed_estimate(env, active_spans, gaps, dur)
            cuts_t = [e["t"] for e in edits if e["kind"] in ("cut", "flash")]
            sfx = sfx_3band_hits(env, cuts_t, gaps)
            json.dump(dict(words=words, gaps=gaps, gap_drop_db=drop, stats=sp), open(os.path.join(out, "speech.json"), "w"))
            json.dump(dict(loudness=loud, bed=bed, sfx=sfx), open(os.path.join(out, "sound.json"), "w"))

        if make_sheets:
            sw = sig["sweep"]
            ed_idx = edit_sheets(path, info, edits, work, sheets)
            st_idx, cp_idx = stills_and_caption_crops(path, info, edits, col, layout, sheets)
            json.dump(dict(
                sweep=dict(step_s=sw["step"], cols=sw["cols"], rows=sw["rows"], sheets=sorted(f for f in os.listdir(sheets) if f.startswith("sweep_"))),
                edits=ed_idx, stills=st_idx, caption_crops=cp_idx,
            ), open(os.path.join(sheets, "index.json"), "w"), indent=2)

        cname = creator or os.path.splitext(info["file"])[0]
        dna = build_style_dna(cname, info, pace, hook, mot, col, grading, layout, sp, loud, bed, sfx, videos_analyzed=1)
        json.dump(dna, open(os.path.join(out, "style-dna.json"), "w"), indent=2)
        open(os.path.join(out, "evidence.md"), "w").write(render_evidence_md(dna, edits))
        log(f"done in {time.time() - t0:.1f}s -> {os.path.join(out, 'style-dna.json')}")
        return dna
    finally:
        shutil.rmtree(work, ignore_errors=True)


# ------------------------------------------------------------------ multi-video batch (canonical styleclone/3.0)

def cmd_batch(a):
    videos = a.videos[:10]
    os.makedirs(a.out, exist_ok=True)
    dnas = []
    for idx, vp in enumerate(videos, 1):
        sub = os.path.join(a.out, f"video_{idx:02d}")
        log(f"[{idx}/{len(videos)}] analyzing {os.path.basename(vp)}")
        dna = measure(vp, sub, creator=a.name, model=a.whisper_model, lang=a.lang, speech=not a.no_speech, sound=not a.no_sound, make_sheets=not a.no_sheets)
        dnas.append(dna)

    if not dnas:
        sys.exit("No videos analyzed.")

    # Merge swatches in CIELAB across videos
    def merge_swatches(items):
        cl = []
        for hx, wt in items:
            lab = srgb_lab(rgb_of(hx))
            for m in cl:
                if de(lab, m["lab"]) < 12.0:
                    m["wt"] += wt
                    m["cnt"] += 1
                    break
            else:
                cl.append(dict(hex=hx, lab=lab, wt=wt, cnt=1))
        cl.sort(key=lambda x: (-x["cnt"], -x["wt"]))
        return [x["hex"] for x in cl]

    bg_sw, ac_sw = [], []
    for d in dnas:
        col = d["colour"]
        bg_sw.append((col["background"], 1.0))
        for item in (col.get("accent") or [])[:4]:
            ac_sw.append((item["hex"], float(item.get("share", 0.1))))

    bgs = merge_swatches(bg_sw)
    accs = merge_swatches(ac_sw)
    bg_hex = bgs[0] if bgs else "#0B0F1A"
    acc1 = accs[0] if accs else "#38BDF8"
    acc2 = accs[1] if len(accs) > 1 else "#10B981"
    flat_med = _med([d["colour"].get("flat_frames_share") for d in dnas], 3) or 0.0
    ramp = derive_polarity_ramp(bg_hex, acc1, acc2, flat_med)

    first = dnas[0]
    batch_dna = json.loads(json.dumps(first))
    batch_dna["creator"] = a.name or os.path.basename(os.path.abspath(a.out))
    batch_dna["videos_analyzed"] = len(dnas)
    batch_dna["runs"] = [f"video_{i:02d}" for i in range(1, len(dnas) + 1)]
    batch_dna["pacing"]["cuts_per_min"] = _med([d["pacing"]["cuts_per_min"] for d in dnas], 1)
    batch_dna["pacing"]["soft_per_min"] = _med([d["pacing"]["soft_per_min"] for d in dnas], 1)
    batch_dna["pacing"]["shot_median_s"] = _med([d["pacing"]["shot_median_s"] for d in dnas])
    batch_dna["pacing"]["shot_p10_s"] = _med([d["pacing"]["shot_p10_s"] for d in dnas])
    batch_dna["pacing"]["shot_p90_s"] = _med([d["pacing"]["shot_p90_s"] for d in dnas])
    batch_dna["hook_curve"]["hook_cuts_per_min"] = _med([d["hook_curve"]["hook_cuts_per_min"] for d in dnas], 1)
    batch_dna["hook_curve"]["body_cuts_per_min"] = _med([d["hook_curve"]["body_cuts_per_min"] for d in dnas], 1)
    batch_dna["hook_curve"]["hook_ratio"] = _med([d["hook_curve"]["hook_ratio"] for d in dnas])
    batch_dna["motion"]["energy_median"] = _med([d["motion"]["energy_median"] for d in dnas])
    batch_dna["motion"]["smoothness_index"] = _med([d["motion"]["smoothness_index"] for d in dnas], 1)
    batch_dna["colour"].update(
        polarity=ramp["polarity"], background=bg_hex, primary_accent=acc1, secondary_accent=acc2,
        tokens=ramp, flat_frames_share=flat_med,
    )
    batch_dna["grading"]["contrast_luma_span"] = _med([d["grading"]["contrast_luma_span"] for d in dnas], 1)
    c_span = batch_dna["grading"]["contrast_luma_span"] or 140.0
    batch_dna["grading"]["contrast_class"] = "high_punch" if c_span >= 175 else ("balanced" if c_span >= 115 else "soft_filmic")
    batch_dna["grading"]["color_temp_bias"] = _med([d["grading"]["color_temp_bias"] for d in dnas], 1)
    t_bias = batch_dna["grading"]["color_temp_bias"] or 0.0
    batch_dna["grading"]["temperature"] = "warm" if t_bias >= 8.0 else ("cool" if t_bias <= -8.0 else "neutral")
    batch_dna["speech"]["wpm_no_holds"] = _med([d["speech"].get("wpm_no_holds") for d in dnas], 1)
    batch_dna["speech"]["pause_median_s"] = _med([d["speech"].get("pause_median_s") for d in dnas])
    batch_dna["speech"]["talk_share"] = _med([d["speech"].get("talk_share") for d in dnas], 3)
    batch_dna["sound"]["loudness"]["lufs"] = _med([(d["sound"].get("loudness") or {}).get("lufs") for d in dnas], 1)
    batch_dna["sound"]["loudness"]["lra"] = _med([(d["sound"].get("loudness") or {}).get("lra") for d in dnas], 1)
    batch_dna["sound"]["loudness"]["true_peak_dbtp"] = _med([(d["sound"].get("loudness") or {}).get("true_peak_dbtp") for d in dnas], 1)
    # Fixed v2 bug: read bed_lu_under_voice (not 'lu')
    bed_vals = [((d["sound"].get("bed") or {}).get("bed_lu_under_voice")) for d in dnas]
    if any(v is not None for v in bed_vals):
        batch_dna["sound"]["bed"] = dict(
            bed_lu_under_voice=_med(bed_vals, 1),
            bed_share=_med([((d["sound"].get("bed") or {}).get("bed_share")) for d in dnas], 2),
            block_s=_med([((d["sound"].get("bed") or {}).get("block_s")) for d in dnas], 1),
            confidence="high" if len([v for v in bed_vals if v is not None]) >= 2 else "medium",
        )

    out_dna = os.path.join(a.out, "style-dna.json")
    json.dump(batch_dna, open(out_dna, "w"), indent=2)
    open(os.path.join(a.out, "evidence.md"), "w").write(render_evidence_md(batch_dna, []))
    print(f"Batch complete ({len(dnas)} videos): {out_dna}")
    return 0


# ------------------------------------------------------------------ 18-metric compare & Style Fidelity Score (0-100)

def palette_gap(p1, p2):
    if not p1 or not p2:
        return None
    labs = [srgb_lab(rgb_of(c["hex"])) for c in p2]
    tot = sum(c.get("share", 0.1) for c in p1) or 1.0
    return sum(c.get("share", 0.1) * min(de(srgb_lab(rgb_of(c["hex"])), l) for l in labs) for c in p1) / tot


COMPARE_CHECKS = [
    ("cuts/min", lambda d: d["pacing"].get("cuts_per_min"), "rel", 0.20, 9, "Adjust scene cut density to match creator pacing"),
    ("median shot (s)", lambda d: d["pacing"].get("shot_median_s"), "rel", 0.25, 7, "Retime median shot duration in storyboard.json"),
    ("p10 shot (s)", lambda d: d["pacing"].get("shot_p10_s"), "rel", 0.35, 4, "Add/remove quick burst cuts"),
    ("p90 shot (s)", lambda d: d["pacing"].get("shot_p90_s"), "rel", 0.35, 4, "Adjust longer breathing holds"),
    ("hook acceleration ratio", lambda d: d["hook_curve"].get("hook_ratio"), "abs", 0.45, 7, "Match 0-15s hook cut acceleration vs body"),
    ("soft edits/min", lambda d: d["pacing"].get("soft_per_min"), "rel", 0.35, 5, "Tune overlay/caption/type-pop frequency"),
    ("motion energy", lambda d: d["motion"].get("energy_median"), "rel", 0.45, 6, "Adjust Ken Burns drift / animation amplitude"),
    ("smoothness index", lambda d: d["motion"].get("smoothness_index"), "abs", 14.0, 8, "Change easing curve or frame timing"),
    ("words/min (no holds)", lambda d: (d.get("speech") or {}).get("wpm_no_holds"), "rel", 0.12, 6, "Tighten or relax script read speed"),
    ("median pause (s)", lambda d: (d.get("speech") or {}).get("pause_median_s"), "abs", 0.10, 5, "Trim or open inter-phrase pauses"),
    ("loudness (LUFS)", lambda d: ((d.get("sound") or {}).get("loudness") or {}).get("lufs"), "abs", 1.5, 8, "Re-master audio with audio_engine.py loudnorm"),
    ("loudness range (LU)", lambda d: ((d.get("sound") or {}).get("loudness") or {}).get("lra"), "abs", 3.5, 4, "Adjust voice compression/dynamics"),
    ("true peak (dBTP)", lambda d: ((d.get("sound") or {}).get("loudness") or {}).get("true_peak_dbtp"), "abs", 1.5, 4, "Keep true peak <= -1.0 dBTP"),
    ("music bed LU under voice", lambda d: ((d.get("sound") or {}).get("bed") or {}).get("bed_lu_under_voice"), "abs", 3.5, 6, "Recalibrate sidechain ducking depth"),
    ("SFX hit rate on cuts", lambda d: (d.get("sfx") or {}).get("at_cuts"), "abs", 0.20, 5, "Add or dial back cut-synced SFX cues"),
    ("flat graphic share", lambda d: d["colour"].get("flat_frames_share"), "abs", 0.18, 6, "Balance motion-graphic cards vs footage"),
    ("contrast span (luma)", lambda d: d["grading"].get("contrast_luma_span"), "abs", 35.0, 4, "Tune contrast / lighting / card polarity"),
    ("color temp bias (R-B)", lambda d: d["grading"].get("color_temp_bias"), "abs", 14.0, 4, "Adjust warm/cool color cast"),
]


def cmd_compare(a):
    orig_dna_path = os.path.join(a.original, "style-dna.json")
    if not os.path.exists(orig_dna_path):
        sys.exit(f"Could not find style-dna.json in {a.original}")
    A = json.load(open(orig_dna_path))
    rb_dir = os.path.join(a.out, "rebuild")
    B = measure(a.rebuild, rb_dir, creator="rebuild", model=a.whisper_model, lang=a.lang, speech=not a.no_speech, sound=True, make_sheets=False)

    rows = []
    earned_w, total_w = 0.0, 0.0

    # Canvas & FPS gate
    c_ok = (A["canvas"]["width"], A["canvas"]["height"]) == (B["canvas"]["width"], B["canvas"]["height"])
    rows.append(dict(measure="canvas", original=f"{A['canvas']['width']}x{A['canvas']['height']}", rebuild=f"{B['canvas']['width']}x{B['canvas']['height']}", result="PASS" if c_ok else "GAP", fix="" if c_ok else "Match canvas dimensions"))
    f_ok = abs((A["canvas"]["fps"] or 30) - (B["canvas"]["fps"] or 30)) <= 0.2
    rows.append(dict(measure="fps", original=A["canvas"]["fps"], rebuild=B["canvas"]["fps"], result="PASS" if f_ok else "GAP", fix="" if f_ok else "Match frame rate"))
    total_w += 8.0
    earned_w += (4.0 if c_ok else 0.0) + (4.0 if f_ok else 0.0)

    for name, fn, kind, tol, weight, fix in COMPARE_CHECKS:
        x, y = fn(A), fn(B)
        if x is None or y is None:
            rows.append(dict(measure=name, original=x, rebuild=y, result="N/A", fix="One side unavailable"))
            continue
        d = abs(float(x) - float(y))
        lim = tol if kind == "abs" else tol * max(abs(float(x)), 0.001)
        total_w += weight
        if d <= lim:
            status, sc = "PASS", weight
        elif d <= lim * 1.6:
            status, sc = "WARN", weight * 0.5
        else:
            status, sc = "GAP", 0.0
        earned_w += sc
        rows.append(dict(measure=name, original=r(x, 2), rebuild=r(y, 2), result=status, fix="" if status == "PASS" else fix))

    pg = palette_gap(A["colour"].get("overall"), B["colour"].get("overall"))
    if pg is not None:
        total_w += 10.0
        if pg <= 8.0:
            st, sc = "PASS", 10.0
        elif pg <= 16.0:
            st, sc = "WARN", 5.0
        else:
            st, sc = "GAP", 0.0
        earned_w += sc
        rows.append(dict(measure="CIELAB palette deltaE", original=0, rebuild=r(pg, 1), result=st, fix="" if st == "PASS" else "Align palette & surface tokens closer to reference"))

    score = r(100.0 * earned_w / max(total_w, 1.0), 1)
    gaps = [x for x in rows if x["result"] == "GAP"]
    verdict = "PASS" if (score >= 85.0 and len(gaps) <= 1) else "FIX-FIRST"

    os.makedirs(a.out, exist_ok=True)
    md = [
        f"# StyleClone v3 Audit Compare — {os.path.basename(a.rebuild)} vs. {A['creator']}",
        "",
        f"- **Style Fidelity Score:** **{score} / 100**",
        f"- **Verdict:** **{verdict}** ({len(gaps)} GAPs across {sum(1 for x in rows if x['result'] != 'N/A')} scored checks)",
        "",
        "| Measure | Original | Rebuild | Status | Actionable Fix |",
        "|---|---|---|---|---|",
    ]
    for row in rows:
        md.append(f"| {row['measure']} | {row['original']} | {row['rebuild']} | {row['result']} | {row['fix']} |")
    md.append("")
    open(os.path.join(a.out, "compare.md"), "w").write("\n".join(md))
    json.dump(dict(fidelity_score=score, verdict=verdict, gaps=len(gaps), checks=rows), open(os.path.join(a.out, "compare.json"), "w"), indent=2)
    print("\n".join(md))
    return 0


# ------------------------------------------------------------------ compile-skill (style-only, unified v3 schema)

def cmd_compile_skill(a):
    run_dir = a.run_dir
    dna_path = os.path.join(run_dir, "style-dna.json")
    ev_path = os.path.join(run_dir, "evidence.md")
    if not os.path.exists(dna_path):
        sys.exit(f"Could not find canonical style-dna.json in {run_dir}")
    dna = json.load(open(dna_path))
    if dna.get("schema") != SCHEMA:
        log(f"Warning: migrating non-{SCHEMA} spec into canonical package")

    creator = a.creator or dna.get("creator") or os.path.basename(os.path.abspath(run_dir))
    slug = f"{_slugify(creator)}-video-style"
    os.makedirs(a.out, exist_ok=True)
    pkg = os.path.join(a.out, slug)
    if os.path.exists(pkg):
        shutil.rmtree(pkg)
    os.makedirs(os.path.join(pkg, "references"), exist_ok=True)
    os.makedirs(os.path.join(pkg, "scripts"), exist_ok=True)
    os.makedirs(os.path.join(pkg, "runtime"), exist_ok=True)
    os.makedirs(os.path.join(pkg, "fonts"), exist_ok=True)

    # Style-only guarantee (Auditor fix N1): never bundle reference frames or reference audio
    shutil.copy2(dna_path, os.path.join(pkg, "references", "style-dna.json"))
    if os.path.exists(ev_path):
        shutil.copy2(ev_path, os.path.join(pkg, "references", "style-bible.md"))

    here = os.path.dirname(os.path.abspath(__file__))
    for script_name in ("forensic_engine.py", "audio_engine.py", "compose_engine.py", "cloner.py", "render_mp4.js"):
        sp = os.path.join(here, script_name)
        if os.path.exists(sp):
            shutil.copy2(sp, os.path.join(pkg, "scripts", script_name))
    rt_dir = os.path.join(here, "runtime")
    if os.path.isdir(rt_dir):
        for fn in os.listdir(rt_dir):
            shutil.copy2(os.path.join(rt_dir, fn), os.path.join(pkg, "runtime", fn))

    # Bundle repo OFL fonts if present
    repo_root = os.path.abspath(os.path.join(here, "..", ".."))
    for font_dir in (
        os.path.join(repo_root, "The styles", "24- Graphite", "graphite", "template", "comp", "assets", "fonts"),
        os.path.join(repo_root, "The styles", "20- Paper cut", "papercut", "skill", "papercut", "assets", "fonts"),
    ):
        if os.path.isdir(font_dir):
            for fn in os.listdir(font_dir):
                if fn.endswith((".woff2", ".ttf", ".txt")):
                    shutil.copy2(os.path.join(font_dir, fn), os.path.join(pkg, "fonts", fn))

    p = dna["pacing"]
    c = dna["canvas"]
    col = dna["colour"]
    m = dna["motion"]
    g = dna["grading"]
    skill_md = f"""---
name: {slug}
description: Produce and verify full 16:9 and 9:16 videos in {creator}'s measured StyleClone v3 DNA (pacing, cuts, smoothness/easing, CIELAB color & grading, bundled OFL typography, word-synced captions, real SFX & EBU R128 mastering). Originality policy: style-only (zero reference footage/audio copied).
---

# {creator} — Video Style Skill (StyleClone v3)

- **Originality policy:** `style-only` — contains zero reference frames, voice, music, logos, or scripts.
- **Canvas:** {c['width']}x{c['height']} ({c['aspect']}) @ {c['fps']} fps
- **Pacing (`SEEN`):** {p['cuts_per_min']} cuts/min | median shot {p['shot_median_s']}s (p10 {p['shot_p10_s']}s, p90 {p['shot_p90_s']}s) | soft edits {p['soft_per_min']}/min
- **Motion & Smoothness (`SEEN`/`INFERRED`):** smoothness {m['smoothness_index']}/100 | camera `{m['camera_class']}` | easing `{m['recommended_easing']}`
- **Palette & Grading (`SEEN`):** polarity `{col['polarity']}`, BG `{col['background']}`, Primary `{col['primary_accent']}`, Secondary `{col['secondary_accent']}`, contrast `{g['contrast_class']}`, temp `{g['temperature']}`, grain `{g['grain']}`

## Reproduce on Any New Script & Footage
1. Read `references/style-bible.md` and `references/style-dna.json`.
2. Author `storyboard.json` matching the target pacing & visual mapping grammar.
3. Mix studio audio (real SFX + calibrated ducking + EBU R128 mastering):
   ```bash
   python3 scripts/cloner.py audio --style references/style-dna.json --storyboard storyboard.json --out audio/mix.wav
   ```
4. Compile interactive HTML5/Canvas preview + VideoHub film (16:9 and/or 9:16):
   ```bash
   python3 scripts/cloner.py compose --style references/style-dna.json --storyboard storyboard.json --out film/
   ```
5. Verify against original with 18-metric Style Fidelity Audit:
   ```bash
   python3 scripts/cloner.py compare <original_run_dir> <rendered_mp4> --out audit/
   ```
"""
    open(os.path.join(pkg, "SKILL.md"), "w").write(skill_md)

    zip_path = os.path.join(a.out, f"{slug}.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, _, files in os.walk(pkg):
            for fn in files:
                fp = os.path.join(root, fn)
                zf.write(fp, os.path.relpath(fp, a.out))
    standalone_md = os.path.join(a.out, f"{slug}-SKILL.md")
    shutil.copy2(os.path.join(pkg, "SKILL.md"), standalone_md)
    print(f"Compiled style-only creator skill: {zip_path} and {standalone_md}")
    return 0


def main():
    ap = argparse.ArgumentParser(description="StyleClone v3 Forensic Video Engine")
    s = ap.add_subparsers(dest="cmd", required=True)
    d = s.add_parser("doctor")
    d.add_argument("--get-model", action="store_true")
    d.add_argument("--model-name", default="ggml-small.en.bin")
    g = s.add_parser("get")
    g.add_argument("url")
    g.add_argument("--out", required=True)
    g.add_argument("--section")
    m = s.add_parser("measure")
    m.add_argument("video")
    m.add_argument("--out", required=True)
    m.add_argument("--name")
    m.add_argument("--whisper-model")
    m.add_argument("--lang", default="en")
    m.add_argument("--no-speech", action="store_true")
    m.add_argument("--no-sound", action="store_true")
    m.add_argument("--no-sheets", action="store_true")
    b = s.add_parser("batch")
    b.add_argument("videos", nargs="+")
    b.add_argument("--out", required=True)
    b.add_argument("--name")
    b.add_argument("--whisper-model")
    b.add_argument("--lang", default="en")
    b.add_argument("--no-speech", action="store_true")
    b.add_argument("--no-sound", action="store_true")
    b.add_argument("--no-sheets", action="store_true")
    c = s.add_parser("compare")
    c.add_argument("original")
    c.add_argument("rebuild")
    c.add_argument("--out", required=True)
    c.add_argument("--whisper-model")
    c.add_argument("--lang", default="en")
    c.add_argument("--no-speech", action="store_true")
    cs = s.add_parser("compile-skill")
    cs.add_argument("run_dir")
    cs.add_argument("--creator", required=True)
    cs.add_argument("--out", required=True)

    a = ap.parse_args()
    if a.cmd == "measure":
        measure(a.video, a.out, creator=a.name, model=a.whisper_model, lang=a.lang, speech=not a.no_speech, sound=not a.no_sound, make_sheets=not a.no_sheets)
        sys.exit(0)
    sys.exit({"doctor": cmd_doctor, "get": cmd_get, "batch": cmd_batch, "compare": cmd_compare, "compile-skill": cmd_compile_skill}[a.cmd](a))


if __name__ == "__main__":
    main()
