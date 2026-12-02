# Scene 01 — Hook: Behind-the-Head Depth & Crimson Signal
range: `0.00s – 4.60s`
priority: `must-have`

## What it must explain
Good ideas die in the first two seconds when noisy visuals compete with the speaker instead of framing one clear focal point.

## How it should look
- type: `hybrid` (real-color speaker matte + behind-the-head typography & geometry + chest kinetic captions)
- composition: Speaker framed at `head = 39% H`, `top = 17.2% H` in untouched `bt709` color; `0.0–2.1s` places giant masked `TWO` (`318px Inter Tight`) behind the head (`z < 20`) with stacked `Instrument Serif Italic` + `Plus Jakarta Sans 800` hook at `y = 1240`; `2.1–4.6s` pops a `#E62620` crimson disc (`r = 390`) + 84-dot rotating orbit ring behind the head while word-by-word captions land on the chest with glowing red `Kaushan Script` on *"loud"*.
- motion: `0.0s` immediate stacked reveal (`7 frames`), `0.85s` masked letter rise behind head (`outExpo`), `2.15s` crimson disc radial scale-in + continuous `16 deg/s` dot ring spin.
- color: Natural speaker color + `#FFFFFF` type + `#E62620` crimson disc & script glow.
- typography: `Instrument Serif Italic` (`84px`) + `Plus Jakarta Sans 800` (`96px`) + `Kaushan Script` (`118px`).

## Must show
- Real-color speaker with clean alpha separation so `TWO` and the crimson disc pass genuinely **behind** the hair/glasses.
- Spoken phrase `"two seconds"` and glowing crimson accent on `"loud"`.

## Must avoid
- Any color grading, dimming, or desaturation on the speaker's face.
- Captions touching the chin/mouth (`y < 1140` strictly off-limits) or spilling past `x = 956`.

## Brand constraints
- colors: `#FFFFFF`, `#E62620`, untouched `bt709` skin
- fonts: `Instrument Serif Italic`, `Plus Jakarta Sans`, `Inter Tight`, `Kaushan Script` (all OFL)
- logo: none

## Reference keywords (for Asset Hunter)
- Pinterest: `behind head typography vertical reel poster red circle`
- 21st.dev: `kinetic typography stagger mask reveal`
- Dribbble/Behance: `Swiss editorial portrait red disc cutout motion`
- LottieFiles/Rive: `dotted orbit ring minimal spinner`

## Acceptance
- Viewer grasps the "2-second noisy frame" hook in under `2.0s`, speaker matte shows zero wall fringe, and all chest copy stays inside `x: [68, 956], y: [1200, 1520]`.
