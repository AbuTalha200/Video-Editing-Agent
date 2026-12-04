# StyleClone v3 — Universal Video Style Reverse-Engineering & Cloning Engine

Complete 12-dimension forensic analyzer, studio audio/SFX/LUFS engine, pure-function-of-`t` HTML5/Canvas VideoHub renderer (16:9 + 9:16), and 18-metric closed-loop QA auditor.

## Quick Commands

```bash
# 1. Check environment (zero mandatory pip dependencies; ffmpeg only)
python3 tools/style_cloner/cloner.py doctor

# 2. Reverse-engineer 1 video (or 2–10 videos via `batch`)
python3 tools/style_cloner/cloner.py measure ref.mp4 --out runs/creator --name "Creator"
python3 tools/style_cloner/cloner.py batch ref1.mp4 ref2.mp4 --out runs/creator --name "Creator"

# 3. Mix real SFX + calibrated sidechain ducking + 2-pass EBU R128 master
python3 tools/style_cloner/cloner.py audio --style runs/creator/style-dna.json --storyboard storyboard.json --out audio/mix.wav --report audio/mix-report.md

# 4. Compile interactive Studio Preview & VideoHub-compatible film (16:9 or 9:16)
python3 tools/style_cloner/cloner.py compose --style runs/creator/style-dna.json --storyboard storyboard.json --out film/ --audio audio/mix.wav --aspect 16:9

# 5. Render MP4 via headless Chromium (only after user approval)
python3 tools/style_cloner/cloner.py render --film film/ --out final.mp4 --audio audio/mix.wav --aspect 16:9

# 6. Run 18-metric Style Fidelity Audit (0–100 score)
python3 tools/style_cloner/cloner.py compare runs/creator final.mp4 --out audit/

# 7. Package downloadable style-only creator skill ZIP + SKILL.md
python3 tools/style_cloner/cloner.py compile-skill runs/creator --creator "Creator" --out dist/

# 8. End-to-end automated self-test
python3 tools/style_cloner/cloner.py selftest
```

## How the single agent uses it (`SKILL.md`)

One agent runs these commands itself — there are no sub-agents:

| Agent phase | Command | What it gives |
|---|---|---|
| Style gate, Route B (reverse study) | `measure` / `batch` | 12-dimension measurement + 4-tier visual inspection sheets |
| Style gate, Route B (packaging) | `compile-skill` | reusable `The styles/<slug>/skill.md` + style-dna.json + OFL fonts (style-only, no reference footage) |
| Scene breakout | `compose` (optional) | HTML5/Canvas stage reference when studying a layout |
| SFX gate | `audio` | real repo SFX indexing + studio synth fallback + sidechain ducking + 2-pass EBU R128 mastering |
| After render (optional QA) | `compare` | 18-metric Style Fidelity Score (0–100) vs the reference |
