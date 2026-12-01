// The shot list: one entry per cut, each draws itself from the narration clock.
// 17 shots over 29 sentences; captions are drawn word-synced from data/words.json.
import { W, H, C, T, s, w, we, clamp, lerp, k, eo, eio, sine, IMG, still, project, mixCam } from './main.js';
import { dateStamp, labelBox, redTag, mapLabel, pin, timeChip, sparks, streaks, dust, rr, font } from './gfx.js';

const cam = (A, B, p, ease = sine) => mixCam(A, B, ease(clamp(p)));

// ================= captions (word-synced, drawn from data/words.json) =================
const norm = (str) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
function buildCaptions() {
  const mc = document.createElement('canvas').getContext('2d');
  const PX = 36, LH = 50;
  mc.font = `700 ${PX}px Inter`; mc.letterSpacing = '2.5px';
  const toks = T.S.map((sn) => sn.text.split(/[ \n]+/).map(norm).filter(Boolean));
  let p = 0;
  return T.S.map((sn, i) => {
    const items = [];
    for (const tok of toks[i]) {
      let q = p; while (q < T.words.length && q - p < 9 && norm(T.words[q].w) !== tok) q++;
      if (q >= T.words.length || q - p >= 9) continue;
      items.push({ txt: T.words[q].w.toUpperCase(), t: T.words[q].s });
      p = q + 1;
    }
    // wrap into lines of <= W*0.62 px (greedy, in order — so words keep their own times)
    const sf = mc.measureText(' ').width, maxW = W * 0.62, lines = [[]];
    let xw = 0;
    for (const it of items) {
      const wpx = mc.measureText(it.txt).width + sf;
      if (xw > 0 && xw + wpx - sf > maxW) { lines.push([]); xw = 0; }
      it.dx = xw; it.wpx2 = wpx - sf; xw += wpx;
      lines[lines.length - 1].push(it);
    }
    const lw = lines.map((L) => L.reduce((a, b) => Math.max(a, b.dx + b.wpx2), 0));
    const firstT = items.length ? items[0].t : sn.start;
    const end = items.length ? sn.end : sn.start;
    return { items, lines, lw, firstT, end, endT: end + 0.5 };
  });
}
let CAPS = null;
const capAt = (t) => { CAPS = CAPS || buildCaptions(); let i = 0; for (let j = 1; j < CAPS.length; j++) if (CAPS[j].firstT <= t) i = j; return i; };
/** word-synced caption strip, bottom centre; each word pops on its spoken time */
function captions(x, t, ci) {
  if (ci == null) ci = capAt(t);
  const cc = CAPS[ci]; if (!cc || !cc.items.length) return;
  const A = 1 - k(t, cc.endT, cc.endT + 0.22); if (A <= 0) return;
  const PX = 36, LH = 50, padX = 22, padY = 11;
  const nL = cc.lines.length;
  const yBase = H - 46;                                // bottom line, baseline middle
  const yOf = (li) => yBase - (nL - 1 - li) * LH;
  for (let li = 0; li < nL; li++) {
    const L = cc.lines[li], lw = cc.lw[li];
    const aL0 = eo(k(t, L[0].t, L[0].t + 0.13)); if (aL0 <= 0) continue;   // the line exists from its first word
    x.save(); x.translate(W / 2, yOf(li)); x.globalAlpha = A;
    // scrim first, then text (never scrim over text)
    x.fillStyle = 'rgba(12,16,30,0.6)'; x.globalAlpha = A * 0.62 * aL0;
    rr(x, -lw / 2 - padX, -LH / 2 - padY + 2, lw + padX * 2, LH + padY * 2, 4); x.fill();
    x.globalAlpha = A;
    for (const it of L) {
      const a = eo(k(t, it.t, it.t + 0.13)); if (a <= 0) continue;
      x.globalAlpha = A * a;
      x.font = font(700, PX); x.letterSpacing = '2.5px';
      x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 5;
      x.fillStyle = '#F2ECDF'; x.textAlign = 'left'; x.textBaseline = 'middle';
      x.fillText(it.txt, -lw / 2 + it.dx, (1 - a) * 5);
      x.shadowBlur = 0;
    }
    x.restore();
  }
}

// ================= Antwerp map (parchment map; labels erased; district fill from map_mask) =================
let DIST = null;
function distLayer() {
  if (DIST) return DIST;
  const m = IMG.map, c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const x = c.getContext('2d');
  x.drawImage(IMG.map_mask, 0, 0);   // white = the district → use as alpha
  const id = x.getImageData(0, 0, c.width, c.height); for (let i = 0; i < id.data.length; i += 4) { id.data[i + 3] = id.data[i]; } x.putImageData(id, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.drawImage(m, 0, 0);
  return (DIST = c);
}
/** draw the map with zoom z centred on image point (cu,cv); returns a projector img→screen */
function drawMap(x, z, cu, cv, fill, fillT) {
  const m = IMG.map, IW = m.width, IH = m.height, sc = Math.max(W / IW, H / IH) * z;
  const hu = W / 2 / sc / IW, hv = H / 2 / sc / IH; cu = clamp(cu, hu, 1 - hu); cv = clamp(cv, hv, 1 - hv);
  const P = (u, v) => ({ x: W / 2 + (u - cu) * IW * sc, y: H / 2 + (v - cv) * IH * sc });
  const o = P(0, 0);
  x.drawImage(IMG.map_base, o.x, o.y, IW * sc, IH * sc);
  if (fill > 0) { // wipe the district in from the west, with a soft edge
    const L = distLayer(), a = P(0.26, 0), b = P(0.50, 0), edge = lerp(a.x - 40, b.x + 40, eo(fill));
    x.save(); x.beginPath(); x.rect(0, 0, edge, H); x.clip(); x.drawImage(L, o.x, o.y, IW * sc, IH * sc); x.restore();
    if (fill < 1) { x.save(); x.globalAlpha = 0.5 * (1 - fill); x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(edge - 60, 0, edge, 0); g.addColorStop(0, 'rgba(255,170,90,0)'); g.addColorStop(1, 'rgba(255,190,120,0.9)'); x.fillStyle = g; x.beginPath(); x.rect(edge - 60, 0, 60, H); x.clip(); x.drawImage(L, o.x, o.y, IW * sc, IH * sc); x.restore(); }
    if (fillT) { const pulse = Math.max(0, 1 - fillT) * 0.35; if (pulse > 0) { x.save(); x.globalAlpha = pulse; x.globalCompositeOperation = 'lighter'; x.drawImage(L, o.x, o.y, IW * sc, IH * sc); x.restore(); } }
  }
  return { P, sc };
}

// ================= shared graphic bits (no count helpers exist in gfx.js) =================
/** dark chip with a big number + small caps label, gold digits (Antique Gold = value / focus) */
function chipNum(x, t, t0, str, sub, cy, big = 104) {
  const a = eo(k(t, t0, t0 + 0.35)); if (a <= 0 || !str) return;
  const cx = W / 2;
  x.save(); x.globalAlpha = a; x.translate(cx, cy + (1 - a) * 14);
  x.font = font(900, big); x.letterSpacing = '1px'; const tw = x.measureText(str).width;
  x.font = font(700, 20); x.letterSpacing = '6px'; const sw = x.measureText(sub).width;
  const bw = Math.max(tw, sw) + 84, bh = big + 104;
  x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 40; x.shadowOffsetY = 10;
  x.fillStyle = 'rgba(16,18,28,0.8)'; rr(x, -bw / 2, -bh / 2, bw, bh, 4); x.fill();
  x.shadowColor = 'transparent'; x.shadowOffsetY = 0;
  x.strokeStyle = 'rgba(212,175,80,0.5)'; x.lineWidth = 1.5; rr(x, -bw / 2, -bh / 2, bw, bh, 4); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#D4AF50'; x.font = font(900, big); x.letterSpacing = '1px'; x.fillText(str, 0, -10);
  x.fillStyle = 'rgba(238,232,218,0.85)'; x.font = font(700, 20); x.letterSpacing = '6px'; x.fillText(sub, 0, big / 2 + 12);
  x.restore();
}
/** stack of ivory bars rising one by one (the ten layers) */
function tenBars(x, t, t0, n = 10) {
  const cx = W * 0.225, y0 = H * 0.30;
  for (let i = 0; i < n; i++) {
    const a = eo(k(t, t0 + i * 0.09, t0 + i * 0.09 + 0.25)); if (a <= 0) continue;
    x.save(); x.globalAlpha = a; x.fillStyle = '#E9E4D2';
    x.shadowColor = 'rgba(0,0,0,0.4)'; x.shadowBlur = 6;
    rr(x, cx - 90, y0 + i * 26, 180 * a, 12, 3); x.fill();
    x.restore();
  }
  const aL = eo(k(t, t0 + n * 0.09, t0 + n * 0.09 + 0.3));
  if (aL > 0) labelBox(x, t, t0 + n * 0.09, ['TEN LAYERS OF SECURITY'], cx + 130, y0 + n * 26 + 40, { size: 22 });
}
/** small red tag with sub-line, popping at (cx, cy) */
function tagAt(x, t, t0, title, sub, cx, cy) {
  const a = eo(k(t, t0 - 0.05, t0 + 0.3)); if (a <= 0) return;
  x.save(); x.translate(cx, cy + (1 - a) * 10); x.scale(0.94 + 0.06 * a, 0.94 + 0.06 * a);
  redTag(x, a, title, sub, 0, -27);
  x.restore();
}

// ================= the shots =================
export function buildShots() {
  const END = T.dur + 1.9;
  const cut = [0, s(1) - 0.12, s(2) - 0.12, s(4) - 0.12, s(6) - 0.12, s(7) - 0.15, s(8) - 0.12, s(10) - 0.15, s(12) - 0.12, s(13) - 0.15, s(16) - 0.12, s(18) - 0.15, s(21) - 0.12, s(22) - 0.12, s(24) - 0.15, s(26) - 0.12, s(27) - 0.12, END];
  const S = [];
  const add = (id, note, draw, extra = {}) => {
    const i = S.length;
    S.push({
      id, note, start: cut[i], end: cut[i + 1],
      draw(x, t, p, f) { draw(x, t, p, f); captions(x, t); },
      ...extra,
    });
  };

  // cue times up front
  const tFill = cut[1], tMile = w(1, 'mile');
  const tVault = w(2, 'vault'), tTen = w(3, 'Ten'), tHundred = w(3, 'hundred'), tSet = we(3, 'settings');
  const tCoffee = w(5, 'coffee'), tBox = w(6, 'box');
  const tLock = w(9, 'locksmith'), tAlarm = w(9, 'alarm'), tSpeedy = w(9, 'Speedy');
  const tSilence = w(13, 'silence'), tBeat = w(13, 'beat'), t23 = w(14, 'twenty-three'), tBoxes = we(14, 'boxes'), tNo = w(15, 'No');
  const tLoss = w(17, 'hundred'), tDollars = we(17, 'dollars');
  const tE19 = w(18, 'E'), tBag = w(19, 'bag'), tPriv = w(20, 'private');
  const tRemains = w(21, 'remains'), tCentre = w(21, 'Diamond');
  const tReceipt = w(23, 'receipt'), tSand = w(23, 'sandwich');
  const tArr = w(24, 'arrested');
  const tNever = w(26, 'never'), tPerfect = w(27, 'perfect');

  // S00 — the district + title
  add('open', 'aerial district + title', (x, t, p) => {
    const c = cam({ s: 1.12, d: 0.0, px: -0.010, cx: 0.5, cy: 0.46 }, { s: 1.2, d: 0.07, px: 0.012, cx: 0.5, cy: 0.46 }, p);
    still('01_district', c);
    const a = eo(k(t, 0.55, 1.15)), outT = 1 - k(t, cut[1] - 0.7, cut[1] - 0.25);
    if (a > 0 && outT > 0) {
      x.save(); x.globalAlpha = a * outT; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 24;
      x.fillStyle = '#EFE9DB'; x.font = font(400, 104, 'Playfair'); x.letterSpacing = '2px';
      x.fillText('ANTWERP', W / 2, H * 0.30);
      x.shadowBlur = 0; x.strokeStyle = '#D4AF50'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(W / 2 - 90 * a, H * 0.30 + 84); x.lineTo(W / 2 + 90 * a, H * 0.30 + 84); x.stroke();
      x.fillStyle = 'rgba(238,232,218,0.92)'; x.font = font(700, 25); x.letterSpacing = '7px';
      x.fillText('THE DIAMOND CAPITAL OF THE WORLD', W / 2, H * 0.30 + 126);
      x.restore();
    }
  });

  // S01 — the map: the district fills, one square mile
  add('map', 'map: district fill, one square mile', (x, t) => {
    const zo = eio(k(t, cut[1] + 0.25, cut[2]));
    const z = lerp(1.05, 2.35, zo), cu = lerp(0.5, 0.378, zo), cv = lerp(0.5, 0.516, zo);
    const { P } = drawMap(x, z, cu, cv, k(t, tFill - 0.02, tFill + 0.7), (t - tFill) / 0.8);
    const aP = P(0.5, 0.40);
    mapLabel(x, eo(k(t, cut[1] + 0.3, cut[1] + 0.7)) * clamp(1 - k(t, cut[1] + 1.5, cut[1] + 2.1), 0, 1), 'ANTWERP', aP.x, aP.y, Math.min(44, 30 * z / 1.2));
    const dP = P(0.385, 0.505);
    mapLabel(x, eo(k(t, tFill + 0.4, tFill + 0.85)), 'THE DIAMOND DISTRICT', dP.x, dP.y - 22, Math.min(34, 22 * z / 1.3));
    const mL = P(0.31, 0.442);
    labelBox(x, t, tMile - 0.05, ['ONE SQUARE MILE'], mL.x - 150, mL.y - 190, { size: 22, leader: [dP.x - (mL.x - 150), (dP.y - 22) - (mL.y - 190)] });
  }, { xin: 0.35 });

  // S02+S03 — beneath the tower: the vault, ten layers, the dial
  add('vault', 'vault door: ten layers + 100M dial', (x, t, p) => {
    const c = cam({ s: 1.1, cx: 0.5, cy: 0.48 }, { s: 1.24, d: 0.1, cx: 0.5, cy: 0.48 }, p);
    still('04_vault_wire', c);
    dust(x, t, W * 0.2, H * 0.2, W * 0.6, H * 0.5, 40, 3, 0.3);
    timeChip(x, eo(k(t, tVault - 0.05, tVault + 0.3)), 'IMPOSSIBLE TO ROB', 'THE VAULT BELOW THE OFFICE TOWER', W / 2, 54);
    tenBars(x, t, tTen + 0.05);
    const val = Math.round(100e6 * eo(k(t, tHundred - 0.05, tSet)) / 1e6) * 1e6;
    chipNum(x, t, tHundred - 0.1, val >= 1e6 ? val.toLocaleString('en-US') : '', 'POSSIBLE SETTINGS ON THE DIAL', H * 0.74, 92);
  }, { xin: 0.4 });

  // S04+S05 — the polite Italian upstairs
  add('arrival', 'Notarbartolo arrives upstairs', (x, t, p) => {
    const c = cam({ s: 1.12, px: -0.012, cx: 0.55, cy: 0.45 }, { s: 1.2, d: 0.08, px: 0.012, cx: 0.55, cy: 0.45 }, p);
    still('02_arrival', c);
    dateStamp(x, t, w(4, 'Two') - 0.1, 'TWO YEARS EARLIER', 'ANTWERP  ·  THE DIAMOND DISTRICT', { y: H - 176 });
    const np = project('02_arrival', c, 0.447, 0.355), L = { x: W * 0.24, y: H * 0.2 };
    labelBox(x, t, w(4, 'Notarbartolo') - 0.1, ['LEONARDO NOTARBARTOLO'], L.x, L.y, { size: 24, leader: [np.x - L.x, np.y - L.y] });
    labelBox(x, t, tCoffee + 0.05, ['BROUGHT THE STAFF COFFEE'], W * 0.76, H * 0.62, { size: 21 });
  });

  // S06 — the office upstairs / the box below
  add('office', 'the office + safe deposit box', (x, t, p) => {
    const c = cam({ s: 1.15, cy: 0.5 }, { s: 1.24, d: 0.07, cy: 0.5 }, p);
    still('03_office', c);
    const bp = project('03_office', c, 0.82, 0.42), L = { x: W * 0.42, y: H * 0.28 };
    labelBox(x, t, tBox - 0.1, ['A SAFE DEPOSIT BOX', 'IN THE VAULT BELOW'], L.x, L.y, { size: 23, leader: [bp.x - L.x, bp.y - L.y] });
  }, { xin: 0.35 });

  // S07 — eighteen months + the hidden camera
  add('camera', 'hidden camera, 18 months', (x, t, p) => {
    const c = cam({ s: 1.1, cy: 0.48 }, { s: 1.18, d: 0.05, cy: 0.48 }, p);
    still('05_hidden_camera', c);
    timeChip(x, eo(k(t, w(7, 'eighteen') - 0.05, w(7, 'eighteen') + 0.3)), '18 MONTHS', 'HE STUDIED THE VAULT', W / 2, 54);
    const a = eo(k(t, w(7, 'camera') - 0.05, w(7, 'camera') + 0.25)), blink = (Math.floor(t * 2.4) % 2) === 0 ? 1 : 0.25;
    if (a > 0) {
      x.save(); x.globalAlpha = a; x.strokeStyle = 'rgba(238,232,218,0.9)'; x.lineWidth = 3;
      const g = 42, cx0 = W * 0.335, cy0 = H * 0.20, w0 = W * 0.33, h0 = H * 0.58;
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const px = cx0 + (sx > 0 ? 0 : w0), py = cy0 + (sy > 0 ? 0 : h0);
        x.beginPath(); x.moveTo(px + sx * g, py); x.lineTo(px, py); x.lineTo(px, py + sy * g); x.stroke();
      }
      x.fillStyle = '#C4372B'; x.beginPath(); x.arc(cx0 + 26, cy0 + 32, 8, 0, 7); x.fill();
      x.globalAlpha = a * blink; x.fillStyle = '#fff'; x.font = font(700, 20); x.letterSpacing = '4px'; x.textBaseline = 'middle'; x.textAlign = 'left';
      x.fillText('REC', cx0 + 44, cy0 + 33);
      x.restore();
    }
  }, { xin: 0.3 });

  // S08+S09 — the crew
  add('crew', 'the School of Turin', (x, t, p) => {
    const c = cam({ s: 1.12, cx: 0.5, cy: 0.44 }, { s: 1.2, d: 0.06, cy: 0.44 }, p);
    still('06_crew', c);
    labelBox(x, t, w(8, 'School') - 0.05, ['THE SCHOOL OF TURIN'], W / 2, H * 0.16, { size: 26 });
    tagAt(x, t, tLock, 'LOCKSMITH', 'BEAT THE DOOR', W * 0.26, H * 0.72);
    tagAt(x, t, tAlarm, 'ALARM EXPERT', 'SILENCE THE TRIPS', W * 0.5, H * 0.72);
    tagAt(x, t, tSpeedy, 'SPEEDY', 'THE FAST MOVER', W * 0.74, H * 0.72);
  }, { xin: 0.3 });

  // S10+S11 — the weekend
  add('weekend', 'the weekend, streets empty', (x, t, p) => {
    const c = cam({ s: 1.14, cx: 0.5, cy: 0.48 }, { s: 1.22, d: 0.07, cx: 0.5, cy: 0.48 }, p);
    still('07_weekend', c);
    dateStamp(x, t, w(10, 'February') - 0.15, 'FEBRUARY 15, 2003', 'THE WEEKEND THE DISTRICT CLOSED', { y: H - 176 });
    labelBox(x, t, w(11, 'empty') - 0.1, ['STREETS EMPTY', 'EVERY DOOR SHUT'], W / 2, H * 0.62, { size: 23 });
  }, { xin: 0.3 });

  // S12 — the sensors
  add('sensors', 'heat + magnetic sensors', (x, t, p) => {
    const c = cam({ s: 1.1, cy: 0.46 }, { s: 1.2, d: 0.05, cy: 0.46 }, p);
    still('08_sensors', c);
    const h = project('08_sensors', c, 0.36, 0.4), L1 = { x: W * 0.23, y: H * 0.22 };
    labelBox(x, t, w(12, 'Hairspray') + 0.05, ['HEAT SENSOR → HAIRSPRAY'], L1.x, L1.y, { size: 21, leader: [h.x - L1.x, h.y - L1.y] });
    const g = project('08_sensors', c, 0.62, 0.58), L2 = { x: W * 0.76, y: H * 0.74 };
    labelBox(x, t, w(12, 'Tape') + 0.05, ['MAGNETIC SENSOR → TAPE'], L2.x, L2.y, { size: 21, leader: [g.x - L2.x, g.y - L2.y] });
  });

  // S13+S14+S15 — the vault work, 123 boxes, no alarm
  add('boxes', 'beating the defenses, 123 of 160', (x, t, p) => {
    const c = cam({ s: 1.12, cx: 0.48, cy: 0.42 }, { s: 1.24, d: 0.1, cx: 0.48, cy: 0.46 }, p);
    c.bright = 1 + 0.04 * Math.sin(t * 31) * Math.sin(t * 11.7);
    still('09_boxes', c);
    dust(x, t, W * 0.15, H * 0.15, W * 0.6, H * 0.5, 50, 6, 0.35);
    const sp = project('09_boxes', c, 0.115, 0.4);
    if (t > tBeat - 0.05) sparks(x, t - tBeat + 0.05, sp.x, sp.y, 2.3, 3.15, 200, 7, 0.9);
    timeChip(x, eo(k(t, tSilence - 0.05, tSilence + 0.3)), 'IN COMPLETE SILENCE', 'THE DEFENSES FALL ONE BY ONE', W / 2, 54);
    const n123 = Math.floor(123 * eo(k(t, t23 - 0.05, tBoxes)));
    if (n123 >= 1) chipNum(x, t, t23 - 0.1, String(n123), 'OF 160 BOXES EMPTIED', H * 0.7, 108);
    labelBox(x, t, tNo + 0.05, ['NO SHOTS · NO ALARM · NOTHING'], W / 2, H * 0.2, { size: 25 });
  }, { xin: 0.3 });

  // S16+S17 — Monday morning + the $100M loss
  add('discovery', 'Monday + the $100M loss', (x, t, p) => {
    const c = cam({ s: 1.1, cy: 0.46 }, { s: 1.18, d: 0.06, cy: 0.46 }, p);
    still('10_discovery', c);
    dateStamp(x, t, cut[10] + 0.35, 'MONDAY FEB 17', '2003  ·  THE TRADERS RETURN', { y: H - 176 });
    labelBox(x, t, w(16, 'movie') + 0.05, ['A SCENE LIKE A MOVIE SET'], W / 2, H * 0.18, { size: 24 });
    const val = Math.round(100e6 * eo(k(t, tLoss - 0.05, tDollars + 0.1)) / 2.5e5) * 2.5e5;
    chipNum(x, t, tLoss - 0.15, val >= 2.5e5 ? '$' + val.toLocaleString('en-US') : '', 'THE LOSS IN DIAMONDS', H * 0.66, 104);
  }, { xin: 0.35 });

  // S18+S19+S20 — E19, the bag, the private land
  add('dump', 'E19 motorway: one bag of trash', (x, t, p) => {
    const c = cam({ s: 1.14, cx: 0.5, cy: 0.52 }, { s: 1.22, d: 0.08, cx: 0.5, cy: 0.52 }, p);
    still('11_dump', c);
    streaks(x, t, 0, H * 0.62, W, H * 0.16, 1, 14, 3, 0.1);
    dateStamp(x, t, tE19 - 0.15, 'E19 MOTORWAY', 'ON THE WAY OUT OF ANTWERP', { y: H - 176 });
    const bp = project('11_dump', c, 0.285, 0.665);
    pin(x, t, tBag - 0.05, bp.x, bp.y);
    labelBox(x, t, tBag + 0.05, ['ONE BAG OF TRASH'], bp.x, bp.y - 78, { size: 23 });
    labelBox(x, t, tPriv + 0.05, ['PRIVATE LAND', 'THE OWNER WAS TIRED OF THE TRASH'], W * 0.26, H * 0.24, { size: 21 });
  }, { xin: 0.4 });

  // S21 — inside the bag
  add('landowner', 'envelopes from the Diamond Centre', (x, t, p) => {
    const c = cam({ s: 1.1, cy: 0.46 }, { s: 1.2, d: 0.08, cy: 0.46 }, p);
    still('12_landowner', c);
    labelBox(x, t, w(21, 'Inside') + 0.05, ['INSIDE THE BAG'], W / 2, H * 0.18, { size: 25 });
    const ep = project('12_landowner', c, 0.55, 0.6), L = { x: W * 0.24, y: H * 0.3 };
    labelBox(x, t, tRemains - 0.05, ['THE REMAINS OF THE HEIST'], L.x, L.y, { size: 22, leader: [ep.x - L.x, ep.y - L.y] });
    redTag(x, eo(k(t, tCentre - 0.05, tCentre + 0.3)), 'FROM THE DIAMOND CENTRE', 'EVIDENCE IN THE TRASH', W / 2, H * 0.15);
  }, { xin: 0.3 });

  // S22+S23 — the swarm + the receipt + the sandwich
  add('swarm', 'police in the woods, the evidence', (x, t, p) => {
    const c = cam({ s: 1.1, cy: 0.44 }, { s: 1.2, d: 0.06, cy: 0.44 }, p);
    still('13_swarm', c);
    tagAt(x, t, w(22, 'hours'), 'WITHIN HOURS', 'THE FOREST SEARCH BEGINS', W / 2, H * 0.14 + 14);
    const rp = project('13_swarm', c, 0.472, 0.615);
    pin(x, t, tReceipt - 0.05, rp.x, rp.y);
    labelBox(x, t, tReceipt - 0.05, ['A RECEIPT', "IN NOTARBARTOLO'S NAME"], rp.x + 40, rp.y + 120, { size: 22 });
    tagAt(x, t, tSand, 'A HALF-EATEN SANDWICH', 'REPORTEDLY', W * 0.74, H * 0.68);
  }, { xin: 0.3 });

  // S24+S25 — the arrests + the sentences
  add('arrest', 'the thief caught, the sentences', (x, t, p) => {
    const c = cam({ s: 1.15, cx: 0.46, cy: 0.44 }, { s: 1.24, d: 0.1, cx: 0.46, cy: 0.44 }, p);
    still('14_arrest', c);
    dateStamp(x, t, tArr - 0.2, 'ARRESTED', 'THE MASTER THIEF', { y: H - 176 });
    tagAt(x, t, w(25, 'five'), 'THREE OF HIS CREW', 'FIVE YEARS EACH', W * 0.27, H * 0.6);
    tagAt(x, t, w(25, 'ten'), 'NOTARBARTOLO', 'TEN YEARS', W * 0.73, H * 0.6);
  }, { xin: 0.25 });

  // S26 — never found
  add('empty_vault', 'the diamonds, never found', (x, t, p) => {
    const c = cam({ s: 1.28, d: 0.12 }, { s: 1.14, d: 0.02 }, Math.min(1, p * 1.15));
    still('15_empty_vault', c);
    const a = project('15_empty_vault', c, 0.35, 0.1), b = project('15_empty_vault', c, 0.72, 0.85);
    dust(x, t, a.x, a.y, b.x - a.x, b.y - a.y, 70, 4, 0.45);
    labelBox(x, t, tNever - 0.1, ['NEVER FOUND'], W / 2, H * 0.2, { size: 30 });
  }, { xin: 0.3 });

  // S27+S28 — the perfect crime card
  add('aerial', 'the perfect crime card', (x, t, p) => {
    const c = cam({ s: 1.1, cy: 0.48 }, { s: 1.19, d: 0.06, cy: 0.48 }, p);
    c.glow = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.6));
    still('16_aerial', c);
    const a = eo(k(t, tPerfect - 0.35, tPerfect + 0.35)), outT = 1 - k(t, END - 1.5, END - 0.7);
    if (a > 0 && outT > 0) {
      x.save(); x.globalAlpha = a * outT; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 24;
      x.fillStyle = '#EFE9DB'; x.font = font(400, 92, 'Playfair'); x.letterSpacing = '2px';
      x.fillText('THE PERFECT CRIME', W / 2, H * 0.3);
      x.shadowBlur = 0; x.strokeStyle = '#D4AF50'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(W / 2 - 80 * a, H * 0.3 + 74); x.lineTo(W / 2 + 80 * a, H * 0.3 + 74); x.stroke();
      x.fillStyle = 'rgba(238,232,218,0.92)'; x.font = font(700, 24); x.letterSpacing = '6px';
      x.fillText('TWO YEARS OF PLANNING  ·  UNDONE BY A BAG OF GARBAGE', W / 2, H * 0.3 + 116);
      x.restore();
    }
  }, { xin: 0.45 });

  // sound cues for tools/mix.py (smash / count / scooters / paper / sting / end are required).
  // the musical arc the mixer interpolates needs: smash < count+2 < scooters < scooters+3.5
  //   < paper < sting-0.2 < sting+1 < end < DUR — all satisfied by the times below.
  S.cues = [
    { t: 0, type: 'city', end: cut[1] + 0.4 },
    { t: cut[1] - 0.3, type: 'whoosh', gain: 0.8 },
    { t: tFill + 0.05, type: 'fill' },
    { t: tBeat - 0.15, type: 'smash' },                               // the vault's defenses start falling
    { t: cut[3] + 0.05, type: 'room', end: cut[5] },                  // office interior
    { t: cut[5] + 0.05, type: 'clock', end: cut[7] - 0.2 },           // the 18 quiet months
    { t: cut[7] + 0.1, type: 'street', end: cut[9] - 0.25 },          // empty weekend streets
    { t: tBeat - 0.1, type: 'grinder', end: w(13, 'one') + 0.4 },     // work on the defenses
    { t: tSilence - 0.05, type: 'hum', end: cut[10] },                // hours of silent work
    { t: tLock, type: 'pop', gain: 0.7 }, { t: tAlarm, type: 'pop', gain: 0.7 }, { t: tSpeedy, type: 'pop', gain: 0.7 },
    { t: tBoxes - 0.05, type: 'clink' },
    { t: tLoss - 0.05, type: 'count', end: tDollars + 0.35 },         // the $100M count-up
    { t: cut[11] - 0.3, type: 'whoosh', gain: 0.7 },
    { t: s(18) + 0.1, type: 'scooters', end: s(19) + 0.3 },           // the crew away down the E19
    { t: tBag - 0.05, type: 'pin' },
    { t: tRemains - 0.08, type: 'paper' },                            // the envelopes out of the bag
    { t: cut[12] + 0.1, type: 'hum', end: tArr - 0.4 },               // the forest search
    { t: tReceipt - 0.05, type: 'pin' },
    { t: tArr - 0.05, type: 'sting' },                                // the arrest
    { t: w(25, 'five'), type: 'pop', gain: 0.7 }, { t: w(25, 'ten') - 0.05, type: 'pop', gain: 0.7 },
    { t: cut[15] + 0.1, type: 'end' },                                // never found → the close
    { t: cut[16] - 0.35, type: 'whoosh', gain: 0.6 },
  ];
  return S;
}
