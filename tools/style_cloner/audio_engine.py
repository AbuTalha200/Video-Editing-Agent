#!/usr/bin/env python3
"""StyleClone v3 Studio Audio & SFX Mastering Engine (audio_engine.py).

Pure Python 3.8+ standard library + ffmpeg (zero mandatory numpy/scipy/soundfile).
Features:
  - SFX source ladder, first hit wins:
      1. Earshot (github.com/Leonxlnx/earshot) - renders the words' sound in code,
         CPU-only, when `earshot` is installed (see tools/earshot_bridge.py).
      2. Real WAV/MP3 SFX libraries indexed from `The styles/**/sfx/`, `assets/Sfx/`,
         and user folders, with round-robin variation (no robotic repeats).
      3. Multi-layer stereo procedural fallback synthesizer.
  - Auto-indexes real WAV/MP3 SFX libraries from `The styles/**/sfx/`, `assets/Sfx/`,
    and user-provided folders with round-robin variation (no robotic repeats).
  - Smooth sidechain music ducking (40ms attack / 280ms release) calibrated to
    `style-dna.json`'s measured `sound.bed.bed_lu_under_voice`.
  - Click-free 15ms-faded punch-word music `drops`.
  - Two-pass ffmpeg `loudnorm` EBU R128 mastering + post-master verification report.
"""

import argparse
import array
import collections
import json
import math
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import wave

SR = 48000

SFX_ALIASES = {
    "boom": ["boom", "subboom", "sub_boom", "drop", "impact"],
    "whoosh": ["whoosh", "swish", "sweep", "air"],
    "swish": ["swish", "whoosh", "sweep"],
    "pop": ["pop", "bubble", "bloop"],
    "click": ["click", "tick", "snap", "tap"],
    "riser": ["riser", "prerise", "rise", "build"],
    "glitch": ["glitch", "bleep", "static"],
    "ding": ["ding", "chime", "bell", "sparkle"],
    "chime": ["ding", "chime", "sparkle", "bell"],
    "thump": ["thump", "hit", "mask_hit", "impact"],
    "impact": ["impact", "hit", "boom", "thump", "mask_hit"],
    "drop": ["drop", "riser_drop", "boom"],
    "typing": ["clicktrain", "click", "tick"],
}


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
    sys.exit("ffmpeg not found. Install ffmpeg or `pip install imageio-ffmpeg`.")


def clamp(v, lo=-1.0, hi=1.0):
    return lo if v < lo else (hi if v > hi else v)


def db_to_lin(db_val: float) -> float:
    return 10.0 ** (db_val / 20.0)


def decode_pcm_stereo(ff: str, path: str, max_sec: float = None):
    """Decode any audio file via ffmpeg to interleaved 48kHz stereo float list [L, R, ...]."""
    cmd = [ff, "-nostdin", "-v", "error", "-i", os.path.abspath(path)]
    if max_sec is not None:
        cmd += ["-t", f"{max_sec:.3f}"]
    cmd += ["-vn", "-ar", str(SR), "-ac", "2", "-f", "s16le", "-acodec", "pcm_s16le", "pipe:1"]
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode != 0 or not p.stdout:
        return []
    arr = array.array("h")
    arr.frombytes(p.stdout[: len(p.stdout) - (len(p.stdout) % 4)])
    if sys.byteorder == "big":
        arr.byteswap()
    inv = 1.0 / 32768.0
    return [v * inv for v in arr]


def index_sfx_library(search_dirs):
    """Scan folders for real WAV/MP3 SFX and bucket them by category."""
    buckets = collections.defaultdict(list)
    seen = set()
    for d in search_dirs:
        if not d or not os.path.isdir(d):
            continue
        for root, _, files in os.walk(d):
            for fn in sorted(files):
                if not fn.lower().endswith((".wav", ".mp3", ".ogg", ".flac")):
                    continue
                fp = os.path.abspath(os.path.join(root, fn))
                if fp in seen:
                    continue
                seen.add(fp)
                stem = os.path.splitext(fn)[0].lower()
                for cat, keys in SFX_ALIASES.items():
                    if any(k in stem for k in keys):
                        buckets[cat].append(fp)
    return dict(buckets)


EARSHOT_WORDS = {
    "boom": "a deep cinematic sub boom impact",
    "impact": "a heavy cinematic hit with a tail",
    "drop": "a low drop hit on the beat",
    "thump": "a short dull thump",
    "whoosh": "a soft fast whoosh",
    "swish": "a quick airy swish",
    "riser": "a rising tension build riser",
    "pop": "a small round ui pop",
    "click": "a crisp ui click",
    "ding": "a soft bright notification ding",
    "chime": "a warm notification chime",
    "glitch": "a short digital glitch bleep",
    "typing": "fast quiet keyboard typing",
    "tick": "a tiny clock tick",
    "swoosh": "a smooth motion swoosh",
}


def earshot_install_hint() -> str:
    return 'pip install "earshot @ git+https://github.com/Leonxlnx/earshot"'


def find_earshot():
    """Return an importable earshot_bridge module, or None. Never raises."""
    here = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.abspath(os.path.join(here, "..", ".."))
    tools_dir = os.path.join(repo_root, "tools")
    if tools_dir not in sys.path:
        sys.path.insert(0, tools_dir)
    try:
        import earshot_bridge  # type: ignore

        if earshot_bridge.available():
            return earshot_bridge
    except Exception:
        pass
    return None


def earshot_render_sfx(bridge, kind: str, seed: int, cache_dir: str):
    """Ask Earshot to make this sound, decode it, return [L,R,...] float PCM or None.

    Cached per (kind, seed) so a 40-cue timeline only renders each sound once.
    """
    key = re.sub(r"[^a-z0-9_]+", "_", kind.lower()).strip("_") or "fx"
    path = os.path.join(cache_dir, f"earshot_{key}_{seed}.wav")
    if not os.path.exists(path):
        words = EARSHOT_WORDS.get(kind.lower(), f"a {kind} sound effect")
        try:
            bridge.Earshot().make(words, path, seed=seed)
        except Exception:
            return None
        if not os.path.exists(path):
            return None
    pcm = read_wav_any(path)
    if pcm is None:
        return None
    rate, ch, samples = pcm
    frames = len(samples) // ch
    if frames == 0 or rate <= 0:
        return None
    if rate == SR and ch == 2:
        return samples
    # Resample (linear) to the engine rate and spread mono -> stereo.
    out = [0.0] * (int(frames * SR / rate) * 2)
    ratio = rate / SR
    n_out = len(out) // 2
    for i in range(n_out):
        pos = i * ratio
        j = int(pos)
        frac = pos - j
        k = min(j + 1, frames - 1)
        for c in range(2):
            cc = c if ch > 1 else 0
            s0 = samples[j * ch + cc]
            s1 = samples[k * ch + cc]
            out[2 * i + c] = s0 + (s1 - s0) * frac
    return out


def read_wav_any(path: str):
    """Read a WAV of any common bit depth as (rate, channels, float samples). None on failure.

    Earshot writes 24-bit PCM by default; Python's wave reads 8/16/24/32-bit PCM.
    """
    try:
        with wave.open(path, "rb") as wf:
            ch = wf.getnchannels()
            width = wf.getsampwidth()
            rate = wf.getframerate()
            raw = wf.readframes(wf.getnframes())
    except Exception:
        return None
    if ch < 1 or not raw:
        return None
    frame_bytes = width * ch
    raw = raw[: len(raw) - (len(raw) % frame_bytes)] if frame_bytes else raw
    out = []
    if width == 1:
        out = [(b - 128) / 128.0 for b in raw]
    elif width == 2:
        arr = array.array("h")
        arr.frombytes(raw)
        if sys.byteorder == "big":
            arr.byteswap()
        out = [v / 32768.0 for v in arr]
    elif width == 3:
        for i in range(0, len(raw), 3):
            v = raw[i] | (raw[i + 1] << 8) | (raw[i + 2] << 16)
            if v & 0x800000:
                v -= 0x1000000
            out.append(v / 8388608.0)
    elif width == 4:
        arr = array.array("i")
        arr.frombytes(raw)
        if sys.byteorder == "big":
            arr.byteswap()
        out = [v / 2147483648.0 for v in arr]
    else:
        return None
    return rate, ch, out


def synth_studio_sfx(kind: str, seed: int = 1):
    """Multi-layer stereo procedural fallback SFX (pure stdlib, no flat single sine beeps)."""
    rng = random.Random(seed)
    two_pi = 2.0 * math.pi

    def lowpass_1pole(xs, cutoff_hz):
        rc = 1.0 / (two_pi * max(cutoff_hz, 20.0))
        dt = 1.0 / SR
        a = dt / (rc + dt)
        out = []
        y = 0.0
        for x in xs:
            y = y + a * (x - y)
            out.append(y)
        return out

    if kind in ("whoosh", "swish"):
        dur = 0.42 if kind == "swish" else 0.58
        n = int(SR * dur)
        noise = [rng.uniform(-1.0, 1.0) for _ in range(n)]
        lo = lowpass_1pole(noise, 700.0)
        hi = lowpass_1pole(noise, 3200.0)
        out = [0.0] * (n * 2)
        for i in range(n):
            u = i / n
            env = (math.sin(math.pi * u) ** 1.6) * 0.55
            air = (lo[i] * (1.0 - u) + (hi[i] - lo[i]) * u * 1.4) * env
            pan = 0.35 + 0.30 * u
            out[2 * i] = math.tanh(air * (1.0 - pan) * 1.8)
            out[2 * i + 1] = math.tanh(air * pan * 1.8)
        return out

    if kind in ("boom", "impact", "drop", "thump"):
        dur = 0.28 if kind == "thump" else 0.70
        n = int(SR * dur)
        phase = 0.0
        out = [0.0] * (n * 2)
        for i in range(n):
            t = i / SR
            f = (46.0 if kind != "thump" else 68.0) + 125.0 * math.exp(-t * 22.0)
            phase += two_pi * f / SR
            sub = math.sin(phase) * math.exp(-t * (10.0 if kind == "thump" else 5.2))
            punch = rng.uniform(-1.0, 1.0) * math.exp(-t * 70.0) * 0.35
            s = math.tanh((sub * 0.85 + punch) * 1.4) * 0.72
            out[2 * i] = s
            out[2 * i + 1] = s
        return out

    if kind == "riser":
        dur = 1.1
        n = int(SR * dur)
        phase = 0.0
        noise = lowpass_1pole([rng.uniform(-1.0, 1.0) for _ in range(n)], 2400.0)
        out = [0.0] * (n * 2)
        for i in range(n):
            t = i / SR
            u = t / dur
            f = 140.0 * (2.0 ** (2.6 * u))
            phase += two_pi * f / SR
            env = (u ** 2.1) * (1.0 - math.exp(-(dur - t) * 45.0))
            s = (0.45 * math.sin(phase) + 0.35 * noise[i]) * env * 0.55
            out[2 * i] = s
            out[2 * i + 1] = s * 0.96
        return out

    if kind in ("ding", "chime"):
        dur = 0.75
        n = int(SR * dur)
        out = [0.0] * (n * 2)
        for i in range(n):
            t = i / SR
            s = (
                0.55 * math.sin(two_pi * 880.0 * t) * math.exp(-t * 4.5)
                + 0.30 * math.sin(two_pi * 1760.0 * t) * math.exp(-t * 7.5)
                + 0.15 * math.sin(two_pi * 2637.0 * t) * math.exp(-t * 11.0)
            ) * 0.45
            out[2 * i] = s
            out[2 * i + 1] = s
        return out

    if kind == "pop":
        dur = 0.085
        n = int(SR * dur)
        phase = 0.0
        out = [0.0] * (n * 2)
        for i in range(n):
            t = i / SR
            f = 340.0 + 460.0 * math.exp(-t * 58.0)
            phase += two_pi * f / SR
            s = math.sin(phase) * math.exp(-t * 38.0) * 0.55
            out[2 * i] = s
            out[2 * i + 1] = s
        return out

    if kind == "typing":
        dur = 0.48
        n = int(SR * dur)
        out = [0.0] * (n * 2)
        for k in range(5):
            start = int(k * 0.082 * SR)
            for j in range(min(int(0.022 * SR), n - start)):
                t = j / SR
                s = (math.sin(two_pi * (1500 + k * 140) * t) + 0.4 * rng.uniform(-1, 1)) * math.exp(-t * 165.0) * 0.30
                out[2 * (start + j)] += s
                out[2 * (start + j) + 1] += s
        return out

    # crisp dry click default
    dur = 0.032
    n = int(SR * dur)
    out = [0.0] * (n * 2)
    for i in range(n):
        t = i / SR
        s = (0.65 * math.sin(two_pi * 1850.0 * t) + 0.35 * rng.uniform(-1, 1)) * math.exp(-t * 155.0) * 0.38
        out[2 * i] = s
        out[2 * i + 1] = s
    return out


def compute_ducking_envelope(voice_pcm, n_frames: int, duck_db: float, drops: list):
    """Smooth 40ms attack / 280ms release sidechain gain envelope calibrated to bed_lu_under_voice."""
    hop = int(SR * 0.02)  # 20ms blocks
    n_blocks = max(1, (n_frames + hop - 1) // hop)
    duck_lin = db_to_lin(-abs(duck_db))
    idle_lin = db_to_lin(-max(6.0, abs(duck_db) - 7.0))

    # Measure speech RMS per 20ms block
    rms = []
    v_len = len(voice_pcm) // 2
    for b in range(n_blocks):
        s0 = b * hop
        s1 = min(v_len, s0 + hop)
        if s1 <= s0:
            rms.append(0.0)
            continue
        acc = 0.0
        for i in range(s0, s1):
            m = 0.5 * (voice_pcm[2 * i] + voice_pcm[2 * i + 1])
            acc += m * m
        rms.append(math.sqrt(acc / (s1 - s0)))

    peak_rms = max(rms) if rms else 0.0
    thr = max(0.015, peak_rms * 0.14)

    # Smooth attack/release gain per block
    attack_alpha = 1.0 - math.exp(-0.02 / 0.040)   # 40ms fast duck down
    release_alpha = 1.0 - math.exp(-0.02 / 0.280)  # 280ms smooth recovery
    gains = []
    cur = idle_lin
    for b in range(n_blocks):
        t_mid = (b + 0.5) * 0.02
        in_drop = any(float(d.get("start", 0)) <= t_mid <= float(d.get("end", 0)) for d in drops)
        if in_drop:
            target = 0.0
            cur += (target - cur) * 0.85  # crisp ~15ms drop fade
        else:
            speaking = rms[b] >= thr
            target = duck_lin if speaking else idle_lin
            alpha = attack_alpha if target < cur else release_alpha
            cur += (target - cur) * alpha
        gains.append(cur)
    return gains, hop


def measure_ebur128(ff: str, wav_path: str):
    p = subprocess.run(
        [ff, "-nostdin", "-nostats", "-hide_banner", "-i", wav_path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    txt = p.stderr
    g = lambda pat: (lambda m: float(m[-1]) if m else None)(re.findall(pat, txt))
    return dict(lufs=g(r"I:\s+(-?[\d.]+) LUFS"), lra=g(r"LRA:\s+(-?[\d.]+) LU"), true_peak_dbtp=g(r"Peak:\s+(-?[\d.]+) dBFS"))


def master_two_pass_loudnorm(ff: str, raw_wav: str, out_wav: str, target_lufs: float, target_tp: float):
    """Two-pass EBU R128 loudnorm mastering via ffmpeg."""
    p1 = subprocess.run(
        [
            ff, "-nostdin", "-hide_banner", "-i", raw_wav,
            "-af", f"loudnorm=I={target_lufs:.1f}:TP={target_tp:.1f}:LRA=11:print_format=json",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    if m:
        try:
            st = json.loads(m.group(0))
            if st.get("input_i") not in (None, "-inf"):
                flt = (
                    f"loudnorm=I={target_lufs:.1f}:TP={target_tp:.1f}:LRA=11:"
                    f"measured_I={st['input_i']}:measured_LRA={st['input_lra']}:"
                    f"measured_TP={st['input_tp']}:measured_thresh={st['input_thresh']}:"
                    f"offset={st.get('target_offset', '0')}:linear=true"
                )
                p2 = subprocess.run(
                    [ff, "-nostdin", "-v", "error", "-y", "-i", raw_wav, "-af", flt, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", out_wav],
                    capture_output=True, text=True,
                )
                if p2.returncode == 0 and os.path.exists(out_wav):
                    return True
        except Exception:
            pass
    shutil.copy2(raw_wav, out_wav)
    return False


def mix_audio(style_path: str, storyboard_path: str, out_wav: str, report_path: str = None, extra_sfx_dirs=None, use_earshot: bool = True):
    ff = find_ffmpeg()
    style = json.load(open(style_path)) if style_path and os.path.exists(style_path) else {}
    sb = json.load(open(storyboard_path))

    scenes = sb.get("scenes", [])
    total_sec = float(sb.get("duration") or max((float(s["end"]) for s in scenes), default=10.0))
    n_frames = int(math.ceil(total_sec * SR))
    mix = [0.0] * (n_frames * 2)

    # Read target audio DNA
    snd = style.get("sound") or {}
    loud_dna = snd.get("loudness") or {}
    bed_dna = snd.get("bed") or {}
    raw_lufs = loud_dna.get("lufs")
    target_lufs = max(-18.0, min(-11.0, float(raw_lufs))) if raw_lufs is not None else -14.0
    target_tp = max(-3.0, min(-1.0, float(loud_dna.get("true_peak_dbtp") or -1.2)))
    target_duck_db = float(bed_dna.get("bed_lu_under_voice") or 18.0)
    target_duck_db = max(10.0, min(28.0, target_duck_db))

    # Auto-discover repo SFX directories
    here = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.abspath(os.path.join(here, "..", ".."))
    sfx_dirs = [
        os.path.join(repo_root, "assets", "Sfx"),
        os.path.join(repo_root, "The styles", "20- Paper cut", "papercut", "skill", "papercut", "sfx"),
        os.path.join(repo_root, "The styles", "07-Motion Graphic's V3", "motion-graphics-v3", "kit", "sfx"),
        os.path.join(repo_root, "The styles", "02 - Editor V1", "NextPhase-EditorV1", "skill", "editor-v1", "sfx"),
    ]
    if extra_sfx_dirs:
        sfx_dirs = list(extra_sfx_dirs) + sfx_dirs
    sfx_index = index_sfx_library(sfx_dirs)
    rr_cursor = collections.Counter()
    sfx_pcm_cache = {}
    sfx_credits = []

    # 1. Voiceover track
    vo_path = sb.get("voiceover_audio")
    vo_pcm = decode_pcm_stereo(ff, vo_path, max_sec=total_sec) if (vo_path and os.path.exists(vo_path)) else []
    if vo_pcm:
        lim = min(len(mix), len(vo_pcm))
        for i in range(lim):
            mix[i] += vo_pcm[i] * 0.92

    # 2. Music bed with calibrated sidechain ducking + punch-word drops
    music_path = sb.get("music_audio")
    drops = sb.get("drops") or []
    music_used = "none"
    if music_path and os.path.exists(music_path):
        m_pcm = decode_pcm_stereo(ff, music_path, max_sec=total_sec)
        if m_pcm:
            music_used = os.path.basename(music_path)
            gains, hop = compute_ducking_envelope(vo_pcm, n_frames, target_duck_db, drops)
            m_frames = len(m_pcm) // 2
            for f in range(n_frames):
                mf = f % m_frames
                g = gains[min(len(gains) - 1, f // hop)]
                # 0.35s fade-in and 0.6s fade-out at track edges
                if f < int(0.35 * SR):
                    g *= f / (0.35 * SR)
                elif f > n_frames - int(0.6 * SR):
                    g *= max(0.0, (n_frames - f) / (0.6 * SR))
                mix[2 * f] += m_pcm[2 * mf] * g
                mix[2 * f + 1] += m_pcm[2 * mf + 1] * g

    # 3. SFX cues: Earshot -> real repo WAVs (round-robin) -> studio synth fallback
    sfx_events = sb.get("sfx") or []
    earshot = find_earshot() if use_earshot else None
    earshot_cache_dir = os.path.join(tempfile.gettempdir(), "stylecloner-earshot")
    earshot_enabled = bool(earshot and sfx_events)
    if earshot_enabled:
        os.makedirs(earshot_cache_dir, exist_ok=True)
        print(f"SFX source 1: Earshot is installed ({earshot.__file__}); "
              "rendering cues from words, falling back per cue if it fails.")
    for idx_ev, ev in enumerate(sfx_events):
        t_s = float(ev.get("time", 0.0))
        kind = str(ev.get("type", "pop")).lower()
        gain = float(ev.get("gain", 0.72))
        pcm = None
        src_label = None
        if earshot_enabled:
            pcm = earshot_render_sfx(earshot, kind, 101 + idx_ev, earshot_cache_dir)
            if pcm:
                pk = max((abs(v) for v in pcm), default=1.0)
                pcm = [v * (0.85 / max(pk, 0.05)) for v in pcm]
                src_label = f"earshot:{EARSHOT_WORDS.get(kind, kind)}"
        candidates = sfx_index.get(kind, [])
        if pcm is None and candidates:
            chosen = candidates[rr_cursor[kind] % len(candidates)]
            rr_cursor[kind] += 1
            if chosen not in sfx_pcm_cache:
                raw_s = decode_pcm_stereo(ff, chosen, max_sec=2.5)
                pk = max((abs(v) for v in raw_s), default=1.0)
                norm = 0.85 / max(pk, 0.05)
                sfx_pcm_cache[chosen] = [v * norm for v in raw_s]
            pcm = sfx_pcm_cache[chosen]
            src_label = os.path.relpath(chosen, repo_root) if chosen.startswith(repo_root) else os.path.basename(chosen)
        if pcm is None:
            pcm = synth_studio_sfx(kind, seed=101 + idx_ev)
            src_label = f"procedural_studio_synth:{kind}"

        sfx_credits.append((t_s, kind, gain, src_label))
        start_f = max(0, int(t_s * SR))
        s_frames = len(pcm) // 2
        end_f = min(n_frames, start_f + s_frames)
        for f in range(start_f, end_f):
            sf = f - start_f
            mix[2 * f] += pcm[2 * sf] * gain * 0.52
            mix[2 * f + 1] += pcm[2 * sf + 1] * gain * 0.52

    # Soft-clip safety & write raw intermediate WAV
    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        raw_wav = os.path.join(td, "raw_mix.wav")
        int16 = array.array("h", [int(clamp(math.tanh(v * 0.95), -0.99, 0.99) * 32767.0) for v in mix])
        if sys.byteorder == "big":
            int16.byteswap()
        with wave.open(raw_wav, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(int16.tobytes())

        pre_m = measure_ebur128(ff, raw_wav)
        # Only run two-pass loudnorm if signal isn't pure silence
        mastered = False
        if pre_m.get("lufs") is not None and pre_m["lufs"] > -60.0:
            mastered = master_two_pass_loudnorm(ff, raw_wav, out_wav, target_lufs, target_tp)
        else:
            shutil.copy2(raw_wav, out_wav)
        post_m = measure_ebur128(ff, out_wav)

    EARSHOT_REPORT = (
        "on"
        if earshot_enabled
        else ("off (--no-earshot)" if not use_earshot else "not installed - " + earshot_install_hint())
    )
    rep_lines = [
        "# StyleClone v3 Audio Mix & Master Report",
        "",
        f"- **Output:** `{out_wav}` ({total_sec:.2f}s, 48kHz stereo PCM16)",
        f"- **Voiceover:** `{vo_path or 'none'}`",
        f"- **Earshot SFX:** `{EARSHOT_REPORT}`",
        f"- **Music Bed:** `{music_used}` (sidechain duck target: `-{target_duck_db:.1f} dB` under voice, 40ms/280ms; punch-word drops: {len(drops)})",
        f"- **Target Loudness:** `{target_lufs:.1f} LUFS` / `{target_tp:.1f} dBTP` | Two-pass loudnorm: `{mastered}`",
        f"- **Pre-Master EBU R128:** `{pre_m.get('lufs')} LUFS`, LRA `{pre_m.get('lra')} LU`, Peak `{pre_m.get('true_peak_dbtp')} dBTP`",
        f"- **Post-Master EBU R128:** `{post_m.get('lufs')} LUFS`, LRA `{post_m.get('lra')} LU`, Peak `{post_m.get('true_peak_dbtp')} dBTP`",
        "",
        "## SFX Cue Sheet & Provenance",
        "| Time (s) | Type | Gain | Source Asset |",
        "|---|---|---|---|",
    ]
    for t_s, kind, gain, src_label in sfx_credits:
        rep_lines.append(f"| {t_s:.2f} | `{kind}` | {gain:.2f} | `{src_label}` |")
    if not sfx_credits:
        rep_lines.append("| — | none | — | — |")
    rep_lines.append("")

    if report_path:
        os.makedirs(os.path.dirname(os.path.abspath(report_path)), exist_ok=True)
        open(report_path, "w").write("\n".join(rep_lines))
    print(f"Audio mixed & mastered -> {out_wav} (LUFS={post_m.get('lufs')}, Peak={post_m.get('true_peak_dbtp')} dBTP, SFX={len(sfx_credits)})")
    return dict(out_wav=out_wav, pre=pre_m, post=post_m, sfx_count=len(sfx_credits))


def main():
    ap = argparse.ArgumentParser(description="StyleClone v3 Studio Audio Engine")
    ap.add_argument("--style", help="Path to style-dna.json")
    ap.add_argument("--storyboard", required=True, help="Path to storyboard.json")
    ap.add_argument("--out", required=True, help="Output mastered WAV path")
    ap.add_argument("--report", help="Optional mix-report.md path")
    ap.add_argument("--sfx-dir", action="append", help="Additional SFX folder(s)")
    ap.add_argument("--no-earshot", action="store_true", help="Skip Earshot and use library/synth SFX only")
    a = ap.parse_args()
    mix_audio(a.style, a.storyboard, a.out, a.report, a.sfx_dir, use_earshot=not a.no_earshot)


if __name__ == "__main__":
    main()
