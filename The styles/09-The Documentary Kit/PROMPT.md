# The prompt

Paste it into Claude Code with the documentary-film skill installed (README.md, step 2), fill the [brackets], and answer its questions at the three stops: the story, the beat table, the final film. It also works without the skill: Claude will then build the engine from scratch, which takes far longer and looks rougher.

## The prompt

```text
Make me a [60]-second documentary film about [THE STORY: who did what, where, when, and why it matters today].

The look: one continuous camera move over one real map of [THE REGION], no cuts. A dark map, real archive
photographs dropped onto the map where the story happens, typeset documents whose key line gets circled in red
on the exact word the narrator says, the year in wide-spaced serif type whenever time jumps, place names in small
mono type, a red line for the journey.

Work like this, and stop where I say:
1. Find the facts first, from primary sources (archives, the law itself, the official report). List every fact with
   its link. Cut anything you can't source.
2. Write the narration: short lines, one idea each, years and numbers written as words. Show me the story and the
   sources, and wait for my yes.
3. Voice it with [Kokoro, free and local] [or: ElevenLabs, with my key from the ELEVENLABS_API_KEY environment variable].
4. Measure when each word is actually spoken, on the audio. Don't trust the voice engine's timestamps.
5. Find a real picture for every line: public domain, CC0 or CC BY only, each with its source and rights. No AI images,
   no share-alike, no non-commercial. If a line has no real picture, tell me and carry it with a document or the map.
6. Write the beat table: one row per line, its time, the ONE hero on screen, the words on screen. Show it to me and
   ask what to change before you build.
7. Build it. Tie every moment and every camera key to a word, never to a raw second. Close on what is speaking,
   wide and high to travel.
8. Before you show me anything, look at a still of every beat and measure the camera: no dead stops, no whips.
9. Make the sound from the picture's own moments (paper landing, pen, stamp, typing, a boom under each year), keep
   every word at least 10 dB above the music and effects, master to -16 LUFS, and render 1920x1080 at 30 fps.
Show me the film and the stills of every beat.
```

## The prompt, filled in: The Road West

This is the brief behind the 90-second film in the video.

```text
Make me a 90-second documentary film about the road west: in 1896 Gottlieb Daimler builds the first truck and
nobody in Germany buys it; in 1919 the U.S. Army sends 79 vehicles from Washington to San Francisco to see if it can
be done, and it takes 62 days; a young officer on that convoy, Dwight Eisenhower, signs the Interstate into law in
1956; today trucks carry most of America's freight and the same drive takes about two days.

The look: one continuous camera move over one real map of Europe, the Atlantic and the United States, no cuts.
[…the rest of the prompt as above, unchanged…]
Voice it with ElevenLabs, with my key from the ELEVENLABS_API_KEY environment variable.
```

What it produced: 22 lines, 9 archive photographs (Library of Congress, National Archives, the Eisenhower Library, Tekniska museet), 3 typeset documents (Daimler's 1897 flyer, the Army's report, Public Law 627), 155 sound effects (146 synthesized in code; 9 whooshes, rumbles and a riser came from a licensed sound library that can't be shared, so they are not in this pack: the skill's `tools/sound.py` makes its whooshes in code instead), and the track "Vastness" by Andrew Ev from Mixkit (not included: get it free at https://mixkit.co/free-stock-music/ under https://mixkit.co/license/). The beat table is in BEAT-TABLE.md. A 17-second film made from a fresh copy of the skill, with the free local voice, is in `proof/` (README.md says how it was made).

## Round two: the notes that fix a first version

The first version will not be the one. These are the real notes that turned The Road West's first draft into the final, in the plain words that work as prompts:

1. "The map over Germany is empty and dark. Start higher, over the North Sea, and draw the rivers."
2. "The portrait is cut off at the top. When a print is the hero, keep it whole in the frame."
3. "The verse wraps onto two lines and the circle spans both. Put every circled phrase on its own line."
4. "The 79 counter is off the edge of the frame. Put numbers on the print, inside the frame."
5. "The camera stops dead at the end and whips at 59 seconds. Keep every hold drifting, and spread the keys of a long move."
6. "The President's photo lands after he says 'President'. Measure the word times on the audio, not from the voice engine."
7. "The town names pile on top of each other. Place each one where it clears the line and the others, and drop the ones that don't fit."
8. "The boom covers the word 'Interstate'. Keep every word at least 10 dB above the music and effects."

Number 6 is the one the video had no time for. The voice engine's own word times put "President." half a second late, inside the silence after the word, and every print, circle and sound built on them landed late with it. The skill's `tools/align.py` measures the words on the audio itself.
