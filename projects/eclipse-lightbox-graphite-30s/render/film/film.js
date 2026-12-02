// Master Assembled film.js — Builder Output (shared/editor-contract.md)
// Pure deterministic function of `t`: zero Date.now(), zero performance.now(), zero Math.random().
(function () {
  const W = 1080, H = 1920, DUR = 30.0;
  const D = window.VH_DESIGN;
  const PICKS = {
    "scene-01": "v3",
    "scene-02": "v3",
    "scene-03": "v3",
    "scene-04": "v3",
    "scene-05": "v3",
    "scene-06": "v3",
  };

  window.VH_SCENES = D.sceneRanges.map(function (s) {
    return { name: s.id + ":" + PICKS[s.id], t0: s.t0, t1: s.t1 };
  });
  window.READY = false;

  const canvas = document.getElementById("stage");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false });

  window.renderOut = function renderOut(t) {
    const time = D.clamp(Number(t) || 0, 0, DUR - 0.0005);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.filter = "none";
    ctx.shadowColor = "rgba(0,0,0,0)";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.letterSpacing = "0px";
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);

    let active = D.sceneRanges[D.sceneRanges.length - 1];
    for (let i = 0; i < D.sceneRanges.length; i++) {
      const sr = D.sceneRanges[i];
      if (time >= sr.t0 && time < sr.t1) {
        active = sr;
        break;
      }
    }
    const variantId = PICKS[active.id] || "v3";
    window.VH_SCENE_LIBRARY[active.id][variantId](ctx, time);
  };

  window.VH_SHOTS.preloadAssets("../../scenes/scene-01/assets/refs", [0, 152]).then(function () {
    // Warm up font glyph rasterization & WebGL shaders once across scenes before marking READY
    [0.5, 5.8, 8.0, 14.2, 16.2, 18.0, 22.0, 24.2, 28.6].forEach(function (tw) {
      window.renderOut(tw);
    });
    window.renderOut(0.0);
    window.READY = true;
  });
})();
