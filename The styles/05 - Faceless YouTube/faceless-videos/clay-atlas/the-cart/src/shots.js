// THE CART · six minutes — the shot list.
// 96 narration lines → 63 shots: 38 still placements from 24 files + 24 code-graphic shots + the title.
// Every shot is anchored to the narration line it starts on, so re-timing the voice never desyncs the film.
import { W, H, C, T, s, e, w, we, clamp, lerp, k, eo, eio, sine, IMG, still, project, mixCam } from './main.js';
import { dateStamp, labelBox, pin, timeChip, dust, rr, font } from './gfx.js';
import { counter, titleCard, noteLine } from './gfx-captions.js';
import { dataPlate, hourRing, vaultPlan, bars, weightChart, dotGrid, cartDiagram, nightGrid, ledger, dataCard } from './gfx-data.js';

const has = (n) => !!IMG[n];
const cam = (A, B, p, ease = sine) => mixCam(A, B, ease(clamp(p)));

export function buildShots() {
  const TAIL = 6.5;

  // [id, narration line it starts on, kind, name-or-null]
  const PLAN = [
    ['S01', 0, 'still', '01_block'],
    ['S02', 1, 'still', '02_city'],
    ['S03', 2, 'still', '23_night'],
    ['S04', 3, 'still', '16_plan'],
    ['S05', 4, 'still', '05_lobby'],
    ['S06', 5, 'still', '04_hall'],
    ['S07', 7, 'still', '03_rain'],
    ['S08', 8, 'still', '06_corridor'],
    ['S09', 10, 'still', '08_pair'],
    ['S10', 11, 'still', '10_cleaners'],

    ['S11', 12, 'gfx', 'plan'],
    ['S12', 14, 'gfx', 'dots'],
    ['S13', 16, 'still', '19_empty'],
    ['S14', 18, 'still', '06_corridor'],
    ['S15', 19, 'gfx', 'rule'],
    ['S16', 21, 'still', '09_crew'],
    ['S17', 22, 'gfx', 'ring'],
    ['S18', 24, 'still', '13_clock'],
    ['S19', 25, 'still', '12_desk'],

    ['S20', 26, 'still', '17_brief'],
    ['S21', 28, 'still', '11_cart'],
    ['S22', 30, 'gfx', 'book'],
    ['S23', 32, 'still', '14_check'],
    ['S24', 35, 'gfx', 'counted'],
    ['S25', 37, 'still', '11_cart'],
    ['S26', 38, 'still', '15_supplies'],
    ['S27', 39, 'gfx', 'same'],

    ['S28', 41, 'gfx', 'sixone'],
    ['S29', 43, 'still', '20_mop'],
    ['S30', 44, 'gfx', 'nights'],
    ['S31', 45, 'gfx', 'cart'],
    ['S31b', 47, 'still', '11_cart'],
    ['S32', 49, 'still', '18_canyon'],
    ['S33', 51, 'still', '19_empty'],
    ['S34', 52, 'gfx', 'taken'],
    ['S35', 54, 'gfx', 'round'],
    ['S36', 56, 'still', '07_walk'],

    ['S37', 58, 'still', '06_corridor'],
    ['S38', 59, 'still', '18_canyon'],
    ['S39', 60, 'still', '19_empty'],
    ['S40', 61, 'gfx', 'alarm'],
    ['S41', 63, 'gfx', 'cctv'],
    ['S42', 65, 'still', '19_empty'],
    ['S43', 66, 'still', '21_detectives'],
    ['S44', 68, 'still', '04_hall'],

    ['S45', 70, 'still', '12_desk'],
    ['S46', 71, 'gfx', 'ledger'],
    ['S47', 72, 'gfx', 'carts'],
    ['S48', 74, 'gfx', 'chart'],
    ['S49', 77, 'gfx', 'scale'],
    ['S50', 78, 'still', '09_crew'],
    ['S51', 79, 'gfx', 'badge'],
    ['S52', 81, 'still', '08_pair'],
    ['S52b', 83, 'still', '17_brief'],
    ['S53', 85, 'gfx', 'timer'],

    ['S54', 86, 'still', '13_clock'],
    ['S55', 87, 'still', '22_facade'],
    ['S56', 88, 'gfx', 'allcounted'],
    ['S57', 90, 'still', '15_supplies'],
    ['S58', 91, 'still', '20_mop'],
    ['S59', 92, 'still', '24_arch'],
    ['S60', 93, 'still', '19_empty'],
    ['S61', 94, 'still', '06_corridor'],
    ['S62', 95, 'still', '11_cart'],
  ];

  const start = PLAN.map(([, at]) => Math.max(0, s(at) - 0.12));
  const END = Math.max(T.dur + TAIL, start[start.length - 1] + 4);

  // ── camera pairs, one per still shot (slow, single-axis, eased) ──────────
  const CAM = {
    S01: [{ s: 1.04, x: -0.008, d: 0.02 }, { s: 1.18, x: 0.010, d: 0.06 }],
    S02: [{ s: 1.10, x: 0.008, d: 0.02 }, { s: 1.22, x: -0.008, d: 0.06 }],
    S03: [{ s: 1.04, y: 0.010, d: 0.02 }, { s: 1.16, y: -0.008, d: 0.06 }],
    S04: [{ s: 1.10, cx: 0.48, cy: 0.56, d: 0.03 }, { s: 1.24, cx: 0.48, cy: 0.56, d: 0.12 }],
    S05: [{ s: 1.06, cx: 0.50, cy: 0.48, d: 0.02 }, { s: 1.18, cx: 0.54, cy: 0.48, d: 0.09 }],
    S06: [{ s: 1.06, x: -0.010, d: 0.02 }, { s: 1.20, x: 0.012, d: 0.08 }],
    S07: [{ s: 1.12, cx: 0.62, cy: 0.42, d: 0.03 }, { s: 1.26, cx: 0.62, cy: 0.42, d: 0.11 }],
    S08: [{ s: 1.08, y: -0.004, d: 0.02 }, { s: 1.24, y: 0.012, d: 0.12 }],
    S09: [{ s: 1.07, x: 0.008, d: 0.02 }, { s: 1.18, x: -0.010, d: 0.07 }],
    S10: [{ s: 1.10, cx: 0.52, cy: 0.46, d: 0.03 }, { s: 1.24, cx: 0.52, cy: 0.46, d: 0.12 }],
    S13: [{ s: 1.12, cy: 0.50, d: 0.02 }, { s: 1.26, cy: 0.52, d: 0.12 }],
    S14: [{ s: 1.16, cx: 0.42, cy: 0.56, d: 0.03 }, { s: 1.30, cx: 0.42, cy: 0.56, d: 0.13 }],
    S16: [{ s: 1.06, cx: 0.50, cy: 0.50, d: 0.02 }, { s: 1.18, cx: 0.54, cy: 0.50, d: 0.09 }],
    S18: [{ s: 1.14, cx: 0.50, cy: 0.50, d: 0.03 }, { s: 1.28, cx: 0.50, cy: 0.50, d: 0.12 }],
    S19: [{ s: 1.10, cx: 0.48, cy: 0.54, d: 0.03 }, { s: 1.22, cx: 0.48, cy: 0.54, d: 0.12 }],
    S20: [{ s: 1.06, cx: 0.50, cy: 0.50, d: 0.02 }, { s: 1.18, cx: 0.50, cy: 0.50, d: 0.10 }],
    S21: [{ s: 1.08, x: -0.008, d: 0.02 }, { s: 1.20, x: 0.010, d: 0.08 }],
    S23: [{ s: 1.10, cx: 0.52, cy: 0.56, d: 0.03 }, { s: 1.24, cx: 0.52, cy: 0.56, d: 0.12 }],
    S25: [{ s: 1.20, cx: 0.40, cy: 0.60, d: 0.03 }, { s: 1.08, cx: 0.40, cy: 0.60, d: 0.10 }],
    S26: [{ s: 1.12, cx: 0.50, cy: 0.52, d: 0.03 }, { s: 1.24, cx: 0.50, cy: 0.52, d: 0.11 }],
    S29: [{ s: 1.10, cx: 0.58, cy: 0.52, d: 0.03 }, { s: 1.22, cx: 0.58, cy: 0.52, d: 0.11 }],
    S32: [{ s: 1.16, cx: 0.50, cy: 0.48, d: 0.04 }, { s: 1.06, cx: 0.50, cy: 0.48, d: 0.13 }],
    S33: [{ s: 1.10, cy: 0.50, d: 0.02 }, { s: 1.26, cy: 0.53, d: 0.13 }],
    S36: [{ s: 1.10, x: -0.008, d: 0.02 }, { s: 1.22, x: 0.010, d: 0.09 }],
    S37: [{ s: 1.05, y: 0.006, d: 0.02 }, { s: 1.18, y: -0.006, d: 0.08 }],
    S38: [{ s: 1.14, cx: 0.50, cy: 0.50, d: 0.04 }, { s: 1.26, cx: 0.50, cy: 0.50, d: 0.13 }],
    S39: [{ s: 1.16, cy: 0.50, d: 0.03 }, { s: 1.34, cy: 0.56, d: 0.14 }],
    S42: [{ s: 1.55, cx: 0.495, cy: 0.80, d: 0.04 }, { s: 1.85, cx: 0.495, cy: 0.82, d: 0.10 }],
    S43: [{ s: 1.10, cx: 0.44, cy: 0.54, d: 0.03 }, { s: 1.22, cx: 0.44, cy: 0.54, d: 0.11 }],
    S44: [{ s: 1.24, cx: 0.50, cy: 0.52, d: 0.04 }, { s: 1.14, cx: 0.50, cy: 0.52, d: 0.12 }],
    S45: [{ s: 1.06, cx: 0.50, cy: 0.56, d: 0.02 }, { s: 1.18, cx: 0.50, cy: 0.56, d: 0.09 }],
    S50: [{ s: 1.14, cx: 0.30, cy: 0.46, d: 0.04 }, { s: 1.26, cx: 0.30, cy: 0.46, d: 0.12 }],
    S52: [{ s: 1.12, cx: 0.50, cy: 0.46, d: 0.03 }, { s: 1.24, cx: 0.50, cy: 0.46, d: 0.11 }],
    S31b: [{ s: 1.18, cx: 0.44, cy: 0.56, d: 0.03 }, { s: 1.06, cx: 0.44, cy: 0.56, d: 0.11 }],
    S52b: [{ s: 1.10, cx: 0.50, cy: 0.48, d: 0.03 }, { s: 1.22, cx: 0.50, cy: 0.48, d: 0.11 }],
    S54: [{ s: 1.20, cx: 0.50, cy: 0.50, d: 0.03 }, { s: 1.34, cx: 0.50, cy: 0.50, d: 0.12 }],
    S55: [{ s: 1.10, cx: 0.50, cy: 0.34, d: 0.03 }, { s: 1.24, cx: 0.50, cy: 0.34, d: 0.11 }],
    S57: [{ s: 1.08, cx: 0.50, cy: 0.52, d: 0.03 }, { s: 1.22, cx: 0.50, cy: 0.52, d: 0.12 }],
    S58: [{ s: 1.16, cx: 0.58, cy: 0.56, d: 0.03 }, { s: 1.30, cx: 0.58, cy: 0.56, d: 0.13 }],
    S59: [{ s: 1.06, cx: 0.50, cy: 0.52, d: 0.02 }, { s: 1.20, cx: 0.50, cy: 0.52, d: 0.10 }],
    S60: [{ s: 1.24, cx: 0.495, cy: 0.66, d: 0.04 }, { s: 1.10, cx: 0.495, cy: 0.66, d: 0.14 }],
    S61: [{ s: 1.10, y: 0.004, d: 0.02 }, { s: 1.22, y: -0.004, d: 0.09 }],
    S62: [{ s: 1.08, x: -0.008, d: 0.02 }, { s: 1.20, x: 0.010, d: 0.09 }],
  };
  const DEF = [{ s: 1.08, d: 0.02 }, { s: 1.22, d: 0.10 }];

  // ── overlays for the still shots ────────────────────────────────────────
  const OVER = {
    S01: (x, t, c, t0) => { noteLine(x, t, 0.15, 'A FICTIONAL ACCOUNT', 96, 96); dateStamp(x, t, t0 + 0.45, 'MERIDIAN', 'THE BANK  ·  FEBRUARY', { y: 866 }); },
    S02: (x, t, c, t0) => { const o = has('02_city') ? project('02_city', c, 0.50, 0.47) : { x: W / 2, y: H * 0.47 }; pin(x, t, t0 + 0.35, o.x, o.y); },
    S03: (x, t, c, t0) => dateStamp(x, t, t0 + 0.30, '22 YEARS', 'NEVER ROBBED', { y: 866 }),
    S04: (x, t, c, t0) => labelBox(x, t, t0 + 0.35, ['VAULT', 'BUILT 1968'], W * 0.70, H * 0.22, { size: 24 }),
    S06: (x, t, c, t0) => timeChip(x, eo(k(t, t0 + 0.2, t0 + 0.55)), '18:00', 'LAST EXIT'),
    S07: (x, t, c, t0) => labelBox(x, t, t0 + 0.40, ['EVERY FLOOR', 'DARK'], W * 0.26, H * 0.22, { size: 24 }),
    S08: (x, t, c, t0) => timeChip(x, eo(k(t, t0 + 0.2, t0 + 0.5)), '19:00', 'ONE GUARD'),
    S09: (x, t, c, t0) => labelBox(x, t, w(9, 'cleaner') - 0.10, ['TWO PEOPLE', 'ALL NIGHT'], W * 0.5, H * 0.16, { size: 24 }),
    S10: (x, t, c, t0) => labelBox(x, t, w(11, 'nobody') - 0.05, ['THE INVISIBLE ONE'], W * 0.5, H * 0.15, { size: 24 }),
    S13: (x, t, c, t0) => labelBox(x, t, w(15, 'dormant') - 0.10, ['DORMANT', 'STILL PAYING RENT'], W * 0.5, H * 0.17, { size: 24 }),
    S14: (x, t, c, t0) => timeChip(x, eo(k(t, t0 + 0.2, t0 + 0.5)), 'EVERY HOUR', 'STAIR → DOOR'),
    S18: (x, t, c, t0) => labelBox(x, t, w(23, 'bank') - 0.10, ['THE RULE', 'THEIR OWN'], W * 0.5, H * 0.15, { size: 24 }),
    S19: (x, t, c, t0) => labelBox(x, t, w(24, 'counted') - 0.10, ['NEVER COUNTED'], W * 0.5, H * 0.16, { size: 26 }),
    S20: (x, t, c, t0) => dateStamp(x, t, t0 + 0.35, 'FEBRUARY', '2:40 a.m.  |  NIGHT CREW', { y: 866 }),
    S23: (x, t, c, t0) => labelBox(x, t, t0 + 0.40, ['SIGNED', 'NO FAULT FOUND'], W * 0.70, H * 0.22, { size: 24 }),
    S26: (x, t, c, t0) => labelBox(x, t, w(37, 'cart') - 0.10, ['JUST A CART'], W * 0.5, H * 0.15, { size: 26 }),
    S29: (x, t, c, t0) => labelBox(x, t, w(42, 'alarm') - 0.10, ['NO ALARM', 'NO GLASS  ·  NO FORCE'], W * 0.5, H * 0.15, { size: 24 }),
    S32: (x, t, c, t0) => labelBox(x, t, t0 + 0.30, ['NIGHT 01', 'SOUTH WALL'], W * 0.5, H * 0.15, { size: 24 }),
    S33: (x, t, c, t0) => labelBox(x, t, w(50, 'drawers') - 0.10, ['NIGHT 07', 'UNTOUCHED SINCE 1991'], W * 0.5, H * 0.17, { size: 24 }),
    S36: (x, t, c, t0) => labelBox(x, t, w(56, 'nobody') - 0.10, ['NOBODY ASKED'], W * 0.5, H * 0.15, { size: 26 }),
    S37: (x, t, c, t0) => dateStamp(x, t, t0 + 0.30, 'MONDAY', '7:00 a.m.  |  VAULT LEVEL  −2', { y: 866 }),
    S39: (x, t, c, t0) => labelBox(x, t, w(58, 'spotless') - 0.08, ['SPOTLESS'], W * 0.5, H * 0.19, { size: 30 }),
    S42: (x, t, c, t0) => labelBox(x, t, w(64, 'blank') - 0.10, ['ONE BLANK SLIP'], W * 0.5, H * 0.16, { size: 24 }),
    S43: (x, t, c, t0) => {
      const o = has('21_detectives') ? project('21_detectives', c, 0.556, 0.668) : { x: W * 0.56, y: H * 0.66 };
      labelBox(x, t, w(65, 'brass') - 0.08, ['ONE BRASS KEY'], W * 0.72, H * 0.24, { size: 24, leader: [o.x - W * 0.72, o.y - H * 0.24] });
    },
    S44: (x, t, c, t0) => dateStamp(x, t, w(68, 'eleven') - 0.10, '11 DETECTIVES', 'NO FORCED ENTRY  ·  NO PRINTS', { y: 866 }),
    S50: (x, t, c, t0) => labelBox(x, t, w(78, 'roster') - 0.10, ['THE ROSTER'], W * 0.66, H * 0.18, { size: 24 }),
    S52b: (x, t, c, t0) => labelBox(x, t, w(83, 'answered') - 0.10, ['HE HAD ANSWERS'], W * 0.5, H * 0.15, { size: 24 }),
    S54: (x, t, c, t0) => {
      const a = eo(k(t, t0 + 0.30, t0 + 0.70)); if (a <= 0) return;
      x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(10,13,20,0.62)'; rr(x, W / 2 - 620, H * 0.30, 1240, 210, 6); x.fill();
      x.fillStyle = C.clay; x.font = '400 72px Playfair';
      x.fillText('“The clock was slow.”', W / 2, H * 0.385);
      x.fillStyle = 'rgba(233,228,210,0.60)'; x.font = font(600, 19); x.letterSpacing = '5px';
      x.fillText('THE GUARD  ·  TO INVESTIGATORS', W / 2, H * 0.465);
      x.restore();
    },
    S58: (x, t, c, t0) => labelBox(x, t, w(91, 'mop') - 0.12, ['NEVER WEIGHED'], W * 0.5, H * 0.15, { size: 26, out: e(91) + 0.30 }),
    S59: (x, t, c, t0) => labelBox(x, t, t0 + 0.30, ['12 BOXES', 'A MOP  ·  11 MINUTES'], W * 0.5, H * 0.15, { size: 24 }),
    S60: (x, t, c, t0) => labelBox(x, t, w(93, 'never') - 0.10, ['NEVER FOUND'], W * 0.5, H * 0.17, { size: 30, out: e(93) + 0.35 }),
  };

  // ── the code-graphic shots ─────────────────────────────────────────────
  const GFX = {
    plan: (x, t, t0) => vaultPlan(x, t, t0 + 0.15, eio(k(t, t0 + 0.3, t0 + 4.5)), { caption: 'VAULT LEVEL  −2  ·  ONE WAY IN' }),
    dots: (x, t, t0) => dotGrid(x, t, t0 + 0.20, eio(k(t, t0 + 0.4, t0 + 3.8)), { cols: 44, rows: 9, total: 4000, label: 'DEPOSIT BOXES  ·  9 ROWS' }),
    rule: (x, t, t0) => {
      const a = eo(k(t, t0 + 0.2, t0 + 0.6)); if (a <= 0) return;
      x.save(); x.globalAlpha = a;
      x.fillStyle = 'rgba(18,22,32,0.90)'; rr(x, W / 2 - 640, H * 0.26, 1280, 300, 6); x.fill();
      x.strokeStyle = 'rgba(233,228,210,0.16)'; x.lineWidth = 1.5; rr(x, W / 2 - 640, H * 0.26, 1280, 300, 6); x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(700, 18); x.letterSpacing = '8px';
      x.fillText('BANK POLICY  ·  VAULT LEVEL', W / 2, H * 0.325);
      x.fillStyle = C.clay; x.font = font(700, 50); x.letterSpacing = '1px';
      x.fillText('WHILE THE GUARD IS ON THE FLOOR,', W / 2, H * 0.415);
      x.fillText('NOBODY ELSE IS.', W / 2, H * 0.485);
      x.restore();
    },
    ring: (x, t, t0) => hourRing(x, t, t0 + 0.15, eio(k(t, t0 + 0.3, t0 + 4.4)), { r: 286 }),
    book: (x, t, t0) => dataCard(x, t, t0 + 0.20, {
      title: 'DOCK WEIGHTS  ·  FEB 11', id: 'PAGE 44', w: 860, cy: H * 0.44,
      rows: [['CART 01', '14.2 kg'], ['CART 02', '14.2 kg'], ['CART 03', '14.2 kg'], ['CART 04', '14.2 kg'], ['CART 05', '14.2 kg'], ['CART 06', '14.2 kg']],
    }),
    counted: (x, t, t0) => {
      const a = eo(k(t, t0 + 0.2, t0 + 0.6)); if (a <= 0) return;
      x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(233,228,210,0.50)'; x.font = font(700, 20); x.letterSpacing = '8px';
      x.fillText('FOUND  ·  NOT REQUIRED', W / 2, H * 0.34);
      x.fillStyle = C.clay; x.font = font(900, 96); x.letterSpacing = '3px';
      x.fillText('COUNTED', W / 2, H * 0.47);
      const lw = 300 * eo(k(t, t0 + 0.7, t0 + 1.2));
      x.fillStyle = C.amber; x.fillRect(W / 2 - lw / 2, H * 0.545, lw, 3);
      x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(600, 22); x.letterSpacing = '4px';
      x.fillText('THE ONLY THING A PROBLEM NEEDS', W / 2, H * 0.61);
      x.restore();
    },
    same: (x, t, t0) => {
      const a = eo(k(t, t0 + 0.15, t0 + 0.5)); if (a <= 0) return;
      x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(233,228,210,0.50)'; x.font = font(700, 20); x.letterSpacing = '7px';
      x.fillText('DOWN  03:00', W * 0.30, H * 0.30); x.fillText('UP  04:00', W * 0.70, H * 0.30);
      x.fillStyle = C.clay; x.font = font(900, 88); x.letterSpacing = '1px';
      x.fillText('14.2 kg', W * 0.30, H * 0.42); x.fillText('14.2 kg', W * 0.70, H * 0.42);
      x.fillStyle = C.amber; x.font = font(700, 44);
      x.fillText('=', W * 0.50, H * 0.42);
      x.strokeStyle = 'rgba(233,228,210,0.18)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(W * 0.12, H * 0.52); x.lineTo(W * 0.88, H * 0.52); x.stroke();
      x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(600, 20); x.letterSpacing = '4px';
      x.fillText('SAME WHEELS  ·  SAME HANDLE  ·  SAME BIN', W / 2, H * 0.59);
      x.restore();
    },
    sixone: (x, t, t0) => counter(x, t, t0 + 0.2, t0 + 3.2, 14.2, 61.8, { decimals: 1, suffix: 'KG', caption: 'THE CART, ELEVEN NIGHTS LATER', cx: W / 2, cy: H * 0.46, size: 190 }),
    nights: (x, t, t0) => nightGrid(x, t, t0 + 0.15, k(t, t0 + 0.3, t0 + 4.2), { nights: 11, each: 12 }),
    cart: (x, t, t0) => cartDiagram(x, t, t0 + 0.10, k(t, t0 + 0.2, t0 + 4.0)),
    taken: (x, t, t0) => dotGrid(x, t, t0 + 0.15, eio(k(t, t0 + 0.3, t0 + 3.4)), { cols: 44, rows: 9, total: 4000, label: 'BOXES TAKEN  ·  NIGHT ELEVEN' }),
    round: (x, t, t0) => bars(x, t, t0 + 0.15, [
      { k: 'NIGHT 01', v: 11, vText: '11 min' },
      { k: 'NIGHT 04', v: 16, vText: '16 min' },
      { k: 'NIGHT 11', v: 21, vText: '21 min' },
    ], { max: 22, y: H * 0.36, w: 840, gap: 92 }),
    alarm: (x, t, t0) => dataCard(x, t, t0 + 0.2, {
      title: 'ALARM LOG  ·  FEBRUARY', id: 'NO ENTRIES', w: 860, cy: H * 0.44,
      rows: [['LOCK', 'INTACT'], ['CUT STEEL', 'NONE'], ['TIME LOCK', 'CYCLED'], ['ALARM', 'NONE']],
    }),
    cctv: (x, t, t0) => {
      const a = eo(k(t, t0 + 0.2, t0 + 0.6)); if (a <= 0) return;
      x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(233,228,210,0.50)'; x.font = font(700, 20); x.letterSpacing = '8px';
      x.fillText('CAMERA  ·  VAULT CORRIDOR', W / 2, H * 0.29);
      x.fillStyle = C.clay; x.font = font(900, 112); x.letterSpacing = '2px';
      x.fillText('11:00', W / 2, H * 0.41);
      x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(600, 22); x.letterSpacing = '5px';
      x.fillText('EMPTY CORRIDOR', W / 2, H * 0.50);
      x.fillStyle = 'rgba(233,228,210,0.30)'; x.font = font(600, 20); x.letterSpacing = '4px';
      x.fillText('THEN ANOTHER  11:00  ·  EMPTY CORRIDOR', W / 2, H * 0.58);
      x.restore();
    },
    ledger: (x, t, t0) => ledger(x, t, t0 + 0.15, eio(k(t, t0 + 0.3, t0 + 3.2)), {
      leftTitle: 'THE COUNT', rightTitle: 'THE WEIGHT',
      left: ['6 CARTS', '6 CARTS', '6 CARTS', '6 CARTS', '6 CARTS', '6 CARTS'],
      right: ['14.2 kg', '14.2 kg', '14.2 kg', '14.2 kg', '14.2 kg', '14.2 kg'],
    }),
    carts: (x, t, t0) => dotGrid(x, t, t0 + 0.15, eio(k(t, t0 + 0.3, t0 + 2.8)), { cols: 30, rows: 7, label: 'ELEVEN WEEKS  ·  210 CARTS' }),
    chart: (x, t, t0) => weightChart(x, t, t0 + 0.15, k(t, t0 + 0.5, t0 + 4.0)),
    scale: (x, t, t0) => {
      const a = eo(k(t, t0 + 0.2, t0 + 0.6)); if (a <= 0) return;
      x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(233,228,210,0.50)'; x.font = font(700, 20); x.letterSpacing = '8px';
      x.fillText('THE SCALE', W / 2, H * 0.30);
      x.fillStyle = C.clay; x.font = font(900, 84); x.letterSpacing = '2px';
      x.fillText('14.2   →   61.8', W / 2, H * 0.42);
      x.fillStyle = C.amber; x.font = font(700, 30); x.letterSpacing = '6px';
      x.fillText('IT WAS NEVER WRONG', W / 2, H * 0.52);
      x.fillStyle = 'rgba(233,228,210,0.45)'; x.font = font(600, 20); x.letterSpacing = '4px';
      x.fillText('NOBODY HAD EVER READ IT', W / 2, H * 0.60);
      x.restore();
    },
    badge: (x, t, t0) => dataCard(x, t, t0 + 0.2, {
      title: 'PERSONNEL  ·  ACCESS BADGE', id: 'No. 004471', w: 880, cy: H * 0.44,
      rows: [['NAME', 'E. VOSS'], ['ISSUED', '03 · 2019'], ['STATUS', 'DEACTIVATED', '#B3352A'], ['DATE', '04 · 2021']],
      stamp: 'VOID',
    }),
    timer: (x, t, t0) => {
      const a = eo(k(t, t0 + 0.2, t0 + 0.5)); if (a <= 0) return;
      const p = eio(k(t, t0 + 0.4, t0 + 3.4));
      const cx = W / 2, cy = H * 0.48, R = 280;
      x.save(); x.globalAlpha = a; x.lineCap = 'round';
      x.strokeStyle = 'rgba(233,228,210,0.12)'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
      x.strokeStyle = 'rgba(233,228,210,0.30)'; x.lineWidth = 3;
      x.beginPath(); x.arc(cx, cy, R - 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (11 / 22)); x.stroke();
      x.strokeStyle = C.amber; x.lineWidth = 8;
      x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (lerp(11, 22, p) / 22)); x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = C.clay; x.font = font(900, 160);
      x.fillText(String(Math.round(lerp(11, 22, p))), cx, cy + 4);
      x.fillStyle = 'rgba(233,228,210,0.60)'; x.font = font(700, 20); x.letterSpacing = '8px';
      x.fillText('MINUTES', cx, cy - 112);
      x.fillText('THE ROUND  ·  NOT ELEVEN', cx, cy + 116);
      x.restore();
    },
    allcounted: (x, t, t0) => dataCard(x, t, t0 + 0.2, {
      title: 'WHAT WAS COUNTED', id: '22 YEARS', w: 900, cy: H * 0.44,
      rows: [['CAMERAS', 'YES'], ['DOORS', 'YES'], ['KEYS', 'YES'], ['DRAWERS', 'YES'], ['KILOS', 'YES'], ['MINUTES', 'YES']],
    }),
  };

  // ── build ──────────────────────────────────────────────────────────────
  const S = [];
  PLAN.forEach(([id, at, kind, name], i) => {
    const a = start[i], b = i + 1 < start.length ? start[i + 1] : END;
    if (kind === 'still') {
      const [A, B] = CAM[id] ?? DEF;
      S.push({ id, note: `${name} · line ${at + 1}`, start: a, end: b, draw: (x, t, p) => {
        const c = cam(A, B, p);
        if (has(name)) still(name, c); else { x.fillStyle = '#0b0f16'; x.fillRect(0, 0, W, H); }
        const o = OVER[id]; if (o) o(x, t, c, s(at));
      } });
    } else {
      S.push({ id, note: `graphic · ${name} · line ${at + 1}`, start: a, end: b, draw: (x, t) => {
        dataPlate(x, t, a, {});
        const fn = GFX[name]; if (fn) fn(x, t, a);
      } });
    }
  });

  // the title card, after the last word
  const ts = T.dur + 0.8;
  S.push({ id: 'S63', note: 'title card', start: ts, end: END, draw: (x, t) => {
    x.fillStyle = '#080C14'; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(W / 2, H * 0.46, 60, W / 2, H * 0.5, W * 0.55);
    g.addColorStop(0, 'rgba(34,48,76,0.9)'); g.addColorStop(1, 'rgba(8,12,20,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    titleCard(x, t, ts, { kicker: 'A FICTIONAL ACCOUNT', title: 'THE CART', sub: 'TWELVE BOXES  ·  A MOP  ·  ELEVEN MINUTES' });
    noteLine(x, t, ts + 0.9, 'WRITTEN, VOICED AND ANIMATED IN CODE', W / 2, H * 0.82, { align: 'center', size: 15, alpha: 0.7 });
  } });

  // ── sound cues ─────────────────────────────────────────────────────────
  const T0 = (id) => { const x = S.find((v) => v.id === id); return x ? x.start : 0; };
  S.cues = [
    { t: 0.0, type: 'city', end: T0('S03') + 0.3 },
    { t: T0('S02'), type: 'pin', gain: 0.5 },
    { t: T0('S03'), type: 'room', end: T0('S11') },
    { t: T0('S04') + 0.2, type: 'paper' },
    { t: T0('S06'), type: 'street', end: T0('S07') + 0.4 },
    { t: T0('S08') + 0.2, type: 'steps', end: T0('S10') + 0.2 },
    { t: T0('S09'), type: 'cart', end: T0('S11') + 0.3 },
    { t: T0('S11'), type: 'hum', end: T0('S14') },
    { t: T0('S14') + 0.4, type: 'steps', end: T0('S16') + 0.2 },
    { t: T0('S16'), type: 'room', end: T0('S20') },
    { t: T0('S17'), type: 'clock', end: T0('S19') },
    { t: T0('S20'), type: 'paper' },
    { t: T0('S21'), type: 'cart', end: T0('S22') + 0.2 },
    { t: T0('S22'), type: 'paper' },
    { t: T0('S25'), type: 'cart', end: T0('S27') },
    { t: T0('S28') + 0.4, type: 'count', end: T0('S28') + 3.0 },
    { t: T0('S28') + 3.1, type: 'weight', gain: 1.1 },
    { t: T0('S29'), type: 'hum', end: T0('S32') },
    { t: T0('S34'), type: 'count', end: T0('S35') },
    { t: T0('S35'), type: 'clock', end: T0('S36') + 0.3 },
    { t: T0('S37'), type: 'room', end: T0('S46') },
    { t: T0('S39') + 0.3, type: 'paper' },
    { t: T0('S43') + 0.4, type: 'key' },
    { t: T0('S44'), type: 'pop', gain: 0.4 },
    { t: T0('S46'), type: 'paper' },
    { t: T0('S47'), type: 'count', end: T0('S48') },
    { t: T0('S51'), type: 'sting', gain: 0.5 },
    { t: T0('S51') + 0.9, type: 'stamp' },
    { t: T0('S53'), type: 'clock', end: T0('S54') + 0.3 },
    { t: T0('S54'), type: 'paper' },
    { t: T0('S55'), type: 'city', end: T0('S59') },
    { t: T0('S58'), type: 'sting', gain: 0.35 },
    { t: T0('S63'), type: 'end' },
    { t: T.dur + 0.4, type: 'stamp', gain: 0.5 },
  ];
  return S;
}
