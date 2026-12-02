#!/usr/bin/env python3
"""StyleClone v3 Unified Master CLI (cloner.py).

One clean cross-platform entry point tying together all 5 StyleClone sub-agents:
  - doctor        : verify ffmpeg / ffprobe fallback / whisper / node / repo SFX & fonts
  - get           : download a reference video via yt-dlp (when allowed)
  - measure       : forensic reverse-engineering of 1 reference video -> style-dna.json + 4-tier sheets
  - batch         : aggregate 2-10 videos by the same creator -> canonical style-dna.json
  - audio         : real repo SFX + sidechain ducking + punch drops + 2-pass EBU R128 mastering
  - compose       : compile HTML5/Canvas VideoHub film + interactive Studio Preview (16:9 & 9:16)
  - render        : deterministic MP4 render via render_mp4.js (Playwright/Chrome) or FFmpeg fallback
  - compare       : 18-metric closed-loop QA audit with 0-100 Style Fidelity Score
  - compile-skill : package style-only downloadable <creator>-video-style.zip + SKILL.md
  - selftest      : end-to-end automated pipeline verification on a real video
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import forensic_engine as fe
import audio_engine as ae
import compose_engine as ce


def cmd_render(a):
    node = shutil.which("node")
    ff = fe.require_ffmpeg()
    render_js = os.path.join(HERE, "render_mp4.js")
    if node and os.path.exists(render_js):
        cmd = [
            node, render_js,
            "--film", os.path.abspath(a.film),
            "--out", os.path.abspath(a.out),
            "--aspect", a.aspect,
            "--fps", str(a.fps),
            "--ffmpeg", ff,
        ]
        if a.audio:
            cmd += ["--audio", os.path.abspath(a.audio)]
        if a.dur:
            cmd += ["--dur", str(a.dur)]
        p = subprocess.run(cmd)
        if p.returncode == 0:
            return 0
        print("Headless browser render unavailable; use VideoHub or open the interactive Studio Preview (`index.html`).", file=sys.stderr)
        return p.returncode
    print("Node.js not found; open film/index.html in browser or VideoHub to render.", file=sys.stderr)
    return 1


def cmd_selftest(a):
    """End-to-end self-test verifying forensic measure, audio mastering, visual compose,
    skill compilation, and 18-metric self-compare on a real video file."""
    repo_root = os.path.abspath(os.path.join(HERE, "..", ".."))
    sample = a.video
    if not sample:
        for cand in (
            os.path.join(repo_root, "assets", "footage", "archive-kenburns-interview-60s.mp4"),
            os.path.join(repo_root, "assets", "footage", "mixkit-44043-podcast-man-720.mp4"),
            os.path.join(repo_root, "assets", "footage", "pexels-8048256-man-talking-16x9.mp4"),
        ):
            if os.path.isfile(cand):
                sample = cand
                break
    if not sample or not os.path.isfile(sample):
        sys.exit("Selftest needs a sample MP4 (pass --video <path>).")

    out_root = a.out or tempfile.mkdtemp(prefix="styleclone_selftest_")
    os.makedirs(out_root, exist_ok=True)
    print(f"=== StyleClone v3 Selftest ===\nSample: {sample}\nOutput: {out_root}")

    # 1. Forensic measure (12 dimensions + 4-tier sheets)
    f_dir = os.path.join(out_root, "forensics")
    dna = fe.measure(sample, f_dir, creator="Selftest Creator", speech=False, sound=True, make_sheets=True)
    assert dna["schema"] == fe.SCHEMA, "Canonical schema mismatch"
    assert dna["originality_policy"] == "style-only"
    assert os.path.isfile(os.path.join(f_dir, "style-dna.json"))
    assert os.path.isfile(os.path.join(f_dir, "evidence.md"))
    assert os.path.isfile(os.path.join(f_dir, "sheets", "index.json"))

    # 2. Sample storyboard exercising multiple scene types + real SFX + captions
    sb = {
        "duration": 9.0,
        "sfx": [
            {"time": 0.0, "type": "boom", "gain": 0.75},
            {"time": 3.0, "type": "whoosh", "gain": 0.8},
            {"time": 3.2, "type": "pop", "gain": 0.7},
            {"time": 6.0, "type": "click", "gain": 0.7},
        ],
        "drops": [{"start": 5.7, "end": 6.0}],
        "scenes": [
            {
                "start": 0.0, "end": 3.0, "type": "kinetic_title",
                "kicker": "STYLECLONE V3", "title": "Clone Any Video Style",
                "subtitle": "Measured DNA + Broadcast HTML5 Stage",
                "caption": "Every frame is a pure function of time.",
                "accent_words": ["pure", "time"],
            },
            {
                "start": 3.0, "end": 6.0, "type": "split_compare",
                "title": "v2 PIL vs. v3 StyleClone",
                "left_title": "v2 Cloner", "left_items": ["Hardcoded NotoSans", "Sine-wave beeps"],
                "right_title": "v3 Studio", "right_items": ["Bundled OFL Fonts", "Real SFX + LUFS Master"],
                "transition": "whip_left",
                "caption": "Now with polarity-aware cards and smooth easing.",
            },
            {
                "start": 6.0, "end": 9.0, "type": "talking_head",
                "video_path": sample, "placement": "punch_in", "zoom": 1.12,
                "lower_third": {"title": "Selftest Preview", "subtitle": "16:9 & 9:16 Ready"},
                "transition": "zoom_punch",
                "caption": "Verified across 18 objective forensic metrics.",
            },
        ],
    }
    sb_path = os.path.join(out_root, "storyboard.json")
    json.dump(sb, open(sb_path, "w"), indent=2)

    # 3. Studio Audio mix & two-pass EBU R128 mastering
    mix_wav = os.path.join(out_root, "mix.wav")
    mix_rep = os.path.join(out_root, "mix-report.md")
    audio_res = ae.mix_audio(os.path.join(f_dir, "style-dna.json"), sb_path, mix_wav, mix_rep)
    assert os.path.isfile(mix_wav) and os.path.getsize(mix_wav) > 44000
    assert audio_res["sfx_count"] == 4

    # 4. Compose VideoHub / Studio HTML5 film
    film_dir = os.path.join(out_root, "film")
    ce.compose_film(os.path.join(f_dir, "style-dna.json"), sb_path, film_dir, aspect="16:9", mix_audio=mix_wav)
    for req in ("index.html", "engine.js", "design.js", "storyboard.js"):
        assert os.path.isfile(os.path.join(film_dir, req)), f"Missing {req}"

    # 5. Compile downloadable style-only creator skill ZIP
    skill_out = os.path.join(out_root, "compiled-skill")
    cs_ns = argparse.Namespace(run_dir=f_dir, creator="Selftest Creator", out=skill_out)
    fe.cmd_compile_skill(cs_ns)
    assert os.path.isfile(os.path.join(skill_out, "selftest-creator-video-style.zip"))

    # 6. 18-metric Compare self-check (original vs itself must score ~100/100 PASS)
    cmp_out = os.path.join(out_root, "compare-self")
    cmp_ns = argparse.Namespace(original=f_dir, rebuild=sample, out=cmp_out, whisper_model=None, lang="en", no_speech=True)
    fe.cmd_compare(cmp_ns)
    cmp_j = json.load(open(os.path.join(cmp_out, "compare.json")))
    assert cmp_j["fidelity_score"] >= 95.0 and cmp_j["verdict"] == "PASS", f"Unexpected self-compare: {cmp_j}"

    print(f"\nSELFTEST PASSED! (Self-compare Fidelity Score: {cmp_j['fidelity_score']}/100, output: {out_root})")
    return 0


def main():
    ap = argparse.ArgumentParser(description="StyleClone v3 Unified Master CLI")
    s = ap.add_subparsers(dest="cmd", required=True)

    d = s.add_parser("doctor", help="Check system tools and fallbacks")
    d.add_argument("--get-model", action="store_true")
    d.add_argument("--model-name", default="ggml-small.en.bin")

    g = s.add_parser("get", help="Download a reference video via yt-dlp")
    g.add_argument("url")
    g.add_argument("--out", required=True)
    g.add_argument("--section")

    m = s.add_parser("measure", help="Forensically measure 1 reference video")
    m.add_argument("video")
    m.add_argument("--out", required=True)
    m.add_argument("--name")
    m.add_argument("--whisper-model")
    m.add_argument("--lang", default="en")
    m.add_argument("--no-speech", action="store_true")
    m.add_argument("--no-sound", action="store_true")
    m.add_argument("--no-sheets", action="store_true")

    b = s.add_parser("batch", help="Measure & aggregate 1-10 creator videos")
    b.add_argument("videos", nargs="+")
    b.add_argument("--out", required=True)
    b.add_argument("--name")
    b.add_argument("--whisper-model")
    b.add_argument("--lang", default="en")
    b.add_argument("--no-speech", action="store_true")
    b.add_argument("--no-sound", action="store_true")
    b.add_argument("--no-sheets", action="store_true")

    au = s.add_parser("audio", help="Mix real SFX + sidechain ducking + 2-pass EBU R128 master")
    au.add_argument("--style", required=True)
    au.add_argument("--storyboard", required=True)
    au.add_argument("--out", required=True)
    au.add_argument("--report")
    au.add_argument("--sfx-dir", action="append")

    co = s.add_parser("compose", help="Compile VideoHub/Studio HTML5/Canvas film")
    co.add_argument("--style", required=True)
    co.add_argument("--storyboard", required=True)
    co.add_argument("--out", required=True)
    co.add_argument("--aspect", choices=["16:9", "9:16"])
    co.add_argument("--audio")

    rn = s.add_parser("render", help="Render compiled HTML5 film to MP4 via headless Chromium")
    rn.add_argument("--film", required=True)
    rn.add_argument("--out", required=True)
    rn.add_argument("--audio")
    rn.add_argument("--aspect", choices=["16:9", "9:16"], default="16:9")
    rn.add_argument("--fps", type=int, default=30)
    rn.add_argument("--dur", type=float)

    cp = s.add_parser("compare", help="18-metric Style Fidelity Audit against original")
    cp.add_argument("original")
    cp.add_argument("rebuild")
    cp.add_argument("--out", required=True)
    cp.add_argument("--whisper-model")
    cp.add_argument("--lang", default="en")
    cp.add_argument("--no-speech", action="store_true")

    cs = s.add_parser("compile-skill", help="Package style-only downloadable creator skill ZIP")
    cs.add_argument("run_dir")
    cs.add_argument("--creator", required=True)
    cs.add_argument("--out", required=True)

    st = s.add_parser("selftest", help="Run full end-to-end pipeline self-test")
    st.add_argument("--video", help="Optional sample MP4 path")
    st.add_argument("--out", help="Optional output directory (keeps artifacts)")

    a = ap.parse_args()
    if a.cmd == "doctor":
        sys.exit(fe.cmd_doctor(a))
    elif a.cmd == "get":
        sys.exit(fe.cmd_get(a))
    elif a.cmd == "measure":
        fe.measure(a.video, a.out, creator=a.name, model=a.whisper_model, lang=a.lang, speech=not a.no_speech, sound=not a.no_sound, make_sheets=not a.no_sheets)
    elif a.cmd == "batch":
        sys.exit(fe.cmd_batch(a))
    elif a.cmd == "audio":
        ae.mix_audio(a.style, a.storyboard, a.out, a.report, a.sfx_dir)
    elif a.cmd == "compose":
        ce.compose_film(a.style, a.storyboard, a.out, a.aspect, a.audio)
    elif a.cmd == "render":
        sys.exit(cmd_render(a))
    elif a.cmd == "compare":
        sys.exit(fe.cmd_compare(a))
    elif a.cmd == "compile-skill":
        sys.exit(fe.cmd_compile_skill(a))
    elif a.cmd == "selftest":
        sys.exit(cmd_selftest(a))


if __name__ == "__main__":
    main()
