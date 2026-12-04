/**
 * Scene components — the visual vocabulary the video editor agent can request.
 * All are pure functions of the frame; no wall-clock, no random seeds at render.
 */
import React from "react";
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  staticFile as engineStatic,
  Sequence,
  Series,
  Audio,
} from "remotion";
import type {
  CaptionSceneT,
  ChartSceneT,
  CodeSceneT,
  DesignTokensT,
  ImageSceneT,
  OutroSceneT,
  ShapeSceneT,
  StatSceneT,
  TextSceneT,
  TitleSceneT,
  VideoSceneT,
} from "../schema";
import { countUp, formatNumber, pop, progress, scaleFor, seeded, wordReveal } from "../lib/anim";

/** Resolve a media path: http(s) passthrough, else Remotion staticFile(). */
function src(path: string): string {
  if (/^https?:\/\//.test(path) || path.startsWith("data:")) return path;
  try {
    return engineStatic(path);
  } catch {
    return path;
  }
}

const hex2rgba = (hex: string, a: number) => {
  const h = hex.replace("#", "");
  const f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(f.slice(0, 2), 16);
  const g = parseInt(f.slice(2, 4), 16);
  const b = parseInt(f.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
};

/* --------------------------------------------------------------- title */

export const TitleSceneView: React.FC<{
  scene: TitleSceneT;
  design: DesignTokensT;
  durationInFrames: number;
}> = ({ scene, design, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const s = scaleFor(height);
  const words = scene.title.split(" ");
  const enter = pop(frame, fps, 2, { damping: 18, stiffness: 140 });
  const exit = interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 42%, ${hex2rgba(design.palette.accent, 0.14)} 0%, ${design.palette.bg} 62%)`,
        justifyContent: "center",
        alignItems: scene.align === "center" ? "center" : "flex-start",
        padding: `${90 * s}px ${120 * s}px`,
        opacity: exit,
      }}
    >
      {scene.kicker ? (
        <div
          style={{
            fontFamily: design.fonts.mono,
            fontSize: design.type.label * s,
            letterSpacing: `${6 * s}px`,
            textTransform: "uppercase",
            color: design.palette.accent,
            marginBottom: 28 * s,
            opacity: enter,
            transform: `translateY(${(1 - enter) * 24}px)`,
          }}
        >
          {scene.kicker}
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: `${18 * s}px`,
          justifyContent: scene.align === "center" ? "center" : "flex-start",
          maxWidth: 1500 * s,
        }}
      >
        {words.map((w, i) => {
          const r = scene.wordStagger ? wordReveal(frame, fps, i, words.length, 3) : enter;
          return (
            <span
              key={`${w}-${i}`}
              style={{
                fontFamily: design.fonts.heading,
                fontWeight: 800,
                fontSize: design.type.h1 * s,
                letterSpacing: `${-3 * s}px`,
                lineHeight: 1.02,
                color: design.palette.text,
                opacity: r,
                transform: `translateY(${(1 - r) * 46 * s}px) scale(${0.94 + r * 0.06})`,
                display: "inline-block",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>

      {scene.subtitle ? (
        <div
          style={{
            fontFamily: design.fonts.body,
            fontSize: design.type.body * s,
            color: design.palette.muted,
            marginTop: 34 * s,
            maxWidth: 1100 * s,
            textAlign: scene.align,
            lineHeight: 1.45,
            opacity: interpolate(frame, [18, 34], [0, 1], { extrapolateRight: "clamp" }),
          }}
        >
          {scene.subtitle}
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          height: 6 * s,
          width: `${progress(frame, durationInFrames) * 100}%`,
          background: `linear-gradient(90deg, ${design.palette.accent}, ${design.palette.accent2})`,
          opacity: 0.85,
        }}
      />
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- text */

export const TextSceneView: React.FC<{ scene: TextSceneT; design: DesignTokensT; durationInFrames: number }> = ({
  scene,
  design,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const s = scaleFor(height);
  const size = design.type[scene.size] * s;

  return (
    <AbsoluteFill
      style={{
        background: design.palette.bg,
        justifyContent: "center",
        alignItems: scene.align === "center" ? "center" : "flex-start",
        padding: `${100 * s}px ${120 * s}px`,
      }}
    >
      {scene.lines.map((line, i) => {
        const r = pop(frame, fps, 4 + i * 5, { damping: 16, stiffness: 130 });
        const isHi = scene.highlight ? line.includes(scene.highlight) : false;
        return (
          <div
            key={`${line}-${i}`}
            style={{
              fontFamily: design.fonts.heading,
              fontWeight: 800,
              fontSize: size,
              lineHeight: 1.06,
              letterSpacing: `${-size * 0.03}px`,
              color: isHi ? design.palette.accent : design.palette.text,
              opacity: r,
              transform: `translateX(${(1 - r) * -40 * s}px)`,
              marginBottom: size * 0.12,
              position: "relative",
            }}
          >
            {line}
            {scene.underline > 0 && i === scene.lines.length - 1 ? (
              <div
                style={{
                  position: "absolute",
                  bottom: -8 * s,
                  left: 0,
                  height: 8 * s,
                  width: `${interpolate(frame, [20, 42], [0, scene.underline * 100], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  })}%`,
                  background: design.palette.accent2,
                  borderRadius: 999,
                }}
              />
            ) : null}
          </div>
        );
      })}
      <div style={{ position: "absolute", right: 120 * s, bottom: 90 * s, fontFamily: design.fonts.mono, fontSize: 22 * s, color: hex2rgba(design.palette.muted, 0.45) }}>
        {String(Math.floor(frame / fps)).padStart(2, "0")}s
      </div>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- stat */

export const StatSceneView: React.FC<{ scene: StatSceneT; design: DesignTokensT; durationInFrames: number }> = ({
  scene,
  design,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const s = scaleFor(height);
  const val = scene.countUp ? countUp(frame, durationInFrames, scene.value) : scene.value;
  const r = pop(frame, fps, 2, { damping: 15, stiffness: 110 });

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, ${design.palette.bg} 0%, ${design.palette.surface} 100%)`,
        justifyContent: "center",
        alignItems: "center",
        padding: 120 * s,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 * s, opacity: r, transform: `scale(${0.9 + r * 0.1})` }}>
        <span style={{ fontFamily: design.fonts.heading, fontWeight: 800, fontSize: design.type.h2 * s, color: design.palette.accent }}>
          {scene.prefix}
        </span>
        <span
          style={{
            fontFamily: design.fonts.heading,
            fontWeight: 800,
            fontSize: design.type.h1 * 1.55 * s,
            letterSpacing: `${-6 * s}px`,
            color: design.palette.text,
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1,
          }}
        >
          {formatNumber(val, scene.decimals)}
        </span>
        <span style={{ fontFamily: design.fonts.heading, fontWeight: 800, fontSize: design.type.h2 * s, color: design.palette.accent2 }}>
          {scene.suffix}
        </span>
      </div>
      <div
        style={{
          fontFamily: design.fonts.body,
          fontSize: design.type.h3 * 0.52 * s,
          color: design.palette.muted,
          marginTop: 30 * s,
          letterSpacing: `${2 * s}px`,
          textTransform: "uppercase",
          opacity: interpolate(frame, [14, 30], [0, 1], { extrapolateRight: "clamp" }),
        }}
      >
        {scene.label}
      </div>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- image */

export const ImageSceneView: React.FC<{ scene: ImageSceneT; design: DesignTokensT; durationInFrames: number }> = ({
  scene,
  design,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const s = scaleFor(height);
  const p = progress(frame, durationInFrames);
  const kb = 1 + scene.kenBurns * p;

  return (
    <AbsoluteFill style={{ background: design.palette.bg, overflow: "hidden" }}>
      <Img
        src={src(scene.src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: scene.fit,
          transform: `scale(${kb}) translate(${(seeded("kb", 0) - 0.5) * 20 * p}px, ${(seeded("kb", 1) - 0.5) * 20 * p}px)`,
        }}
      />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${hex2rgba(design.palette.bg, scene.overlay * 0.35)}, ${hex2rgba(design.palette.bg, scene.overlay)})` }} />
      {scene.caption ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 110 * s,
            textAlign: "center",
            fontFamily: design.fonts.heading,
            fontWeight: 800,
            fontSize: design.type.h3 * s,
            color: design.palette.text,
            opacity: interpolate(frame, [10, 26], [0, 1], { extrapolateRight: "clamp" }),
          }}
        >
          {scene.caption}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- video */

export const VideoSceneView: React.FC<{ scene: VideoSceneT; design: DesignTokensT }> = ({ scene, design }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  // A cut list: play disjoint source pieces back-to-back in one scene.
  // Each piece is a <Series.Sequence> over an OffthreadVideo that seeks to its
  // own source start and holds for exactly that piece's length.
  if (scene.segments && scene.segments.length > 0) {
    const segs = scene.segments;
    return (
      <AbsoluteFill style={{ background: design.palette.bg }}>
        <Series>
          {segs.map((seg, i) => {
            const end = seg.end ?? seg.start + 1e9; // omitted end: runs out
            const seconds = Math.max(0.04, (end - seg.start) / (seg.speed || 1));
            const frames = Math.max(1, Math.round(seconds * fps));
            return (
              <Series.Sequence key={i} durationInFrames={frames}>
                <AbsoluteFill>
                  <OffthreadVideo
                    src={src(scene.src)}
                    startFrom={Math.round(seg.start * fps)}
                    playbackRate={seg.speed || 1}
                    muted={!seg.audio && scene.muted}
                    volume={seg.audio ? seg.audio.volume : scene.volume}
                    style={{ width: "100%", height: "100%", objectFit: scene.fit }}
                  />
                  {/* Audio is trimmed per segment so the cut keeps lip-sync. */}
                  {seg.audio ? (
                    <Audio
                      src={src(scene.src)}
                      startFrom={Math.round(seg.start * fps)}
                      playbackRate={seg.speed || 1}
                      volume={seg.audio.volume}
                    />
                  ) : null}
                </AbsoluteFill>
              </Series.Sequence>
            );
          })}
        </Series>
        {scene.caption ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 90,
              textAlign: "center",
              fontFamily: design.fonts.heading,
              fontWeight: 800,
              fontSize: design.type.h3,
              color: design.palette.text,
              textShadow: "0 4px 24px rgba(0,0,0,0.7)",
            }}
          >
            {scene.caption}
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: design.palette.bg }}>
      <OffthreadVideo
        src={src(scene.src)}
        startFrom={scene.startFrom}
        trimAfter={scene.trimAfter}
        muted={scene.muted}
        volume={scene.volume}
        style={{ width: "100%", height: "100%", objectFit: scene.fit }}
      />
      {scene.caption ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 90,
            textAlign: "center",
            fontFamily: design.fonts.heading,
            fontWeight: 800,
            fontSize: design.type.h3,
            color: design.palette.text,
            textShadow: "0 4px 24px rgba(0,0,0,0.7)",
            opacity: interpolate(frame, [0, 12], [0, 1], { extrapolateRight: "clamp", extrapolateLeft: "clamp" }),
          }}
        >
          {scene.caption}
        </div>
      ) : null}
      <div style={{ display: "none" }}>{durationInFrames}</div>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- chart */

export const ChartSceneView: React.FC<{ scene: ChartSceneT; design: DesignTokensT; durationInFrames: number }> = ({
  scene,
  design,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  const s = scaleFor(height);
  const max = scene.max ?? Math.max(...scene.data.map((d) => d.value), 1);
  const p = progress(frame, durationInFrames * 0.75);
  const colors = [design.palette.accent, design.palette.accent2, design.palette.success, design.palette.danger, design.palette.text];

  return (
    <AbsoluteFill style={{ background: design.palette.bg, padding: `${90 * s}px ${120 * s}px`, justifyContent: "center" }}>
      {scene.title ? (
        <div style={{ fontFamily: design.fonts.heading, fontWeight: 800, fontSize: design.type.h3 * s, color: design.palette.text, marginBottom: 60 * s }}>
          {scene.title}
        </div>
      ) : null}

      {scene.chart === "bars" ? (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 34 * s, height: 720 * s }}>
          {scene.data.map((d, i) => {
            const start = i * 0.08;
            const h = interpolate(p, [start, Math.min(1, start + 0.55)], [0, (d.value / max) * 100], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: (t) => 1 - Math.pow(1 - t, 3),
            });
            return (
              <div key={d.label} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", height: "100%" }}>
                <div style={{ fontFamily: design.fonts.mono, fontSize: design.type.body * 0.8 * s, color: design.palette.muted, marginBottom: 14 * s }}>
                  {formatNumber(d.value)}{scene.unit}
                </div>
                <div
                  style={{
                    width: "100%",
                    height: `${h}%`,
                    background: `linear-gradient(180deg, ${d.color ?? colors[i % colors.length]}, ${hex2rgba(d.color ?? colors[i % colors.length]!, 0.35)})`,
                    borderRadius: `${12 * s}px ${12 * s}px 4px 4px`,
                    boxShadow: `0 0 60px ${hex2rgba(d.color ?? colors[i % colors.length]!, 0.25)}`,
                  }}
                />
                <div style={{ fontFamily: design.fonts.body, fontSize: design.type.label * s, color: design.palette.muted, marginTop: 16 * s, textAlign: "center" }}>
                  {d.label}
                </div>
              </div>
            );
          })}
        </div>
      ) : scene.chart === "donut" ? (
        <div style={{ display: "flex", alignItems: "center", gap: 90 * s, justifyContent: "center" }}>
          <Donut data={scene.data} p={p} size={460 * s} colors={colors} track={hex2rgba(design.palette.text, 0.08)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 22 * s }}>
            {scene.data.map((d, i) => (
              <div key={d.label} style={{ display: "flex", alignItems: "center", gap: 16 * s, fontFamily: design.fonts.body, fontSize: design.type.body * s, color: design.palette.text }}>
                <span style={{ width: 20 * s, height: 20 * s, borderRadius: 6, background: d.color ?? colors[i % colors.length] }} />
                {d.label}
                <span style={{ color: design.palette.muted, marginLeft: 10 * s }}>{formatNumber(d.value)}{scene.unit}</span>
              </div>
            ))}
          </div>
        </div>
      ) : scene.chart === "progress" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 34 * s }}>
          {scene.data.map((d, i) => {
            const w = interpolate(p, [i * 0.1, Math.min(1, i * 0.1 + 0.6)], [0, (d.value / max) * 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={d.label}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: design.fonts.body, fontSize: design.type.label * s, color: design.palette.muted, marginBottom: 10 * s }}>
                  <span>{d.label}</span>
                  <span style={{ color: design.palette.text }}>{formatNumber(d.value)}{scene.unit}</span>
                </div>
                <div style={{ height: 26 * s, background: hex2rgba(design.palette.text, 0.07), borderRadius: 999 }}>
                  <div style={{ width: `${w}%`, height: "100%", borderRadius: 999, background: `linear-gradient(90deg, ${d.color ?? colors[i % colors.length]}, ${hex2rgba(d.color ?? colors[i % colors.length]!, 0.5)})` }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <LineChart data={scene.data} p={p} design={design} s={s} />
      )}
    </AbsoluteFill>
  );
};

const Donut: React.FC<{ data: { label: string; value: number; color?: string }[]; p: number; size: number; colors: string[]; track: string }> = ({
  data,
  p,
  size,
  colors,
  track,
}) => {
  const total = data.reduce((a, b) => a + b.value, 0) || 1;
  const r = size / 2 - 26;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const arcs = data.map((d, i) => {
    const frac = d.value / total;
    const seg = frac * c * p;
    const el = { color: d.color ?? colors[i % colors.length]!, dash: seg, gap: c - seg, offset };
    offset += frac * c;
    return el;
  });
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={30} fill="none" />
      {arcs.map((a, i) => (
        <circle
          key={i}
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={a.color}
          strokeWidth={30}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${a.dash} ${a.gap}`}
          strokeDashoffset={-a.offset}
        />
      ))}
    </svg>
  );
};

const LineChart: React.FC<{ data: { label: string; value: number; color?: string }[]; p: number; design: DesignTokensT; s: number }> = ({
  data,
  p,
  design,
  s,
}) => {
  const W = 1600;
  const H = 620;
  const max = Math.max(...data.map((d) => d.value), 1);
  const pts = data.map((d, i) => [(i / Math.max(1, data.length - 1)) * W, H - (d.value / max) * (H - 60)]);
  const grown = Math.max(2, Math.floor(pts.length * p));
  const visible = pts.slice(0, grown);
  const path = visible.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x!.toFixed(1)},${y!.toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
        <line key={g} x1={0} x2={W} y1={H * g} y2={H * g} stroke={hex2rgba(design.palette.text, 0.07)} strokeWidth={2} />
      ))}
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hex2rgba(design.palette.accent, 0.42)} />
          <stop offset="100%" stopColor={hex2rgba(design.palette.accent, 0)} />
        </linearGradient>
      </defs>
      {visible.length > 1 ? <path d={`${path} L${visible[visible.length - 1]![0]},${H} L0,${H} Z`} fill="url(#lg)" /> : null}
      <path d={path} fill="none" stroke={design.palette.accent} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      {visible.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={9} fill={design.palette.bg} stroke={design.palette.accent} strokeWidth={5} />
      ))}
      {data.map((d, i) => (
        <text
          key={d.label}
          x={(i / Math.max(1, data.length - 1)) * W}
          y={H - 8}
          fill={hex2rgba(design.palette.muted, 0.9)}
          fontSize={24}
          textAnchor="middle"
          fontFamily="PlusJakartaSans"
        >
          {d.label}
        </text>
      ))}
      <style>{`:root{--s:${s}}`}</style>
    </svg>
  );
};

/* --------------------------------------------------------------- shapes */

export const ShapeSceneView: React.FC<{ scene: ShapeSceneT; design: DesignTokensT }> = ({ scene, design }) => {
  const frame = useCurrentFrame();
  const { fps, height, width } = useVideoConfig();
  const s = scaleFor(height);

  return (
    <AbsoluteFill style={{ background: design.palette.bg }}>
      {scene.shapes.map((sh, i) => {
        const r = pop(frame, fps, sh.delay * 30, { damping: 15, stiffness: 120 });
        const drift = Math.sin(frame * 0.02 + i) * 10 * s;
        const base: React.CSSProperties = {
          position: "absolute",
          left: `${(sh.x / 100) * 100}%`,
          top: `${(sh.y / 100) * 100}%`,
          opacity: r * sh.opacity,
          transform: `translate(-50%, -50%) translateY(${drift}px) rotate(${sh.rotate + frame * 0.12}deg) scale(${r})`,
        };
        const size = sh.size * s;
        const fill = sh.stroke ? "none" : sh.color;
        const stroke = sh.stroke ? { border: `${Math.max(2, size * 0.08)}px solid ${sh.color}` } : { background: fill };

        if (sh.type === "circle")
          return <div key={i} style={{ ...base, width: size, height: size, borderRadius: "50%", ...stroke }} />;
        if (sh.type === "rect")
          return <div key={i} style={{ ...base, width: size, height: size * 0.62, borderRadius: size * 0.12, ...stroke }} />;
        if (sh.type === "ring")
          return <div key={i} style={{ ...base, width: size, height: size, borderRadius: "50%", border: `${Math.max(2, size * 0.09)}px solid ${sh.color}` }} />;
        if (sh.type === "line")
          return <div key={i} style={{ ...base, width: size, height: Math.max(3, size * 0.03), background: sh.color, borderRadius: 999 }} />;
        if (sh.type === "cross")
          return (
            <div key={i} style={{ ...base, width: size, height: size }}>
              <div style={{ position: "absolute", top: "48%", width: "100%", height: Math.max(3, size * 0.06), background: sh.color }} />
              <div style={{ position: "absolute", left: "48%", height: "100%", width: Math.max(3, size * 0.06), background: sh.color }} />
            </div>
          );
        return (
          <div
            key={i}
            style={{
              ...base,
              width: 0,
              height: 0,
              borderLeft: `${size / 2}px solid transparent`,
              borderRight: `${size / 2}px solid transparent`,
              borderBottom: sh.stroke ? "none" : `${size * 0.85}px solid ${sh.color}`,
            }}
          />
        );
      })}

      {scene.headline ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: design.fonts.heading,
            fontWeight: 800,
            fontSize: design.type.h1 * s,
            color: design.palette.text,
            textAlign: "center",
            opacity: interpolate(frame, [16, 32], [0, 1], { extrapolateRight: "clamp" }),
            textShadow: `0 8px 50px ${hex2rgba(design.palette.bg, 0.9)}`,
            padding: 80 * s,
            width: width,
          }}
        >
          {scene.headline}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- code */

export const CodeSceneView: React.FC<{ scene: CodeSceneT; design: DesignTokensT }> = ({ scene, design }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const s = scaleFor(height);
  const chars = scene.typeSpeed > 0 ? Math.floor((frame / fps) * scene.typeSpeed) : scene.code.length;
  const shown = scene.code.slice(0, chars);
  const lines = shown.split("\n");
  const cursorOn = Math.floor(frame / 9) % 2 === 0;

  return (
    <AbsoluteFill style={{ background: design.palette.bg, padding: `${70 * s}px ${100 * s}px`, justifyContent: "center" }}>
      {scene.title ? (
        <div style={{ fontFamily: design.fonts.heading, fontWeight: 800, fontSize: design.type.h3 * s * 0.8, color: design.palette.text, marginBottom: 26 * s }}>
          {scene.title}
        </div>
      ) : null}
      <div
        style={{
          background: design.palette.surface,
          border: `1px solid ${hex2rgba(design.palette.text, 0.1)}`,
          borderRadius: design.radius * s,
          overflow: "hidden",
          boxShadow: `0 40px 120px ${hex2rgba("#000000", 0.5)}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 * s, padding: `${16 * s}px ${24 * s}px`, borderBottom: `1px solid ${hex2rgba(design.palette.text, 0.08)}` }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <span key={c} style={{ width: 14 * s, height: 14 * s, borderRadius: "50%", background: c }} />
          ))}
          <span style={{ fontFamily: design.fonts.mono, fontSize: design.type.label * 0.85 * s, color: design.palette.muted, marginLeft: 14 * s }}>
            {scene.filename ?? `untitled.${scene.language}`}
          </span>
        </div>
        <div style={{ padding: `${26 * s}px ${30 * s}px`, fontFamily: design.fonts.mono, fontSize: design.type.body * 0.78 * s, lineHeight: 1.62, minHeight: 380 * s }}>
          {lines.map((ln, i) => (
            <div key={i} style={{ display: "flex", gap: 24 * s, color: colorLine(ln, design) }}>
              <span style={{ color: hex2rgba(design.palette.muted, 0.4), width: 40 * s, textAlign: "right", userSelect: "none" }}>{i + 1}</span>
              <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                {ln}
                {i === lines.length - 1 && cursorOn ? <span style={{ color: design.palette.accent }}>▍</span> : null}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

function colorLine(line: string, d: DesignTokensT): string {
  const t = line.trim();
  if (/^(import|from|export|const|let|function|return|if|for|await|async|type|interface|class|new)\b/.test(t)) return d.palette.accent2;
  if (t.startsWith("//") || t.startsWith("#")) return d.palette.muted;
  if (t.startsWith("<")) return d.palette.success;
  return d.palette.text;
}

/* --------------------------------------------------------------- outro */

export const OutroSceneView: React.FC<{ scene: OutroSceneT; design: DesignTokensT }> = ({ scene, design }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const s = scaleFor(height);
  const r = pop(frame, fps, 3, { damping: 17, stiffness: 120 });
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 45%, ${hex2rgba(design.palette.accent, 0.2)} 0%, ${design.palette.bg} 65%)`,
        justifyContent: "center",
        alignItems: "center",
        padding: 120 * s,
      }}
    >
      {scene.logo ? <Img src={src(scene.logo)} style={{ width: 200 * s, marginBottom: 40 * s, opacity: r }} /> : null}
      <div
        style={{
          fontFamily: design.fonts.heading,
          fontWeight: 800,
          fontSize: design.type.h1 * s,
          letterSpacing: `${-4 * s}px`,
          color: design.palette.text,
          textAlign: "center",
          opacity: r,
          transform: `translateY(${(1 - r) * 40 * s}px)`,
        }}
      >
        {scene.title}
      </div>
      {scene.cta ? (
        <div
          style={{
            marginTop: 46 * s,
            padding: `${22 * s}px ${54 * s}px`,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${design.palette.accent}, ${design.palette.accent2})`,
            color: design.palette.bg,
            fontFamily: design.fonts.heading,
            fontWeight: 800,
            fontSize: design.type.h3 * 0.7 * s,
            opacity: interpolate(frame, [16, 34], [0, 1], { extrapolateRight: "clamp" }),
            transform: `scale(${interpolate(frame, [16, 34], [0.86, 1], { extrapolateRight: "clamp" })})`,
          }}
        >
          {scene.cta}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- captions */

export const CaptionsView: React.FC<{
  scene: CaptionSceneT;
  design: DesignTokensT;
  captions: { cues: { start: number; end: number; text: string; highlight?: string }[]; style: string; position: string; safeZone: number };
  shotStart: number;
}> = ({ scene, design, captions, shotStart }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const s = scaleFor(height);
  const t = frame / fps + shotStart / fps;
  const cue = captions.cues.find((c) => t >= c.start && t <= c.end);

  const bottom = captions.position === "bottom" ? captions.safeZone * height : captions.position === "center" ? height * 0.45 : height * 0.14;

  return (
    <AbsoluteFill>
      {scene.media.type === "image" && scene.media.src ? (
        <Img src={src(scene.media.src)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.62) saturate(1.05)" }} />
      ) : scene.media.type === "video" && scene.media.src ? (
        <OffthreadVideo src={src(scene.media.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.62)" }} />
      ) : (
        <AbsoluteFill style={{ background: design.palette.bg }} />
      )}

      {cue ? (
        <CueText cue={cue} style={captions.style} design={design} s={s} bottom={bottom} />
      ) : null}
    </AbsoluteFill>
  );
};

const CueText: React.FC<{
  cue: { start: number; end: number; text: string; highlight?: string };
  style: string;
  design: DesignTokensT;
  s: number;
  bottom: number;
}> = ({ cue, style, design, s, bottom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame / fps;
  const dur = cue.end - cue.start;
  const p = Math.min(1, Math.max(0, (local - cue.start) / Math.max(0.001, dur)));
  const words = cue.text.split(" ");

  const wrap: React.CSSProperties = {
    position: "absolute",
    left: 0,
    right: 0,
    bottom,
    display: "flex",
    justifyContent: "center",
    padding: `0 ${90 * s}px`,
  };

  if (style === "karaoke") {
    const activeIdx = Math.min(words.length - 1, Math.floor(p * words.length));
    return (
      <div style={wrap}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: `${12 * s}px`, justifyContent: "center", maxWidth: 1500 * s }}>
          {words.map((w, i) => (
            <span
              key={i}
              style={{
                fontFamily: design.fonts.heading,
                fontWeight: 800,
                fontSize: design.type.caption * s,
                textTransform: "uppercase",
                letterSpacing: `${1 * s}px`,
                color: i <= activeIdx ? design.palette.text : hex2rgba(design.palette.text, 0.28),
                transform: `scale(${i === activeIdx ? 1.08 : 1})`,
                textShadow: i === activeIdx ? `0 0 ${30 * s}px ${hex2rgba(design.palette.accent, 0.8)}` : "none",
                display: "inline-block",
              }}
            >
              {w}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (style === "boxed") {
    return (
      <div style={wrap}>
        <div
          style={{
            background: design.palette.accent,
            color: design.palette.bg,
            fontFamily: design.fonts.heading,
            fontWeight: 800,
            fontSize: design.type.caption * s,
            padding: `${14 * s}px ${30 * s}px`,
            borderRadius: 10 * s,
            transform: `scale(${Math.min(1, p * 6)})`,
          }}
        >
          {cue.text}
        </div>
      </div>
    );
  }

  if (style === "underline") {
    return (
      <div style={wrap}>
        <div style={{ position: "relative", fontFamily: design.fonts.heading, fontWeight: 800, fontSize: design.type.caption * s, color: design.palette.text }}>
          {cue.text}
          <div style={{ position: "absolute", left: 0, bottom: -6 * s, height: 7 * s, width: `${p * 100}%`, background: design.palette.accent2, borderRadius: 999 }} />
        </div>
      </div>
    );
  }

  if (style === "scriptword") {
    return (
      <div style={{ ...wrap, flexDirection: "column", alignItems: "center", gap: 8 * s }}>
        <div style={{ fontFamily: design.fonts.heading, fontWeight: 800, fontSize: design.type.caption * s, color: design.palette.text, textAlign: "center" }}>
          {cue.text}
        </div>
        {cue.highlight ? (
          <div style={{ fontFamily: design.fonts.script, fontSize: design.type.caption * 1.5 * s, color: design.palette.danger, textShadow: `0 0 34px ${hex2rgba(design.palette.danger, 0.9)}`, transform: `rotate(-2deg) scale(${Math.min(1, p * 4)})` }}>
            {cue.highlight}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div style={wrap}>
      <div style={{ fontFamily: design.fonts.heading, fontWeight: 800, fontSize: design.type.caption * s, color: design.palette.text, textAlign: "center", textShadow: `0 6px 30px ${hex2rgba("#000000", 0.85)}`, opacity: Math.min(1, p * 5) }}>
        {cue.text}
      </div>
    </div>
  );
};

export { Sequence };
