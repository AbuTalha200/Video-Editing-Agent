#!/usr/bin/env python3
"""cut_engine.py — turn a cut plan into an actual cut video, deterministically.

The Editor agent writes ``script/cleaned-timeline.json`` (what to remove and why).
Until now nothing consumed it, so the "edit" step was a plan with no scissors.
This is the scissors.

Two jobs:

  detect   Analyse a source and *write* the cut plan (silence, fillers from a
           transcript, repeated words/lines). Deterministic and explainable.
  cut      Execute a cut plan: render the keep-ranges with frame-accurate,
           re-encoded trims and join them into one MP4. Never stream-copies,
           so joins are clean even at non-keyframe boundaries.

Zero third-party Python deps; only ``ffmpeg`` and ``ffprobe`` are required
(system ffmpeg, or the binary bundled with the Remotion engine).

Examples::

    # 1. plan from a talking-head clip
    python3 tools/cut_engine.py detect talk.mp4 --out script/cleaned-timeline.json

    # 2. with a whisper transcript for filler words + repeated lines
    python3 tools/cut_engine.py detect talk.mp4 --transcript script/transcript.json \\
        --out script/cleaned-timeline.json

    # 3. execute it
    python3 tools/cut_engine.py cut talk.mp4 --plan script/cleaned-timeline.json \\
        --out projects/demo/cuts/cut.mp4 --report projects/demo/cuts/cut-report.md

    # dry run: show the concat graph without encoding anything
    python3 tools/cut_engine.py cut talk.mp4 --plan plan.json --out out.mp4 --dry-run

Plan format (``styleclone/cut/1`` — also accepts a plain list of keep ranges)::

    {
      "version": "styleclone/cut/1",
      "source": "talk.mp4",
      "duration": 30.0,
      "fps": 30,
      "cuts": [{"start": 1.24, "end": 2.10, "reason": "silence", "evidence": "-38 dB, 0.86 s"}],
      "keep": [{"start": 0.0, "end": 1.24}, {"start": 2.10, "end": 30.0}],
      "duration_after": 28.14
    }
"""
from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
from pathlib import Path

FILLERS = {
    "um", "umm", "uhm", "uh", "uhh", "er", "erm", "ah", "ahh",
    "hmm", "mm", "mhm", "like", "you know", "sort of", "kind of",
    "basically", "actually", "literally",
}
# Filler words only count as fillers when they stand alone; "like" inside a
# sentence is usually meaning, so it needs a pause around it to qualify.
STRICT_FILLERS = {"um", "umm", "uhm", "uh", "uhh", "er", "erm", "ah", "ahh", "hmm", "mm", "mhm"}


# --------------------------------------------------------------- ffmpeg setup
def find_tools(explicit_ffmpeg: str | None = None):
    """Return (ffmpeg, ffprobe). Searches PATH, then the Remotion engine bundle."""
    ffmpeg = explicit_ffmpeg or os.environ.get("FFMPEG_PATH") or shutil.which("ffmpeg")
    ffprobe = os.environ.get("FFPROBE_PATH") or shutil.which("ffprobe")

    repo = Path(__file__).resolve().parents[1]
    candidates = [
        repo / "engine" / "node_modules" / "@ffmpeg-installer" / "linux-x64" / "ffmpeg",
        repo / "engine" / "node_modules" / "@ffmpeg-installer" / "darwin-x64" / "ffmpeg",
        repo / "engine" / "node_modules" / "@ffmpeg-installer" / "win32-x64" / "ffmpeg.exe",
    ]
    if not ffmpeg:
        for c in candidates:
            if c.is_file():
                ffmpeg = str(c)
                break
    if ffmpeg and not ffprobe:
        probe = Path(ffmpeg).with_name("ffprobe" + (".exe" if os.name == "nt" else ""))
        if probe.is_file():
            ffprobe = str(probe)
    return ffmpeg, ffprobe


def _require(tool: str | None, name: str) -> str:
    if tool:
        return tool
    sys.exit(
        f"{name} not found. Install ffmpeg (INSTALL.md §2) or run `cd engine && npm install`, "
        "which bundles ffmpeg for the renderer."
    )


def run(argv: list[str], timeout: int = 900, check: bool = False) -> subprocess.CompletedProcess:
    p = subprocess.run(argv, capture_output=True, text=True, timeout=timeout)
    if check and p.returncode != 0:
        tail = "\n".join((p.stderr or p.stdout or "").strip().splitlines()[-12:])
        raise RuntimeError(f"{' '.join(argv[:4])} … failed ({p.returncode}):\n{tail}")
    return p


# ------------------------------------------------------------------ probing
def probe_from_ffmpeg(ffmpeg: str, path: str) -> dict:
    """Fallback probe that parses `ffmpeg -i` — works when only ffmpeg is installed.

    imageio-ffmpeg and some engine bundles ship ffmpeg without ffprobe, so the
    cutter must not hard-require ffprobe.
    """
    p = run([ffmpeg, "-nostdin", "-hide_banner", "-i", path])
    text = (p.stderr or "") + (p.stdout or "")
    duration = 0.0
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", text)
    if m:
        h, mi, sec = m.groups()
        duration = int(h) * 3600 + int(mi) * 60 + float(sec)
    vline = next((ln for ln in text.splitlines() if "Video:" in ln and "Stream #" in ln), "")
    aline = next((ln for ln in text.splitlines() if "Audio:" in ln and "Stream #" in ln), "")
    width = height = None
    if vline:
        m = re.search(r"[,\s](\d{2,5})x(\d{2,5})[,\s]", vline)
        if m:
            width, height = int(m.group(1)), int(m.group(2))
    fps = 0.0
    if vline:
        m = re.search(r"([\d.]+)\s+fps", vline) or re.search(r"([\d.]+)\s+tbr", vline)
        if m:
            fps = float(m.group(1))
    codec = None
    if vline:
        m = re.search(r"Video:\s*([\w0-9]+)", vline)
        if m:
            codec = m.group(1)
    rate = None
    if aline:
        m = re.search(r"(\d{4,6})\s*Hz", aline)
        if m:
            rate = int(m.group(1))
    channels = None
    if aline:
        if re.search(r"\bstereo\b", aline):
            channels = 2
        elif re.search(r"\bmono\b", aline):
            channels = 1
    return {
        "duration": duration,
        "fps": round(fps, 3),
        "has_video": bool(vline),
        "has_audio": bool(aline),
        "width": width,
        "height": height,
        "video_codec": codec,
        "audio_rate": rate,
        "channels": channels,
        "probed_with": "ffmpeg",
    }


def probe(ffprobe: str | None, path: str, ffmpeg: str | None = None) -> dict:
    if not ffprobe:
        if not ffmpeg:
            sys.exit("neither ffprobe nor ffmpeg is available; cannot read the source")
        return probe_from_ffmpeg(ffmpeg, path)
    p = run([
        ffprobe, "-v", "error", "-print_format", "json",
        "-show_format", "-show_streams", path,
    ])
    if p.returncode != 0:
        raise SystemExit(f"ffprobe could not read {path}: {p.stderr.strip()[:300]}")
    data = json.loads(p.stdout or "{}")
    v = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), None)
    a = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), None)
    duration = float(data.get("format", {}).get("duration") or 0.0)
    fps = 0.0
    if v and v.get("avg_frame_rate") and v["avg_frame_rate"] != "0/0":
        n, d = v["avg_frame_rate"].split("/")
        fps = float(n) / float(d) if float(d) else 0.0
    return {
        "duration": duration,
        "fps": round(fps, 3),
        "has_video": v is not None,
        "has_audio": a is not None,
        "width": v.get("width") if v else None,
        "height": v.get("height") if v else None,
        "video_codec": v.get("codec_name") if v else None,
        "audio_rate": int(a.get("sample_rate")) if a and a.get("sample_rate") else None,
        "channels": a.get("channels") if a else None,
        "probed_with": "ffprobe",
    }


# ------------------------------------------------------------------ detection
SILENCE_RE = re.compile(r"silence_(start|end):\s*(-?[\d.]+)")


def detect_silences(ffmpeg: str, src: str, noise_db: float, min_silence: float) -> list[dict]:
    """Intervals quieter than noise_db lasting at least min_silence."""
    p = run([
        ffmpeg, "-nostdin", "-hide_banner", "-i", src,
        "-af", f"silencedetect=noise={noise_db}dB:d={min_silence}",
        "-f", "null", "-",
    ])
    text = (p.stderr or "") + (p.stdout or "")
    starts, ends = [], []
    for kind, val in SILENCE_RE.findall(text):
        (starts if kind == "start" else ends).append(float(val))
    out = []
    for i, s in enumerate(starts):
        e = ends[i] if i < len(ends) else None
        if e is None:
            continue
        if e - s >= min_silence:
            out.append({"start": round(s, 3), "end": round(e, 3), "reason": "silence",
                        "evidence": f"< {noise_db} dB for {e - s:.2f} s"})
    return out


def _load_words(transcript_path: str) -> list[dict]:
    """Accept whisper JSON (segments[].words[] or words[]), return flat word list."""
    data = json.loads(Path(transcript_path).read_text(encoding="utf-8"))
    words: list[dict] = []
    if isinstance(data, list):
        data = {"segments": data}
    if isinstance(data.get("words"), list):
        words = data["words"]
    else:
        for seg in data.get("segments", []):
            for w in seg.get("words", []) or []:
                if w.get("start") is not None:
                    words.append(w)
    clean = []
    for w in words:
        if w.get("start") is None or w.get("end") is None:
            continue
        clean.append({
            "word": str(w.get("word", "")).strip(),
            "start": float(w["start"]),
            "end": float(w["end"]),
        })
    return clean


def detect_fillers(words: list[dict], pad: float = 0.04) -> list[dict]:
    """Filler words with room around them, skipping any that carry a pause."""
    cuts = []
    for i, w in enumerate(words):
        token = re.sub(r"[^a-z' ]", "", w["word"].lower()).strip()
        if not token:
            continue
        is_strict = token in STRICT_FILLERS
        is_soft = token in FILLERS and not is_strict
        if not (is_strict or is_soft):
            continue
        start, end = w["start"], w["end"]
        if is_soft:
            # Only a filler if isolated by pauses — "like this one" is meaning.
            prev_end = words[i - 1]["end"] if i else 0.0
            next_start = words[i + 1]["start"] if i + 1 < len(words) else None
            gap_before = start - prev_end
            gap_after = (next_start - end) if next_start is not None else 1.0
            if gap_before < 0.18 or gap_after < 0.18:
                continue
        cuts.append({
            "start": round(max(0.0, start - pad), 3),
            "end": round(end + pad, 3),
            "reason": "filler",
            "evidence": f'"{w["word"]}"',
        })
    return cuts


def detect_repeats(words: list[dict], pad: float = 0.03) -> list[dict]:
    """Stutters ('the the') and identical consecutive lines (keep the better one)."""
    cuts = []
    norm = [re.sub(r"[^a-z0-9']", "", w["word"].lower()) for w in words]
    for i in range(1, len(norm)):
        if norm[i] and norm[i] == norm[i - 1]:
            # Keep the first take, drop the second.
            cuts.append({
                "start": round(max(0.0, words[i]["start"] - pad), 3),
                "end": round(words[i]["end"] + pad, 3),
                "reason": "repeat-word",
                "evidence": f'"{words[i]["word"]}" after "{words[i - 1]["word"]}"',
            })
    # Repeated lines: a run of >=3 words repeating the run before it.
    n = 3
    i = 0
    while i + 2 * n <= len(words):
        a = norm[i:i + n]
        b = norm[i + n:i + 2 * n]
        if a and a == b:
            cuts.append({
                "start": round(max(0.0, words[i + n]["start"] - pad), 3),
                "end": round(words[i + 2 * n - 1]["end"] + pad, 3),
                "reason": "repeat-line",
                "evidence": f'"{" ".join(words[j]["word"] for j in range(i, i + n))}" said twice',
            })
            i += 2 * n
        else:
            i += 1
    return cuts


# --------------------------------------------------------------------- plan
def merge_intervals(intervals: list[dict]) -> list[dict]:
    """Sort and merge overlapping cuts, keeping every reason that contributed."""
    if not intervals:
        return []
    items = sorted(intervals, key=lambda c: (float(c["start"]), float(c["end"])))
    merged = [dict(items[0])]
    for cur in items[1:]:
        last = merged[-1]
        if float(cur["start"]) <= float(last["end"]) + 1e-6:
            last["end"] = max(float(last["end"]), float(cur["end"]))
            reasons = set(str(last.get("reason", "")).split("+"))
            reasons.update(str(cur.get("reason", "")).split("+"))
            last["reason"] = "+".join(sorted(r for r in reasons if r))
            evs = [e for e in (last.get("evidence"), cur.get("evidence")) if e]
            last["evidence"] = "; ".join(dict.fromkeys(evs))
        else:
            merged.append(dict(cur))
    return merged


def keep_from_cuts(cuts: list[dict], duration: float, handles: float) -> tuple[list[dict], list[str]]:
    """Invert cuts into keep ranges with handles, never mid-word, never past the end."""
    warnings = []
    keep: list[dict] = []
    cursor = 0.0
    for c in sorted(cuts, key=lambda x: float(x["start"])):
        s = max(0.0, float(c["start"]) + handles)
        e = max(0.0, float(c["end"]) - handles)
        # Handles overlap into the cut, but never past its other side.
        if s >= e:
            # Cut is shorter than 2×handle: keep a sliver rather than invert it.
            mid = (float(c["start"]) + float(c["end"])) / 2.0
            s = e = mid
        if s > cursor + 1e-6:
            keep.append({"start": round(cursor, 3), "end": round(s, 3)})
        cursor = max(cursor, e)
    if cursor < duration - 1e-6:
        keep.append({"start": round(cursor, 3), "end": round(duration, 3)})
    keep = [k for k in keep if k["end"] - k["start"] >= 0.05]
    if not keep:
        warnings.append("every range was cut; keeping the whole source instead")
        return [{"start": 0.0, "end": round(duration, 3)}], warnings
    return keep, warnings


def cmd_detect(args) -> int:
    ffmpeg, ffprobe = find_tools(args.ffmpeg)
    ffmpeg = _require(ffmpeg, "ffmpeg")
    if not os.path.isfile(args.source):
        sys.exit(f"source not found: {args.source}")
    info = probe(ffprobe, args.source, ffmpeg)
    if info["duration"] <= 0:
        sys.exit(f"could not read a duration from {args.source} — is it a media file?")
    if not info["has_audio"] and not args.transcript:
        sys.exit("source has no audio and no transcript was given — nothing to detect")

    cuts: list[dict] = []
    if info["has_audio"]:
        if not args.no_silence:
            cuts += detect_silences(ffmpeg, args.source, args.noise_db, args.min_silence)
    words = []
    if args.transcript:
        if not os.path.isfile(args.transcript):
            sys.exit(f"transcript not found: {args.transcript}")
        words = _load_words(args.transcript)
        if not words:
            print("warning: transcript had no word timings; filler/repeat detection skipped",
                  file=sys.stderr)
        else:
            if not args.no_fillers:
                cuts += detect_fillers(words)
            if not args.no_repeats:
                cuts += detect_repeats(words)

    cuts = merge_intervals(cuts)
    total_cut = sum(float(c["end"]) - float(c["start"]) for c in cuts)
    duration = info["duration"]
    keep, warnings = keep_from_cuts(cuts, duration, args.handles)

    plan = {
        "version": "styleclone/cut/1",
        "source": os.path.abspath(args.source),
        "duration": round(duration, 3),
        "fps": info["fps"],
        "settings": {
            "noise_db": args.noise_db,
            "min_silence": args.min_silence,
            "handles": args.handles,
            "transcript": os.path.abspath(args.transcript) if args.transcript else None,
        },
        "stats": {
            "cuts": len(cuts),
            "seconds_removed": round(total_cut, 3),
            "keep_ranges": len(keep),
            "duration_before": round(duration, 3),
            "duration_after": round(sum(k["end"] - k["start"] for k in keep), 3),
        },
        "cuts": cuts,
        "keep": keep,
    }
    if warnings:
        plan["warnings"] = warnings

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(plan, indent=2), encoding="utf-8")

    st = plan["stats"]
    print(f"plan -> {out}")
    print(f"  {st['cuts']} cuts, {st['seconds_removed']:.2f} s removed "
          f"({st['duration_before']:.2f} -> {st['duration_after']:.2f} s), "
          f"{st['keep_ranges']} keep ranges")
    for c in cuts[:40]:
        print(f"  - {c['start']:7.2f}–{c['end']:7.2f}  {c['reason']:<12} {c.get('evidence', '')}")
    if len(cuts) > 40:
        print(f"  … {len(cuts) - 40} more in the plan")
    if args.preview:
        _preview(ffmpeg, args.source, plan, duration)
    return 0


def _preview(ffmpeg: str, src: str, plan: dict, duration: float) -> None:
    """Write a tiny contact sheet of the first cut boundary so it can be eyeballed."""
    if not plan["cuts"]:
        return
    c = plan["cuts"][0]
    t = max(0.0, float(c["start"]) - 0.1)
    out = Path(plan.get("preview") or "cut-preview.jpg")
    run([ffmpeg, "-nostdin", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", src,
         "-frames:v", "1", "-vf", "scale=480:-2", str(out)])
    print(f"preview still -> {out}")


# ---------------------------------------------------------------------- cut
def build_filter(plan: dict, keep: list[dict], has_audio: bool) -> str:
    """One ffmpeg filter_complex: trim + join video (and audio) in a single pass."""
    parts, labels = [], []
    for i, k in enumerate(keep):
        s, e = float(k["start"]), float(k["end"])
        parts.append(
            f"[0:v]trim=start={s:.6f}:end={e:.6f},setpts=PTS-STARTPTS,setsar=1[v{i}]"
        )
        if has_audio:
            parts.append(
                f"[0:a]atrim=start={s:.6f}:end={e:.6f},asetpts=PTS-STARTPTS[a{i}]"
            )
            labels.append(f"[v{i}][a{i}]")
        else:
            labels.append(f"[v{i}]")
    parts.append(f"{''.join(labels)}concat=n={len(keep)}:v=1:a={1 if has_audio else 0}[vout]"
                 + ("[aout]" if has_audio else ""))
    return ";".join(parts)


def parse_plan(plan_path: str) -> dict:
    plan = json.loads(Path(plan_path).read_text(encoding="utf-8"))
    if isinstance(plan, list):
        plan = {"keep": plan, "cuts": []}
    keep = plan.get("keep")
    if not keep:
        if plan.get("cuts"):
            duration = float(plan.get("duration") or 0.0)
            if not duration:
                sys.exit("plan has cuts but no duration and no keep ranges")
            keep, _ = keep_from_cuts(plan["cuts"], duration, float(plan.get("settings", {}).get("handles", 0.09)))
        else:
            sys.exit("plan has neither keep ranges nor cuts")
    plan["keep"] = [
        {"start": round(float(k["start"]), 3), "end": round(float(k["end"]), 3)} for k in keep
    ]
    return plan


def cmd_cut(args) -> int:
    ffmpeg, ffprobe = find_tools(args.ffmpeg)
    ffmpeg = _require(ffmpeg, "ffmpeg")
    plan = parse_plan(args.plan)
    if not os.path.isfile(args.source):
        sys.exit(f"source not found: {args.source}")
    info = probe(ffprobe, args.source, ffmpeg)
    duration = info["duration"]
    keep = [k for k in plan["keep"] if k["end"] > k["start"]]
    for k in keep:
        if k["end"] > duration + 0.05:
            sys.exit(f"keep range ends at {k['end']} but the source is only {duration:.3f} s")

    expected = sum(k["end"] - k["start"] for k in keep)
    print(f"cutting {os.path.basename(args.source)}: {len(keep)} ranges, "
          f"{duration:.2f} -> {expected:.2f} s")

    if args.dry_run:
        print("\nfilter_complex:\n" + build_filter(plan, keep, info["has_audio"]))
        print(f"\nffmpeg -i {args.source} -filter_complex '<above>' -c:v libx264 -crf 18 "
              f"-c:a aac -b:a 192k {args.out}")
        return 0

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    filter_complex = build_filter(plan, keep, info["has_audio"])
    argv = [
        ffmpeg, "-nostdin", "-hide_banner", "-v", "error", "-y", "-i", args.source,
        "-filter_complex", filter_complex, "-map", "[vout]",
    ]
    if info["has_audio"]:
        argv += ["-map", "[aout]", "-c:a", "aac", "-b:a", "192k"]
    argv += [
        "-c:v", "libx264", "-preset", args.preset, "-crf", str(args.crf),
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out),
    ]
    if args.verbose:
        print(" ".join(argv))
    p = run(argv, timeout=args.timeout)
    if p.returncode != 0 or not out.exists():
        tail = "\n".join((p.stderr or "").strip().splitlines()[-15:])
        sys.exit(f"ffmpeg failed ({p.returncode}):\n{tail}")

    final = probe(ffprobe, str(out), ffmpeg)
    drift = final["duration"] - expected
    ok = abs(drift) <= 0.25
    print(f"out -> {out}  ({final['duration']:.3f} s, expected {expected:.3f} s, "
          f"drift {drift:+.3f} s — {'ok' if ok else 'CHECK'})")
    if not ok:
        print("warning: output length drifted from the plan; inspect the source for "
              "variable frame rate or an audio/video length mismatch", file=sys.stderr)

    if args.report:
        report(Path(args.report), plan, info, final, expected, ok, args)
    return 0


def report(path: Path, plan: dict, before: dict, after: dict, expected: float, ok: bool, args) -> None:
    st = plan.get("stats") or {}
    lines = [
        "# Cut report",
        "",
        f"- **Source:** `{args.source}` — {before['duration']:.2f} s, "
        f"{before['width']}×{before['height']} @ {before['fps']} fps",
        f"- **Output:** `{args.out}` — {after['duration']:.2f} s (plan said {expected:.2f} s, "
        f"{'within tolerance' if ok else 'outside tolerance'})",
        f"- **Removed:** {before['duration'] - after['duration']:.2f} s in "
        f"{len(plan.get('cuts', []))} cuts across {len(plan['keep'])} keep ranges",
        f"- **Re-encoded:** libx264 CRF {args.crf}, {args.preset} preset"
        + (" + AAC 192 kb/s" if before["has_audio"] else " (no audio)"),
        "",
        "## Cuts",
        "",
        "| # | Start | End | Duration | Reason | Evidence |",
        "|---|---|---|---|---|---|",
    ]
    for i, c in enumerate(plan.get("cuts", []), 1):
        s, e = float(c["start"]), float(c["end"])
        lines.append(f"| {i} | {s:.2f} | {e:.2f} | {e - s:.2f} | `{c.get('reason', '')}` | "
                     f"{c.get('evidence', '').replace('|', '/')} |")
    if not plan.get("cuts"):
        lines.append("| — | — | — | — | none | — |")
    lines += ["", "## Keep ranges", "", "| # | Start | End | Duration |", "|---|---|---|---|"]
    for i, k in enumerate(plan["keep"], 1):
        lines.append(f"| {i} | {k['start']:.2f} | {k['end']:.2f} | {k['end'] - k['start']:.2f} |")
    lines += ["", "Re-run: `" + " ".join(sys.argv) + "`", ""]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines), encoding="utf-8")
    print(f"report -> {path}")


# ------------------------------------------------------- plan -> film spec
def cut_segments(plan: dict) -> list[dict]:
    """Keep ranges -> engine VideoScene `segments` (with audio), frame-friendly."""
    return [
        {"start": round(float(k["start"]), 3), "end": round(float(k["end"]), 3), "audio": {"volume": 1}}
        for k in plan["keep"]
    ]


def cmd_to_film(args) -> int:
    """Write a FilmSpec draft whose single shot renders the cut list in the engine."""
    plan = parse_plan(args.plan)
    segs = cut_segments(plan)
    total = sum(s["end"] - s["start"] for s in segs)
    fps = int(args.fps)
    draft = {
        "version": "1.0",
        "meta": {"slug": args.slug, "title": args.slug, "fps": fps, "aspect": args.aspect},
        "shots": [
            {
                "id": "cut",
                "from": 0,
                "durationInFrames": max(1, round(total * fps)),
                "scene": {
                    "id": "cut",
                    "kind": "video",
                    "src": args.src,
                    "segments": segs,
                },
            }
        ],
    }
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(draft, indent=2), encoding="utf-8")
    print(f"film draft -> {out}  ({len(segs)} segments, {total:.2f} s, "
          f"{draft['shots'][0]['durationInFrames']} frames @ {fps} fps)")
    print("next: cd engine && npm run build-props -- " + str(out) + " --out public/api/film.json")
    return 0


# --------------------------------------------------------------------- main
def main(argv=None) -> int:
    ap = argparse.ArgumentParser(
        description="Detect cut points and execute cut plans (deterministic ffmpeg cuts).")
    ap.add_argument("--ffmpeg", help="path to ffmpeg (default: PATH, then engine bundle)")
    sub = ap.add_subparsers(dest="cmd", required=True)

    d = sub.add_parser("detect", help="analyse a source and write cleaned-timeline.json")
    d.add_argument("source")
    d.add_argument("--out", required=True, help="plan path (script/cleaned-timeline.json)")
    d.add_argument("--transcript", help="whisper JSON with word timings (enables fillers/repeats)")
    d.add_argument("--noise-db", type=float, default=-35.0, help="silence threshold (default -35)")
    d.add_argument("--min-silence", type=float, default=0.6, help="shortest silence to cut (default 0.6 s)")
    d.add_argument("--handles", type=float, default=0.09, help="seconds kept either side of a cut (default 0.09)")
    d.add_argument("--no-silence", action="store_true")
    d.add_argument("--no-fillers", action="store_true")
    d.add_argument("--no-repeats", action="store_true")
    d.add_argument("--preview", action="store_true", help="write a still at the first cut boundary")
    d.set_defaults(func=cmd_detect)

    c = sub.add_parser("cut", help="execute a cut plan into one MP4")
    c.add_argument("source")
    c.add_argument("--plan", required=True)
    c.add_argument("--out", required=True)
    c.add_argument("--report", help="markdown report path")
    c.add_argument("--crf", type=int, default=18)
    c.add_argument("--preset", default="medium",
                   choices=["ultrafast", "veryfast", "fast", "medium", "slow"])
    c.add_argument("--timeout", type=int, default=1800)
    c.add_argument("--dry-run", action="store_true", help="print the filter graph and stop")
    c.add_argument("--verbose", action="store_true")
    c.set_defaults(func=cmd_cut)

    f = sub.add_parser("to-film", help="write a FilmSpec draft whose shot renders the cut list")
    f.add_argument("--plan", required=True)
    f.add_argument("--src", required=True, help="media path as the engine sees it (e.g. media/talk.mp4)")
    f.add_argument("--out", required=True, help="film.draft.json path")
    f.add_argument("--slug", default="cut")
    f.add_argument("--fps", type=int, default=30)
    f.add_argument("--aspect", default="16:9", choices=["16:9", "9:16", "1:1", "4:5", "21:9"])
    f.set_defaults(func=cmd_to_film)

    args = ap.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except RuntimeError as exc:
        print(f"cut_engine: {exc}", file=sys.stderr)
        raise SystemExit(1)
