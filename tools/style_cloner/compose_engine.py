#!/usr/bin/env python3
"""StyleClone v3 Visual Composition Compiler (compose_engine.py).

Compiles canonical `style-dna.json` + `storyboard.json` + optional mastered audio
into a self-contained, VideoHub-compatible HTML5/Canvas film folder (`index.html`,
`design.js`, `storyboard.js`, `engine.js`, bundled OFL `fonts/`, local `media/`).

Supports BOTH 16:9 (1920x1080) and 9:16 (1080x1920) from a single storyboard.
Zero third-party Python dependencies.
"""

import argparse
import json
import os
import shutil
import sys


def copy_media_if_local(src_path: str, media_dir: str, copied: dict) -> str:
    if not src_path or not isinstance(src_path, str):
        return src_path
    if src_path.startswith(("http://", "https://", "data:", "./")):
        return src_path
    abs_p = os.path.abspath(src_path)
    if not os.path.isfile(abs_p):
        return src_path
    if abs_p in copied:
        return copied[abs_p]
    base = os.path.basename(abs_p)
    dst = os.path.join(media_dir, base)
    idx = 1
    while os.path.exists(dst) and os.path.abspath(dst) != abs_p:
        stem, ext = os.path.splitext(base)
        dst = os.path.join(media_dir, f"{stem}_{idx}{ext}")
        idx += 1
    shutil.copy2(abs_p, dst)
    rel = f"./media/{os.path.basename(dst)}"
    copied[abs_p] = rel
    return rel


def build_design_tokens(dna: dict, aspect: str, mix_rel: str = None) -> dict:
    col = dna.get("colour") or {}
    tokens = col.get("tokens") or {
        "polarity": col.get("polarity", "dark"),
        "background": col.get("background", "#0B0F1A"),
        "bg_alt": "#131B2E",
        "card_bg": "#162036",
        "card_border": "rgba(255,255,255,0.14)",
        "text_primary": "#F8FAFC",
        "text_muted": "#94A3B8",
        "accent_primary": col.get("primary_accent", "#38BDF8"),
        "accent_secondary": col.get("secondary_accent", "#10B981"),
        "shadow": "rgba(0,0,0,0.45)",
    }
    mot = dna.get("motion") or {}
    pace = dna.get("pacing") or {}
    snd = dna.get("sound") or {}
    loud = snd.get("loudness") or {}
    sfx = dna.get("sfx") or {}
    return {
        "schema": dna.get("schema", "styleclone/3.0"),
        "creator": dna.get("creator", "Cloned Style"),
        "aspect": aspect or (dna.get("canvas") or {}).get("aspect", "16:9"),
        "fps": (dna.get("canvas") or {}).get("fps", 30),
        "surface_style": col.get("surface_style", "dark_studio"),
        "tokens": tokens,
        "grading": dna.get("grading") or {"protect_skin_tones": True, "vignette": "subtle", "grain": "subtle"},
        "motion": {
            "easing": mot.get("recommended_easing", "expoOut"),
            "smoothness_index": mot.get("smoothness_index"),
            "camera_class": mot.get("camera_class"),
        },
        "typography": dna.get("typography") or {"primary_font": "PlusJakartaSans", "uppercase_titles": False},
        "captions": dna.get("captions") or {"archetype": "word_pop_bounce", "zone_y_pct": 80},
        "fonts": {
            "primary": "'PlusJakartaSans', system-ui, sans-serif",
            "display": "'BarlowCondensed', 'PlusJakartaSans', sans-serif",
            "accent": "'KaushanScript', 'CaveatBrush', cursive",
            "hand": "'CaveatBrush', 'PatrickHand', cursive",
        },
        "metrics": {
            "cuts_per_min": pace.get("cuts_per_min"),
            "shot_median_s": pace.get("shot_median_s"),
            "smoothness_index": mot.get("smoothness_index"),
            "camera_class": mot.get("camera_class"),
            "lufs": loud.get("lufs"),
            "sfx_profile": sfx.get("profile"),
        },
        "mix_audio": mix_rel,
    }


def compose_film(style_path: str, storyboard_path: str, out_dir: str, aspect: str = None, mix_audio: str = None):
    dna = json.load(open(style_path)) if style_path and os.path.exists(style_path) else {}
    sb = json.load(open(storyboard_path))

    os.makedirs(out_dir, exist_ok=True)
    fonts_dir = os.path.join(out_dir, "fonts")
    media_dir = os.path.join(out_dir, "media")
    os.makedirs(fonts_dir, exist_ok=True)
    os.makedirs(media_dir, exist_ok=True)

    here = os.path.dirname(os.path.abspath(__file__))
    rt_dir = os.path.join(here, "runtime")
    shutil.copy2(os.path.join(rt_dir, "stage.html"), os.path.join(out_dir, "index.html"))
    shutil.copy2(os.path.join(rt_dir, "engine.js"), os.path.join(out_dir, "engine.js"))

    # Bundle licensed OFL .woff2 fonts from repo (Auditor fix B2: zero hardcoded OS font paths)
    repo_root = os.path.abspath(os.path.join(here, "..", ".."))
    font_sources = [
        os.path.join(here, "..", "fonts"),
        os.path.join(repo_root, "The styles", "24- Graphite", "graphite", "template", "comp", "assets", "fonts"),
        os.path.join(repo_root, "The styles", "20- Paper cut", "papercut", "skill", "papercut", "assets", "fonts"),
    ]
    bundled_fonts = []
    for fdir in font_sources:
        if os.path.isdir(fdir):
            for fn in sorted(os.listdir(fdir)):
                if fn.endswith((".woff2", ".ttf")):
                    dst = os.path.join(fonts_dir, fn)
                    if not os.path.exists(dst):
                        shutil.copy2(os.path.join(fdir, fn), dst)
                        bundled_fonts.append(fn)

    # Localize referenced media into ./media/ so preview works over HTTP without path leaks
    copied = {}
    sb_out = json.loads(json.dumps(sb))
    for s in sb_out.get("scenes", []):
        for key in ("video_path", "talking_head_overlay", "image_path"):
            if s.get(key):
                s[key] = copy_media_if_local(s[key], media_dir, copied)

    mix_rel = copy_media_if_local(mix_audio, media_dir, copied) if mix_audio else None
    resolved_aspect = aspect or (dna.get("canvas") or {}).get("aspect") or "16:9"
    design = build_design_tokens(dna, resolved_aspect, mix_rel)

    open(os.path.join(out_dir, "design.js"), "w").write(
        "window.VH_DESIGN = " + json.dumps(design, indent=2) + ";\n"
    )
    open(os.path.join(out_dir, "storyboard.js"), "w").write(
        "window.VH_STORYBOARD = " + json.dumps(sb_out, indent=2) + ";\n"
    )

    print(
        f"Composed VideoHub/Studio film -> {out_dir} "
        f"(aspect={resolved_aspect}, scenes={len(sb_out.get('scenes', []))}, fonts={len(bundled_fonts)}, media={len(copied)})"
    )
    return out_dir


def main():
    ap = argparse.ArgumentParser(description="StyleClone v3 Visual Composition Compiler")
    ap.add_argument("--style", required=True, help="Path to style-dna.json")
    ap.add_argument("--storyboard", required=True, help="Path to storyboard.json")
    ap.add_argument("--out", required=True, help="Output film directory")
    ap.add_argument("--aspect", choices=["16:9", "9:16"], help="Override aspect ratio")
    ap.add_argument("--audio", help="Optional mastered mix.wav path for live preview playback")
    a = ap.parse_args()
    compose_film(a.style, a.storyboard, a.out, a.aspect, a.audio)


if __name__ == "__main__":
    main()
