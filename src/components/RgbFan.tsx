"use client";

import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DependencyList,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, RoundedBox } from "@react-three/drei";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  SRGBColorSpace,
  ShaderMaterial,
  Texture,
  TorusGeometry,
} from "three";

/* ------------------------------------------------------------------ */
/* Public constants                                                    */
/* ------------------------------------------------------------------ */

export type FanQuality = "high" | "low";

export const RGB_FAN_RING_COLORS = [
  "#3b82f6", // blue
  "#22d3ee", // cyan
  "#4ade80", // green
  "#fde047", // yellow
  "#ff4fa3", // pink / magenta
  "#a855f7", // purple
] as const;

export const RGB_FAN_DEFAULTS = {
  rps: 3,
  bladeCount: 9,
  hoverBoost: 1.8,
  ringGlowIntensity: 2,
  ringHueRps: 0.04,
  maxVisibleRps: 3.25,
  reducedMotionRps: 0.12,
  scrollSpeedToRps: 0.85,
  maxScrollExtraRps: 5,
  vibration: 0.002,
  bladeRootPitchRad: 0.56,
  bladeTipPitchRad: 0.24,
  bladeSweepRad: 0.3,
  bladeRootRadius: 0.102,
  bladeTipRadius: 0.326,
  hubRadius: 0.112,
  ringRadius: 0.386,
  ringTube: 0.023,
  mainArcs: 6,
} as const;

/* Internal constants */
const DEFAULT_RING_PHASE = 0.625;
const RING_MAIN_GAP = 0.105;
const RING_SUB_GAP = 0.008;
const RING_HALO_TUBE = 0.055;
const INNER_RING_RADIUS = 0.342;
const INNER_RING_TUBE = 0.009;
const FRAME_RAIL = 0.072;
const FRAME_DEPTH = 0.16;
const GLASS_Z = 0.0715;
const MAX_PARALLAX_RAD = (6 * Math.PI) / 180;
const SPEED_UP_LAMBDA = 3.8;
const SPEED_DOWN_LAMBDA = 2.2;
const BLUR_START_RATIO = 0.97;
const BLUR_FULL_RATIO = 1.38;

const FRAME_METAL_PROPS = {
  color: "#161c29",
  metalness: 0.8,
  roughness: 0.4,
  envMapIntensity: 0.9,
} as const;

const DARK_METAL_PROPS = {
  color: "#070a11",
  metalness: 0.55,
  roughness: 0.38,
  envMapIntensity: 0.7,
} as const;

const HUB_METAL_PROPS = {
  color: "#2a3142",
  metalness: 0.85,
  roughness: 0.28,
  envMapIntensity: 1,
} as const;

const TRIM_METAL_PROPS = {
  color: "#8c9bb5",
  metalness: 0.9,
  roughness: 0.26,
  envMapIntensity: 1.1,
} as const;

const CYAN_LED_PROPS = {
  color: "#05161b",
  emissive: "#22d3ee",
  emissiveIntensity: 2.4,
  metalness: 0.1,
  roughness: 0.3,
  toneMapped: false,
} as const;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const finiteOr = (value: number | undefined, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

function areDepsEqual(a: DependencyList, b: DependencyList): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!Object.is(a[i], b[i])) return false;
  }
  return true;
}

/**
 * Creates one imperative resource per mounted instance and disposes it on real
 * unmount. Deferred disposal keeps React 18 StrictMode's effect replay from
 * freeing assets that are still attached.
 */
function useDisposableResource<T>(
  factory: () => T,
  dispose: (resource: T) => void,
  deps: DependencyList
): T {
  const holderRef = useRef<{
    value: T;
    alive: boolean;
    deps: DependencyList;
  } | null>(null);

  if (holderRef.current === null || !areDepsEqual(holderRef.current.deps, deps)) {
    holderRef.current = { value: factory(), alive: false, deps };
  }

  const holder = holderRef.current;

  useEffect(() => {
    holder.alive = true;
    return () => {
      holder.alive = false;
      window.setTimeout(() => {
        if (!holder.alive) dispose(holder.value);
      }, 0);
    };
  }, [holder, dispose]);

  return holder.value;
}

const disposeGeometry = (geometry: BufferGeometry): void => {
  geometry.dispose();
};

const disposeMaterial = (material: MeshPhysicalMaterial): void => {
  material.dispose();
};

const disposeTexture = (texture: CanvasTexture | null): void => {
  texture?.dispose();
};

function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  return reduced;
}

function supportsFanWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Procedural textures                                                 */
/* ------------------------------------------------------------------ */

function createCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void
): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createRingGlowTexture(): CanvasTexture | null {
  return createCanvasTexture(256, (ctx, size) => {
    const c = size / 2;
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
    gradient.addColorStop(0, "rgba(255,255,255,0)");
    gradient.addColorStop(0.48, "rgba(255,255,255,0)");
    gradient.addColorStop(0.62, "rgba(255,255,255,0.1)");
    gradient.addColorStop(0.7, "rgba(255,255,255,0.45)");
    gradient.addColorStop(0.715, "rgba(255,255,255,0.55)");
    gradient.addColorStop(0.76, "rgba(255,255,255,0.22)");
    gradient.addColorStop(0.88, "rgba(255,255,255,0)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });
}

function createGlassSheenTexture(): CanvasTexture | null {
  return createCanvasTexture(256, (ctx, size) => {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-0.58);
    const sweep = ctx.createLinearGradient(-190, 0, 190, 0);
    sweep.addColorStop(0, "rgba(255,255,255,0)");
    sweep.addColorStop(0.36, "rgba(255,255,255,0)");
    sweep.addColorStop(0.45, "rgba(216,238,255,0.22)");
    sweep.addColorStop(0.5, "rgba(255,255,255,0.05)");
    sweep.addColorStop(0.55, "rgba(255,255,255,0)");
    sweep.addColorStop(0.68, "rgba(255,255,255,0)");
    sweep.addColorStop(0.73, "rgba(216,238,255,0.1)");
    sweep.addColorStop(0.79, "rgba(255,255,255,0)");
    sweep.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sweep;
    ctx.fillRect(-190, -190, 380, 380);
    ctx.restore();
  });
}

/* ------------------------------------------------------------------ */
/* Airfoil blade geometry                                              */
/* ------------------------------------------------------------------ */

type BladeProfilePoint = { chordFraction: number; thicknessFraction: number };

const BLADE_STATIONS = [0, 0.16, 0.34, 0.54, 0.72, 0.86, 0.95, 1] as const;
const BLADE_WIDTH_SCALE = [0.56, 0.82, 0.98, 1.03, 1.05, 0.94, 0.7, 0.17] as const;
const BLADE_THICKNESS_SCALE = [0.92, 1, 1, 0.96, 0.88, 0.74, 0.56, 0.16] as const;
const MAX_BLADE_CHORD = 0.105;
const BLADE_THICKNESS_RATIO = 0.16;

function buildBladeProfile(): BladeProfilePoint[] {
  const halfSegments = 6;
  const points: BladeProfilePoint[] = [
    { chordFraction: 0.5, thicknessFraction: 0 },
  ];

  // Upper suction surface, leading edge -> trailing edge.
  for (let i = 1; i < halfSegments; i += 1) {
    const s = i / halfSegments;
    const arch = Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.68);
    points.push({
      chordFraction: 0.5 - s,
      thicknessFraction: arch * 0.56,
    });
  }

  points.push({ chordFraction: -0.5, thicknessFraction: 0 });

  // Lower pressure surface, trailing edge -> leading edge.
  for (let i = halfSegments - 1; i >= 1; i -= 1) {
    const s = i / halfSegments;
    const arch = Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.68);
    points.push({
      chordFraction: 0.5 - s,
      thicknessFraction: -arch * 0.44,
    });
  }

  return points;
}

/**
 * Builds one real 3D blade: a lofted, cambered airfoil with a thin leading
 * edge, widening chord toward the tip, forward sweep and root-to-tip pitch
 * twist. The single geometry is instanced around the hub.
 */
function createBladeGeometry(): BufferGeometry {
  const profile = buildBladeProfile();
  const profileCount = profile.length;
  const stationCount = BLADE_STATIONS.length;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const rootColor = new Color("#7c3aed");
  const tipColor = new Color("#a855f7");
  const vertexColor = new Color();

  for (let station = 0; station < stationCount; station += 1) {
    const t = BLADE_STATIONS[station];
    const radius =
      RGB_FAN_DEFAULTS.bladeRootRadius +
      (RGB_FAN_DEFAULTS.bladeTipRadius - RGB_FAN_DEFAULTS.bladeRootRadius) * t;
    const chord = MAX_BLADE_CHORD * BLADE_WIDTH_SCALE[station];
    const maxThickness =
      chord *
      BLADE_THICKNESS_RATIO *
      BLADE_THICKNESS_SCALE[station];
    const sweep =
      RGB_FAN_DEFAULTS.bladeSweepRad * Math.pow(t, 1.35);
    const pitch =
      RGB_FAN_DEFAULTS.bladeRootPitchRad +
      (RGB_FAN_DEFAULTS.bladeTipPitchRad -
        RGB_FAN_DEFAULTS.bladeRootPitchRad) *
        t;

    const centerX = radius * Math.sin(sweep);
    const centerY = radius * Math.cos(sweep);
    const tangentX = Math.cos(sweep);
    const tangentY = -Math.sin(sweep);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);

    vertexColor.copy(rootColor).lerp(tipColor, Math.pow(t, 0.8));

    for (let point = 0; point < profileCount; point += 1) {
      const { chordFraction, thicknessFraction } = profile[point];
      const chordCoord = chord * chordFraction;
      const thicknessCoord = maxThickness * thicknessFraction;
      const tangential = chordCoord * cosPitch - thicknessCoord * sinPitch;
      const z = chordCoord * sinPitch + thicknessCoord * cosPitch;

      positions.push(
        centerX + tangential * tangentX,
        centerY + tangential * tangentY,
        z
      );
      colors.push(vertexColor.r, vertexColor.g, vertexColor.b);
    }
  }

  for (let station = 0; station < stationCount - 1; station += 1) {
    const rowA = station * profileCount;
    const rowB = (station + 1) * profileCount;
    for (let point = 0; point < profileCount; point += 1) {
      const next = (point + 1) % profileCount;
      const a = rowA + point;
      const b = rowB + point;
      const c = rowB + next;
      const d = rowA + next;
      indices.push(a, b, d, b, c, d);
    }
  }

  const addCap = (station: number, colorAtTip: boolean) => {
    const t = BLADE_STATIONS[station];
    const radius =
      RGB_FAN_DEFAULTS.bladeRootRadius +
      (RGB_FAN_DEFAULTS.bladeTipRadius - RGB_FAN_DEFAULTS.bladeRootRadius) * t;
    const sweep = RGB_FAN_DEFAULTS.bladeSweepRad * Math.pow(t, 1.35);
    const centerIndex = positions.length / 3;
    positions.push(radius * Math.sin(sweep), radius * Math.cos(sweep), 0);
    vertexColor.copy(rootColor).lerp(tipColor, colorAtTip ? 1 : 0);
    colors.push(vertexColor.r, vertexColor.g, vertexColor.b);
    const row = station * profileCount;
    for (let point = 0; point < profileCount; point += 1) {
      const next = (point + 1) % profileCount;
      if (colorAtTip) {
        indices.push(centerIndex, row + point, row + next);
      } else {
        indices.push(centerIndex, row + next, row + point);
      }
    }
  };

  addCap(0, false);
  addCap(stationCount - 1, true);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createBladeMaterial(quality: FanQuality): MeshPhysicalMaterial {
  const low = quality === "low";
  return new MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.25,
    metalness: 0,
    transmission: low ? 0 : 0.35,
    thickness: 0.2,
    ior: 1.4,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    emissive: new Color("#4c1d95"),
    emissiveIntensity: low ? 0.3 : 0.38,
    transparent: true,
    opacity: low ? 0.9 : 1,
    side: DoubleSide,
    envMapIntensity: 1.15,
  });
}

function createTorusArcGeometry(
  radius: number,
  tube: number,
  arc: number,
  radialSegments: number,
  tubularSegments: number
): BufferGeometry {
  return new TorusGeometry(
    radius,
    tube,
    radialSegments,
    tubularSegments,
    arc
  );
}

function sampleRingColor(stops: Color[], t: number, target: Color): Color {
  const count = stops.length;
  if (count === 0) return target.set("#a855f7");
  if (count === 1) return target.copy(stops[0]);
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * count;
  const index = Math.floor(scaled) % count;
  const next = (index + 1) % count;
  const fraction = scaled - Math.floor(scaled);
  return target.copy(stops[index]).lerp(stops[next], fraction);
}

/* ------------------------------------------------------------------ */
/* Motion-blur disc shader                                             */
/* ------------------------------------------------------------------ */

const MOTION_BLUR_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MOTION_BLUR_FRAGMENT = `
  precision highp float;
  uniform float uOpacity;
  uniform float uPhase;
  uniform float uBlades;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float band = smoothstep(0.22, 0.44, r) * (1.0 - smoothstep(0.78, 0.99, r));
    float lobes = 0.62 + 0.38 * cos(a * uBlades + (r - 0.2) * 7.0 + uPhase);
    float alpha = band * (0.55 + 0.45 * lobes) * uOpacity;
    vec3 color = mix(uColorA, uColorB, smoothstep(0.3, 0.95, r));
    gl_FragColor = vec4(color * (0.85 + 0.35 * lobes), alpha);
  }
`;

/* ------------------------------------------------------------------ */
/* RgbFan component                                                    */
/* ------------------------------------------------------------------ */

export type RgbFanProps = {
  /** Nominal rotor speed in revolutions per second (default 3). */
  rps?: number;
  /** Number of instanced airfoil blades (default 9). */
  bladeCount?: number;
  /** Ordered conic-gradient stops around the ring. */
  colors?: readonly string[];
  /** Multiplier applied to rps while the pointer hovers the fan. */
  hoverBoost?: number;
  /** Optional scroll-velocity ref; magnitude adds extra rps. */
  scrollSpeedRef?: MutableRefObject<number>;
  /** Skip the square enclosure and render only rotor + ring + hub. */
  frameless?: boolean;
  /** Leave the rear motor cover open so the spinning rotor is visible from inside the case. */
  openBack?: boolean;
  quality?: FanQuality;
  /** Uniform scale of the fan in local units (frame width = 1 at size 1). */
  size?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  /** Explicitly override the system prefers-reduced-motion setting. */
  reducedMotion?: boolean;
};

type RingSegment = {
  start: number;
  centerAngle: number;
  gradientT: number;
};

export function RgbFan({
  rps = RGB_FAN_DEFAULTS.rps,
  bladeCount = RGB_FAN_DEFAULTS.bladeCount,
  colors = RGB_FAN_RING_COLORS,
  hoverBoost = RGB_FAN_DEFAULTS.hoverBoost,
  scrollSpeedRef,
  frameless = false,
  openBack = false,
  quality = "high",
  size = 1,
  position = [0, 0, 0],
  rotation,
  reducedMotion,
}: RgbFanProps) {
  const systemReducedMotion = useSystemReducedMotion();
  const isReducedMotion = reducedMotion ?? systemReducedMotion;
  const safeRps = Math.max(0, finiteOr(rps, RGB_FAN_DEFAULTS.rps));
  const safeHoverBoost = Math.max(
    1,
    finiteOr(hoverBoost, RGB_FAN_DEFAULTS.hoverBoost)
  );
  const safeBladeCount = clamp(
    Math.round(finiteOr(bladeCount, RGB_FAN_DEFAULTS.bladeCount)),
    3,
    24
  );
  const safeSize = Math.max(0.0001, finiteOr(size, 1));
  const safeColors = colors.length > 0 ? colors : RGB_FAN_RING_COLORS;
  const colorsKey = safeColors.join("|");

  const colorStops = useMemo(
    () => colorsKey.split("|").map((value) => new Color(value)),
    [colorsKey]
  );
  const colorStopsRef = useRef(colorStops);
  colorStopsRef.current = colorStops;

  const ringSubArcs = quality === "low" ? 2 : 4;
  const ringLayout = useMemo(() => {
    const mainArcs = RGB_FAN_DEFAULTS.mainArcs;
    const mainStep = (Math.PI * 2) / mainArcs;
    const mainArcSpan = mainStep - RING_MAIN_GAP;
    const subStep = mainArcSpan / ringSubArcs;
    const arcSpan = Math.max(0.04, subStep - RING_SUB_GAP);
    const segments: RingSegment[] = [];
    for (let main = 0; main < mainArcs; main += 1) {
      for (let sub = 0; sub < ringSubArcs; sub += 1) {
        const start =
          main * mainStep + RING_MAIN_GAP / 2 + sub * subStep + RING_SUB_GAP / 2;
        const centerAngle = start + arcSpan / 2;
        segments.push({
          start,
          centerAngle,
          gradientT: centerAngle / (Math.PI * 2),
        });
      }
    }
    return { arcSpan, segments };
  }, [ringSubArcs]);

  const bladeGeometry = useDisposableResource(
    createBladeGeometry,
    disposeGeometry,
    []
  );
  const ringArcGeometry = useDisposableResource(
    () =>
      createTorusArcGeometry(
        RGB_FAN_DEFAULTS.ringRadius,
        RGB_FAN_DEFAULTS.ringTube,
        ringLayout.arcSpan,
        quality === "low" ? 6 : 8,
        quality === "low" ? 6 : 10
      ),
    disposeGeometry,
    [ringLayout.arcSpan, quality]
  );
  const haloArcGeometry = useDisposableResource(
    () =>
      createTorusArcGeometry(
        RGB_FAN_DEFAULTS.ringRadius,
        RING_HALO_TUBE,
        ringLayout.arcSpan,
        6,
        quality === "low" ? 5 : 8
      ),
    disposeGeometry,
    [ringLayout.arcSpan, quality]
  );
  const bladeMaterial = useDisposableResource(
    () => createBladeMaterial(quality),
    disposeMaterial,
    [quality]
  );
  const ringGlowTexture = useDisposableResource(
    createRingGlowTexture,
    disposeTexture,
    []
  );
  const glassSheenTexture = useDisposableResource(
    createGlassSheenTexture,
    disposeTexture,
    []
  );

  const blurUniforms = useMemo(
    () => ({
      uOpacity: { value: 0 },
      uPhase: { value: 0 },
      uBlades: { value: safeBladeCount },
      uColorA: { value: new Color("#7c3aed") },
      uColorB: { value: new Color("#a855f7") },
    }),
    []
  );
  blurUniforms.uBlades.value = safeBladeCount;

  const rotorRef = useRef<Group>(null);
  const bladesRef = useRef<InstancedMesh>(null);
  const blurMaterialRef = useRef<ShaderMaterial>(null);
  const ringMaterialsRef = useRef<Array<MeshStandardMaterial | null>>([]);
  const ringHaloMaterialsRef = useRef<Array<MeshBasicMaterial | null>>([]);
  const hoveredRef = useRef(false);
  const simulatedSpeedRef = useRef(0);
  const rotorAngleRef = useRef(0);
  const ringPhaseRef = useRef(DEFAULT_RING_PHASE);
  const frameColorScratch = useMemo(() => new Color(), []);

  useLayoutEffect(() => {
    const mesh = bladesRef.current;
    if (!mesh) return;
    const dummy = new Object3D();
    for (let index = 0; index < safeBladeCount; index += 1) {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, (index / safeBladeCount) * Math.PI * 2);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [safeBladeCount, bladeGeometry]);

  useFrame((state, delta) => {
    const dt = clamp(Number.isFinite(delta) ? delta : 0, 0, 0.05);

    let targetRps: number;
    if (isReducedMotion) {
      targetRps = RGB_FAN_DEFAULTS.reducedMotionRps;
    } else {
      targetRps = safeRps;
      if (hoveredRef.current) targetRps *= safeHoverBoost;
      const scrollValue = scrollSpeedRef?.current ?? 0;
      if (Number.isFinite(scrollValue)) {
        targetRps += clamp(
          Math.abs(scrollValue) * RGB_FAN_DEFAULTS.scrollSpeedToRps,
          0,
          RGB_FAN_DEFAULTS.maxScrollExtraRps
        );
      }
      if (!Number.isFinite(targetRps)) targetRps = safeRps;
    }

    const lambda =
      targetRps > simulatedSpeedRef.current
        ? SPEED_UP_LAMBDA
        : SPEED_DOWN_LAMBDA;
    simulatedSpeedRef.current = Math.max(
      0,
      damp(simulatedSpeedRef.current, targetRps, lambda, dt)
    );
    const currentRps = simulatedSpeedRef.current;

    // At 60 fps a 9-blade rotor aliases past ~3.3 rps. Keep the visible
    // rotation under the half-blade-spacing limit and let the blur disc carry
    // the extra speed, so both 60 Hz and 120 Hz screens read the same.
    const sixtyHzSafeRps = 30 / safeBladeCount;
    const visibleCap = isReducedMotion
      ? RGB_FAN_DEFAULTS.reducedMotionRps
      : Math.min(RGB_FAN_DEFAULTS.maxVisibleRps, sixtyHzSafeRps);
    const visibleRps = Math.min(currentRps, visibleCap);

    rotorAngleRef.current += visibleRps * Math.PI * 2 * dt;

    const rotor = rotorRef.current;
    if (rotor) {
      rotor.rotation.z = rotorAngleRef.current;
      const nominalBoosted = Math.max(1, safeRps * safeHoverBoost);
      const vibrationAmplitude = isReducedMotion
        ? 0
        : RGB_FAN_DEFAULTS.vibration *
          clamp(currentRps / nominalBoosted, 0, 1);
      rotor.position.x =
        Math.sin(state.clock.elapsedTime * 73) * vibrationAmplitude;
      rotor.position.y =
        Math.cos(state.clock.elapsedTime * 61) * vibrationAmplitude;
    }

    const blurStart = visibleCap * BLUR_START_RATIO;
    const blurFull = visibleCap * BLUR_FULL_RATIO;
    const blurAmount = isReducedMotion
      ? 0
      : smoothstep(blurStart, blurFull, currentRps);
    const blurMaterial = blurMaterialRef.current;
    if (blurMaterial) {
      blurMaterial.uniforms.uOpacity.value =
        blurAmount * (quality === "low" ? 0.5 : 0.62);
      blurMaterial.uniforms.uPhase.value =
        rotorAngleRef.current +
        state.clock.elapsedTime * (hoveredRef.current ? 5 : 1.5) * blurAmount;
      blurMaterial.uniforms.uBlades.value = safeBladeCount;
    }

    const baseOpacity = quality === "low" ? 0.9 : 1;
    bladeMaterial.opacity =
      baseOpacity - blurAmount * (quality === "low" ? 0.42 : 0.55);

    const hueSpeed = isReducedMotion
      ? RGB_FAN_DEFAULTS.ringHueRps * 0.5
      : RGB_FAN_DEFAULTS.ringHueRps;
    ringPhaseRef.current =
      (ringPhaseRef.current + hueSpeed * dt) % 1;
    const phase = ringPhaseRef.current;
    const stops = colorStopsRef.current;

    for (let index = 0; index < ringLayout.segments.length; index += 1) {
      const segment = ringLayout.segments[index];
      sampleRingColor(
        stops,
        segment.gradientT + phase,
        frameColorScratch
      );
      const ringMaterial = ringMaterialsRef.current[index];
      if (ringMaterial) ringMaterial.emissive.copy(frameColorScratch);
      const haloMaterial = ringHaloMaterialsRef.current[index];
      if (haloMaterial) haloMaterial.color.copy(frameColorScratch);
    }
  });

  const ringZ = 0.04;
  const ledX = 0.5 - FRAME_RAIL / 2;
  const railY = 0.5 - FRAME_RAIL / 2;

  return (
    <group
      position={position}
      rotation={rotation}
      scale={safeSize}
      onPointerOver={() => {
        hoveredRef.current = true;
      }}
      onPointerOut={() => {
        hoveredRef.current = false;
      }}
    >
      {!frameless && (
        <group name="rgb-fan-frame">
          {!openBack && (
            <>
              <RoundedBox
                args={[0.985, 0.985, 0.034]}
                radius={0.04}
                smoothness={3}
                position={[0, 0, -0.086]}
              >
                <meshStandardMaterial {...DARK_METAL_PROPS} />
              </RoundedBox>
              <mesh position={[0, 0, -0.064]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.415, 0.415, 0.03, 64]} />
                <meshStandardMaterial
                  color="#05070c"
                  metalness={0.6}
                  roughness={0.28}
                  envMapIntensity={0.55}
                />
              </mesh>
            </>
          )}

          {([-1, 1] as const).map((side) => (
            <group key={`rgb-fan-rail-${side}`}>
              <RoundedBox
                args={[1, FRAME_RAIL, FRAME_DEPTH]}
                radius={0.026}
                smoothness={3}
                position={[0, side * railY, -0.002]}
              >
                <meshStandardMaterial {...FRAME_METAL_PROPS} />
              </RoundedBox>
              <RoundedBox
                args={[FRAME_RAIL, 1 - FRAME_RAIL * 2, FRAME_DEPTH]}
                radius={0.026}
                smoothness={3}
                position={[side * railY, 0, -0.002]}
              >
                <meshStandardMaterial {...FRAME_METAL_PROPS} />
              </RoundedBox>

              <mesh position={[side * ledX, 0, 0.076]}>
                <boxGeometry args={[0.022, 0.66, 0.008]} />
                <meshStandardMaterial
                  color="#0b0f18"
                  metalness={0.7}
                  roughness={0.35}
                />
              </mesh>
              <mesh position={[side * ledX, 0, 0.079]}>
                <boxGeometry args={[0.01, 0.6, 0.007]} />
                <meshStandardMaterial {...CYAN_LED_PROPS} />
              </mesh>
              <mesh
                position={[side * ledX, 0, 0.0785]}
                renderOrder={2}
              >
                <boxGeometry args={[0.026, 0.63, 0.004]} />
                <meshBasicMaterial
                  color="#22d3ee"
                  transparent
                  opacity={0.22}
                  blending={AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}

          {([-1, 1] as const).map((side) => (
            <mesh
              key={`rgb-fan-trim-${side}`}
              position={[0, side * railY, 0.0785]}
            >
              <boxGeometry args={[0.56, 0.007, 0.006]} />
              <meshStandardMaterial {...TRIM_METAL_PROPS} />
            </mesh>
          ))}

          {([
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ] as const).map(([sx, sy]) => (
            <mesh
              key={`rgb-fan-screw-${sx}-${sy}`}
              position={[sx * 0.452, sy * railY, 0.079]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.01, 0.01, 0.006, 14]} />
              <meshStandardMaterial {...TRIM_METAL_PROPS} color="#5e6a80" />
            </mesh>
          ))}

          {quality === "high" && (
            <RoundedBox
              args={[0.848, 0.848, 0.006]}
              radius={0.028}
              smoothness={3}
              position={[0, 0, GLASS_Z]}
              renderOrder={5}
            >
              <meshPhysicalMaterial
                color="#c7e2ff"
                transmission={0.92}
                thickness={0.035}
                roughness={0.07}
                metalness={0}
                ior={1.45}
                clearcoat={1}
                clearcoatRoughness={0.05}
                transparent
                opacity={0.45}
                depthWrite={false}
                envMapIntensity={1}
              />
            </RoundedBox>
          )}

          {glassSheenTexture && (
            <mesh position={[0, 0, GLASS_Z + 0.004]} renderOrder={6}>
              <planeGeometry args={[0.836, 0.836]} />
              <meshBasicMaterial
                map={glassSheenTexture}
                transparent
                opacity={0.85}
                blending={AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      )}

      {/* Inner dark separator ring between blades and RGB arcs. */}
      <mesh position={[0, 0, ringZ - 0.006]}>
        <torusGeometry args={[INNER_RING_RADIUS, INNER_RING_TUBE, 8, 64]} />
        <meshStandardMaterial
          color="#0b0d16"
          metalness={0.75}
          roughness={0.32}
          envMapIntensity={0.8}
        />
      </mesh>

      {/* Soft additive ring glow sprite behind the segmented arcs. */}
      {ringGlowTexture && (
        <mesh position={[0, 0, ringZ - 0.014]} renderOrder={1}>
          <planeGeometry args={[1.08, 1.08]} />
          <meshBasicMaterial
            map={ringGlowTexture}
            color="#b49cff"
            transparent
            opacity={0.5}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Segmented conic-gradient RGB ring. */}
      {ringLayout.segments.map((segment, index) => {
        const initialColor = colorStops[index % colorStops.length];
        return (
          <group
            key={`rgb-fan-segment-${index}`}
            rotation={[0, 0, segment.start]}
          >
            <mesh geometry={ringArcGeometry} position={[0, 0, ringZ]} renderOrder={3}>
              <meshStandardMaterial
                ref={(material) => {
                  ringMaterialsRef.current[index] = material;
                }}
                color="#000000"
                emissive={initialColor}
                emissiveIntensity={RGB_FAN_DEFAULTS.ringGlowIntensity}
                roughness={0.32}
                metalness={0}
                toneMapped={false}
              />
            </mesh>
            <mesh
              geometry={haloArcGeometry}
              position={[0, 0, ringZ - 0.003]}
              renderOrder={2}
            >
              <meshBasicMaterial
                ref={(material) => {
                  ringHaloMaterialsRef.current[index] = material;
                }}
                color={initialColor}
                transparent
                opacity={quality === "low" ? 0.1 : 0.16}
                blending={AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Radial motion-blur disc (cross-fades in at high simulated speed). */}
      <mesh position={[0, 0, 0.026]} renderOrder={2}>
        <planeGeometry
          args={[
            RGB_FAN_DEFAULTS.bladeTipRadius * 2.04,
            RGB_FAN_DEFAULTS.bladeTipRadius * 2.04,
          ]}
        />
        <shaderMaterial
          ref={blurMaterialRef}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
          uniforms={blurUniforms}
          vertexShader={MOTION_BLUR_VERTEX}
          fragmentShader={MOTION_BLUR_FRAGMENT}
        />
      </mesh>

      {/* Rotor: shared airfoil geometry instanced bladeCount times + hub. */}
      <group ref={rotorRef}>
        <instancedMesh
          ref={bladesRef}
          args={[bladeGeometry, bladeMaterial, safeBladeCount]}
          frustumCulled={false}
        />

        <mesh position={[0, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry
            args={[
              RGB_FAN_DEFAULTS.hubRadius,
              RGB_FAN_DEFAULTS.hubRadius * 0.93,
              0.062,
              48,
            ]}
          />
          <meshStandardMaterial {...DARK_METAL_PROPS} color="#10141e" />
        </mesh>
        <mesh position={[0, 0, 0.043]}>
          <torusGeometry args={[0.105, 0.008, 10, 48]} />
          <meshStandardMaterial {...HUB_METAL_PROPS} />
        </mesh>
        <mesh position={[0, 0, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.096, 0.096, 0.01, 48]} />
          <meshStandardMaterial {...DARK_METAL_PROPS} />
        </mesh>

        <mesh position={[0, 0, 0.049]}>
          <torusGeometry args={[0.058, 0.0085, 10, 48]} />
          <meshStandardMaterial
            color="#04161b"
            emissive="#22d3ee"
            emissiveIntensity={2.4}
            roughness={0.25}
            metalness={0}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0, 0.047]}>
          <torusGeometry args={[0.058, 0.02, 8, 36]} />
          <meshBasicMaterial
            color="#22d3ee"
            transparent
            opacity={0.2}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.008, 32]} />
          <meshStandardMaterial
            color="#03060c"
            metalness={0.75}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 0, 0.053]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.021, 0.021, 0.008, 28]} />
          <meshStandardMaterial
            color="#071418"
            emissive="#e0f7ff"
            emissiveIntensity={2.2}
            roughness={0.2}
            metalness={0}
            toneMapped={false}
          />
        </mesh>
        <mesh
          position={[0, 0, 0.0535]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={3}
        >
          <cylinderGeometry args={[0.011, 0.011, 0.005, 20]} />
          <meshBasicMaterial color="#e0f7ff" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* FanStack demo (two stacked RgbFans in a standalone Canvas)          */
/* ------------------------------------------------------------------ */

const DEMO_FAN_SIZE = 1.56;
const DEMO_FAN_GAP = 0.14;
const DEMO_FAN_Y = (DEMO_FAN_SIZE + DEMO_FAN_GAP) / 2;

function useWindowScrollVelocityRef(): MutableRefObject<number> {
  const velocityRef = useRef(0);

  useEffect(() => {
    let lastY = window.scrollY;
    let lastTime = performance.now();
    const onScroll = () => {
      const now = performance.now();
      const dt = Math.max((now - lastTime) / 1000, 1 / 240);
      const deltaY = window.scrollY - lastY;
      const viewport = Math.max(window.innerHeight, 1);
      velocityRef.current = clamp((deltaY / viewport) / dt, -8, 8);
      lastY = window.scrollY;
      lastTime = now;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return velocityRef;
}

function useFanDemoDpr(): [number, number] {
  return useMemo<[number, number]>(() => {
    if (typeof window === "undefined") return [1, 2];
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    return [1, mobile ? 1.5 : 2];
  }, []);
}

class EnvironmentBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

function buildFanFallbackSvg(): string {
  const bladePaths = Array.from({ length: 9 }, (_, index) => {
    return `<path d="M28 0 C36 -8 54 -24 78 -28 L82 -14 C62 -8 44 4 32 8 Z" fill="url(#fanBlade)" opacity="0.92" transform="rotate(${index * 40})"/>`;
  }).join("");

  const fan = `
    <g id="fan">
      <rect x="48" y="40" width="264" height="264" rx="26" fill="#0a0d15" stroke="#232b3b" stroke-width="3"/>
      <rect x="64" y="54" width="5" height="236" rx="2.5" fill="#22d3ee" opacity="0.22"/>
      <rect x="291" y="54" width="5" height="236" rx="2.5" fill="#22d3ee" opacity="0.22"/>
      <rect x="65.5" y="60" width="2" height="224" rx="1" fill="#22d3ee"/>
      <rect x="292.5" y="60" width="2" height="224" rx="1" fill="#22d3ee"/>
      <circle cx="180" cy="172" r="104" fill="none" stroke="url(#fanRing)" stroke-width="15" stroke-linecap="round" stroke-dasharray="92 10"/>
      <circle cx="180" cy="172" r="89" fill="none" stroke="#1d2331" stroke-width="5"/>
      <g transform="translate(180 172)">${bladePaths}</g>
      <circle cx="180" cy="172" r="31" fill="#0d111a" stroke="#3b465e" stroke-width="3"/>
      <circle cx="180" cy="172" r="17" fill="none" stroke="#22d3ee" stroke-width="3.5"/>
      <circle cx="180" cy="172" r="5.5" fill="#e0f7ff"/>
      <circle cx="73" cy="65" r="4" fill="#65718a"/>
      <circle cx="287" cy="65" r="4" fill="#65718a"/>
      <circle cx="73" cy="279" r="4" fill="#65718a"/>
      <circle cx="287" cy="279" r="4" fill="#65718a"/>
    </g>`;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 720" width="360" height="720">
      <defs>
        <radialGradient id="fanBg" cx="50%" cy="45%" r="75%">
          <stop offset="0" stop-color="#141a29"/>
          <stop offset="1" stop-color="#05070c"/>
        </radialGradient>
        <linearGradient id="fanRing" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#3b82f6"/>
          <stop offset="0.2" stop-color="#22d3ee"/>
          <stop offset="0.38" stop-color="#4ade80"/>
          <stop offset="0.54" stop-color="#fde047"/>
          <stop offset="0.74" stop-color="#ff4fa3"/>
          <stop offset="1" stop-color="#a855f7"/>
        </linearGradient>
        <linearGradient id="fanBlade" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#7c3aed"/>
          <stop offset="1" stop-color="#a855f7"/>
        </linearGradient>
        ${fan}
      </defs>
      <rect width="360" height="720" fill="url(#fanBg)"/>
      <use href="#fan" x="0" y="0"/>
      <use href="#fan" x="0" y="332"/>
    </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const FAN_FALLBACK_DATA_URI = buildFanFallbackSvg();

function FanStackScene({
  rps,
  bladeCount,
  colors,
  hoverBoost,
  quality,
  reducedMotion,
  scrollSpeedRef,
}: {
  rps: number;
  bladeCount: number;
  colors: readonly string[];
  hoverBoost: number;
  quality: FanQuality;
  reducedMotion: boolean;
  scrollSpeedRef: MutableRefObject<number>;
}) {
  const tiltRef = useRef<Group>(null);

  useFrame((state, delta) => {
    const dt = clamp(Number.isFinite(delta) ? delta : 0, 0, 0.05);

    // Scroll velocity becomes zero shortly after scrolling stops.
    scrollSpeedRef.current = damp(scrollSpeedRef.current, 0, 5.5, dt);

    const tilt = tiltRef.current;
    if (!tilt) return;
    const targetX = reducedMotion
      ? 0
      : -state.pointer.y * MAX_PARALLAX_RAD;
    const targetY = reducedMotion
      ? 0
      : state.pointer.x * MAX_PARALLAX_RAD;
    tilt.rotation.x = damp(tilt.rotation.x, targetX, 6, dt);
    tilt.rotation.y = damp(tilt.rotation.y, targetY, 6, dt);
  });

  return (
    <>
      <ambientLight intensity={0.34} color="#dbe7ff" />
      <directionalLight
        position={[3.2, 4.6, 5.4]}
        intensity={2.15}
        color="#ffffff"
      />
      <directionalLight
        position={[-3.6, 1.4, -2.6]}
        intensity={2.6}
        color="#8b5cf6"
      />
      <pointLight position={[0, -1.1, 2.4]} intensity={0.55} color="#22d3ee" />

      <group ref={tiltRef}>
        <RgbFan
          position={[0, DEMO_FAN_Y, 0]}
          size={DEMO_FAN_SIZE}
          rps={rps}
          bladeCount={bladeCount}
          colors={colors}
          hoverBoost={hoverBoost}
          scrollSpeedRef={scrollSpeedRef}
          quality={quality}
          reducedMotion={reducedMotion}
        />
        <RgbFan
          position={[0, -DEMO_FAN_Y, 0]}
          size={DEMO_FAN_SIZE}
          rps={rps}
          bladeCount={bladeCount}
          colors={colors}
          hoverBoost={hoverBoost}
          scrollSpeedRef={scrollSpeedRef}
          quality={quality}
          reducedMotion={reducedMotion}
        />
      </group>

      <ContactShadows
        position={[0, -DEMO_FAN_Y - DEMO_FAN_SIZE / 2 - 0.28, 0]}
        opacity={0.55}
        scale={7}
        blur={2.8}
        far={4}
        resolution={quality === "low" ? 256 : 512}
        frames={1}
        color="#000000"
      />
    </>
  );
}

export type FanStackProps = {
  rps?: number;
  bladeCount?: number;
  colors?: readonly string[];
  hoverBoost?: number;
  quality?: FanQuality;
  className?: string;
  style?: CSSProperties;
};

/**
 * Standalone demo: two stacked RgbFans inside a dark studio Canvas.
 * Pauses when off-screen, caps mobile DPR, and falls back to a static SVG
 * when WebGL is unavailable.
 */
export function FanStack({
  rps = RGB_FAN_DEFAULTS.rps,
  bladeCount = RGB_FAN_DEFAULTS.bladeCount,
  colors = RGB_FAN_RING_COLORS,
  hoverBoost = RGB_FAN_DEFAULTS.hoverBoost,
  quality = "high",
  className,
  style,
}: FanStackProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [webgl] = useState(() => supportsFanWebGL());
  const dpr = useFanDemoDpr();
  const reducedMotion = useSystemReducedMotion();
  const scrollSpeedRef = useWindowScrollVelocityRef();

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: "120px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const containerStyle: CSSProperties = {
    position: "relative",
    width: "100%",
    height: "100%",
    minHeight: 520,
    overflow: "hidden",
    background: "#05070c",
    ...style,
  };

  if (!webgl) {
    return (
      <div ref={containerRef} className={className} style={containerStyle}>
        <img
          src={FAN_FALLBACK_DATA_URI}
          alt="Two stacked RGB infinity fans (static fallback)"
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={className} style={containerStyle}>
      <Canvas
        dpr={dpr}
        frameloop={inView ? "always" : "never"}
        camera={{ fov: 35, position: [0.55, 0.22, 7.6], near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        style={{ width: "100%", height: "100%" }}
        onCreated={({ gl, camera }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
          gl.outputColorSpace = SRGBColorSpace;
          camera.lookAt(0, 0, 0);
        }}
      >
        <color attach="background" args={["#05070c"]} />
        <Suspense fallback={null}>
          <EnvironmentBoundary>
            <Environment preset="studio" environmentIntensity={0.45} />
          </EnvironmentBoundary>
        </Suspense>
        <FanStackScene
          rps={rps}
          bladeCount={bladeCount}
          colors={colors}
          hoverBoost={hoverBoost}
          quality={quality}
          reducedMotion={reducedMotion}
          scrollSpeedRef={scrollSpeedRef}
        />
      </Canvas>
    </div>
  );
}

export default RgbFan;
