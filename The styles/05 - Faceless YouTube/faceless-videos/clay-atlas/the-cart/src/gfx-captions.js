// THE CART — coded captions & data graphics for the Clay Atlas style.
// Everything here is drawn in canvas: the narration ribbon, counters, rails, log cards, timers, title cards.
// No image contains a word. Every word you read on screen comes from this file.
import { W, H, C, T, lerp, k, eo, eio } from './main.js';
import { rr, font } from './gfx.js';

/* ────────────────────────────────────────────────────────────────────────────
   1 · THE NARRATION RIBBON  (the "L-Block", see CAPTION_SYSTEM.md §2)
   Word-synced captions, ≤ 3 words / ≤ 24 characters per chunk, left-aligned at
   x = 96, box 918 → 988. The current word turns amber and gets a 3 px rule.
   ──────────────────────────────────────────────────────────────────────────── */
let CAPS = null;
function buildCaps() {
  CAPS = T.S.map((sen) => {
    // a word belongs to the sentence whose window holds its MIDPOINT — this keeps the
    // first word of every line (Whisper often starts it a hair before the sentence).
    const ws = T.words.filter((q) => { const m = (q.s + q.e) / 2; return m >= sen.start - 0.26 && m <= sen.end + 0.26; });
    const out = []; let cur = [];
    for (const q of ws) {
      const test = [...cur, q];
      const len = test.map((z) => z.w).join(' ').length;
      if (cur.length >= 3 || len > 24) { if (cur.length) out.push(cur); cur = [q]; } else cur = test;
    }
    if (cur.length) out.push(cur);
    return out.map((g) => ({ s: g[0].s, e: g[g.length - 1].e, words: g }));
  });
}

export function narrationRibbon(x, t, opt = {}) {
  if (!CAPS) buildCaps();
  const X = opt.x ?? 96, TOP = opt.y ?? H - 162, BH = 70, PAD = 26, FS = opt.size ?? 44;
  let si = -1;
  for (let i = 0; i < CAPS.length; i++) if (t >= T.S[i].start - 0.18 && t <= T.S[i].end + 0.34) { si = i; break; }
  if (si < 0 || !CAPS[si].length) return;
  const chunks = CAPS[si];
  let ci = 0;
  for (let j = 0; j < chunks.length; j++) if (t >= chunks[j].s - 0.12) ci = j;
  const ch = chunks[ci];
  const a = opt.alpha ?? 1;
  const p = eo(k(t, ch.s - 0.04, ch.s + 0.20));           // chunk enters
  const out = 1 - k(t, Math.max(ch.e + 0.10, T.S[si].end + 0.10), T.S[si].end + 0.32);
  if (p <= 0 || out <= 0 || a <= 0) return;

  x.save();
  x.globalAlpha = a * p * out;
  x.textBaseline = 'middle'; x.textAlign = 'left';
  x.font = font(700, FS); x.letterSpacing = '0.5px';
  const gapW = x.measureText(' ').width;
  const words = ch.words.map((q) => ({ q, w: x.measureText(q.w).width }));
  const tw = words.reduce((s, v) => s + v.w, 0) + gapW * (words.length - 1);
  const bw = Math.min(tw + PAD * 2, W - X * 2);
  const rise = (1 - p) * 16;

  // the plate: charcoal, 4 px radius, no shadow (shadow reads as cheap on phones)
  x.fillStyle = 'rgba(20,17,14,0.79)'; rr(x, X, TOP + rise, bw, BH, 4); x.fill();
  x.strokeStyle = 'rgba(230,223,211,0.10)'; x.lineWidth = 1.5; rr(x, X, TOP + rise, bw, BH, 4); x.stroke();
  // the amber "speaking" tick on the left edge
  x.fillStyle = C.amber; rr(x, X, TOP + rise + 13, 3, BH - 26, 2); x.fill();

  // the words
  let cx = X + PAD; const cy = TOP + rise + BH / 2 + 1;
  for (const { q, w } of words) {
    const live = t >= q.s - 0.02 && t <= q.e + 0.06;
    const said = t > q.e + 0.06;
    x.fillStyle = live ? '#E4C674' : `rgba(233,228,210,${said ? 0.96 : 0.74})`;
    x.fillText(q.w, cx, cy);
    if (live) {
      const ua = eo(k(t, q.s - 0.02, q.s + 0.10));
      x.fillStyle = C.amber; x.fillRect(cx + 1, cy + FS * 0.44, w * ua, 3);
    }
    cx += w + gapW;
  }
  x.restore();
}

/* ────────────────────────────────────────────────────────────────────────────
   2 · DATA GRAPHICS
   ──────────────────────────────────────────────────────────────────────────── */

/** big rolling number — count 14.2 → 61.8, or 0 → 88,000,000. */
export function counter(x, t, t0, t1, from, to, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.30)); if (a <= 0) return;
  const p = eio(k(t, t0 + 0.12, t1));
  const v = lerp(from, to, p);
  const dec = opt.decimals ?? 0;
  const txt = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
  const cx = opt.cx ?? W / 2, cy = opt.cy ?? H / 2, size = opt.size ?? 200;
  x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (opt.caption) {
    x.font = font(700, opt.capSize ?? 24); x.letterSpacing = '8px'; x.fillStyle = 'rgba(230,223,211,0.62)';
    x.fillText(opt.caption, cx, cy - size * 0.62);
  }
  x.font = font(900, size); x.letterSpacing = '2px';
  const full = dec ? to.toFixed(dec) : Math.round(to).toLocaleString('en-US');
  const fw = x.measureText(full).width;
  if (opt.highlight !== false) {
    x.fillStyle = 'rgba(212,175,80,0.15)'; x.fillRect(cx - fw / 2 - 26, cy - size * 0.42, fw + 52, size * 0.84);
  }
  x.fillStyle = opt.color ?? C.clay; x.fillText(txt, cx, cy);
  if (opt.suffix) {
    x.font = font(700, size * 0.30); x.letterSpacing = '2px'; x.fillStyle = 'rgba(230,223,211,0.70)';
    x.textAlign = 'left'; x.fillText(opt.suffix, cx + fw / 2 + 22, cy + size * 0.22);
  }
  if (opt.sub) {
    x.textAlign = 'center'; x.font = font(600, 22); x.letterSpacing = '2px'; x.fillStyle = 'rgba(230,223,211,0.55)';
    x.fillText(opt.sub, cx, cy + size * 0.62);
  }
  x.restore();
}

/** the eleven-minute rail: a measured track with two markers and a filled window. */
export function minutesRail(x, t, t0, t1, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.4)); if (a <= 0) return;
  const X0 = opt.x0 ?? 250, X1 = opt.x1 ?? W - 250, Y = opt.y ?? H * 0.58;
  const p = eio(k(t, t0 + 0.25, t1));
  x.save(); x.globalAlpha = a;
  // track
  x.strokeStyle = 'rgba(230,223,211,0.22)'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(X0, Y); x.lineTo(X1, Y); x.stroke();
  // minute ticks
  for (let m = 0; m <= 22; m++) {
    const px = lerp(X0, X1, m / 22), big = m % 5 === 0;
    x.strokeStyle = big ? 'rgba(230,223,211,0.45)' : 'rgba(230,223,211,0.18)'; x.lineWidth = big ? 2 : 1;
    x.beginPath(); x.moveTo(px, Y - (big ? 16 : 9)); x.lineTo(px, Y + (big ? 16 : 9)); x.stroke();
    if (big) { x.fillStyle = 'rgba(230,223,211,0.5)'; x.font = font(600, 16); x.textAlign = 'center'; x.fillText(String(m), px, Y + 42); }
  }
  // the clean window 0 → 11 min
  const XW = lerp(X0, X1, 11 / 22) - X0;
  x.fillStyle = 'rgba(212,175,80,0.18)'; x.fillRect(X0, Y - 22, XW * p, 44);
  x.fillStyle = C.amber; x.fillRect(X0, Y - 22, 3, 44);
  // markers
  const mk = (m, label, col) => {
    const px = lerp(X0, X1, m / 22);
    x.fillStyle = col; x.beginPath(); x.arc(px, Y, 8, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(px, Y, 3.5, 0, 7); x.fill();
    x.font = font(700, 18); x.letterSpacing = '3px'; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,0.85)';
    x.fillText(label, px, Y - 44);
  };
  mk(0, opt.a ?? 'GUARD IN', C.amber);
  mk(11, opt.b ?? 'GUARD OUT', '#E6DFD3');
  if (p > 0.98) mk(22, opt.c ?? 'BACK', 'rgba(210,56,44,0.9)');
  x.restore();
}

/** dark access-log card: mono rows, one red VOID stamp. */
export function logCard(x, t, t0, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.32)); if (a <= 0) return;
  const cw = opt.w ?? 800, rows = opt.rows ?? [];
  const ch = 132 + rows.length * 52;
  const cx = opt.cx ?? W / 2, cy = opt.cy ?? H / 2;
  x.save(); x.globalAlpha = a; x.translate(cx, cy + (1 - a) * 14);
  x.fillStyle = 'rgba(22,18,16,0.94)'; rr(x, -cw / 2, -ch / 2, cw, ch, 8); x.fill();
  x.strokeStyle = 'rgba(230,223,211,0.14)'; x.lineWidth = 1.5; rr(x, -cw / 2, -ch / 2, cw, ch, 8); x.stroke();
  x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(230,223,211,0.55)'; x.font = font(700, 18); x.letterSpacing = '5px';
  x.fillText(opt.title ?? 'ACCESS LOG', -cw / 2 + 40, -ch / 2 + 44);
  x.textAlign = 'right'; x.fillText(opt.id ?? '', cw / 2 - 40, -ch / 2 + 44);
  x.fillStyle = 'rgba(230,223,211,0.12)'; x.fillRect(-cw / 2 + 40, -ch / 2 + 70, cw - 80, 1.5);
  let y = -ch / 2 + 104;
  rows.forEach((r) => {
    x.textAlign = 'left'; x.font = '400 22px Mono'; x.letterSpacing = '1px'; x.fillStyle = 'rgba(230,223,211,0.50)';
    x.fillText(r[0], -cw / 2 + 40, y);
    x.font = font(700, 24); x.letterSpacing = '1px';
    x.fillStyle = r[2] ?? '#E6DFD3'; x.fillText(r[1], -cw / 2 + 300, y);
    y += 52;
  });
  if (opt.stamp) {
    const sp = eo(k(t, t0 + 0.7, t0 + 1.05));
    if (sp > 0) {
      x.save(); x.translate(cw / 2 - 160, ch / 2 - 92); x.rotate(-0.16);
      x.globalAlpha = a * sp * 0.92; x.scale(1.25 - 0.25 * sp, 1.25 - 0.25 * sp);
      x.strokeStyle = C.red; x.lineWidth = 4; x.strokeRect(-118, -34, 236, 68);
      x.fillStyle = C.red; x.font = font(900, 34); x.letterSpacing = '6px'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(opt.stamp, 0, 2); x.restore();
    }
  }
  x.restore();
}

/** circular timer that overshoots 11 → 22 minutes. */
export function roundTimer(x, t, t0, t1, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.3)); if (a <= 0) return;
  const p = eio(k(t, t0 + 0.2, t1)), mins = lerp(11, 22, p);
  const R = opt.r ?? 300, cx = opt.cx ?? W / 2, cy = opt.cy ?? H / 2;
  x.save(); x.globalAlpha = a; x.lineCap = 'round';
  x.strokeStyle = 'rgba(230,223,211,0.12)'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
  // the correct round, as a ghost arc
  x.strokeStyle = 'rgba(230,223,211,0.30)'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, R - 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (11 / 22)); x.stroke();
  x.strokeStyle = C.amber; x.lineWidth = 8; x.shadowColor = 'rgba(212,175,80,0.55)'; x.shadowBlur = 22;
  x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (mins / 22)); x.stroke();
  x.shadowBlur = 0;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = C.clay; x.font = font(900, 168); x.letterSpacing = '3px';
  x.fillText(String(Math.round(mins)), cx, cy + 6);
  x.fillStyle = 'rgba(230,223,211,0.62)'; x.font = font(700, 22); x.letterSpacing = '8px';
  x.fillText('MINUTES', cx, cy - 110);
  x.fillStyle = 'rgba(230,223,211,0.5)'; x.font = font(600, 20); x.letterSpacing = '4px';
  x.fillText(opt.sub ?? 'ROUND  ·  VAULT LEVEL', cx, cy + 118);
  x.restore();
}

/** corner L-marks — only on pure-graphic shots, to hold the frame together. */
export function frameMarks(x, a = 1) {
  if (a <= 0) return;
  const m = 74, L = 30;
  x.save(); x.globalAlpha = 0.22 * a; x.strokeStyle = C.clay; x.lineWidth = 2;
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const px = sx > 0 ? m : W - m, py = sy > 0 ? m : H - m;
    x.beginPath(); x.moveTo(px, py + sy * L); x.lineTo(px, py); x.lineTo(px + sx * L, py); x.stroke();
  }
  x.restore();
}

/** the closing title card */
export function titleCard(x, t, t0, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.7)); if (a <= 0) return;
  x.save(); x.globalAlpha = a;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = font(700, 22); x.letterSpacing = '10px'; x.fillStyle = 'rgba(230,223,211,0.60)';
  x.fillText(opt.kicker ?? 'A FICTIONAL ACCOUNT', W / 2, H * 0.38);
  x.font = font(900, opt.size ?? 132); x.letterSpacing = '10px'; x.fillStyle = C.clay;
  x.fillText(opt.title ?? 'THE CART', W / 2, H * 0.50);
  const lw = 120 * eo(k(t, t0 + 0.4, t0 + 1.0));
  x.fillStyle = C.amber; x.fillRect(W / 2 - lw / 2, H * 0.575, lw, 3);
  x.font = font(600, 24); x.letterSpacing = '4px'; x.fillStyle = 'rgba(230,223,211,0.62)';
  x.fillText(opt.sub ?? '', W / 2, H * 0.635);
  x.restore();
}

/** a small tracked caps line (fiction label, credits) */
export function noteLine(x, t, t0, text, cx, cy, opt = {}) {
  const a = eo(k(t, t0, t0 + 0.5)); if (a <= 0) return;
  x.save(); x.globalAlpha = a * (opt.alpha ?? 1); x.textAlign = opt.align ?? 'left'; x.textBaseline = 'middle';
  x.font = font(600, opt.size ?? 17); x.letterSpacing = '4px'; x.fillStyle = opt.color ?? 'rgba(230,223,211,0.55)';
  x.fillText(text, cx, cy);
  x.restore();
}
