# Make a documentary film in code

The prompt and the whole setup from the video: a Claude Code skill that makes a short documentary on your own computer. One camera move over one real map, real archive photographs landing where the story happens, typeset documents with the key line circled in red on the narrator's word, a narrator, sound, and an MP4 at the end. It includes a free voice that runs on your computer, so you can skip ElevenLabs completely.

## What's inside

- `documentary-film/` — the skill (also as `documentary-film-skill.zip`). Two worked films inside: The Road West (the 90-second film from the video; its narration was made on ElevenLabs' free plan, so the audio isn't shared: `films/the-road-west/audio/vo/README.md` says how to voice it locally) and The First Flight (a 17-second film made with the free local voice).
- `PROMPT.md` — the prompt in one copyable block, the filled-in version behind The Road West, and "round two": the plain-words notes that fixed its first draft.
- `BEAT-TABLE.md` — the empty beat table and The Road West's real one.
- `ARCHIVES.md` — where to find real photographs and documents for free, and how to read their rights.
- `proof/` — The First Flight, made with this skill from a fresh copy: the film, its beat table, a still of every beat.

## The 10-minute start

1. You need a Mac or a Linux computer with Claude Code, Node.js 20 or newer, Python 3.10 or newer and ffmpeg. On a Mac: `brew install node python@3.12 ffmpeg`.
2. Unzip `documentary-film-skill.zip` into the skills folder of Claude Code, so that this file exists: `~/.claude/skills/documentary-film/SKILL.md`.
3. Install what it needs, once. In a terminal:

```bash
cd ~/.claude/skills/documentary-film && bash setup.sh --voice --align
```

4. That downloads about 850 MB into that folder (the renderer, the free Kokoro voice, the word clock) plus a headless Chrome into your user cache. On a fast connection it took 3 minutes; plan for 10.
5. See it work before you make anything: `bash tools/snap.sh the-road-west 12,45,64` prints three stills of the example film in a minute or two.
6. Open Claude Code in any folder, paste the prompt from `PROMPT.md` with your story in the brackets, and answer its questions. It stops three times: after the story, after the beat table, and with the finished film.

## Point it at your own story

1. Pick a story with a journey or a place in it: the map is the stage. "The first flight from New York to Paris" works; "the history of jazz" needs a place to stand on first.
2. Give Claude the facts you know and let it find primary sources. Check the story it shows you: every number in it is something the narrator will say.
3. At the beat table, look for lines without a real picture. Answer with a document, a map moment or a cut; never with a generated image.
4. Review the stills it shows you of every beat. The notes that work are plain: "the name is cut off", "the circle lands late", "too fast here". `PROMPT.md` has the eight notes that fixed The Road West.

## How the proof was made

`proof/first-flight.mp4` is The First Flight (Lindbergh, New York to Paris, May 1927), made on an Apple-silicon Mac from a fresh copy of the skill with nothing installed beforehand. These are the exact steps, in the skill's folder:

1. `bash setup.sh --voice --align` (3 minutes).
2. `python3 tools/new_film.py first-flight`, then the story, script, map and beats written into `films/first-flight/` (they are in the skill: `documentary-film/films/first-flight/`).
3. One photograph, downloaded into `films/first-flight/assets/`: Library of Congress, LCCN 2016888583, public domain.
4. `python3 tools/voice.py first-flight` (Kokoro, on the computer), then `python3 tools/align.py first-flight` (it moved Kokoro's word times by up to 0.46 s).
5. `python3 tools/world.py first-flight`, `python3 tools/events.py first-flight` and `python3 tools/beat_table.py first-flight`.
6. `film/film.js` written from the template, then `bash tools/snap.sh first-flight 1.5,4.5,6.9,9.2,11.3,13` to look. The stills showed the name tag leaving the bottom of the frame, so it moved inside the print.
7. `bash tools/snap.sh first-flight --probe` and `python3 tools/camcheck.py first-flight`. It flagged one whip (207 % of the frame a second, as the camera left the photograph), so the rise started earlier; the second check passed.
8. `python3 tools/sound.py first-flight` (26 sounds, −16.1 LUFS) and `bash tools/render.sh first-flight` (538 frames, 136 seconds), then `python3 tools/stills.py first-flight`.

## Limits and costs

- **Free to run.** Everything renders on your computer. The only costs are your Claude usage and, if you choose it, an ElevenLabs plan.
- **Claude usage.** A 15-second film is a short session. A 90-second film with 22 lines is a long one: every line is code to write and look at.
- **Render time.** The 17-second test rendered in 136 seconds on an Apple-silicon Mac (8 motion-blur samples per frame). The 90-second film took about 14 minutes. Draft renders (`--draft`) take half that.
- **File size.** Film grain doesn't compress: a full-quality render is about 8 MB per second of film. `proof/first-flight.mp4` is a lighter copy for sharing.
- **The free voice** (Kokoro, Apache 2.0) sounds less natural than a paid one and can stumble on names: spell them the way they sound in the script. Pick a voice in `script.json` (am_michael, am_adam, bm_george, af_heart, bf_emma).
- **ElevenLabs** sounds better, with your own key in the `ELEVENLABS_API_KEY` environment variable (never in a file). Their free plan is for non-commercial use and needs the credit "elevenlabs.io"; subscribe before you voice a film for a channel that earns money. The Road West's narration in the example was made on a free plan: learn from it, don't republish it.
- **The word clock is English only** (wav2vec2-base-960h). Without it, every moment lands on the voice engine's guess.
- **Maps are country and region scale** (Natural Earth). A street-level story needs other map data.
- **The Claude app can't render it.** Use Claude Code on your computer; the web and desktop chat can read the skill but have no ffmpeg or Chrome to render with.
- Windows is untested: use WSL (Ubuntu) and follow the Linux steps.

## One thing the video had no time for

Measure the narrator's words on the audio. Voice engines report when each word is spoken, and those times can be wrong by more than half a second: in The Road West, the engine put "President." inside the silence after the word, so the President's photograph landed after he'd been named. The skill's `tools/align.py` aligns the script to the audio itself (a speech model listens for each letter) and fixes the times before anything is built. On The First Flight it moved Kokoro's word times by up to 0.46 seconds.

## Credits and licences

- The skill's code is ours: use it and change it, for your own films and for client work. `documentary-film/LICENSES.md` lists everything else: the fonts (SIL Open Font License), HyperFrames (Apache 2.0), Three.js (MIT), GSAP, Kokoro (Apache 2.0), the word clock model (Apache 2.0), Natural Earth (public domain).
- The Road West's photographs: Library of Congress, U.S. National Archives, the Eisenhower Presidential Library (public domain) and Tekniska museet (CC BY 2.0: credit it). Its sources list is `documentary-film/films/the-road-west/SOURCES.md`.
- The First Flight's photograph: Library of Congress (public domain).
