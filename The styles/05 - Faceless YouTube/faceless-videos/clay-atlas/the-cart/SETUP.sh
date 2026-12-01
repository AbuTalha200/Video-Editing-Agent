#!/usr/bin/env bash
# THE CART · six-minute cut — one-time setup.
# Pulls the shared engine + fonts, converts the 24 generated stills into stills/<name>.jpg,
# then builds the depth maps used for the 2.5D camera.
#
#   bash SETUP.sh            (run once, from anywhere)
#   bash SETUP.sh --nodepth  (skip the depth model)
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
SKILL="$(cd "$ROOT/../.." && pwd)"                 # → .../faceless-videos
EX="$ROOT/../example"
SRC="$ROOT/../Generated image provided"
DODEPTH=1
if [ "${1:-}" = "--nodepth" ]; then DODEPTH=0; fi

say() { printf '  %s\n' "$*"; }

echo "THE CART · setup"
echo "  project : $ROOT"
echo "  skill   : $SKILL"

mkdir -p "$ROOT/fonts" "$ROOT/tools" "$ROOT/stills" "$ROOT/data" "$ROOT/renders" "$ROOT/review" "$ROOT/data/stems"

# ── 1 · shared engine parts ────────────────────────────────────────────────
for f in Inter-400.woff2 Inter-600.woff2 Inter-700.woff2 Inter-900.woff2 PlayfairDisplay-Roman.woff2 JetBrainsMono-400.woff2; do
  test -f "$EX/fonts/$f" || { echo "missing $EX/fonts/$f"; exit 1; }
  cp -f "$EX/fonts/$f" "$ROOT/fonts/$f"
done
cp -f "$EX/src/gfx.js" "$ROOT/src/gfx.js"
cp -f "$EX/tools/capture.mjs" "$ROOT/tools/capture.mjs"
say "engine + fonts copied"

# ── 2 · the 24 stills → stable names (converted to real JPEG, full quality) ─
map() {  # map <target-name> <source-file>
  if [ -f "$SRC/$2" ]; then
    ffmpeg -hide_banner -loglevel error -y -i "$SRC/$2" -q:v 2 "$ROOT/stills/$1.jpg"
    say "stills/$1.jpg"
  else
    echo "  ! missing source image: $2"
  fi
}
map 01_block      "seedream-5.0-lite_a_Miniature_city_block.jpeg"
map 02_city       "seedream-5.0-lite_a_High-angle_miniature.jpeg"
map 03_rain       "seedream-5.0-lite_a_An_anonymous_tiny_ma.jpeg"
map 04_hall       "ideogram-4.5_b_A_few_tiny_matte_cla.png"
map 05_lobby      "ideogram-4.5_b_A_bank_reception_wal.png"
map 06_corridor   "seedream-5.0-lite_a_A_row_of_identical_c.jpeg"
map 07_walk       "seedream-5.0-lite_b_A_final_wide_miniatu.jpeg"
map 08_pair       "seedream-5.0-lite_b_A_guard_mannequin_an.jpeg"
map 09_crew       "ideogram-4.5_b_A_wall_calendar_with.png"
map 10_cleaners   "seedream-5.0-lite_b_From_far_down_the_ha.jpeg"
map 11_cart       "seedream-5.0-lite_b_The_janitorial_cart_.jpeg"
map 12_desk       "seedream-5.0-lite_b_A_small_cleaning-com.jpeg"
map 13_clock      "ideogram-4.5_b_A_symbolic_close_com.png"
map 14_check      "seedream-5.0-lite_b_A_tidy_miniature_sta.jpeg"
map 15_supplies   "ideogram-4.5_b_Neatly_arranged_ordi.png"
map 16_plan       "seedream-5.0-lite_a_An_ivory_architectur.jpeg"
map 17_brief      "seedream-5.0-lite_b_A_matte_clay-white_.jpeg"
map 18_canyon     "seedream-5.0-lite_a_A_close_view_down_a_.jpeg"
map 19_empty      "seedream-5.0-lite_a_Centered_one-point_p.jpeg"
map 20_mop        "seedream-5.0-lite_b_A_plain_mop_rests_be.jpeg"
map 21_detectives "seedream-5.0-lite_a_A_blank_paper_contra.jpeg"
map 22_facade     "seedream-5.0-lite_b_A_miniature_stone_ba.jpeg"
map 23_night      "seedream-5.0-lite_b_Final_wide_exterior_.jpeg"
map 24_arch       "seedream-5.0-lite_b_An_abstract_monument.jpeg"

# ── 3 · the 14 optional new stills, if they exist yet ─────────────────────
for n in 25_door 26_dock 27_scale 28_bin 29_cctv 30_openbox 31_wall 32_manager 33_police 34_lockers 35_vaultopen 36_dockdawn 37_evidence 38_dawn; do
  for ext in jpg png jpeg webp; do
    if [ -f "$ROOT/stills/$n.$ext" ]; then say "found stills/$n.$ext"; break; fi
  done
done

# ── 4 · depth maps ─────────────────────────────────────────────────────────
if [ "$DODEPTH" = "1" ]; then
  echo "  building depth maps (Depth Anything V2 Small)…"
  "$SKILL/scripts/py" "$SKILL/scripts/depth.py" "$ROOT/stills"
fi

echo
echo "Next:"
echo "  cd \"$ROOT\""
echo "  \"$SKILL/scripts/py\" \"$SKILL/scripts/voice.py\" ."
echo "  \"$SKILL/scripts/py\" \"$SKILL/scripts/words.py\" ."
echo "  node tools/capture.mjs check"
