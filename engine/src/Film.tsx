/**
 * Film — the one composition every video in this repo renders through.
 *
 * Input: a FilmSpec (engine/public/api/film.json or a project spec).
 * Output: a deterministic React tree of scenes, transitions, captions, HUD and audio.
 */
import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  Series,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  random,
  staticFile as resolveStatic,
} from "remotion";
import type { FilmSpecT, ShotT, DesignTokensT } from "./schema";
import { resolveSize } from "./schema";
import { ensureFonts } from "./lib/fonts";
import { ThreeStage } from "./three/ThreeStage";
import { ShaderStage } from "./three/ShaderStage";
import {
  TitleSceneView,
  TextSceneView,
  StatSceneView,
  ImageSceneView,
  VideoSceneView,
  ChartSceneView,
  ShapeSceneView,
  CodeSceneView,
  OutroSceneView,
  CaptionsView,
} from "./components/scenes";

const media = (p: string) => {
  if (/^https?:\/\//.test(p) || p.startsWith("data:")) return p;
  try {
    return resolveStatic(p);
  } catch {
    return p;
  }
};

const hex2rgba = (hex: string, a: number) => {
  const h = hex.replace("#", "");
  const f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return `rgba(${parseInt(f.slice(0, 2), 16)},${parseInt(f.slice(2, 4), 16)},${parseInt(f.slice(4, 6), 16)},${a})`;
};

/** Merge a scene's partial design override over the film tokens. */
function mergeDesign(base: DesignTokensT, override?: Partial<DesignTokensT>): DesignTokensT {
  if (!override) return base;
  return {
    ...base,
    ...override,
    palette: { ...base.palette, ...(override.palette ?? {}) } as DesignTokensT["palette"],
    fonts: { ...base.fonts, ...(override.fonts ?? {}) } as DesignTokensT["fonts"],
    type: { ...base.type, ...(override.type ?? {}) } as DesignTokensT["type"],
  };
}

/* --------------------------------------------------------------- transitions */

const TransitionWrap: React.FC<{
  shot: ShotT;
  durationInFrames: number;
  children: React.ReactNode;
}> = ({ shot, durationInFrames, children }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const kind = shot.transition;
  if (kind === "none") return <>{children}</>;

  const maxIn = Math.min(Math.round(fps * 0.4), Math.floor(durationInFrames / 3));
  const maxOut = Math.min(Math.round(fps * 0.4), Math.floor(durationInFrames / 3));
  const inP = interpolate(frame, [0, Math.max(1, maxIn)], [0, 1], { extrapolateRight: "clamp", easing: (t) => 1 - Math.pow(1 - t, 3) });
  const outP = interpolate(frame, [durationInFrames - maxOut, durationInFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  let style: React.CSSProperties = {};
  let clip = 1;

  switch (kind) {
    case "fade":
      style = { opacity: Math.min(inP, 1 - outP) };
      break;
    case "slideLeft":
      style = { transform: `translateX(${(1 - inP) * width * 0.16 - outP * width * 0.1}px)`, opacity: Math.min(inP * 1.4, 1 - outP) };
      break;
    case "slideUp":
      style = { transform: `translateY(${(1 - inP) * height * 0.16 - outP * height * 0.08}px)`, opacity: Math.min(inP * 1.4, 1 - outP) };
      break;
    case "wipeRight":
      clip = inP;
      style = { clipPath: `inset(0 ${(1 - clip) * 100}% 0 0)` };
      break;
    case "iris":
      style = { clipPath: `circle(${inP * 78}% at 50% 50%)` };
      break;
    case "zoomBlur":
      style = {
        transform: `scale(${1.06 - inP * 0.06 + outP * 0.05})`,
        filter: `blur(${(1 - inP) * 14 + outP * 10}px)`,
        opacity: Math.min(inP, 1 - outP),
      };
      break;
    case "whip":
      style = {
        transform: `translateX(${(1 - inP) * width * 0.7}px) scaleX(${1 + (1 - inP) * 0.4})`,
        filter: `blur(${(1 - inP) * 22}px)`,
      };
      break;
    case "flash":
      style = { opacity: Math.min(1, inP * 2) };
      break;
    default:
      break;
  }

  return (
    <AbsoluteFill style={{ ...style, overflow: "hidden" }}>
      {children}
      {kind === "flash" ? (
        <AbsoluteFill
          style={{
            background: "#ffffff",
            opacity: interpolate(inP, [0, 1], [0.95, 0], { extrapolateRight: "clamp" }),
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- scene router */

const SceneView: React.FC<{
  shot: ShotT;
  design: DesignTokensT;
  spec: FilmSpecT;
  width: number;
  height: number;
}> = ({ shot, design, spec, width, height }) => {
  const sceneDesign = "design" in shot.scene ? (shot.scene.design as Partial<DesignTokensT> | undefined) : undefined;
  const d = mergeDesign(design, sceneDesign);
  const dur = shot.durationInFrames;
  const scene = shot.scene;

  switch (scene.kind) {
    case "three":
      return (
        <AbsoluteFill>
          <ThreeStage scene={scene} width={width} height={height} durationInFrames={dur} />
          {scene.headline ? <HeadlineOverlay text={scene.headline} design={d} /> : null}
        </AbsoluteFill>
      );
    case "shader":
      return (
        <AbsoluteFill>
          <ShaderStage scene={scene} width={width} height={height} durationInFrames={dur} />
          {scene.headline ? <HeadlineOverlay text={scene.headline} design={d} /> : null}
        </AbsoluteFill>
      );
    case "title":
      return <TitleSceneView scene={scene} design={d} durationInFrames={dur} />;
    case "text":
      return <TextSceneView scene={scene} design={d} durationInFrames={dur} />;
    case "stat":
      return <StatSceneView scene={scene} design={d} durationInFrames={dur} />;
    case "image":
      return <ImageSceneView scene={scene} design={d} durationInFrames={dur} />;
    case "video":
      return <VideoSceneView scene={scene} design={d} />;
    case "chart":
      return <ChartSceneView scene={scene} design={d} durationInFrames={dur} />;
    case "shape":
      return <ShapeSceneView scene={scene} design={d} />;
    case "code":
      return <CodeSceneView scene={scene} design={d} />;
    case "captions":
      return <CaptionsView scene={scene} design={d} captions={spec.captions} shotStart={shot.from} />;
    case "outro":
      return <OutroSceneView scene={scene} design={d} />;
    default:
      return <AbsoluteFill style={{ background: d.palette.bg }} />;
  }
};

const HeadlineOverlay: React.FC<{ text: string; design: DesignTokensT }> = ({ text, design }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const r = interpolate(frame, [6, 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: "9%" }}>
      <div
        style={{
          fontFamily: design.fonts.heading,
          fontWeight: 800,
          fontSize: design.type.h2 * 0.68,
          letterSpacing: "-0.03em",
          color: design.palette.text,
          textAlign: "center",
          opacity: r,
          transform: `translateY(${(1 - r) * 40}px)`,
          textShadow: `0 10px 60px ${hex2rgba(design.palette.bg, 0.95)}`,
          padding: "0 8%",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- HUD */

const Hud: React.FC<{ spec: FilmSpecT }> = ({ spec }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();
  const d = spec.design;
  const p = frame / durationInFrames;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {spec.hud.label ? (
        <div style={{ position: "absolute", top: 44, left: 56, fontFamily: d.fonts.mono, fontSize: Math.max(12, height * 0.014), letterSpacing: "0.24em", textTransform: "uppercase", color: hex2rgba(d.palette.text, 0.5) }}>
          {spec.hud.label}
        </div>
      ) : null}
      {spec.hud.progressBar ? (
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: Math.max(3, height * 0.003) }}>
          <div style={{ width: `${p * 100}%`, height: "100%", background: `linear-gradient(90deg, ${d.palette.accent}, ${d.palette.accent2})` }} />
        </div>
      ) : null}
      <div style={{ position: "absolute", top: 40, right: 56, fontFamily: d.fonts.mono, fontSize: Math.max(11, height * 0.012), color: hex2rgba(d.palette.muted, 0.4) }}>
        {String(Math.floor(frame)).padStart(4, "0")}f
      </div>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- grain */

const Grain: React.FC<{ amount: number }> = ({ amount }) => {
  const frame = useCurrentFrame();
  if (amount <= 0) return null;
  const seed = Math.floor(random(`grain-${frame}`) * 1000);
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: amount,
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' seed='${seed}'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`,
        mixBlendMode: "overlay",
      }}
    />
  );
};

const Vignette: React.FC<{ amount: number }> = ({ amount }) => {
  if (amount <= 0) return null;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        boxShadow: `inset 0 0 ${22 * amount}vmax ${hex2rgba("#000000", Math.min(0.85, amount))}`,
      }}
    />
  );
};

/* --------------------------------------------------------------- film */

export const Film: React.FC<FilmSpecT> = (spec) => {
  const { width, height, durationInFrames, fps } = useVideoConfig();
  ensureFonts();
  const d = spec.design;

  return (
    <AbsoluteFill style={{ background: d.palette.bg }}>
      <Series>
        {spec.shots.map((shot, i) => (
          <Series.Sequence key={shot.id} durationInFrames={shot.durationInFrames} name={`${shot.id} · ${shot.scene.kind}`}>
            <TransitionWrap shot={shot} durationInFrames={shot.durationInFrames}>
              <SceneView shot={shot} design={d} spec={spec} width={width} height={height} />
            </TransitionWrap>
          </Series.Sequence>
        ))}
      </Series>

      <Hud spec={spec} />
      <Vignette amount={d.vignette} />
      <Grain amount={d.grain} />

      {/* Music bed + narration: each track is placed absolutely on the timeline. */}
      {spec.music ? (
        <Sequence from={0} durationInFrames={durationInFrames}>
          <Audio src={media(spec.music.src)} volume={spec.music.volume} loop={spec.music.loop} startFrom={Math.round(spec.music.startFrom * fps)} />
        </Sequence>
      ) : null}
      {spec.audio.map((a, i) => {
        const from = Math.round(a.startFrom * fps);
        return (
          <Sequence key={`${a.src}-${i}`} from={from}>
            <Audio src={media(a.src)} volume={a.volume} />
          </Sequence>
        );
      })}

      {/* Optional film-level caption track drawn above everything. */}
      {spec.captions.cues.length > 0 && !spec.shots.some((s) => s.scene.kind === "captions") ? (
        <GlobalCaptions spec={spec} />
      ) : null}
    </AbsoluteFill>
  );
};

const GlobalCaptions: React.FC<{ spec: FilmSpecT }> = ({ spec }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;
  const cue = spec.captions.cues.find((c) => t >= c.start && t <= c.end);
  if (!cue) return null;
  const d = spec.design;
  const s = height / 1080;
  const words = cue.text.split(" ");
  const p = (t - cue.start) / Math.max(0.001, cue.end - cue.start);
  const active = Math.min(words.length - 1, Math.floor(p * words.length));
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", paddingBottom: spec.captions.safeZone * height }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 * s, justifyContent: "center", padding: `0 ${70 * s}px` }}>
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              fontFamily: d.fonts.heading,
              fontWeight: 800,
              fontSize: d.type.caption * s,
              textTransform: "uppercase",
              color: i <= active ? d.palette.text : hex2rgba(d.palette.text, 0.3),
              textShadow: i === active ? `0 0 ${26 * s}px ${hex2rgba(d.palette.accent, 0.75)}` : `0 4px 22px ${hex2rgba("#000", 0.8)}`,
              display: "inline-block",
            }}
          >
            {w}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export { resolveSize };
