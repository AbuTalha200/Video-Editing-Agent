// film.js — scene-05 (v1)
// Follows shared/editor-contract.md & shared/qa-rubric.md: pure function of `t`.
(function () {
  const W = 1080, H = 1920;
  const T0 = 19.78, T1 = 25.18;
  window.VH_SCENES = [{ name: "scene-05-v1", t0: T0, t1: T1 }];
  window.READY = false;

  const canvas = document.getElementById("stage");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false });

  window.renderOut = function renderOut(tLocal) {
    // Accept either global timeline time [T0..T1] or scene-local [0..T1-T0]
    const dur = T1 - T0;
    const t = (tLocal >= T0 - 0.001 && tLocal <= T1 + 0.5 && T0 > 0.01)
      ? Math.min(T1 - 0.001, Math.max(T0, tLocal))
      : T0 + Math.min(dur - 0.001, Math.max(0, tLocal));
    ctx.clearRect(0, 0, W, H);
    window.VH_SCENE_LIBRARY["scene-05"]["v1"](ctx, t);
  };

  window.addEventListener("message", function (ev) {
    if (ev.data && ev.data.type === "vh-seek" && window.READY) {
      window.renderOut(Number(ev.data.t) || 0);
    }
  });

  window.VH_SHOTS.preloadAssets("../../../scene-01/assets/refs", [109, 135]).then(function () {
    window.renderOut(0.35);
    window.READY = true;
  });
})();
