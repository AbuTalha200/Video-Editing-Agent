# THE ANTWERP DIAMOND HEIST · Clay Atlas

A 2:08 documentary explainer in 16:9 (the February 2003 Antwerp diamond-centre vault heist — the School of Turin).
It's the faceless-videos skill's `clay-atlas` style, following the author's own sheet ("The Vanishing" +
`Own style sheet's/CORRECTED SPEC.txt`). The 16 stills and the map are AI images the author made in an image tool
(prompts in `stills/PROMPTS.md`). Every movement, graphic, caption, voice and sound is local code, no paid APIs.
The full guide is `SKILL/styles/clay-atlas/STYLE.md` (SKILL = the skill folder, usually ~/.claude/skills/faceless-videos).

Run inside this folder:
- Preview: `python3 -m http.server 8170` → http://127.0.0.1:8170/?shot=boxes
- Check: `node tools/capture.mjs check` · contact sheet: `node tools/capture.mjs scenes review/all.jpg all 3 0.2`
- Sound: `node tools/capture.mjs cues data/cues.json && SKILL/scripts/py tools/mix.py .`
- Video (~15–25 min): `node tools/capture.mjs video renders/antwerp-heist_16x9.mp4 0 -1 4 --audio`
- New stills' depth maps (optional install `setup.sh --depth`): `SKILL/scripts/py SKILL/scripts/depth.py stills`
- Map: `SKILL/scripts/py tools/map_antwerp.py` (then `clean_map.py` if the AI labels leak through)
- New narration: edit `script.json` → `SKILL/scripts/py SKILL/scripts/voice.py .` → `SKILL/scripts/py SKILL/scripts/words.py .`

The story the video tells (status checked Nov 2026): beneath an office tower in Antwerp's one-square-mile diamond
district sits a vault with ten layers of security and a dial with 100,000,000 possible settings. From 2001 Leonardo
Notarbartolo rented an upstairs office — which came with a safe deposit box — and spent 18 months studying the vault,
hiding a camera inside, for his crew, the School of Turin. On the weekend of Feb 15–17, 2003, with the district closed
for Shabbat, they taped and sprayed the sensors and emptied 123 of the 160 boxes — roughly $100M in diamonds —
without firing a shot or triggering an alarm. On the way out they dumped one bag of trash by the E19 motorway; the
landowner, tired of garbage, tipped police; the bag held envelopes from the Diamond Centre, a receipt in
Notarbartolo's name and, reportedly, a half-eaten sandwich. He was arrested within days; three crew got five years,
he got ten. The diamonds were never found.
