/**
 * FilmSpec — the single typed contract shared by every agent.
 *
 * Before this file, each agent handed off free-form markdown and each style skill
 * invented its own renderer. Now: Orchestrator -> Creative Director -> Motion
 * Designer -> Builder all read and write ONE validated TypeScript schema, and the
 * Remotion engine renders it. Anything invalid fails at build time, not at render.
 *
 * Validate with:  npm run build-props -- <spec.json>
 */
import { z } from "zod";

/* ------------------------------------------------------------------ primitives */

export const Hex = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, "Expected a hex colour like #38bdf8");

const Unit = z.number().min(0).max(1);

export const Vec3 = z.tuple([z.number(), z.number(), z.number()]);

/** Aspect presets used across the agent system. */
export const ASPECTS = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
  "21:9": { width: 2560, height: 1080 },
} as const;

export type Aspect = keyof typeof ASPECTS;

/**
 * Zod note: schemas with .default() accept a looser INPUT type than they produce.
 *   *Input  → what an agent may hand-author (fields with defaults are optional)
 *   *T      → what components consume (every default resolved)
 * Always type hand-written specs with the *Input variants.
 */
export type EaseNameT = z.infer<typeof EaseName>;
export type TransitionNameT = z.infer<typeof TransitionName>;
export type KeyframeT = z.output<typeof Keyframe>;
export type KeyframeInput = z.input<typeof Keyframe>;

/* ------------------------------------------------------------------ design */

export const DesignTokens = z.object({
  palette: z.object({
    bg: Hex.default("#070a12"),
    surface: Hex.default("#111a2e"),
    text: Hex.default("#f8fafc"),
    muted: Hex.default("#94a3b8"),
    accent: Hex.default("#38bdf8"),
    accent2: Hex.default("#f97316"),
    danger: Hex.default("#ef4444"),
    success: Hex.default("#22c55e"),
  })
    .prefault({}),
  fonts: z
    .object({
      heading: z.string().default("PlusJakartaSans"),
      body: z.string().default("PlusJakartaSans"),
      mono: z.string().default("JetBrainsMono"),
      script: z.string().default("KaushanScript"),
    })
    .prefault({}),
  /** Base type scale in px at 1080p; the engine scales to any canvas height. */
  type: z
    .object({
      h1: z.number().default(132),
      h2: z.number().default(88),
      h3: z.number().default(58),
      body: z.number().default(34),
      caption: z.number().default(40),
      label: z.number().default(24),
    })
    .prefault({}),
  radius: z.number().default(18),
  grain: Unit.default(0.05),
  vignette: Unit.default(0.35),
});

export type DesignTokensT = z.output<typeof DesignTokens>;

/* ------------------------------------------------------------------ motion */

export const EaseName = z.enum([
  "linear",
  "easeInOut",
  "easeOut",
  "easeIn",
  "backOut",
  "expoOut",
  "circOut",
  "elasticOut",
  "steps",
]);

export const TransitionName = z.enum([
  "none",
  "fade",
  "slideLeft",
  "slideUp",
  "wipeRight",
  "iris",
  "zoomBlur",
  "whip",
  "flash",
]);

/** A keyframed property value on a 0..1 shot progress axis. */
export const Keyframe = z.object({
  at: Unit,
  value: z.number(),
  ease: EaseName.default("easeInOut"),
});

/* ------------------------------------------------------------------ 3D */

export const Geometry = z.enum([
  "box",
  "roundedBox",
  "sphere",
  "torus",
  "torusKnot",
  "cylinder",
  "cone",
  "plane",
  "ring",
  "icosahedron",
  "card",
  "phone",
  "coins",
  "grid",
  "particles",
]);

export const ThreeObject = z.object({
  id: z.string(),
  geometry: Geometry,
  /** World position in three.js units. */
  position: Vec3.default([0, 0, 0]),
  rotation: Vec3.default([0, 0, 0]),
  scale: Vec3.default([1, 1, 1]),
  args: z.array(z.number()).default([]),
  material: z
    .object({
      color: Hex.default("#cbd5e1"),
      metalness: Unit.default(0.35),
      roughness: Unit.default(0.45),
      emissive: Hex.optional(),
      emissiveIntensity: z.number().default(1),
      opacity: Unit.default(1),
      wireframe: z.boolean().default(false),
    })
    .prefault({}),
  /** Procedural motion evaluated per frame — pure function of t. */
  motion: z
    .object({
      spin: Vec3.default([0, 0, 0]),
      floatAmp: z.number().default(0),
      floatSpeed: z.number().default(1),
      bob: z.number().default(0),
      popIn: z.boolean().default(true),
    })
    .prefault({}),
});

const SceneBase = {
  id: z.string(),
  /** Optional design override merged over the film-level tokens. */
  design: DesignTokens.partial().optional(),
};

export const ThreeScene = z.object({
  ...SceneBase,
  kind: z.literal("three"),
  objects: z.array(ThreeObject).min(1),
  camera: z
    .object({
      position: Vec3.default([0, 1.2, 7]),
      fov: z.number().default(42),
      lookAt: Vec3.default([0, 0, 0]),
      orbit: z.number().default(0.15),
      dolly: z.number().default(0.6),
    })
    .prefault({}),
  lights: z
    .object({
      ambient: z.number().default(0.55),
      key: z.number().default(2.2),
      rim: Hex.default("#38bdf8"),
      rimIntensity: z.number().default(1.4),
    })
    .prefault({}),
  environment: z.enum(["studio", "sunset", "night", "none"]).default("studio"),
  background: z.union([Hex, z.literal("transparent")]).default("transparent"),
  ground: z.boolean().default(true),
  /** 2D overlay drawn in the same frame (headline baked over 3D). */
  headline: z.string().optional(),
});

/* ------------------------------------------------------------------ scenes */

export const TitleScene = z.object({
  ...SceneBase,
  kind: z.literal("title"),
  kicker: z.string().optional(),
  title: z.string(),
  subtitle: z.string().optional(),
  align: z.enum(["left", "center"]).default("center"),
  /** Word-by-word reveal like the viral type edits. */
  wordStagger: z.boolean().default(true),
});

export const TextScene = z.object({
  ...SceneBase,
  kind: z.literal("text"),
  /** Big stacked lines. */
  lines: z.array(z.string()).min(1),
  highlight: z.string().optional(),
  align: z.enum(["left", "center"]).default("left"),
  size: z.enum(["h1", "h2", "h3"]).default("h2"),
  underline: z.number().default(0),
});

export const StatScene = z.object({
  ...SceneBase,
  kind: z.literal("stat"),
  value: z.number(),
  prefix: z.string().default(""),
  suffix: z.string().default(""),
  decimals: z.number().default(0),
  label: z.string(),
  /** Odometer count-up. */
  countUp: z.boolean().default(true),
});

export const ImageScene = z.object({
  ...SceneBase,
  kind: z.literal("image"),
  src: z.string(),
  fit: z.enum(["cover", "contain"]).default("cover"),
  kenBurns: z.number().default(0.08),
  overlay: Unit.default(0.4),
  caption: z.string().optional(),
});

/**
 * One contiguous piece of a source file. `start`/`end` are source seconds.
 * A cut plan's keep ranges map straight onto these.
 */
export const VideoSegment = z.object({
  /** Seconds into the source where this piece starts. */
  start: z.number().min(0),
  /** Seconds into the source where it ends. Omit to run to the source's end. */
  end: z.number().min(0).optional(),
  /** Playback rate for this piece (0.5 = half speed). */
  speed: z.number().min(0.1).max(4).default(1),
  /**
   * Play this piece's audio too, trimmed in sync with the picture. This is what
   * makes a cut list keep its sound: each keep range carries its own audio.
   * `volume` is 0–1 (use the film-level `audio` tracks for music beds).
   */
  audio: z.object({ volume: z.number().min(0).max(1).default(1) }).optional(),
});

export const VideoScene = z.object({
  ...SceneBase,
  kind: z.literal("video"),
  src: z.string(),
  startFrom: z.number().default(0),
  /** Source seconds to stop at. Omit to play to the source's end. */
  trimAfter: z.number().min(0).optional(),
  /**
   * Disjoint pieces cut from `src` and played back-to-back, each with its own
   * speed. This is how an edit (cut list) renders in a single scene — no
   * pre-render of the joined file needed. When `segments` is set, `startFrom`
   * and `trimAfter` are ignored.
   */
  segments: z.array(VideoSegment).optional(),
  muted: z.boolean().default(true),
  volume: z.number().default(0),
  fit: z.enum(["cover", "contain"]).default("cover"),
  caption: z.string().optional(),
});

export const ChartScene = z.object({
  ...SceneBase,
  kind: z.literal("chart"),
  chart: z.enum(["bars", "line", "donut", "progress"]),
  data: z
    .array(z.object({ label: z.string(), value: z.number(), color: Hex.optional() }))
    .min(1),
  title: z.string().optional(),
  unit: z.string().default(""),
  max: z.number().optional(),
});

export const ShapeScene = z.object({
  ...SceneBase,
  kind: z.literal("shape"),
  shapes: z
    .array(
      z.object({
        type: z.enum(["circle", "rect", "triangle", "line", "ring", "cross"]),
        x: z.number(),
        y: z.number(),
        size: z.number(),
        color: Hex,
        stroke: z.boolean().default(false),
        rotate: z.number().default(0),
        delay: Unit.default(0),
        opacity: Unit.default(1),
      })
    )
    .min(1),
  headline: z.string().optional(),
});

export const CodeScene = z.object({
  ...SceneBase,
  kind: z.literal("code"),
  filename: z.string().optional(),
  code: z.string(),
  language: z.string().default("ts"),
  /** Chars revealed per second; 0 = show all. */
  typeSpeed: z.number().default(48),
  title: z.string().optional(),
});

export const CaptionScene = z.object({
  ...SceneBase,
  kind: z.literal("captions"),
  /** Renders the film-level caption track word-synced over this scene's media. */
  media: z
    .object({
      type: z.enum(["image", "video", "color"]),
      src: z.string().optional(),
    })
    .prefault({ type: "color" }),
  style: z.enum(["bold", "karaoke", "underline", "boxed", "scriptword"]).default("karaoke"),
});

export const ShaderScene = z.object({
  ...SceneBase,
  kind: z.literal("shader"),
  /** Raw GLSL ES fragment shader. Receives uTime, uProgress, uResolution, uColorA/B/C. */
  fragment: z.string().optional(),
  vertex: z.string().optional(),
  colors: z.array(Hex).min(1).max(3).default(() => ["#070a12", "#1e3a8a", "#38bdf8"]),
  headline: z.string().optional(),
});

export const OutroScene = z.object({
  ...SceneBase,
  kind: z.literal("outro"),
  title: z.string(),
  cta: z.string().optional(),
  logo: z.string().optional(),
});

export const Scene = z.discriminatedUnion("kind", [
  ThreeScene,
  TitleScene,
  TextScene,
  StatScene,
  ImageScene,
  VideoScene,
  ChartScene,
  ShapeScene,
  CodeScene,
  CaptionScene,
  ShaderScene,
  OutroScene,
]);

// … and type exports (for components that consume them).
export type ThreeSceneT = z.infer<typeof ThreeScene>;
export type ThreeObjectT = z.infer<typeof ThreeObject>;
export type TitleSceneT = z.infer<typeof TitleScene>;
export type TextSceneT = z.infer<typeof TextScene>;
export type StatSceneT = z.infer<typeof StatScene>;
export type ImageSceneT = z.infer<typeof ImageScene>;
export type VideoSceneT = z.infer<typeof VideoScene>;
export type ChartSceneT = z.infer<typeof ChartScene>;
export type ShapeSceneT = z.infer<typeof ShapeScene>;
export type CodeSceneT = z.infer<typeof CodeScene>;
export type CaptionSceneT = z.infer<typeof CaptionScene>;
export type OutroSceneT = z.infer<typeof OutroScene>;
export type ShaderSceneT = z.infer<typeof ShaderScene>;
export type SceneT = z.infer<typeof Scene>;

/* ------------------------------------------------------------------ shots */

export const Shot = z.object({
  id: z.string(),
  from: z.number().int().min(0),
  durationInFrames: z.number().int().min(1),
  scene: Scene,
  transition: TransitionName.default("fade"),
  /** Optional camera shake amplitude in px. */
  cameraShake: z.number().default(0),
});

/* ------------------------------------------------------------------ captions */

export const CaptionStyle = z.enum(["bold", "karaoke", "underline", "boxed", "scriptword"]);

export const Captions = z
  .object({
    /** SRT path relative to engine/public, or inline cues from the Caption Agent. */
    srt: z.string().optional(),
    cues: z
      .array(
        z.object({
          start: z.number(),
          end: z.number(),
          text: z.string(),
          highlight: z.string().optional(),
        })
      )
      .default([]),
    style: CaptionStyle.default("karaoke"),
    position: z.enum(["bottom", "center", "top"]).default("bottom"),
    safeZone: z.number().default(0.12),
    maxWordsPerCue: z.number().default(6),
  })
  .prefault({});

/* ------------------------------------------------------------------ film */

export const AudioTrack = z.object({
  src: z.string(),
  volume: z.number().default(1),
  startFrom: z.number().default(0),
  fadeIn: z.number().default(0),
  fadeOut: z.number().default(0),
  loop: z.boolean().default(false),
});

export const FilmSpec = z.object({
  $schema: z.string().optional(),
  version: z.literal("1.0").default("1.0"),
  meta: z.object({
    slug: z.string(),
    title: z.string(),
    fps: z.number().int().min(1).max(120).default(30),
    aspect: z.enum(["16:9", "9:16", "1:1", "4:5", "21:9"]).default("16:9"),
    /** Optional explicit size; overrides aspect. */
    width: z.number().optional(),
    height: z.number().optional(),
    styleKit: z.string().optional(),
    generator: z.string().default("video-editing-agent"),
  }),
  design: DesignTokens.prefault(() => DesignTokens.parse({})),
  shots: z.array(Shot).min(1),
  captions: Captions,
  audio: z.array(AudioTrack).default([]),
  music: AudioTrack.optional(),
  hud: z
    .object({
      show: z.boolean().default(false),
      label: z.string().optional(),
      progressBar: z.boolean().default(false),
    })
    .prefault({}),
});

export type FilmSpecT = z.output<typeof FilmSpec>;
export type FilmSpecInput = z.input<typeof FilmSpec>;
export type ShotInput = z.input<typeof Shot>;
export type ShotT = z.infer<typeof Shot>;
export type CaptionsT = z.infer<typeof Captions>;
export type AudioTrackT = z.infer<typeof AudioTrack>;

/* ------------------------------------------------------------------ helpers */

/** Resolve final canvas size from aspect / explicit dimensions. */
export function resolveSize(spec: FilmSpecT): { width: number; height: number } {
  if (spec.meta.width && spec.meta.height) {
    return { width: spec.meta.width, height: spec.meta.height };
  }
  const a = ASPECTS[spec.meta.aspect];
  return { width: a.width, height: a.height };
}

/** Total length in frames = furthest shot end. */
export function totalFrames(spec: FilmSpecT): number {
  return spec.shots.reduce((max, s) => Math.max(max, s.from + s.durationInFrames), 0);
}

/** Validate and normalise an unknown JSON payload into a FilmSpec. */
export function parseFilmSpec(raw: unknown): FilmSpecT {
  return FilmSpec.parse(raw);
}

/** Type guard used by the Remotion composition. */
export function isFilmSpec(raw: unknown): raw is FilmSpecT {
  return FilmSpec.safeParse(raw).success;
}
