/**
 * GLSL shader stage.
 *
 * A second language in the core: every agent can request a `shader` scene and the
 * engine compiles raw GLSL ES (fragment + vertex) on the GPU through three.js.
 * Used for gradient meshes, noise fields, light leaks, liquid/glass backgrounds —
 * the things CSS and SVG cannot do, without pulling in another library.
 *
 * Uniforms provided to every shader automatically:
 *   uTime      seconds since the shot started (0..duration)
 *   uProgress  0..1 across the shot
 *   uResolution vec2(w, h)
 *   uColorA/B/C design palette colours
 */
import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import type { ShaderSceneT } from "../schema";

/** Reusable GLSL chunks agents can compose from. */
export const GLSL_LIB = {
  hash: `
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123); }
  `,
  noise: `
    float noise(vec2 p){
      vec2 i = floor(p); vec2 f = fract(p);
      vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash(i+vec2(0,0)), hash(i+vec2(1,0)), u.x),
                 mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
    }
    float fbm(vec2 p){
      float v = 0.0; float a = 0.5;
      for(int i=0;i<6;i++){ v += a*noise(p); p *= 2.02; a *= 0.5; }
      return v;
    }
  `,
  vignette: `
    float vig(vec2 uv, float soft){ vec2 d = uv - 0.5; return 1.0 - smoothstep(0.25, 0.5*soft, length(d)); }
  `,
};

const DEFAULT_FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uProgress;
uniform vec2  uResolution;
uniform vec3  uColorA;
uniform vec3  uColorB;
uniform vec3  uColorC;

${GLSL_LIB.hash}
${GLSL_LIB.noise}
${GLSL_LIB.vignette}

void main(){
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uResolution.x/max(uResolution.y,1.0), 1.0);
  float n = fbm(p * 2.4 + vec2(uTime * 0.16, uTime * 0.1));
  float rings = smoothstep(0.42, 0.5, sin(length(p) * 9.0 - uTime * 2.2) * 0.5 + 0.5);
  vec3 col = mix(uColorA, uColorB, n);
  col = mix(col, uColorC, rings * 0.45 * uProgress);
  col *= vig(uv, 1.25);
  col += 0.045 * (hash(uv * uResolution + uTime) - 0.5);
  gl_FragColor = vec4(col, 1.0);
}
`;

const VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const ShaderPlane: React.FC<{ scene: ShaderSceneT; durationInFrames: number }> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const fovDeg = 50;   // three.js default PerspectiveCamera fov, used by ThreeCanvas
  const camDist = 5;   // ThreeCanvas default camera z

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uResolution: { value: new THREE.Vector2(width, height) },
      uColorA: { value: new THREE.Color(scene.colors[0] ?? "#070a12") },
      uColorB: { value: new THREE.Color(scene.colors[1] ?? "#1e3a8a") },
      uColorC: { value: new THREE.Color(scene.colors[2] ?? "#38bdf8") },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scene.colors.join(","), width, height]
  );

  // Mutate uniforms per frame — deterministic because frame is the only input.
  uniforms.uTime.value = frame / fps;
  uniforms.uProgress.value = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateRight: "clamp" });

  const frag = scene.fragment ?? DEFAULT_FRAG;

  // Cover the full camera frustum: visible height at z=0 is 2*tan(fov/2)*dist.
  const aspect = width / height;
  const coverH = 2 * Math.tan(((fovDeg / 2) * Math.PI) / 180) * camDist * 1.35;
  const coverW = coverH * aspect;

  return (
    <mesh position={[0, 0, 0]} scale={[coverW, coverH, 1]}>
      <planeGeometry args={[1, 1, 1, 1]} />
      <shaderMaterial vertexShader={scene.vertex ?? VERT} fragmentShader={frag} uniforms={uniforms} depthWrite={false} />
    </mesh>
  );
};

export const ShaderStage: React.FC<{ scene: ShaderSceneT; width: number; height: number; durationInFrames: number }> = ({
  scene,
  width,
  height,
  durationInFrames,
}) => (
  <div style={{ position: "absolute", inset: 0 }}>
    <ThreeCanvas width={width} height={height} style={{ width: "100%", height: "100%" }} gl={{ antialias: false }}>
      <ShaderPlane scene={scene} durationInFrames={durationInFrames} />
    </ThreeCanvas>
  </div>
);

export { DEFAULT_FRAG };
