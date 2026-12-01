# THE CART — the coded caption & animation system

The brief was "animation and captions through coding". This is how that is built, why each number is what it is, and
where to change it. It is implemented in `src/gfx-captions.js` and driven by `src/shots.js`. No caption is typed into
an image; every word comes from `data/words.json` (Whisper word timings on the Kokoro voice).

> Accent colour = **antique gold `#D4AF50`** (the code constant is still called `C.amber`); body text and plates =
> **ivory `#E9E4D2`** on ink `#171310`. That is the "The Vanishing" sheet, and it is why every number in this film is
gold and nothing else is.

---

## 1 · One principle

> **One moving text object per frame.**

Everything else on screen — the date, the chip, the label boxes, the numbers — is **fixed** or **held**. Only the
narration ribbon moves. That single rule is what separates a documentary lower-third from the "everything is animated
and nothing is readable" look that most generated shorts have.

Consequence: if a shot wants to say something with motion, it says it with a **number** (counter), a **rail**
(minutes), or a **card** (log, badge) — not with another floating caption.

---

## 2 · Geometry

```
┌──────────────────────────────────────────────────────────────────┐ 1920
│  96                                          1824                │
│   ┌ A chip ─ 660…1260, y40…112 ┐                                  │
│   B note 96,76                                                    │
│                                                                   │
│                          ┌──────────────┐                         │
│                          │ C label box  │  centred on subject     │
│                          └──────────────┘                         │
│  y788 ┌ D stamp ──────────────┐                                   │
│       │ FEBRUARY 9            │                                   │
│       │ 6:04 p.m. | MERIDIAN  │                                   │
│  y900 └───────────────────────┘                                   │
│  y918 ┌ E ribbon ─────────────────────┐                           │
│       │▌EVERY WINDOW GOES DARK        │                           │
│  y988 └────────────────────────────────┘                          │
│                                                  96 px safe      │
└──────────────────────────────────────────────────────────────────┘ 1080
```

- `X = 96`, ribbon `top = H − 162 = 918`, `height = 70`, `padding = 26`.
- Max ribbon width `min(text + 52, 1728)` px. At 44 px Inter 700 that is roughly 38 characters, so a 24-character
  chunk always fits with room to spare.
- The ribbon and the stamp share the same left edge. They are **one column**, never two.
- Label boxes are free-floating but are pushed to the subject by `project()`, which uses the depth map — so a label
  stays welded to the thing it names while the camera moves.

---

## 3 · Chunking (the algorithm)

```js
// src/gfx-captions.js — buildCaps()
for each sentence:
  words = every word whose [s,e] falls inside the sentence window
  accumulate words into a chunk until it would exceed
        3 words  OR  24 characters
  then break
```

Why those numbers:

| rule | reason |
|---|---|
| **≤ 3 words** | at 44 px the eye takes in about three words in one fixation. Four forces a re-read. |
| **≤ 24 characters** | keeps the chunk under ~900 px so the plate never exceeds half the frame width — the frame stays a picture, not a subtitle file. |
| **break at sentence** | a chunk never spans a full stop. The voice takes a breath; so does the plate. |
| **one line only** | two-line captions jump vertically and pull the eye off the image. Everything fits on one line or the chunk shrinks. |
| **chunks are computed, not written** | change the script and the captions re-flow automatically. There is no SRT to fall out of sync. |

---

## 4 · Timing

Word timings arrive as `{ w, s, e }` (word, start, end) from Whisper forced alignment.

| event | time | animation |
|---|---|---|
| chunk enters | `chunk.s − 0.04` → `+0.20` | `eo` ease-out · y +16 px → 0 · alpha 0 → 1 |
| live word highlight | `word.s − 0.02` → `+0.10` | colour → antique gold `#E4C674` · 3 px underline wipes 0 → full width |
| past word | `word.e + 0.06` | colour → clay at 96 % |
| future word | — | clay at 74 % |
| chunk exits | `sentence.end + 0.10` → `+0.32` | alpha 1 → 0, no movement |

Notes:

- The chunk enters **40 ms before** its first word, because perception lags audio by ~80 ms. Entering on the word
  makes the caption feel late.
- The highlight is a *wipe*, not a pop, so the eye tracks it left-to-right like reading.
- Past and future words are both clay, separated only by opacity (96 / 74). Never use a third colour — a "karaoke"
  three-colour caption looks like a children's app.
- No exit motion. A caption that slides out draws attention to itself at the exact moment attention should be on the
  next shot.

---

## 5 · Legibility (the unglamorous part)

| decision | value | why |
|---|---|---|
| plate | `rgba(20,17,14,0.79)` | 79 % over the brightest still keeps white at ≥ 4.5:1 contrast |
| plate radius | 4 px | 0 reads cheap, 12 reads app |
| hairline border | `rgba(233,228,210,0.10)`, 1.5 px | separates the plate from dark plates without a visible line |
| **no drop shadow on text** | — | shadows on captions blur on phone screens and are the #1 amateur tell |
| gold tick | 3 × 44 px on the left edge | the only saturated element in the lower third (antique gold `#D4AF50`) |
| size | 44 px at 1080p | ≈ 30 px at 720p, ≈ 13 px on a 6-inch phone at arm's length — the floor for comfortable reading |
| tracking | 0.5 px | 0 makes Inter 700 feel cramped at 44 px |

Caption-safe rule of thumb used here: **if you can't read it at 25 % scale on a phone, it is too small or too long.**

---

## 6 · Data-graphic motion

Numbers are the film's second language, so they get their own grammar:

| element | enter | behaviour |
|---|---|---|
| `counter` | plate 0.30 s, then the number rolls | `eio` over the whole span; starts at the previous shot's value so a number is continuous across a cut |
| `minutesRail` | rail draws 0.40 s, window fills `eio` | ticks are 1 px at 18 % — they are texture, not information |
| `logCard` | card 0.32 s rise 14 px | rows appear as a block; the VOID stamp is the only thing that scales |
| `roundTimer` | arc draws `eio` | a ghost arc marks the *correct* value so the overshoot reads without a label |
| `titleCard` | 0.70 s | amber rule wipes in over 0.60 s after the title has landed |

Rules:
- A number never counts **backwards** unless it is the point (14.2 → 61.8 counts up; that *is* the point).
- A counter's easing is `eio` so it decelerates into its final value — the last 0.3 s is where the eye reads it.
- Nothing bounces, overshoots, springs, or pulses. Springs belong to a different style.

---

## 7 · Code map

| function | file | what it draws |
|---|---|---|
| `narrationRibbon(x, t)` | `gfx-captions.js` | the caption plate, chunks, live-word highlight |
| `counter(x,t,t0,t1,from,to,opt)` | `gfx-captions.js` | 14.2 → 61.8, and the 0→11 minute count |
| `minutesRail(...)` | `gfx-captions.js` | the eleven-minute track |
| `logCard(...)` | `gfx-captions.js` | dock log, badge card, VOID stamp |
| `roundTimer(...)` | `gfx-captions.js` | 11 → 22 minute ring |
| `titleCard(...)` | `gfx-captions.js` | the end card |
| `frameMarks(...)` | `gfx-captions.js` | corner L-marks on graphic shots |
| `noteLine(...)` | `gfx-captions.js` | small tracked caps ("A FICTIONAL ACCOUNT") |
| `dateStamp / labelBox / timeChip / pin / dust / glint` | `gfx.js` | the Clay Atlas primitives |
| `buildShots()` | `shots.js` | which shot, which still, which camera, which graphic, which cue |

---

## 8 · Tuning knobs (in one place each)

| want | change |
|---|---|
| bigger captions | `narrationRibbon(..., { size: 48 })` in `shots.js`, or the default `FS` in `gfx-captions.js` |
| shorter chunks | `cur.length >= 3` and `len > 24` in `buildCaps()` |
| slower caption entrance | `k(t, ch.s - 0.04, ch.s + 0.20)` → widen the second value |
| no underline | delete the `if (live)` underline block |
| captions off entirely | do not call `narrationRibbon` in any shot (it is called per shot, not globally) |
| a different highlight colour | `#E4C674` in `narrationRibbon` |

---

## 9 · What not to do (the list I check against)

- ❌ word-by-word "one word at a time" captions in the middle of the frame — it fights the label boxes
- ❌ two colours of highlight (said + unsaid + current) — use opacity, not hue
- ❌ captions with shadows, strokes, or gradients
- ❌ captions that overlap the date stamp or the chip
- ❌ a label that repeats the spoken sentence
- ❌ more than one animated object per frame
- ❌ linear eases, bounces, springs, or overshoot
- ❌ any text below 22 px at 1080p
- ❌ a red accent twice in one sequence
- ❌ captions that appear *after* the word is heard
