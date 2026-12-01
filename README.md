# Video Editor Agent

A multi-agent video editing and motion-graphics system for **Google Antigravity**, built from the director-pack idea but split into focused agents with explicit handoffs, approval gates, and a disk-based state contract.

## What it does

Turns simple words into a finished video:

1. Asks for a style (create new / reverse-engineer / pick existing) only when you didn't specify one.
2. Cuts dead space, filler words, and repeated lines; produces a script with motion/3D placement annotations.
3. Creative Director writes a per-scene direction brief (what each graphic must explain + how it should look). You approve.
4. Asset Hunter searches free sources for references and saves links + licenses.
5. Motion Designer builds **3 variants per scene**; you pick per scene in a live web preview.
6. Music Agent shortlists 5 tracks; you pick one.
7. SFX + Audio Mixer adds effects, ducks music, masters levels.
8. Caption Agent generates editable captions.
9. Optional Reviewer checks QA/accessibility.
10. Render only when you say so (VideoHub, Windows; ffmpeg fallback).

## Agents

| Agent | Folder | Purpose |
|---|---|---|
| Orchestrator | `agents/orchestrator` | Entry point, gates, state, routing |
| Style Agent | `agents/style-agent` | Create a style or reverse-engineer a reference |
| Editor | `agents/editor` | Cut dead space/fillers/repeats, transcript, annotations |
| Creative Director | `agents/creative-director` | Scene selection + direction briefs + brand |
| Asset Hunter | `agents/asset-hunter` | Free-source reference hunting + licenses |
| Motion Designer | `agents/motion-designer` | 3 variants per scene + live preview |
| Builder | `agents/builder` | Assemble final composition |
| Music Agent | `agents/music-agent` | 5-track shortlist + ducking |
| SFX + Mixer | `agents/sfx-mixer` | Sound effects + audio master |
| Caption Agent | `agents/caption-agent` | SRT/VTT, styling, safe zones |
| TTS Agent (optional) | `agents/tts-agent` | Generate narration when allowed |
| Reviewer (optional) | `agents/reviewer` | QA/accessibility critique |

## Shared contracts

- `shared/handoff-contract.md` — folder layout + what each agent reads/writes
- `shared/state-template.md` — `STATE.md` schema
- `shared/decision-rules.md` — how to resolve ambiguity
- `shared/qa-rubric.md` — cheap vs queue checks
- `shared/brand-guardian.md` — brand consistency rules
- `shared/licensing.md` — free-source + attribution rules
- `shared/fallback-style.md` — default navy/orange style
- `shared/editor-contract.md` — VideoHub film contract
- `shared/renderer-fallback.md` — ffmpeg fallback path

## Quick start

See `INSTALL.md`. In short: copy the `agents/` and `shared/` folders into your Antigravity skills location, then say **"director, check my tools"**.

## Golden rules

1. Never render until the user says so.
2. Ask only what is genuinely open, in one message.
3. The user decides style, looks, music, final fixes. You recommend.
4. Frames are pure functions of `t`.
5. Never touch user-owned data; never delete without approval.
6. Say what you could not do.
7. Keep `STATE.md` current.
8. Reply in the user's language.
