/**
 * Google Antigravity — "LIFTOFF" 60fps Studio Motion Engine
 *
 * Style: Kinetic UI Motion (Skill #27) x Official antigravity.google Design System
 * Specs: 1920x1080 (16:9) | 22.0s (1,320 frames @ 60fps) | Pure deterministic function of t
 * Supports 3 genuinely different motion variants (A, B, C) for each of the 6 scenes!
 *
 * Implements shared/editor-contract.md:
 *   window.renderOut(t), window.renderOutAsync(t), window.READY, window.VH_SCENES, window.VH_DESIGN
 */
(function () {
  "use strict";

  const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => clamp((v - a) / Math.max(1e-6, b - a));
  const expoOut = (t) => { const u = clamp(t); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); };
  const expoIn = (t) => { const u = clamp(t); return u <= 0 ? 0 : Math.pow(2, 10 * (u - 1)); };
  const cubicOut = (t) => { const u = clamp(t); return 1 - Math.pow(1 - u, 3); };
  const quintInOut = (t) => {
    const u = clamp(t);
    return u < 0.5 ? 16 * Math.pow(u, 5) : 1 - Math.pow(-2 * u + 2, 5) / 2;
  };
  const backOut = (t, s = 1.65) => { const u = clamp(t) - 1; return 1 + u * u * ((s + 1) * u + s); };
  const springPop = (t) => {
    const u = clamp(t);
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    return 1 - Math.exp(-7.5 * u) * Math.cos(14 * u);
  };

  // Deterministic PRNG (zero Math.random / zero Date.now)
  function hash01(n) {
    let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function rrect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // Official Google Antigravity Prism Curved "A" Arch Glyph
  function drawAntigravityGlyph(ctx, cx, cy, size, mode = "prism", alpha = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;
    const s = size / 100;
    ctx.scale(s, s);

    if (mode === "prism") {
      const g = ctx.createLinearGradient(-46, 44, 46, -46);
      g.addColorStop(0.0, "#4285F4");
      g.addColorStop(0.36, "#34A853");
      g.addColorStop(0.68, "#FBBC05");
      g.addColorStop(1.0, "#EA4335");
      ctx.fillStyle = g;
      ctx.shadowColor = "rgba(66,133,244,0.38)";
      ctx.shadowBlur = 24;
    } else if (mode === "white") {
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "rgba(255,255,255,0.45)";
      ctx.shadowBlur = 28;
    } else {
      ctx.fillStyle = "#1A73E8";
      ctx.shadowBlur = 0;
    }

    // Smooth arch silhouette matching official antigravity.google logo
    ctx.beginPath();
    ctx.moveTo(-44, 46);
    ctx.bezierCurveTo(-24, 10, -14, -46, 0, -46);
    ctx.bezierCurveTo(14, -46, 24, 10, 44, 46);
    ctx.bezierCurveTo(32, 46, 24, 42, 18, 28);
    ctx.bezierCurveTo(10, 10, 5, -10, 0, -10);
    ctx.bezierCurveTo(-5, -10, -10, 10, -18, 28);
    ctx.bezierCurveTo(-24, 42, -32, 46, -44, 46);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Crisp macOS vector pointer cursor
  function drawCursor(ctx, x, y, scale = 1, clickRipple = 0) {
    ctx.save();
    ctx.translate(x, y);
    if (clickRipple > 0.01) {
      ctx.beginPath();
      ctx.arc(4, 4, 14 + 34 * clickRipple, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(26,115,232,${0.65 * (1 - clickRipple)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.scale(scale, scale);
    ctx.shadowColor = "rgba(15,23,42,0.35)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 34);
    ctx.lineTo(9, 25);
    ctx.lineTo(16, 38);
    ctx.lineTo(22, 35);
    ctx.lineTo(15, 22);
    ctx.lineTo(27, 22);
    ctx.closePath();
    ctx.fillStyle = "#121317";
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }

  // Upward-drifting cobalt anti-gravity dashes (signature from official antigravity.google hero)
  function drawAntigravityParticles(ctx, W, H, t, count = 42, speed = 58, color = "#4285F4", opacity = 0.55) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const rx = hash01(i * 13 + 1);
      const ry = hash01(i * 29 + 7);
      const sz = 0.65 + hash01(i * 41 + 3) * 0.9;
      const spd = speed * (0.65 + hash01(i * 19 + 5) * 0.9);
      const x = rx * W + Math.sin(t * 1.1 + i * 2.3) * 14;
      const y = ((ry * H - t * spd) % (H + 80) + (H + 80)) % (H + 80) - 40;
      const ang = (hash01(i * 7 + 2) - 0.5) * 0.75;
      const fade = Math.sin(clamp(y / H) * Math.PI);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.globalAlpha = opacity * (0.35 + 0.65 * fade);
      ctx.fillStyle = i % 7 === 0 ? "#1A73E8" : color;
      rrect(ctx, -2 * sz, -7 * sz, 4 * sz, 14 * sz, 2 * sz);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Draw text with subtle multi-sample horizontal motion blur when velocity is high
  function drawMotionBlurText(ctx, text, x, y, vx, fillStyle, alpha = 1) {
    const absV = Math.abs(vx);
    if (absV < 1.5) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fillStyle;
      ctx.fillText(text, x, y);
      return;
    }
    const samples = 5;
    const spread = Math.min(34, absV * 0.22);
    for (let i = 0; i < samples; i++) {
      const f = (i / (samples - 1) - 0.5) * 2;
      const weight = i === 2 ? 0.45 : 0.14;
      ctx.globalAlpha = alpha * weight;
      ctx.fillStyle = fillStyle;
      ctx.fillText(text, x - Math.sign(vx) * f * spread, y);
    }
  }

  const SCENES_META = [
    { id: "01", name: "Weightless Hook", t0: 0.0, t1: 2.4 },
    { id: "02", name: "Cursor-Tracked Prompt", t0: 2.4, t1: 6.0 },
    { id: "03", name: "5 Parallel Agents", t0: 6.0, t1: 9.8 },
    { id: "04", name: "Three-Surface Dive", t0: 9.8, t1: 14.6 },
    { id: "05", name: "Verifiable Artifacts", t0: 14.6, t1: 18.4 },
    { id: "06", name: "Liftoff Brand Outro", t0: 18.4, t1: 22.0 },
  ];

  class AntigravityFilm {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.W = 1920;
      this.H = 1080;
      this.canvas.width = this.W;
      this.canvas.height = this.H;
      this.duration = 22.0;
      this.fps = 60;
      this.variants = Object.assign(
        { "01": "B", "02": "B", "03": "A", "04": "B", "05": "C", "06": "C" },
        opts.variants || {}
      );
      this.onlyScene = opts.onlyScene || null; // optional isolate single scene for preview.html
    }

    setVariant(sceneId, v) {
      this.variants[sceneId] = v;
    }

    renderOut(t) {
      const ctx = this.ctx, W = this.W, H = this.H;
      const clampedT = clamp(Number(t) || 0, 0, this.duration);
      const meta = this.onlyScene
        ? SCENES_META.find((s) => s.id === this.onlyScene) || SCENES_META[0]
        : SCENES_META.find((s) => clampedT >= s.t0 && clampedT < s.t1) || SCENES_META[SCENES_META.length - 1];

      const lt = clamp(clampedT - meta.t0, 0, meta.t1 - meta.t0);
      const dur = meta.t1 - meta.t0;
      const p = clamp(lt / dur);
      const variant = this.variants[meta.id] || "B";

      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (meta.id === "01") this.scene01(ctx, W, H, clampedT, lt, dur, p, variant);
      else if (meta.id === "02") this.scene02(ctx, W, H, clampedT, lt, dur, p, variant);
      else if (meta.id === "03") this.scene03(ctx, W, H, clampedT, lt, dur, p, variant);
      else if (meta.id === "04") this.scene04(ctx, W, H, clampedT, lt, dur, p, variant);
      else if (meta.id === "05") this.scene05(ctx, W, H, clampedT, lt, dur, p, variant);
      else this.scene06(ctx, W, H, clampedT, lt, dur, p, variant);
      ctx.restore();
    }

    async renderOutAsync(t) {
      this.renderOut(t);
    }

    drawSnowCanvas(ctx, W, H, rays = false, rayAlpha = 0.25) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.65, "#F8F9FA");
      g.addColorStop(1, "#EEF3FB");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      if (rays) {
        ctx.save();
        const rg = ctx.createRadialGradient(W * 0.5, H * 0.22, 40, W * 0.5, H * 0.45, W * 0.72);
        rg.addColorStop(0, `rgba(147,197,253,${rayAlpha})`);
        rg.addColorStop(0.55, `rgba(66,133,244,${rayAlpha * 0.32})`);
        rg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    drawObsidianCanvas(ctx, W, H, accentX = 0.5, accentY = 0.48, glowAlpha = 0.22) {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#0A0C12");
      g.addColorStop(1, "#121622");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      const rg = ctx.createRadialGradient(W * accentX, H * accentY, 20, W * accentX, H * accentY, W * 0.54);
      rg.addColorStop(0, `rgba(26,115,232,${glowAlpha})`);
      rg.addColorStop(0.5, `rgba(56,189,248,${glowAlpha * 0.35})`);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }

    // =========================================================================
    // SCENE 01 (0.0 - 2.4s): WEIGHTLESS HOOK
    // =========================================================================
    scene01(ctx, W, H, t, lt, dur, p, variant) {
      this.drawSnowCanvas(ctx, W, H, variant === "C", 0.22);

      if (variant === "A") {
        // Variant A: Swiss Editorial Minimal (precision hairline grid + clean typographic wipe)
        const inP = expoOut(invLerp(0.0, 0.75, lt));
        const outP = quintInOut(invLerp(1.85, 2.35, lt));
        ctx.strokeStyle = "rgba(18,19,23,0.08)";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(140, 140); ctx.lineTo(W - 140, 140); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(140, H - 140); ctx.lineTo(W - 140, H - 140); ctx.stroke();

        ctx.font = "600 18px ui-monospace, monospace";
        ctx.fillStyle = "#64748B";
        ctx.textAlign = "left";
        ctx.fillText("GOOGLE ANTIGRAVITY  ·  AGENT-FIRST IDE", 140, 118);
        ctx.textAlign = "right";
        ctx.fillText("01 / 06", W - 140, 118);

        ctx.save();
        ctx.globalAlpha = 1 - outP;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "300 94px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#45474D";
        ctx.fillText("Coding had", W / 2 - (1 - inP) * 160, H * 0.43);

        ctx.font = "800 168px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#121317";
        ctx.fillText("gravity.", W / 2 + (1 - inP) * 210, H * 0.57);
        ctx.restore();

        if (outP > 0.2) {
          const cp = expoOut((outP - 0.2) / 0.8);
          ctx.fillStyle = "#1A73E8";
          rrect(ctx, W / 2 - 2.5, H / 2 - 42 * cp, 5, 84 * cp, 2.5);
          ctx.fill();
        }
        return;
      }

      if (variant === "C") {
        // Variant C: Dimensional 3D Depth Planes + Large Translucent Prism Arch
        drawAntigravityParticles(ctx, W, H, t, 56, 95, "#4285F4", 0.55);
        const inP = expoOut(invLerp(0, 0.8, lt));
        const liftP = quintInOut(invLerp(1.5, 2.35, lt));
        drawAntigravityGlyph(ctx, W / 2, H * 0.52 - liftP * 110, 420 * (0.85 + 0.15 * inP), "prism", 0.14 * (1 - liftP * 0.6));

        ctx.save();
        ctx.translate(W / 2, H * 0.5 - liftP * 90);
        const sc = lerp(0.86, 1.04, inP) * lerp(1, 0.72, liftP);
        ctx.scale(sc, sc);
        ctx.globalAlpha = 1 - liftP;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "300 96px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#45474D";
        ctx.fillText("Coding had", 0, -76);
        ctx.font = "800 176px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#121317";
        ctx.shadowColor = "rgba(26,115,232,0.18)";
        ctx.shadowBlur = 32;
        ctx.fillText("gravity.", 0, 56);
        ctx.restore();

        if (liftP > 0.35) {
          const cp = backOut((liftP - 0.35) / 0.65);
          ctx.fillStyle = "#1A73E8";
          rrect(ctx, W / 2 - 3, H / 2 - 48 * cp, 6, 96 * cp, 3);
          ctx.fill();
        }
        return;
      }

      // Variant B (RECOMMENDED): True Physical Gravity Drop -> Weightless Antigravity Lift -> 2px Caret Morph
      const liftStart = 1.25;
      const liftP = quintInOut(invLerp(liftStart, 2.08, lt));
      const particleSpeed = lerp(24, 240, liftP);
      drawAntigravityParticles(ctx, W, H, t, 46, particleSpeed, "#4285F4", lerp(0.32, 0.72, liftP));

      const topIn = expoOut(invLerp(0.0, 0.58, lt));
      const dropP = invLerp(0.16, 0.62, lt);
      // Heavy gravity drop curve with slight floor squash at 0.62s
      const gravityY = dropP < 1
        ? lerp(-110, 18, dropP * dropP * dropP)
        : lerp(18, 0, expoOut(invLerp(0.62, 0.88, lt)));
      const impactSquash = lt > 0.56 && lt < 0.86
        ? 1 - 0.08 * Math.sin(invLerp(0.56, 0.86, lt) * Math.PI)
        : 1;

      const morphCollapse = expoOut(invLerp(1.72, 2.24, lt));
      const textAlpha = 1 - expoOut(invLerp(1.62, 2.05, lt));

      if (textAlpha > 0.01) {
        ctx.save();
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        // "Coding had" with horizontal motion blur on entry
        const vx1 = (1 - topIn) * 140;
        ctx.font = "300 92px 'PlusJakartaSans', sans-serif";
        drawMotionBlurText(ctx, "Coding had", W / 2 - (1 - topIn) * 180, H * 0.42 - liftP * 140, vx1, "#45474D", topIn * textAlpha);

        // "gravity." drops physically then lifts weightlessly upward
        ctx.save();
        ctx.translate(W / 2, H * 0.56 + gravityY - liftP * 165);
        ctx.scale(lerp(1 / Math.sqrt(impactSquash), 0.14, morphCollapse), impactSquash * lerp(1, 0.7, morphCollapse));
        ctx.font = "800 174px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#121317";
        ctx.globalAlpha = clamp(dropP * 2.2) * textAlpha;
        ctx.fillText("gravity.", 0, 0);
        ctx.restore();
        ctx.restore();
      }

      // Morph into crisp 2px blue blinking caret ready to expand into Beat 2 prompt bar
      if (lt > 1.75) {
        const cp = backOut(invLerp(1.75, 2.15, lt));
        const blink = Math.sin(lt * 18) > -0.4 ? 1 : 0.35;
        ctx.save();
        ctx.globalAlpha = cp * blink;
        ctx.fillStyle = "#1A73E8";
        ctx.shadowColor = "rgba(26,115,232,0.45)";
        ctx.shadowBlur = 18;
        rrect(ctx, W / 2 - 2.5, H / 2 - 44 * cp, 5, 88 * cp, 2.5);
        ctx.fill();
        ctx.restore();
      }
    }

    // =========================================================================
    // SCENE 02 (2.4 - 6.0s): CURSOR-TRACKED AGENT MANAGER PROMPT
    // =========================================================================
    scene02(ctx, W, H, t, lt, dur, p, variant) {
      this.drawSnowCanvas(ctx, W, H, variant === "C", 0.18);
      drawAntigravityParticles(ctx, W, H, t, 24, 34, "#4285F4", 0.25);

      const promptStr = "Build, test & ship checkout flow";
      const expandP = expoOut(invLerp(0.0, 0.55, lt));
      const typeStart = 0.42, typeEnd = 2.45;
      const typeProgress = clamp(invLerp(typeStart, typeEnd, lt));
      const charCount = Math.floor(typeProgress * promptStr.length);
      const typed = promptStr.slice(0, charCount);

      const clickT = 3.12;
      const hoverP = expoOut(invLerp(2.45, 2.95, lt));
      const pressWave = lt >= clickT ? Math.exp(-(lt - clickT) * 20) : 0;
      const clickRipple = lt >= clickT ? clamp((lt - clickT) / 0.42) : 0;
      const diveZoom = lt > clickT + 0.08 ? quintInOut(invLerp(clickT + 0.08, dur, lt)) : 0;

      ctx.save();
      if (variant === "B") {
        // Camera tracks typing caret rightward, then zooms smoothly into the Send button!
        const camPanX = lerp(115, -135, cubicOut(typeProgress)) + lerp(0, -145, hoverP);
        const camZoom = lerp(0.95, 1.14, expandP) + 0.10 * hoverP + 1.45 * diveZoom;
        ctx.translate(W / 2 + camPanX * (1 - diveZoom * 0.4), H / 2);
        ctx.scale(camZoom, camZoom);
        ctx.translate(-W / 2, -H / 2);
      } else if (variant === "C") {
        // Isometric floating glass perspective
        const tilt = lerp(-0.045, 0.015, p);
        const zoom = lerp(0.92, 1.08, p) + 1.25 * diveZoom;
        ctx.translate(W / 2, H / 2);
        ctx.rotate(tilt * (1 - diveZoom));
        ctx.scale(zoom, zoom);
        ctx.translate(-W / 2, -H / 2);
      } else {
        // Variant A: Calm editorial Swiss push-in
        const zoom = lerp(0.98, 1.04, p) + 0.85 * diveZoom;
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-W / 2, -H / 2);
      }

      // Authentic Antigravity Agent Manager subtle left sidebar (from antigravity.google reference)
      if (variant !== "A") {
        const railX = lerp(-260, 48, expandP);
        ctx.save();
        ctx.globalAlpha = 0.82 * expandP * (1 - diveZoom);
        rrect(ctx, railX, 88, 232, H - 176, 22);
        ctx.fillStyle = "rgba(255,255,255,0.84)";
        ctx.fill();
        ctx.strokeStyle = "rgba(18,19,23,0.08)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        drawAntigravityGlyph(ctx, railX + 36, 134, 24, "prism", 1);
        ctx.font = "700 17px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#121317";
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText("Agent Manager", railX + 58, 134);

        const nav = ["Inbox", "Workspaces", "Playground", "Knowledge", "Browser"];
        nav.forEach((item, idx) => {
          const ny = idx < 3 ? 202 + idx * 46 : H - 236 + (idx - 3) * 46;
          if (idx === 0) {
            rrect(ctx, railX + 16, ny - 18, 200, 36, 10);
            ctx.fillStyle = "#EEF3FB"; ctx.fill();
          }
          ctx.font = `${idx === 0 ? 700 : 500} 16px 'PlusJakartaSans', sans-serif`;
          ctx.fillStyle = idx === 0 ? "#1A73E8" : "#64748B";
          ctx.fillText(item, railX + 30, ny);
        });
        ctx.restore();
      }

      // Greeting above frosted prompt box
      ctx.save();
      ctx.globalAlpha = expandP * (1 - diveZoom * 0.8);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "400 34px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#45474D";
      ctx.fillText("Start new mission in  ", W / 2 - 96, H * 0.36);
      ctx.font = "700 34px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#121317";
      ctx.fillText("Agent Manager", W / 2 + 166, H * 0.36);
      ctx.restore();

      // Frosted Agent Manager Prompt Box expanding smoothly out of Scene 01's 2px caret!
      const barW = lerp(12, 1040, expandP);
      const barH = lerp(88, 168, expandP);
      const bx = (W - barW) / 2, by = H * 0.50 - barH / 2;

      ctx.save();
      ctx.shadowColor = "rgba(18,19,23,0.13)";
      ctx.shadowBlur = 52;
      ctx.shadowOffsetY = 22;
      rrect(ctx, bx, by, barW, barH, 32);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = hoverP > 0.2 ? "rgba(26,115,232,0.45)" : "rgba(18,19,23,0.11)";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      if (expandP > 0.45) {
        const innerA = invLerp(0.45, 0.8, expandP);
        ctx.save();
        ctx.globalAlpha = innerA;
        ctx.font = "500 38px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = typed ? "#121317" : "#94A3B8";
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        const tx = bx + 42, ty = by + 58;
        ctx.fillText(typed || "Ask anything, @ to mention, / for actions", tx, ty);

        // Blinking blue caret tracking end of typed string
        const caretX = tx + ctx.measureText(typed).width + 4;
        if (Math.floor(lt * 3.0) % 2 === 0 || charCount < promptStr.length) {
          ctx.fillStyle = "#1A73E8";
          rrect(ctx, caretX, ty - 24, 3.5, 48, 1.75);
          ctx.fill();
        }

        // Official Antigravity chips: Planning v | Gemini 3 Pro (High)
        rrect(ctx, bx + 40, by + 108, 146, 38, 19);
        ctx.fillStyle = "#F1F5F9"; ctx.fill();
        ctx.font = "600 18px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#45474D"; ctx.textAlign = "center";
        ctx.fillText("Planning ▾", bx + 113, by + 127);

        rrect(ctx, bx + 200, by + 108, 224, 38, 19);
        ctx.fillStyle = "#E8F0FE"; ctx.fill();
        ctx.font = "700 18px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#1A73E8";
        ctx.fillText("Gemini 3 Pro (High)", bx + 312, by + 127);

        // Circular #121317 Send button with hover halo + 0.86x press squash!
        const btnX = bx + barW - 64, btnY = by + 84;
        const btnScale = 1 + 0.06 * hoverP - 0.16 * pressWave;
        ctx.save();
        ctx.translate(btnX, btnY);
        ctx.scale(btnScale, btnScale);
        if (hoverP > 0.1) {
          ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(26,115,232,${0.14 * hoverP})`; ctx.fill();
        }
        ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fillStyle = "#121317"; ctx.fill();
        // Crisp upward arrow vector
        ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 3.6; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -11); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-9, -3); ctx.lineTo(0, -12); ctx.lineTo(9, -3); ctx.stroke();
        ctx.restore();

        // Cursor approach -> 3-frame hover dwell -> click press
        if (lt > 2.2) {
          const curApproach = expoOut(invLerp(2.2, 2.95, lt));
          const curX = lerp(W * 0.72, btnX + 8, curApproach);
          const curY = lerp(H * 0.76, btnY + 12, curApproach);
          drawCursor(ctx, curX, curY, 1.15 - 0.14 * pressWave, clickRipple);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // =========================================================================
    // SCENE 03 (6.0 - 9.8s): POLARITY FLIP -> 5 PARALLEL AGENTS (MISSION CONTROL)
    // =========================================================================
    scene03(ctx, W, H, t, lt, dur, p, variant) {
      this.drawObsidianCanvas(ctx, W, H, 0.5, 0.52, 0.25);

      const agents = [
        { name: "UI Agent", task: "Checkout layout & states", color: "#38BDF8", status: "RUNNING", pct: 86 },
        { name: "API Agent", task: "Stripe webhook + routes", color: "#60A5FA", status: "RUNNING", pct: 92 },
        { name: "Tests QA", task: "12 integration specs", color: "#FBBC05", status: "VERIFYING", pct: 78 },
        { name: "Browser", task: "Live Chromium click QA", color: "#34A853", status: "ACTUATING", pct: 84 },
        { name: "Artifacts", task: "Plans, diffs & recording", color: "#A855F7", status: "STREAMING", pct: 95 },
      ];

      // 3-Frame Google Chromatic Prism Shimmer Polarity Flip (0.00 - 0.16s)
      const prismFlash = 1 - clamp(lt / 0.16);

      const headIn = expoOut(invLerp(0.08, 0.65, lt));
      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.globalAlpha = headIn;
      ctx.font = "800 66px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("5 Agents.", W / 2 - 230, 154 - (1 - headIn) * 28);
      ctx.font = "300 66px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText("One Mission Control.", W / 2 + 238, 154 - (1 - headIn) * 28);
      ctx.restore();

      if (variant === "C") {
        // Variant C: 5-Node Radial Orbital Constellation (inspired by @illdari)
        const expand = backOut(invLerp(0.14, 0.85, lt));
        const rot = p * 0.42;
        const rx = 560 * expand, ry = 290 * expand;
        const cx = W / 2, cy = H * 0.56;

        // Glowing orbital track ellipse
        ctx.save();
        ctx.strokeStyle = "rgba(56,189,248,0.22)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        agents.forEach((ag, i) => {
          const ang = (i / agents.length) * Math.PI * 2 - Math.PI / 2 + rot;
          const ax = cx + Math.cos(ang) * rx;
          const ay = cy + Math.sin(ang) * ry;
          ctx.strokeStyle = "rgba(148,163,184,0.28)";
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ax, ay); ctx.stroke();

          const cw = 280, ch = 136;
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 32;
          rrect(ctx, ax - cw / 2, ay - ch / 2, cw, ch, 22);
          ctx.fillStyle = "rgba(22,29,44,0.92)"; ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = ag.color; ctx.lineWidth = 2; ctx.stroke();

          ctx.beginPath(); ctx.arc(ax - cw / 2 + 28, ay - 26, 7, 0, Math.PI * 2);
          ctx.fillStyle = ag.color; ctx.fill();
          ctx.font = "800 24px 'PlusJakartaSans', sans-serif";
          ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
          ctx.fillText(ag.name, ax - cw / 2 + 46, ay - 26);
          ctx.font = "500 16px 'PlusJakartaSans', sans-serif";
          ctx.fillStyle = "#94A3B8";
          ctx.fillText(ag.task, ax - cw / 2 + 24, ay + 12);

          const prog = clamp((lt - 0.3) / 2.8) * (ag.pct / 100);
          rrect(ctx, ax - cw / 2 + 24, ay + 38, cw - 48, 8, 4);
          ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fill();
          rrect(ctx, ax - cw / 2 + 24, ay + 38, (cw - 48) * prog, 8, 4);
          ctx.fillStyle = ag.color; ctx.fill();
          ctx.restore();
        });

        // Center Antigravity hub badge
        ctx.beginPath(); ctx.arc(cx, cy, 68 * expand, 0, Math.PI * 2);
        ctx.fillStyle = "#0F172A"; ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 2; ctx.stroke();
        drawAntigravityGlyph(ctx, cx, cy, 58 * expand, "prism", 1);
      } else if (variant === "A") {
        // Variant A (SELECTED FOR SCENE 03): Swiss Editorial 5-Row Mission Control Command Stack ($1.5K Polish)
        const zoomIn = lerp(0.96, 1.025, expoOut(p));
        ctx.save();
        ctx.translate(W / 2, H / 2 + 24);
        ctx.scale(zoomIn, zoomIn);
        ctx.translate(-W / 2, -(H / 2 + 24));

        const cw = 1420, rowH = 114, gap = 22, sx = (W - cw) / 2, sy = 248;
        agents.forEach((ag, i) => {
          const delay = 0.10 + i * 0.095;
          const ap = expoOut(invLerp(delay, delay + 0.58, lt));
          const slideX = (1 - ap) * (i % 2 === 0 ? -90 : 90);
          const y = sy + i * (rowH + gap) + (1 - ap) * 28;
          ctx.save();
          ctx.globalAlpha = ap;
          ctx.shadowColor = "rgba(0,0,0,0.42)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12;
          rrect(ctx, sx + slideX, y, cw, rowH, 22);
          const rg = ctx.createLinearGradient(sx + slideX, y, sx + slideX + cw, y + rowH);
          rg.addColorStop(0, "rgba(255,255,255,0.08)");
          rg.addColorStop(1, "rgba(255,255,255,0.03)");
          ctx.fillStyle = rg; ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "rgba(255,255,255,0.14)"; ctx.lineWidth = 1.6; ctx.stroke();

          // Left accent bar + live pulsing LED
          rrect(ctx, sx + slideX + 14, y + 24, 5, rowH - 48, 2.5);
          ctx.fillStyle = ag.color; ctx.fill();
          const pulse = 0.6 + 0.4 * Math.sin(t * 7 + i * 1.4);
          ctx.beginPath(); ctx.arc(sx + slideX + 46, y + rowH / 2, 11, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(74,222,128,${0.20 * pulse})`; ctx.fill();
          ctx.beginPath(); ctx.arc(sx + slideX + 46, y + rowH / 2, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = ag.color; ctx.fill();

          ctx.font = "700 20px ui-monospace, monospace";
          ctx.fillStyle = ag.color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
          ctx.fillText(`0${i + 1}`, sx + slideX + 70, y + rowH / 2);
          ctx.font = "800 28px 'PlusJakartaSans', sans-serif";
          ctx.fillStyle = "#FFFFFF";
          ctx.fillText(ag.name, sx + slideX + 124, y + rowH / 2);
          ctx.font = "400 22px 'PlusJakartaSans', sans-serif";
          ctx.fillStyle = "#94A3B8";
          ctx.fillText(ag.task, sx + slideX + 356, y + rowH / 2);

          const livePct = Math.round(lerp(8, ag.pct, expoOut(invLerp(delay + 0.14, dur - 0.25, lt))));
          rrect(ctx, sx + slideX + 790, y + rowH / 2 - 7, 340, 14, 7);
          ctx.fillStyle = "rgba(255,255,255,0.09)"; ctx.fill();
          rrect(ctx, sx + slideX + 790, y + rowH / 2 - 7, 340 * (livePct / 100), 14, 7);
          ctx.fillStyle = ag.color; ctx.fill();

          ctx.font = "700 20px ui-monospace, monospace";
          ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "right";
          ctx.fillText(`${livePct}%`, sx + slideX + 1205, y + rowH / 2);

          ctx.font = "700 17px ui-monospace, monospace";
          ctx.fillStyle = ag.color;
          ctx.fillText(ag.status, sx + slideX + cw - 34, y + rowH / 2);
          ctx.restore();
        });
        ctx.restore();
      } else {
        // Variant B (RECOMMENDED): Staggered 5-Lane Frosted Glass Mission Control with Spring Pop & Telemetry
        const cardW = 304, cardH = 560, gap = 32;
        const totalW = agents.length * cardW + (agents.length - 1) * gap;
        const ox = (W - totalW) / 2;

        agents.forEach((ag, i) => {
          const delay = 0.14 + i * 0.095;
          const sp = springPop(invLerp(delay, delay + 0.65, lt));
          const staggerY = i % 2 === 1 ? -34 : 18;
          const floatY = Math.sin(t * 2.2 + i * 1.1) * 7;
          const x = ox + i * (cardW + gap);
          const y = 292 + staggerY + floatY + (1 - sp) * 190;

          ctx.save();
          ctx.globalAlpha = clamp(sp * 1.3);
          ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 44; ctx.shadowOffsetY = 20;
          rrect(ctx, x, y, cardW, cardH, 28);
          const cg = ctx.createLinearGradient(x, y, x, y + cardH);
          cg.addColorStop(0, "rgba(28,36,54,0.92)");
          cg.addColorStop(1, "rgba(15,20,31,0.94)");
          ctx.fillStyle = cg; ctx.fill();
          ctx.shadowBlur = 0;

          // Specular glowing top border
          ctx.strokeStyle = ag.color; ctx.lineWidth = 2.2; ctx.stroke();

          // Live pulsing LED dot
          const pulse = 0.6 + 0.4 * Math.sin(t * 7 + i * 1.4);
          ctx.beginPath(); ctx.arc(x + 38, y + 46, 12, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(74,222,128,${0.22 * pulse})`; ctx.fill();
          ctx.beginPath(); ctx.arc(x + 38, y + 46, 6.5, 0, Math.PI * 2);
          ctx.fillStyle = ag.color; ctx.fill();

          ctx.font = "700 15px ui-monospace, monospace";
          ctx.fillStyle = ag.color; ctx.textAlign = "right"; ctx.textBaseline = "middle";
          ctx.fillText(ag.status, x + cardW - 28, y + 46);

          ctx.font = "800 32px 'PlusJakartaSans', sans-serif";
          ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "left";
          ctx.fillText(ag.name, x + 28, y + 128);

          ctx.font = "500 19px 'PlusJakartaSans', sans-serif";
          ctx.fillStyle = "#94A3B8";
          ctx.fillText(ag.task, x + 28, y + 168);

          // Live streaming activity bars inside each lane
          for (let b = 0; b < 5; b++) {
            const bw = 95 + 145 * (0.5 + 0.5 * Math.sin(t * 3.4 + i * 2.1 + b * 1.3));
            rrect(ctx, x + 28, y + 236 + b * 34, bw, 12, 6);
            ctx.fillStyle = b === 0 ? ag.color : "rgba(148,163,184,0.22)";
            ctx.fill();
          }

          // Bottom progress bar + live percentage
          const livePct = Math.round(lerp(12, ag.pct, expoOut(invLerp(delay + 0.15, dur - 0.25, lt))));
          ctx.font = "700 26px ui-monospace, monospace";
          ctx.fillStyle = "#FFFFFF";
          ctx.fillText(`${livePct}%`, x + 28, y + cardH - 68);

          rrect(ctx, x + 28, y + cardH - 42, cardW - 56, 10, 5);
          ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fill();
          rrect(ctx, x + 28, y + cardH - 42, (cardW - 56) * (livePct / 100), 10, 5);
          ctx.fillStyle = ag.color; ctx.fill();
          ctx.restore();
        });
      }

      // 3-Frame Google Chromatic Prism Flash overlay on entry
      if (prismFlash > 0.01) {
        ctx.save();
        ctx.globalAlpha = prismFlash * 0.72;
        const pg = ctx.createLinearGradient(0, 0, W, H);
        pg.addColorStop(0, "#4285F4");
        pg.addColorStop(0.35, "#34A853");
        pg.addColorStop(0.7, "#FBBC05");
        pg.addColorStop(1, "#EA4335");
        ctx.fillStyle = pg;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    // =========================================================================
    // SCENE 04 (9.8 - 14.6s): THREE-SURFACE Z-DEPTH DIVE (EDITOR -> TERMINAL -> BROWSER)
    // =========================================================================
    scene04(ctx, W, H, t, lt, dur, p, variant) {
      this.drawObsidianCanvas(ctx, W, H, lerp(0.22, 0.78, p), 0.52, 0.24);

      const drawEditorPane = (x, y, w, h, alpha = 1) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 42;
        rrect(ctx, x, y, w, h, 24);
        ctx.fillStyle = "#111723"; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#4285F4"; ctx.lineWidth = 2.4; ctx.stroke();

        ctx.font = "800 20px ui-monospace, monospace";
        ctx.fillStyle = "#7DD3FC"; ctx.textAlign = "left";
        ctx.fillText("01 / EDITOR  ·  checkout.ts", x + 28, y + 46);

        const code = [
          ["export async function", "#93C5FD"],
          ["  checkoutFlow(cart: Cart) {", "#86EFAC"],
          ["  const session = await stripe.create({", "#E2E8F0"],
          ["    items: cart.items,", "#FDE68A"],
          ["    verify: 'antigravity-qa'", "#C4B5FD"],
          ["  });", "#E2E8F0"],
          ["  return { ok: true, id: session.id };", "#86EFAC"],
          ["}", "#93C5FD"],
        ];
        ctx.font = "500 21px ui-monospace, monospace";
        code.forEach(([line, col], i) => {
          const lp = expoOut(invLerp(0.1 + i * 0.14, 0.45 + i * 0.14, lt));
          if (lp <= 0.01) return;
          ctx.globalAlpha = alpha * lp;
          ctx.fillStyle = col;
          ctx.fillText(line, x + 28, y + 108 + i * 44);
        });
        ctx.restore();
      };

      const drawTerminalPane = (x, y, w, h, alpha = 1) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 42;
        rrect(ctx, x, y, w, h, 24);
        ctx.fillStyle = "#0D131D"; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#34A853"; ctx.lineWidth = 2.4; ctx.stroke();

        ctx.font = "800 20px ui-monospace, monospace";
        ctx.fillStyle = "#4ADE80"; ctx.textAlign = "left";
        ctx.fillText("02 / TERMINAL  ·  zsh", x + 28, y + 46);

        const logs = [
          ["$ npm run dev", "#94A3B8", 1.1],
          ["✓ Ready on http://localhost:3000 (142ms)", "#4ADE80", 1.55],
          ["$ vitest run checkout.spec.ts", "#94A3B8", 2.0],
          ["✓ validates cart totals (18ms)", "#86EFAC", 2.35],
          ["✓ handles webhook signature (24ms)", "#86EFAC", 2.6],
          ["✓ PASS  12 / 12 specs passed", "#4ADE80", 2.9],
        ];
        ctx.font = "600 20px ui-monospace, monospace";
        logs.forEach(([line, col, ts], i) => {
          const lp = expoOut(invLerp(ts, ts + 0.25, lt));
          if (lp <= 0.01) return;
          ctx.globalAlpha = alpha * lp;
          ctx.fillStyle = col;
          ctx.fillText(line, x + 28, y + 108 + i * 52);
        });
        ctx.restore();
      };

      const drawBrowserPane = (x, y, w, h, alpha = 1) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 42;
        rrect(ctx, x, y, w, h, 24);
        ctx.fillStyle = "#162032"; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#FBBC05"; ctx.lineWidth = 2.6; ctx.stroke();

        ctx.font = "800 20px ui-monospace, monospace";
        ctx.fillStyle = "#FDE68A"; ctx.textAlign = "left";
        ctx.fillText("03 / BUILT-IN CHROMIUM QA", x + 28, y + 46);

        // Live rendered web viewport inside browser pane
        const vx = x + 26, vy = y + 76, vw = w - 52, vh = h - 144;
        rrect(ctx, vx, vy, vw, vh, 16);
        ctx.fillStyle = "#F8F9FA"; ctx.fill();

        ctx.fillStyle = "#121317";
        ctx.font = "800 26px 'PlusJakartaSans', sans-serif";
        ctx.fillText("Order Summary", vx + 28, vy + 52);
        ctx.fillStyle = "#64748B";
        ctx.font = "500 20px 'PlusJakartaSans', sans-serif";
        ctx.fillText("Pro Workspace Plan · $149.00", vx + 28, vy + 92);

        const clickT = 3.72;
        const paid = lt >= clickT;
        const press = paid ? Math.exp(-(lt - clickT) * 18) : 0;
        const bx = vx + 28, by = vy + 148, bw = vw - 56, bh = 68;

        ctx.save();
        ctx.translate(bx + bw / 2, by + bh / 2);
        ctx.scale(1 - 0.10 * press, 1 - 0.10 * press);
        rrect(ctx, -bw / 2, -bh / 2, bw, bh, 34);
        ctx.fillStyle = paid ? "#16A34A" : "#1A73E8";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 24px 'PlusJakartaSans', sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(paid ? "Paid ✓  Verified" : "Pay Now  $149", 0, 1);
        ctx.restore();

        // Autonomous agent pointer gliding to Pay Now button
        if (lt > 2.95) {
          const cp = expoOut(invLerp(2.95, 3.65, lt));
          drawCursor(ctx, lerp(vx + vw - 30, bx + bw * 0.62, cp), lerp(vy + vh - 10, by + bh * 0.55, cp), 1.05 - 0.12 * press, paid ? clamp((lt - clickT) / 0.4) : 0);
        }

        // Viewport capture targeting reticle + saved badge at 4.10s
        if (lt > 3.95) {
          const rp = expoOut(invLerp(3.95, 4.25, lt));
          ctx.strokeStyle = `rgba(56,189,248,${rp})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([12, 8]);
          rrect(ctx, vx - 6, vy - 6, vw + 12, vh + 12, 18);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "#38BDF8";
          ctx.font = "700 17px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText("● VIEWPORT ARTIFACT CAPTURED", x + w / 2, y + h - 30);
        }
        ctx.restore();
      };

      // Top Surface Breadcrumb Headline
      const activeIdx = lt < 1.55 ? 0 : lt < 3.05 ? 1 : 2;
      const labels = ["Editor.", "Terminal.", "Browser."];
      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      labels.forEach((lbl, i) => {
        ctx.font = `${i === activeIdx ? 800 : 300} 58px 'PlusJakartaSans', sans-serif`;
        ctx.fillStyle = i === activeIdx ? "#FFFFFF" : "rgba(148,163,184,0.45)";
        ctx.fillText(lbl, W / 2 + (i - 1) * 340, 118);
      });
      ctx.restore();

      if (variant === "A") {
        // Variant A: Clean Balanced Triptych
        drawEditorPane(90, 224, 540, 660, activeIdx === 0 ? 1 : 0.58);
        drawTerminalPane(690, 224, 540, 660, activeIdx === 1 ? 1 : 0.58);
        drawBrowserPane(1290, 224, 540, 660, activeIdx === 2 ? 1 : 0.58);
      } else if (variant === "C") {
        // Variant C: Spotlight Focus Tunnel (zooms heroically onto each active surface)
        const camX = lerp(520, -520, quintInOut(invLerp(0.8, 3.6, lt)));
        ctx.save();
        ctx.translate(W / 2 + camX, H / 2 + 40);
        ctx.scale(1.16, 1.16);
        ctx.translate(-W / 2, -H / 2);
        drawEditorPane(160, 220, 620, 600, activeIdx === 0 ? 1 : 0.35);
        drawTerminalPane(680, 240, 620, 600, activeIdx === 1 ? 1 : 0.35);
        drawBrowserPane(1200, 220, 620, 600, activeIdx === 2 ? 1 : 0.35);
        ctx.restore();
      } else {
        // Variant B (RECOMMENDED): Continuous 60fps 3D Z-Depth Parallax Glide across all 3 surfaces
        const glide = quintInOut(invLerp(0.35, 3.85, lt));
        const panX = lerp(240, -240, glide);
        const zoom = lerp(1.06, 1.16, glide);
        ctx.save();
        ctx.translate(W / 2 + panX, H / 2 + 26);
        ctx.scale(zoom, zoom);
        ctx.translate(-W / 2, -H / 2);
        drawEditorPane(120, 200, 590, 590, lerp(1, 0.62, invLerp(1.2, 2.2, lt)));
        drawTerminalPane(665, 250, 590, 590, lt < 1.0 ? 0.55 : lt > 3.2 ? 0.65 : 1);
        drawBrowserPane(1210, 195, 590, 610, lt < 2.5 ? 0.55 : 1);
        ctx.restore();
      }

      // Crisp 0.14s Camera Shutter Flash at 4.18s (t = 13.98s)
      if (lt >= 4.12 && lt <= 4.30) {
        const sf = 1 - Math.abs(lt - 4.20) / 0.10;
        ctx.fillStyle = `rgba(255,255,255,${clamp(sf) * 0.55})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // =========================================================================
    // SCENE 05 (14.6 - 18.4s): VERIFIABLE ARTIFACTS & BRUSHED METALLIC 100% PILL
    // =========================================================================
    scene05(ctx, W, H, t, lt, dur, p, variant) {
      this.drawObsidianCanvas(ctx, W, H, 0.5, 0.44, 0.28);

      const cardIn = expoOut(invLerp(0.0, 0.65, lt));
      const pct = Math.round(lerp(0, 100, expoOut(invLerp(0.25, 2.75, lt))));
      const outCollapse = quintInOut(invLerp(3.25, dur, lt));

      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.globalAlpha = cardIn * (1 - outCollapse);
      ctx.font = "800 66px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("Verified", W / 2 - 224, 148);
      ctx.font = "300 66px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText("with real Artifacts.", W / 2 + 194, 148);
      ctx.restore();

      // Main Floating Artifacts Verification Card
      const cw = 1120, ch = 390;
      const cx = (W - cw) / 2, cy = 236 + (1 - cardIn) * 65;

      ctx.save();
      ctx.translate(W / 2, cy + ch / 2);
      ctx.scale(lerp(1, 0.62, outCollapse), lerp(1, 0.62, outCollapse));
      if (variant === "B") ctx.rotate(lerp(-0.025, 0.0, cardIn));
      ctx.translate(-W / 2, -(cy + ch / 2));
      ctx.globalAlpha = cardIn * (1 - outCollapse);

      if (variant === "C") {
        // Variant C (SELECTED FOR SCENE 05): Rich 3-Layer Translucent Fanned Artifact Stack folding cleanly into outro
        const fan = cardIn * (1 - outCollapse);
        [-1, 1].forEach((dir) => {
          ctx.save();
          ctx.translate(W / 2 + dir * 138 * fan, cy + ch / 2 + 22);
          ctx.rotate(dir * 0.075 * fan);
          rrect(ctx, -cw / 2, -ch / 2, cw, ch, 30);
          ctx.fillStyle = "rgba(24,33,50,0.68)"; ctx.fill();
          ctx.strokeStyle = dir < 0 ? "rgba(56,189,248,0.36)" : "rgba(74,222,128,0.36)";
          ctx.lineWidth = 1.8; ctx.stroke();
          ctx.font = "700 18px ui-monospace, monospace";
          ctx.fillStyle = dir < 0 ? "#7DD3FC" : "#86EFAC";
          ctx.textAlign = dir < 0 ? "left" : "right";
          ctx.fillText(dir < 0 ? "PLAN.MD  ·  DIFF +184/-12" : "VIEWPORT.PNG  ·  PAID ✓", dir < 0 ? -cw / 2 + 34 : cw / 2 - 34, -ch / 2 + 44);
          ctx.restore();
        });
      }

      ctx.shadowColor = "rgba(0,0,0,0.65)"; ctx.shadowBlur = 54; ctx.shadowOffsetY = 24;
      rrect(ctx, cx, cy, cw, ch, 32);
      ctx.fillStyle = "rgba(21,28,42,0.92)"; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = pct >= 100 ? "#4ADE80" : "rgba(56,189,248,0.48)";
      ctx.lineWidth = 2.4; ctx.stroke();

      // Header row inside card
      ctx.font = "800 30px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText("Antigravity Artifact Bundle", cx + 48, cy + 66);

      rrect(ctx, cx + cw - 236, cy + 42, 188, 46, 23);
      ctx.fillStyle = pct >= 100 ? "rgba(22,163,74,0.26)" : "rgba(56,189,248,0.18)";
      ctx.fill();
      ctx.font = "700 18px ui-monospace, monospace";
      ctx.fillStyle = pct >= 100 ? "#4ADE80" : "#7DD3FC";
      ctx.textAlign = "center";
      ctx.fillText(pct >= 100 ? "● TRUSTED" : "● VERIFYING", cx + cw - 142, cy + 65);

      const items = [
        ["Implementation Plan & Annotated Diff", 0.35],
        ["12 / 12 Automated Unit & Integration Tests", 0.85],
        ["Chromium Walkthrough & Viewport Screenshot", 1.35],
      ];
      items.forEach(([txt, ts], i) => {
        const ip = backOut(invLerp(ts, ts + 0.42, lt));
        const iy = cy + 158 + i * 76;
        ctx.save();
        ctx.globalAlpha = clamp(ip) * (1 - outCollapse);
        ctx.beginPath(); ctx.arc(cx + 68, iy, 18 * clamp(ip), 0, Math.PI * 2);
        ctx.fillStyle = "#16A34A"; ctx.fill();
        ctx.fillStyle = "#FFFFFF"; ctx.font = "800 20px 'PlusJakartaSans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("✓", cx + 68, iy + 1);
        ctx.font = "500 28px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#E2E8F0"; ctx.textAlign = "left";
        ctx.fillText(txt, cx + 108, iy + 1);
        ctx.restore();
      });
      ctx.restore();

      // Brushed Specular Metallic Dark-Glass Progress Pill (0% -> 100% Verified)
      const pw = lerp(1120, 140, outCollapse), ph = 136;
      const px = (W - pw) / 2, py = 720;
      ctx.save();
      rrect(ctx, px, py, pw, ph, ph / 2);
      ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 2.4; ctx.stroke();

      const fillW = Math.max(ph, pw * (pct / 100));
      ctx.save();
      rrect(ctx, px + 6, py + 6, fillW - 12, ph - 12, (ph - 12) / 2);
      const fg = ctx.createLinearGradient(px, py, px + fillW, py + ph);
      fg.addColorStop(0.0, "rgba(255,255,255,0.08)");
      fg.addColorStop(0.65, "rgba(56,189,248,0.42)");
      fg.addColorStop(1.0, pct >= 100 ? "#16A34A" : "#1A73E8");
      ctx.fillStyle = fg; ctx.fill();
      ctx.clip();

      // Moving diagonal white specular sheen sweep across pill
      const sheenX = lerp(px - 200, px + pw + 240, clamp((lt - 0.5) / 2.6));
      const sg = ctx.createLinearGradient(sheenX - 90, py, sheenX + 90, py + ph);
      sg.addColorStop(0, "rgba(255,255,255,0)");
      sg.addColorStop(0.5, "rgba(255,255,255,0.34)");
      sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(sheenX - 110, py, 220, ph);
      ctx.restore();

      if (outCollapse < 0.55) {
        ctx.globalAlpha = 1 - outCollapse * 1.8;
        ctx.font = "700 34px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText(pct >= 100 ? "All Artifacts Verified" : "Verifying Artifacts...", px + 56, py + ph / 2);
        ctx.font = "800 44px ui-monospace, monospace";
        ctx.textAlign = "right";
        ctx.fillText(`${pct}%`, px + pw - 56, py + ph / 2);
      }
      ctx.restore();
    }

    // =========================================================================
    // SCENE 06 (18.4 - 22.0s): SNOW LIFTOFF BRAND OUTRO
    // =========================================================================
    scene06(ctx, W, H, t, lt, dur, p, variant) {
      const bloom = expoOut(invLerp(0.0, 0.55, lt));
      this.drawSnowCanvas(ctx, W, H, variant !== "A", variant === "C" ? 0.36 * bloom : 0.24 * bloom);

      // Rising anti-gravity cobalt particles (signature hero visual)
      if (variant !== "A") {
        drawAntigravityParticles(ctx, W, H, t, variant === "C" ? 68 : 48, 72, "#4285F4", 0.52 * bloom);
      }

      // Volumetric sky-blue studio light beams for Variant C (SELECTED FOR SCENE 06 — official antigravity.google ray aesthetic)
      if (variant === "C") {
        ctx.save();
        [
          { x0: W * 0.14, x1: W * 0.44, a: 0.24 },
          { x0: W * 0.42, x1: W * 0.72, a: 0.28 },
          { x0: W * 0.68, x1: W * 0.96, a: 0.20 },
        ].forEach((ray, i) => {
          const shift = Math.sin(lt * 0.9 + i * 1.6) * 28;
          ctx.beginPath();
          ctx.moveTo(ray.x0 + shift, 0);
          ctx.lineTo(ray.x1 + shift, 0);
          ctx.lineTo(ray.x1 - 240 + shift, H);
          ctx.lineTo(ray.x0 - 240 + shift, H);
          ctx.closePath();
          const rg = ctx.createLinearGradient(ray.x0, 0, ray.x0 - 120, H);
          rg.addColorStop(0, `rgba(147,197,253,${ray.a * bloom})`);
          rg.addColorStop(0.55, `rgba(66,133,244,${ray.a * 0.45 * bloom})`);
          rg.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = rg;
          ctx.fill();
        });
        ctx.restore();
      }

      // Official Prism A Arch blooming smoothly at center
      const logoP = backOut(invLerp(0.12, 0.78, lt));
      const floatY = Math.sin(lt * 2.1) * 5;
      drawAntigravityGlyph(ctx, W / 2, 324 + floatY + (1 - logoP) * 54, 132 * logoP, "prism", clamp(logoP));

      // Weight-contrast headline: "Experience liftoff."
      const txtP = expoOut(invLerp(0.32, 0.95, lt));
      ctx.save();
      ctx.globalAlpha = txtP;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const yHead = 516 + (1 - txtP) * 42;
      ctx.font = "300 116px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#121317";
      ctx.fillText("Experience", W / 2 - 210, yHead);
      ctx.font = "800 116px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#1A73E8";
      ctx.fillText("liftoff.", W / 2 + 286, yHead);

      // Brand sublockup
      const subP = expoOut(invLerp(0.62, 1.25, lt));
      ctx.globalAlpha = subP;
      ctx.font = "700 38px 'PlusJakartaSans', sans-serif";
      ctx.fillStyle = "#45474D";
      ctx.fillText("Google Antigravity", W / 2, 636 + (1 - subP) * 20);
      ctx.restore();

      // Official ecosystem pill strip (App · CLI · IDEs · SDK)
      const pills = ["App", "CLI", "IDEs", "SDK"];
      const pw = 132, ph = 52, gap = 22;
      const totalW = pills.length * pw + (pills.length - 1) * gap;
      const ox = (W - totalW) / 2;
      pills.forEach((lbl, i) => {
        const pp = backOut(invLerp(0.85 + i * 0.08, 1.35 + i * 0.08, lt));
        const px = ox + i * (pw + gap);
        const py = 724 + (1 - pp) * 28;
        ctx.save();
        ctx.globalAlpha = clamp(pp);
        ctx.shadowColor = "rgba(18,19,23,0.08)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
        rrect(ctx, px, py, pw, ph, ph / 2);
        ctx.fillStyle = "#FFFFFF"; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(18,19,23,0.12)"; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.font = "700 22px 'PlusJakartaSans', sans-serif";
        ctx.fillStyle = "#121317"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(lbl, px + pw / 2, py + ph / 2 + 1);
        ctx.restore();
      });

      // Subtle official domain tag
      const urlP = expoOut(invLerp(1.25, 1.85, lt));
      ctx.save();
      ctx.globalAlpha = urlP * 0.72;
      ctx.font = "600 22px ui-monospace, monospace";
      ctx.fillStyle = "#64748B";
      ctx.textAlign = "center";
      ctx.fillText("antigravity.google", W / 2, 846);
      ctx.restore();
    }
  }

  window.ANTIGRAVITY_SCENES = SCENES_META;
  window.AntigravityFilm = AntigravityFilm;
})();
