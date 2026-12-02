// design.js — Shared deterministic style tokens, word timings & math helpers
// Pure function contract: NO Date.now(), NO performance.now(), NO unseeded Math.random().
(function () {
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const prog = (t, s, d) => clamp((t - s) / Math.max(d, 0.0001), 0, 1);
  const lerp = (a, b, k) => a + (b - a) * k;

  // Deterministic seeded hash in [0, 1)
  function hash01(n) {
    let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Easing functions (pure functions of u in [0, 1])
  const ease = {
    lin: (u) => clamp(u, 0, 1),
    outExpo: (u) => {
      u = clamp(u, 0, 1);
      return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u);
    },
    outCubic: (u) => {
      u = clamp(u, 0, 1);
      return 1 - Math.pow(1 - u, 3);
    },
    io3: (u) => {
      u = clamp(u, 0, 1);
      return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    },
    in5: (u) => {
      u = clamp(u, 0, 1);
      return u * u * u * u * u;
    },
    spring: (u) => {
      u = clamp(u, 0, 1);
      if (u === 0 || u === 1) return u;
      return 1 - Math.exp(-6.5 * u) * Math.cos(9.5 * u);
    },
  };

  window.VH_DESIGN = {
    W: 1080,
    H: 1920,
    FPS: 30,
    DUR: 30.0,
    colors: {
      accent: "#E62620",
      accentBright: "#FF2A24",
      accentGlow: "rgba(230, 38, 32, 0.62)",
      paperCenter: "#EFEFEF",
      paperEdge: "#D4D4D4",
      gridMajor: "#5F5F5F",
      gridMinor: "#B8B8B8",
      swoosh: "#A6A6A6",
      graphiteInk: "#4D4D4D",
      graphiteGhost: "#B7B7B7",
      spotCenter: "#ECEBE9",
      spotEdge: "#BCB9B6",
      eclipseLightCenter: "#FFFFFF",
      eclipseLightMid: "#CBC6C8",
      eclipseLightCorner: "#756C6C",
      eclipseDark: "#050505",
      pureBlack: "#000000",
      white: "#FFFFFF",
      muted: "#7A7E82",
      inkDark: "#141414",
    },
    safeZone: { x0: 68, x1: 956, y0: 180, y1: 1580 },
    fonts: {
      poster: "'InterTight', sans-serif",
      serifIt: "'InstrumentSerifItalic', Georgia, serif",
      sans: "'PlusJakartaSans', sans-serif",
      script: "'KaushanScript', cursive",
      hand: "'CaveatBrush', cursive",
      micro: "'InterVar', sans-serif",
    },
    sceneRanges: [
      { id: "scene-01", name: "Hook: Behind-Head & Crimson Signal", t0: 0.0, t1: 6.12 },
      { id: "scene-02", name: "Lightbox Circle Wipe & 3D Stopwatch", t0: 6.12, t1: 9.6 },
      { id: "scene-03", name: "Graphite Setup & 3D Twin-Bell Clock", t0: 9.6, t1: 15.56 },
      { id: "scene-04", name: "Eclipse Moving Posters & Throws", t0: 15.56, t1: 19.78 },
      { id: "scene-05", name: "Lightbox Glass Card & Graphite 3D Tiles", t0: 19.78, t1: 25.18 },
      { id: "scene-06", name: "Signature Eclipse Corona Finale", t0: 25.18, t1: 30.0 },
    ],
    // Exact acoustic word onsets measured from audio/voiceover.wav
    words: {
      s1a: [["Most", 0.10], ["great", 0.44], ["ideas", 0.76], ["die", 1.27], ["in", 1.55], ["two", 1.86], ["seconds", 2.21]],
      s1b: [
        [["Not", 2.83], ["because", 3.06]],
        [["they're", 3.55], ["wrong", 3.93]],
      ],
      s1c: [
        [["every", 4.74], ["frame", 5.16]],
        [["looks", 5.51], ["loud", 5.76, "script"]],
      ],
      s2: [["Your", 6.21], ["brain", 6.47], ["gives", 6.70], ["a", 6.97], ["stranger", 7.21], ["two", 7.51], ["seconds", 7.73], ["before", 8.05], ["your", 8.50], ["thumb", 8.72], ["moves", 8.95], ["on", 9.26]],
      s3a_1: [[["Creators", 9.69], ["spend", 10.29]], [["six", 10.68], ["hours", 11.01]]],
      s3a_2: [[["stacking", 11.37]], [["random", 11.97, "script"], ["effects", 12.48]]],
      s3b_title1: [["when", 13.18], ["clarity", 13.43], ["only", 14.02]],
      s3b_title2: [["needs", 14.37], ["one", 14.67], ["anchor", 15.07]],
      s4a: { small: [["strip", 15.65], ["the", 15.96]], big: [["noise", 16.23]] },
      s4b: { small: [["one", 17.12], ["sharp", 17.50], ["image", 17.80]], big: [["bold", 19.09], ["claim", 19.34]] },
      s5_rows: [
        ["Hook fast", 21.57],
        ["Prove visually", 22.23],
        ["Cut wasted breath", 23.54],
      ],
      s5b_title1: [["cut", 23.54], ["every", 23.80]],
      s5b_title2: [["wasted", 24.35], ["breath", 24.74]],
      s6a: [[["When", 25.29], ["nothing", 25.51]], [["extra", 25.90], ["remains", 26.23]]],
      s6b: { small: [["impossible", 27.88], ["to", 28.39]], big: [["ignore", 28.63]] },
    },
    clamp,
    prog,
    lerp,
    hash01,
    ease,
  };
})();
