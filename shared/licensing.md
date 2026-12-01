# Licensing

Free assets only for now. Every downloaded asset must have a record.

## Record format

Add a row to `scenes/scene-NN/assets/refs.md`:

| File | Source URL | Author | License | Attribution required | Downloaded |
|---|---|---|---|---|---|
| ref-01.jpg | https://... | name | CC0 / CC BY / Pexels / Unsplash / Pixabay | yes/no | 2026-11-30 |

## Allowed sources (examples)
- Unsplash, Pexels, Pixabay (photos/video)
- Freesound (audio, check per-file license)
- Mixkit (music/SFX, check terms)
- LottieFiles / Rive (check per-file license)
- Openverse, Wikimedia Commons (check license)
- Google Fonts (OFL)

## Rules
- Prefer CC0 / public domain / explicit free-commercial licenses.
- CC BY requires attribution: include it in the credits and `refs.md`.
- Do not download from sites whose terms forbid it.
- Do not use paid stock, watermarked previews, or unclear licenses.
- If an asset's license is unclear, do not use it; find another or synthesize.
- Build blocks if any used asset lacks a license record.

## Credits
Generate `render/credits.md` listing every attributed asset. The Builder adds credits to the description or end card when required.
