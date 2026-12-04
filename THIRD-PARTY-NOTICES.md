# Third-party notices

This repo vendors six upstream tools/skills under `tools/`. Their licences apply to the vendored files only; the
rest of this repo keeps its own terms. Upstream code is never modified except for the repo-integration notes in
each skill's `README.md` (Earshot, RealSFX and Moodreel keep their upstream README as `README.upstream.md` /
`LICENSE.upstream`).

## Agent-Reach — `tools/agent-reach/`

- **Upstream:** https://github.com/Panniantong/Agent-Reach — Neo Reid, MIT License, v1.6.1 (branch `main`, fetched 2026-12-04)
- **Vendored:** the full source checkout (`agent_reach/` package incl. its `skill/` docs, `docs/`, `scripts/`,
  `tests/`, `pyproject.toml`, `LICENSE`, `README.md`); only `.github/` CI config was dropped.
- **Use:** read-only internet references while the agent designs scenes (`agent-reach web search`,
  `youtube search`, `read`, …). Install with `pip install ./tools/agent-reach`, then `agent-reach setup`.
- **Not vendored:** the channel tools it installs on demand (yt-dlp is a declared dependency; browser channels
  use a dedicated local browser). It never posts, and never logs in for the user.

## Earshot — `tools/earshot/`

- **Upstream:** https://github.com/Leonxlnx/earshot — Leon Lin, MIT License, v1.0.0 (commit `7a7f7c5`)
- **Vendored:** `skills/earshot/SKILL.md` → `tools/earshot/SKILL.md` (verbatim), `LICENSE` → `LICENSE.upstream`
- **Not vendored:** the Python package itself (922-design catalogue, `.npz` data, numpy/scipy/soundfile/soxr/numba).
  Install it as a dependency: `pip install "earshot @ git+https://github.com/Leonxlnx/earshot"`
  (the PyPI name `earshot` belongs to another project). Sounds Earshot renders are free for any use, commercial
  included, without credit (per upstream README). Learned designs derive from public-domain recordings, credited
  per-sound upstream.

## RealSFX — `tools/real-sfx/`

- **Upstream:** https://github.com/Clipwing/skills — `skills/real-sfx` (commit `edbefcb`, Alexander Korbanov / Clipwing)
- **Vendored:** `SKILL.md`, `README.md` (as `README.upstream.md`), `config.example.json`, `references/`, `scripts/`,
  `tests/`, `evals/`, `vendor/package.json`
- **Not vendored:** `vendor/node_modules/uisfx` (regenerate with `python scripts/setup.py init --uisfx`) and
  `config.json` (holds user library paths; git-ignored here)
- **Licences (per upstream README):** scripts MIT; bundled uisfx code MIT, sounds CC0. The upstream repo publishes
  no top-level LICENSE file — if you redistribute the skill, confirm the grant with Clipwing first. Your own sound
  libraries keep their own licences; the skill only reads them.

## Reanimate — `tools/reanimate/`

- **Upstream:** https://github.com/NiazMorshed2007/reanimate — Niaz Morshed, MIT License (commit `3f7a55a`)
- **Vendored:** `skills/reanimate/` → `tools/reanimate/` (`SKILL.md`, `references/`, `scripts/`, `LICENSE`)
- **Not vendored:** `site/` (upstream demo website). Script deps (`playwright`, `ffmpeg-static`, `pixelmatch`,
  `pngjs`) install via `bash tools/reanimate/scripts/setup.sh` (Bun required).
- Examples recreate parts of third-party sites as a study of the technique; all trademarks belong to their owners.
  Only clone what you may use.

## Moodreel — `tools/moodreel/`

- **Upstream:** https://github.com/gnipbao/moodreel — gnipbao, MIT License, v0.1.0 pre-alpha (commit `1105a68`)
- **Vendored:** the Python package `moodreel/`, `kit/`, `styles/` (59 built-in styles), `render/`,
  `skills/moodreel/` (the skill and its references), `pyproject.toml`, `package.json`, `LICENSE`, `NOTICE`
- **Not vendored:** upstream's `docs/` (31 MB), `packs/` (16 MB), `examples/` (1.1 MB), `bench/`, `tests/`,
  `uv.lock`, the Chinese README. Run `npm ci` inside `tools/moodreel/` if you need `render/render.mjs`.
- **Third-party in Moodreel:** three (`styles/LICENSE-lemo-opuscar`, `kit/3dcv/LICENSE`) — MIT. Some built-in
  styles were imported from [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) (MIT, Copyright (c) 2026
  LemoLab); each carries that provenance in its `STYLE.md` header. Fonts named in styles are OFL; media used by
  examples upstream is separately licensed and is not vendored here.
- Moodreel renders pages with Puppeteer/Chrome; it does not bundle fonts or media from references. Styles are
  grammar (palette logic, motion, composition rules), not the reference's content.

## Motion-pack transitions — `tools/motion-pack/transitions/`

- **Upstream:** https://github.com/ANVEAI/motion-pack — ANVE (Anveshana Futurecorp Pvt Ltd), MIT License
  (see `LICENSE.upstream`)
- **Vendored:** `transitions/` — `lib/` (registry, GLSL shaders, DOM back-ends, three.js pass, xfade map),
  `catalog.json`, `aliases.json`, `README.md`, `tests/`, `tools/`, `examples/`, `demo.html`
- **Not vendored:** `renders/` (29 MB of demo MP4s and contact sheets), plus the rest of motion-pack
  (sfx, music, cuts, templates, blender) — only the transitions module is used here
- **Scale:** 50 named transitions, 49 visual (26 exact DOM back-ends, 23 WebGL + DOM approximation),
  58 ffmpeg xfade modes, 146 aliases
- **Licence note from upstream:** all GLSL and JS is theirs; gl-transitions.com (MIT) was read for
  vocabulary but nothing is vendored from it. No media files are used by the module.
- The pack's own `sfx/` ids are referenced by each transition's `sfx` field; those sounds are not
  vendored, so treat them as names to fulfil with Earshot/RealSFX rather than paths that exist here.
