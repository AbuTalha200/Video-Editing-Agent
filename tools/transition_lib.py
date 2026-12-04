#!/usr/bin/env python3
"""transition_lib.py — 50 motion-pack transitions + 58 ffmpeg xfade modes, offline.

The engine has 9 hand-written transitions (`engine/src/Film.tsx`). This adds the
vocabulary from motion-pack (github.com/ANVEAI/motion-pack, MIT): 50 named
transitions with beat-timed defaults, *when to use / when to avoid* notes, paired
SFX, plus every built-in ffmpeg xfade mode as a ready-to-run filter string.

Zero third-party deps; reads the vendored `catalog.json` / `aliases.json` and
`lib/xfade.js` in `agents/motion-pack/transitions/`. No network, no ffmpeg
required for listing — only when you actually render.

Commands::

    python3 tools/transition_lib.py list                  # all 50, with timing
    python3 tools/transition_lib.py list --backend dom    # only DOM-capable
    python3 tools/transition_lib.py show whip             # full entry + advice
    python3 tools/transition_lib.py search "beat drop"    # by tag / reason / text
    python3 tools/transition_lib.py pick 128              # best transitions at 128 BPM
    python3 tools/transition_lib.py xfade --list          # the 58 xfade modes
    python3 tools/transition_lib.py xfade circleopen --duration 0.5 --offset 2.25
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TX = ROOT / "agents" / "motion-pack" / "transitions"
CATALOG = TX / "catalog.json"
ALIASES = TX / "aliases.json"
XFADE_JS = TX / "lib" / "xfade.js"

# Pack key -> nearest ffmpeg xfade mode (from motion-pack lib/xfade.js).
PACK_TO_XFADE = {
    "dissolve": "fade", "dip": "fadeblack", "lumaWipe": "wipeleft", "iris": "circleopen",
    "push": "slideleft", "whip": "slideleft", "swipeUp": "slideup", "zoomThrough": "zoomin",
    "radial": "radial", "hexagonalize": "pixelize", "linearBlur": "hblur", "squeeze": "squeezev",
    "windowSlice": "hlslice", "wind": "hlwind", "directionalWarp": "diagbr", "blurCross": "hblur",
    "flash": "fadewhite", "overexposure": "fadewhite", "doorway": "horzopen", "blinds": "hlslice",
    "crossWarp": "smoothleft",
}


def _load() -> dict:
    if not CATALOG.is_file():
        sys.exit(f"transition catalog missing: {CATALOG}\n"
                 "Re-vendor it: cp -r <motion-pack>/transitions agents/motion-pack/")
    return json.loads(CATALOG.read_text(encoding="utf-8"))


def _aliases() -> dict:
    if not ALIASES.is_file():
        return {}
    data = json.loads(ALIASES.read_text(encoding="utf-8"))
    # aliases.json maps alias -> pack id; invert for lookup
    out: dict[str, str] = {}
    for alias, target in (data.items() if isinstance(data, dict) else []):
        key = str(target).split("/")[-1]
        out[alias.lower()] = key
    return out


def transitions() -> dict:
    """The catalog stores transitions as a list; key them by `key`."""
    raw = _load().get("transitions", [])
    if isinstance(raw, dict):
        return raw
    return {e.get("key"): e for e in raw if e.get("key")}


def xfade_modes() -> list[str]:
    """Every built-in ffmpeg xfade mode, read from the vendored lib/xfade.js."""
    if not XFADE_JS.is_file():
        return []
    text = XFADE_JS.read_text(encoding="utf-8")
    m = re.search(r"export const XFADE = \{(.*?)\n\};", text, re.S)
    if not m:
        return []
    body = m.group(1)
    body = re.sub(r"/\*.*?\*/", "", body, flags=re.S)          # strip comments
    body = re.sub(r"'(?:[^'\\]|\\.)*'", "''", body)            # blank string literals
    body = re.sub(r"\b(?:const|let)\s+\w+\s*=\s*\(\)\s*=>.*", "", body)  # drop the helpers
    # A real mode is `name: { ... }` or `name: W(...)` / `name: P(...)` / `name: SL(...)`.
    # A param inside an object is `name: value` with no brace/call, so this
    # pattern skips it (that is how `vertical` stopped being counted as a mode).
    modes = re.findall(
        r"(?:^|[,{])\s*([A-Za-z][A-Za-z0-9_]*)\s*:\s*(?=\{|W\(|P\(|D\(|WI\(|SL\()",
        body,
    )
    if not modes:  # fallback for a rewritten file
        modes = re.findall(r"(?:^|[,{])\s*([A-Za-z][A-Za-z0-9_]*)\s*:\s*\{", body)
    return [x for x in dict.fromkeys(modes) if x not in ("custom", "params", "doc", "key")]


def resolve(name: str) -> str | None:
    """Accept a pack key, an alias, 'tx.kebab', or 'transitions/xfade-mode'."""
    tx = transitions()
    n = name.lower().strip()
    if n in tx:
        return n
    al = _aliases()
    if n in al and al[n] in tx:
        return al[n]
    for key, entry in tx.items():
        if entry.get("id", "").lower() == n:
            return key
    # kebab-case / spaces -> camelCase key
    camel = re.sub(r"[^a-z0-9]+(.)", lambda m: m.group(1).upper(), n)
    for key in tx:
        if key.lower() == camel.lower():
            return key
    return None


def frames_for(entry: dict, fps: int = 30) -> int:
    t = entry.get("timing") or {}
    per = (t.get("frames_on_beat") or {}).get(str(fps)) or t.get("frames_30fps") or 4
    return int(t.get(f"frames_{fps}fps") or per)


def cmd_list(args) -> int:
    tx = transitions()
    rows = []
    for key, e in tx.items():
        backends = ",".join(e.get("backends", []))
        if args.backend and args.backend not in e.get("backends", []):
            continue
        t = e.get("timing") or {}
        rows.append((key, e.get("name", key), backends,
                     t.get("ms", "?"), t.get("beats", "?"),
                     ",".join(e.get("tags", [])[:4])))
    rows.sort(key=lambda r: r[0].lower())
    w = max(len(r[0]) for r in rows) if rows else 10
    print(f"{len(rows)} transitions  (from agents/motion-pack, MIT)\n")
    print(f"{'key'.ljust(w)}  {'backends':<9} {'free':>6} {'beats':>6}  name")
    print(f"{'-'*w}  {'-'*9} {'-'*6} {'-'*6}  {'-'*40}")
    for key, name, backends, ms, beats, tags in rows:
        print(f"{key.ljust(w)}  {backends:<9} {str(ms)+'ms':>6} {str(beats):>6}  {name}")
    print("\nnext: show <key> for timing/SFX/advice, pick <bpm> for beat-synced choices")
    return 0


def cmd_show(args) -> int:
    key = resolve(args.name)
    if not key:
        print(f"unknown transition: {args.name}", file=sys.stderr)
        near = [k for k in transitions() if args.name.lower() in k.lower()][:6]
        if near:
            print("did you mean: " + ", ".join(near), file=sys.stderr)
        return 1
    e = transitions()[key]
    t = e.get("timing") or {}
    print(f"{key} — {e.get('name', '')}   [{e.get('id', '')}]")
    print(f"backends : {', '.join(e.get('backends', []))}")
    print(f"timing   : {t.get('ms', '?')} ms | {t.get('beats', '?')} beats | swap at {t.get('cut', '?')} of progress")
    print(f"frames   : " + ", ".join(f"{k}fps={v}" for k, v in (t.get("frames_on_beat") or {}).items())
          or f"frames: {t.get('frames_30fps', '?')} @30fps")
    if e.get("params"):
        print("params   :")
        for name, p in e["params"].items():
            print(f"  {name}: {p.get('type', '?')} = {p.get('default')!r}  — {p.get('doc', '')}")
    if e.get("use"):
        print(f"\nwhen to use   : {e['use']}")
    if e.get("avoid"):
        print(f"when to avoid : {e['avoid']}")
    if e.get("reasons"):
        print(f"reasons  : {', '.join(e['reasons'])}")
    if e.get("tags"):
        print(f"tags     : {', '.join(e['tags'])}")
    if e.get("sfx"):
        print("paired SFX:")
        for s in e["sfx"]:
            print(f"  {s.get('id')} @ {s.get('at')} +{s.get('offset_f', 0)}f, {s.get('gain_db', 0):+} dB"
                  + (f"  ({s['note']})" if s.get("note") else ""))
    mode = PACK_TO_XFADE.get(key)
    print(f"\nffmpeg   : " + (f"xfade transition={mode}" if mode
                              else "no direct xfade equivalent — render in the engine/GL"))
    print(f"engine   : from agents/motion-pack/transitions/lib — tx-dom (DOM), tx-gl (WebGL), tx-three (three.js)")
    return 0


def cmd_search(args) -> int:
    q = args.query.lower()
    hits = []
    for key, e in transitions().items():
        hay = " ".join([
            key, str(e.get("name", "")), " ".join(e.get("tags", [])),
            " ".join(e.get("reasons", [])), str(e.get("use", "")), str(e.get("avoid", "")),
        ]).lower()
        if all(term in hay for term in q.split()):
            hits.append((key, e.get("name", ""), e.get("timing", {}).get("ms", "?")))
    print(f"{len(hits)} match '{args.query}'")
    for key, name, ms in sorted(hits):
        print(f"  {key:<18} {str(ms)+'ms':>7}  {name}")
    return 0


def cmd_pick(args) -> int:
    """Transitions whose default beat length lands on whole frames at this BPM/fps."""
    bpm = float(args.bpm)
    beat_ms = 60000.0 / bpm
    rows = []
    for key, e in transitions().items():
        t = e.get("timing") or {}
        beats = t.get("beats")
        if not isinstance(beats, (int, float)):
            continue
        ms = beats * beat_ms
        frames = max(1, round(ms / 1000.0 * args.fps))
        # prefer transitions that are a clean fraction of a beat (transitions are
        # designed on the beat grid; anything landing < 40 ms off is drift)
        exact = abs(frames * 1000.0 / args.fps - ms) < 40
        rows.append((key, round(ms), frames, exact, e.get("name", "")))
    rows.sort(key=lambda r: (not r[3], r[1]))
    print(f"{bpm:g} BPM -> 1 beat = {beat_ms:.0f} ms | {args.fps} fps | "
          f"{sum(1 for r in rows if r[3])}/{len(rows)} land clean\n")
    print(f"{'key':<18} {'length':>7} {'frames':>7}  name")
    for key, ms, frames, exact, name in rows[:args.limit]:
        flag = "" if exact else "  ~"
        print(f"{key:<18} {str(ms)+'ms':>7} {frames:>7}  {name}{flag}")
    print("\n(~ = not a whole frame at this fps; the engine will round it)")
    return 0


def cmd_xfade(args) -> int:
    modes = xfade_modes()
    if args.list or not args.mode:
        print(f"{len(modes)} ffmpeg xfade modes\n")
        for i in range(0, len(modes), 4):
            print("  " + "".join(m.ljust(18) for m in modes[i:i + 4]).rstrip())
        print("\nusage: xfade <mode> [--duration 0.5] [--offset 2.25]")
        return 0
    # a pack key ('whip') or pack id ('tx.whip') maps to its nearest xfade mode
    requested = args.mode
    pack_key = resolve(requested)
    mode = PACK_TO_XFADE.get(pack_key or "") or resolve(requested) or requested
    mode = re.sub(r"^xfade-", "", str(mode))
    if mode in modes or mode == "custom":
        pass
    else:
        print(f"unknown xfade mode: {requested}", file=sys.stderr)
        near = [m for m in modes if str(requested).lower() in m][:8]
        if near:
            print("did you mean: " + ", ".join(near), file=sys.stderr)
        return 1
    expr = ""
    if mode == "custom":
        if not args.expr:
            print("custom mode needs --expr (see ffmpeg docs for xfade custom)", file=sys.stderr)
            return 1
        expr = f":expr='{args.expr}'"
    print(f"[0:v][1:v]xfade=transition={mode}:duration={args.duration:.4f}:"
          f"offset={args.offset:.4f}{expr}[v]")
    print("\nfull command (video only; add -map [a] after acrossfade for audio):")
    print(f'ffmpeg -i a.mp4 -i b.mp4 -filter_complex "<above>" -map "[v]" -c:v libx264 -crf 18 out.mp4')
    if args.bpm:
        beat = 60.0 / float(args.bpm)
        frames = round(args.duration * args.fps)
        print(f"\n@ {args.bpm} BPM: 1 beat = {beat*1000:.0f} ms; "
              f"{args.duration:.3f} s = {args.duration/beat:.2f} beats = {frames} frames @ {args.fps} fps")
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="motion-pack transitions + ffmpeg xfade, offline")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("list", help="all 50 transitions")
    p.add_argument("--backend", choices=["gl", "dom"], help="only ones with this backend")
    p.set_defaults(func=cmd_list)

    p = sub.add_parser("show", help="one transition: timing, params, SFX, advice")
    p.add_argument("name")
    p.set_defaults(func=cmd_show)

    p = sub.add_parser("search", help="search by tag, reason or text")
    p.add_argument("query")
    p.set_defaults(func=cmd_search)

    p = sub.add_parser("pick", help="beat-synced choices for a BPM")
    p.add_argument("bpm")
    p.add_argument("--fps", type=int, default=30)
    p.add_argument("--limit", type=int, default=20)
    p.set_defaults(func=cmd_pick)

    p = sub.add_parser("xfade", help="ffmpeg xfade modes / filter string")
    p.add_argument("mode", nargs="?")
    p.add_argument("--list", action="store_true")
    p.add_argument("--duration", type=float, default=0.5)
    p.add_argument("--offset", type=float, default=0.0)
    p.add_argument("--expr", help="custom expression (mode=custom)")
    p.add_argument("--bpm", type=float, help="show the length in beats")
    p.add_argument("--fps", type=int, default=30)
    p.set_defaults(func=cmd_xfade)

    args = ap.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
