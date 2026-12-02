/**
 * StyleClone v3 Broadcast-Grade Pure-Function-of-t Composition Engine
 *
 * Implements shared/editor-contract.md:
 *   - window.renderOut(t)      -> pure synchronous deterministic draw
 *   - window.renderOutAsync(t) -> awaits <video> seeked before drawing (headless MP4)
 *   - window.READY             -> true once bundled OFL fonts & media are loaded
 *   - window.VH_DESIGN         -> style tokens from style-dna.json
 *   - window.VH_SCENES         -> scene ranges [{name, t0, t1}]
 */
(function () {
  "use strict";

  const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Deterministic seeded PRNG (Auditor fix B1: zero Math.random / Date.now)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 8 Calibrated Easing & Spring Curves
  const EASINGS = {
    linear: (t) => clamp(t),
    cubicOut: (t) => { const u = clamp(t); return 1 - Math.pow(1 - u, 3); },
    quartOut: (t) => { const u = clamp(t); return 1 - Math.pow(1 - u, 4); },
    expoOut: (t) => { const u = clamp(t); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); },
    backOut: (t) => {
      const u = clamp(t) - 1;
      const s = 1.55;
      return 1 + u * u * ((s + 1) * u + s);
    },
    spring: (t) => {
      const u = clamp(t);
      if (u === 0 || u === 1) return u;
      return 1 - Math.exp(-7.5 * u) * Math.cos(14.5 * u);
    },
    snap: (t) => { const u = clamp(t); return u >= 1 ? 1 : 1 - Math.pow(1 - u, 6); },
    inOutCubic: (t) => {
      const u = clamp(t);
      return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    },
  };

  function getEase(name) {
    return EASINGS[name] || EASINGS.expoOut;
  }

  function hexToRgba(hex, alpha = 1) {
    if (!hex || typeof hex !== "string") return `rgba(56,189,248,${alpha})`;
    if (hex.startsWith("rgb")) return hex;
    const h = hex.replace("#", "").trim();
    if (h.length !== 6) return `rgba(56,189,248,${alpha})`;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function countSyllables(word) {
    const w = String(word || "").toLowerCase().replace(/[^a-z]/g, "");
    if (w.length <= 3) return 1;
    const m = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").match(/[aeiouy]{1,2}/g);
    return Math.max(1, m ? m.length : 1);
  }

  // Syllable & punctuation-weighted word aligner when Whisper timestamps aren't supplied (Auditor fix M2)
  function buildWordTimings(scene) {
    const start = Number(scene.start || 0);
    const end = Number(scene.end || start + 2);
    const dur = Math.max(0.1, end - start);
    if (Array.isArray(scene.words) && scene.words.length > 0) {
      return scene.words.map((item) => {
        if (Array.isArray(item)) {
          return { word: String(item[0]), t0: Number(item[1]), t1: Number(item[2]), style: item[3] || "s" };
        }
        return {
          word: String(item.w || item.word || ""),
          t0: Number(item.s ?? item.t0 ?? start),
          t1: Number(item.e ?? item.t1 ?? end),
          style: item.style || "s",
        };
      });
    }
    const raw = String(scene.caption || "").trim();
    if (!raw) return [];
    const tokens = raw.split(/\s+/);
    const accentWords = new Set((scene.accent_words || []).map((w) => String(w).toLowerCase()));
    const weights = tokens.map((tok) => {
      let wt = countSyllables(tok) + 0.55;
      if (/[.!?]$/.test(tok)) wt += 1.4;
      else if (/[,;:]$/.test(tok)) wt += 0.7;
      return wt;
    });
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    let cur = start + Math.min(0.08, dur * 0.04);
    const usable = Math.max(0.1, dur - Math.min(0.16, dur * 0.08));
    return tokens.map((tok, i) => {
      const span = (weights[i] / totalW) * usable;
      const clean = tok.replace(/[^a-z0-9]/gi, "").toLowerCase();
      const style = accentWords.has(clean) ? "accent" : "s";
      const out = { word: tok, t0: cur, t1: cur + span, style };
      cur += span;
      return out;
    });
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width <= maxW || !cur) {
        cur = test;
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawCoverMedia(ctx, media, dx, dy, dw, dh, zoom = 1.0, faceX = 0.5, panX = 0, panY = 0) {
    const sw = media.videoWidth || media.naturalWidth || media.width;
    const sh = media.videoHeight || media.naturalHeight || media.height;
    if (!sw || !sh) return;
    const scale = Math.max((dw * zoom) / sw, (dh * zoom) / sh);
    const rw = sw * scale;
    const rh = sh * scale;
    const overflowX = Math.max(0, rw - dw);
    const overflowY = Math.max(0, rh - dh);
    const ox = dx - overflowX * clamp(faceX, 0, 1) + panX;
    const oy = dy - overflowY * 0.5 + panY;
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dw, dh);
    ctx.clip();
    ctx.drawImage(media, ox, oy, rw, rh);
    ctx.restore();
  }

  // Pre-rendered procedural grain tile for fast deterministic film grain
  function makeGrainTile() {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 160;
    const gctx = c.getContext("2d");
    const img = gctx.createImageData(160, 160);
    const rng = mulberry32(99173);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(rng() * 255);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    gctx.putImageData(img, 0, 0);
    return c;
  }

  class StyleCloneStage {
    constructor(canvas, design, storyboard) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.design = design || {};
      this.storyboard = storyboard || { scenes: [] };
      this.scenes = this.storyboard.scenes || [];
      this.duration = Number(
        this.storyboard.duration ||
        Math.max(...this.scenes.map((s) => Number(s.end || 0)), 5)
      );
      this.videos = new Map();
      this.images = new Map();
      this.grainTile = makeGrainTile();
      this.aspect = this.design.aspect || "16:9";
      this.setAspect(this.aspect);
    }

    setAspect(aspect) {
      this.aspect = aspect;
      if (aspect === "9:16") {
        this.W = 1080;
        this.H = 1920;
      } else {
        this.W = 1920;
        this.H = 1080;
      }
      this.canvas.width = this.W;
      this.canvas.height = this.H;
    }

    async preload() {
      const vidPaths = new Set();
      const imgPaths = new Set();
      for (const s of this.scenes) {
        if (s.video_path) vidPaths.add(s.video_path);
        if (s.talking_head_overlay) vidPaths.add(s.talking_head_overlay);
        if (s.image_path) imgPaths.add(s.image_path);
      }
      const promises = [];
      for (const p of vidPaths) {
        promises.push(new Promise((resolve) => {
          const v = document.createElement("video");
          v.src = p;
          v.muted = true;
          v.playsInline = true;
          v.preload = "auto";
          v.crossOrigin = "anonymous";
          const done = () => resolve();
          v.addEventListener("loadeddata", done, { once: true });
          v.addEventListener("error", done, { once: true });
          setTimeout(done, 4000);
          this.videos.set(p, v);
        }));
      }
      for (const p of imgPaths) {
        promises.push(new Promise((resolve) => {
          const im = new Image();
          im.crossOrigin = "anonymous";
          im.onload = () => resolve();
          im.onerror = () => resolve();
          im.src = p;
          this.images.set(p, im);
        }));
      }
      if (document.fonts && document.fonts.ready) {
        promises.push(document.fonts.ready);
      }
      await Promise.all(promises);
    }

    async seekVideoTo(v, sec) {
      if (!v || !v.duration || !isFinite(v.duration)) return;
      const target = ((sec % v.duration) + v.duration) % v.duration;
      if (Math.abs(v.currentTime - target) < 0.008) return;
      await new Promise((resolve) => {
        let settled = false;
        const fin = () => { if (!settled) { settled = true; resolve(); } };
        v.addEventListener("seeked", fin, { once: true });
        setTimeout(fin, 250);
        try { v.currentTime = target; } catch (_) { fin(); }
      });
    }

    syncVideoQuick(v, sec) {
      if (!v || !v.duration || !isFinite(v.duration)) return;
      const target = ((sec % v.duration) + v.duration) % v.duration;
      if (Math.abs(v.currentTime - target) > 0.04) {
        try { v.currentTime = target; } catch (_) {}
      }
    }

    findSceneIndex(t) {
      for (let i = 0; i < this.scenes.length; i++) {
        if (t >= Number(this.scenes[i].start) && t < Number(this.scenes[i].end)) return i;
      }
      return Math.max(0, this.scenes.length - 1);
    }

    // Async deterministic draw (awaits video seeked for headless MP4 frame capture)
    async renderOutAsync(t) {
      const idx = this.findSceneIndex(t);
      const s = this.scenes[idx];
      if (s) {
        const localT = t - Number(s.start || 0);
        if (s.video_path && this.videos.has(s.video_path)) {
          await this.seekVideoTo(this.videos.get(s.video_path), Number(s.clip_offset || 0) + localT);
        }
        if (s.talking_head_overlay && this.videos.has(s.talking_head_overlay)) {
          await this.seekVideoTo(this.videos.get(s.talking_head_overlay), Number(s.talking_head_offset ?? t));
        }
      }
      this.renderOut(t, true);
    }

    // Pure deterministic synchronous draw
    renderOut(t, alreadySeeked = false) {
      const ctx = this.ctx;
      const W = this.W, H = this.H;
      const D = this.design;
      const T = D.tokens || {
        polarity: "dark",
        background: "#0B0F1A",
        bg_alt: "#131B2E",
        card_bg: "#162036",
        card_border: "rgba(255,255,255,0.14)",
        text_primary: "#F8FAFC",
        text_muted: "#94A3B8",
        accent_primary: "#38BDF8",
        accent_secondary: "#10B981",
        shadow: "rgba(0,0,0,0.45)",
      };
      const ease = getEase((D.motion && D.motion.easing) || "expoOut");
      const fonts = D.fonts || {
        primary: "'PlusJakartaSans', 'Inter', system-ui, sans-serif",
        display: "'BarlowCondensed', 'PlusJakartaSans', sans-serif",
        accent: "'KaushanScript', 'CaveatBrush', cursive",
        hand: "'CaveatBrush', 'PatrickHand', cursive",
      };

      ctx.save();
      ctx.clearRect(0, 0, W, H);

      const idx = this.findSceneIndex(t);
      const scene = this.scenes[idx];
      if (!scene) {
        ctx.fillStyle = T.background;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        return;
      }

      const start = Number(scene.start || 0);
      const end = Number(scene.end || start + 2);
      const dur = Math.max(0.05, end - start);
      const localT = clamp(t - start, 0, dur);
      const p = clamp(localT / dur);
      const trans = scene.transition || "cut";
      const transDur = Number(scene.transition_dur || 0.24);

      // Compute transition transform (whip_left, whip_right, zoom_punch, wipe_left)
      let tx = 0, ty = 0, tScale = 1.0, fadeAlpha = 1.0, flashAlpha = 0.0, wipeFrac = 1.0;
      if (localT < transDur) {
        const tp = ease(localT / transDur);
        if (trans === "whip_left") tx = (1 - tp) * W * 0.65;
        else if (trans === "whip_right") tx = -(1 - tp) * W * 0.65;
        else if (trans === "zoom_punch") tScale = lerp(1.18, 1.0, tp);
        else if (trans === "fade_black" || trans === "cross_dissolve") fadeAlpha = tp;
        else if (trans === "flash_white") flashAlpha = (1 - tp) * 0.85;
        else if (trans === "wipe_left") wipeFrac = tp;
      }
      if (trans === "fade_black" && (dur - localT) < transDur) {
        fadeAlpha = Math.min(fadeAlpha, clamp((dur - localT) / transDur));
      }

      if (wipeFrac < 0.999) {
        ctx.beginPath();
        ctx.rect(0, 0, W * wipeFrac, H);
        ctx.clip();
      }

      ctx.translate(W / 2 + tx, H / 2 + ty);
      ctx.scale(tScale, tScale);
      ctx.translate(-W / 2, -H / 2);

      // 1. Background surface (dark_studio, graph_paper, dot_grid, warm_paper, clean_light)
      this.drawSurface(ctx, W, H, T, D.surface_style || "dark_studio", t, scene);

      // Determine split-screen layout
      const pipPos = scene.talking_head_placement || "circle_br";
      const hasOverlay = Boolean(scene.talking_head_overlay && this.videos.has(scene.talking_head_overlay));
      const splitMode = hasOverlay && (pipPos === "split_left" || pipPos === "split_right");
      const isVertical = H > W;
      let cx0 = 0, cy0 = 0, cw = W, ch = H;
      if (splitMode) {
        if (isVertical) {
          ch = Math.floor(H * 0.5);
          cy0 = pipPos === "split_left" ? ch : 0;
        } else {
          cw = Math.floor(W * 0.5);
          cx0 = pipPos === "split_left" ? cw : 0;
        }
      }

      const inP = ease(clamp(localT / 0.42));
      const stype = scene.type || "kinetic_title";

      // 2. Render active scene
      if (stype === "talking_head") {
        this.drawTalkingHead(ctx, scene, W, H, localT, p, alreadySeeked, D);
      } else if (stype === "raw_footage") {
        this.drawRawFootage(ctx, scene, cx0, cy0, cw, ch, localT, p, alreadySeeked, D);
      } else if (stype === "source_image") {
        this.drawSourceImage(ctx, scene, cx0, cy0, cw, ch, localT, p, inP, T, fonts, ease);
      } else if (stype === "stat_callout") {
        this.drawStatCallout(ctx, scene, cx0, cy0, cw, ch, localT, dur, inP, T, fonts, ease);
      } else if (stype === "split_compare") {
        this.drawSplitCompare(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts, ease);
      } else if (stype === "growth_curve") {
        this.drawGrowthCurve(ctx, scene, cx0, cy0, cw, ch, localT, dur, inP, T, fonts, ease);
      } else if (stype === "bar_chart") {
        this.drawBarChart(ctx, scene, cx0, cy0, cw, ch, localT, dur, inP, T, fonts, ease);
      } else if (stype === "timeline_steps") {
        this.drawTimelineSteps(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts, ease);
      } else if (stype === "quote_callout") {
        this.drawQuoteCallout(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts);
      } else if (stype === "progress_ring") {
        this.drawProgressRing(ctx, scene, cx0, cy0, cw, ch, localT, dur, inP, T, fonts, ease);
      } else if (stype === "bullet_reveal") {
        this.drawBulletReveal(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts, ease);
      } else {
        this.drawKineticTitle(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts, ease);
      }

      // 3. Talking-head overlay (PiP, Circle, or Split)
      if (hasOverlay) {
        this.drawTalkingHeadOverlay(ctx, scene, W, H, t, alreadySeeked, T, isVertical);
      }

      // 4. Optional Lower Third badge
      if (scene.lower_third) {
        this.drawLowerThird(ctx, scene.lower_third, W, H, localT, inP, T, fonts);
      }

      // 5. Word-Level Synced Captions (5 archetypes, safe-zone enforced)
      if (scene.caption || (Array.isArray(scene.words) && scene.words.length)) {
        this.drawCaptions(ctx, scene, W, H, t, T, D, fonts, ease);
      }

      // 6. Post-processing: Vignette + Deterministic Film Grain + Transition Fade/Flash
      this.drawPostFX(ctx, W, H, t, D.grading || {}, fadeAlpha, flashAlpha);

      ctx.restore();
    }

    drawSurface(ctx, W, H, T, style, t, scene) {
      const surface = scene.surface_style || style;
      if (surface === "graph_paper") {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        g.addColorStop(0, "#ECECEC");
        g.addColorStop(0.6, "#E0E0E0");
        g.addColorStop(1, "#CFCFCF");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Subtle 4x4/grid lines
        const step = Math.round(Math.min(W, H) * 0.085);
        ctx.strokeStyle = "rgba(0,0,0,0.065)";
        ctx.lineWidth = 1.5;
        for (let x = step; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = step; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        // Soft diagonal studio streak
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5);
        ctx.rotate(-0.48);
        const sg = ctx.createLinearGradient(-W, 0, W, 0);
        sg.addColorStop(0.2, "rgba(255,255,255,0)");
        sg.addColorStop(0.45, "rgba(255,255,255,0.32)");
        sg.addColorStop(0.55, "rgba(255,255,255,0)");
        ctx.fillStyle = sg;
        ctx.fillRect(-W, -H, W * 2, H * 2);
        ctx.restore();
        return;
      }
      if (surface === "warm_paper" || surface === "clean_light") {
        ctx.fillStyle = surface === "warm_paper" ? "#F5EFE6" : T.background;
        ctx.fillRect(0, 0, W, H);
        return;
      }
      // Default dark_studio / dot_grid
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.36, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
      bg.addColorStop(0, T.bg_alt);
      bg.addColorStop(1, T.background);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle ambient accent glow drifting gently with t
      const gx = W * (0.28 + 0.06 * Math.sin(t * 0.55));
      const gy = H * (0.24 + 0.04 * Math.cos(t * 0.4));
      const orb = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.min(W, H) * 0.52);
      orb.addColorStop(0, hexToRgba(T.accent_primary, 0.14));
      orb.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural dot grid
      const gap = Math.round(Math.min(W, H) * 0.055);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let y = gap; y < H; y += gap) {
        for (let x = gap; x < W; x += gap) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    drawTalkingHead(ctx, scene, W, H, localT, p, alreadySeeked, D) {
      const v = this.videos.get(scene.video_path);
      if (!v) return;
      if (!alreadySeeked) this.syncVideoQuick(v, Number(scene.clip_offset || 0) + localT);
      const baseZoom = Number(scene.zoom || (scene.placement === "punch_in" ? 1.15 : 1.0));
      const drift = Number(scene.ken_burns || 0.025) * p;
      const faceX = Number(scene.face_x ?? 0.5);
      // Skin-tone protection (Auditor fix M4): never distort talking-head skin tones by default
      ctx.save();
      if (D.grading && D.grading.protect_skin_tones === false) {
        ctx.filter = `contrast(${D.grading.contrast_class === "high_punch" ? 1.1 : 1.03})`;
      }
      drawCoverMedia(ctx, v, 0, 0, W, H, baseZoom + drift, faceX);
      ctx.restore();
      // Gentle bottom scrim for caption legibility
      const sc = ctx.createLinearGradient(0, H * 0.62, 0, H);
      sc.addColorStop(0, "rgba(0,0,0,0)");
      sc.addColorStop(1, "rgba(0,0,0,0.52)");
      ctx.fillStyle = sc;
      ctx.fillRect(0, H * 0.62, W, H * 0.38);
    }

    drawRawFootage(ctx, scene, cx0, cy0, cw, ch, localT, p, alreadySeeked, D) {
      const v = this.videos.get(scene.video_path);
      if (!v) return;
      if (!alreadySeeked) this.syncVideoQuick(v, Number(scene.clip_offset || 0) + localT);
      const zoom = Number(scene.zoom || 1.0) + Number(scene.ken_burns ?? 0.06) * p;
      ctx.save();
      const g = D.grading || {};
      const contrast = g.contrast_class === "high_punch" ? 1.12 : (g.contrast_class === "soft_filmic" ? 0.94 : 1.04);
      const sat = g.saturation_class === "monochrome" ? 0.05 : (g.saturation_class === "desaturated" ? 0.72 : (g.saturation_class === "vivid" ? 1.22 : 1.02));
      ctx.filter = `contrast(${contrast}) saturate(${sat})`;
      drawCoverMedia(ctx, v, cx0, cy0, cw, ch, zoom, 0.5);
      ctx.restore();
      const dim = Number(scene.dim ?? 0.28);
      if (dim > 0) {
        ctx.fillStyle = `rgba(0,0,0,${dim})`;
        ctx.fillRect(cx0, cy0, cw, ch);
      }
    }

    drawSourceImage(ctx, scene, cx0, cy0, cw, ch, localT, p, inP, T, fonts, ease) {
      const im = this.images.get(scene.image_path);
      if (!im || !im.naturalWidth) return;
      ctx.save();
      ctx.filter = "blur(26px) brightness(0.45)";
      drawCoverMedia(ctx, im, cx0, cy0, cw, ch, 1.16);
      ctx.restore();

      const maxW = cw * 0.78, maxH = ch * 0.64;
      const scale = Math.min(maxW / im.naturalWidth, maxH / im.naturalHeight) * (0.92 + 0.08 * inP + 0.03 * p);
      const dw = im.naturalWidth * scale;
      const dh = im.naturalHeight * scale;
      const dx = cx0 + (cw - dw) / 2;
      const dy = cy0 + (ch - dh) / 2 - ch * 0.02;

      ctx.save();
      ctx.shadowColor = T.shadow;
      ctx.shadowBlur = 42;
      ctx.shadowOffsetY = 18;
      drawRoundedRect(ctx, dx, dy, dw, dh, 22);
      ctx.fillStyle = T.card_bg;
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, dx, dy, dw, dh, 22);
      ctx.clip();
      ctx.drawImage(im, dx, dy, dw, dh);
      ctx.restore();

      drawRoundedRect(ctx, dx, dy, dw, dh, 22);
      ctx.strokeStyle = hexToRgba(T.accent_primary, 0.8);
      ctx.lineWidth = 3;
      ctx.stroke();

      if (Array.isArray(scene.highlight_box) && scene.highlight_box.length === 4 && localT > 0.3) {
        const hp = ease(clamp((localT - 0.3) / 0.35));
        const [hx, hy, hw, hh] = scene.highlight_box;
        drawRoundedRect(ctx, dx + hx * dw, dy + hy * dh, hw * dw * hp, hh * dh, 8);
        ctx.fillStyle = hexToRgba(T.accent_primary, 0.28);
        ctx.fill();
        ctx.strokeStyle = T.accent_primary;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (scene.source_label) {
        const fs = Math.round(Math.min(cw, ch) * 0.022);
        ctx.font = `700 ${fs}px ${fonts.primary}`;
        const tw = ctx.measureText(scene.source_label).width;
        drawRoundedRect(ctx, dx, dy + dh + 16, tw + 28, fs + 18, 12);
        ctx.fillStyle = "rgba(0,0,0,0.72)";
        ctx.fill();
        ctx.fillStyle = "#E2E8F0";
        ctx.textBaseline = "middle";
        ctx.fillText(scene.source_label, dx + 14, dy + dh + 16 + (fs + 18) / 2);
      }
    }

    drawKineticTitle(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts, ease) {
      const unit = Math.min(cw, ch);
      const kicker = scene.kicker || "";
      const title = scene.title || "";
      const sub = scene.subtitle || "";
      const uppercase = this.design.typography && this.design.typography.uppercase_titles;
      const dispTitle = uppercase ? title.toUpperCase() : title;

      let y = cy0 + ch * 0.34 + (1 - inP) * 32;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (kicker) {
        const kfs = Math.round(unit * 0.024);
        ctx.font = `800 ${kfs}px ${fonts.primary}`;
        const kw = ctx.measureText(kicker.toUpperCase()).width + 38;
        const kh = kfs + 22;
        ctx.globalAlpha = inP;
        drawRoundedRect(ctx, cx0 + (cw - kw) / 2, y - kh / 2, kw, kh, kh / 2);
        ctx.fillStyle = hexToRgba(T.accent_primary, 0.16);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(T.accent_primary, 0.72);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = T.accent_primary;
        ctx.fillText(kicker.toUpperCase(), cx0 + cw / 2, y);
        y += kh + unit * 0.055;
      }

      const tfs = Math.round(unit * (cw < ch ? 0.088 : 0.078));
      ctx.font = `800 ${tfs}px ${fonts.primary}`;
      const lines = wrapLines(ctx, dispTitle, cw * 0.84);
      lines.forEach((line, li) => {
        const lp = ease(clamp((localT - li * 0.10) / 0.38));
        ctx.save();
        ctx.globalAlpha = lp;
        ctx.fillStyle = T.text_primary;
        ctx.shadowColor = T.shadow;
        ctx.shadowBlur = 22;
        ctx.fillText(line, cx0 + cw / 2, y + (1 - lp) * 26);
        ctx.restore();
        y += tfs * 1.15;
      });

      if (sub) {
        const sp = ease(clamp((localT - 0.25) / 0.38));
        const sfs = Math.round(unit * 0.032);
        ctx.save();
        ctx.globalAlpha = sp;
        ctx.font = `500 ${sfs}px ${fonts.primary}`;
        ctx.fillStyle = T.text_muted;
        const slines = wrapLines(ctx, sub, cw * 0.78);
        y += unit * 0.022;
        for (const sl of slines) {
          ctx.fillText(sl, cx0 + cw / 2, y);
          y += sfs * 1.32;
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    drawStatCallout(ctx, scene, cx0, cy0, cw, ch, localT, dur, inP, T, fonts, ease) {
      const unit = Math.min(cw, ch);
      const raw = String(scene.stat || "10x");
      const m = raw.match(/(\d+(?:\.\d+)?)/);
      let shown = raw;
      if (m) {
        const target = parseFloat(m[1]);
        const cur = target * ease(clamp(localT / Math.min(0.95, dur * 0.6)));
        const fmt = m[1].includes(".") ? cur.toFixed(1) : String(Math.round(cur));
        shown = raw.slice(0, m.index) + fmt + raw.slice(m.index + m[0].length);
      }
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const sfs = Math.round(unit * 0.18);
      ctx.font = `800 ${sfs}px ${fonts.display}`;
      ctx.shadowColor = hexToRgba(T.accent_primary, 0.55);
      ctx.shadowBlur = 36;
      ctx.fillStyle = T.accent_primary;
      ctx.globalAlpha = inP;
      const sy = cy0 + ch * 0.42 + (1 - inP) * 34;
      ctx.fillText(shown, cx0 + cw / 2, sy);

      ctx.shadowBlur = 0;
      const lfs = Math.round(unit * 0.044);
      ctx.font = `700 ${lfs}px ${fonts.primary}`;
      ctx.fillStyle = T.text_primary;
      const lines = wrapLines(ctx, scene.title || "", cw * 0.8);
      lines.forEach((ln, i) => ctx.fillText(ln, cx0 + cw / 2, sy + sfs * 0.68 + i * lfs * 1.25));
      ctx.restore();
    }

    drawSplitCompare(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts, ease) {
      const unit = Math.min(cw, ch);
      const verticalCards = cw < ch;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const hfs = Math.round(unit * 0.046);
      ctx.font = `800 ${hfs}px ${fonts.primary}`;
      ctx.fillStyle = T.text_primary;
      ctx.globalAlpha = inP;
      ctx.fillText(scene.title || "", cx0 + cw / 2, cy0 + ch * 0.12);

      const cols = [
        { title: scene.left_title || "Before", items: scene.left_items || [], accent: T.text_muted },
        { title: scene.right_title || "After", items: scene.right_items || [], accent: T.accent_secondary },
      ];
      const pad = unit * 0.045;
      cols.forEach((col, ci) => {
        const cardW = verticalCards ? cw * 0.84 : cw * 0.40;
        const cardH = verticalCards ? ch * 0.30 : ch * 0.56;
        const x = verticalCards ? cx0 + (cw - cardW) / 2 : (cx0 + cw / 2 + (ci === 0 ? -cardW - pad / 2 : pad / 2));
        const y = verticalCards ? (cy0 + ch * 0.21 + ci * (cardH + pad)) : (cy0 + ch * 0.23);
        const cp = ease(clamp((localT - ci * 0.12) / 0.38));

        ctx.save();
        ctx.globalAlpha = cp;
        ctx.shadowColor = T.shadow;
        ctx.shadowBlur = 28;
        drawRoundedRect(ctx, x, y + (1 - cp) * 24, cardW, cardH, 24);
        // Polarity-aware card surface (Auditor fix M4: works on dark & light!)
        ctx.fillStyle = T.card_bg;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = hexToRgba(col.accent, 0.7);
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = "left";
        const ctfs = Math.round(unit * 0.038);
        ctx.font = `800 ${ctfs}px ${fonts.primary}`;
        ctx.fillStyle = col.accent;
        ctx.fillText(col.title, x + 32, y + 42 + (1 - cp) * 24);

        const bfs = Math.round(unit * 0.027);
        ctx.font = `500 ${bfs}px ${fonts.primary}`;
        ctx.fillStyle = T.text_primary;
        col.items.forEach((it, ii) => {
          const ip = ease(clamp((localT - 0.18 - ii * 0.18) / 0.32));
          ctx.globalAlpha = ip;
          const wrapped = wrapLines(ctx, `•  ${it}`, cardW - 64);
          wrapped.forEach((wl, wi) => {
            ctx.fillText(wl, x + 32, y + 102 + ii * (bfs * 2.2) + wi * (bfs * 1.25));
          });
        });
        ctx.restore();
      });
      ctx.restore();
    }

    drawGrowthCurve(ctx, scene, cx0, cy0, cw, ch, localT, dur, inP, T, fonts, ease) {
      const unit = Math.min(cw, ch);
      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${Math.round(unit * 0.052)}px ${fonts.primary}`;
      ctx.fillStyle = T.text_primary;
      ctx.globalAlpha = inP;
      ctx.fillText(scene.title || "Compound Growth", cx0 + cw * 0.08, cy0 + ch * 0.15);

      const x0 = cx0 + cw * 0.09, x1 = cx0 + cw * 0.91;
      const y0 = cy0 + ch * 0.78, y1 = cy0 + ch * 0.30;
      ctx.strokeStyle = hexToRgba(T.text_muted, 0.22);
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) {
        const gy = lerp(y0, y1, k / 3);
        ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
      }
      const prog = ease(clamp(localT / Math.max(0.5, dur * 0.72)));
      const steps = Math.max(2, Math.floor(80 * prog));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / 80;
        const yn = (Math.exp(3.1 * u) - 1) / (Math.exp(3.1) - 1);
        pts.push([lerp(x0, x1, u), lerp(y0 - 6, y1, yn)]);
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], y0);
      pts.forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.lineTo(pts[pts.length - 1][0], y0);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, y1, 0, y0);
      grad.addColorStop(0, hexToRgba(T.accent_secondary, 0.35));
      grad.addColorStop(1, hexToRgba(T.accent_secondary, 0.0));
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.strokeStyle = T.accent_secondary;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.shadowColor = hexToRgba(T.accent_secondary, 0.65);
      ctx.shadowBlur = 16;
      ctx.stroke();

      const last = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(last[0], last[1], 11, 0, Math.PI * 2);
      ctx.fillStyle = T.accent_secondary;
      ctx.fill();
      ctx.strokeStyle = T.text_primary;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    drawBarChart(ctx, scene, cx0, cy0, cw, ch, localT, dur, inP, T, fonts, ease) {
      const unit = Math.min(cw, ch);
      const bars = scene.bars || [{ label: "A", value: 35 }, { label: "B", value: 65 }, { label: "C", value: 95, highlight: true }];
      const maxV = Math.max(...bars.map((b) => Number(b.value || 1)), 1);
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = `800 ${Math.round(unit * 0.048)}px ${fonts.primary}`;
      ctx.fillStyle = T.text_primary;
      ctx.globalAlpha = inP;
      ctx.fillText(scene.title || "Comparison", cx0 + cw / 2, cy0 + ch * 0.14);

      const areaW = cw * 0.78, xStart = cx0 + cw * 0.11;
      const baseY = cy0 + ch * 0.76, maxH = ch * 0.46;
      const slot = areaW / bars.length;
      const bw = Math.min(slot * 0.56, 150);
      bars.forEach((b, i) => {
        const bp = ease(clamp((localT - i * 0.12) / 0.52));
        const bh = (Number(b.value) / maxV) * maxH * bp;
        const bx = xStart + slot * i + (slot - bw) / 2;
        const by = baseY - bh;
        drawRoundedRect(ctx, bx, by, bw, Math.max(8, bh), 14);
        ctx.fillStyle = b.highlight ? T.accent_primary : hexToRgba(T.text_muted, 0.45);
        ctx.fill();
        ctx.font = `700 ${Math.round(unit * 0.028)}px ${fonts.primary}`;
        ctx.fillStyle = b.highlight ? T.accent_primary : T.text_primary;
        ctx.fillText(b.display || String(b.value), bx + bw / 2, by - 20);
        ctx.fillStyle = T.text_muted;
        ctx.fillText(b.label || "", bx + bw / 2, baseY + 34);
      });
      ctx.restore();
    }

    drawTimelineSteps(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts, ease) {
      const unit = Math.min(cw, ch);
      const steps = scene.steps || ["Measure", "Architect", "Compile", "Verify"];
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = `800 ${Math.round(unit * 0.048)}px ${fonts.primary}`;
      ctx.fillStyle = T.text_primary;
      ctx.globalAlpha = inP;
      ctx.fillText(scene.title || "Workflow", cx0 + cw / 2, cy0 + ch * 0.16);

      const yMid = cy0 + ch * 0.50;
      const x0 = cx0 + cw * 0.14, x1 = cx0 + cw * 0.86;
      const lineP = ease(clamp(localT / 0.75));
      ctx.strokeStyle = hexToRgba(T.accent_primary, 0.55);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0, yMid);
      ctx.lineTo(lerp(x0, x1, lineP), yMid);
      ctx.stroke();

      steps.forEach((st, i) => {
        const u = steps.length > 1 ? i / (steps.length - 1) : 0.5;
        const nx = lerp(x0, x1, u);
        const np = ease(clamp((localT - i * 0.18) / 0.35));
        ctx.save();
        ctx.globalAlpha = np;
        ctx.beginPath();
        ctx.arc(nx, yMid, 24 * np, 0, Math.PI * 2);
        ctx.fillStyle = T.accent_primary;
        ctx.fill();
        ctx.font = `800 ${Math.round(unit * 0.024)}px ${fonts.primary}`;
        ctx.fillStyle = "#0B0F1A";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), nx, yMid);
        ctx.fillStyle = T.text_primary;
        ctx.fillText(st, nx, yMid + 56);
        ctx.restore();
      });
      ctx.restore();
    }

    drawQuoteCallout(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts) {
      const unit = Math.min(cw, ch);
      ctx.save();
      ctx.globalAlpha = inP;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${Math.round(unit * 0.16)}px ${fonts.accent}`;
      ctx.fillStyle = hexToRgba(T.accent_primary, 0.25);
      ctx.fillText("“", cx0 + cw / 2, cy0 + ch * 0.28);

      const qfs = Math.round(unit * 0.048);
      ctx.font = `700 ${qfs}px ${fonts.primary}`;
      ctx.fillStyle = T.text_primary;
      const lines = wrapLines(ctx, scene.quote || scene.title || "", cw * 0.78);
      let y = cy0 + ch * 0.44 - ((lines.length - 1) * qfs * 1.3) / 2;
      for (const ln of lines) { ctx.fillText(ln, cx0 + cw / 2, y); y += qfs * 1.32; }
      if (scene.author) {
        ctx.font = `600 ${Math.round(unit * 0.028)}px ${fonts.primary}`;
        ctx.fillStyle = T.accent_primary;
        ctx.fillText(`— ${scene.author}`, cx0 + cw / 2, y + 26);
      }
      ctx.restore();
    }

    drawProgressRing(ctx, scene, cx0, cy0, cw, ch, localT, dur, inP, T, fonts, ease) {
      const unit = Math.min(cw, ch);
      const pctTarget = clamp(Number(scene.percent ?? 88), 0, 100);
      const prog = ease(clamp(localT / Math.min(0.95, dur * 0.65)));
      const cur = pctTarget * prog;
      const cx = cx0 + cw / 2, cy = cy0 + ch * 0.46;
      const rad = unit * 0.20;
      ctx.save();
      ctx.globalAlpha = inP;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(T.text_muted, 0.22);
      ctx.lineWidth = unit * 0.028;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * cur) / 100);
      ctx.strokeStyle = T.accent_primary;
      ctx.lineWidth = unit * 0.028;
      ctx.lineCap = "round";
      ctx.shadowColor = hexToRgba(T.accent_primary, 0.55);
      ctx.shadowBlur = 22;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${Math.round(unit * 0.09)}px ${fonts.display}`;
      ctx.fillStyle = T.text_primary;
      ctx.fillText(`${Math.round(cur)}%`, cx, cy);
      if (scene.title) {
        ctx.font = `700 ${Math.round(unit * 0.038)}px ${fonts.primary}`;
        ctx.fillStyle = T.text_muted;
        ctx.fillText(scene.title, cx, cy + rad + unit * 0.08);
      }
      ctx.restore();
    }

    drawBulletReveal(ctx, scene, cx0, cy0, cw, ch, localT, inP, T, fonts, ease) {
      const unit = Math.min(cw, ch);
      const bullets = scene.bullets || [];
      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${Math.round(unit * 0.055)}px ${fonts.primary}`;
      ctx.fillStyle = T.text_primary;
      ctx.globalAlpha = inP;
      ctx.fillText(scene.title || "", cx0 + cw * 0.09, cy0 + ch * 0.18);

      const bfs = Math.round(unit * 0.036);
      ctx.font = `600 ${bfs}px ${fonts.primary}`;
      bullets.forEach((b, i) => {
        const bp = ease(clamp((localT - 0.15 - i * 0.26) / 0.34));
        if (bp <= 0.01) return;
        const bx = cx0 + cw * 0.09;
        const by = cy0 + ch * 0.34 + i * (bfs * 2.55) + (1 - bp) * 22;
        ctx.globalAlpha = bp;
        ctx.beginPath();
        ctx.arc(bx + 10, by, 9, 0, Math.PI * 2);
        ctx.fillStyle = T.accent_secondary;
        ctx.fill();
        ctx.fillStyle = T.text_primary;
        ctx.fillText(b, bx + 36, by);
      });
      ctx.restore();
    }

    drawTalkingHeadOverlay(ctx, scene, W, H, t, alreadySeeked, T, isVertical) {
      const v = this.videos.get(scene.talking_head_overlay);
      if (!v) return;
      if (!alreadySeeked) this.syncVideoQuick(v, Number(scene.talking_head_offset ?? t));
      const pos = scene.talking_head_placement || "circle_br";
      const faceX = Number(scene.face_x ?? 0.5);

      if (pos === "split_left" || pos === "split_right") {
        if (isVertical) {
          const sy = pos === "split_left" ? 0 : Math.floor(H * 0.5);
          drawCoverMedia(ctx, v, 0, sy, W, Math.floor(H * 0.5), 1.0, faceX);
          ctx.strokeStyle = T.accent_primary; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
        } else {
          const sx = pos === "split_left" ? 0 : Math.floor(W * 0.5);
          drawCoverMedia(ctx, v, sx, 0, Math.floor(W * 0.5), H, 1.0, faceX);
          ctx.strokeStyle = T.accent_primary; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
        }
        return;
      }

      if (pos.startsWith("circle")) {
        const sz = Math.round(Math.min(W, H) * 0.24);
        const px = pos.endsWith("r") ? W - sz - 48 : 48;
        const py = pos.includes("b") ? H - sz - (isVertical ? 260 : 48) : 48;
        ctx.save();
        ctx.beginPath();
        ctx.arc(px + sz / 2, py + sz / 2, sz / 2, 0, Math.PI * 2);
        ctx.clip();
        drawCoverMedia(ctx, v, px, py, sz, sz, 1.08, faceX);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(px + sz / 2, py + sz / 2, sz / 2 + 2, 0, Math.PI * 2);
        ctx.strokeStyle = T.accent_primary;
        ctx.lineWidth = 4;
        ctx.stroke();
        return;
      }

      const pw = Math.round(W * 0.24), ph = Math.round(H * 0.22);
      const px = pos.endsWith("r") ? W - pw - 44 : 44;
      const py = pos.includes("b") ? H - ph - (isVertical ? 250 : 44) : 44;
      ctx.save();
      drawRoundedRect(ctx, px, py, pw, ph, 18);
      ctx.clip();
      drawCoverMedia(ctx, v, px, py, pw, ph, 1.04, faceX);
      ctx.restore();
      drawRoundedRect(ctx, px, py, pw, ph, 18);
      ctx.strokeStyle = T.accent_primary;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    drawLowerThird(ctx, lt, W, H, localT, inP, T, fonts) {
      const unit = Math.min(W, H);
      const name = typeof lt === "string" ? lt : (lt.title || "");
      const role = typeof lt === "object" ? (lt.subtitle || "") : "";
      const x = Math.round(W * 0.055);
      const y = Math.round(H * (H > W ? 0.68 : 0.78));
      const padX = 24, barW = 7;
      const nfs = Math.round(unit * 0.032), rfs = Math.round(unit * 0.022);
      ctx.save();
      ctx.globalAlpha = inP;
      ctx.font = `800 ${nfs}px ${fonts.primary}`;
      const nw = ctx.measureText(name).width;
      ctx.font = `500 ${rfs}px ${fonts.primary}`;
      const rw = role ? ctx.measureText(role).width : 0;
      const bw = Math.max(nw, rw) + padX * 2 + barW;
      const bh = role ? nfs + rfs + 30 : nfs + 26;
      const slideX = x - (1 - inP) * 40;

      drawRoundedRect(ctx, slideX, y, bw, bh, 12);
      ctx.fillStyle = "rgba(11,15,26,0.84)";
      ctx.fill();
      ctx.fillStyle = T.accent_primary;
      ctx.fillRect(slideX, y + 6, barW, bh - 12);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = `800 ${nfs}px ${fonts.primary}`;
      ctx.fillStyle = "#F8FAFC";
      ctx.fillText(name, slideX + barW + padX * 0.7, y + 11);
      if (role) {
        ctx.font = `500 ${rfs}px ${fonts.primary}`;
        ctx.fillStyle = "#94A3B8";
        ctx.fillText(role, slideX + barW + padX * 0.7, y + 16 + nfs);
      }
      ctx.restore();
    }

    // 5 Word-Level Synced Caption Archetypes with safe-zone & balanced wrapping (Auditor fix M2)
    drawCaptions(ctx, scene, W, H, t, T, D, fonts, ease) {
      const timings = buildWordTimings(scene);
      if (!timings.length) return;
      const arch = scene.caption_style || (D.captions && D.captions.archetype) || "word_pop_bounce";
      const isVertical = H > W;
      // Platform safe zones: 9:16 clears bottom 18% & right 14%
      const safeMaxW = isVertical ? W * 0.80 : W * 0.76;
      const safeYFrac = clamp(
        Number(scene.caption_y_pct ?? (D.captions && D.captions.zone_y_pct) ?? (isVertical ? 76 : 85)) / 100,
        0.15,
        isVertical ? 0.80 : 0.88
      );
      const centerX = isVertical ? W * 0.46 : W * 0.50;
      const baseY = H * safeYFrac;

      let activeIdx = timings.findIndex((w) => t >= w.t0 && t < w.t1);
      if (activeIdx < 0) activeIdx = t < timings[0].t0 ? 0 : timings.length - 1;

      // For hormozi_stacked show active 3-word burst chunk; otherwise show full balanced lines
      let visible = timings;
      let activeOffset = activeIdx;
      if (arch === "hormozi_stacked") {
        const chunk = 3;
        const grp = Math.floor(activeIdx / chunk);
        visible = timings.slice(grp * chunk, grp * chunk + chunk);
        activeOffset = activeIdx - grp * chunk;
      }

      const unit = Math.min(W, H);
      const baseFs = Math.round(unit * (arch === "hormozi_stacked" ? 0.064 : 0.044));
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";

      // Wrap visible word tokens into lines that never exceed safeMaxW
      ctx.font = `800 ${baseFs}px ${fonts.primary}`;
      const lines = [];
      let curLine = [], curW = 0;
      const spaceW = ctx.measureText(" ").width;
      visible.forEach((tok, idx) => {
        const disp = arch === "hormozi_stacked" ? tok.word.toUpperCase() : tok.word;
        const ww = ctx.measureText(disp).width;
        if (curLine.length && curW + spaceW + ww > safeMaxW) {
          lines.push({ tokens: curLine, width: curW });
          curLine = [{ tok, idx, disp, ww }];
          curW = ww;
        } else {
          curW += (curLine.length ? spaceW : 0) + ww;
          curLine.push({ tok, idx, disp, ww });
        }
      });
      if (curLine.length) lines.push({ tokens: curLine, width: curW });

      const lineH = baseFs * 1.28;
      const startY = baseY - ((lines.length - 1) * lineH) / 2;

      if (arch === "editorial_pill") {
        const boxW = Math.min(safeMaxW + 44, Math.max(...lines.map((l) => l.width)) + 48);
        const boxH = lines.length * lineH + 22;
        drawRoundedRect(ctx, centerX - boxW / 2, startY - lineH / 2 - 11, boxW, boxH, 16);
        ctx.fillStyle = "rgba(10,14,24,0.80)";
        ctx.fill();
      }

      lines.forEach((ln, li) => {
        let x = centerX - ln.width / 2;
        const y = startY + li * lineH;
        for (const item of ln.tokens) {
          const isAct = item.idx === activeOffset;
          const isSpoken = t >= item.tok.t0;
          const wAge = clamp((t - item.tok.t0) / 0.16);
          const popScale = isAct ? (1 + 0.11 * Math.sin(wAge * Math.PI)) : 1.0;

          if (arch === "karaoke_highlight" && isAct) {
            drawRoundedRect(ctx, x - 9, y - baseFs * 0.62, item.ww + 18, baseFs * 1.22, 10);
            ctx.fillStyle = T.accent_primary;
            ctx.fill();
          }

          ctx.save();
          ctx.translate(x + item.ww / 2, y);
          ctx.scale(popScale, popScale);
          const isNeonAccent = arch === "neon_accent_script" && item.tok.style === "accent";
          ctx.font = isNeonAccent ? `400 ${Math.round(baseFs * 1.12)}px ${fonts.accent}` : `800 ${baseFs}px ${fonts.primary}`;
          ctx.textAlign = "center";

          if (arch === "neon_accent_script" && !isSpoken) {
            ctx.globalAlpha = 0.0;
          } else {
            ctx.globalAlpha = isSpoken || arch === "editorial_pill" || arch === "karaoke_highlight" ? 1.0 : 0.45;
          }

          if (isNeonAccent) {
            ctx.shadowColor = T.accent_primary;
            ctx.shadowBlur = 24;
            ctx.fillStyle = T.accent_primary;
          } else if (arch === "karaoke_highlight" && isAct) {
            ctx.fillStyle = "#0B0F1A";
          } else if (isAct && (arch === "word_pop_bounce" || arch === "hormozi_stacked")) {
            ctx.fillStyle = T.accent_primary;
            ctx.shadowColor = "rgba(0,0,0,0.75)";
            ctx.shadowBlur = 14;
          } else {
            ctx.fillStyle = "#FFFFFF";
            ctx.shadowColor = "rgba(0,0,0,0.78)";
            ctx.shadowBlur = 12;
          }

          if (arch === "hormozi_stacked") {
            ctx.lineWidth = Math.max(5, Math.round(baseFs * 0.14));
            ctx.strokeStyle = "#000000";
            ctx.lineJoin = "round";
            ctx.strokeText(item.disp, 0, 0);
          }
          ctx.fillText(item.disp, 0, 0);
          ctx.restore();
          x += item.ww + spaceW;
        }
      });
      ctx.restore();
    }

    drawPostFX(ctx, W, H, t, grading, fadeAlpha, flashAlpha) {
      // Vignette matching forensic grading
      const vig = grading.vignette === "strong" ? 0.52 : (grading.vignette === "subtle" ? 0.24 : 0.0);
      if (vig > 0) {
        const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
        vg.addColorStop(0, "rgba(0,0,0,0)");
        vg.addColorStop(1, `rgba(0,0,0,${vig})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
      }
      // Deterministic film grain
      const grainA = grading.grain === "heavy" ? 0.08 : (grading.grain === "subtle" ? 0.035 : 0.0);
      if (grainA > 0) {
        const rng = mulberry32(Math.floor(t * 30) * 7919 + 17);
        ctx.save();
        ctx.globalAlpha = grainA;
        ctx.globalCompositeOperation = "overlay";
        const ox = -Math.floor(rng() * 120);
        const oy = -Math.floor(rng() * 120);
        const pat = ctx.createPattern(this.grainTile, "repeat");
        ctx.translate(ox, oy);
        ctx.fillStyle = pat;
        ctx.fillRect(-ox, -oy, W + 160, H + 160);
        ctx.restore();
      }
      if (fadeAlpha < 0.999) {
        ctx.fillStyle = `rgba(0,0,0,${1 - fadeAlpha})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  window.StyleCloneStage = StyleCloneStage;
})();
