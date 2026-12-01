// shots.js — small helpers used by film.js
window.VH_SHOTS = (function () {
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeInOut(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function prog(t, t0, t1) { return clamp((t - t0) / Math.max(0.0001, t1 - t0), 0, 1); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function drawText(ctx, txt, x, y, size, color, weight, align) {
    ctx.fillStyle = color;
    ctx.font = (weight || 700) + " " + size + "px Inter, system-ui, sans-serif";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, x, y);
  }
  return { clamp, easeInOut, prog, lerp, drawText };
})();
