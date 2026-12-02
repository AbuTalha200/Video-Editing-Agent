(() => {
  const C = window.VH_DESIGN.colors;
  const TAU = Math.PI * 2;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const out = (v) => 1 - Math.pow(1 - clamp(v), 3);
  const mix = (a, b, p) => a + (b - a) * clamp(p);

  function roundRect(ctx, x, y, w, h, r, fill, stroke = null, lineWidth = 1) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }

  function text(ctx, value, x, y, size, color = C.text, weight = 600, align = "left", alpha = 1, tracking = 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${weight} ${size}px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = color;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${tracking}px`;
    ctx.fillText(value, x, y);
    ctx.restore();
  }

  function line(ctx, x1, y1, x2, y2, color = C.border, width = 2, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function dot(ctx, x, y, r, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function pill(ctx, x, y, label, color = C.accent, bg = "rgba(184,243,107,.09)") {
    ctx.save();
    ctx.font = `600 24px "Plus Jakarta Sans", Arial, sans-serif`;
    const w = ctx.measureText(label).width + 34;
    roundRect(ctx, x, y - 30, w, 42, 21, bg, "rgba(184,243,107,.20)", 1.5);
    text(ctx, label, x + w / 2, y, 19, color, 650, "center", 1, 1.2);
    ctx.restore();
  }

  function card(ctx, x, y, w, h, radius = 28, glow = false) {
    ctx.save();
    if (glow) {
      ctx.shadowColor = "rgba(131,183,255,.11)";
      ctx.shadowBlur = 34;
    }
    roundRect(ctx, x, y, w, h, radius, C.surface, C.border, 2);
    ctx.restore();
  }

  function heading(ctx, line1, line2, y = 620, size = 68) {
    text(ctx, line1, 88, y, size, C.text, 750);
    if (line2) text(ctx, line2, 88, y + size + 18, size, C.text, 750);
  }

  function drawHook(ctx, p) {
    const titles = ["A NEW KIND OF", "DEVELOPMENT", "PLATFORM"];
    const sizes = [72, 98, 106];
    const ys = [745, 870, 1000];
    titles.forEach((title, i) => {
      const q = out((p * 3.4) - i * 0.34);
      ctx.save();
      ctx.beginPath();
      const revealW = mix(0, 900, q);
      ctx.rect(80, ys[i] - sizes[i] - 15, revealW, sizes[i] + 38);
      ctx.clip();
      text(ctx, title, 88 + (1 - q) * 28, ys[i], sizes[i], C.text, 750, "left", q, i === 1 ? -1.5 : 0);
      ctx.restore();
    });
    const bar = out((p - 0.16) / 0.45);
    roundRect(ctx, 90, 1080, 670 * bar, 8, 4, C.accent);
    const meta = out((p - 0.48) / 0.25);
    text(ctx, "AGENTIC DEVELOPMENT PLATFORM", 92, 1165, 25, C.muted, 600, "left", meta, 2.2);
    text(ctx, "A NEW WORKFLOW FOR BUILDING", 92, 1223, 22, C.blue, 600, "left", meta, 2.8);
    dot(ctx, 916, 894, 150, C.accent, 0.018 + 0.012 * Math.sin(p * TAU * 1.4));
    ctx.save();
    ctx.strokeStyle = "rgba(184,243,107,.26)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(916, 894, 188 + 8 * Math.sin(p * TAU), -1.8, 1.6);
    ctx.stroke();
    ctx.restore();
    line(ctx, 832, 894, 1000, 894, C.accent, 2, 0.22);
  }

  function drawIntent(ctx, p) {
    const q = out(p * 3.2);
    heading(ctx, "YOU SET THE", "DIRECTION.", 638, 78);
    text(ctx, "Describe the outcome. Keep the intent yours.", 92, 845, 28, C.muted, 500, "left", out((p - 0.18) * 2));
    const y = mix(1090, 1010, q);
    card(ctx, 86, y, 908, 430, 30, true);
    text(ctx, "EXAMPLE REQUEST", 126, y + 76, 21, C.blue, 650, "left", q, 2.2);
    line(ctx, 126, y + 108, 952, y + 108, C.border, 2, q);
    text(ctx, "Design a refined product launch page.", 126, y + 199, 33, C.text, 550, "left", q);
    text(ctx, "Make the workflow easy to understand.", 126, y + 254, 31, C.muted, 500, "left", q);
    if (p < 0.9 && Math.floor(p * 12) % 2 === 0) roundRect(ctx, 126 + Math.min(p * 500, 490), y + 293, 3, 34, C.accent);
    roundRect(ctx, 126, y + 344, 248, 54, 18, "rgba(184,243,107,.12)", "rgba(184,243,107,.25)", 1);
    text(ctx, "SET THE DIRECTION", 250, y + 379, 18, C.accent, 650, "center", q, 1.1);
    text(ctx, "Illustrative mockup — not a product screenshot", 90, 1548, 20, C.muted, 500, "left", q * 0.8);
  }

  function drawParallel(ctx, p) {
    heading(ctx, "AGENTS MOVE THE", "WORK FORWARD.", 560, 66);
    text(ctx, "ONE PROJECT  /  DISTINCT TASKS  /  PARALLEL MOTION", 92, 765, 21, C.muted, 600, "left", 1, 1.5);
    const tasks = [
      ["Map the project", "Exploring the structure", C.blue],
      ["Draft the interface", "Building a clear first pass", C.accent],
      ["Review browser behavior", "Checking the interaction", "#B6A2FF"]
    ];
    tasks.forEach((item, i) => {
      const progress = out((p * 2.8) - i * 0.2);
      const taskProgress = clamp(p * 1.18 - i * 0.24);
      const x = mix(116, 88, progress);
      const y = 835 + i * 248;
      card(ctx, x, y, 904, 204, 24, i === 1 && p > 0.25 && p < 0.85);
      dot(ctx, x + 42, y + 54, 8, item[2], progress);
      text(ctx, `TASK 0${i + 1}`, x + 70, y + 61, 18, C.muted, 650, "left", progress, 1.4);
      text(ctx, item[0], x + 40, y + 120, 30, C.text, 650, "left", progress);
      text(ctx, item[1], x + 40, y + 161, 21, C.muted, 500, "left", progress);
      roundRect(ctx, x + 644, y + 41, 216, 6, 3, C.faint);
      roundRect(ctx, x + 644, y + 41, 216 * taskProgress, 6, 3, item[2]);
      text(ctx, taskProgress > 0.86 ? "READY TO REVIEW" : "IN PROGRESS", x + 860, y + 82, 15, item[2], 650, "right", progress, 0.8);
    });
    text(ctx, "Illustrative tasks — no agent count or performance claim", 90, 1653, 18, C.muted, 500, "left", 0.85);
  }

  function drawWorkflow(ctx, p) {
    heading(ctx, "PLAN. EXECUTE.", "VERIFY.", 560, 72);
    text(ctx, "A reviewable loop — not a black box.", 92, 792, 27, C.muted, 500, "left", 1);
    const steps = [
      ["PLAN", "Make the next steps visible", C.blue],
      ["EXECUTE", "Work across the needed surfaces", C.accent],
      ["VERIFY", "Inspect the result and evidence", "#B6A2FF"]
    ];
    const active = Math.min(2, Math.floor(p * 3));
    line(ctx, 147, 936, 147, 1458, C.border, 4, 1);
    steps.forEach((item, i) => {
      const y = 880 + i * 270;
      const state = i < active ? 1 : i === active ? out((p * 3) % 1) : 0.25;
      const isActive = i === active;
      card(ctx, 208, y, 784, 208, 26, isActive);
      ctx.save();
      ctx.lineWidth = 4;
      ctx.strokeStyle = i <= active ? item[2] : C.border;
      ctx.beginPath();
      ctx.arc(147, y + 76, 33, 0, TAU);
      ctx.stroke();
      if (i < active) {
        line(ctx, 132, y + 77, 143, y + 89, item[2], 5);
        line(ctx, 143, y + 89, 164, y + 63, item[2], 5);
      } else if (isActive) {
        ctx.strokeStyle = item[2];
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(147, y + 76, 33, -Math.PI / 2, -Math.PI / 2 + TAU * state);
        ctx.stroke();
      } else {
        dot(ctx, 147, y + 76, 5, C.muted, 0.65);
      }
      ctx.restore();
      text(ctx, item[0], 252, y + 88, 31, isActive ? C.text : C.muted, 750);
      text(ctx, item[1], 252, y + 143, 22, C.muted, 500);
      if (isActive) pill(ctx, 777, y + 83, "ACTIVE", item[2], "rgba(131,183,255,.08)");
    });
    text(ctx, "Progress is illustrative; actual tasks vary by request.", 90, 1682, 18, C.muted, 500, "left", 0.8);
  }

  function drawEditor(ctx, x, y, w, h, p) {
    card(ctx, x, y, w, h, 23, p > 0.25);
    text(ctx, "EDITOR", x + 34, y + 54, 20, C.blue, 700, "left", 1, 2);
    const lines = ["function explain(workflow) {", "  return plan.map(step =>", "    verify(step, browser)", "  )", "}"];
    lines.forEach((s, i) => {
      text(ctx, String(i + 1).padStart(2, "0"), x + 40, y + 104 + i * 35, 17, C.muted, 500, "left", 0.55);
      text(ctx, s, x + 87, y + 104 + i * 35, 20, i === 0 ? C.accent : C.text, 500, "left", 0.87);
    });
    roundRect(ctx, x + w - 38, y + 28, 7, h - 56, 4, C.faint);
    roundRect(ctx, x + w - 38, y + 28, 7, (h - 56) * clamp(p * 1.3), 4, C.blue);
  }

  function drawTerminal(ctx, x, y, w, h, p) {
    card(ctx, x, y, w, h, 23, p > 0.48);
    text(ctx, "TERMINAL", x + 34, y + 54, 20, C.accent, 700, "left", 1, 2);
    dot(ctx, x + w - 104, y + 44, 7, "#FF8A80", 0.8);
    dot(ctx, x + w - 78, y + 44, 7, "#FFD28A", 0.8);
    dot(ctx, x + w - 52, y + 44, 7, C.accent, 0.8);
    text(ctx, "> run verification", x + 38, y + 112, 22, C.text, 550);
    text(ctx, "Checking the browser flow…", x + 38, y + 158, 20, C.muted, 500);
    const n = Math.floor(clamp((p - 0.35) * 3) * 18);
    roundRect(ctx, x + 38, y + 194, 360, 6, 3, C.faint);
    roundRect(ctx, x + 38, y + 194, 360 * n / 18, 6, 3, C.accent);
  }

  function drawBrowser(ctx, x, y, w, h, p) {
    card(ctx, x, y, w, h, 23, p > 0.7);
    text(ctx, "BROWSER", x + 34, y + 52, 20, "#B6A2FF", 700, "left", 1, 2);
    roundRect(ctx, x + 34, y + 75, w - 68, h - 111, 14, "#10151E", C.border, 1);
    roundRect(ctx, x + 52, y + 91, 16, 16, 8, C.accent, null);
    roundRect(ctx, x + 78, y + 96, w - 186, 7, 4, C.faint);
    roundRect(ctx, x + 52, y + 138, 218, 11, 6, C.text, null);
    roundRect(ctx, x + 52, y + 160, 340, 7, 4, C.muted, null);
    roundRect(ctx, x + 52, y + 182, 290, 7, 4, C.muted, null);
    roundRect(ctx, x + 52, y + 207, 132, 25, 8, "rgba(184,243,107,.18)", "rgba(184,243,107,.3)", 1);
  }

  function drawSurfaces(ctx, p) {
    heading(ctx, "EDITOR.", "TERMINAL. BROWSER.", 486, 65);
    const q1 = out(p * 3.0);
    const q2 = out((p - 0.13) * 3.0);
    const q3 = out((p - 0.26) * 3.0);
    drawEditor(ctx, 90, mix(790, 760, q1), 900, 280, q1);
    drawTerminal(ctx, 90, mix(1107, 1075, q2), 900, 280, q2);
    drawBrowser(ctx, 90, mix(1424, 1390, q3), 900, 300, q3);
  }

  function drawArtifact(ctx, x, y, w, h, kind, p) {
    card(ctx, x, y, w, h, 24, p > 0.2);
    const colors = { plan: C.blue, capture: C.accent, walkthrough: "#B6A2FF" };
    const accent = colors[kind];
    roundRect(ctx, x + 28, y + 30, 102, h - 60, 16, "#10151E", C.border, 1);
    if (kind === "plan") {
      for (let i = 0; i < 3; i++) {
        dot(ctx, x + 48, y + 64 + i * 36, 7, accent, 0.95 - i * 0.12);
        roundRect(ctx, x + 67, y + 58 + i * 36, 44 + i * 5, 8, 4, C.muted, null, 0.34);
      }
    } else if (kind === "capture") {
      roundRect(ctx, x + 42, y + 49, 74, 69, 11, "#19212D", C.border, 1);
      roundRect(ctx, x + 52, y + 62, 52, 6, 3, accent, null, 0.9);
      roundRect(ctx, x + 52, y + 78, 45, 5, 3, C.muted, null, 0.7);
      roundRect(ctx, x + 52, y + 91, 35, 5, 3, C.muted, null, 0.55);
    } else {
      roundRect(ctx, x + 42, y + 48, 74, 72, 11, "#19212D", C.border, 1);
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + 79, y + 84, 17, -1.1, 1.1);
      ctx.stroke();
      ctx.restore();
      dot(ctx, x + 79, y + 84, 5, accent);
    }
    text(ctx, kind === "plan" ? "IMPLEMENTATION PLAN" : kind === "capture" ? "BROWSER CAPTURE" : "WALKTHROUGH", x + 158, y + 64, 22, C.text, 700, "left", p, 1.2);
    text(ctx, kind === "plan" ? "Steps and intent, ready to inspect" : kind === "capture" ? "A visual record of browser behavior" : "A concise review of what changed", x + 158, y + 108, 19, C.muted, 500, "left", p);
    line(ctx, x + 158, y + h - 44, x + w - 34, y + h - 44, C.border, 1.5, p);
    text(ctx, "ILLUSTRATIVE ARTIFACT", x + 158, y + h - 18, 14, accent, 650, "left", p, 1.5);
  }

  function drawProof(ctx, p) {
    heading(ctx, "SEE THE WORK.", "", 640, 82);
    text(ctx, "Artifacts make review tangible.", 92, 730, 27, C.muted, 500);
    const q = out(p * 2.8);
    const startY = mix(860, 815, q);
    drawArtifact(ctx, 86, startY, 908, 194, "plan", q);
    drawArtifact(ctx, 86, startY + 220, 908, 194, "capture", q);
    drawArtifact(ctx, 86, startY + 440, 908, 194, "walkthrough", q);
    text(ctx, "Examples only — no test results or user data shown", 90, 1629, 18, C.muted, 500, "left", 0.82);
  }

  function drawClose(ctx, p) {
    const q = out(p * 2.1);
    const cx = 540, cy = 888;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(mix(-0.3, 0, q));
    ctx.strokeStyle = "rgba(184,243,107,.24)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 310, 106, 0, 0, TAU * 0.8);
    ctx.stroke();
    ctx.restore();
    const orbitProgress = Math.min(p, 0.42);
    dot(ctx, cx + 286 * Math.cos(orbitProgress * TAU), cy + 98 * Math.sin(orbitProgress * TAU), 8, C.accent, 0.9 * q);
    text(ctx, "GOOGLE", cx, 790, 28, C.muted, 650, "center", q, 6);
    text(ctx, "ANTIGRAVITY", cx, 916, 84, C.text, 750, "center", q, 0.8);
    roundRect(ctx, 376, 974, 328 * q, 7, 4, C.accent);
    text(ctx, "BUILD IN THE AGENT-FIRST ERA", cx, 1074, 31, C.text, 600, "center", q, 1.7);
    text(ctx, "DEVELOPMENT, IN MOTION", cx, 1510, 19, C.muted, 600, "center", q * 0.85, 3);
  }

  window.ANTI_SCENES = {
    drawHook,
    drawIntent,
    drawParallel,
    drawWorkflow,
    drawSurfaces,
    drawProof,
    drawClose
  };
})();
