---
name: documentary-film
description: Makes a short documentary film entirely in code, on the user's own computer. One continuous camera move over one real map (Natural Earth data), real archive photographs dropped as prints where the story happens, typeset documents whose key line gets circled in red on the narrator's word, a free local narrator (Kokoro) or ElevenLabs, synthesized sound, rendered to MP4. Use when someone asks for a documentary-style film or explainer about a real event, a "history in 90 seconds" video, an archive or map-based story, or says "make a documentary about X" or "make a film like The Road West".
---

# Documentary film

One story, one map, one camera that never cuts. Everything on screen is real: the map comes from Natural Earth, every photograph from an archive with its rights, every number from a source. You write the code for the picture; the person keeps three decisions: the story, the beat table, and the final look.

Default length: **15 to 90 seconds, 3 to 22 narration lines.** A line takes about a minute of building. Say so if they ask for ten minutes.

`films/the-road-west/` is a complete 90-second film (22 lines, 9 archive prints, 3 documents): read its `film/film.js` when you need an example of anything. Do not edit it.

## Before anything

```bash
bash setup.sh --check
```

If it fails, run `bash setup.sh --voice --align` (about 850 MB the first time, all inside this folder except Chrome, which goes into the user's cache).

## Step 1: references (ask, then wait)

Ask for the story and, if they have one, a film whose look they like. Read `films/the-road-west/BEAT_TABLE.md` to show them the shape.

## Step 2: the story, with sources (stop here and show them)

```bash
python3 tools/new_film.py first-flight
```

Write `films/<name>/STORY.md`: the turn in one sentence, then one row per line with the fact and a primary source (an archive's page, the law itself, the report). A fact without a source is cut. Then write `script.json`: short lines, numbers and years written as words ("nineteen twenty-seven"), one idea per line. Show them the story and wait for "yes".

## Step 3: the voice

```bash
python3 tools/voice.py first-flight                       # Kokoro: free, local, a little less natural
python3 tools/voice.py first-flight --engine elevenlabs   # their own key in ELEVENLABS_API_KEY: never in a file
```

Kokoro voices: am_michael (default), am_adam, bm_george, af_heart, bf_emma. ElevenLabs' free plan is non-commercial and needs attribution: tell them before they publish.

## Step 4: the word clock

```bash
python3 tools/align.py first-flight
```

Do not skip it. Voice engines report word times that can be off by more than half a second, and every print, circle and sound lands on these times. The aligner measures them on the audio.

## Step 5: the real material (stop here and ask)

For every line, list what will be on screen and where it comes from: the photograph (archive, date, rights), the document (the exact printed words), the place (lon, lat). Download the photographs into `films/<name>/assets/` and fill `assets/SOURCES.md`. Rules: public domain, CC0 or CC BY only; no share-alike (CC BY-SA) and no non-commercial (NC) pictures on a channel that earns money; never a generated image presented as an archive. If no real picture exists for a beat, say so and ask: a document or the map can carry it.

Then write `map.json`: the box (west, south, east, north) a little wider than the story, and every place's lon, lat.

```bash
python3 tools/world.py first-flight
```

## Step 6: the beat table and the questions (stop here and show them)

Write `beats.json`: every moment as a word ("l2:pilot" is the moment the word starts, "l3:hours>" when it ends, "l1:$+0.5" half a second after the line). Then:

```bash
python3 tools/events.py first-flight
python3 tools/beat_table.py first-flight
```

Show them `BEAT_TABLE.md`: one row per line with the one hero on screen. Ask what they want changed before you build. One hero per line; everything else dims. Every phrase on screen once.

## Step 7: build the film

Write `films/<name>/film/film.js` with `engine/documentary.js` (the template shows every piece: year, print, name tag, arc, document, red circle, stamp, end card, camera). The camera rules that make it feel like a film:
- one continuous move: keys `[t, x, y, distance, tilt, yaw]`, each tied to an event, never a raw second;
- close on what is speaking (distance 1.2 to 2 for a print or a line of text), wide and high to travel (distance 6 to 16);
- never a dead stop and never a whip: the check in step 8 measures both.

Look at stills after every change:

```bash
bash tools/snap.sh first-flight 2,5,8,12
```

Read the PNGs it prints. Fix the three worst things, then look again.

## Step 8: check every beat and the camera

```bash
bash tools/snap.sh first-flight --probe     # reads the camera and the sound cues from the page
python3 tools/camcheck.py first-flight      # dead stops, whips, sudden changes of speed
```

Fix any key it flags (spread the keys around a whip, add a slow drift to a hold), probe again.

## Step 9: sound

```bash
python3 tools/sound.py first-flight                          # a quiet synthesized drone under it
python3 tools/sound.py first-flight --music their_track.mp3  # or a track they have the licence for
```

Every effect is synthesized from the picture's own cues: paper when a print lands, a pen while ink draws, a key per typed letter, ticks while a number counts, a boom under each year, a whoosh on each fast camera move. Mastered to −16 LUFS as heard, true peak under −1 dBTP.

## Step 10: render (stop here and show them)

```bash
bash tools/render.sh first-flight --draft    # 4 motion-blur samples: a quick full look
bash tools/render.sh first-flight            # the film: films/<name>/out/<name>.mp4, 1920×1080, 30 fps
python3 tools/stills.py first-flight         # one still per beat, in out/beats/
```

A 15-second film renders in a few minutes on a laptop; 90 seconds, about 15 to 20 minutes. Only one render runs at a time (`tools/renderlock.sh`). Show them the film and the beat stills.

## What makes these look good

- Real pictures only, credited on the end card. A placeholder reads as a first draft.
- The red ink is the narrator's finger: circle the exact words he says, as he says them, and nothing else.
- Darken what isn't the hero (the engine does it inside each print's `hero` windows) so the eye always knows where to look.
- Look at your own frames before you show anything. Most of the quality comes from that loop.
