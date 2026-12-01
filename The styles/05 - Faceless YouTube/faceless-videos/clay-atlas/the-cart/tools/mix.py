"""THE CART — soundtrack, 100 % local and procedural (numpy / scipy), no samples, no AI audio.

Narration (Kokoro) + a calm investigative score (D-minor drone, soft pad, a measured felt pulse that starts when
the eleven-minute window is named, sparse piano at the open and the close) + sound design keyed to data/cues.json.

Everything is soft by design: no hats, no ticks, no clicks, no beeps. Nothing above ~5 kHz survives to the master.

  SKILL/scripts/py tools/mix.py .        → data/mix.wav  (+ data/stems/score.wav, data/stems/fx.wav)
"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal

P = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SR = 48000
TAIL = 6.5                       # must match TAIL in src/shots.js (title-card hold)
rng = np.random.default_rng(31)

cues = json.loads((P / 'data/cues.json').read_text())
sen = json.loads((P / 'data/narration.sentences.json').read_text())
DUR = sen['duration'] + TAIL
N = int(DUR * SR)

# ---------- helpers ----------
def lp(x, f, o=2): b, a = signal.butter(o, min(0.999, f / (SR / 2)), 'low'); return signal.lfilter(b, a, x, axis=0)
def hp(x, f, o=2): b, a = signal.butter(o, min(0.999, f / (SR / 2)), 'high'); return signal.lfilter(b, a, x, axis=0)
def bp(x, f0, f1, o=2):
    f0 = max(20.0, f0); f1 = min(SR / 2 * 0.98, max(f0 + 20, f1))
    b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x, axis=0)
def db(x): return 10 ** (x / 20)
def tt(n): return np.arange(n) / SR
def env(n, at=0.005, rt=0.1):
    t = tt(n); d = n / SR
    return np.minimum(1, t / max(at, 1e-4)) * np.clip((d - t) / max(rt, 1e-4), 0, 1)
def place(buf, x, t, g=1.0, pan=0.0):
    if x.ndim == 1:
        x = np.stack([x * np.cos((pan + 1) * np.pi / 4) * 1.414, x * np.sin((pan + 1) * np.pi / 4) * 1.414], 1)
    i = int(round(t * SR))
    if i >= len(buf): return
    if i < 0: x = x[-i:]; i = 0
    x = x[: len(buf) - i]
    buf[i:i + len(x)] += x * g
def reverb_ir(rt=0.7, pre=0.012, damp=3200, width=1.0):
    n = int(rt * 1.3 * SR); t = tt(n); e = np.exp(-6.9 * t / rt)
    l = lp(rng.standard_normal(n), damp) * e; r = lp(rng.standard_normal(n), damp) * e
    ir = np.zeros((n + int(pre * SR), 2)); ir[int(pre * SR):, 0] = l; ir[int(pre * SR):, 1] = l * (1 - width) + r * width
    return ir / np.sqrt((ir ** 2).sum() / 2)
def verb(x, ir, wet=0.3):
    if x.ndim == 1: x = np.stack([x, x], 1)
    y = np.stack([signal.fftconvolve(x[:, k], ir[:, k])[: len(x)] for k in range(2)], 1)
    return x * (1 - wet) + y * wet
def saw(f, n, detune=0.0):
    t = tt(n); y = np.zeros(n)
    for d in (-detune, 0, detune):
        ph = (f * (1 + d) * t) % 1.0; y += 2 * ph - 1
    return y / 3
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def piano(midi, v=1.0, dur=3.2):
    f = mf(midi); n = int(dur * SR); t = tt(n)
    x = np.sin(2 * np.pi * f * t) + 0.38 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 1.6) + 0.12 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 3)
    return lp(x * np.exp(-t * 1.2) * np.minimum(1, t / 0.008), 2000) * v
def mallet(midi, v=1.0, dur=1.2):
    f = mf(midi); n = int(dur * SR); t = tt(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.25 * np.sin(2 * np.pi * 4.0 * f * t) * np.exp(-t * 14)
    return lp(x * np.minimum(1, t / 0.004), 2200) * v
def pluck(f, v=1.0, dur=0.45):
    n = int(dur * SR); t = tt(n)
    x = saw(f, n, 0.003) * np.exp(-t * 9) + 0.6 * np.sin(2 * np.pi * f / 2 * t) * np.exp(-t * 7)
    return lp(lp(x * np.minimum(1, t / 0.006), 700), 900) * v
def noise(n): return rng.standard_normal(n)

HALL = reverb_ir(2.0, 0.025, 2600)   # the marble hall
ROOM = reverb_ir(0.5, 0.008, 2400)
OUT = reverb_ir(0.9, 0.02, 2200, 0.8)

C = {}
for c in cues: C.setdefault(c['type'], []).append(c)
def first(tp, default=0.0):
    v = C.get(tp); return v[0]['t'] if v else default
def span(c, default=1.0): return max(0.2, c.get('end', c['t'] + default) - c['t'])

# key story times, read from the cues the shot list writes
tWin = first('clock')                       # the eleven-minute window
tCount = first('count')
tHeavy = [c['t'] for c in C.get('weight', [])]
tSting = first('sting')
tEnd = first('end', DUR - 3.0)

# ---------------- score ----------------
t = tt(N)
pts = [(0.0, 0.40), (6.0, 0.46), (tWin, 0.56), (tWin + 5, 0.62), (tCount, 0.72), (tCount + 5, 0.80),
       ((tHeavy[0] if tHeavy else tCount + 9), 0.86),
       ((tHeavy[-1] + 2 if tHeavy else tCount + 12), 0.72),
       (tSting, 0.66), (tSting + 1.5, 0.48), (tEnd, 0.44), (tEnd + 1.5, 0.34), (DUR, 0.28)]
pts.sort(key=lambda p: p[0])
arc = np.interp(t, [p[0] for p in pts], [p[1] for p in pts])

drone = (np.sin(2 * np.pi * mf(38) * t) * 0.70
         + np.sin(2 * np.pi * mf(45) * t) * 0.30
         + np.sin(2 * np.pi * mf(50) * t + 0.4) * 0.16) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.07 * t))

# pad: Dm – Bb – F – C, 84 bpm, two bars per chord
BEAT = 60 / 84; BAR = 4 * BEAT
CH = [[50, 53, 57, 62], [46, 50, 53, 58], [45, 48, 53, 57], [48, 52, 55, 60]]
pad = np.zeros(N)
for ci in range(int(DUR / (2 * BAR)) + 1):
    t0 = ci * 2 * BAR; n = int(2 * BAR * SR) + int(0.6 * SR); seg = np.zeros(n)
    for m in CH[ci % 4]: seg += saw(mf(m), n, 0.004)
    seg *= env(n, 0.6, 0.6)
    i = int(t0 * SR); seg = seg[: max(0, N - i)]
    pad[i:i + len(seg)] += seg
pad = lp(lp(pad, 600), 800) * 0.22
air = lp(bp(noise(N), 150, 700, 2), 600) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.05 * t)) * 0.25
mus = np.stack([(drone * 0.5 + pad + air) * arc,
                (np.roll(drone, 200) * 0.5 + np.roll(pad, 300) + np.roll(air, 500)) * arc], 1)

# the measured pulse: eighths on the chord root, from the eleven-minute window to the reveal
pulse = np.zeros((N, 2))
on = lambda x: (tWin - 0.2 <= x < tSting + 0.3)
k2 = 0; x0 = max(0.0, tWin - (tWin % (BEAT / 2)))
while x0 < DUR - 1:
    if on(x0):
        ci = int(x0 / (2 * BAR)) % 4
        root = CH[ci][0] - 12 + (12 if k2 % 8 in (3, 7) else 0)
        g = (0.50 if k2 % 2 == 0 else 0.28) * float(np.interp(x0, t[::480], arc[::480]))
        place(pulse, pluck(mf(root), g), x0, pan=0.12 * np.sin(k2 * 0.7))
    x0 += BEAT / 2; k2 += 1

# a felt double-thump under the two weights — the sound of a scale, not a hit
for i, tw in enumerate(tHeavy):
    n = int(0.45 * SR); tb = tt(n)
    th = np.sin(2 * np.pi * np.cumsum(np.linspace(72, 44, n)) / SR) * np.exp(-tb * 11)
    place(pulse, lp(th, 150) * (0.55 + 0.25 * i), tw)
    place(pulse, lp(th, 150) * 0.35, tw + 0.24)

score = verb(mus * np.minimum(1, t / 1.2)[:, None], HALL, 0.25) + verb(pulse, ROOM, 0.22)

# sparse piano: the open, and the close
pn = np.zeros((N, 2)); motif = [62, 57, 65, 64, 62, 57, 60, 57]
for j, x1 in enumerate(np.arange(0.4, 8.0, BEAT * 2)):
    place(pn, piano(motif[j % 8], 0.14 + 0.04 * (j % 2)), x1, pan=0.2 * np.sin(j))
for j, x1 in enumerate(np.arange(tEnd - 2.6, DUR - 1.6, BEAT * 2)):
    place(pn, piano(motif[(j + 4) % 8], 0.16), x1, pan=0.2 * np.sin(j))
place(pn, piano(50, 0.15, 5.0), tEnd); place(pn, piano(38, 0.13, 5.0), tEnd)
score += verb(pn, HALL, 0.40)

# ---------------- sound design ----------------
fx = np.zeros((N, 2))

for c in C.get('city', []):        # cold winter air, distant traffic
    n = int(span(c) * SR)
    x = lp(noise(n), 280) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.09 * tt(n)) ** 2) * 1.3 + lp(bp(noise(n), 400, 1600, 2), 1400) * 0.09
    place(fx, verb(x * env(n, 0.5, 0.6), OUT, 0.3) * 0.30, c['t'])

for c in C.get('room', []):        # the building's low air-conditioning hum
    n = int(span(c) * SR); tn = tt(n)
    x = 0.045 * np.sin(2 * np.pi * 96 * tn) + 0.022 * np.sin(2 * np.pi * 192 * tn) + lp(noise(n), 320) * 0.5
    place(fx, verb(x * env(n, 0.4, 0.4), ROOM, 0.35) * 0.34, c['t'])

for c in C.get('steps', []):       # one guard, measured boots on marble
    n = int(span(c) * SR); sp = 0.62
    m = int(0.30 * SR); tm = tt(m)
    heel = lp(np.sin(2 * np.pi * np.cumsum(np.linspace(120, 62, m)) / SR) * np.exp(-tm * 22), 400)
    walk = np.zeros((n, 2))
    for j, x1 in enumerate(np.arange(0.1, n / SR - 0.2, sp)):
        place(walk, heel * 0.5, x1, pan=0.10 * np.sin(j))
    place(fx, verb(walk, HALL, 0.45) * 0.55, c['t'])

for c in C.get('cart', []):        # rubber wheels on stone + a faint rattle
    n = int(span(c) * SR); tn = tt(n)
    rumble = lp(noise(n), 240) * 0.9 + np.sin(2 * np.pi * 58 * tn) * 0.10
    rattle = bp(noise(n), 500, 1500, 2) * 0.10 * (0.5 + 0.5 * np.sin(2 * np.pi * 3.1 * tn))
    x = (rumble + rattle) * env(n, 0.4, 0.5)
    place(fx, verb(x, HALL, 0.35) * 0.30, c['t'], pan=0.12)

for c in C.get('whoosh', []):
    n = int(0.9 * SR); tw = tt(n); sh = np.sin(np.pi * np.clip(tw / 0.9, 0, 1)) ** 2
    place(fx, verb(lp(bp(noise(n), 200, 2400, 2), 2200) * sh * 0.5, OUT, 0.3) * c.get('gain', 1), c['t'], pan=-0.15)

for c in C.get('pin', []):
    place(fx, verb(mallet(69, 0.32), HALL, 0.35), c['t'], pan=0.15)

for c in C.get('pop', []):
    notes = [62, 65, 69, 72, 74, 69, 65, 77]; j = C['pop'].index(c)
    place(fx, verb(mallet(notes[j % 8], 0.26 * c.get('gain', 1)), ROOM, 0.3), c['t'], pan=-0.35 + 0.7 * (j % 4) / 3)

for c in C.get('clock', []):       # a slow swell + a felt thump every two seconds, never a tick
    n = int(span(c) * SR); tn = tt(n)
    x = lp(saw(mf(38), n, 0.01), 280) * env(n, 0.5, 0.5) * np.linspace(0.30, 1, n)
    place(fx, x * 0.22, c['t'])
    for j, x1 in enumerate(np.arange(0.6, n / SR - 0.4, 2.0)):
        m = int(0.38 * SR); tm = tt(m)
        th = lp(np.sin(2 * np.pi * np.cumsum(np.linspace(66, 40, m)) / SR) * np.exp(-tm * 13), 150)
        place(fx, th * (0.30 if j % 2 else 0.22), c['t'] + x1)

for c in C.get('paper', []):
    n = int(0.7 * SR); tn = tt(n)
    x = lp(bp(noise(n), 700, 4200, 2), 4200) * np.sin(np.pi * np.clip(tn / 0.7, 0, 1)) ** 2
    place(fx, verb(x * 0.32, ROOM, 0.2), c['t'])

for c in C.get('count', []):       # the number rising, then it lands
    n = int(span(c) * SR); tn = tt(n); d = n / SR
    x = bp(noise(n), 150, 1100, 2) * (tn / d) ** 2.2 * 0.45
    x += sum(np.sin(2 * np.pi * mf(m) * tn) for m in (50, 57, 62)) / 3 * (tn / d) ** 2 * 0.45
    place(fx, verb(lp(x, 1400), HALL, 0.4) * 0.36, c['t'])
    m = int(2.2 * SR); tm = tt(m)
    hit = sum(np.sin(2 * np.pi * mf(q) * tm) for q in (38, 50, 57)) / 3 * np.exp(-tm * 1.7) * np.minimum(1, tm / 0.012)
    place(fx, verb(lp(hit, 650) * 0.52, HALL, 0.4), c['end'])

for c in C.get('weight', []):      # the low, felt thud of a loaded cart on a scale
    n = int(0.9 * SR); tn = tt(n)
    x = np.sin(2 * np.pi * np.cumsum(np.linspace(74, 36, n)) / SR) * np.exp(-tn * 6) * np.minimum(1, tn / 0.008)
    place(fx, verb(lp(x, 200) * 0.34 * c.get('gain', 1), ROOM, 0.3), c['t'])

for c in C.get('key', []):
    n = int(0.5 * SR); tn = tt(n)
    x = sum(a * np.sin(2 * np.pi * f * tn) * np.exp(-tn * dd)
            for f, a, dd in [(840, 1, 6), (1330, 0.6, 8), (2010, 0.3, 11), (2860, 0.12, 15)])
    place(fx, verb(lp(x * np.minimum(1, tn / 0.002), 3600) * 0.16, ROOM, 0.3), c['t'], pan=0.18)

for c in C.get('stamp', []):       # a rubber stamp on a desk
    n = int(0.35 * SR); tn = tt(n)
    x = lp(np.sin(2 * np.pi * np.cumsum(np.linspace(150, 70, n)) / SR) * np.exp(-tn * 34), 700)
    x += lp(noise(n), 900) * np.exp(-tn * 60) * 0.4
    place(fx, verb(x * 0.26 * c.get('gain', 1), ROOM, 0.25), c['t'], pan=0.2)

for c in C.get('sting', []):
    n = int(2.6 * SR); tn = tt(n)
    boom = lp(np.sin(2 * np.pi * np.cumsum(np.linspace(62, 30, n)) / SR) * np.exp(-tn * 1.3) * np.minimum(1, tn / 0.01), 160)
    cl = lp(sum(saw(mf(m), n, 0.006) for m in (50, 53, 57, 61)) / 4, 850) * np.minimum(1, tn / 0.06) * np.exp(-tn * 0.9)
    place(fx, verb(boom * 0.26 + cl * 0.18, HALL, 0.45) * c.get('gain', 1), c['t'])

for c in C.get('end', []):
    n = int(4.2 * SR); tn = tt(n)
    x = lp(np.sin(2 * np.pi * np.cumsum(np.linspace(55, 34, n)) / SR) * np.exp(-tn * 0.85) * np.minimum(1, tn / 0.02), 140)
    place(fx, verb(x * 0.28, HALL, 0.4), c['t'])

# ---------------- narration + duck ----------------
cands = [P / 'data/narration.wav', P / 'data/narration.flac', P / 'data/narration.mp3']
vf = next((x for x in cands if x.exists()), None)
if vf is None:
    sys.exit('no narration file in data/ — run: SKILL/scripts/py SKILL/scripts/voice.py .')
voice, vsr = sf.read(vf, always_2d=True)
if vsr != SR:
    n = int(len(voice) * SR / vsr)
    voice = np.stack([np.interp(np.linspace(0, len(voice) - 1, n), np.arange(len(voice)), voice[:, k]) for k in range(voice.shape[1])], 1)
voice = voice[:N]; voice = np.pad(voice, ((0, N - len(voice)), (0, 0)))
venv = lp(np.abs(voice).mean(1), 4, 1)
duck = 1 - 0.42 * np.clip(venv / (np.percentile(venv, 95) + 1e-9), 0, 1)
score *= duck[:, None]
fx *= (1 - 0.25 * (1 - duck) / 0.42)[:, None]

# ---------------- master ----------------
mix = voice * 1.0 + score * db(-13.0) + fx * db(-12.0)
mix = hp(mix, 30, 2)
mix = mix - 0.25 * (mix - lp(mix, 6000, 1))          # gentle top roll-off
rms = np.sqrt((mix ** 2).mean()); mix *= db(-19.0) / max(rms, 1e-9)
pk = np.abs(mix).max(); lim = db(-1.0)
if pk > lim:
    over = np.abs(mix) > 0.7 * lim
    mix = np.where(over, np.sign(mix) * (0.7 * lim + (np.abs(mix) - 0.7 * lim) / (1 + (np.abs(mix) - 0.7 * lim) / (0.3 * lim))), mix)
mix *= np.clip((DUR - t) / 0.4, 0, 1)[:, None]

(P / 'data/stems').mkdir(parents=True, exist_ok=True)
sf.write(P / 'data/mix.wav', mix.astype(np.float32), SR, subtype='PCM_24')
sf.write(P / 'data/stems/score.wav', (score * db(-13.0)).astype(np.float32), SR)
sf.write(P / 'data/stems/fx.wav', (fx * db(-12.0)).astype(np.float32), SR)
print(f'data/mix.wav {DUR:.2f}s  rms {20 * np.log10(np.sqrt((mix ** 2).mean())):.1f} dBFS  peak {20 * np.log10(np.abs(mix).max()):.1f} dBFS')
