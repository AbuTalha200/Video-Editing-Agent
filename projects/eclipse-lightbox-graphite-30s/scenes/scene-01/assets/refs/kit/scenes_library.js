// scenes_library.js — All 18 Structural Scene Variants (6 Scenes × 3 Axes: v1 Editorial, v2 Kinetic, v3 Dimensional)
// Every draw function is a 100% pure deterministic function of `t` (seconds).
(function () {
  const D = window.VH_DESIGN;
  const S = window.VH_SHOTS;
  const { W, H, colors, fonts, words, clamp, prog, lerp, ease } = D;

  function applyCam(ctx, dx, dy, sc, fn) {
    ctx.save();
    ctx.translate(W / 2 + dx, H / 2 + dy);
    ctx.scale(sc, sc);
    ctx.translate(-W / 2, -H / 2);
    fn();
    ctx.restore();
  }

  // =========================================================================
  // SCENE 01 (0.00s – 6.12s): HOOK
  // =========================================================================
  const scene01 = {
    // v1 — Clean / Editorial: Locked speaker + Swiss frame + calm Instrument Serif / Sans hook
    v1(ctx, t) {
      S.drawSpeakerBase(ctx, t, { scale: 1.0 + 0.012 * prog(t, 0, 6.12) });
      S.drawSwissMargins(ctx, { light: true, topLeft: "01 // ATTENTION WINDOW", roundel: "2s", t });
      if (t < 2.75) {
        const u1 = ease.outCubic(prog(t, 0.08, 0.36));
        const u2 = ease.outCubic(prog(t, 0.95, 0.38));
        ctx.save();
        ctx.textAlign = "center";
        ctx.globalAlpha = u1;
        ctx.font = `italic 400 78px ${fonts.serifIt}`;
        ctx.fillStyle = colors.white;
        ctx.fillText("Most great ideas", 512, 1265 + (1 - u1) * 22);
        ctx.globalAlpha = u2;
        ctx.font = `700 92px ${fonts.sans}`;
        ctx.fillText("die in two seconds.", 512, 1365 + (1 - u2) * 22);
        ctx.fillStyle = colors.accent;
        ctx.fillRect(362, 1396, 300 * u2, 5);
        ctx.restore();
      } else if (t < 4.55) {
        S.drawGraphiteCaptions(ctx, t, words.s1b, 1300);
      } else {
        S.drawGraphiteCaptions(ctx, t, words.s1c, 1300);
      }
    },

    // v2 — Bold / Kinetic: High-contrast kinetic slam + Lightbox selection-box drag
    v2(ctx, t) {
      S.drawSpeakerBase(ctx, t, { scale: 1.02 });
      if (t < 2.75) {
        // Kinetic black band + selection drag highlight across "2 SECONDS"
        const uBand = ease.outExpo(prog(t, 0.04, 0.28));
        ctx.save();
        ctx.fillStyle = "rgba(8,8,10,0.88)";
        ctx.fillRect(68, 1185, 880 * uBand, 250);
        ctx.font = `800 76px ${fonts.poster}`;
        ctx.fillStyle = colors.white;
        ctx.fillText("GREAT IDEAS DIE IN", 104, 1278);

        const selU = ease.outExpo(prog(t, 1.50, 0.34));
        ctx.fillStyle = "rgba(230,38,32,0.24)";
        ctx.strokeStyle = colors.accentBright;
        ctx.lineWidth = 3;
        ctx.fillRect(100, 1306, 650 * selU, 102);
        ctx.strokeRect(100, 1306, Math.max(4, 650 * selU), 102);
        ctx.font = `800 96px ${fonts.poster}`;
        ctx.fillStyle = selU > 0.4 ? colors.white : "rgba(255,255,255,0.45)";
        ctx.fillText("TWO SECONDS", 118, 1388);
        ctx.restore();
      } else if (t < 4.55) {
        S.drawGraphiteCaptions(ctx, t, words.s1b, 1300);
      } else {
        S.drawGraphiteCaptions(ctx, t, words.s1c, 1300);
      }
    },

    // v3 — Dimensional Hybrid (Recommended): Stacked Serif+Sans Hook + Behind-the-Head Giant "TWO" & Crimson Eclipse Disc + Speaker Cutout
    v3(ctx, t) {
      const push = 1.0 + 0.015 * prog(t, 0, 6.12);
      // Layer 1: Untouched real-color studio room
      S.drawSpeakerBase(ctx, t, { scale: push });

      // Layer 2 (z < 20, BEHIND speaker's head!):
      if (t >= 1.15 && t < 2.82) {
        S.drawBehindHeadWord(ctx, "TWO", 495, 336, t, 1.22, 2.78, colors.white);
      }
      if (t >= 2.80) {
        const discU = ease.outExpo(prog(t, 2.82, 0.48));
        ctx.save();
        ctx.beginPath();
        ctx.arc(525, 545, 355 * discU, 0, Math.PI * 2);
        ctx.fillStyle = colors.accent;
        ctx.fill();
        ctx.restore();
        S.drawDottedOrbit(ctx, 525, 545, 420 * discU, t, "rgba(255,255,255,0.72)", 76);
      }

      // Layer 3 (z = 30, Real-color speaker alpha cutout cleanly in front!)
      S.drawSpeakerCutout(ctx, t, { scale: push });
      S.drawLowerStageFade(ctx, 0.72);
      S.drawSwissMargins(ctx, { light: true, topLeft: "01 // TWO-SECOND RULE" });

      // Layer 4: Under-chin stacked Lightbox hook -> Graphite kinetic chest captions + glowing red script "loud"
      if (t < 2.76) {
        const u1 = ease.outExpo(prog(t, 0.08, 0.32));
        const u2 = ease.outExpo(prog(t, 1.18, 0.34));
        ctx.save();
        ctx.textAlign = "center";
        if (u1 > 0.01) {
          ctx.globalAlpha = u1;
          ctx.shadowColor = "rgba(0,0,0,0.75)";
          ctx.shadowBlur = 22;
          ctx.font = `italic 400 86px ${fonts.serifIt}`;
          ctx.fillStyle = colors.white;
          ctx.fillText("Most great ideas", 512, 1265 + (1 - u1) * 26);
        }
        if (u2 > 0.01) {
          ctx.globalAlpha = u2;
          ctx.shadowColor = "rgba(0,0,0,0.75)";
          ctx.shadowBlur = 24;
          ctx.font = `800 98px ${fonts.sans}`;
          ctx.fillStyle = colors.white;
          ctx.fillText("die in two seconds", 512, 1372 + (1 - u2) * 28);
        }
        ctx.restore();
      } else if (t < 4.55) {
        S.drawGraphiteCaptions(ctx, t, words.s1b, 1300);
      } else {
        S.drawGraphiteCaptions(ctx, t, words.s1c, 1300);
      }
    },
  };

  // =========================================================================
  // SCENE 02 (6.12s – 9.60s): TWO-SECOND BRAIN WINDOW
  // =========================================================================
  const scene02 = {
    // v1 — Clean / Editorial: Architectural Swiss dial + CC0 watch_face plate
    v1(ctx, t) {
      S.drawLightboxGround(ctx, t);
      S.drawSwissMargins(ctx, { light: false, topLeft: "02 // COGNITIVE THRESHOLD", roundel: "02", t });
      const watch = S.getArt("watch_face.webp");
      const uIn = ease.outExpo(prog(t, 6.14, 0.48));
      const sweep = ease.io3(prog(t, 7.45, 1.05));
      ctx.save();
      ctx.translate(520, 900);
      ctx.scale(0.88 + 0.12 * uIn, 0.88 + 0.12 * uIn);
      if (watch) {
        ctx.save();
        ctx.globalAlpha = 0.92 * uIn;
        ctx.drawImage(watch, -280, -280, 560, 560);
        ctx.restore();
      }
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(0, 0, 315, -Math.PI / 2, -Math.PI / 2 + sweep * ((120 * Math.PI) / 180));
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = colors.inkDark;
      ctx.font = `italic 400 88px ${fonts.serifIt}`;
      ctx.fillText("Your brain gives a stranger", 512, 360);
      ctx.font = `800 94px ${fonts.sans}`;
      ctx.fillStyle = colors.accent;
      ctx.fillText("2.00 SECONDS", 512, 1395);
      ctx.font = `italic 400 72px ${fonts.serifIt}`;
      ctx.fillStyle = colors.graphiteInk;
      ctx.fillText("before your thumb moves on", 512, 1500);
      ctx.restore();
    },

    // v2 — Bold / Kinetic: Giant split countdown + selection drag handles
    v2(ctx, t) {
      ctx.fillStyle = "#F3F2EF";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = colors.eclipseDark;
      ctx.fillRect(0, 0, W, 860);

      const rem = clamp(2.0 * (1 - prog(t, 6.65, 2.0)), 0, 2.0);
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = `700 44px ${fonts.sans}`;
      ctx.fillStyle = "rgba(255,255,255,0.64)";
      ctx.fillText("DECISION WINDOW", 512, 300);
      ctx.font = `800 250px ${fonts.poster}`;
      ctx.fillStyle = rem < 0.5 ? colors.accentBright : colors.white;
      ctx.fillText(rem.toFixed(2) + "s", 512, 620);

      ctx.fillStyle = colors.inkDark;
      ctx.font = `700 76px ${fonts.sans}`;
      ctx.fillText("Your brain gives", 512, 1080);
      S.drawRedSweepLabel(ctx, "two seconds", 1220, t, 7.45);
      ctx.font = `italic 400 78px ${fonts.serifIt}`;
      ctx.fillStyle = colors.inkDark;
      ctx.fillText("before your thumb moves on", 512, 1410);
      S.drawPenStrike(ctx, 130, 1392, 894, 1380, t, 8.45);
      ctx.restore();
    },

    // v3 — Dimensional 3D (Recommended): Authentic Lightbox 12f Circle Wipe -> Venetian Spotlight + Real 3D Chrome Stopwatch + Blur Hand-Back
    v3(ctx, t) {
      const wipeIn = ease.io3(prog(t, 6.12, 0.40)); // 12 frames @ 30fps
      const blurOut = prog(t, 9.32, 0.28);          // 8 frames blur hand-back

      // Underlying speaker visible during initial circle wipe and final blur hand-back
      if (wipeIn < 0.999 || blurOut > 0.001) {
        const spkBlur = blurOut > 0 ? lerp(12, 0, ease.outCubic(blurOut)) : 0;
        S.drawSpeakerBase(ctx, blurOut > 0 ? 9.62 : 6.10, { blur: spkBlur });
      }

      ctx.save();
      if (wipeIn < 0.999) {
        const maxR = 1180;
        ctx.beginPath();
        ctx.arc(540, 998, maxR * wipeIn, 0, Math.PI * 2);
        ctx.clip();
      }
      if (blurOut > 0.001) {
        ctx.globalAlpha = 1 - ease.io3(blurOut);
        ctx.filter = `blur(${(blurOut * 18).toFixed(1)}px)`;
      }

      // Layer 1: Lightbox Venetian-shadow spotlight ground
      S.drawLightboxGround(ctx, t);

      // Layer 2: Real Three.js 3D Chrome Stopwatch (clicks at 6.70s, sweeps 120° crimson wedge on "two seconds")
      S.renderStopwatch3D(ctx, t, 524, 900, 740);

      // Layer 3 & 4: Instrument Serif Italic + Red Sweep Label + Crimson Pen Strikeout
      const tTopU = ease.outCubic(prog(t, 6.20, 0.26));
      ctx.save();
      ctx.textAlign = "center";
      ctx.globalAlpha *= tTopU;
      ctx.font = `italic 400 92px ${fonts.serifIt}`;
      ctx.fillStyle = colors.inkDark;
      ctx.fillText("your brain gives a stranger", 516, 355 + (1 - tTopU) * 24);
      ctx.restore();

      S.drawRedSweepLabel(ctx, "two seconds", 1365, t, 7.46);

      const tBotU = ease.outCubic(prog(t, 8.02, 0.28));
      if (tBotU > 0.01) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.globalAlpha *= tBotU;
        ctx.font = `italic 400 82px ${fonts.serifIt}`;
        ctx.fillStyle = colors.inkDark;
        ctx.fillText("before your thumb moves on", 516, 1515 + (1 - tBotU) * 20);
        ctx.restore();
        S.drawPenStrike(ctx, 132, 1496, 900, 1482, t, 8.68);
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // SCENE 03 (9.60s – 15.56s): SIX HOURS CLUTTER vs ONE ANCHOR
  // =========================================================================
  const scene03 = {
    // v1 — Clean / Editorial: Speaker -> Architectural hourglass ratio sheet
    v1(ctx, t) {
      if (t < 13.14) {
        S.drawSpeakerBase(ctx, t, {});
        S.drawGraphiteCaptions(ctx, t, t < 11.32 ? words.s3a_1 : words.s3a_2, 1305);
      } else {
        ctx.fillStyle = "#EAE9E5";
        ctx.fillRect(0, 0, W, H);
        S.drawSwissMargins(ctx, { light: false, topLeft: "03 // EFFORT RATIO", roundel: "6:1", t });
        const hg = S.getArt("hourglass.webp");
        if (hg) {
          ctx.save();
          ctx.filter = "grayscale(1) contrast(1.15)";
          ctx.drawImage(hg, 320, 610, 400, 580);
          ctx.restore();
        }
        ctx.save();
        ctx.textAlign = "center";
        ctx.fillStyle = colors.graphiteInk;
        ctx.font = `700 72px ${fonts.sans}`;
        ctx.fillText("Clarity only needs", 516, 430);
        ctx.font = `800 96px ${fonts.sans}`;
        ctx.fillText("ONE ANCHOR", 516, 535);
        ctx.font = `400 68px ${fonts.hand}`;
        ctx.fillText("not six hours of random effects", 516, 1370);
        ctx.restore();
      }
    },

    // v2 — Bold / Kinetic: Speaker -> Stacked clutter bars collapsing into magnet anchor
    v2(ctx, t) {
      if (t < 13.14) {
        S.drawSpeakerBase(ctx, t, { scale: 1.02 });
        S.drawGraphiteCaptions(ctx, t, t < 11.32 ? words.s3a_1 : words.s3a_2, 1305);
      } else {
        S.drawGraphiteCard(ctx, t, 13.14, {
          title1: words.s3b_title1,
          title2: words.s3b_title2,
          sub: "one focal point > 6 hrs of noise",
          subAt: 14.35,
          drawObject(c, time, cx, cy) {
            const mag = S.getArt("magnet.webp");
            const u = ease.spring(prog(time, 13.20, 0.55));
            if (mag) {
              c.save();
              c.translate(cx, cy);
              c.scale(0.75 + 0.25 * u, 0.75 + 0.25 * u);
              c.rotate(Math.sin(time * 2.0) * 0.05);
              c.filter = "grayscale(1) contrast(1.2)";
              c.drawImage(mag, -240, -240, 480, 480);
              c.restore();
            }
          },
        });
      }
    },

    // v3 — Dimensional 3D (Recommended): Authentic Graphite Two-World Hard Cut + Monochrome 3D Twin-Bell Clock
    v3(ctx, t) {
      if (t < 13.14) {
        S.drawSpeakerBase(ctx, t, {});
        S.drawSwissMargins(ctx, { light: true, topLeft: "03 // THE OVER-EDIT TRAP" });
        S.drawGraphiteCaptions(ctx, t, t < 11.32 ? words.s3a_1 : words.s3a_2, 1305);
      } else {
        // 0-frame hard cut to authentic monochrome Graphite card!
        S.drawGraphiteCard(ctx, t, 13.14, {
          title1: words.s3b_title1,
          title2: words.s3b_title2,
          sub: "six hours wasted vs. one clear anchor",
          subAt: 14.20,
          drawObject: S.renderClock3D,
        });
      }
    },
  };

  // =========================================================================
  // SCENE 04 (15.56s – 19.78s): ECLIPSE DUAL MOVING POSTERS
  // =========================================================================
  const scene04 = {
    // v1 — Clean / Editorial: Calm Swiss plates without aggressive camera throws
    v1(ctx, t) {
      if (t < 16.75) {
        S.drawEclipseGround(ctx, "dark", 0);
        S.drawSwissMargins(ctx, { light: true, topLeft: "04A // SUBTRACTION", roundel: "01", t });
        const bulb = S.getArt("bulb.webp");
        if (bulb) ctx.drawImage(bulb, 310, 680, 420, 640);
        S.drawEclipseTwoLine(ctx, 110, 390, words.s4a.small, words.s4a.big, t, { color: colors.white, shadow: true });
      } else {
        S.drawEclipseGround(ctx, "light", 0);
        S.drawSwissMargins(ctx, { light: false, topLeft: "04B // PRECISION", roundel: "02", t });
        ctx.fillStyle = colors.accent;
        ctx.beginPath();
        ctx.arc(520, 1020, 280, 0, Math.PI * 2);
        ctx.fill();
        const cine = S.getArt("cine.webp");
        if (cine) ctx.drawImage(cine, 270, 740, 500, 560);
        S.drawEclipseTwoLine(ctx, 110, 380, words.s4b.small, words.s4b.big, t, { color: colors.inkDark });
      }
    },

    // v2 — Bold / Kinetic: Giant scrolling background marquee + horizontal wipes
    v2(ctx, t) {
      if (t < 16.75) {
        S.drawEclipseGround(ctx, "dark", 0);
        ctx.save();
        ctx.font = `800 380px ${fonts.poster}`;
        ctx.fillStyle = "#1E1E20";
        ctx.fillText("CLARITY", -120 - (t - 15.56) * 140, 1120);
        ctx.restore();
        ctx.fillStyle = colors.accent;
        ctx.fillRect(96, 780, 360, 360);
        const bulb = S.getArt("bulb.webp");
        if (bulb) ctx.drawImage(bulb, 340, 680, 440, 660);
        S.drawEclipseTwoLine(ctx, 104, 370, words.s4a.small, words.s4a.big, t, { color: colors.white, bSize: 174, shadow: true });
      } else {
        S.drawEclipseGround(ctx, "light", 0);
        ctx.save();
        ctx.font = `800 360px ${fonts.poster}`;
        ctx.fillStyle = "rgba(0,0,0,0.08)";
        ctx.fillText("SHARP", -60 - (t - 16.75) * 120, 1220);
        ctx.restore();
        const reel = S.getArt("reel.webp");
        if (reel) {
          ctx.save();
          ctx.translate(520, 1050);
          ctx.rotate(t * 0.65);
          ctx.drawImage(reel, -310, -310, 620, 620);
          ctx.restore();
        }
        S.drawEclipseTwoLine(ctx, 104, 370, words.s4b.small, words.s4b.big, t, { color: colors.inkDark, bSize: 172 });
      }
    },

    // v3 — Dimensional Moving Posters + Matched Camera Throws (Recommended)
    v3(ctx, t) {
      if (t < 16.75) {
        // Poster A: Dark #050505, arrives LEFT, throws UP at peak t^5 speed!
        S.drawEclipseGround(ctx, "dark", 0);
        S.drawSwissMargins(ctx, { light: true, topLeft: "PRINCIPLE 01 // SUBTRACTION", bottomLeft: "ECLIPSE POSTER SYSTEM", roundel: "01", t });

        const cam = S.calcThrowOffset(t, 15.56, 16.75, "left", "up");
        // Parallax plane d = 0.78 (crimson halo ring)
        applyCam(ctx, cam.dx * 0.78, cam.dy * 0.78, 1 + (t - 15.56) * 0.02, () => {
          ctx.strokeStyle = colors.accent;
          ctx.lineWidth = 28;
          ctx.beginPath();
          ctx.arc(530, 980, 290, 0, Math.PI * 2);
          ctx.stroke();
          S.drawDottedOrbit(ctx, 530, 980, 365, t, "rgba(255,255,255,0.45)", 64);
        });

        // Parallax plane d = 1.0 (Tungsten bulb cutout + warm ignition flicker!)
        applyCam(ctx, cam.dx, cam.dy, 1 + (t - 15.56) * 0.025, () => {
          const bulb = S.getArt("bulb.webp");
          const ign = t < 15.88 ? 0.35 : t < 15.96 ? 0.95 : t < 16.03 ? 0.45 : 1.0;
          if (ign > 0.5) {
            const fg = ctx.createRadialGradient(530, 880, 20, 530, 880, 420);
            fg.addColorStop(0, `rgba(255,244,214,${(0.55 * ign).toFixed(2)})`);
            fg.addColorStop(0.45, `rgba(230,38,32,${(0.28 * ign).toFixed(2)})`);
            fg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = fg;
            ctx.fillRect(80, 440, 880, 880);
          }
          if (bulb) {
            ctx.save();
            ctx.globalAlpha = 0.55 + 0.45 * ign;
            ctx.drawImage(bulb, 300, 660, 460, 680);
            ctx.restore();
          }
          S.drawEclipseTwoLine(ctx, 108, 365, words.s4a.small, words.s4a.big, t, {
            color: colors.white,
            sSize: 84,
            bSize: 168,
            shadow: true,
          });
        });
      } else {
        // Poster B: Warm Stone Radial, arrives UP (matching Poster A's UP throw!), throws RIGHT into Scene 05
        S.drawEclipseGround(ctx, "light", 0);
        S.drawSwissMargins(ctx, { light: false, topLeft: "PRINCIPLE 02 // VISUAL ANCHOR", bottomLeft: "ONE IMAGE · ONE CLAIM", roundel: "02", t });

        const cam = S.calcThrowOffset(t, 16.75, 19.78, "up", "left");
        // Parallax plane d = 0.76 (crimson disc + dotted orbit)
        applyCam(ctx, cam.dx * 0.76, cam.dy * 0.76, 1 + (t - 16.75) * 0.018, () => {
          ctx.fillStyle = colors.accent;
          ctx.beginPath();
          ctx.arc(500, 1040, 315, 0, Math.PI * 2);
          ctx.fill();
          S.drawDottedOrbit(ctx, 540, 1060, 395, t, "rgba(20,20,20,0.55)", 80);
        });

        // Parallax plane d = 1.0 (Spinning 16mm cinema reel + tight Inter Tight lowercase)
        applyCam(ctx, cam.dx, cam.dy, 1 + (t - 16.75) * 0.022, () => {
          const reel = S.getArt("reel.webp");
          if (reel) {
            ctx.save();
            ctx.translate(545, 1075);
            ctx.rotate((t - 16.75) * 0.42);
            ctx.shadowColor = "rgba(0,0,0,0.34)";
            ctx.shadowBlur = 34;
            ctx.shadowOffsetY = 18;
            ctx.drawImage(reel, -320, -320, 640, 640);
            ctx.restore();
          }
          // Second phrase "with one bold claim" accents cleanly
          S.drawEclipseTwoLine(ctx, 98, 355, words.s4b.small, words.s4b.big, t, {
            color: colors.inkDark,
            sSize: 82,
            bSize: 162,
          });
        });
      }
    },
  };

  // =========================================================================
  // SCENE 05 (19.78s – 25.18s): LIGHTBOX GLASS CARD + GRAPHITE 3D TILES
  // =========================================================================
  const scene05 = {
    // v1 — Clean / Editorial: Minimalist white-line checklist on speaker -> clean architectural summary
    v1(ctx, t) {
      if (t < 23.20) {
        S.drawSpeakerBase(ctx, t, {});
        ctx.save();
        ctx.fillStyle = "rgba(12,13,16,0.82)";
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1.5;
        ctx.fillRect(84, 1160, 830, 360);
        ctx.strokeRect(84, 1160, 830, 360);
        words.s5_rows.forEach(([txt, rt], i) => {
          const u = ease.outCubic(prog(t, rt - 0.1, 0.3));
          if (u <= 0) return;
          ctx.globalAlpha = u;
          ctx.font = `700 44px ${fonts.sans}`;
          ctx.fillStyle = colors.white;
          ctx.fillText(`0${i + 1}  ${txt}`, 126, 1252 + i * 92);
        });
        ctx.restore();
      } else {
        ctx.fillStyle = "#EAE9E5";
        ctx.fillRect(0, 0, W, H);
        S.drawSwissMargins(ctx, { light: false, topLeft: "05 // ZERO FILLER", roundel: "03", t });
        const panel = S.getArt("panel.webp");
        if (panel) ctx.drawImage(panel, 250, 620, 540, 560);
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = `800 84px ${fonts.sans}`;
        ctx.fillStyle = colors.graphiteInk;
        ctx.fillText("Cut every wasted breath.", 512, 460);
        ctx.restore();
      }
    },

    // v2 — Bold / Kinetic: Rapid full-screen kinetic rule slams + jumping square
    v2(ctx, t) {
      if (t < 23.20) {
        S.drawSpeakerBase(ctx, t, { scale: 1.02 });
        // Bold kinetic banner + jumping red corner square
        ctx.save();
        ctx.fillStyle = colors.eclipseDark;
        ctx.fillRect(76, 1165, 844, 370);
        const step = Math.floor((t - 19.78) * 3.5) % 4;
        const corners = [[76, 1165], [892, 1165], [892, 1507], [76, 1507]];
        ctx.fillStyle = colors.accent;
        ctx.fillRect(corners[step][0], corners[step][1], 28, 28);
        words.s5_rows.forEach(([txt, rt], i) => {
          const u = ease.outExpo(prog(t, rt - 0.12, 0.24));
          if (u <= 0) return;
          ctx.font = `800 52px ${fonts.poster}`;
          ctx.fillStyle = i === 2 ? colors.accentBright : colors.white;
          ctx.fillText(`${i + 1}. ${txt.toUpperCase()}`, 122, 1265 + i * 96);
        });
        ctx.restore();
      } else {
        S.drawGraphiteCard(ctx, t, 23.20, {
          title1: words.s5b_title1,
          title2: words.s5b_title2,
          sub: "zero dead air",
          subAt: 24.1,
          drawObject: S.renderTiles3D,
        });
      }
    },

    // v3 — Dimensional Glass + 3D Tiles (Recommended): Lightbox Edge-Lit Glass Card -> 0f Cut to Graphite 3D Tiles Card
    v3(ctx, t) {
      if (t < 23.20) {
        S.drawSpeakerBase(ctx, t, {});
        S.drawSwissMargins(ctx, { light: true, topLeft: "05 // THREE RETENTION RULES" });
        // Intro caption while "Three rules win the feed:" plays (19.89..21.45s), then Glass Card owns the chest!
        if (t < 21.42) {
          S.drawGraphiteCaptions(ctx, t, [[["Three", 19.89], ["rules", 20.23]], [["win", 20.57], ["the", 20.86], ["feed", 21.17]]], 1015);
        }
        S.drawGlassCard(ctx, t, 19.95, [
          ["Hook fast", 21.52],
          ["Prove visually", 22.18],
          ["Cut wasted breath", 22.72],
        ]);
      } else {
        S.drawGraphiteCard(ctx, t, 23.20, {
          title1: words.s5b_title1,
          title2: words.s5b_title2,
          sub: "three rules · zero filler",
          subAt: 24.05,
          drawObject: S.renderTiles3D,
        });
      }
    },
  };

  // =========================================================================
  // SCENE 06 (25.18s – 30.00s): SIGNATURE ECLIPSE CORONA FINALE
  // =========================================================================
  const scene06 = {
    // v1 — Clean / Editorial: Calm studio speaker resolve + minimalist Swiss frame
    v1(ctx, t) {
      S.drawSpeakerBase(ctx, t, { scale: 1 + 0.015 * prog(t, 25.18, 4.82) });
      S.drawLowerStageFade(ctx, 0.92);
      S.drawSwissMargins(ctx, { light: true, topLeft: "06 // CONCLUSION", roundel: "FIN", t });
      if (t < 27.65) {
        S.drawGraphiteCaptions(ctx, t, words.s6a, 1300);
      } else {
        S.drawEclipseTwoLine(ctx, 118, 1265, words.s6b.small, words.s6b.big, t, {
          color: colors.white,
          sSize: 82,
          bSize: 160,
          shadow: true,
        });
      }
    },

    // v2 — Bold / Kinetic: Expanding crimson ring behind cutout + high-impact lockup
    v2(ctx, t) {
      S.drawEclipseGround(ctx, "dark", 0);
      const ringU = ease.outExpo(prog(t, 27.4, 1.1));
      ctx.save();
      ctx.strokeStyle = colors.accentBright;
      ctx.lineWidth = 42 * (1 - 0.35 * ringU);
      ctx.beginPath();
      ctx.arc(525, 585, 310 + 130 * ringU, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      S.drawSpeakerCutout(ctx, t, { scale: 1 + 0.02 * prog(t, 25.18, 4.82), coronaGlow: ringU });
      S.drawLowerStageFade(ctx, 1.0);
      if (t < 27.65) {
        S.drawGraphiteCaptions(ctx, t, words.s6a, 1300);
      } else {
        S.drawEclipseTwoLine(ctx, 112, 1265, words.s6b.small, words.s6b.big, t, {
          color: colors.white,
          sSize: 84,
          bSize: 168,
          shadow: true,
        });
      }
    },

    // v3 — Dimensional Signature Eclipse Finale (Recommended): Warm Stone -> Lunar Occultation -> Total Crimson Corona
    v3(ctx, t) {
      const camIn = 1 - ease.outExpo(prog(t, 25.18, 0.58));
      const pushSc = 1.0 + 0.022 * prog(t, 25.18, 4.82); // continuous 0.45%/s push -> zero frozen frames during 29-30s hold!
      const occU = ease.io3(prog(t, 26.85, 1.78));        // smooth lunar occultation reaching totality right on "ignore" (28.63s)!
      const darkGround = ease.io3(prog(t, 26.95, 1.68));  // smooth velvet transition from warm stone to pure #000000
      const coronaA = ease.io3(prog(occU, 0.08, 0.92));   // continuous 0->1 corona ramp (zero single-frame alpha pop!)

      // 1. Warm light poster ground fading smoothly to pure #000000 at totality
      S.drawEclipseGround(ctx, "light", darkGround);

      applyCam(ctx, -460 * camIn, 0, pushSc, () => {
        const sunX = 528, sunY = 585, sunR = 395;

        // 2. Fiery crimson corona bloom ramping smoothly from 0.000 -> 0.950
        if (coronaA > 0.002) {
          const pulse = 1.0 + 0.032 * Math.sin(t * 3.4);
          const cg = ctx.createRadialGradient(sunX, sunY, sunR * 0.86, sunX, sunY, sunR * 1.44 * pulse);
          cg.addColorStop(0, `rgba(255, 58, 44, ${(0.95 * coronaA).toFixed(3)})`);
          cg.addColorStop(0.34, `rgba(230, 38, 32, ${(0.62 * coronaA).toFixed(3)})`);
          cg.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = cg;
          ctx.fillRect(0, 40, W, 1160);
        }

        // 3. Crimson sun disc behind speaker's head
        ctx.fillStyle = colors.accent;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();
        S.drawDottedOrbit(ctx, sunX, sunY, sunR + 62, t, `rgba(255,255,255,${(0.35 + 0.45 * coronaA).toFixed(2)})`, 84);

        // 4. Black lunar disc gliding diagonally into total eclipse!
        const moonX = lerp(890, sunX, occU);
        const moonY = lerp(180, sunY, occU);
        ctx.fillStyle = colors.pureBlack;
        ctx.beginPath();
        ctx.arc(moonX, moonY, sunR - 3, 0, Math.PI * 2);
        ctx.fill();

        // 5. Real-color speaker cutout (untouched skin RGB, binder-free frames 42..74!) with smooth crimson rim aura
        S.drawSpeakerCutout(ctx, t, { coronaGlow: coronaA });
      });

      // 6. Full-screen viewport-anchored lower stage fade + pinned Swiss micro metadata (zero bottom crop seam!)
      S.drawLowerStageFade(ctx, 1.0);
      S.drawSwissMargins(ctx, {
        light: darkGround > 0.45,
        topLeft: "FIN // IMPOSSIBLE TO IGNORE",
        roundel: "06",
        t,
      });

      // 7. Smooth crossfaded under-chin typography: setup phrase -> signature tight Inter Tight finale lockup
      if (t < 27.80) {
        const fadeOut = 1 - ease.io3(prog(t, 27.54, 0.24));
        if (fadeOut > 0.01) {
          ctx.save();
          ctx.globalAlpha = fadeOut;
          S.drawGraphiteCaptions(ctx, t, words.s6a, 1315);
          ctx.restore();
        }
      }
      if (t >= 27.74) {
        S.drawEclipseTwoLine(ctx, 114, 1265, words.s6b.small, words.s6b.big, t, {
          color: colors.white,
          sSize: 84,
          bSize: 168,
          shadow: true,
        });
      }
    },
  };

  window.VH_SCENE_LIBRARY = {
    "scene-01": scene01,
    "scene-02": scene02,
    "scene-03": scene03,
    "scene-04": scene04,
    "scene-05": scene05,
    "scene-06": scene06,
  };
})();
