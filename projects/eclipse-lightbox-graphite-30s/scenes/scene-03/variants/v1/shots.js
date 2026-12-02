// shots.js — Deterministic Canvas2D + Three.js WebGL Studio Rendering Engine
// Strictly pure functions of time `t`: zero Date.now(), zero performance.now(), zero Math.random().
(function () {
  const D = window.VH_DESIGN;
  const { W, H, colors, fonts, clamp, prog, lerp, hash01, ease } = D;

  // Image & speaker-frame cache
  const imgCache = new Map();
  function loadImg(url) {
    if (imgCache.has(url)) return imgCache.get(url);
    const p = new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = url;
    });
    imgCache.set(url, p);
    return p;
  }

  const resolvedImgs = new Map();
  async function preloadAssets(assetBase, speakerFrameRange) {
    const artNames = ["bulb.webp", "reel.webp", "watch_face.webp", "hourglass.webp", "magnet.webp", "cine.webp", "panel.webp", "helmet.webp"];
    const tasks = [];
    for (const name of artNames) {
      const key = "art:" + name;
      tasks.push(loadImg(`${assetBase}/kit/art/${name}`).then((im) => resolvedImgs.set(key, im)));
    }
    const [fStart, fEnd] = speakerFrameRange || [0, 152];
    for (let i = fStart; i <= fEnd; i++) {
      const idx = String(i).padStart(3, "0");
      tasks.push(loadImg(`${assetBase}/speaker_frames/base_${idx}.webp`).then((im) => resolvedImgs.set(`base:${i}`, im)));
      tasks.push(loadImg(`${assetBase}/speaker_frames/cut_${idx}.webp`).then((im) => resolvedImgs.set(`cut:${i}`, im)));
    }
    if (document.fonts && document.fonts.ready) {
      tasks.push(
        Promise.all([
          document.fonts.load("700 120px 'InterTight'"),
          document.fonts.load("italic 400 96px 'InstrumentSerifItalic'"),
          document.fonts.load("800 92px 'PlusJakartaSans'"),
          document.fonts.load("400 110px 'KaushanScript'"),
          document.fonts.load("400 72px 'CaveatBrush'"),
          document.fonts.load("600 18px 'InterVar'"),
        ]).catch(() => {})
      );
    }
    await Promise.all(tasks);
  }

  // Map timeline `t` to clean binder-free speaker frame indices with zero jumps or MediaPipe flicker
  function speakerIndexAt(t) {
    if (t < 2.83) {
      return clamp(Math.floor(t * 12.0), 0, 34);
    }
    if (t < 6.20) {
      // Scene 01b CUT: clean binder-free suit frames [42..75]
      return clamp(42 + Math.floor(Math.max(0, t - 2.83) * 10.2), 42, 75);
    }
    if (t < 13.20) {
      // Scene 03a BASE: continuous speaker motion across full segment [77..126]
      return clamp(77 + Math.floor(Math.max(0, t - 9.60) * 12.5), 77, 126);
    }
    if (t < 23.40) {
      // Scene 05a BASE: clean suit frames [0..34] behind glass card
      return clamp(Math.floor(Math.max(0, t - 19.78) * 10.0), 0, 34);
    }
    // Scene 06 CUT (25.18s..30.00s): clean binder-free suit frames [42..74] -> calm closed-mouth settle at 74
    if (t <= 29.08) {
      const u = clamp((t - 25.18) / (29.08 - 25.18), 0, 1);
      return clamp(42 + Math.floor(u * 32), 42, 74);
    }
    return 74;
  }

  function getArt(name) {
    return resolvedImgs.get("art:" + name) || null;
  }

  function drawSpeakerBase(ctx, t, opts) {
    const o = opts || {};
    const idx = speakerIndexAt(t);
    const im = resolvedImgs.get(`base:${idx}`);
    if (!im) return;
    ctx.save();
    if (o.blur && o.blur > 0.2) ctx.filter = `blur(${o.blur.toFixed(1)}px)`;
    const scale = o.scale || 1.0;
    const ox = o.ox || 0;
    const oy = o.oy || 0;
    ctx.translate(W / 2 + ox, H / 2 + oy);
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(im, -W / 2, -H / 2, W, H);
    ctx.restore();
  }

  function drawSpeakerCutout(ctx, t, opts) {
    const o = opts || {};
    const idx = speakerIndexAt(t);
    const im = resolvedImgs.get(`cut:${idx}`);
    if (!im) return;
    ctx.save();
    const scale = o.scale || 1.0;
    const ox = o.ox || 0;
    const oy = o.oy || 0;
    ctx.translate(W / 2 + ox, H / 2 + oy);
    ctx.scale(scale, scale);
    if (o.coronaGlow && o.coronaGlow > 0.01) {
      // Analytical crimson rim aura behind head & shoulders (zero 2MP CPU Gaussian stall!)
      const cg = ctx.createRadialGradient(0, -340, 120, 0, -300, 490);
      cg.addColorStop(0, `rgba(255, 50, 40, ${(0.55 * o.coronaGlow).toFixed(3)})`);
      cg.addColorStop(0.55, `rgba(230, 38, 32, ${(0.34 * o.coronaGlow).toFixed(3)})`);
      cg.addColorStop(1, "rgba(230, 38, 32, 0)");
      ctx.fillStyle = cg;
      ctx.fillRect(-540, -860, 1080, 1080);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(im, -W / 2, -H / 2, W, H);
    ctx.restore();
  }

  // Full-width lower stage vignette reaching solid #050505 well above y=1670 cutout boundary
  function drawLowerStageFade(ctx, strength) {
    const a = clamp(strength == null ? 1 : strength, 0, 1);
    const g = ctx.createLinearGradient(0, 1170, 0, 1920);
    g.addColorStop(0, "rgba(5,5,5,0)");
    g.addColorStop(0.34, `rgba(5,5,5,${(0.84 * a).toFixed(3)})`);
    g.addColorStop(0.49, `rgba(5,5,5,${(1.00 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(5,5,5,${(1.00 * a).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 1170, W, 750);
  }

  // =========================================================================
  // THREE.JS OFFSCREEN 3D STUDIO ENGINE (Stopwatch, Twin-Bell Clock, Tiles)
  // =========================================================================
  let glState = null;
  function ensureThree() {
    if (glState || !window.THREE) return glState;
    const THREE = window.THREE;
    const SIZE = 540;
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    } catch (_) {
      return null;
    }
    renderer.setSize(SIZE, SIZE, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = THREE.RoomEnvironment ? pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture : null;

    const scene = new THREE.Scene();
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0.15, 6.2);
    camera.lookAt(0, 0, 0);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3.2, 4.8, 5.4);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xf3f5f8, 1.1);
    fillLight.position.set(-3.5, -1.8, 3.5);
    scene.add(fillLight);

    const matChrome = new THREE.MeshStandardMaterial({ color: 0xe6e8eb, metalness: 0.92, roughness: 0.14 });
    const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x202226, metalness: 0.65, roughness: 0.32 });
    const matDialWhite = new THREE.MeshStandardMaterial({ color: 0xfafafa, metalness: 0.04, roughness: 0.42 });
    const matCrimson = new THREE.MeshBasicMaterial({ color: 0xe62620, side: THREE.DoubleSide });
    const matInk = new THREE.MeshBasicMaterial({ color: 0x161618 });

    // 1. STOPWATCH MODEL (Lightbox Scene 02)
    const stopwatch = new THREE.Group();
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.13, 28, 96), matChrome);
    stopwatch.add(bezel);
    const caseBack = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.38, 0.36, 72), matChrome);
    caseBack.rotation.x = Math.PI / 2;
    caseBack.position.z = -0.16;
    stopwatch.add(caseBack);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.27, 72), matDialWhite);
    dial.position.z = 0.03;
    stopwatch.add(dial);
    // 60 dial tick marks
    for (let i = 0; i < 60; i++) {
      const ang = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      const len = major ? 0.15 : 0.075;
      const w = major ? 0.032 : 0.014;
      const tick = new THREE.Mesh(new THREE.PlaneGeometry(w, len), matInk);
      const r = 1.16 - len / 2;
      tick.position.set(Math.sin(ang) * r, Math.cos(ang) * r, 0.042);
      tick.rotation.z = -ang;
      stopwatch.add(tick);
    }
    // Crown stem & depressing button
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 24), matChrome);
    stem.position.set(0, 1.56, 0);
    stopwatch.add(stem);
    const crownBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.16, 32), matDarkMetal);
    crownBtn.position.set(0, 1.74, 0);
    stopwatch.add(crownBtn);
    const sidePusher = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 20), matChrome);
    sidePusher.position.set(0.96, 1.24, 0);
    sidePusher.rotation.z = -0.64;
    stopwatch.add(sidePusher);

    // Dynamic crimson sector wedge (built from 40 slim fan segments toggled by sweep angle)
    const WEDGE_SEGS = 48;
    const wedgeSlices = [];
    const maxAngle = (120 * Math.PI) / 180;
    for (let i = 0; i < WEDGE_SEGS; i++) {
      const a0 = (i / WEDGE_SEGS) * maxAngle;
      const da = maxAngle / WEDGE_SEGS + 0.008;
      const g = new THREE.CircleGeometry(1.02, 6, Math.PI / 2 - a0 - da, da);
      const m = new THREE.Mesh(g, matCrimson);
      m.position.z = 0.048;
      m.visible = false;
      stopwatch.add(m);
      wedgeSlices.push(m);
    }
    // Sweep needle
    const needlePivot = new THREE.Group();
    needlePivot.position.z = 0.062;
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.12, 0.02), matInk);
    needle.position.y = 0.42;
    needlePivot.add(needle);
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 24), matChrome);
    centerCap.rotation.x = Math.PI / 2;
    needlePivot.add(centerCap);
    stopwatch.add(needlePivot);
    stopwatch.visible = false;
    scene.add(stopwatch);

    // 2. TWIN-BELL ALARM CLOCK MODEL (Graphite Scene 03b)
    const clock = new THREE.Group();
    const cBody = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.48, 64), matChrome);
    cBody.rotation.x = Math.PI / 2;
    clock.add(cBody);
    const cRim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.09, 24, 72), matDarkMetal);
    cRim.position.z = 0.22;
    clock.add(cRim);
    const cFace = new THREE.Mesh(new THREE.CircleGeometry(1.14, 64), matDialWhite);
    cFace.position.z = 0.245;
    clock.add(cFace);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const mk = new THREE.Mesh(new THREE.BoxGeometry(i % 3 === 0 ? 0.055 : 0.03, i % 3 === 0 ? 0.18 : 0.11, 0.02), matInk);
      mk.position.set(Math.sin(ang) * 0.94, Math.cos(ang) * 0.94, 0.26);
      mk.rotation.z = -ang;
      clock.add(mk);
    }
    // Twin bells + hammer + feet
    [-1, 1].forEach((side) => {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), matChrome);
      bell.position.set(side * 0.86, 1.18, 0);
      bell.rotation.z = -side * 0.58;
      clock.add(bell);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.36, 16), matDarkMetal);
      leg.position.set(side * 0.72, -1.24, 0);
      leg.rotation.z = side * 0.42;
      clock.add(leg);
    });
    const hammerPivot = new THREE.Group();
    hammerPivot.position.set(0, 1.24, 0);
    const hammerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 12), matDarkMetal);
    hammerStem.position.y = 0.18;
    const hammerHead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), matChrome);
    hammerHead.position.y = 0.38;
    hammerPivot.add(hammerStem, hammerHead);
    clock.add(hammerPivot);

    const minHandPivot = new THREE.Group();
    minHandPivot.position.z = 0.28;
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.025), matInk);
    minHand.position.y = 0.36;
    minHandPivot.add(minHand);
    const hrHandPivot = new THREE.Group();
    hrHandPivot.position.z = 0.295;
    const hrHand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.58, 0.025), matDarkMetal);
    hrHand.position.y = 0.22;
    hrHandPivot.add(hrHand);
    clock.add(minHandPivot, hrHandPivot);
    clock.visible = false;
    scene.add(clock);

    // 3. ISOMETRIC PRECISION TILES & PHONE SLAB (Graphite Scene 05b)
    const tilesGroup = new THREE.Group();
    const RBox = THREE.RoundedBoxGeometry || THREE.BoxGeometry;
    const phoneSlab = new THREE.Mesh(new RBox(1.56, 2.58, 0.16, 5, 0.14), matDarkMetal);
    phoneSlab.position.set(0, 0, -0.18);
    tilesGroup.add(phoneSlab);
    const screenPlate = new THREE.Mesh(new RBox(1.40, 2.38, 0.04, 4, 0.10), matDialWhite);
    screenPlate.position.set(0, 0, -0.08);
    tilesGroup.add(screenPlate);
    const tileMeshes = [];
    for (let i = 0; i < 3; i++) {
      const tile = new THREE.Group();
      const block = new THREE.Mesh(new RBox(1.18, 0.54, 0.16, 4, 0.08), matChrome);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.72 - i * 0.1, 0.09, 0.04), matDarkMetal);
      bar.position.set(0.08, 0.04, 0.09);
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 20), matInk);
      dot.rotation.x = Math.PI / 2;
      dot.position.set(-0.40, 0, 0.09);
      tile.add(block, bar, dot);
      tile.position.set(0, 0.68 - i * 0.68, 0.12);
      tilesGroup.add(tile);
      tileMeshes.push(tile);
    }
    tilesGroup.visible = false;
    scene.add(tilesGroup);

    glState = { THREE, renderer, scene, camera, canvas, stopwatch, crownBtn, wedgeSlices, needlePivot, clock, hammerPivot, minHandPivot, hrHandPivot, tilesGroup, tileMeshes };
    return glState;
  }

  function renderStopwatch3D(ctx, t, x, y, drawSize) {
    const g = ensureThree();
    if (!g) return;
    g.stopwatch.visible = true;
    g.clock.visible = false;
    g.tilesGroup.visible = false;

    const enter = ease.outExpo(prog(t, 6.14, 0.52));
    const press = Math.sin(prog(t, 6.68, 0.24) * Math.PI);
    g.crownBtn.position.y = 1.74 - 0.075 * press;

    // Sweep 0 -> 120 deg across "two seconds" (7.48s -> 8.55s)
    const sweepU = ease.io3(prog(t, 7.46, 1.08));
    const activeSlices = Math.round(sweepU * g.wedgeSlices.length);
    for (let i = 0; i < g.wedgeSlices.length; i++) {
      g.wedgeSlices[i].visible = i < activeSlices;
    }
    g.needlePivot.rotation.z = -sweepU * ((120 * Math.PI) / 180);

    // Subtle studio tilt & continuous float
    g.stopwatch.scale.setScalar(0.86 + 0.14 * enter);
    g.stopwatch.rotation.y = Math.sin(t * 1.35) * 0.14;
    g.stopwatch.rotation.x = -0.08 + Math.cos(t * 1.1) * 0.05;
    g.stopwatch.position.y = (1 - enter) * -0.45 + Math.sin(t * 2.1) * 0.04;

    g.renderer.render(g.scene, g.camera);
    const sh = ctx.createRadialGradient(x + 16, y + 28, drawSize * 0.12, x + 16, y + 28, drawSize * 0.44);
    sh.addColorStop(0, "rgba(0,0,0,0.22)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(x + 16, y + 28, drawSize * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(g.canvas, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
  }

  function renderClock3D(ctx, t, x, y, drawSize) {
    const g = ensureThree();
    if (!g) return;
    g.stopwatch.visible = false;
    g.clock.visible = true;
    g.tilesGroup.visible = false;

    const enter = ease.outExpo(prog(t, 13.14, 0.42));
    // Hands race rapidly for "six hours" then lock cleanly upright on "one anchor" (14.67s)
    const lockU = ease.outExpo(prog(t, 14.55, 0.38));
    const raceSpin = clamp((t - 13.14) / 1.45, 0, 1) * Math.PI * 6.0;
    g.minHandPivot.rotation.z = -raceSpin * (1 - lockU);
    g.hrHandPivot.rotation.z = -(raceSpin / 3) * (1 - lockU);

    // Ring shake before anchor lock
    const ringEnv = t < 14.62 ? Math.sin(prog(t, 13.30, 1.30) * Math.PI) : 0;
    g.hammerPivot.rotation.z = Math.sin(t * 58.0) * 0.34 * ringEnv;
    g.clock.rotation.z = Math.sin(t * 46.0) * 0.045 * ringEnv;
    g.clock.rotation.y = -0.22 + Math.sin(t * 1.4) * 0.12;
    g.clock.rotation.x = 0.08;
    g.clock.scale.setScalar(0.84 + 0.16 * enter);
    g.clock.position.y = (1 - enter) * 0.28 + Math.sin(t * 2.2) * 0.04;

    g.renderer.render(g.scene, g.camera);
    const sh = ctx.createRadialGradient(x + 20, y + 26, drawSize * 0.12, x + 20, y + 26, drawSize * 0.42);
    sh.addColorStop(0, "rgba(0,0,0,0.21)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(x + 20, y + 26, drawSize * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(g.canvas, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
  }

  function renderTiles3D(ctx, t, x, y, drawSize) {
    const g = ensureThree();
    if (!g) return;
    g.stopwatch.visible = false;
    g.clock.visible = false;
    g.tilesGroup.visible = true;

    const enter = ease.outExpo(prog(t, 23.22, 0.45));
    g.tilesGroup.scale.setScalar(0.82 + 0.18 * enter);
    g.tilesGroup.rotation.y = -0.34 + Math.sin(t * 1.5) * 0.10;
    g.tilesGroup.rotation.x = -0.18 + Math.cos(t * 1.2) * 0.05;
    g.tilesGroup.position.y = Math.sin(t * 2.0) * 0.05;

    const popTimes = [23.28, 23.62, 24.05];
    for (let i = 0; i < 3; i++) {
      const pu = ease.spring(prog(t, popTimes[i], 0.44));
      g.tileMeshes[i].scale.setScalar(Math.max(0.001, pu));
      g.tileMeshes[i].position.z = 0.06 + 0.14 * pu;
    }

    g.renderer.render(g.scene, g.camera);
    const sh = ctx.createRadialGradient(x + 18, y + 26, drawSize * 0.10, x + 18, y + 26, drawSize * 0.44);
    sh.addColorStop(0, "rgba(0,0,0,0.22)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(x + 18, y + 26, drawSize * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(g.canvas, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
  }

  // =========================================================================
  // GRAPHITE WORLD: Graph-paper card + Swoosh + 4x4 '+' Grid + Captions
  // =========================================================================
  function drawGraphiteCard(ctx, t, tCardStart, cfg) {
    // 1. Pale #DDDDDD radial paper ground + 118-deg studio light bands
    const rg = ctx.createRadialGradient(W * 0.5, H * 0.48, 60, W * 0.5, H * 0.5, H * 0.65);
    rg.addColorStop(0, colors.paperCenter);
    rg.addColorStop(1, colors.paperEdge);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((28 * Math.PI) / 180);
    for (let b = -2; b <= 2; b++) {
      const lg = ctx.createLinearGradient(0, b * 360 - 110, 0, b * 360 + 110);
      lg.addColorStop(0, "rgba(255,255,255,0)");
      lg.addColorStop(0.5, "rgba(255,255,255,0.34)");
      lg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(-1200, b * 360 - 110, 2400, 220);
    }
    ctx.restore();

    // 2. Fat curved #A6A6A6 swoosh drawn over 0.50s
    const swU = ease.outCubic(prog(t, tCardStart, 0.52));
    if (swU > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, H * (1 - swU), W, H * swU);
      ctx.clip();
      ctx.strokeStyle = "rgba(166, 166, 166, 0.46)";
      ctx.lineWidth = 136;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(110, H + 80);
      ctx.bezierCurveTo(220, 1320, 600, 900, 885, 585);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Crisp 4x4 grid + 5 minor subdivisions + '+' crosses + center dots
    const gx = 160, gy = 590, gs = 720; // stays inside safe x:[160..880]!
    const cell = gs / 4;
    const minor = cell / 5;

    ctx.strokeStyle = "rgba(176, 176, 176, 0.52)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      if (i % 5 === 0) continue;
      const p = i * minor;
      ctx.moveTo(gx + p, gy);
      ctx.lineTo(gx + p, gy + gs);
      ctx.moveTo(gx, gy + p);
      ctx.lineTo(gx + gs, gy + p);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(95, 95, 95, 0.72)";
    ctx.lineWidth = 1.8;
    const ext = 22;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const p = i * cell;
      ctx.moveTo(gx + p, gy - ext);
      ctx.lineTo(gx + p, gy + gs + ext);
      ctx.moveTo(gx - ext, gy + p);
      ctx.lineTo(gx + gs + ext, gy + p);
    }
    ctx.stroke();

    ctx.fillStyle = "rgba(95, 95, 95, 0.65)";
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        ctx.arc(gx + (c + 0.5) * cell, gy + (r + 0.5) * cell, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Card Titles (#B5B5B5 -> #4D4D4D darkening over 7 frames on spoken word)
    const drawTitleLine = (wordsArr, yPos, size) => {
      if (!wordsArr || !wordsArr.length) return;
      ctx.font = `700 ${size}px ${fonts.sans}`;
      const gap = size * 0.27;
      const widths = wordsArr.map((w) => ctx.measureText(w[0]).width);
      const totalW = widths.reduce((a, b) => a + b, 0) + gap * (wordsArr.length - 1);
      let cx = 520 - totalW / 2;
      for (let i = 0; i < wordsArr.length; i++) {
        const [txt, tw] = wordsArr[i];
        const fade = ease.outCubic(prog(t, tCardStart + 0.03, 0.16));
        const dark = ease.outCubic(prog(t, tw - 0.02, 0.22));
        const cVal = Math.round(lerp(182, 77, dark));
        ctx.fillStyle = `rgba(${cVal},${cVal},${cVal},${fade.toFixed(3)})`;
        ctx.fillText(txt, cx, yPos);
        cx += widths[i] + gap;
      }
    };
    drawTitleLine(cfg.title1, 415, 68);
    drawTitleLine(cfg.title2, 502, 72);

    // 5. Render the single monochrome 3D object centered in the grid
    if (cfg.drawObject) {
      cfg.drawObject(ctx, t, gx + gs / 2, gy + gs / 2, 620);
    }

    // 6. Caveat Brush handwritten subtitle below grid (writes on left-to-right)
    if (cfg.sub) {
      const subU = ease.outCubic(prog(t, cfg.subAt || tCardStart + 0.45, 0.55));
      if (subU > 0.01) {
        ctx.save();
        ctx.font = `400 72px ${fonts.hand}`;
        const sw = ctx.measureText(cfg.sub).width;
        const sx = 520 - sw / 2;
        ctx.beginPath();
        ctx.rect(sx - 20, 1360, (sw + 40) * subU, 150);
        ctx.clip();
        ctx.fillStyle = colors.graphiteInk;
        ctx.fillText(cfg.sub, sx, 1442);
        ctx.restore();
      }
    }
  }

  // Word-by-word Graphite chest captions + optional glowing crimson Kaushan Script accent
  function drawGraphiteCaptions(ctx, t, lines, centerY) {
    if (!lines || !lines.length) return;
    const baseY = centerY || 1315;
    const lineGap = 104;
    for (let li = 0; li < lines.length; li++) {
      const row = lines[li];
      // Measure total row width
      const metrics = row.map(([word, wt, style]) => {
        const isScript = style === "script";
        ctx.font = isScript ? `400 112px ${fonts.script}` : `800 86px ${fonts.sans}`;
        return { word, wt, isScript, w: ctx.measureText(word).width };
      });
      const gap = 24;
      const rowW = metrics.reduce((s, m) => s + m.w, 0) + gap * (metrics.length - 1);
      const staggerX = (li % 2 === 0 ? -14 : 18);
      let x = clamp(512 + staggerX - rowW / 2, 74, 948 - rowW);
      const y = baseY + li * lineGap;

      for (const m of metrics) {
        const u = prog(t, m.wt - 0.03, 0.20);
        if (u <= 0) continue;
        const sc = lerp(0.62, 1.0, ease.outCubic(u));
        const dy = lerp(26, 0, ease.outCubic(u));
        ctx.save();
        ctx.globalAlpha = ease.outCubic(u);
        ctx.translate(x + m.w / 2, y + dy);
        ctx.scale(sc, sc);
        if (m.isScript) {
          ctx.font = `400 112px ${fonts.script}`;
          ctx.shadowColor = "rgba(0,0,0,0.88)";
          ctx.shadowBlur = 14;
          ctx.shadowOffsetY = 4;
          ctx.fillStyle = colors.accentBright;
          ctx.fillText(m.word, -m.w / 2, 8);
          ctx.shadowOffsetY = 0;
          ctx.shadowColor = colors.accentGlow;
          ctx.shadowBlur = 22;
          ctx.fillText(m.word, -m.w / 2, 8);
        } else {
          ctx.font = `800 86px ${fonts.sans}`;
          ctx.shadowColor = "rgba(0,0,0,0.75)";
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 5;
          ctx.fillStyle = colors.white;
          ctx.fillText(m.word, -m.w / 2, 0);
        }
        ctx.restore();
        x += m.w + gap;
      }
    }
  }

  // =========================================================================
  // LIGHTBOX WORLD: Spotlight ground, Circle Wipe, Sweep Label, Pen & Glass
  // =========================================================================
  function drawLightboxGround(ctx, t) {
    const rg = ctx.createRadialGradient(540, 900, 80, 540, 940, 1060);
    rg.addColorStop(0, colors.spotCenter);
    rg.addColorStop(1, colors.spotEdge);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // Venetian window-blind cast diagonal shadows (subtle drift with t)
    ctx.save();
    ctx.translate(540, 960);
    ctx.rotate((-19 * Math.PI) / 180);
    const drift = Math.sin(t * 0.45) * 14;
    for (let i = -5; i <= 5; i++) {
      const y = i * 195 + drift;
      const sg = ctx.createLinearGradient(0, y - 55, 0, y + 55);
      sg.addColorStop(0, "rgba(0,0,0,0)");
      sg.addColorStop(0.5, "rgba(25,24,22,0.085)");
      sg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(-900, y - 55, 1800, 110);
    }
    ctx.restore();

    // Subtle concentric calibration circles + crosshair behind 3D hero
    ctx.strokeStyle = "rgba(40,40,40,0.11)";
    ctx.lineWidth = 1.4;
    [290, 410].forEach((r) => {
      ctx.beginPath();
      ctx.arc(540, 900, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(100, 900);
    ctx.lineTo(940, 900);
    ctx.moveTo(540, 460);
    ctx.lineTo(540, 1340);
    ctx.stroke();
  }

  function drawRedSweepLabel(ctx, text, yCenter, t, tStart) {
    const u = ease.outExpo(prog(t, tStart, 0.34));
    if (u <= 0.01) return;
    ctx.save();
    ctx.font = `800 88px ${fonts.sans}`;
    const tw = ctx.measureText(text).width;
    const padX = 38, boxH = 118;
    const boxW = tw + padX * 2;
    const bx = 520 - boxW / 2;
    const by = yCenter - boxH / 2;

    ctx.beginPath();
    ctx.rect(bx, by, boxW * u, boxH);
    ctx.clip();

    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 10);
    ctx.fill();

    ctx.fillStyle = colors.white;
    ctx.fillText(text, bx + padX, yCenter + 30);
    ctx.restore();
  }

  function drawPenStrike(ctx, x0, y0, x1, y1, t, tStart) {
    const u = ease.outCubic(prog(t, tStart, 0.36));
    if (u <= 0.01) return;
    ctx.save();
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 8.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    const mx = lerp(x0, (x0 + x1) / 2, u);
    const my = lerp(y0, (y0 + y1) / 2 - 10, u);
    const ex = lerp(x0, x1, u);
    const ey = lerp(y0, y1, u);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlassCard(ctx, t, tStart, rows) {
    const u = ease.outExpo(prog(t, tStart, 0.44));
    if (u <= 0.01) return;
    const cw = 844, ch = 396;
    const cx = 76; // [76..920], strictly clear of right 124px Shorts UI rail!
    const cy = 1148 + (1 - u) * 42;

    ctx.save();
    ctx.globalAlpha = u;

    // Soft drop shadow + dark frosted glass body
    ctx.shadowColor = "rgba(0,0,0,0.58)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 18;
    const bg = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
    bg.addColorStop(0, "rgba(17, 18, 22, 0.94)");
    bg.addColorStop(1, "rgba(41, 44, 50, 0.90)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 26);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Orbiting specular light beam along the glass card border (Lightbox signature!)
    const ang = t * 1.85;
    const lx = cx + cw / 2 + Math.cos(ang) * (cw * 0.55);
    const ly = cy + ch / 2 + Math.sin(ang) * (ch * 0.55);
    const borderGrad = ctx.createRadialGradient(lx, ly, 12, lx, ly, 340);
    borderGrad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    borderGrad.addColorStop(0.35, "rgba(230, 38, 32, 0.55)");
    borderGrad.addColorStop(1, "rgba(255, 255, 255, 0.12)");
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 26);
    ctx.stroke();

    // Header + pill
    ctx.font = `600 26px ${fonts.sans}`;
    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.fillText("RETENTION SYSTEM", cx + 38, cy + 56);

    ctx.fillStyle = "rgba(230, 38, 32, 0.18)";
    ctx.beginPath();
    ctx.roundRect(cx + cw - 156, cy + 26, 118, 42, 21);
    ctx.fill();
    ctx.font = `700 23px ${fonts.sans}`;
    ctx.fillStyle = colors.accentBright;
    ctx.fillText("3 RULES", cx + cw - 137, cy + 54);

    // 3 Sequential Rows: active row number glows crimson, older rows settle to cool grey
    let activeIdx = -1;
    for (let i = 0; i < rows.length; i++) {
      if (t >= rows[i][1] - 0.05) activeIdx = i;
    }
    for (let i = 0; i < rows.length; i++) {
      const [labelTxt, rt] = rows[i];
      const ru = ease.outExpo(prog(t, rt - 0.05, 0.34));
      if (ru <= 0.01) continue;
      const ry = cy + 138 + i * 96 + (1 - ru) * 20;
      ctx.save();
      ctx.globalAlpha = u * ru;
      const isCurrent = i === activeIdx;
      ctx.font = `italic 400 54px ${fonts.serifIt}`;
      ctx.fillStyle = isCurrent ? colors.accentBright : colors.muted;
      ctx.fillText(`0${i + 1}`, cx + 40, ry);

      ctx.font = `700 48px ${fonts.sans}`;
      ctx.fillStyle = isCurrent ? colors.white : "rgba(255,255,255,0.78)";
      ctx.fillText(labelTxt, cx + 118, ry - 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // =========================================================================
  // ECLIPSE WORLD: Posters, Swiss Micro Type, Behind-Head & Corona Finale
  // =========================================================================
  function drawEclipseGround(ctx, mode, darkMix) {
    if (mode === "dark") {
      ctx.fillStyle = colors.eclipseDark;
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const rg = ctx.createRadialGradient(W * 0.5, H * 0.46, 50, W * 0.5, H * 0.48, H * 0.68);
    rg.addColorStop(0, colors.eclipseLightCenter);
    rg.addColorStop(0.55, colors.eclipseLightMid);
    rg.addColorStop(1, colors.eclipseLightCorner);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    if (darkMix && darkMix > 0.005) {
      ctx.fillStyle = `rgba(0,0,0,${clamp(darkMix, 0, 1).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawSwissMargins(ctx, opts) {
    const o = opts || {};
    const col = o.light ? "rgba(255,255,255,0.52)" : "rgba(20,20,20,0.52)";
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    // Hairline corner brackets inside safe zone
    ctx.beginPath();
    ctx.moveTo(68, 250); ctx.lineTo(68, 190); ctx.lineTo(148, 190);
    ctx.moveTo(868, 190); ctx.lineTo(948, 190); ctx.lineTo(948, 270);
    ctx.moveTo(68, 1490); ctx.lineTo(68, 1570); ctx.lineTo(148, 1570);
    ctx.stroke();

    ctx.font = `600 16px ${fonts.micro}`;
    ctx.fillStyle = col;
    ctx.letterSpacing = "2px";
    if (o.topLeft) ctx.fillText(o.topLeft.toUpperCase(), 76, 224);
    if (o.bottomLeft) ctx.fillText(o.bottomLeft.toUpperCase(), 76, 1548);

    // Optional rotating Swiss roundel in top-right safe corner
    if (o.roundel) {
      const rx = 892, ry = 252, rr = 42;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate((o.t || 0) * 0.45);
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, rr - 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.font = `700 26px ${fonts.poster}`;
      ctx.textAlign = "center";
      ctx.fillText(String(o.roundel), rx, ry + 9);
      ctx.textAlign = "left";
    }
    ctx.restore();
  }

  function drawDottedOrbit(ctx, cx, cy, r, t, color, count) {
    const n = count || 84;
    const rot = t * 0.28;
    ctx.save();
    ctx.fillStyle = color || colors.accent;
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Behind-the-head giant masked word (Lightbox/Eclipse signature)
  function drawBehindHeadWord(ctx, word, yFoot, size, t, tStart, tEnd, color) {
    if (t < tStart || t > tEnd) return;
    const enter = ease.outExpo(prog(t, tStart, 0.46));
    const exit = tEnd - t < 0.28 ? ease.outCubic(clamp((tEnd - t) / 0.28, 0, 1)) : 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(50, yFoot - size * 1.15, 920, size * 1.3);
    ctx.clip();
    ctx.font = `800 ${size}px ${fonts.poster}`;
    ctx.textAlign = "center";
    ctx.fillStyle = color || colors.white;
    ctx.globalAlpha = exit;
    const y = yFoot + (1 - enter) * (size * 0.92);
    ctx.fillText(word, 512, y);
    ctx.restore();
  }

  // Eclipse tight lowercase two-line overlapping typography (big line climbs into small line)
  function drawEclipseTwoLine(ctx, x, y, smallWords, bigWords, t, opts) {
    const o = opts || {};
    const sSize = o.sSize || 84;
    const bSize = o.bSize || 158;
    const col = o.color || colors.white;

    const drawWordRow = (arr, px, py, sz, wt) => {
      if (!arr) return;
      ctx.save();
      ctx.font = `${wt} ${sz}px ${fonts.poster}`;
      let curX = px;
      for (const [w, tw] of arr) {
        const u = ease.outCubic(prog(t, tw - 0.06, 0.23));
        if (u > 0.005) {
          ctx.save();
          ctx.globalAlpha = u;
          if (o.shadow) {
            ctx.shadowColor = "rgba(0,0,0,0.68)";
            ctx.shadowBlur = 24;
            ctx.shadowOffsetY = 6;
          }
          ctx.fillStyle = col;
          ctx.fillText(w, curX, py + (1 - u) * sz * 0.20);
          ctx.restore();
        }
        curX += ctx.measureText(w).width + sz * 0.22;
      }
      ctx.restore();
    };

    drawWordRow(smallWords, x + 36, y, sSize, 600);
    drawWordRow(bigWords, x, y + Math.round(sSize * 1.54), bSize, 700);
  }

  // Camera throw offset calculator (Eclipse rule: out direction matches next in direction!)
  function calcThrowOffset(t, t0, t1, inDir, outDir) {
    let dx = 0, dy = 0, sc = 1.0;
    if (inDir) {
      const uIn = 1 - ease.outExpo(prog(t, t0, 0.62));
      if (inDir === "left") dx += 640 * uIn;
      if (inDir === "right") dx -= 640 * uIn;
      if (inDir === "up") dy += 760 * uIn;
      if (inDir === "down") dy -= 760 * uIn;
    }
    if (outDir && t > t1 - 0.30) {
      const uOut = ease.in5(prog(t, t1 - 0.30, 0.30));
      if (outDir === "left") dx -= 620 * uOut;
      if (outDir === "right") dx += 620 * uOut;
      if (outDir === "up") dy -= 760 * uOut;
      if (outDir === "down") dy += 760 * uOut;
      if (outDir === "zoom") sc += 1.45 * uOut;
    }
    return { dx, dy, sc };
  }

  window.VH_SHOTS = {
    preloadAssets,
    getArt,
    speakerIndexAt,
    drawSpeakerBase,
    drawSpeakerCutout,
    drawLowerStageFade,
    renderStopwatch3D,
    renderClock3D,
    renderTiles3D,
    drawGraphiteCard,
    drawGraphiteCaptions,
    drawLightboxGround,
    drawRedSweepLabel,
    drawPenStrike,
    drawGlassCard,
    drawEclipseGround,
    drawSwissMargins,
    drawDottedOrbit,
    drawBehindHeadWord,
    drawEclipseTwoLine,
    calcThrowOffset,
  };
})();
