# Style Kit — kinetic-ui-motion
source: new (created from the user's named direction)
status: approved for this film on 2026-12-02

## Creative premise
A clear product story told through typography and purposeful interface choreography. The interface is the stage, not decoration: every panel movement must show what the agent is doing or what the person can verify.

## Palette
- Canvas: `#0B0E14` — deep ink, high contrast
- Surface: `#141A24` — elevated UI panels
- Primary text: `#F4F6FA` — warm white
- Muted text: `#9AA5B5` — supporting labels
- Accent: `#B8F36B` — electric chartreuse for active intent/progress
- Secondary accent: `#83B7FF` — cool blue for verified/interactive states

Use no more than two font families. Target Geist Display/Geist or a metrically similar geometric sans; bold display weight 700–800, UI/body 450–600. Keep interface labels small but never below 30 px at 1080 × 1920; hero text 104–150 px, subject to fit and safe zones. Sentence case for explanatory text; short all-caps eyebrow labels only.

## Layout
- Canvas: 1080 × 1920, 9:16, designed for phone-first viewing
- 8 px base spacing; 80 px side safe area, 150 px top/bottom safe areas
- One focal element per beat; avoid densely packed fake application screens
- UI surfaces use 24–32 px corner radii, fine low-contrast borders, restrained shadows

## Motion system
- Spatial movement: spring-like settle with controlled overshoot; custom cubic-bezier fallback `cubic-bezier(0.22, 1, 0.36, 1)`
- Fade/color: clean ease `cubic-bezier(0.2, 0, 0, 1)`; no overshoot on opacity or color
- Micro interactions: 160–240 ms; card entrances 360–520 ms; full-stage transitions 600–850 ms
- Stagger: 45–80 ms for related items; stagger only when it clarifies hierarchy
- Scale: small UI response 0.96 → 1.00; hero type may expand from 0.88 with a spring settle
- Motion vocabulary: masked type reveal, shared-container expansion, panel handoff, cursor/selection response, trace/progress build, short spring settle
- Cuts: use 2–4 decisive beat cuts across the film, otherwise keep movement continuous; avoid gratuitous zooms, blur, shake, looping background flourishes, and flashing
- All frame output must be a deterministic function of time; provide a reduced-motion / static-frame path if the viewer can toggle playback

## Sound
- Music: undecided, shortlist to be created by the Music Agent
- Sound design: intimate, dry, precise clicks, soft confirmation ticks, and a subtle tonal layer; align hits to UI state changes, not every frame
- Do not use stock audio unless a specific free/commercial license and attribution are recorded

## Text and accessibility
- All critical meaning appears on screen; no voiceover required for comprehension
- Captions/copy: sentence case, 1–2 short lines, strong contrast on dark surfaces
- Do not animate high-frequency flashes; preserve legibility during motion and pause on final end card
- Final text must fit within the 80 px lateral / 150 px vertical safe area

## Evidence and inspiration
- Official Antigravity product page and Google launch film inform product vocabulary, scope, and narrative beats.
- Material Design 3 motion guidance informs consistent spring-led spatial motion versus non-overshooting opacity/color effects.
- Apple HIG informs purposeful, non-gratuitous movement and motion sensitivity.
- Dribbble and 21st.dev community galleries inform the broad kinetic-type and component choreography reference set; these are inspiration only, not licensed source assets.
- Full research notes and URLs: `research/references.md`.
