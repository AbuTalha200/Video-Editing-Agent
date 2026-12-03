/**
 * Animation primitives — every visual in the engine is a pure function of `t`.
 * This is the repo's oldest golden rule ("frames are pure functions of t"),
 * now enforced in typed code instead of prose.
 */
import { interpolate, spring, Easing, random } from "remotion";
import type { EaseNameT, KeyframeT } from "../schema";

/** Map a named easing to Remotion's Easing table. */
export function easing(name: EaseNameT): (n: number) => number {
  switch (name) {
    case "linear":
      return (n) => n;
    case "easeIn":
      return Easing.in(Easing.cubic);
    case "easeOut":
      return Easing.out(Easing.cubic);
    case "easeInOut":
      return Easing.inOut(Easing.cubic);
    case "backOut":
      return Easing.out(Easing.back(1.7));
    case "expoOut":
      return Easing.out(Easing.exp);
    case "circOut":
      return Easing.out(Easing.circle);
    case "elasticOut":
      return Easing.out(Easing.elastic(1.2));
    case "steps":
      return Easing.step0;
    default:
      return (n) => n;
  }
}

/** Clamp helper. */
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** 0..1 progress of a local frame inside a duration. */
export function progress(frame: number, duration: number): number {
  if (duration <= 0) return 1;
  return clamp(frame / duration);
}

/** Keyframe track sampler on the 0..1 axis. */
export function keyframes(t: number, track: KeyframeT[]): number {
  if (track.length === 0) return 0;
  const sorted = [...track].sort((a, b) => a.at - b.at);
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  if (t <= first.at) return first.value;
  if (t >= last.at) return last.value;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i]!;
    const b = sorted[i + 1]!;
    if (t >= a.at && t <= b.at) {
      const span = b.at - a.at || 1;
      const n = easing(b.ease)((t - a.at) / span);
      return a.value + (b.value - a.value) * n;
    }
  }
  return last.value;
}

/** Springy entrance: 0 -> 1 with overshoot. Deterministic (no Math.random). */
export function pop(frame: number, fps: number, delayFrames = 0, config?: { damping?: number; stiffness?: number; mass?: number }) {
  return spring({
    frame: frame - delayFrames,
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.9, ...config },
  });
}

/** Staggered word reveal progress for word `i` of `n`. */
export function wordReveal(frame: number, fps: number, i: number, n: number, stagger = 2): number {
  const revealAt = i * stagger;
  return pop(frame, fps, revealAt, { damping: 16, stiffness: 180 });
}

/** Deterministic pseudo-random per seed — keeps renders reproducible. */
export function seeded(seed: string, index = 0): number {
  return random(`${seed}-${index}`);
}

/** Fade in and out over a shot. */
export function inOut(frame: number, duration: number, inF = 8, outF = 8): number {
  const a = interpolate(frame, [0, inF], [0, 1], { extrapolateRight: "clamp" });
  const b = interpolate(frame, [duration - outF, duration], [1, 0], { extrapolateLeft: "clamp" });
  return Math.min(a, b);
}

/** Smooth camera shake offset driven by a seed. */
export function shake(frame: number, amount: number, seed = "cam"): { x: number; y: number } {
  if (amount <= 0) return { x: 0, y: 0 };
  return {
    x: (seeded(seed, frame) - 0.5) * 2 * amount,
    y: (seeded(seed + "y", frame) - 0.5) * 2 * amount,
  };
}

/** Odometer digit easing for stat scenes. */
export function countUp(frame: number, duration: number, target: number, from = 0): number {
  const t = clamp(frame / Math.max(1, duration * 0.8));
  const eased = Easing.out(Easing.exp)(t);
  return from + (target - from) * eased;
}

/** Format a number with thousands separators + fixed decimals. */
export function formatNumber(n: number, decimals = 0): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Scale a 1080p-authored size to the actual canvas height. */
export function scaleFor(canvasHeight: number): number {
  return canvasHeight / 1080;
}
