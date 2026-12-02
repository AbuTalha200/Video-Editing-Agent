#!/usr/bin/env python3
"""Studio Audio Builder for Google Antigravity ("LIFTOFF" — 22.0s, -14.2 LUFS).

Synthesizes a clean modern Apple/Google-caliber ambient electronic pulse +
exact beat-synced tactile UI SFX (mechanical typing, mouse click, polarity flip
sub-drop, 5 staggered agent pops, airy Z-depth whip, camera shutter, 100% chime,
and warm liftoff chord) layered with real repo WAV SFX, then masters via
two-pass EBU R128 loudnorm to -14.2 LUFS / -1.0 dBTP.
"""

import json
import math
import os
import re
import struct
import subprocess
import sys
import wave

if "/tmp/cloner-py" not in sys.path:
    sys.path.insert(0, "/tmp/cloner-py")

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
SR = 48000
DUR = 22.0
N = int(SR * DUR)


def find_ffmpeg():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def load_wav_mono(path, max_sec=2.0):
    if not os.path.isfile(path):
        return []
    try:
        with wave.open(path, "rb") as wf:
            ch = wf.getnchannels()
            sw = wf.getsampwidth()
            sr = wf.getframerate()
            frames = wf.readframes(min(wf.getnframes(), int(sr * max_sec)))
        if sw != 2:
            return []
        vals = struct.unpack(f"<{len(frames)//2}h", frames)
        mono = [vals[i] / 32768.0 for i in range(0, len(vals), ch)]
        if sr == SR:
            return mono
        out_len = max(1, int(len(mono) * SR / sr))
        return [mono[min(len(mono) - 1, int(i * sr / SR))] for i in range(out_len)]
    except Exception:
        return []


def mix_in(bufL, bufR, samples, t_sec, gain=0.5, pan=0.0):
    start = int(t_sec * SR)
    gL = gain * math.sqrt(max(0.0, 0.5 * (1.0 - pan)))
    gR = gain * math.sqrt(max(0.0, 0.5 * (1.0 + pan)))
    for i, s in enumerate(samples):
        idx = start + i
        if 0 <= idx < N:
            bufL[idx] += s * gL
            bufR[idx] += s * gR


def synth_sine_burst(dur, f0, f1=None, amp=0.5, attack=0.004, decay=7.0):
    n = int(dur * SR)
    out = [0.0] * n
    ph = 0.0
    for i in range(n):
        t = i / SR
        u = i / max(1, n - 1)
        f = f0 if f1 is None else f0 * ((f1 / f0) ** u)
        ph += 2.0 * math.pi * f / SR
        env = min(1.0, t / max(1e-4, attack)) * math.exp(-decay * u)
        out[i] = math.sin(ph) * env * amp
    return out


def synth_click(amp=0.55):
    n = int(0.032 * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 190.0)
        sig = math.sin(2 * math.pi * 1850 * t) * 0.55 + math.sin(2 * math.pi * 3900 * t) * 0.45
        out[i] = sig * env * amp
    return out


def synth_keystroke(pitch_mult=1.0, amp=0.22):
    n = int(0.024 * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 240.0)
        sig = (
            math.sin(2 * math.pi * 1450 * pitch_mult * t) * 0.5
            + math.sin(2 * math.pi * 3100 * pitch_mult * t) * 0.35
            + math.sin(2 * math.pi * 420 * pitch_mult * t) * 0.15
        )
        out[i] = sig * env * amp
    return out


def synth_air_whoosh(dur=0.55, amp=0.35):
    n = int(dur * SR)
    out = [0.0] * n
    # Deterministic smooth filtered noise sweep
    lp = 0.0
    seed = 1234567
    for i in range(n):
        u = i / max(1, n - 1)
        seed = (1103515245 * seed + 12345) & 0x7FFFFFFF
        white = (seed / 0x3FFFFFFF) - 1.0
        alpha = 0.03 + 0.24 * math.sin(u * math.pi)
        lp += alpha * (white - lp)
        env = math.sin(u * math.pi) ** 1.6
        out[i] = lp * env * amp
    return out


def synth_chord(dur, freqs, amp=0.22, attack=0.04):
    n = int(dur * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        u = i / max(1, n - 1)
        env = min(1.0, t / attack) * ((1.0 - u) ** 1.45)
        s = sum(math.sin(2 * math.pi * f * t) for f in freqs) / len(freqs)
        out[i] = s * env * amp
    return out


def build():
    bufL = [0.0] * N
    bufR = [0.0] * N

    # 1. Clean Modern Ambient Electronic Bed (C minor / Eb major9 cinematic tech progression)
    # Synced precisely to the 6 scene transitions (0.0, 2.4, 6.0, 9.8, 14.6, 18.4 -> 22.0s)
    chords = [
        (0.0, 2.4, [130.81, 196.00, 293.66, 392.00], 0.14),   # Csus2 (Snow airy)
        (2.4, 6.0, [146.83, 220.00, 329.63, 440.00], 0.16),   # Dsus2 (Prompt focus)
        (6.0, 9.8, [98.00, 146.83, 246.94, 329.63], 0.21),    # G6/obs deep pulse
        (9.8, 14.6, [110.00, 164.81, 261.63, 392.00], 0.22),  # Am9 kinetic flow
        (14.6, 18.4, [116.54, 174.61, 293.66, 440.00], 0.20), # BbMaj7 build
        (18.4, 22.0, [130.81, 196.00, 261.63, 329.63, 493.88], 0.23), # CMaj9 Liftoff!
    ]
    for t0, t1, freqs, gain in chords:
        i0, i1 = int(t0 * SR), min(N, int(t1 * SR))
        span = max(1, i1 - i0)
        for idx in range(i0, i1):
            t = idx / SR
            u = (idx - i0) / span
            fade_in = min(1.0, (idx - i0) / (0.18 * SR))
            fade_out = min(1.0, (i1 - idx) / (0.28 * SR))
            # Gentle 120 BPM sidechain-like rhythmic breathing after 6.0s
            pulse = 1.0 if t < 6.0 else (0.76 + 0.24 * (0.5 + 0.5 * math.sin(2 * math.pi * 2.0 * t - math.pi / 2)))
            sL = 0.0
            sR = 0.0
            for k, f in enumerate(freqs):
                detune = 1.002 if k % 2 else 0.998
                sL += math.sin(2 * math.pi * f * t)
                sR += math.sin(2 * math.pi * f * detune * t + 0.25)
            sL = (sL / len(freqs)) * gain * fade_in * fade_out * pulse
            sR = (sR / len(freqs)) * gain * fade_in * fade_out * pulse
            bufL[idx] += sL
            bufR[idx] += sR

    # Subtle 120 BPM plucked high-tech harmonic arpeggio (6.0s -> 18.4s)
    arp_notes = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25]
    step = 0.25
    t_cur = 6.0
    step_i = 0
    while t_cur < 18.25:
        f = arp_notes[step_i % len(arp_notes)]
        pluck = synth_sine_burst(0.22, f, f, amp=0.075, attack=0.004, decay=9.5)
        mix_in(bufL, bufR, pluck, t_cur, gain=1.0, pan=0.25 if step_i % 2 else -0.25)
        t_cur += step
        step_i += 1

    # 2. Load real repo studio WAV SFX where available (Papercut / Graphite SFX bank)
    sfx_bank = os.path.join(REPO_ROOT, "The styles", "20- Paper cut", "papercut", "skill", "papercut", "sfx")
    real_click = load_wav_mono(os.path.join(sfx_bank, "click.wav")) or synth_click()
    real_pop = load_wav_mono(os.path.join(sfx_bank, "pop.wav")) or synth_sine_burst(0.12, 320, 680, 0.45)
    real_whoosh = load_wav_mono(os.path.join(sfx_bank, "whoosh.wav")) or synth_air_whoosh()

    # 3. Exact Beat-Synced Tactile UI SFX
    # Beat 1 (0.0-2.4s): Gravity subtle settle thud (0.60s) -> weightless upward shimmer (1.35s)
    mix_in(bufL, bufR, synth_sine_burst(0.28, 120, 48, amp=0.45, decay=9.0), 0.58, gain=0.85)
    mix_in(bufL, bufR, synth_air_whoosh(0.55, 0.30), 1.32, gain=0.8)
    mix_in(bufL, bufR, synth_sine_burst(0.45, 520, 1040, amp=0.16, attack=0.02, decay=5.5), 1.78, gain=0.9)

    # Beat 2 (2.4-6.0s): Caret expand whoosh -> 26 mechanical keystrokes -> crisp dry click at 5.52s!
    mix_in(bufL, bufR, real_whoosh, 2.40, gain=0.42)
    prompt_len = 28
    for i in range(prompt_len):
        kt = 2.84 + (i / prompt_len) * 1.98
        pitch = 0.92 + ((i * 7) % 5) * 0.04
        mix_in(bufL, bufR, synth_keystroke(pitch, 0.24), kt, gain=0.95, pan=((i % 3) - 1) * 0.15)
    # Send button squash click at t = 2.4 + 3.12 = 5.52s
    mix_in(bufL, bufR, real_click, 5.52, gain=0.95)
    mix_in(bufL, bufR, synth_click(0.60), 5.52, gain=0.75)

    # Beat 3 (6.0-9.8s): Polarity Flip Sub-Drop at 6.00s + 5 staggered crystalline agent pops!
    mix_in(bufL, bufR, synth_sine_burst(0.65, 135, 38, amp=0.72, attack=0.005, decay=5.2), 6.00, gain=0.95)
    mix_in(bufL, bufR, synth_air_whoosh(0.35, 0.38), 5.96, gain=0.8)
    for i in range(5):
        pt = 6.14 + i * 0.095
        mix_in(bufL, bufR, real_pop, pt, gain=0.45, pan=-0.4 + i * 0.2)
        mix_in(bufL, bufR, synth_sine_burst(0.18, 660 + i * 110, 880 + i * 110, amp=0.16, decay=11.0), pt, gain=0.8, pan=-0.4 + i * 0.2)

    # Beat 4 (9.8-14.6s): Z-Depth Air Whip + code ticks + Terminal pings + Browser click (13.52s) + Shutter (13.98s)
    mix_in(bufL, bufR, real_whoosh, 9.80, gain=0.55)
    for i in range(7):
        mix_in(bufL, bufR, synth_keystroke(1.1 + i * 0.05, 0.14), 10.05 + i * 0.14, gain=0.75, pan=-0.3)
    for ts in (11.35, 12.15, 12.70):
        mix_in(bufL, bufR, synth_sine_burst(0.14, 880, 1174, amp=0.18, decay=12.0), ts, gain=0.75)
    # Built-in Browser Pay Now click at 9.8 + 3.72 = 13.52s
    mix_in(bufL, bufR, synth_click(0.65), 13.52, gain=0.9)
    # Camera Shutter Snap at 9.8 + 4.18 = 13.98s
    mix_in(bufL, bufR, synth_click(0.85), 13.98, gain=1.0)
    mix_in(bufL, bufR, synth_air_whoosh(0.12, 0.55), 13.99, gain=0.9)

    # Beat 5 (14.6-18.4s): Artifact glass whoosh + 3 verification check ticks + 100% crystalline chime!
    mix_in(bufL, bufR, real_whoosh, 14.60, gain=0.48)
    for i, ts in enumerate((14.95, 15.45, 15.95)):
        mix_in(bufL, bufR, synth_sine_burst(0.16, 740 + i * 120, 980 + i * 120, amp=0.20, decay=11.0), ts, gain=0.85)
    # 100% Verified crystalline chime at 17.35s
    mix_in(bufL, bufR, synth_chord(1.1, [1046.5, 1318.5, 1567.98, 2093.0], amp=0.28, attack=0.015), 17.35, gain=0.95)

    # Beat 6 (18.4-22.0s): Snow Liftoff bloom whoosh + warm resolving Major-9th chord + gentle silence tail
    mix_in(bufL, bufR, synth_air_whoosh(0.65, 0.34), 18.38, gain=0.85)
    mix_in(bufL, bufR, synth_chord(2.9, [261.63, 329.63, 392.00, 493.88, 587.33], amp=0.34, attack=0.06), 18.45, gain=1.0)
    for i in range(4):
        mix_in(bufL, bufR, synth_sine_burst(0.12, 880 + i * 80, 1040 + i * 80, amp=0.10, decay=14.0), 19.25 + i * 0.08, gain=0.7)

    # Write raw stereo WAV
    raw_wav = os.path.join(HERE, "mix_raw.wav")
    final_wav = os.path.join(HERE, "mix.wav")
    peak = max(1e-6, max(max(abs(x) for x in bufL), max(abs(x) for x in bufR)))
    norm = 0.88 / peak
    with wave.open(raw_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray(N * 4)
        for i in range(N):
            l = max(-32767, min(32767, int(bufL[i] * norm * 32767)))
            r = max(-32767, min(32767, int(bufR[i] * norm * 32767)))
            struct.pack_into("<hh", frames, i * 4, l, r)
        wf.writeframes(frames)

    # Two-pass EBU R128 loudnorm master to -14.2 LUFS / -1.0 dBTP (exact kinetic-ui-motion DNA)
    ffmpeg = find_ffmpeg()
    p1 = subprocess.run(
        [ffmpeg, "-y", "-i", raw_wav, "-af", "loudnorm=I=-14.2:TP=-1.0:LRA=7:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    stats = json.loads(m.group(0)) if m else {}
    af = (
        f"loudnorm=I=-14.2:TP=-1.0:LRA=7:measured_I={stats.get('input_i', -18)}:"
        f"measured_TP={stats.get('input_tp', -1.5)}:measured_LRA={stats.get('input_lra', 5)}:"
        f"measured_thresh={stats.get('input_thresh', -28)}:offset={stats.get('target_offset', 0)}:linear=true"
    )
    subprocess.run([ffmpeg, "-y", "-i", raw_wav, "-af", af, "-ar", "48000", "-ac", "2", final_wav],
                   capture_output=True, text=True, check=True)
    # Verify final integrated loudness
    p_ver = subprocess.run(
        [ffmpeg, "-y", "-i", final_wav, "-af", "loudnorm=I=-14.2:TP=-1.0:LRA=7:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    mv = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p_ver.stderr, re.S)
    vstats = json.loads(mv.group(0)) if mv else {}
    os.remove(raw_wav)

    report = os.path.join(HERE, "mix-report.md")
    with open(report, "w") as f:
        f.write(
            f"# Audio Mix Report — Google Antigravity (22.0s)\n\n"
            f"- **Target Style DNA (`kinetic-ui-motion`):** `-14.2 LUFS`, True Peak `<= -1.0 dBTP`\n"
            f"- **Measured Final Loudness:** `{vstats.get('input_i', '?')} LUFS`\n"
            f"- **Measured True Peak:** `{vstats.get('input_tp', '?')} dBTP`\n"
            f"- **Measured LRA:** `{vstats.get('input_lra', '?')} LU`\n"
            f"- **Sound Palette:** Modern ambient harmonic electronic pulse + 120 BPM subtle arpeggio + exact frame-synced tactile UI SFX (mechanical typing, mouse click at 5.52s, Obsidian flip sub-drop at 6.00s, 5 staggered agent pops, air whip at 9.80s, browser click at 13.52s, camera shutter at 13.98s, 100% chime at 17.35s, liftoff chord at 18.45s).\n"
        )
    print(f"Mastered {final_wav} -> I={vstats.get('input_i')} LUFS, TP={vstats.get('input_tp')} dBTP, LRA={vstats.get('input_lra')} LU")


if __name__ == "__main__":
    build()
