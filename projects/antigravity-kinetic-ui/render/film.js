(() => {
  const canvas = document.getElementById("film-canvas");
  const ctx = canvas.getContext("2d", { alpha: false, desynchronized: false });
  const W = 1080;
  const H = 1920;
  const C = window.VH_DESIGN.colors;
  const D = 30;
  const scenes = [
    { name: "A new kind of development platform", t0: 0, t1: 3.5, draw: window.ANTI_SCENES.drawHook },
    { name: "You set the direction", t0: 3.5, t1: 7.5, draw: window.ANTI_SCENES.drawIntent },
    { name: "Agents move the work forward", t0: 7.5, t1: 13.5, draw: window.ANTI_SCENES.drawParallel },
    { name: "Plan, execute, verify", t0: 13.5, t1: 19.5, draw: window.ANTI_SCENES.drawWorkflow },
    { name: "Editor, terminal, browser", t0: 19.5, t1: 24.5, draw: window.ANTI_SCENES.drawSurfaces },
    { name: "See the work", t0: 24.5, t1: 27.4, draw: window.ANTI_SCENES.drawProof },
    { name: "Build in the agent-first era", t0: 27.4, t1: 30, draw: window.ANTI_SCENES.drawClose }
  ];

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const ease = (v) => 1 - Math.pow(1 - clamp(v), 3);

  function background(t, sceneIndex) {
    ctx.fillStyle = C.canvas;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(748, 720, 24, 748, 720, 980);
    glow.addColorStop(0, "rgba(131,183,255,0.095)");
    glow.addColorStop(0.48, "rgba(131,183,255,0.032)");
    glow.addColorStop(1, "rgba(11,14,20,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const secondary = ctx.createRadialGradient(176, 1488, 0, 176, 1488, 690);
    secondary.addColorStop(0, "rgba(184,243,107,0.055)");
    secondary.addColorStop(1, "rgba(11,14,20,0)");
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = "rgba(154,165,181,0.045)";
    ctx.lineWidth = 1;
    const offset = (t * 8) % 96;
    for (let x = -96 + offset; x < W + 96; x += 96) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 96) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();

    if (sceneIndex !== 6) {
      const progress = t / D;
      ctx.fillStyle = "rgba(154,165,181,0.18)";
      ctx.fillRect(88, 114, 904, 2);
      ctx.fillStyle = C.accent;
      ctx.fillRect(88, 114, 904 * progress, 2);
    }
  }

  function chrome(t, sceneIndex) {
    if (sceneIndex === 6) return;
    const scene = scenes[sceneIndex];
    const alpha = ease((t - scene.t0) / 0.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `600 18px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.fillStyle = C.muted;
    ctx.textBaseline = "alphabetic";
    ctx.letterSpacing = "2px";
    ctx.fillText("GOOGLE ANTIGRAVITY  /  PRODUCT FILM", 90, 78);
    ctx.textAlign = "right";
    ctx.fillStyle = C.text;
    ctx.fillText(`${String(sceneIndex + 1).padStart(2, "0")}  /  07`, 990, 78);
    ctx.restore();
  }

  function renderOut(time) {
    const t = clamp(Number(time) || 0, 0, D - 1 / 60);
    const sceneIndex = Math.max(0, scenes.findIndex((s) => t >= s.t0 && t < s.t1));
    const scene = scenes[sceneIndex];
    const local = t - scene.t0;
    const p = clamp(local / (scene.t1 - scene.t0));
    background(t, sceneIndex);
    scene.draw(ctx, p, local, t);
    chrome(t, sceneIndex);

    if (sceneIndex > 0) {
      const reveal = ease(local / 0.19);
      if (reveal < 1) {
        ctx.fillStyle = `rgba(11,14,20,${(1 - reveal) * 0.42})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  window.renderOut = renderOut;
  window.READY = false;
  window.VH_SCENES = scenes.map(({ name, t0, t1 }) => ({ name, t0, t1 }));
  window.VH_DESIGN = window.VH_DESIGN;

  document.fonts.ready.then(() => {
    document.fonts.load('750 84px "Plus Jakarta Sans"').then(() => {
      window.READY = true;
      renderOut(0);
      if (new URLSearchParams(location.search).has("preview")) {
        const started = performance.now();
        const play = (now) => {
          renderOut(((now - started) / 1000) % D);
          requestAnimationFrame(play);
        };
        requestAnimationFrame(play);
      }
    });
  });
})();
