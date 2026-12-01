# THE CART — the edit specification

Everything in this file is the build order for one 16:9 film: **13 clay stills, 18 shots (16 with a plate, 2 pure
graphics), 18 narration lines, 1 coded caption system, ~1:22 total.**

Two ways to use it:

- **As code (default, recommended).** The spec is already implemented in `src/shots.js` + `src/gfx-captions.js`.
  Every timing here is anchored to a *word* in `data/words.json`, so the film is frame-accurate without you touching a
  timeline. `node tools/capture.mjs video …` renders it.
- **As a hand-edit sheet.** The same numbers work in Premiere / Resolve / CapCut. §2 is the rulebook, §3 is the
  shot-by-shot sheet, §4 is the export, §6 maps it onto NLE tracks.

Timecodes below are `≈` — they are what the voice actually produces at Kokoro `am_michael` @ 1.04. The code ignores
them and re-derives everything from the audio, so if you change the voice, the film still lands.

---

## 1 · What is being made

| | |
|---|---|
| Title | **THE CART** |
| Kind | fictional investigative short (labelled as fiction on screen) |
| Style | Clay Atlas × **The Vanishing** (`Own style sheet's/4.jpeg`): faceless matte clay figures, deep navy world, burgundy cloth, antique gold for value, ivory for documents |
| Format | 1920 × 1080 · 16:9 · 30 fps · H.264 High · yuv420p · BT.709 |
| Length | ≈ 1:18 narration + 3.6 s title hold = **≈ 1:22** |
| Voice | Kokoro `am_michael` @ 1.04, dry, no music under the first word |
| Music | procedural D-minor drone + pad, 84 bpm felt pulse, sparse piano |
| Language of the frame | English, uppercase for labels, numerals for evidence |
| Stills | 13, already generated (mapped in `SETUP.sh`) |

The film has **one idea per shot**. If a shot needs two ideas, it is two shots.

---

## 2 · Global rules (these are what make it look expensive)

### 2.1 Frame and safe areas

```
1920 × 1080
title-safe     96 px all round          (nothing readable outside this)
action-safe    any camera move may cross it; text may not
```

Six fixed zones. **Nothing ever enters another zone's rectangle.**

| zone | rect (x, y, w, h) | holds |
|---|---|---|
| **A · chip** | 660, 40, 600, 72 | `timeChip` — date/time keyed fact, top-centre |
| **B · note** | 96, 76, 520, 40 | one tracked caps line ("A FICTIONAL ACCOUNT") |
| **C · subject label** | free, centred on the subject | `labelBox`, max 2 lines, never within 120 px of an edge |
| **D · stamp rail** | 96, 788, 620, 112 | `dateStamp` — big date + small "time \| place" |
| **E · ribbon** | 96, 918, ≤ 900, 70 | narration captions (the only moving text) |
| **F · corner marks** | 74 px inset | graphic shots only |

D + E are one left-aligned column — the "**L-Block**". The stamp is *fixed*; only the ribbon changes. That single
alignment line down the left edge is the cheapest, most reliable way to make a documentary look designed.

### 2.2 The L-Block (lower third)

```
y 788 ┌──────────────────────────────┐   dateStamp plate, rgba(22,17,14,0.62)
      │ FEBRUARY 9                   │   Inter 900 · 58 px · white
      │ 6:04 p.m.  |  MERIDIAN BANK  │   Inter 600 · 22 px · tracking 2 px · 86 % white
y 900 └──────────────────────────────┘
y 918 ┌──────────────────────────────┐   ribbon plate, rgba(26,21,18,0.78)
      │▌ONE WINDOW STAYS LIT         │   Inter 700 · 44 px
y 988 └──────────────────────────────┘
```
- The 3 × 44 px **amber tick** on the plate's left edge = "this is the voice speaking now".
- Nothing is centred in the L-Block. Nothing else may live between y 780 and y 1010 on the left half.

### 2.3 Type

| role | font | size | tracking | colour |
|---|---|---|---|---|
| date / big number | Inter 900 | 58 / 150–210 | 1–2 px | `#E6DFD3` |
| counter suffix, caption | Inter 700 | 22–26 | 8–10 px | 62 % clay |
| label box | Inter 700 | 24–30 | 2 px | `#FFFFFF` |
| chip | Inter 700 | 17 | 2 px | `#FFFFFF` |
| caption ribbon | Inter 700 | 44 | 0.5 px | `#E6DFD3`, live word `#F0A15F` |
| document / quote | Playfair 400 | 76 | 0 | `#E6DFD3` |
| log card rows | JetBrains Mono 400 / Inter 700 | 22 / 24 | 1 px | 50 % / full clay |

Never more than **three type sizes** in one frame. Never mix a serif and the mono in the same zone.

### 2.4 Colour and grade

The stills already carry the look; the code adds only four things, in this order:

1. **Vignette** — radial, transparent at 35 % of frame height, `rgba(20,10,5,0.55)` at the corners. Never stronger.
2. **Grain** — 5 % overlay, 512 px tiles, re-seeded every frame (moving grain; a frozen grain pattern reads as noise).
3. **Black lift** — the fade uses pure black only at true black moments; mid-shots keep the umber floor at ~4 %.
4. **No LUT, no teal-orange, no sharpening.** Saturation is left at 1.0 except where a shot asks for less.

**Palette (from the style sheet, exact hexes):**

| role | hex | rule |
|---|---|---|
| deep navy | `#1B2440` | the world — walls, night, graphic-card backgrounds |
| burgundy | `#5C3030` | cloth, drapery, warm shadow accents |
| antique gold | `#D4AF50` | **value and focus only** — numbers, the live caption word, the rule under the title |
| ivory | `#E9E4D2` | documents, paper props, all type |
| slate grey | `#66717C` | steel, distant glass, secondary surfaces |
| target red | `#B3352A` | the trail — pins, the VOID stamp. **Once per sequence, never two shots in a row** |

Graphic fills run `#22304C` → `#0A0E18` (navy), never umber. If gold appears on something that is not a number, a
value or the active word, it is wrong; if red appears twice in a row, one of them is wrong.

> **Naming:** the code keeps the shared engine's constant name `C.amber` for the accent. In this style it resolves to
> **antique gold `#D4AF50`**. Wherever this document says "amber", read "antique gold".

### 2.5 Camera grammar

- Every camera move eases **in-out** (`sine`, or 4-point cubic for a blunt move). A linear move is a bug.
- Scale goes **1.05 → 1.26** across a 4–6 s shot. Faster feels like a slideshow.
- `dolly` ≤ **0.15**, `parallax` ≤ **0.02**. Above that, a thin foreground edge (a lamp post, a door frame) tears.
- Push **into** the subject, never slide across it. A push-in on a face-less head reads as attention; a pan reads as
  a Ken Burns preset.
- One shot may move on **one axis only**. S02 pushes on `cy`; S10 lifts on `y`; S11 pulls on `s`.
- Graphic shots do not move. They cut in on a word and are held.

### 2.6 Cut grammar

- **Hard cut** 0.12 s *before* the sentence begins, so the picture is already there when the voice lands.
- Six **cross-dissolves only** (`xin: 0.28–0.30`): S02 (into the window), S05 (into the rule), S08 (into the
  method), S16, S17, S18. A dissolve is punctuation; six in a minute is a rhythm, twelve is a slideshow.
- No whip, no zoom-blur, no glitch, no shutter. This style earns its cuts by *not* decorating them.
- Shot lengths in this cut: 2.2 s (S07) to 7.6 s (S18). The two shortest shots are the two punchlines.

### 2.7 Caption grammar (see `CAPTION_SYSTEM.md` for the full rules)

- Chunks of **≤ 3 words / ≤ 24 characters**. One line, never two.
- Enter: 0.20 s ease-out, 16 px rise, alpha 0 → 1. Exit: 0.22 s fade at the end of the sentence.
- Past words: 96 % clay. Future words: 74 % clay. Live word: `#F0A15F` + a 3 px underline that wipes left→right in
  0.10 s.
- The ribbon **never** repeats a label. If the label says `4,000 DEPOSIT BOXES` the ribbon is not saying "four
  thousand" in the same frame — the narration is, the plate is not.

### 2.8 Audio

| element | level | note |
|---|---|---|
| voice | mix master, −19 dBFS RMS | dry, no reverb on the voice |
| score | −13 dB under voice, ducked 42 % while speaking | D drone + pad; pulse starts at S06 |
| FX | −12 dB | everything low-passed; no hat, tick, click, beep or riser |
| master | RMS −19 dBFS, peak ≤ −1 dBFS | HPF 30 Hz, gentle 6 kHz roll-off |

Sound is **felt, not heard**: the cart is a 240 Hz rumble, the weights are a 74→36 Hz thud, the clock is a two-second
low pulse, never a tick. On a phone speaker, a tick is noise; a thud is tension.

Cue map lives at the bottom of `src/shots.js` and is exported to `data/cues.json`.

### 2.9 Export

```bash
# master (the one you keep)
node tools/capture.mjs video renders/the-cart_16x9.mp4 0 -1 4 --audio
ffmpeg -i renders/the-cart_16x9.mp4 -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p \
       -profile:v high -level 4.2 -c:a aac -b:a 320k -movflags +faststart renders/the-cart_master.mp4

# share copy (under ~35 MB, same look)
ffmpeg -i renders/the-cart_master.mp4 -c:v libx264 -crf 20 -preset slow -tune film \
       -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart renders/the-cart_share.mp4
```
Do not add `-tune grain` here (that flag is for the Stickman style). Do not rescale to 1080p from a 720p draft.

---

## 3 · The shot sheet

`PLATE` = the still in `stills/`. `GRAPHIC` = code-only. Times are `≈`.

### S01 · 0:00.0 — 0:04.9 · the city, the last staff leave
- **PLATE** `01_city` — corner bank at dusk, crowd of tiny faceless figures, one lit window above the door.
- **CAMERA** `s 1.05 → 1.19`, `x −0.010 → +0.012`, `y +0.008 → −0.004`. A slow lateral drift, no dolly.
- **GRAPHIC** `noteLine` "A FICTIONAL ACCOUNT" at 96, 96, enters 0.20 s. `dateStamp` "FEBRUARY 9" /
  "6:04 p.m.  |  MERIDIAN BANK" from 0.55 s.
- **TRANSITION** in from black 0.7 s.
- **SOUND** `city` (cold air, distant traffic) 0 → 5.3 s. Nothing else. The first word must be the only thing in the
  air.
- **WHY** the fiction label sits at the top-left, small, before any claim is made. Legal, and it costs nothing.

### S02 · 0:04.9 — 0:09.5 · one window
- **PLATE** `01_city`, re-framed hard into the window.
- **CAMERA** `s 1.22 → 1.44`, centre `(0.50, 0.46)`, `d 0 → 0.09`. Pure push.
- **GRAPHIC** red `pin` on the window at +0.35 s, then `labelBox` ["ONE WINDOW", "STILL LIT"] 150 px above it,
  landing on the word **except**. Leader-free — the pin is the connection.
- **TRANSITION** 0.28 s cross-dissolve from S01 (`xin`). Because we stay in the same place, a dissolve is honest;
  a cut would read as a new location.
- **SOUND** `pin` (soft mallet, −) at +0.30 s.
- **WHY** this is the first suspicion in the film and it is made with a dot, not a sentence.

### S03 · 0:09.5 — 0:14.2 · the round begins
- **PLATE** `03_corridor` — ceremonial guard walking toward the circular vault door, lamp chain above.
- **CAMERA** `s 1.08 → 1.24`, `y −0.006 → +0.012`, `d 0.02 → 0.13`. Dolly down the corridor.
- **GRAPHIC** `timeChip` at 0.25 s: "18:00 · SECURITY ROUND" / "VAULT LEVEL −2", top-centre (zone A).
  `labelBox` "THE VAULT" with a leader + dot to the door at `(0.235, 0.60)`, landing on the word **vault**.
- **SOUND** `room` starts and runs until S07; `steps` (six measured boot falls, 0.62 s apart) under the walk.
- **WHY** one chip gives time, place and job. The label gives the object. The frame gives nothing else to read.

### S04 · 0:14.2 — 0:17.6 · someone behind him
- **PLATE** `13_walk` — the guard walking, the cleaner with the cart emerging behind him in the doorway light.
- **CAMERA** `s 1.10 → 1.21`, `x −0.012 → +0.012`, `d 0.02 → 0.09`. Truck with the walk.
- **GRAPHIC** `labelBox` ["ONE GUARD", "ONE CLEANER"] right of frame at `(0.735, 0.235)`, landing on **cleaner**.
- **SOUND** `cart` (240 Hz rumble + faint rattle) to the end of the shot — you hear the cart before you see it.
- **WHY** the whole film is in this picture: the two people who will empty the vault, walking in the same direction.

### S05 · 0:17.6 — 0:23.6 · the rule
- **PLATE** `04_pair` — guard and cleaner standing side by side in the lobby.
- **CAMERA** `s 1.07 → 1.17`, `x +0.009 → −0.010`, `d 0.02 → 0.07`. A counter-move (opposite direction to S04) so
  the film feels like it is *looking back* at them.
- **GRAPHIC** `labelBox` ["THE RULE", "NO ONE ELSE ON THE FLOOR"] at `(0.5, 0.16)`, landing on **rule**.
- **TRANSITION** 0.30 s dissolve in.
- **SOUND** quiet — only `room`. Deliberate dead air before the number.
- **WHY** the label states the rule while the exception stands in the frame. Irony without a word of commentary.

### S06 · 0:23.6 — 0:28.9 · eleven minutes (GRAPHIC)
- **BACKGROUND** umber radial (`#33200F → #0C0806`), `frameMarks` in at 0.5 s.
- **GRAPHIC** "THE WINDOW" (22 px, 9 px tracking) at 24 % height · counter **0 → 11** in Inter 900 210 px at 33.5 % ·
  "MINUTES" at 44.5 % · `minutesRail` at 60 % height with ticks every minute, an amber window from 0→11, and
  markers **GUARD IN** (amber) / **GUARD OUT** (clay) / **BACK** (red, appears only when the rail is full) ·
  closing note "SAME ELEVEN MINUTES · EVERY NIGHT" at 71 % on the word **same**.
- **SOUND** `clock` — a slow swell plus a felt 2-second pulse for the whole shot. `pop` on the rail.
- **WHY** the one pure-graphic shot in the first half. It is the film's engine: a measured window, drawn like a
  technical drawing, with the exact same easing as every other graphic.

### S07 · 0:28.9 — 0:31.8 · somebody started counting
- **PLATE** `12_brief` — three faceless figures at a table, blank cards, one explaining.
- **CAMERA** `s 1.10 → 1.23`, `d 0.03 → 0.11`.
- **GRAPHIC** `dateStamp` "FEBRUARY 11" / "2:00 a.m. | VAULT LEVEL −2" at +0.20 s. `labelBox`
  ["SOMEBODY", "STARTED COUNTING"] at `(0.5, 0.15)` on the word **somebody**.
- **SOUND** `paper` as the stamp lands.
- **WHY** the shortest shot in the film (2.2 s) because it is the turn: everything after it is a mechanism.

### S08 · 0:31.8 — 0:37.2 · the dock log
- **PLATE** `06_desk` — empty chair, brass lamp, blank notepad, rotary phone.
- **CAMERA** `s 1.08 → 1.22`, centre `(0.48, 0.52)`, `d 0.03 → 0.13`.
- **GRAPHIC** `timeChip` "02:40" / "NIGHT CREW" at +0.20 s. `logCard` at `(0.72, 0.46)`, 720 px wide:
  `DOCK LOG · FEB 11` → `CREW IN 02:40` / `CARTS DOWN 6` / `CARTS UP 6`. Enters on **emptied**.
- **TRANSITION** 0.30 s dissolve in — we are now inside the method.
- **SOUND** `cart` rolling in, `pop` on the card.
- **WHY** the log is a *joke told in data*: they counted carts, in and out, and the numbers match. The film never
  says so.

### S09 · 0:37.2 — 0:41.0 · 14.2 kg
- **PLATE** `05_cart` — the cleaner pushing the cart toward a warm hall.
- **CAMERA** `s 1.10 → 1.21`, `x −0.010 → +0.010`, `d 0.02 → 0.08`.
- **GRAPHIC** `counter` **0 → 14.2 KG** at `(0.73, 0.40)`, Inter 900 150 px, caption "ONE CART, GOING DOWN",
  suffix "KG" in 45 px, amber plate behind the digits at 16 %.
- **SOUND** `count` (rising filtered noise + a chord) then `weight` — a 74→36 Hz thud at **kilos**.
- **WHY** the number goes UP while the cart goes DOWN. That is the joke, and it is free.

### S10 · 0:41.0 — 0:44.7 · 61.8 kg
- **PLATE** `05_cart` **again**, but the camera lifts: `y +0.018 → −0.018`, `py −0.010 → +0.010`, `s 1.18 → 1.08`.
  The move inverts the previous shot's direction, so the same still reads as a new angle.
- **GRAPHIC** `counter` **14.2 → 61.8 KG** (starts where S09 stopped — the number is continuous across the cut),
  same position and size. Then `labelBox` "**+ 47.6 KG**" at `(0.73, 0.62)` on the word **eight**.
- **SOUND** `count` + a heavier `weight` (gain 1.15).
- **WHY** payoff 1. Re-using the plate with an inverted move is cheaper and stronger than a new image.

### S11 · 0:44.7 — 0:48.1 · boxes, not banknotes
- **PLATE** `07_canyon` — a lone trench-coated figure between two walls of safe-deposit boxes.
- **CAMERA** `s 1.24 → 1.06`, `d 0.05 → 0.14`. **Pull back** — the only pull-back in the film, to reveal scale.
- **GRAPHIC** `labelBox` "NO BANKNOTES" at `(0.5, 0.16)` on **banknotes**; `labelBox` "4,000 DEPOSIT BOXES" at
  `(0.5, 0.26)` on **four**. They stack, they do not overlap.
- **SOUND** `room` from here to S13.
- **WHY** the second label corrects the first. Two boxes, two beats, fifteen words of narration covered.

### S12 · 0:48.1 — 0:53.8 · Monday, spotless
- **PLATE** `08_empty` — the vault, all drawers closed, one blank paper on the floor.
- **CAMERA** `s 1.14 → 1.30`, `cy 0.50 → 0.53`, `d 0.02 → 0.12`.
- **GRAPHIC** `dateStamp` "MONDAY" / "7:00 a.m. | VAULT LEVEL −2" at +0.25 s. `labelBox` "SPOTLESS" 30 px at
  `(0.5, 0.20)` on the word **spotless**.
- **SOUND** `room` + `paper` at +0.20 s (the sheet is already there — you are hearing it before you see it move).
- **WHY** the discovery is not a broken door. It is a clean floor. The label says the twist with one word.

### S13 · 0:53.8 — 0:57.7 · one key, no prints
- **PLATE** `09_detectives` — two faceless detectives opposite each other, blank paper, one brass key.
- **CAMERA** `s 1.10 → 1.21`, centre `(0.42, 0.54)`, `d 0.03 → 0.11`. Drifts toward the key, not the men.
- **GRAPHIC** `labelBox` "ONE BRASS KEY" with a leader + dot to the key at `(0.556, 0.668)`, on **brass**.
  `labelBox` "NO FINGERPRINTS" bottom-centre at `(0.5, 0.84)` on **fingerprints**.
- **SOUND** `key` — one metallic tap, heavily low-passed, at +0.35 s.
- **WHY** the camera moves to the *evidence*, not to the people. Faceless figures + one object = a documentary,
  not a scene.

### S14 · 0:57.7 — 1:01.2 · the badge (GRAPHIC)
- **BACKGROUND** `#0D0A08` with an amber radial bloom behind the card, `frameMarks`.
- **GRAPHIC** `logCard` at centre, 820 px: `PERSONNEL · ACCESS BADGE` / `No. 004471` →
  `NAME E. VOSS` · `ISSUED 03 · 2019` · `STATUS DEACTIVATED` (red) · `DATE 04 · 2021`.
  A **VOID** stamp rotates in at +0.70 s, scale 1.25 → 1.00, rotation −0.16 rad.
- **SOUND** `sting` (low, gain 0.55) on the cut, `stamp` at +0.85 s.
- **WHY** payoff 2 is a database row. No flashback, no re-enactment — the style's whole promise is that paper is
  more cinematic than drama.

### S15 · 1:01.2 — 1:05.7 · the round that took 22 minutes
- **PLATE** `03_corridor` (returning), darkened 55 % so the timer owns the frame.
- **CAMERA** `s 1.10 → 1.20`, `x +0.010 → −0.010`, `d 0.02 → 0.11`.
- **GRAPHIC** `roundTimer`: outer ring 0→22 min amber, ghost arc marking the *correct* 11, big number **11 → 22**,
  "MINUTES" above, "THE ROUND · NOT ELEVEN" below.
- **SOUND** `clock` for the whole shot.
- **WHY** the same number system as S06, so the audience reads the overshoot instantly: the arc doubles.

### S16 · 1:05.7 — 1:08.8 · "the clock was slow"
- **PLATE** `10_facade` — miniature bank façade, one long crack through the entablature.
- **CAMERA** `s 1.22 → 1.36`, centre `(0.50, 0.32)`, `d 0.03 → 0.11`. Push into the crack.
- **GRAPHIC** a charcoal plate at 30 % height with **“The clock was slow.”** in Playfair 76, and beneath it
  "THE GUARD · TO INVESTIGATORS" in 20 px, 5 px tracking, on **slow**.
- **TRANSITION** 0.30 s dissolve.
- **SOUND** `sting` (gain 0.45) on the cut, then silence.
- **WHY** the only line in the film in the character's own words. Serif = quoted speech, in one frame, once.

### S17 · 1:08.8 — 1:14.4 · the line
- **PLATE** `11_night` — the whole bank façade lit, low angle.
- **CAMERA** `s 1.05 → 1.18`, `y +0.012 → −0.008`, `d 0.02 → 0.06`. Tilt up the building.
- **GRAPHIC** `labelBox` ["6 CARTS IN", "6 CARTS OUT"] at `(0.5, 0.15)` on **counted**; then
  `labelBox` "14.2 kg → 61.8 kg" at `(0.5, 0.27)` on **mop**.
- **TRANSITION** 0.30 s dissolve.
- **SOUND** `city` returns (the outside world), no music accent — the line does the work.
- **WHY** the two earlier numbers come back as a single object. Repetition of data, not of footage, is what makes a
  documentary feel airtight.

### S18 · 1:14.4 — 1:22.0 · never found + title
- **PLATE** `08_empty`, re-framed onto the paper: `s 1.42 → 1.18`, centre `(0.495, 0.78)`, `d 0.04 → 0.15`.
- **GRAPHIC** `labelBox` "NEVER FOUND" at `(0.5, 0.17)` on **never**, out at +0.35 s after the sentence.
  Then the frame darkens 55 % and `titleCard`: kicker "A FICTIONAL ACCOUNT", title **THE CART** (Inter 900 132,
  10 px tracking), an amber 120 px rule wiping in, sub "THE BOXES WERE NEVER FOUND"; `noteLine`
  "WRITTEN, VOICED AND ANIMATED IN CODE" at 82 % height.
- **SOUND** `paper`, `end` (long low decay) on **found**, `stamp` at the title.
- **TRANSITION** 0.30 s dissolve in; fade to black over the last 1.3 s.
- **WHY** the last frame is the cheapest image in the set and the most valuable: a blank sheet on a clean floor.

---

## 4 · Pre-flight checklist (do this before anyone sees it)

**Every frame**
- [ ] the still is faceless — no eyes, no mouths, no real likeness
- [ ] no AI text, logo or watermark anywhere in the plate
- [ ] the plate obeys the palette (navy / burgundy / gold / ivory); no stray blue daylight
- [ ] readable on a phone at 25 % scale
- [ ] nothing important under the L-Block or the chip

**Every word**
- [ ] spelled correctly, and true *to the script* — the numerals match the spoken number exactly
- [ ] the label lands on its word, not a beat early
- [ ] no label repeats what the ribbon says in the same frame
- [ ] dates, times and place names identical everywhere they appear

**Motion**
- [ ] no linear camera move, no cross-axis drift
- [ ] `d ≤ 0.15`, `px ≤ 0.02` on every still with a thin foreground
- [ ] graphic shots are held, not floated
- [ ] cuts land 0.12 s before the sentence; no cut on a word's attack

**Sound**
- [ ] voice intelligible on a phone speaker at 30 % volume
- [ ] no tick, click, beep, hat, glitch or riser anywhere
- [ ] the score ducks under every spoken word
- [ ] master ≈ −19 dBFS RMS, peak ≤ −1 dBFS, no inter-sample overs

**Delivery**
- [ ] master 1080p30 + share copy under 35 MB, both `+faststart`
- [ ] cover frame exported (recommended: 1:19.4, the paper on the floor, or 1:03.0 the badge card)
- [ ] title + description + 8 hashtags written, "fictional" stated in the first line of the description

---

## 5 · If you cut it by hand (Premiere / Resolve / CapCut)

The code renders a finished film, but the sheet maps 1:1 onto tracks if you want to rebuild it:

| track | content |
|---|---|
| **V1** | the stills (13 files, 16 placements), each with a 1.05→1.26 scale keyframe pair, eased in/out |
| **V2** | plates: `dateStamp`, `labelBox`, `timeChip` — build once, duplicate, change the words |
| **V3** | data graphics: counter, rail, log card, round timer (these are the animated ones) |
| **V4** | the caption ribbon — one text layer per chunk, or a word-timed SRT with the same type |
| **A1** | narration, −19 dBFS RMS |
| **A2** | score, −13 dB, side-chain or manual ducking under A1 |
| **A3** | FX, −12 dB |

If you rebuild the captions in an NLE, export `data/words.json` to SRT first (one chunk per cue) and **keep the 3-word
/ 24-character rule** — that rule, more than the font, is what stops captions from looking amateur.

---

## 6 · Delivery set

| file | what it is |
|---|---|
| `renders/the-cart_master.mp4` | 1080p30, the film |
| `renders/the-cart_share.mp4` | < 35 MB upload copy |
| `renders/cover.jpg` | the best frame |
| `STORY.md` | the story, beats, and why it is fiction |
| `EDIT_SPEC.md` | this document |
| `CAPTION_SYSTEM.md` | the caption/animation rules in detail |
| `src/*.js`, `tools/mix.py` | the working implementation |
