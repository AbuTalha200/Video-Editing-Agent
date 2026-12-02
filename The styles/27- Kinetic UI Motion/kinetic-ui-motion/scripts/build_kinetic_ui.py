#!/usr/bin/env python3
"""Builder CLI for Kinetic UI Motion (Skill #27).

Compiles any `plan.json` into a self-contained VideoHub/Studio film directory
(16:9, 9:16, or 1:1) and optionally mixes tactile UI SFX + -14.2 LUFS mastering
via `tools/style_cloner/audio_engine.py`.
"""

import argparse
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL_ROOT = os.path.abspath(os.path.join(HERE, ".."))
REPO_ROOT = os.path.abspath(os.path.join(SKILL_ROOT, "..", "..", ".."))
CLONER_DIR = os.path.join(REPO_ROOT, "tools", "style_cloner")
if CLONER_DIR not in sys.path:
    sys.path.insert(0, CLONER_DIR)


def build(plan_path: str, out_dir: str, audio_out: str = None, aspect: str = None):
    plan = json.load(open(plan_path))
    if aspect:
        plan["aspect"] = aspect
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(os.path.join(out_dir, "fonts"), exist_ok=True)
    os.makedirs(os.path.join(out_dir, "media"), exist_ok=True)

    shutil.copy2(os.path.join(SKILL_ROOT, "runtime", "stage.html"), os.path.join(out_dir, "index.html"))
    shutil.copy2(os.path.join(SKILL_ROOT, "runtime", "kinetic_ui_engine.js"), os.path.join(out_dir, "kinetic_ui_engine.js"))
    for fn in os.listdir(os.path.join(SKILL_ROOT, "fonts")):
        if fn.endswith((".woff2", ".ttf")):
            shutil.copy2(os.path.join(SKILL_ROOT, "fonts", fn), os.path.join(out_dir, "fonts", fn))

    if audio_out:
        import audio_engine as ae
        dna_path = os.path.join(SKILL_ROOT, "reference", "style-dna.json")
        rep = os.path.splitext(audio_out)[0] + "-report.md"
        ae.mix_audio(dna_path, plan_path, audio_out, rep)
        dst_a = os.path.join(out_dir, "media", os.path.basename(audio_out))
        shutil.copy2(audio_out, dst_a)
        plan["mix_audio"] = f"./media/{os.path.basename(audio_out)}"

    open(os.path.join(out_dir, "plan.js"), "w").write("window.VH_PLAN = " + json.dumps(plan, indent=2) + ";\n")
    print(f"Built Kinetic UI Motion film -> {out_dir} (theme={plan.get('theme', 'swiss_light')}, aspect={plan.get('aspect', '16:9')})")


def main():
    ap = argparse.ArgumentParser(description="Build Kinetic UI Motion film")
    ap.add_argument("--plan", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--audio-out")
    ap.add_argument("--aspect", choices=["16:9", "9:16", "1:1"])
    a = ap.parse_args()
    build(a.plan, a.out, a.audio_out, a.aspect)


if __name__ == "__main__":
    main()
