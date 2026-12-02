/**
 * Figma Ad Director — Direct-Response Agency Case-Study Engine (Skill #28)
 *
 * Reverse-engineered from @veronix.vfx × @shyamx.mov ("$11K in. $440K back.").
 * Signature primitives:
 *   - Reusable Figma Bounding Box (2px stroke + 8 corner/edge anchor handles + optional dimension pill + blur-bloom pop)
 *   - stat_hook_depth: Rotoscope depth-layered stat hook (giant condensed type behind cutout + popping ROI pill)
 *   - person_intro_depth: Giant blue condensed client/founder name behind portrait + Figma brand badge
 *   - studio_transition_type: Clean sky/white studio transition phrase with live Figma selection box
 *   - blueprint_grid_canvas: Cobalt drafting grid + top/left millimeter ruler ticks + Figma-boxed UI cards
 *   - stacked_process_cards: 4-color stacked folder tabs (Script / Pattern Interrupt / Motion graphics / Captions & SFX)
 *   - bento_ad_showcase: 2x2 floating phone-ad grid with staggered backOut pops & Figma highlight
 *   - roi_transform_card: Deep royal-blue card with animated 0x->40x multiplier & $0->$440,000 counter
 *
 * Implements shared/editor-contract.md: window.renderOut(t), window.renderOutAsync(t), window.READY.
 */
(function () {
  "use strict";

  const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const expoOut = (t) => { const u = clamp(t); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); };
  const backOut = (t) => { const u = clamp(t) - 1; const s = 1.65; return 1 + u * u * ((s + 1) * u + s); };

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

  /**
   * Pervasive Signature Motif: Figma Vector Selection Box
   * 2px electric-blue border + 8 white-filled anchor handles (4 corners + 4 midpoints) + optional W×H tag.
   */
  function drawFigmaBox(ctx, x, y, w, h, opts = {}) {
    const color = opts.color || "#3B82F6";
    const handle = opts.handle || 10;
    const pop = opts.pop ?? 1;
    const dimLabel = opts.dimLabel || "";

    ctx.save();
    const cx = x + w / 2, cy = y + h / 2;
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    ctx.translate(-cx, -cy);

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x, y, w, h);

    const pts = [
      [x, y], [x + w / 2, y], [x + w, y],
      [x + w, y + h / 2], [x + w, y + h],
      [x + w / 2, y + h], [x, y + h], [x, y + h / 2],
    ];
    for (const [px, py] of pts) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(px - handle / 2, py - handle / 2, handle, handle);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(px - handle / 2, py - handle / 2, handle, handle);
    }

    if (dimLabel) {
      ctx.font = "700 15px 'PlusJakartaSans', sans-serif";
      const tw = ctx.measureText(dimLabel).width + 18;
      rrect(ctx, x + (w - tw) / 2, y + h + 10, tw, 26, 6);
      ctx.fillStyle = color; ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(dimLabel, x + w / 2, y + h + 23);
    }
    ctx.restore();
  }

  class FigmaAdStage {
    constructor(canvas, plan) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.plan = plan || { scenes: [] };
      this.scenes = this.plan.scenes || [];
      this.captions = this.plan.captions || [];
      this.duration = Number(this.plan.duration || Math.max(...this.scenes.map((s) => Number(s.end || 0)), 8));
      this.brandBlue = this.plan.brand_blue || "#2D5283";
      this.skyBlue = this.plan.sky_blue || "#5999EA";
      this.figmaBlue = this.plan.figma_blue || "#3B82F6";
      this.videos = new Map();
      this.images = new Map();
      this.setAspect(this.plan.aspect || "9:16");
    }

    setAspect(asp) {
      this.aspect = asp;
      if (asp === "16:9") { this.W = 1920; this.H = 1080; }
      else if (asp === "1:1") { this.W = 1080; this.H = 1080; }
      else { this.W = 1080; this.H = 1920; }
      this.canvas.width = this.W;
      this.canvas.height = this.H;
    }

    async preload() {
      const vids = new Set(), imgs = new Set();
      for (const s of this.scenes) {
        if (s.video_path) vids.add(s.video_path);
        if (s.cutout_path) imgs.add(s.cutout_path);
        if (s.image_path) imgs.add(s.image_path);
        if (Array.isArray(s.items)) s.items.forEach((it) => it.image_path && imgs.add(it.image_path));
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
      const start = Number(scene.start || 0), end = Number(scene.end || start + 2.4);
      const dur = Math.max(0.05, end - start);
      const lt = clamp(t - start, 0, dur);
      const p = clamp(lt / dur);

      ctx.save();
      const type = scene.type || "studio_transition_type";
      if (type === "stat_hook_depth") this.drawStatHookDepth(ctx, W, H, scene, lt, dur, p);
      else if (type === "person_intro_depth") this.drawPersonIntroDepth(ctx, W, H, scene, lt, dur, p);
      else if (type === "blueprint_grid_canvas") this.drawBlueprintGrid(ctx, W, H, scene, lt, dur, p);
      else if (type === "stacked_process_cards") this.drawStackedProcessCards(ctx, W, H, scene, lt, dur, p);
      else if (type === "bento_ad_showcase") this.drawBentoShowcase(ctx, W, H, scene, lt, dur, p);
      else if (type === "roi_transform_card") this.drawRoiTransformCard(ctx, W, H, scene, lt, dur, p);
      else this.drawStudioTransition(ctx, W, H, scene, lt, dur, p);

      // Direct-response safe-zone kinetic captions
      this.drawCaptions(ctx, W, H, t);
      ctx.restore();
    }

    drawSkyBackdrop(ctx, W, H) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.65, "#F6F8FC");
      g.addColorStop(1, "#EBF2FB");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // 1. Rotoscope depth-layered stat hook (SEEN in veronix_still_01_hook.jpg)
    drawStatHookDepth(ctx, W, H, scene, lt, dur, p) {
      this.drawSkyBackdrop(ctx, W, H);
      const inP = backOut(clamp(lt / 0.32));
      const pillP = backOut(clamp((lt - 0.35) / 0.30));

      // Background giant condensed headline (layered behind foreground cutout)
      const topLine = (scene.top_line || "THIS LOCAL BRAND SPENT").toUpperCase();
      const spendNum = (scene.spend_text || "$11,000").toUpperCase();
      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = this.brandBlue;
      ctx.font = `600 ${Math.round(W * 0.088)}px 'BarlowCondensed', sans-serif`;
      ctx.fillText(topLine, W / 2, H * 0.22 + (1 - inP) * 30);

      ctx.font = `600 ${Math.round(W * 0.24)}px 'BarlowCondensed', sans-serif`;
      ctx.fillStyle = this.skyBlue;
      ctx.fillText(spendNum, W / 2, H * 0.35 + (1 - inP) * 40);
      ctx.restore();

      // Foreground cutout / presenter video or clean studio portrait silhouette
      if (scene.cutout_path && this.images.has(scene.cutout_path)) {
        const im = this.images.get(scene.cutout_path);
        const h = H * 0.62, w = (im.naturalWidth / Math.max(1, im.naturalHeight)) * h;
        ctx.drawImage(im, (W - w) / 2, H - h, w, h);
      } else if (scene.video_path && this.videos.has(scene.video_path)) {
        const fw = W * 0.66, fh = H * 0.44;
        const fx = (W - fw) / 2, fy = H * 0.42;
        ctx.save(); rrect(ctx, fx, fy, fw, fh, 26); ctx.clip();
        drawCover(ctx, this.videos.get(scene.video_path), fx, fy, fw, fh, 1.04);
        ctx.restore();
        drawFigmaBox(ctx, fx - 8, fy - 8, fw + 16, fh + 16, { color: this.figmaBlue, dimLabel: `${Math.round(fw)} × ${Math.round(fh)}` });
      }

      // Popping dark/royal ROI pill with Figma bounding box
      const pillText = (scene.return_text || "AND MADE $440,000").toUpperCase();
      const pw = W * 0.78, ph = H * 0.082;
      const px = (W - pw) / 2, py = H * 0.60;
      if (pillP > 0.02) {
        ctx.save();
        ctx.translate(W / 2, py + ph / 2); ctx.scale(pillP, pillP); ctx.translate(-W / 2, -(py + ph / 2));
        ctx.shadowColor = "rgba(15,23,42,0.28)"; ctx.shadowBlur = 32; ctx.shadowOffsetY = 14;
        rrect(ctx, px, py, pw, ph, 18);
        ctx.fillStyle = "#0B1D3A"; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${Math.round(W * 0.060)}px 'PlusJakartaSans', sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(pillText, W / 2, py + ph / 2 + 2);
        drawFigmaBox(ctx, px - 10, py - 10, pw + 20, ph + 20, { color: this.figmaBlue, dimLabel: "ROI HOOK" });
        ctx.restore();
      }
    }

    // 2. Person Intro Depth Type + Figma Brand Card (SEEN in veronix_sweep_01.jpg)
    drawPersonIntroDepth(ctx, W, H, scene, lt, dur, p) {
      this.drawSkyBackdrop(ctx, W, H);
      const inP = expoOut(clamp(lt / 0.35));
      const name = (scene.person_name || "JASON").toUpperCase();

      ctx.save();
      ctx.font = `600 ${Math.round(W * 0.30)}px 'BarlowCondensed', sans-serif`;
      ctx.fillStyle = this.skyBlue;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.globalAlpha = inP;
      ctx.fillText(name, W / 2, H * 0.27 + (1 - inP) * 50);
      ctx.restore();

      if (scene.cutout_path && this.images.has(scene.cutout_path)) {
        const im = this.images.get(scene.cutout_path);
        const h = H * 0.62, w = (im.naturalWidth / Math.max(1, im.naturalHeight)) * h;
        ctx.drawImage(im, (W - w) / 2, H - h, w, h);
      }

      // Brand badge card framed in Figma handles
      const bw = W * 0.66, bh = H * 0.10;
      const bx = (W - bw) / 2, by = H * 0.56;
      const cardPop = backOut(clamp((lt - 0.20) / 0.32));
      ctx.save();
      ctx.shadowColor = "rgba(15,23,42,0.16)"; ctx.shadowBlur = 28;
      rrect(ctx, bx, by, bw, bh, 18);
      ctx.fillStyle = "#FFFFFF"; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = this.brandBlue;
      ctx.font = `800 ${Math.round(W * 0.048)}px 'PlusJakartaSans', sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(scene.brand_name || "CLIENT BRAND", W / 2, by + bh * 0.40);
      ctx.fillStyle = "#64748B";
      ctx.font = `600 ${Math.round(W * 0.026)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillText(scene.role || "Founder · Verified Meta Case Study", W / 2, by + bh * 0.72);
      drawFigmaBox(ctx, bx - 8, by - 8, bw + 16, bh + 16, { color: this.figmaBlue, pop: cardPop });
      ctx.restore();
    }

    // 3. Clean Sky Studio Transition Phrase with Figma Selection Box
    drawStudioTransition(ctx, W, H, scene, lt, dur, p) {
      this.drawSkyBackdrop(ctx, W, H);
      const inP = backOut(clamp(lt / 0.34));
      const text = scene.title || "Let me show you how we did it.";
      const fs = Math.round(W * 0.068);
      ctx.save();
      ctx.font = `800 ${fs}px 'PlusJakartaSans', sans-serif`;
      ctx.fillStyle = "#0F172A";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const words = text.split(" ");
      const lines = [];
      let cur = "";
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > W * 0.72 && cur) { lines.push(cur); cur = w; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      const lh = fs * 1.24;
      const totalH = lines.length * lh;
      const startY = H * 0.46 - totalH / 2 + lh / 2;
      let maxW = 0;
      lines.forEach((ln, i) => {
        maxW = Math.max(maxW, ctx.measureText(ln).width);
        ctx.fillText(ln, W / 2, startY + i * lh);
      });
      drawFigmaBox(ctx, W / 2 - maxW / 2 - 26, H * 0.46 - totalH / 2 - 18, maxW + 52, totalH + 36, {
        color: this.figmaBlue, pop: inP, dimLabel: `${Math.round(maxW)} × ${Math.round(totalH)}`,
      });
      ctx.restore();
    }

    // 4. Cobalt Blueprint Grid + Ruler Ticks + Figma-Boxed Strategy Cards (SEEN in veronix_still_02_blueprint.jpg)
    drawBlueprintGrid(ctx, W, H, scene, lt, dur, p) {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#15468A"); g.addColorStop(1, "#255AA3");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // Architectural grid
      ctx.strokeStyle = "rgba(255,255,255,0.11)"; ctx.lineWidth = 1;
      const step = 64;
      for (let x = 44; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 44; y < H; y += step) { ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Top & left millimeter ruler bars (exact signature from Video-18977)
      ctx.fillStyle = "rgba(9,28,58,0.65)";
      ctx.fillRect(0, 0, W, 44); ctx.fillRect(0, 0, 44, H);
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.font = "600 12px ui-monospace, monospace"; ctx.textAlign = "center";
      for (let x = 64; x < W; x += 32) {
        const major = x % 128 === 0;
        ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, major ? 24 : 34); ctx.stroke();
        if (major) ctx.fillText(String(x), x, 16);
      }
      for (let y = 64; y < H; y += 32) {
        const major = y % 128 === 0;
        ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(major ? 24 : 34, y); ctx.stroke();
      }

      // Blueprint header
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `600 ${Math.round(W * 0.088)}px 'BarlowCondensed', sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText((scene.title || "THE AD BLUEPRINT").toUpperCase(), W / 2, H * 0.16);

      // Floating Figma-selected strategy/problem cards
      const cards = scene.cards || [
        { tag: "HOOK", title: "Stop the scroll in 0.8s", body: "Lead with real proof numbers behind subject depth." },
        { tag: "MECHANISM", title: "Visual clarity while talking", body: "Every claim gets a live UI or Figma visual card." },
      ];
      cards.forEach((c, i) => {
        const pop = backOut(clamp((lt - i * 0.18) / 0.34));
        const cw = W * 0.78, ch = H * 0.18;
        const cx = (W - cw) / 2, cy = H * 0.27 + i * (ch + 44);
        ctx.save();
        rrect(ctx, cx, cy, cw, ch, 18);
        ctx.fillStyle = "#FFFFFF"; ctx.fill();
        ctx.fillStyle = this.figmaBlue;
        ctx.font = `800 ${Math.round(W * 0.026)}px 'PlusJakartaSans', sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(c.tag || `STEP ${i + 1}`, cx + 30, cy + ch * 0.25);
        ctx.fillStyle = "#0F172A";
        ctx.font = `800 ${Math.round(W * 0.044)}px 'PlusJakartaSans', sans-serif`;
        ctx.fillText(c.title || "", cx + 30, cy + ch * 0.52);
        ctx.fillStyle = "#475569";
        ctx.font = `500 ${Math.round(W * 0.030)}px 'PlusJakartaSans', sans-serif`;
        ctx.fillText(c.body || "", cx + 30, cy + ch * 0.77);
        drawFigmaBox(ctx, cx - 8, cy - 8, cw + 16, ch + 16, { color: "#60A5FA", pop });
        ctx.restore();
      });
    }

    // 5. 4-Color Stacked Process Story Cards (SEEN in veronix_still_03_process_cards.jpg)
    drawStackedProcessCards(ctx, W, H, scene, lt, dur, p) {
      this.drawSkyBackdrop(ctx, W, H);
      const cards = scene.steps || [
        { label: "Script", color: "#D8B788", text: "#1F160A" },
        { label: "Pattern Interrupt", color: "#E2832E", text: "#FFFFFF" },
        { label: "Motion graphics", color: "#2B73CF", text: "#FFFFFF" },
        { label: "Captions & Sound design", color: "#D94B43", text: "#FFFFFF" },
      ];
      ctx.fillStyle = "#0F172A";
      ctx.font = `800 ${Math.round(W * 0.056)}px 'PlusJakartaSans', sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(scene.title || "OUR 4-PART SYSTEM", W / 2, H * 0.14);

      const cw = W * 0.84, ch = H * 0.36;
      const baseTop = H * 0.24;
      const stepY = H * 0.125;

      cards.forEach((card, i) => {
        const sp = expoOut(clamp((lt - i * 0.16) / 0.42));
        const y = lerp(H + 80, baseTop + i * stepY, sp);
        const x = (W - cw) / 2;
        ctx.save();
        ctx.shadowColor = "rgba(15,23,42,0.20)"; ctx.shadowBlur = 32; ctx.shadowOffsetY = -8;
        rrect(ctx, x, y, cw, ch, 34);
        ctx.fillStyle = card.color; ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = card.text || "#FFFFFF";
        ctx.font = `800 ${Math.round(W * 0.052)}px 'PlusJakartaSans', sans-serif`;
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText(`0${i + 1}  ${card.label}`, x + 38, y + H * 0.058);

        if (i === cards.length - 1 && sp > 0.75) {
          drawFigmaBox(ctx, x - 8, y - 8, cw + 16, ch * 0.65, { color: this.figmaBlue, dimLabel: "STACK SYSTEM" });
        }
        ctx.restore();
      });
    }

    // 6. 2x2 Floating Bento Phone-Ad Showcase Grid (SEEN in veronix_still_04_bento.jpg)
    drawBentoShowcase(ctx, W, H, scene, lt, dur, p) {
      this.drawSkyBackdrop(ctx, W, H);
      ctx.fillStyle = "#0F172A";
      ctx.font = `800 ${Math.round(W * 0.058)}px 'PlusJakartaSans', sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(scene.title || "WINNING CREATIVE ANGLES", W / 2, H * 0.12);

      const items = scene.items || [
        { title: "Angle 01", metric: "4.8% CTR", accent: "#2563EB" },
        { title: "Angle 02", metric: "$19 CPL", accent: "#E2832E" },
        { title: "Angle 03", metric: "3.2x Hook", accent: "#10B981" },
        { title: "Angle 04", metric: "40x ROAS", accent: "#D94B43" },
      ];
      const gap = W * 0.045;
      const cw = (W * 0.84 - gap) / 2;
      const ch = H * 0.27;
      const ox = (W - (cw * 2 + gap)) / 2;
      const oy = H * 0.20;

      items.slice(0, 4).forEach((it, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const pop = backOut(clamp((lt - i * 0.12) / 0.36));
        const x = ox + col * (cw + gap), y = oy + row * (ch + gap);
        ctx.save();
        ctx.translate(x + cw / 2, y + ch / 2); ctx.scale(pop, pop); ctx.translate(-(x + cw / 2), -(y + ch / 2));
        ctx.shadowColor = "rgba(15,23,42,0.16)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12;
        rrect(ctx, x, y, cw, ch, 26);
        ctx.fillStyle = "#0F172A"; ctx.fill();
        ctx.shadowBlur = 0;

        if (it.image_path && this.images.has(it.image_path)) {
          ctx.save(); rrect(ctx, x + 6, y + 6, cw - 12, ch - 12, 20); ctx.clip();
          drawCover(ctx, this.images.get(it.image_path), x + 6, y + 6, cw - 12, ch - 12, 1.02);
          ctx.restore();
        } else {
          const cg = ctx.createLinearGradient(x, y, x + cw, y + ch);
          cg.addColorStop(0, it.accent || this.brandBlue);
          cg.addColorStop(1, "#0B1D3A");
          rrect(ctx, x + 6, y + 6, cw - 12, ch - 12, 20);
          ctx.fillStyle = cg; ctx.fill();
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${Math.round(W * 0.034)}px 'PlusJakartaSans', sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(it.title || "", x + 22, y + ch - 62);
        ctx.fillStyle = "#93C5FD";
        ctx.font = `700 ${Math.round(W * 0.030)}px 'PlusJakartaSans', sans-serif`;
        ctx.fillText(it.metric || "", x + 22, y + ch - 28);
        if (i === (scene.highlight_index ?? 3)) {
          drawFigmaBox(ctx, x - 7, y - 7, cw + 14, ch + 14, { color: this.figmaBlue, dimLabel: "WINNER" });
        }
        ctx.restore();
      });
    }

    // 7. Animated Royal-Blue ROI Transformation Card (SEEN in veronix_still_05_roi.jpg)
    drawRoiTransformCard(ctx, W, H, scene, lt, dur, p) {
      this.drawSkyBackdrop(ctx, W, H);
      const countP = expoOut(clamp(lt / (dur * 0.72)));
      const fromX = Number(scene.from_mult ?? 0), toX = Number(scene.to_mult ?? 40);
      const fromRev = Number(scene.from_rev ?? 0), toRev = Number(scene.to_rev ?? 440000);
      const curX = Math.round(lerp(fromX, toX, countP));
      const curRev = Math.round(lerp(fromRev, toRev, countP));

      const cw = W * 0.84, ch = H * 0.34;
      const cx = (W - cw) / 2, cy = H * 0.30;
      const pop = backOut(clamp(lt / 0.35));

      ctx.save();
      ctx.shadowColor = "rgba(21,70,138,0.36)"; ctx.shadowBlur = 46; ctx.shadowOffsetY = 20;
      rrect(ctx, cx, cy, cw, ch, 30);
      const rg = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
      rg.addColorStop(0, "#0E2A5C"); rg.addColorStop(1, "#1F58B0");
      ctx.fillStyle = rg; ctx.fill();
      ctx.shadowBlur = 0;

      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#93C5FD";
      ctx.font = `700 ${Math.round(W * 0.032)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillText((scene.label || "VERIFIED RETURN ON AD SPEND").toUpperCase(), W / 2, cy + ch * 0.20);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 ${Math.round(W * 0.145)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillText(`${curX}x`, W / 2, cy + ch * 0.48);

      ctx.fillStyle = "#4ADE80";
      ctx.font = `800 ${Math.round(W * 0.068)}px 'PlusJakartaSans', sans-serif`;
      ctx.fillText(`$${curRev.toLocaleString("en-US")}`, W / 2, cy + ch * 0.76);

      drawFigmaBox(ctx, cx - 10, cy - 10, cw + 20, ch + 20, {
        color: this.figmaBlue, pop, dimLabel: `${toX}x ROAS · VERIFIED`,
      });
      ctx.restore();

      if (scene.cta) {
        const bw = W * 0.72, bh = H * 0.072;
        const bx = (W - bw) / 2, by = cy + ch + 72;
        rrect(ctx, bx, by, bw, bh, bh / 2);
        ctx.fillStyle = "#0F172A"; ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${Math.round(W * 0.036)}px 'PlusJakartaSans', sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(scene.cta, W / 2, by + bh / 2);
      }
    }

    drawCaptions(ctx, W, H, t) {
      const cap = this.captions.find((c) => t >= Number(c.start) && t < Number(c.end));
      if (!cap || !cap.text) return;
      const fs = Math.round(W * 0.046);
      ctx.save();
      ctx.font = `800 ${fs}px 'PlusJakartaSans', sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const y = H * 0.79;
      const tw = ctx.measureText(cap.text).width;
      rrect(ctx, (W - tw - 44) / 2, y - fs * 0.78, tw + 44, fs * 1.56, 14);
      ctx.fillStyle = "rgba(11,29,58,0.88)"; ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(cap.text, W / 2, y);
      ctx.restore();
    }
  }

  window.FigmaAdStage = FigmaAdStage;
})();
