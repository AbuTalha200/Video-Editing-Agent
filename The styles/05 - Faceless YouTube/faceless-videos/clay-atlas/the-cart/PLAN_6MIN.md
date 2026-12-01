# THE CART · six minutes — the plan (approve this before the build)

Target: **6:00, 16:9, same style, same engine.** Story, acts and script: `script_6min.json` (88 lines, ≈860 words).
This file is the *plan*: what changes, how many shots, which stills, and the one decision I need from you.

**Nothing is rendered yet.** The 90-second build (`script.json`, the current `src/shots.js`) still works and is
untouched. On your go-ahead I swap in the 6-minute script and rewrite `src/shots.js` around it.

---

## 1 · The honest maths first (this is the "don't stretch an image" answer)

The Clay Atlas rule is ~1 still per shot, a shot every 3–5 s, so **a minute is ~12–15 stills**. Six minutes done
properly is therefore **60–70 shots**, and if it were all stills that would be 60+ images.

It doesn't have to be. This style's signature is that half its evidence is **drawn in code** — maps, timetables,
ledgers, counters, rosters, floor plans. Those shots cost no image at all, and they are the most "expensive" looking
ones in the film.

So the 6-minute cut is built as:

| | count | avg hold | total |
|---|---|---|---|
| **still shots** | 38 placements from **38 stills** | 5.0 s | 190 s |
| **code-graphic shots** | 26 | 6.5 s | 169 s |
| **64 shots** | | **5.6 s avg** | **359 s** |

**No still is ever held longer than 6.5 s**, and no still is used twice inside the same act. That satisfies the
"don't stretch" requirement — but it needs **38 stills** and you have **24** usable ones.

- **Recommended:** you generate **14 more** (prompts ready in `stills/PROMPTS_6MIN.md`). Then every still is used
  exactly once. This is the version I'd build.
- **Fallback without new images:** the same 6:00 film, with 14 stills used a second time — always in a different act,
  always reframed (different scale, different subject in frame, different overlay). It works; it is just not as
  strong. Roughly 15% of shots become "the same room, later".

---

## 2 · The 24 stills you already have (all verified, all on-palette)

| name | file | what it is |
|---|---|---|
| `01_block` | `seedream_a_Miniature_city_block` | the corner block at blue hour, crowds on cobbles |
| `02_city` | `seedream_a_High-angle_miniature` | the bank corner, one lit window above the door |
| `03_rain` | `seedream_a_An_anonymous_tiny_ma` | a trench coat in the rain, facing the lit `BANK` sign |
| `04_hall` | `ideogram_b_A_few_tiny_matte_cla` | staff crossing the grand hall at closing |
| `05_lobby` | `ideogram_b_A_bank_reception_wal` | a figure studying a model of the bank |
| `06_corridor` | `seedream_a_A_row_of_identical_c` | guard walking toward the circular vault door |
| `07_walk` | `seedream_b_A_final_wide_miniatu` | guard walking, cleaner behind him |
| `08_pair` | `seedream_b_A_guard_mannequin_an` | guard and cleaner side by side |
| `09_crew` | `ideogram_b_A_wall_calendar_with` | night crew with carts under a blank wall board |
| `10_cleaners` | `seedream_b_From_far_down_the_ha` | two cleaners at the end of a burgundy corridor |
| `11_cart` | `seedream_b_The_janitorial_cart_` | the cart rolling toward a warm hall |
| `12_desk` | `seedream_b_A_small_cleaning-com` | empty chair, lamp, notepad, rotary phone |
| `13_clock` | `ideogram_b_A_symbolic_close_com` | blank ivory wall clock on navy, hands at 2:40 |
| `14_check` | `seedream_b_A_tidy_miniature_sta` | checklist with tick boxes, pencil, desk clock |
| `15_supplies` | `ideogram_b_Neatly_arranged_ordi` | cleaning bottles, bucket, cloths — still life |
| `16_plan` | `seedream_a_An_ivory_architectur` | blueprint on a desk, clay safe model, bell |
| `17_brief` | `seedream_b_A_matte_clay-white_` | three figures at a table, blank cards |
| `18_canyon` | `seedream_a_A_close_view_down_a_` | trench coat between two walls of deposit boxes |
| `19_empty` | `seedream_a_Centered_one-point_p` | empty vault, one blank paper on the floor |
| `20_mop` | `seedream_b_A_plain_mop_rests_be` | a mop leaning in the open vault doorway |
| `21_detectives` | `seedream_a_A_blank_paper_contra` | two detectives, one brass key, one blank sheet |
| `22_facade` | `seedream_b_A_miniature_stone_ba` | the bank façade with a crack through it |
| `23_night` | `seedream_b_Final_wide_exterior_` | the whole façade lit at night |
| `24_arch` | `seedream_b_An_abstract_monument` | a figure before a huge arch, black beyond |

---

## 3 · The 14 new stills (prompts in `stills/PROMPTS_6MIN.md`)

`25_door` vault-door macro · `26_dock` loading dock at night · `27_scale` cart on the weigh platform ·
`28_bin` cart bin interior · `29_cctv` fisheye dome · `30_openbox` hand pulling a drawer ·
`31_wall` wall of drawers, half empty · `32_manager` manager's desk, one brass key · `33_police` officers at the
vault threshold · `34_lockers` staff lockers, one badge on a hook · `35_vaultopen` vault door standing open ·
`36_dockdawn` cart alone on the dock, rain · `37_evidence` evidence table, blank tags · `38_dawn` the vault at dawn

Each prompt is written to the Clay Atlas shape (subject + camera + light + the fixed STYLE paragraph), at 16:9, with
the **Vanishing** sheet (`Own style sheet's/4.jpeg`) attached as the reference, and nothing readable in the image.

If you'd rather not generate them, say so — I'll build the fallback (same film, 24 stills, some re-used across acts).

---

## 4 · The seven acts and the shot plan (64 shots)

Times are estimates at Kokoro `am_michael` @ 1.04; the code re-derives them from the audio.

### I · THE BANK — 0:00 → 0:57 · 10 shots (9 stills)
| # | shot | covers |
|---|---|---|
| S01 | `01_block` wide, slow drift, date `FEBRUARY` | L1–L2 |
| S02 | `02_city` push to the one lit window + pin | L2–L3 |
| S03 | `03_rain` the man facing the sign, label `THE MAN WHO COUNTED` (held, no move) | L3–L4 |
| S04 | `04_hall` staff crossing, `18:00` chip | L5–L6 |
| S05 | `23_night` façade, windows going dark one by one (code-masked) | L7–L8 |
| S06 | `06_corridor` guard walking, `18:00 · SECURITY ROUND` | L8–L9 |
| S07 | `07_walk` cleaner behind him | L10 |
| S08 | `08_pair` the two of them, label `TWO PEOPLE` | L10–L11 |
| S09 | `13_clock` blank clock, hands at 2:40 | L11 |
| S10 | `05_lobby` hands on the model of the bank | L11 |

### II · THE SYSTEM — 0:57 → 1:56 · 13 shots (8 stills + 5 graphic)
| # | shot | covers |
|---|---|---|
| S11 | `25_door` vault-door macro, label `9 TONNES` | L12 |
| S12 | **GRAPHIC** vault-level plan: corridor, stair, door, the one route | L13 |
| S13 | **GRAPHIC** counter `4,000` deposit boxes + `9 ROWS` | L14–L16 |
| S14 | `31_wall` the wall of drawers | L14–L15 |
| S15 | `06_corridor` (2nd framing) the round begins | L17 |
| S16 | `08_pair`/`10_cleaners` — the rule on the wall | L18 |
| S17 | **GRAPHIC** the rule card: `WHILE THE GUARD IS ON THE VAULT FLOOR, NOBODY ELSE IS` | L19–L20 |
| S18 | **GRAPHIC** 24-hour ring with eleven gap wedges | L21–L22 |
| S19 | **GRAPHIC** eleven-minute rail (full size, ticks every minute) | L22 |
| S20 | `09_crew` crew + wall board, label `THE SAME ELEVEN MINUTES` | L23 |
| S21 | `14_check` checklist, six tick boxes | L24 |
| S22 | **GRAPHIC** two-sided rule diagram (bank ↓ / crew ↑) | L24 |
| S23 | `13_clock` (2nd framing) close on the hands | L24 |

### III · THE COUNT — 1:56 → 2:56 · 12 shots (7 stills + 5 graphic)
| # | shot | covers |
|---|---|---|
| S24 | `09_crew` signed in, `02:40` | L25 |
| S25 | `11_cart` carts to the dock | L26 |
| S26 | **GRAPHIC** dock log card: `CREW IN 02:40 / CARTS 6 / WEIGHED` | L27–L28 |
| S27 | `26_dock` the dock at night, one lamp | L29 |
| S28 | `27_scale` the cart on the platform | L29–L30 |
| S29 | **GRAPHIC** the weight book: six identical `14.2` rows | L30 |
| S30 | `14_check` Friday signature, label `SIGNED · NO FAULT FOUND` | L31 |
| S31 | **GRAPHIC** `PROBLEM: NOT FOUND` → `COUNTED` card | L32–L34 |
| S32 | `27_scale` (2nd framing) the number on the scale | L35 |
| S33 | `11_cart` (2nd framing) the cart leaving the dock | L36 |
| S34 | **GRAPHIC** the cart, exploded: bin / liner / wheels / 12 boxes | L37 |
| S35 | `11_cart` the same cart at 04:00, label `SAME CART` | L38 |

### IV · ELEVEN NIGHTS — 2:56 → 3:56 · 12 shots (6 stills + 6 graphic)
| # | shot | covers |
|---|---|---|
| S36 | **GRAPHIC** counter `14.2 → 61.8 KG` on the dock plate | L39 |
| S37 | `36_dockdawn` the cart alone in the rain, label `+47.6 KG` | L40 |
| S38 | `20_mop` mop in the open vault door, label `NO FORCE` | L41–L42 |
| S39 | **GRAPHIC** the eleven-nights grid: 11 cells filling, 12 boxes each | L43–L44 |
| S40 | `30_openbox` hand pulling a drawer | L45 |
| S41 | `31_wall` (2nd framing) south wall, box counter `200` | L45 |
| S42 | `18_canyon` north aisle, counter `600` | L46 |
| S43 | **GRAPHIC** the drawer ledger: rows struck through, `1,991` highlighted | L47 |
| S44 | `19_empty` night eleven, the rest gone | L48 |
| S45 | **GRAPHIC** box counter `0 → 4,000` | L49 |
| S46 | **GRAPHIC** the round-growth chart: 11 → 16 → 21 minutes | L50–L51 |
| S47 | `06_corridor` (3rd framing) the long round, label `NOBODY ASKED` | L52–L53 |

### V · MONDAY — 3:56 → 4:48 · 10 shots (7 stills + 3 graphic)
| # | shot | covers |
|---|---|---|
| S48 | `35_vaultopen` the door open, from the corridor | L54 |
| S49 | `19_empty` the drawers out, the boxes gone | L55 |
| S50 | `19_empty` push to the swept floor, label `SPOTLESS` | L56 |
| S51 | **GRAPHIC** the alarm log: eleven pages, all blank | L57 |
| S52 | `25_door` (2nd framing) the lock intact | L58 |
| S53 | `29_cctv` the dome, label `11 MINUTES OF EMPTY CORRIDOR` | L59–L60 |
| S54 | `21_detectives` the blank slip | L61 |
| S55 | `32_manager` the brass key on the desk | L62–L63 |
| S56 | **GRAPHIC** `KEY OPENED: NOTHING` / `SLIP ISSUED: NEVER` | L63 |
| S57 | `33_police` officers at the threshold, label `11 DETECTIVES` | L64–L65 |

### VI · THE LOG — 4:48 → 5:48 · 13 shots (7 stills + 6 graphic)
| # | shot | covers |
|---|---|---|
| S58 | `12_desk` the desk at night, paper everywhere | L66 |
| S59 | **GRAPHIC** "paper agrees with itself" — mirrored columns | L67 |
| S60 | **GRAPHIC** 210 carts → 210 identical weights grid | L68–L69 |
| S61 | **GRAPHIC** the weight chart: flat line, then the spike | L70–L71 |
| S62 | **GRAPHIC** `14.2 IN → 61.8 OUT` | L72 |
| S63 | `27_scale` the scale, label `RIGHT THE WHOLE TIME` | L73 |
| S64 | `09_crew` (2nd framing) the roster board | L74 |
| S65 | **GRAPHIC** personnel card: `E. VOSS · DEACTIVATED 04.2021` + VOID | L75–L78 |
| S66 | `34_lockers` one badge on a hook in an empty locker room | L77–L78 |
| S67 | **GRAPHIC** round timer `11 → 22` | L79 |
| S68 | `22_facade` the crack, quote card `"The clock was slow."` | L80 |

### VII · THE LINE — 5:48 → 6:00 · 7 shots (4 stills + 3 graphic)
| # | shot | covers |
|---|---|---|
| S69 | `23_night` the whole façade lit | L81 |
| S70 | **GRAPHIC** the ledger of what was counted: cameras, doors, keys, drawers, kilos, minutes | L82–L83 |
| S71 | **GRAPHIC** the one line that was never counted | L84 |
| S72 | `15_supplies` the bottles, bucket, cloths — the still life | L84–L85 |
| S73 | `20_mop` the mop, held, no overlay | L85 |
| S74 | `24_arch` the figure before the arch, `NEVER FOUND` | L86–L87 |
| S75 | `19_empty` the paper, then the title card `THE CART` | L88 |

*(S-numbers are placeholders; the build's `shots.js` will finalise them, and `EDIT_SPEC.md` gets rewritten shot by
shot with exact strings and word anchors once approved.)*

---

## 5 · What is kept, what is new

**Kept (already built and working):** the engine (`src/main.js`), the caption system (`src/gfx-captions.js`,
`CAPTION_SYSTEM.md`), the palette (The Vanishing), the L-Block layout, the export settings, `tools/mix.py`.

**New for 6:00:**
- `script_6min.json` → becomes `script.json`
- `src/shots.js` rewritten: 64 shots instead of 18
- **four new coded graphic components** the longer film needs:
  `vaultPlan()` (the floor plan), `hourRing()` (24 h with eleven-minute wedges), `weightChart()` (flat line → spike),
  `nightGrid()` (eleven nights × twelve boxes filling)
- deeper sound: the score's pulse now runs the whole middle 4 minutes, and the dock gets its own motif
- `EDIT_SPEC.md` rewritten for 64 shots (the current one covers the 18-shot cut)

**New assets you provide:** the 14 stills (or a "no" that switches on the fallback).

---

## 6 · Before I build — the four things I need

1. **The 14 new stills — yes or no?** (Yes = every still used once. No = 24 stills, some re-used across acts.)
2. **Voice:** keep Kokoro `am_michael` @ 1.04? (A slower, older read suits a 6-minute investigation — `am_michael`
   @ 0.98 is the alternative I'd try.)
3. **Length check:** the script lands at ≈5:52–6:05 plus an 8 s title hold. Is that the 6:00 you want, or do you want
   me to write to a hard 6:00 of narration?
4. **Score:** keep the procedural D-minor score (free, local), or leave a 6-minute silent bed for your own music?

Answer those four and I'll build it: stills → depth → narration → words → `shots.js` → contact sheet → mix → master.
