// THE CART — data-graphic components for the six-minute cut.
// Every one of these is a pure-code "shot": no still behind it, navy plate + drawings.
import { W, H, C, lerp, k, eo, eio } from './main.js';
import { rr, font } from './gfx.js';
import { frameMarks } from './gfx-captions.js';

/** the navy plate every graphic shot sits on */
export function dataPlate(x, t, t0, opt = {}) {
  const g = x.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H * 0.5, W * 0.72);
  g.addColorStop(0, opt.hot ?? '#22304C'); g.addColorStop(1, '#080C14');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  frameMarks(x, eo(k(t, t0, t0 + 0.5)));
}

/* ── 1 · the 24-hour ring: one gold crop of eleven minutes in every hour ─── */
export function hourRing(x, t, t0, p, opt = {}) {
  const cx = opt.cx ?? W / 2, cy = opt.cy ?? H * 0.50, R = opt.r ?? 300;
  const a = eo(k(t, t0, t0 + 0.35)); if (a <= 0) return;
  x.save(); x.globalAlpha = a;
  x.strokeStyle = 'rgba(233,228,210,0.16)'; x.lineWidth = 2;
  x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
  for (let h = 0; h < 24; h++) {
    const a0 = -Math.PI / 2 + (h / 24) * Math.PI * 2;
    const a1 = a0 + (11 / 60) * (Math.PI * 2 / 24);
    const on = h / 24 <= p;
    x.strokeStyle = on ? C.amber : 'rgba(233,228,210,0.28)';
    x.lineWidth = on ? 22 : 11;
    x.beginPath(); x.arc(cx, cy, R, a0 + 0.008, a1); x.stroke();
    // hour tick
    const tx = cx + Math.cos(a0) * (R + 26), ty = cy + Math.sin(a0) * (R + 26);
    x.fillStyle = 'rgba(233,228,210,0.45)'; x.font = font(600, 15); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (h % 2 === 0) x.fillText(String(h).padStart(2, '0'), tx, ty);
  }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = C.clay; x.font = font(900, opt.size ?? 150); x.letterSpacing = '2px';
  x.fillText(String(opt.big ?? 11), cx, cy - 8);
  x.fillStyle = 'rgba(233,228,210,0.62)'; x.font = font(700, 20); x.letterSpacing = '7px';
  x.fillText(opt.caption ?? 'MINUTES  ·  EVERY HOUR', cx, cy + 88);
  x.restore();
}

/* ── 2 · the vault level plan ───────────────────────────────────────────── */
export function vaultPlan(x, t, t0, p, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.35)); if (a <= 0) return;
  const X = 300, Y = 250, BW = 1320, BH = 560;
  x.save(); x.globalAlpha = a;
  x.strokeStyle = 'rgba(233,228,210,0.32)'; x.lineWidth = 3;
  x.strokeRect(X, Y, BW, BH);
  // nine rows of boxes
  const rows = 9, rh = (BH - 200) / rows;
  for (let r = 0; r < rows; r++) {
    const y = Y + 40 + r * rh;
    const grow = eo(k(t, t0 + 0.1 + r * 0.05, t0 + 0.5 + r * 0.05));
    x.strokeStyle = 'rgba(233,228,210,0.20)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(X + 40, y); x.lineTo(X + 40 + (BW - 80) * grow, y); x.stroke();
    x.fillStyle = 'rgba(233,228,210,0.30)'; x.font = font(600, 14); x.textAlign = 'left'; x.textBaseline = 'middle';
    if (grow > 0.9) x.fillText(`ROW ${r + 1}`, X + 48, y - 12);
  }
  // the corridor
  const cy = Y + BH - 96;
  x.fillStyle = 'rgba(233,228,210,0.05)'; x.fillRect(X + 40, cy - 34, BW - 80, 68);
  x.strokeStyle = 'rgba(233,228,210,0.22)'; x.lineWidth = 1.5; x.strokeRect(X + 40, cy - 34, BW - 80, 68);
  // stair (left) and door (right)
  x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(700, 17); x.letterSpacing = '4px'; x.textAlign = 'left';
  x.fillText('STAIR', X + 14, cy - 56);
  x.textAlign = 'right'; x.fillText('VAULT DOOR', X + BW - 14, cy - 56);
  x.fillStyle = C.amber; x.beginPath(); x.arc(X + BW - 40, cy, 11, 0, 7); x.fill();
  // the route: stair → along the corridor → door
  const ax = X + 70, bx = X + BW - 40;
  const q = eio(p);
  if (q > 0) {
    const mid = lerp(ax, bx, q);
    x.strokeStyle = C.amber; x.lineWidth = 3; x.setLineDash([12, 10]); x.lineDashOffset = -(t - t0) * 40;
    x.beginPath(); x.moveTo(ax, cy); x.lineTo(mid, cy); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(mid, cy, 7, 0, 7); x.fill();
  }
  x.fillStyle = 'rgba(233,228,210,0.5)'; x.font = font(600, 16); x.letterSpacing = '3px'; x.textAlign = 'left';
  x.fillText(opt.caption ?? 'VAULT LEVEL  −2', X, Y - 22);
  x.restore();
}

/* ── 3 · horizontal bars (floors going dark, the round growing) ─────────── */
export function bars(x, t, t0, items, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.3)); if (a <= 0) return;
  const cx = opt.cx ?? W / 2, top = opt.y ?? H * 0.38, bw = opt.w ?? 900, max = opt.max ?? Math.max(...items.map((i) => i.v));
  x.save(); x.globalAlpha = a;
  items.forEach((it, i) => {
    const y = top + i * (opt.gap ?? 78);
    const grow = eo(k(t, t0 + 0.12 + i * (opt.stagger ?? 0.22), t0 + 0.55 + i * (opt.stagger ?? 0.22)));
    x.textAlign = 'right'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(233,228,210,0.60)'; x.font = font(700, 20); x.letterSpacing = '3px';
    x.fillText(it.k, cx - bw / 2 - 24, y);
    x.fillStyle = 'rgba(233,228,210,0.10)'; x.fillRect(cx - bw / 2, y - 16, bw, 32);
    x.fillStyle = it.c ?? C.amber; x.fillRect(cx - bw / 2, y - 16, (bw * (it.v / max)) * grow, 32);
    x.textAlign = 'left'; x.fillStyle = C.clay; x.font = font(900, 26); x.letterSpacing = '1px';
    x.fillText(it.vText ?? String(it.v), cx - bw / 2 + (bw * (it.v / max)) * grow + 18, y);
  });
  x.restore();
}

/* ── 4 · the weight chart: a flat line, then the spike ─────────────────── */
export function weightChart(x, t, t0, p, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.3)); if (a <= 0) return;
  const X = 300, Y = H * 0.66, BW = W - 600, BH = 300;
  const base = 14.2, top = 70;
  const vy = (v) => Y - (v / top) * BH;
  x.save(); x.globalAlpha = a;
  // axes
  x.strokeStyle = 'rgba(233,228,210,0.18)'; x.lineWidth = 1.5;
  x.beginPath(); x.moveTo(X, Y); x.lineTo(X + BW, Y); x.moveTo(X, Y); x.lineTo(X, Y - BH); x.stroke();
  for (const v of [0, 20, 40, 60]) {
    const y = vy(v); x.strokeStyle = 'rgba(233,228,210,0.10)';
    x.beginPath(); x.moveTo(X, y); x.lineTo(X + BW, y); x.stroke();
    x.fillStyle = 'rgba(233,228,210,0.40)'; x.font = font(600, 15); x.textAlign = 'right'; x.textBaseline = 'middle';
    x.fillText(v ? `${v} kg` : '0', X - 14, y);
  }
  // the flat run, then the spike at the last point
  const n = 11, q = eio(p);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const v = i < n ? base : lerp(base, 61.8, Math.min(1, q * 1.15));
    pts.push([X + (i / n) * BW, vy(v)]);
  }
  x.strokeStyle = C.clay; x.lineWidth = 3; x.lineJoin = 'round';
  x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
  // the last point
  const [lx, ly] = pts[pts.length - 1];
  x.fillStyle = C.amber; x.beginPath(); x.arc(lx, ly, 10, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(lx, ly, 4, 0, 7); x.fill();
  if (q > 0.15) {
    x.fillStyle = C.amber; x.font = font(900, 46); x.textAlign = 'right'; x.textBaseline = 'bottom';
    x.fillText('61.8', lx - 24, ly - 12);
  }
  // the flat label
  x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(700, 18); x.letterSpacing = '4px'; x.textAlign = 'left';
  x.fillText(opt.label ?? '210 CARTS  ·  ONE NUMBER EACH', X, Y - BH - 24);
  x.restore();
}

/* ── 5 · dot grid: 4,000 boxes, or 210 carts ───────────────────────────── */
export function dotGrid(x, t, t0, p, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.3)); if (a <= 0) return;
  const cols = opt.cols ?? 40, rows = opt.rows ?? 20, total = cols * rows;
  const shownMax = opt.total ?? total;            // the number on screen (dots can be symbolic)
  const X = opt.x ?? 300, Y = opt.y ?? H * 0.30, BW = opt.w ?? W - 600, BH = opt.h ?? 340;
  const dx = BW / cols, dy = BH / rows, r = Math.min(dx, dy) * 0.30;
  const shown = Math.floor(total * eio(p));
  x.save(); x.globalAlpha = a;
  for (let i = 0; i < total; i++) {
    const cxi = X + (i % cols) * dx + dx / 2, cyi = Y + Math.floor(i / cols) * dy + dy / 2;
    x.fillStyle = i < shown ? (opt.hot && i >= total - opt.hot ? C.amber : 'rgba(233,228,210,0.55)') : 'rgba(233,228,210,0.10)';
    x.beginPath(); x.arc(cxi, cyi, r, 0, 7); x.fill();
  }
  x.fillStyle = C.clay; x.font = font(900, 64); x.textAlign = 'right'; x.textBaseline = 'alphabetic';
  x.letterSpacing = '1px';
  x.fillText(Math.round(shownMax * eio(p)).toLocaleString('en-US'), X + BW, Y - 30);
  x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(700, 18); x.textAlign = 'left'; x.letterSpacing = '5px';
  x.fillText(opt.label ?? 'DEPOSIT BOXES', X, Y - 44);
  x.restore();
}

/* ── 6 · the cart in section: 12 boxes, liner, mop ─────────────────────── */
export function cartDiagram(x, t, t0, p, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.3)); if (a <= 0) return;
  const cw = 520, ch = 360, cx = W / 2 - 250, cy = H * 0.50;
  x.save(); x.globalAlpha = a;
  x.strokeStyle = 'rgba(233,228,210,0.55)'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + cw, cy); x.lineTo(cx + cw, cy + ch); x.lineTo(cx, cy + ch); x.stroke();
  // wheels + handle
  x.fillStyle = 'rgba(233,228,210,0.45)';
  for (const wx of [cx + 40, cx + cw - 40]) { x.beginPath(); x.arc(wx, cy + ch + 22, 16, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(233,228,210,0.45)'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(cx + cw, cy + 10); x.lineTo(cx + cw + 54, cy - 96); x.stroke();
  // the liner
  const ln = eo(k(t, t0 + 0.2, t0 + 0.6));
  x.strokeStyle = C.amber; x.lineWidth = 2; x.setLineDash([sense() * 8, 6]);
  x.beginPath(); x.moveTo(cx + 16, cy + 16); x.lineTo(cx + 16, cy + ch - 16); x.lineTo(cx + cw - 16, cy + ch - 16); x.lineTo(cx + cw - 16, cy + 16); x.stroke(); x.setLineDash([]);
  // twelve boxes, three layers of four
  const bw = (cw - 60) / 4, bh = 58;
  for (let i = 0; i < 12; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    const ta = t0 + 0.45 + i * 0.10;
    const g = eo(k(t, ta, ta + 0.28));
    if (g <= 0) continue;
    const bx = cx + 30 + col * bw, by = cy + ch - 28 - (row + 1) * (bh + 6);
    x.globalAlpha = a * g;
    x.fillStyle = 'rgba(233,228,210,0.14)'; x.fillRect(bx, by, bw - 8, bh);
    x.strokeStyle = 'rgba(233,228,210,0.6)'; x.lineWidth = 1.5; x.strokeRect(bx, by, bw - 8, bh);
  }
  x.globalAlpha = a;
  // mop on top
  const mg = eo(k(t, t0 + 1.6, t0 + 2.0));
  if (mg > 0) {
    x.globalAlpha = a * mg;
    x.strokeStyle = C.clay; x.lineWidth = 6; x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx + 70, cy - 16); x.lineTo(cx + cw - 70, cy - 22); x.stroke();
    x.fillStyle = 'rgba(233,228,210,0.85)';
    x.beginPath(); x.ellipse(cx + 62, cy - 15, 26, 11, 0.02, 0, 7); x.fill();
    x.fillStyle = C.amber;
    x.beginPath(); x.ellipse(cx + 62, cy - 15, 9, 4, 0.02, 0, 7); x.fill();
  }
  x.globalAlpha = a;
  x.fillStyle = 'rgba(233,228,210,0.62)'; x.font = font(700, 17); x.letterSpacing = '4px'; x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillText('MOP', cx + cw + 44, cy - 20);
  x.fillText('LINER', cx + cw + 44, cy + 40);
  x.fillText('12 BOXES', cx + cw + 44, cy + 150);
  x.restore();
  function sense() { return p > 0.5 ? 1 : 1; }
}

/* ── 7 · the eleven-night grid: 11 cells, 12 ticks each ────────────────── */
export function nightGrid(x, t, t0, p, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.3)); if (a <= 0) return;
  const n = opt.nights ?? 11, each = opt.each ?? 12;
  const X = 240, Y = H * 0.31, BW = W - 480, BH = 330;
  const cw = BW / n;
  x.save(); x.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    const g = eo(k(t, t0 + 0.12 + i * 0.16, t0 + 0.45 + i * 0.16));
    if (g <= 0) continue;
    const cxi = X + i * cw;
    x.strokeStyle = 'rgba(233,228,210,0.30)'; x.lineWidth = 1.5;
    x.strokeRect(cxi + 8, Y, cw - 16, BH);
    const fill = Math.floor(each * g);
    for (let j = 0; j < fill; j++) {
      const by = Y + BH - 14 - j * ((BH - 28) / each);
      x.fillStyle = j === each - 1 ? C.amber : 'rgba(233,228,210,0.75)';
      x.fillRect(cxi + 22, by - 8, cw - 44, 7);
    }
    x.fillStyle = 'rgba(233,228,210,0.45)'; x.font = font(700, 15); x.textAlign = 'center'; x.textBaseline = 'top';
    x.fillText(String(i + 1).padStart(2, '0'), cxi + cw / 2, Y + BH + 14);
  }
  x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(700, 17); x.letterSpacing = '5px'; x.textAlign = 'left';
  x.fillText(opt.label ?? 'ELEVEN NIGHTS  ·  TWELVE BOXES EACH', X, Y - 22);
  x.restore();
}

/* ── 8 · two ledgers facing each other (paper agrees with itself) ──────── */
export function ledger(x, t, t0, p, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.3)); if (a <= 0) return;
  const rows = opt.rows ?? 6, lx = W / 2 - 470, rx = W / 2 + 70, top = H * 0.30, rh = 56;
  x.save(); x.globalAlpha = a;
  x.fillStyle = 'rgba(23,19,16,0.86)';
  rr(x, lx - 40, top - 70, 400, rows * rh + 60, 4); x.fill();
  rr(x, rx - 40, top - 70, 400, rows * rh + 60, 4); x.fill();
  x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(700, 16); x.letterSpacing = '4px'; x.textAlign = 'left';
  x.fillText(opt.leftTitle ?? 'THE COUNT', lx, top - 40);
  x.fillText(opt.rightTitle ?? 'THE WEIGHT', rx, top - 40);
  for (let i = 0; i < rows; i++) {
    const g = eo(k(t, t0 + 0.15 + i * 0.12, t0 + 0.40 + i * 0.12));
    if (g <= 0) continue;
    const y = top + i * rh;
    x.globalAlpha = a * g;
    x.fillStyle = 'rgba(233,228,210,0.72)'; x.font = '400 24px Mono'; x.textAlign = 'left';
    x.fillText((opt.left?.[i] ?? '6 CARTS'), lx, y);
    x.fillText((opt.right?.[i] ?? '14.2 kg'), rx, y);
    x.strokeStyle = 'rgba(233,228,210,0.10)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(lx, y + 16); x.lineTo(lx + 320, y + 16); x.moveTo(rx, y + 16); x.lineTo(rx + 320, y + 16); x.stroke();
  }
  x.globalAlpha = a;
  const cg = eo(k(t, t0 + 0.9, t0 + 1.3));
  if (cg > 0) {
    x.strokeStyle = C.amber; x.lineWidth = 2; x.globalAlpha = a * cg;
    x.beginPath(); x.moveTo(lx + 360, top - 10); x.lineTo(rx - 40, top - 10); x.stroke();
    for (let i = 0; i < rows; i++) {
      x.beginPath(); x.moveTo(lx + 340, top + i * rh - 8); x.lineTo(lx + 360, top + i * rh - 8);
      x.lineTo(rx - 40, top + i * rh - 8); x.stroke();
    }
  }
  x.restore();
}

/* ── 9 · access log / roster card, in the style's dark-card language ───── */
export function dataCard(x, t, t0, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.32)); if (a <= 0) return;
  const cw = opt.w ?? 860, rows = opt.rows ?? [];
  const ch = 128 + rows.length * 54;
  const cx = opt.cx ?? W / 2, cy = opt.cy ?? H * 0.46;
  x.save(); x.globalAlpha = a; x.translate(cx, cy + (1 - a) * 14);
  x.fillStyle = 'rgba(18,22,32,0.94)'; rr(x, -cw / 2, -ch / 2, cw, ch, 8); x.fill();
  x.strokeStyle = 'rgba(233,228,210,0.14)'; x.lineWidth = 1.5; rr(x, -cw / 2, -ch / 2, cw, ch, 8); x.stroke();
  x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(233,228,210,0.55)'; x.font = font(700, 17); x.letterSpacing = '5px';
  x.fillText(opt.title ?? '', -cw / 2 + 40, -ch / 2 + 42);
  x.textAlign = 'right'; x.fillText(opt.id ?? '', cw / 2 - 40, -ch / 2 + 42);
  x.fillStyle = 'rgba(233,228,210,0.12)'; x.fillRect(-cw / 2 + 40, -ch / 2 + 68, cw - 80, 1.5);
  let y = -ch / 2 + 102;
  rows.forEach((r) => {
    x.textAlign = 'left'; x.font = '400 21px Mono'; x.letterSpacing = '1px'; x.fillStyle = 'rgba(233,228,210,0.50)';
    x.fillText(r[0], -cw / 2 + 40, y);
    x.font = font(700, 24); x.letterSpacing = '1px'; x.fillStyle = r[2] ?? '#E9E4D2';
    x.fillText(r[1], -cw / 2 + 320, y);
    y += 54;
  });
  if (opt.stamp) {
    const sp = eo(k(t, t0 + 0.7, t0 + 1.05));
    if (sp > 0) {
      x.save(); x.translate(cw / 2 - 170, ch / 2 - 88); x.rotate(-0.16);
      x.globalAlpha = a * sp * 0.92; x.scale(1.25 - 0.25 * sp, 1.25 - 0.25 * sp);
      x.strokeStyle = C.red; x.lineWidth = 4; x.strokeRect(-120, -34, 240, 68);
      x.fillStyle = C.red; x.font = font(900, 34); x.letterSpacing = '6px'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(opt.stamp, 0, 2); x.restore();
    }
  }
  x.restore();
}
