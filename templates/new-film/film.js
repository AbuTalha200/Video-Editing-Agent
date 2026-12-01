// film.js — the film. Frames are pure functions of t.
(function () {
  const D = window.VH_DESIGN;
  const S = window.VH_SHOTS;

  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  canvas.width = D.W;
  canvas.height = D.H;

  // Scene ranges, seconds. Keep in sync with DUR.
  window.VH_SCENES = [
    { name: "hook", t0: 0, t1: 3 },
    { name: "body", t0: 3, t1: 8 },
    { name: "end", t0: 8, t1: 10 },
  ];

  function drawHook(t) {
    const p = S.easeInOut(S.prog(t, 0, 3));
    ctx.fillStyle = D.bg;
    ctx.fillRect(0, 0, D.W, D.H);
    S.drawText(ctx, "Your hook here", D.W / 2, D.H / 2, 96, D.text, 800, "center");
    ctx.globalAlpha = p;
    S.drawText(ctx, "subtitle", D.W / 2, D.H / 2 + 90, 40, D.accent, 600, "center");
    ctx.globalAlpha = 1;
  }

  function drawBody(t) {
    ctx.fillStyle = D.surface;
    ctx.fillRect(0, 0, D.W, D.H);
    S.drawText(ctx, "Body scene", D.W / 2, D.H / 2, 80, D.text, 700, "center");
  }

  function drawEnd(t) {
    ctx.fillStyle = D.bg;
    ctx.fillRect(0, 0, D.W, D.H);
    S.drawText(ctx, "Thanks for watching", D.W / 2, D.H / 2, 72, D.text, 800, "center");
  }

  window.renderOut = function (t) {
    if (t < 3) drawHook(t);
    else if (t < 8) drawBody(t);
    else drawEnd(t);
  };

  window.READY = true;
})();
