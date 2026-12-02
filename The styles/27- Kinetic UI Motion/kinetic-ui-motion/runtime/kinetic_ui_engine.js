/**
 * Kinetic UI Motion — High-End Pure-Function-of-t Studio Engine (Skill #27)
 *
 * Reverse-engineered from @vishy_visuals, @mosycreate, @illdari, @madebyext, @edita.visuals.
 * Supports 3 Color Worlds: swiss_light | obsidian_warm | dark_glass
 * Supports 3 Aspect Ratios: 16:9 (1920x1080) | 9:16 (1080x1920) | 1:1 (1080x1080)
 * Implements shared/editor-contract.md: window.renderOut(t), window.renderOutAsync(t), window.READY.
 */
(function () {
  "use strict";

  const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const expoOut = (t) => { const u = clamp(t); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); };
  const cubicOut = (t) => { const u = clamp(t); return 1 - Math.pow(1 - u, 3); };
  const inOutQuint = (t) => {
    const u = clamp(t);
    return u < 0.5 ? 16 * Math.pow(u, 5) : 1 - Math.pow(-2 * u + 2, 5) / 2;
  };
  const backOut = (t) => { const u = clamp(t) - 1; const s = 1.6; return 1 + u * u * ((s + 1) * u + s); };

  function hexRgba(hex, a = 1) {
    if (!hex || hex.startsWith("rgb")) return hex || `rgba(220,4,25,${a})`;
    const h = hex.replace("#", "").trim();
    if (h.length !== 6) return `rgba(220,4,25,${a})`;
    return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
  }

  function rrect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  const THEMES = {
    swiss_light: {
      bg: "#F3F3F4", bgAlt: "#E8E8EA", darkFlip: "#050505",
      card: "#FFFFFF", cardBorder: "rgba(15,23,42,0.10)",
      text: "#0F172A", muted: "#64748B", accent: "#DC0419", accent2: "#EF3139",
      glass: "rgba(255,255,255,0.82)", shadow: "rgba(15,23,42,0.14)", isDark: false,
    },
    obsidian_warm: {
      bg: "#0C0709", bgAlt: "#1A1012", darkFlip: "#060405",
      card: "rgba(26,18,20,0.86)", cardBorder: "rgba(255,220,200,0.16)",
      text: "#F8F2EE", muted: "#A8938A", accent: "#C46C51", accent2: "#E58B68",
      glass: "rgba(32,22,20,0.72)", shadow: "rgba(0,0,0,0.62)", isDark: true,
    },
    dark_glass: {
      bg: "#0B0C10", bgAlt: "#161922", darkFlip: "#040507",
      card: "rgba(255,255,255,0.07)", cardBorder: "rgba(255,255,255,0.18)",
      text: "#F8FAFC", muted: "#94A3B8", accent: "#38BDF8", accent2: "#A855F7",
      glass: "rgba(255,255,255,0.09)", shadow: "rgba(0,0,0,0.70)", isDark: true,
    },
  };

  function drawPointerCursor(ctx, x, y, scale = 1, hand = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    if (hand) {
      // Crisp hand-pointer icon
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2.4;
      rrect(ctx, -6, 0, 12, 24, 6); ctx.fill(); ctx.stroke();
      rrect(ctx, -14, 14, 30, 22, 10); ctx.fill(); ctx.stroke();
    } else {
      // macOS vector arrow cursor
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 32);
      ctx.lineTo(9, 24);
      ctx.lineTo(15, 36);
      ctx.lineTo(20, 33);
      ctx.lineTo(14, 21);
      ctx.lineTo(25, 21);
      ctx.closePath();
      ctx.fillStyle = "#0B0F1A";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCover(ctx, media, dx, dy, dw, dh, zoom = 1.0) {
    const sw = media.videoWidth || media.naturalWidth || media.width;
    const sh = media.videoHeight || media.naturalHeight || media.height;
    if (!sw || !sh) return;
    const sc = Math.max((dw * zoom) / sw, (dh * zoom) / sh);
    const rw = sw * sc, rh = sh * sc;
    ctx.save();
    ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
    ctx.drawImage(media, dx + (dw - rw) / 2, dy + (dh - rh) / 2, rw, rh);
    ctx.restore();
  }

  class KineticUIStage {
    constructor(canvas, plan) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.plan = plan || { scenes: [] };
      this.scenes = this.plan.scenes || [];
      this.duration = Number(this.plan.duration || Math.max(...this.scenes.map((s) => Number(s.end || 0)), 6));
      this.videos = new Map();
      this.images = new Map();
      this.setAspect(this.plan.aspect || "16:9");
    }

    setAspect(asp) {
      this.aspect = asp;
      if (asp === "9:16") { this.W = 1080; this.H = 1920; }
      else if (asp === "1:1") { this.W = 1080; this.H = 1080; }
      else { this.W = 1920; this.H = 1080; }
      this.canvas.width = this.W;
      this.canvas.height = this.H;
    }

    getTheme(scene) {
      const base = THEMES[scene?.theme || this.plan.theme || "swiss_light"] || THEMES.swiss_light;
      return {
        ...base,
        accent: scene?.accent || this.plan.accent || base.accent,
        accent2: scene?.accent2 || this.plan.accent2 || base.accent2,
      };
    }

    async preload() {
      const vids = new Set(), imgs = new Set();
      for (const s of this.scenes) {
        if (s.video_path) vids.add(s.video_path);
        if (s.image_path) imgs.add(s.image_path);
        if (Array.isArray(s.cards)) s.cards.forEach((c) => c.image_path && imgs.add(c.image_path));
      }
      const jobs = [];
      for (const p of vids) {
        jobs.push(new Promise((res) => {
          const v = document.createElement("video");
          v.src = p; v.muted = true; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous";
          v.addEventListener("loadeddata", res, { once: true });
          v.addEventListener("error", res, { once: true });
          setTimeout(res, 3500);
          this.videos.set(p, v);
        }));
      }
      for (const p of imgs) {
        jobs.push(new Promise((res) => {
          const im = new Image(); im.crossOrigin = "anonymous";
          im.onload = res; im.onerror = res; im.src = p;
          this.images.set(p, im);
        }));
      }
      if (document.fonts && document.fonts.ready) jobs.push(document.fonts.ready);
      await Promise.all(jobs);
    }

    async renderOutAsync(t) {
      const s = this.findScene(t);
      if (s && s.video_path && this.videos.has(s.video_path)) {
        const v = this.videos.get(s.video_path);
        if (v.duration && isFinite(v.duration)) {
          const target = ((t - Number(s.start || 0) + Number(s.clip_offset || 0)) % v.duration + v.duration) % v.duration;
          await new Promise((res) => {
            v.addEventListener("seeked", res, { once: true });
            setTimeout(res, 220);
            try { v.currentTime = target; } catch (_) { res(); }
          });
        }
      }
      this.renderOut(t);
    }

    findScene(t) {
      return this.scenes.find((s) => t >= Number(s.start) && t < Number(s.end)) || this.scenes[this.scenes.length - 1];
    }

    renderOut(t) {
      const ctx = this.ctx, W = this.W, H = this.H;
      const scene = this.findScene(t);
      if (!scene) return;
      const T = this.getTheme(scene);
      const start = Number(scene.start || 0), end = Number(scene.end || start + 2.5);
      const dur = Math.max(0.05, end - start);
      const lt = clamp(t - start, 0, dur);
      const p = clamp(lt / dur);

      ctx.save();
      this.drawWorldBackdrop(ctx, W, H, T, scene, t, lt);

      const type = scene.type || "kinetic_word_wipe";
      if (type === "app_dock_launch") this.drawAppDockLaunch(ctx, W, H, T, scene, lt, dur, p);
      else if (type === "prompt_search_bar") this.drawPromptSearchBar(ctx, W, H, T, scene, lt, dur, p);
      else if (type === "prism_card_grid") this.drawPrismCardGrid(ctx, W, H, T, scene, lt, dur, p);
      else if (type === "orbital_constellation") this.drawOrbitalConstellation(ctx, W, H, T, scene, lt, dur, p);
      else if (type === "code_cascade") this.drawCodeCascade(ctx, W, H, T, scene, lt, dur, p);
      else if (type === "glass_progress_pill") this.drawGlassProgressPill(ctx, W, H, T, scene, lt, dur, p);
      else if (type === "feature_ui_zoom") this.drawFeatureUIZoom(ctx, W, H, T, scene, lt, dur, p);
      else if (type === "memory_halation_frame") this.drawMemoryHalation(ctx, W, H, T, scene, lt, dur, p);
      else if (type === "minimal_brand_outro") this.drawMinimalOutro(ctx, W, H, T, scene, lt, dur, p);
      else this.drawKineticWordWipe(ctx, W, H, T, scene, lt, dur, p);

      // Optional minimalist editorial bottom caption ([ text ])
      if (scene.caption) {
        const fs = Math.round(Math.min(W, H) * 0.028);
        ctx.save();
        ctx.font = `600 ${fs}px 'PlusJakartaSans', sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const tw = ctx.measureText(scene.caption).width;
        rrect(ctx, (W - tw - 36) / 2, H * 0.87 - fs * 0.75, tw + 36, fs * 1.5, 10);
        ctx.fillStyle = T.isDark ? "rgba(0,0,0,0.62)" : "rgba(15,23,42,0.82)";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(scene.caption, W / 2, H * 0.87);
        ctx.restore();
      }
      ctx.restore();
    }

    drawWorldBackdrop(ctx, W, H, T, scene, t, lt) {
      if (scene.dark_flip) {
        ctx.fillStyle = T.darkFlip;
        ctx.fillRect(0, 0, W, H);
        return;
      }
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);
      if (T.isDark) {
        // Warm obsidian or dark glass radial studio bloom
        const rad = ctx.createRadialGradient(W * 0.5, H * 0.46, 12, W * 0.5, H * 0.48, Math.max(W, H) * 0.58);
        rad.addColorStop(0, hexRgba(T.accent, 0.24));
        rad.addColorStop(0.55, hexRgba(T.accent, 0.06));
        rad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, W, H);
      }
      if (scene.led_matrix) {
        ctx.fillStyle = hexRgba(T.accent, 0.16);
        const step = 28;
        for (let y = 14; y < H; y += step) {
          for (let x = 14; x < W; x += step) {
            const wave = Math.sin(x * 0.015 + t * 2.2) * Math.cos(y * 0.015 - t * 1.6);
            if (wave > 0.1) { ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill(); }
          }
        }
      }
      // Optional blurred live backdrop (e.g., lush meadow behind glass search bar in Video-18602)
      if (scene.image_path && this.images.has(scene.image_path)) {
        ctx.save();
        ctx.filter = `blur(${scene.bg_blur ?? 10}px)`;
        drawCover(ctx, this.images.get(scene.image_path), 0, 0, W, H, 1.06 + 0.04 * (lt / 3));
        ctx.restore();
      } else if (scene.video_path && this.videos.has(scene.video_path)) {
        ctx.save();
        if (scene.bg_blur) ctx.filter = `blur(${scene.bg_blur}px)`;
        drawCover(ctx, this.videos.get(scene.video_path), 0, 0, W, H, 1.04);
        ctx.restore();
      }
    }

    // 1. Floating frosted app dock + cursor hover magnify + micro-press + zoom launch
    drawAppDockLaunch(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const icons = scene.icons || ["Notes", "Chat", "Brand", "Studio", "Mail"];
      const targetIdx = Number(scene.target_index ?? Math.floor(icons.length / 2));
      const clickT = dur * 0.62;
      const inP = expoOut(clamp(lt / 0.55));
      const pressP = lt >= clickT ? Math.exp(-(lt - clickT) * 14) : 0;
      const zoomOut = lt > clickT + 0.12 ? inOutQuint(clamp((lt - clickT - 0.12) / (dur - clickT - 0.12))) : 0;

      ctx.save();
      const camZoom = lerp(0.92 + 0.08 * inP, 2.35, zoomOut);
      ctx.translate(W / 2, H / 2);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-W / 2, -H / 2);

      const iconSz = unit * 0.115;
      const gap = iconSz * 0.24;
      const dockW = icons.length * iconSz + (icons.length + 1) * gap;
      const dockH = iconSz + gap * 1.4;
      const dx = (W - dockW) / 2, dy = (H - dockH) / 2 + (1 - inP) * 35;

      ctx.shadowColor = T.shadow; ctx.shadowBlur = 38; ctx.shadowOffsetY = 16;
      rrect(ctx, dx, dy, dockW, dockH, dockH * 0.34);
      ctx.fillStyle = T.glass; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = T.cardBorder; ctx.lineWidth = 2; ctx.stroke();

      let targetX = W / 2, targetY = H / 2;
      icons.forEach((lbl, i) => {
        const ix = dx + gap + i * (iconSz + gap);
        const iy = dy + (dockH - iconSz) / 2;
        const isTarget = i === targetIdx;
        const hover = isTarget ? expoOut(clamp((lt - dur * 0.28) / 0.25)) : 0;
        const sc = 1 + 0.18 * hover - 0.14 * (isTarget ? pressP : 0);
        const cx = ix + iconSz / 2, cy = iy + iconSz / 2;
        if (isTarget) { targetX = cx; targetY = cy; }

        ctx.save();
        ctx.translate(cx, cy); ctx.scale(sc, sc);
        rrect(ctx, -iconSz / 2, -iconSz / 2, iconSz, iconSz, iconSz * 0.24);
        ctx.fillStyle = isTarget ? T.accent : (T.isDark ? "rgba(255,255,255,0.12)" : "#E2E8F0");
        ctx.fill();
        ctx.font = `800 ${Math.round(iconSz * 0.36)}px 'PlusJakartaSans', sans-serif`;
        ctx.fillStyle = isTarget ? "#FFFFFF" : T.text;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(lbl).slice(0, 2).toUpperCase(), 0, 2);
        ctx.restore();
      });

      const curP = expoOut(clamp(lt / (clickT * 0.92)));
      const cx = lerp(W * 0.72, targetX + 8, curP);
      const cy = lerp(H * 0.76, targetY + 12, curP);
      drawPointerCursor(ctx, cx, cy, 1 - 0.12 * pressP, false);
      ctx.restore();
    }

    // 2. Camera-tracked frosted prompt/search bar with typing caret & send press
    drawPromptSearchBar(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const greeting = scene.greeting || "";
      const promptText = scene.prompt || "Help me design something unforgettable";
      const typeStart = dur * 0.15, typeEnd = dur * 0.68;
      const chars = Math.floor(clamp((lt - typeStart) / Math.max(0.1, typeEnd - typeStart)) * promptText.length);
      const shown = promptText.slice(0, chars);
      const clickT = dur * 0.80;
      const press = lt >= clickT ? Math.exp(-(lt - clickT) * 16) : 0;

      // Camera glide tracking typing caret (SEEN in Video-49345 & Video-18602)
      const trackP = clamp((lt - typeStart) / Math.max(0.1, typeEnd - typeStart));
      const panX = lerp(unit * 0.08, -unit * 0.10, cubicOut(trackP));
      const zoom = 1.0 + 0.14 * expoOut(clamp(lt / 0.6)) + (lt > clickT - 0.15 ? 0.18 * expoOut(clamp((lt - clickT + 0.15) / 0.35)) : 0);

      ctx.save();
      ctx.translate(W / 2 + panX, H / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -H / 2);

      const barW = Math.min(W * 0.68, 960), barH = unit * 0.11;
      const bx = (W - barW) / 2, by = H * 0.50 - barH / 2;

      if (greeting) {
        ctx.font = `500 ${Math.round(unit * 0.052)}px Georgia, serif`;
        ctx.fillStyle = T.text;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(`✳  ${greeting}`, W / 2, by - unit * 0.085);
      }

      ctx.shadowColor = T.shadow; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
      rrect(ctx, bx, by, barW, barH, scene.pill === false ? 22 : barH / 2);
      ctx.fillStyle = T.glass; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = T.cardBorder; ctx.lineWidth = 2; ctx.stroke();

      // Leading badge
      const dotR = barH * 0.24;
      ctx.beginPath(); ctx.arc(bx + barH * 0.5, by + barH / 2, dotR, 0, Math.PI * 2);
      ctx.fillStyle = T.accent; ctx.fill();

      // Typed text + blinking caret
      const tfs = Math.round(barH * 0.33);
      ctx.font = `500 ${tfs}px 'PlusJakartaSans', sans-serif`;
      ctx.fillStyle = shown ? T.text : T.muted;
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      const txtX = bx + barH * 0.95;
      const display = shown || (scene.placeholder || "Search for ideas...");
      ctx.fillText(display, txtX, by + barH / 2);
      const caretX = txtX + ctx.measureText(shown).width + 3;
      if (Math.floor(lt * 2.4) % 2 === 0 || chars < promptText.length) {
        ctx.fillStyle = T.accent;
        ctx.fillRect(caretX, by + barH * 0.28, 3, barH * 0.44);
      }

      // Send/Search button with press squash
      const btnSz = barH * 0.64;
      const btnX = bx + barW - btnSz - barH * 0.18;
      const btnY = by + (barH - btnSz) / 2;
      ctx.save();
      ctx.translate(btnX + btnSz / 2, btnY + btnSz / 2);
      ctx.scale(1 - 0.14 * press, 1 - 0.14 * press);
      rrect(ctx, -btnSz / 2, -btnSz / 2, btnSz, btnSz, btnSz * 0.32);
      ctx.fillStyle = T.accent; ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 ${Math.round(btnSz * 0.46)}px 'PlusJakartaSans', sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("↑", 0, 1);
      ctx.restore();

      if (lt > typeEnd - 0.1) {
        const cp = expoOut(clamp((lt - typeEnd + 0.1) / 0.28));
        drawPointerCursor(ctx, lerp(caretX + 60, btnX + btnSz * 0.55, cp), lerp(by + barH + 55, btnY + btnSz * 0.55, cp), 1 - 0.12 * press, true);
      }
      ctx.restore();
    }

    // 3. Chromatic prism shimmer -> 3D tilted hero card -> Z-depth floating masonry grid
    drawPrismCardGrid(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const gridIn = expoOut(clamp((lt - dur * 0.34) / 0.55));
      const tilt = lerp(-0.08, 0.03, p);

      // Z-depth surrounding masonry cards
      const cols = 4, cardW = W * 0.21, cardH = H * 0.34;
      const palette = [T.accent, "#6366F1", "#10B981", "#F59E0B", "#EC4899", "#38BDF8"];
      if (gridIn > 0.01) {
        ctx.save();
        ctx.globalAlpha = gridIn;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < cols; c++) {
            if (r === 1 && c === 1) continue;
            const bx = W * 0.06 + c * (cardW + W * 0.025);
            const by = -H * 0.06 + r * (cardH + H * 0.04) + (c % 2 ? H * 0.07 : 0);
            const push = (1 - gridIn) * (c < 2 ? -240 : 240);
            rrect(ctx, bx + push, by + (1 - gridIn) * 140, cardW, cardH, 22);
            const g = ctx.createLinearGradient(bx, by, bx + cardW, by + cardH);
            g.addColorStop(0, hexRgba(palette[(r * cols + c) % palette.length], 0.26));
            g.addColorStop(1, hexRgba(palette[(r * cols + c + 2) % palette.length], 0.10));
            ctx.fillStyle = g; ctx.fill();
            ctx.strokeStyle = T.cardBorder; ctx.lineWidth = 2; ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Hero center 3D tilted card
      const hw = lerp(unit * 0.42, cardW * 1.15, gridIn);
      const hh = lerp(unit * 0.54, cardH * 1.18, gridIn);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(tilt * (1 - gridIn * 0.6));
      ctx.shadowColor = T.shadow; ctx.shadowBlur = 44; ctx.shadowOffsetY = 20;
      rrect(ctx, -hw / 2, -hh / 2, hw, hh, 24);
      ctx.fillStyle = T.card; ctx.fill();
      ctx.shadowBlur = 0;
      if (scene.image_path && this.images.has(scene.image_path)) {
        ctx.save(); rrect(ctx, -hw / 2, -hh / 2, hw, hh, 24); ctx.clip();
        drawCover(ctx, this.images.get(scene.image_path), -hw / 2, -hh / 2, hw, hh, 1.03);
        ctx.restore();
      } else {
        const hg = ctx.createLinearGradient(-hw / 2, -hh / 2, hw / 2, hh / 2);
        hg.addColorStop(0, hexRgba(T.accent, 0.85));
        hg.addColorStop(1, hexRgba(T.accent2, 0.85));
        ctx.fillStyle = hg; ctx.fill();
      }
      // 3-frame chromatic holographic prism shimmer on entry (SEEN in Video-18602 edits_01)
      if (lt < 0.22) {
        const sp = 1 - lt / 0.22;
        const pg = ctx.createLinearGradient(-hw / 2, -hh / 2, hw / 2, hh / 2);
        pg.addColorStop(0, `rgba(255,230,60,${0.7 * sp})`);
        pg.addColorStop(0.5, `rgba(236,72,153,${0.75 * sp})`);
        pg.addColorStop(1, `rgba(99,102,241,${0.75 * sp})`);
        ctx.fillStyle = pg; ctx.fill();
      }
      if (scene.badge) {
        rrect(ctx, hw / 2 - 110, -hh / 2 + 16, 94, 34, 17);
        ctx.fillStyle = "rgba(15,23,42,0.82)"; ctx.fill();
        ctx.fillStyle = "#FFFFFF"; ctx.font = "700 15px 'PlusJakartaSans', sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(scene.badge, hw / 2 - 63, -hh / 2 + 33);
      }
      ctx.restore();
    }

    // 4. Swiss crimson center mark exploding radially into 8 orbiting mini-UI cards (SEEN in Video-76942)
    drawOrbitalConstellation(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const nodes = scene.nodes || ["UI 01", "UI 02", "UI 03", "UI 04", "UI 05", "UI 06", "UI 07", "UI 08"];
      const expand = backOut(clamp(lt / 0.65));
      const rot = p * 0.35;
      const rad = unit * 0.34 * expand;

      // Soft crimson/accent back-glow behind ring
      const glow = ctx.createRadialGradient(W / 2, H / 2, rad * 0.5, W / 2, H / 2, rad * 1.45);
      glow.addColorStop(0, hexRgba(T.accent, 0.22 * expand));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

      // Spokes + mini UI cards
      const nw = unit * 0.16, nh = unit * 0.105;
      nodes.forEach((lbl, i) => {
        const ang = (i / nodes.length) * Math.PI * 2 - Math.PI / 2 + rot;
        const nx = W / 2 + Math.cos(ang) * rad;
        const ny = H / 2 + Math.sin(ang) * rad;
        ctx.strokeStyle = hexRgba(T.text, 0.22 * expand);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(W / 2, H / 2); ctx.lineTo(nx, ny); ctx.stroke();

        ctx.save();
        ctx.shadowColor = T.shadow; ctx.shadowBlur = 22;
        rrect(ctx, nx - nw / 2, ny - nh / 2, nw, nh, 14);
        ctx.fillStyle = i % 3 === 0 ? "#FFFFFF" : "#111827";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = hexRgba(T.accent, 0.45); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = i % 3 === 0 ? "#0F172A" : "#F8FAFC";
        ctx.font = `700 ${Math.round(unit * 0.018)}px 'PlusJakartaSans', sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(lbl, nx, ny);
        ctx.restore();
      });

      // Center headline or circular brand badge
      if (scene.center_text) {
        ctx.font = `500 ${Math.round(unit * 0.044)}px 'PlusJakartaSans', sans-serif`;
        ctx.fillStyle = T.text; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(scene.center_text, W / 2, H / 2);
      } else {
        ctx.beginPath(); ctx.arc(W / 2, H / 2, unit * 0.055, 0, Math.PI * 2);
        ctx.fillStyle = T.accent; ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${Math.round(unit * 0.042)}px 'PlusJakartaSans', sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(scene.monogram || "✦", W / 2, H / 2 + 2);
      }
    }

    // 5. Warm obsidian glowing monospace code cascade (SEEN in Video-49345)
    drawCodeCascade(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const lines = scene.code_lines || [
        "struct CreativeEngine {",
        "  float smoothness = 0.965;",
        "  vec3 accent = #C46C51;",
        "};",
        "void compileMotion(Frame t) {",
        "  ease = expoOut(t.local);",
        "  camera.trackCursor(ease);",
        "  renderGlassLayer(t, 1080p);",
        "}",
      ];
      const fs = Math.round(unit * 0.025);
      ctx.save();
      ctx.font = `500 ${fs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      const startX = W * 0.34;
      const scrollY = lerp(H * 0.24, H * 0.14, p);
      lines.forEach((ln, i) => {
        const lp = expoOut(clamp((lt - i * 0.09) / 0.25));
        if (lp <= 0.01) return;
        const y = scrollY + i * fs * 1.65;
        ctx.globalAlpha = lp;
        ctx.shadowColor = hexRgba(T.accent, 0.75);
        ctx.shadowBlur = i < 3 ? 18 : 6;
        ctx.fillStyle = i % 4 === 0 ? T.accent2 : "#F5EBE6";
        ctx.fillText(ln, startX, y);
      });
      ctx.restore();
    }

    // 6. Oversized light+bold weight-contrast typography + velocity slide (SEEN in Video-18602, Video-6663, Video-76942)
    drawKineticWordWipe(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const inP = expoOut(clamp(lt / 0.48));
      const lightPart = scene.light_text || "Save the";
      const boldPart = scene.bold_text || scene.title || "Vibe!";
      const slideX = (1 - inP) * W * 0.28;

      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (lightPart) {
        ctx.font = `300 ${Math.round(unit * 0.072)}px 'PlusJakartaSans', sans-serif`;
        ctx.fillStyle = scene.accent_light ? T.accent : T.text;
        ctx.globalAlpha = inP;
        ctx.fillText(lightPart, W / 2 - slideX * 0.45, H * 0.43);
      }
      ctx.font = `800 ${Math.round(unit * 0.125)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillStyle = scene.accent_bold ? T.accent : T.text;
      ctx.globalAlpha = inP;
      ctx.shadowColor = T.shadow; ctx.shadowBlur = 24;
      ctx.fillText(boldPart, W / 2 + slideX, H * 0.56);
      ctx.restore();
    }

    // 7. Sleek dark metallic brushed-sheen glass progress pill (SEEN in Video-33121)
    drawGlassProgressPill(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const pct = Math.round(lerp(0, Number(scene.percent ?? 98), expoOut(clamp(lt / (dur * 0.8)))));
      const pw = Math.min(W * 0.72, 920), ph = unit * 0.16;
      const px = (W - pw) / 2, py = (H - ph) / 2;

      ctx.save();
      rrect(ctx, px, py, pw, ph, ph / 2);
      ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 2; ctx.stroke();

      const fillW = Math.max(ph, pw * (pct / 100));
      const fg = ctx.createLinearGradient(px, py, px + fillW, py + ph);
      fg.addColorStop(0, "rgba(255,255,255,0.06)");
      fg.addColorStop(0.75, "rgba(255,255,255,0.28)");
      fg.addColorStop(1, hexRgba(T.accent, 0.55));
      rrect(ctx, px + 4, py + 4, fillW - 8, ph - 8, (ph - 8) / 2);
      ctx.fillStyle = fg; ctx.fill();

      ctx.font = `600 ${Math.round(ph * 0.38)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillText(`${pct}%`, px + fillW - ph * 0.35, py + ph / 2);
      ctx.restore();
    }

    // 8. Clean social/SaaS feature UI card with animated icon morph (SEEN in Video-6663)
    drawFeatureUIZoom(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const inP = expoOut(clamp(lt / 0.5));
      const zoom = lerp(0.95, 1.08, p);
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
      const cw = Math.min(W * 0.64, 780), ch = unit * 0.38;
      const cx = (W - cw) / 2, cy = (H - ch) / 2;
      ctx.shadowColor = T.shadow; ctx.shadowBlur = 36;
      rrect(ctx, cx, cy, cw, ch, 26);
      ctx.fillStyle = T.card; ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = T.cardBorder; ctx.lineWidth = 2; ctx.stroke();

      ctx.font = `400 ${Math.round(unit * 0.036)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillStyle = T.muted; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(scene.prefix || "What if your product had", cx + 44, cy + ch * 0.38);
      ctx.font = `800 ${Math.round(unit * 0.052)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillStyle = T.text;
      ctx.fillText(scene.feature || "Instant Smart Reminders?", cx + 44, cy + ch * 0.60);

      // Animated morphing accent badge on right
      const badgeR = unit * 0.048 * backOut(clamp((lt - 0.35) / 0.4));
      ctx.beginPath(); ctx.arc(cx + cw - 72, cy + ch * 0.5, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = T.accent; ctx.fill();
      ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "center";
      ctx.font = `800 ${Math.round(badgeR * 0.9)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillText("✓", cx + cw - 72, cy + ch * 0.5 + 2);
      ctx.restore();
    }

    // 9. Warm golden halation memory frame + circular spotlight + neon script (SEEN in Video-6663)
    drawMemoryHalation(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      ctx.fillStyle = "#060504";
      ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H * 0.48, unit * 0.52);
      glow.addColorStop(0, "rgba(255,205,95,0.88)");
      glow.addColorStop(0.5, "rgba(180,120,25,0.42)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

      const script = scene.script_text || "Forever?";
      const revealW = clamp((lt - 0.25) / Math.max(0.4, dur * 0.55));
      ctx.save();
      ctx.font = `400 ${Math.round(unit * 0.13)}px 'KaushanScript', cursive`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const tw = ctx.measureText(script).width + 60;
      ctx.beginPath();
      ctx.rect(W / 2 - tw / 2, 0, tw * revealW, H);
      ctx.clip();
      ctx.shadowColor = "#FACC15"; ctx.shadowBlur = 28;
      ctx.fillStyle = "#FEF08A";
      ctx.fillText(script, W / 2, H * 0.52);
      ctx.restore();
    }

    // 10. Minimalist brand mark + signature outro
    drawMinimalOutro(ctx, W, H, T, scene, lt, dur, p) {
      const unit = Math.min(W, H);
      const inP = expoOut(clamp(lt / 0.5));
      ctx.save();
      ctx.globalAlpha = inP;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (scene.monogram) {
        ctx.beginPath(); ctx.arc(W / 2, H * 0.42, unit * 0.08 * inP, 0, Math.PI * 2);
        ctx.fillStyle = T.accent; ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${Math.round(unit * 0.075)}px 'PlusJakartaSans', sans-serif`;
        ctx.fillText(scene.monogram, W / 2, H * 0.42 + 3);
      }
      ctx.font = `800 ${Math.round(unit * 0.044)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillStyle = T.text;
      ctx.fillText(scene.title || "CRAFTED WITH PRECISION", W / 2, H * (scene.monogram ? 0.57 : 0.48));
      if (scene.subtitle) {
        ctx.font = `500 ${Math.round(unit * 0.024)}px 'PlusJakartaSans', sans-serif`;
        ctx.fillStyle = T.muted;
        ctx.fillText(scene.subtitle, W / 2, H * (scene.monogram ? 0.63 : 0.55));
      }
      ctx.restore();
    }
  }

  window.KineticUIStage = KineticUIStage;
})();
