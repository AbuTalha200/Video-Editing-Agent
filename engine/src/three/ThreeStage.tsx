/**
 * Three.js layer for the shared engine.
 *
 * This is the "3.js" integration the whole agent system now shares: a declarative
 * object -> <mesh> compiler plus a small library of procedural primitives
 * (cards, phones, coins, particle fields) so any scene can ask for real 3D
 * without a per-style skill shipping its own copy of three.js.
 *
 * Rendering is driven by <ThreeCanvas> from @remotion/three, which uses
 * useCurrentFrame() internally — so every transform here stays a pure function
 * of `t` and remains deterministic across parallel render processes.
 */
import React, { useMemo, useRef } from "react";
import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { PerspectiveCamera } from "@react-three/drei";
import type { ThreeObjectT, ThreeSceneT } from "../schema";
import { seeded } from "../lib/anim";

/* --------------------------------------------------------------- geometry */

function makeGeometry(obj: ThreeObjectT): THREE.BufferGeometry {
  const a = obj.args;
  const n = (i: number, d: number) => (a[i] !== undefined ? a[i]! : d);
  switch (obj.geometry) {
    case "box":
      return new THREE.BoxGeometry(n(0, 1), n(1, 1), n(2, 1));
    case "roundedBox": {
      const w = n(0, 1.4);
      const h = n(1, 1.9);
      const d = n(2, 0.08);
      const r = n(3, 0.12);
      return roundedBoxGeometry(w, h, d, r);
    }
    case "sphere":
      return new THREE.SphereGeometry(n(0, 0.7), n(1, 64), n(2, 48));
    case "torus":
      return new THREE.TorusGeometry(n(0, 0.8), n(1, 0.26), 40, 96);
    case "torusKnot":
      return new THREE.TorusKnotGeometry(n(0, 0.55), n(1, 0.16), 160, 32);
    case "cylinder":
      return new THREE.CylinderGeometry(n(0, 0.6), n(1, 0.6), n(2, 1.2), n(3, 72));
    case "cone":
      return new THREE.ConeGeometry(n(0, 0.7), n(1, 1.4), 64);
    case "plane":
      return new THREE.PlaneGeometry(n(0, 4), n(1, 2.4));
    case "ring":
      return new THREE.RingGeometry(n(0, 0.4), n(1, 0.8), 96);
    case "icosahedron":
      return new THREE.IcosahedronGeometry(n(0, 0.8), n(1, 1));
    case "card":
      return roundedBoxGeometry(1.5, 2.05, 0.06, 0.14);
    case "phone":
      return roundedBoxGeometry(1.16, 2.3, 0.11, 0.2);
    case "coins":
      return new THREE.CylinderGeometry(0.34, 0.34, 0.08, 56);
    case "grid":
      return new THREE.PlaneGeometry(14, 14);
    case "particles":
      return new THREE.BufferGeometry();
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

/** Rounded box built from an extruded rounded-rect shape (no addon import). */
function roundedBoxGeometry(width: number, height: number, depth: number, radius: number): THREE.BufferGeometry {
  const r = Math.min(radius, Math.min(width, height) / 2);
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.03, depth / 3),
    bevelSize: Math.min(0.03, r / 4),
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

/* --------------------------------------------------------------- particles */

function ParticleField({ count = 260, radius = 7, color = "#7dd3fc" }: { count?: number; radius?: number; color?: string }) {
  const frame = useCurrentFrame();
  const geo = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = seeded("p-t", i) * Math.PI * 2;
      const phi = Math.acos(2 * seeded("p-p", i) - 1);
      const r = radius * (0.55 + seeded("p-r", i) * 0.45);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.55;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, [count, radius]);
  return (
    <points geometry={geo} rotation={[0, frame * 0.0022, 0]}>
      <pointsMaterial size={0.055} color={color} transparent opacity={0.75} sizeAttenuation depthWrite={false} />
    </points>
  );
}

/* --------------------------------------------------------------- one object */

const MeshObject: React.FC<{ obj: ThreeObjectT; fps: number }> = ({ obj, fps }) => {
  const frame = useCurrentFrame();
  const geo = useMemo(() => makeGeometry(obj), [obj]);
  const seconds = frame / fps;

  // Pure-function motion.
  const spin = obj.motion.spin;
  const rotY = obj.rotation[1] + spin[1] * seconds;
  const rotX = obj.rotation[0] + spin[0] * seconds;
  const rotZ = obj.rotation[2] + spin[2] * seconds;

  const bob = obj.motion.bob * Math.sin(seconds * Math.PI * 1.15);
  const floatY = obj.motion.floatAmp * Math.sin(seconds * obj.motion.floatSpeed * Math.PI * 2);
  const posY = obj.position[1] + bob + floatY;

  // Pop-in entrance: scale 0 -> 1 with spring-ish ease.
  const pop = obj.motion.popIn
    ? interpolate(seconds, [0, 0.5], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: (t) => 1 - Math.pow(1 - t, 3),
      })
    : 1;

  const mat = obj.material;

  return (
    <mesh
      geometry={obj.geometry === "particles" ? undefined : geo}
      position={[obj.position[0], posY, obj.position[2]]}
      rotation={[rotX, rotY, rotZ]}
      scale={[obj.scale[0] * pop, obj.scale[1] * pop, obj.scale[2] * pop]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={mat.color}
        metalness={mat.metalness}
        roughness={mat.roughness}
        emissive={mat.emissive ?? "#000000"}
        emissiveIntensity={mat.emissiveIntensity}
        transparent={mat.opacity < 1}
        opacity={mat.opacity}
        wireframe={mat.wireframe}
        side={obj.geometry === "plane" || obj.geometry === "grid" ? THREE.DoubleSide : THREE.FrontSide}
      />
    </mesh>
  );
};

/* --------------------------------------------------------------- rig */

const Rig: React.FC<{ scene: ThreeSceneT; fps: number; durationInFrames: number }> = ({ scene, fps, durationInFrames }) => {
  const frame = useCurrentFrame();
  const cam = scene.camera;
  const t = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateRight: "clamp" });
  const orbit = Math.sin(t * Math.PI * 2) * cam.orbit;
  const dolly = 1 - cam.dolly * 0.12 * Math.sin(t * Math.PI);

  return (
    <>
      <color attach="background" args={[scene.background === "transparent" ? "#10151f" : scene.background]} />
      <ambientLight intensity={scene.lights.ambient} />
      <directionalLight position={[4, 7, 6]} intensity={scene.lights.key} castShadow />
      <directionalLight position={[-5, 2, -4]} intensity={scene.lights.rimIntensity} color={scene.lights.rim} />
      <pointLight position={[0, -2.5, 3]} intensity={0.8} color="#ffffff" />

      <group position={[0, 0, 0]} scale={dolly}>
        {scene.objects.map((obj) =>
          obj.geometry === "particles" ? (
            <ParticleField key={obj.id} color={obj.material.emissive ?? obj.material.color} />
          ) : (
            <MeshObject key={obj.id} obj={obj} fps={fps} />
          )
        )}
        {scene.ground ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.05, 0]} receiveShadow>
            <planeGeometry args={[60, 60]} />
            <shadowMaterial transparent opacity={0.28} />
          </mesh>
        ) : null}
      </group>

      <CameraRig orbit={orbit} cam={cam} />
    </>
  );
};

/** Camera is animated by mutating a ref — safe because it resets each frame. */
const CameraRig: React.FC<{ orbit: number; cam: ThreeSceneT["camera"] }> = ({ orbit, cam }) => {
  const ref = useRef<THREE.PerspectiveCamera>(null);
  const frame = useCurrentFrame();
  const fps = useVideoConfig().fps;
  const t = frame / fps;
  return (
    <PerspectiveCamera
      ref={ref}
      makeDefault
      fov={cam.fov}
      position={[cam.position[0] + Math.sin(t * 0.5) * orbit, cam.position[1], cam.position[2]]}
      onUpdate={(self) => {
        self.lookAt(new THREE.Vector3(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]));
      }}
    />
  );
};

/* --------------------------------------------------------------- public */

export const ThreeStage: React.FC<{
  scene: ThreeSceneT;
  width: number;
  height: number;
  durationInFrames: number;
}> = ({ scene, width, height, durationInFrames }) => {
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", inset: 0, background: scene.background === "transparent" ? "transparent" : scene.background }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{ fov: scene.camera.fov, position: scene.camera.position as [number, number, number], near: 0.1, far: 200 }}
        gl={{ antialias: true, alpha: scene.background === "transparent" }}
        style={{ width: "100%", height: "100%" }}
      >
        <Rig scene={scene} fps={fps} durationInFrames={durationInFrames} />
      </ThreeCanvas>
    </div>
  );
};
