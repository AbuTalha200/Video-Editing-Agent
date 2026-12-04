# Earshot — sound effects for coding agents

**Upstream:** [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) (MIT, v1.0.0, commit `7a7f7c5`)
**Skill file:** `SKILL.md` in this folder (vendored verbatim from upstream `skills/earshot/SKILL.md`)
**Tool:** a Python package — **not vendored** (81 MB of `.npz` data + numpy/scipy deps). Install it:

```bash
pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
# optional: listening models + MCP server (20 tools)
pip install "earshot[listen,mcp] @ git+https://github.com/Leonxlnx/earshot"
earshot doctor
```

> The name `earshot` on PyPI belongs to another project — always install from GitHub.

## What it does

Ask in plain words, Earshot renders a new take from a catalogue of **922 designs** (384 families): UI sounds, foley, ambience beds, game sounds, drums, film/motion effects, plus a bank of **252 code-made film SFX** (`earshot sfx`). CPU-only, no audio model, no network at render time. Every sound it renders is yours to use, commercial included.

## How this repo uses it

- The video editor agent (`SKILL.md`, Phase 5 — SFX) prefers Earshot when no user library fits.
- `tools/earshot_bridge.py` is the stdlib-only wrapper (mirrors `engine/py/engine_bridge.py`):

```bash
python3 tools/earshot_bridge.py doctor
python3 tools/earshot_bridge.py make "a soft whoosh" -o sfx/whoosh.wav
python3 tools/earshot_bridge.py sounds whoosh
```

- `tools/style_cloner/audio_engine.py` keeps its own procedural fallback, so the repo still works with Earshot uninstalled.

## Earshot vs RealSFX

| | Earshot (`tools/earshot`) | RealSFX (`tools/real-sfx`) |
|---|---|---|
| Sound source | **Synthesized in code** from learned models | **Real recordings** from your library |
| Needs a library? | No | Yes (yours; ships 78 CC0 UI cues) |
| Best for | Missing sounds, UI/motion SFX, no library handy | Films that must sound recorded, not generated |

See `THIRD-PARTY-NOTICES.md` for licences.
