import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  RoundedBox,
  useGLTF,
} from "@react-three/drei";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
  type Material,
  type Mesh,
  type Texture,
} from "three";
import {
  TILT_LIMIT_RAD,
  usePointerSpin,
  type PointerSpinState,
} from "../hooks/usePointerSpin";
import RgbFan, { type FanQuality } from "./RgbFan";

/* ------------------------------------------------------------------ */
/* Tunable scene constants                                             */
/* ------------------------------------------------------------------ */

/** Base-of-motion constants. */
// The old hero opens the case without spinning the model; 360° rotation stays
// on pointer drag. Set to 1 if a scroll-linked full turn is ever wanted again.
const SCROLL_TURNS = 0;
const YAW_DAMPING = 7; // higher = snappier rotation steering
const TILT_DAMPING = 10;
const TILT_RETURN_DAMPING = 4;
const INERTIA_DAMPING = 2.6; // exponential decay of release velocity

/** Idle motion (disabled when prefers-reduced-motion or pointer is inside). */
const IDLE_ROTATE_SPEED = 0.16; // rad/s, slow showcase spin
const IDLE_ROTATE_DELAY = 1.2; // seconds of rest before idle spin resumes
const IDLE_FLOAT_SPEED = 1.15;
const IDLE_FLOAT_AMPLITUDE = 0.045;
const IDLE_RESET_DAMPING = 10;

/** Continuous breathing for only the RAM and AIO-pump ARGB lights. */
const ARGB_BREATH_PERIOD = 1.8; // seconds for one full dim -> bright -> dim cycle (fast pulse)
const ARGB_BREATH_MIN = 0.7; // emissive multiplier at the dimmest point (subtle)
const ARGB_BREATH_MAX = 1.2; // emissive multiplier at the brightest point (slight glow)

/** Pointer-move parallax when not dragging. */
const PARALLAX_YAW = 0.11; // radians at the edge of the wrapper
const PARALLAX_TILT = 0.075;

/** Lighting. */
const KEY_LIGHT_COLOR = "#ffffff";
const KEY_LIGHT_INTENSITY = 2.2;
const RIM_LIGHT_COLOR = "#8b5cf6";
const RIM_LIGHT_INTENSITY = 2.8;
const ENVIRONMENT_INTENSITY = 0.65;

/** Model framing. */
const TARGET_MODEL_SIZE = 2.55; // longest bounding-box side after auto-fit
// Closed-pose dolly distance for the placeholder. The hero model is now 20%
// larger than the previous pass (44% larger than the original framing); the
// camera eases back to this distance while the case opens so the exploded
// panels keep comfortable margins inside the card.
const CAMERA_CLOSED_Z = 5;
const CAMERA_OPEN_Z = 7.5;
const CAMERA_Y = 0.4;
const CAMERA_LOOK_Y = 0.02;
const GLTF_DRACO = true;
const GLTF_MESHOPT = true;

const MOBILE_QUERY = "(max-width: 767px)";
const MOBILE_DPR: [number, number] = [1, 1.5];
const DESKTOP_DPR: [number, number] = [1, 2];

export type PcSceneProps = {
  /** URL of the .glb model. Leave null/undefined to render the PLACEHOLDER PC. */
  modelUrl?: string | null;
  /** Updated by hero-scrub's ScrollTrigger: 0 -> 1 -> hold -> 0. */
  progressRef: MutableRefObject<number>;
  /** Pause rendering when false (hero scrolled off-screen). */
  active: boolean;
  reducedMotion?: boolean;
  onReady?: () => void;
  onError?: () => void;
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Frame-rate independent exponential lerp. */
const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

function supportsWebGL(): boolean {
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

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(
    () =>
      typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches
  );

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  return isMobile;
}

const TEXTURE_SLOTS = [
  "map",
  "alphaMap",
  "aoMap",
  "bumpMap",
  "clearcoatMap",
  "clearcoatNormalMap",
  "clearcoatRoughnessMap",
  "displacementMap",
  "emissiveMap",
  "envMap",
  "gradientMap",
  "lightMap",
  "metalnessMap",
  "normalMap",
  "roughnessMap",
  "sheenColorMap",
  "sheenRoughnessMap",
  "specularColorMap",
  "specularIntensityMap",
  "specularMap",
  "thicknessMap",
  "transmissionMap",
] as const;

function isTexture(value: unknown): value is Texture {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { isTexture?: boolean }).isTexture === true
  );
}

/** Explicitly dispose every geometry, material and texture under a root. */
function disposeSceneGraph(root: Object3D | null): void {
  if (!root) return;
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();

  root.traverse((object) => {
    const mesh = object as Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);

    const material = mesh.material;
    if (!material) return;
    const list: Material[] = Array.isArray(material)
      ? material
      : [material];

    for (const item of list) {
      if (!item) continue;
      materials.add(item);
      const record = item as unknown as Record<string, unknown>;
      for (const slot of TEXTURE_SLOTS) {
        const value = record[slot];
        if (isTexture(value)) textures.add(value);
      }
    }
  });

  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

/* ------------------------------------------------------------------ */
/* Error boundaries                                                    */
/* ------------------------------------------------------------------ */

type SceneErrorBoundaryProps = {
  onError: () => void;
  children: ReactNode;
};

class SceneErrorBoundary extends Component<
  SceneErrorBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(): void {
    this.props.onError();
  }

  render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

class EnvironmentErrorBoundary extends Component<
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

/**
 * HDR environment is a nice-to-have reflection/light source. Keeping it in
 * its own Suspense + error boundary means a blocked CDN or offline preview
 * never prevents the PC itself from rendering.
 */
function SafeEnvironment() {
  return (
    <EnvironmentErrorBoundary>
      <Suspense fallback={null}>
        <Environment preset="city" environmentIntensity={ENVIRONMENT_INTENSITY} />
      </Suspense>
    </EnvironmentErrorBoundary>
  );
}

/* ------------------------------------------------------------------ */
/* PLACEHOLDER PC (used when no modelUrl is supplied)                  */
/* ------------------------------------------------------------------ */

type PlaceholderMaterials = {
  caseMat: MeshStandardMaterial;
  frameMat: MeshStandardMaterial;
  panelMat: MeshStandardMaterial;
  darkMat: MeshStandardMaterial;
  boardMat: MeshStandardMaterial;
  trimMat: MeshStandardMaterial;
  metalMat: MeshStandardMaterial;
  gpuMat: MeshStandardMaterial;
  tubeMat: MeshStandardMaterial;
  fanRimDark: MeshStandardMaterial;
  fanBladeDark: MeshStandardMaterial;
  fanBladeRgb: MeshStandardMaterial;
  glassMat: MeshPhysicalMaterial;
  glowPink: MeshStandardMaterial;
  glowPurple: MeshStandardMaterial;
  glowBlue: MeshStandardMaterial;
  glowCyan: MeshStandardMaterial;
  glowGreen: MeshStandardMaterial;
  glowYellow: MeshStandardMaterial;
  glowOrange: MeshStandardMaterial;
  glowWhite: MeshStandardMaterial;
  frontDisplayMat: MeshBasicMaterial;
  shroudDisplayMat: MeshBasicMaterial;
  glassGlintMat: MeshBasicMaterial;
  armorMat: MeshStandardMaterial;
  silverMat: MeshStandardMaterial;
  motherboardMat: MeshStandardMaterial;
  motherboardEmblemMat: MeshBasicMaterial;
};

/** Render an offscreen canvas into a disposable Three texture. */
function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Draw letter-spaced text with optional center/right alignment. */
function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: "left" | "center" | "right" = "center"
) {
  const chars = Array.from(text);
  const width =
    chars.reduce((sum, char) => sum + ctx.measureText(char).width, 0) +
    spacing * Math.max(0, chars.length - 1);
  let cursor =
    align === "center" ? x - width / 2 : align === "right" ? x - width : x;
  const previousAlign = ctx.textAlign;
  ctx.textAlign = "left";
  for (const char of chars) {
    ctx.fillText(char, cursor, y);
    cursor += ctx.measureText(char).width + spacing;
  }
  ctx.textAlign = previousAlign;
}

/** Subtle brushed-metal roughness variation for the anodized case panels. */
function createBrushedMetalTexture(): CanvasTexture {
  const texture = createCanvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = "#c8c8c8";
    ctx.fillRect(0, 0, 128, 128);
    for (let index = 0; index < 720; index += 1) {
      const tone = 155 + Math.floor(Math.random() * 95);
      ctx.fillStyle = `rgba(${tone},${tone},${tone},0.35)`;
      ctx.fillRect(
        Math.random() * 128,
        Math.random() * 128,
        2 + Math.random() * 16,
        1
      );
    }
  });
  texture.colorSpace = NoColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(2, 4);
  return texture;
}

/** Front-panel smart LCD strip: name + role + stack. */
function createFrontDisplayTexture(): CanvasTexture {
  return createCanvasTexture(1024, 240, (ctx) => {
    const background = ctx.createLinearGradient(0, 0, 1024, 240);
    background.addColorStop(0, "#04060f");
    background.addColorStop(0.5, "#0c0821");
    background.addColorStop(1, "#04060f");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1024, 240);

    ctx.strokeStyle = "rgba(139,92,246,0.55)";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 1008, 224);

    const accent = ctx.createLinearGradient(36, 0, 988, 0);
    accent.addColorStop(0, "rgba(168,85,247,0)");
    accent.addColorStop(0.25, "#a855f7");
    accent.addColorStop(0.75, "#22d3ee");
    accent.addColorStop(1, "rgba(34,211,238,0)");
    ctx.fillStyle = accent;
    ctx.fillRect(36, 20, 952, 4);
    ctx.fillRect(36, 216, 952, 4);

    const title = ctx.createLinearGradient(0, 56, 0, 132);
    title.addColorStop(0, "#ffffff");
    title.addColorStop(1, "#c4b5fd");
    ctx.fillStyle = title;
    ctx.font = "900 86px 'Arial Black', 'Segoe UI', Arial, sans-serif";
    ctx.textBaseline = "alphabetic";
    ctx.shadowColor = "#8b5cf6";
    ctx.shadowBlur = 22;
    drawTrackedText(ctx, "NAKUL KUMAR", 512, 116, 10, "center");
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#e9d5ff";
    ctx.font = "700 25px 'Segoe UI', Arial, sans-serif";
    drawTrackedText(ctx, "FULL STACK DEVELOPER", 512, 166, 6, "center");

    ctx.fillStyle = "#93c5fd";
    ctx.font = "600 19px 'Segoe UI', Arial, sans-serif";
    drawTrackedText(ctx, "REACT · THREE.JS · TYPESCRIPT", 512, 202, 4, "center");
  });
}

/** Acrylic nameplate above the PSU shroud, visible through the glass. */
function createShroudDisplayTexture(): CanvasTexture {
  const texture = createCanvasTexture(1024, 160, (ctx) => {
    ctx.clearRect(0, 0, 1024, 160);

    const accent = ctx.createLinearGradient(0, 26, 0, 138);
    accent.addColorStop(0, "#a855f7");
    accent.addColorStop(1, "#22d3ee");
    ctx.fillStyle = accent;
    ctx.fillRect(26, 28, 7, 104);

    const title = ctx.createLinearGradient(48, 0, 560, 0);
    title.addColorStop(0, "#ffffff");
    title.addColorStop(1, "#d8b4fe");
    ctx.fillStyle = title;
    ctx.font = "900 66px 'Arial Black', 'Segoe UI', Arial, sans-serif";
    ctx.shadowColor = "#8b5cf6";
    ctx.shadowBlur = 18;
    drawTrackedText(ctx, "NAKUL KUMAR", 54, 102, 4, "left");
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#e9d5ff";
    ctx.font = "700 26px 'Segoe UI', Arial, sans-serif";
    drawTrackedText(ctx, "FULL STACK DEVELOPER", 998, 66, 3, "right");

    ctx.fillStyle = "#93c5fd";
    ctx.font = "600 21px 'Segoe UI', Arial, sans-serif";
    drawTrackedText(ctx, "REACT · THREE.JS · TYPESCRIPT", 998, 102, 2, "right");

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 17px 'Segoe UI', Arial, sans-serif";
    drawTrackedText(ctx, "PORTFOLIO · 2026", 998, 132, 3, "right");
  });
  return texture;
}

/** Soft diagonal tempered-glass reflection streak. */
function createGlassGlintTexture(): CanvasTexture {
  const texture = createCanvasTexture(512, 512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(-0.58);

    const primary = ctx.createLinearGradient(-300, 0, 300, 0);
    primary.addColorStop(0, "rgba(255,255,255,0)");
    primary.addColorStop(0.4, "rgba(255,255,255,0)");
    primary.addColorStop(0.5, "rgba(255,255,255,0.26)");
    primary.addColorStop(0.6, "rgba(255,255,255,0)");
    primary.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = primary;
    ctx.fillRect(-320, -360, 640, 720);

    const secondary = ctx.createLinearGradient(-300, 0, 300, 0);
    secondary.addColorStop(0, "rgba(196,181,253,0)");
    secondary.addColorStop(0.68, "rgba(196,181,253,0)");
    secondary.addColorStop(0.74, "rgba(196,181,253,0.16)");
    secondary.addColorStop(0.8, "rgba(196,181,253,0)");
    secondary.addColorStop(1, "rgba(196,181,253,0)");
    ctx.fillStyle = secondary;
    ctx.fillRect(-320, -360, 640, 720);
    ctx.restore();
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Subtle PCB trace/silkscreen artwork mapped onto the motherboard. */
function createMotherboardTexture(): CanvasTexture {
  return createCanvasTexture(1024, 1024, (ctx) => {
    const background = ctx.createLinearGradient(0, 0, 1024, 1024);
    background.addColorStop(0, "#081021");
    background.addColorStop(0.48, "#0e1b31");
    background.addColorStop(1, "#070d19");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1024, 1024);

    // Angular silkscreen graphics across the PCB.
    ctx.strokeStyle = "rgba(148,163,184,0.26)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(310, 430);
    ctx.lineTo(420, 320);
    ctx.lineTo(560, 320);
    ctx.lineTo(650, 410);
    ctx.stroke();
    ctx.strokeStyle = "rgba(56,189,248,0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(610, 500);
    ctx.lineTo(760, 350);
    ctx.lineTo(760, 230);
    ctx.stroke();

    ctx.lineCap = "round";
    for (let index = 0; index < 52; index += 1) {
      const y = 54 + ((index * 97) % 910);
      const x = 46 + ((index * 173) % 760);
      const length = 54 + ((index * 47) % 132);
      const bend = (index % 3) * 10 - 10;
      ctx.strokeStyle =
        index % 3 === 0
          ? "rgba(96,165,250,0.24)"
          : "rgba(100,116,139,0.4)";
      ctx.lineWidth = index % 4 === 0 ? 3 : 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + length, y);
      ctx.lineTo(x + length + (index % 5) * 6 - 12, y + bend);
      ctx.stroke();
      if (index % 4 === 0) {
        ctx.beginPath();
        ctx.moveTo(x + length + (index % 5) * 6 - 12, y + bend);
        ctx.lineTo(x + length + 46, y + bend);
        ctx.stroke();
      }
    }

    // Dense angled bus routing between rear I/O and CPU socket.
    for (let index = 0; index < 13; index += 1) {
      ctx.strokeStyle = "rgba(148,163,184,0.26)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(64 + index * 7, 116);
      ctx.lineTo(248 + index * 7, 322);
      ctx.lineTo(370 + index * 5, 322);
      ctx.stroke();
    }

    // Mounting holes with metallic rings.
    const holes: Array<[number, number]> = [
      [52, 52],
      [972, 52],
      [52, 972],
      [972, 972],
      [516, 88],
      [516, 936],
    ];
    for (const [x, y] of holes) {
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fillStyle = "#02040a";
      ctx.fill();
      ctx.strokeStyle = "rgba(203,213,225,0.4)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Solder pads and gold vias.
    for (let index = 0; index < 130; index += 1) {
      const x = 54 + ((index * 197) % 910);
      const y = 76 + ((index * 331) % 872);
      ctx.fillStyle =
        index % 5 === 0
          ? "rgba(250,204,21,0.28)"
          : "rgba(148,163,184,0.22)";
      ctx.beginPath();
      ctx.arc(x, y, index % 3 === 0 ? 3.1 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Silkscreen labels.
    ctx.fillStyle = "rgba(226,232,240,0.5)";
    ctx.font = "700 30px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("X870 PRO", 80, 962);
    ctx.font = "600 21px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("DDR5", 714, 186);
    ctx.fillText("PCIe 5.0", 84, 76);
    ctx.fillText("AIO_PUMP", 84, 706);
    ctx.fillText("SATA6G", 856, 606);
    ctx.fillText("M.2_1", 398, 610);
    ctx.fillText("REV 2.0", 850, 936);
    ctx.fillText("USB 3.2", 790, 108);
    ctx.fillText("CPU_FAN", 500, 890);

    ctx.fillStyle = "rgba(250,204,21,0.38)";
    ctx.fillRect(92, 742, 118, 4);
    ctx.fillStyle = "rgba(226,232,240,0.28)";
    ctx.fillRect(92, 752, 76, 3);
    ctx.fillRect(92, 760, 94, 3);
  });
}

/** Neon angular eye emblem for the rear-left motherboard armor. */
function createMotherboardEmblemTexture(): CanvasTexture {
  const texture = createCanvasTexture(512, 512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    const gradient = ctx.createLinearGradient(50, 90, 462, 422);
    gradient.addColorStop(0, "#ff4fa3");
    gradient.addColorStop(0.5, "#a855f7");
    gradient.addColorStop(1, "#22d3ee");

    ctx.save();
    ctx.translate(256, 256);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 30;
    ctx.lineJoin = "miter";
    ctx.lineCap = "round";
    ctx.shadowColor = "#a855f7";
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.moveTo(-196, 4);
    ctx.quadraticCurveTo(-84, -128, -14, -128);
    ctx.quadraticCurveTo(68, -128, 196, 4);
    ctx.quadraticCurveTo(84, 128, 10, 128);
    ctx.quadraticCurveTo(-72, 128, -196, 4);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(256, 262);
    ctx.rotate(-0.26);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 22;
    ctx.lineJoin = "miter";
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(-92, 0);
    ctx.lineTo(-22, -46);
    ctx.lineTo(96, 0);
    ctx.lineTo(24, 46);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    const core = ctx.createRadialGradient(256, 256, 2, 256, 256, 34);
    core.addColorStop(0, "rgba(255,255,255,0.88)");
    core.addColorStop(0.5, "rgba(196,181,253,0.5)");
    core.addColorStop(1, "rgba(168,85,247,0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(256, 256, 34, 0, Math.PI * 2);
    ctx.fill();
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function makeGlow(hex: string, intensity: number): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color(hex).multiplyScalar(0.35),
    emissive: new Color(hex),
    emissiveIntensity: intensity,
    metalness: 0.1,
    roughness: 0.3,
    toneMapped: false,
  });
}

function usePlaceholderMaterials(): PlaceholderMaterials {
  return useMemo(() => {
    const brushed = createBrushedMetalTexture();
    return {
      caseMat: new MeshStandardMaterial({
        color: new Color("#07090f"),
        metalness: 0.86,
        roughness: 0.27,
        roughnessMap: brushed,
      }),
      frameMat: new MeshStandardMaterial({
        color: new Color("#161a24"),
        metalness: 0.78,
        roughness: 0.3,
        roughnessMap: brushed,
      }),
      panelMat: new MeshStandardMaterial({
        color: new Color("#0d111a"),
        metalness: 0.68,
        roughness: 0.38,
      }),
      darkMat: new MeshStandardMaterial({
        color: new Color("#05060b"),
        metalness: 0.5,
        roughness: 0.42,
      }),
      boardMat: new MeshStandardMaterial({
        color: new Color("#090d16"),
        metalness: 0.38,
        roughness: 0.5,
      }),
      trimMat: new MeshStandardMaterial({
        color: new Color("#465064"),
        metalness: 0.84,
        roughness: 0.3,
      }),
      metalMat: new MeshStandardMaterial({
        color: new Color("#5c6577"),
        metalness: 0.94,
        roughness: 0.24,
        roughnessMap: brushed,
      }),
      gpuMat: new MeshStandardMaterial({
        color: new Color("#121722"),
        metalness: 0.76,
        roughness: 0.28,
        roughnessMap: brushed,
      }),
      tubeMat: new MeshStandardMaterial({
        color: new Color("#07080c"),
        metalness: 0.32,
        roughness: 0.3,
      }),
      fanRimDark: new MeshStandardMaterial({
        color: new Color("#4c5568"),
        metalness: 0.88,
        roughness: 0.26,
      }),
      fanBladeDark: new MeshStandardMaterial({
        color: new Color("#1b3566"),
        emissive: new Color("#3b82f6"),
        emissiveIntensity: 0.42,
        metalness: 0.5,
        roughness: 0.3,
      }),
      fanBladeRgb: new MeshStandardMaterial({
        color: new Color("#392c60"),
        emissive: new Color("#8b5cf6"),
        emissiveIntensity: 0.46,
        metalness: 0.4,
        roughness: 0.3,
      }),
      glassMat: new MeshPhysicalMaterial({
        color: new Color("#8098b8"),
        metalness: 0,
        roughness: 0.06,
        clearcoat: 0.45,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.085,
        depthWrite: false,
        side: DoubleSide,
        envMapIntensity: 0.36,
      }),
      glowPink: makeGlow("#ff4fa3", 1.08),
      glowPurple: makeGlow("#a855f7", 1.05),
      glowBlue: makeGlow("#3b82f6", 1.02),
      glowCyan: makeGlow("#22d3ee", 1.02),
      glowGreen: makeGlow("#4ade80", 0.98),
      glowYellow: makeGlow("#fde047", 1.0),
      glowOrange: makeGlow("#fb923c", 1.0),
      glowWhite: makeGlow("#dbeafe", 0.9),
      frontDisplayMat: new MeshBasicMaterial({
        map: createFrontDisplayTexture(),
        toneMapped: false,
      }),
      shroudDisplayMat: new MeshBasicMaterial({
        map: createShroudDisplayTexture(),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
      glassGlintMat: new MeshBasicMaterial({
        map: createGlassGlintTexture(),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
      armorMat: new MeshStandardMaterial({
        color: new Color("#34425c"),
        metalness: 0.58,
        roughness: 0.32,
        roughnessMap: brushed,
      }),
      silverMat: new MeshStandardMaterial({
        color: new Color("#bfcbdd"),
        metalness: 0.58,
        roughness: 0.27,
        roughnessMap: brushed,
      }),
      motherboardMat: new MeshStandardMaterial({
        map: createMotherboardTexture(),
        metalness: 0.3,
        roughness: 0.5,
      }),
      motherboardEmblemMat: new MeshBasicMaterial({
        map: createMotherboardEmblemTexture(),
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        toneMapped: false,
      }),
    };
  }, []);
}

const FAN_BLADE_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

type CoolingFanProps = {
  materials: PlaceholderMaterials;
  position?: [number, number, number];
  rotation?: [number, number, number];
  size?: number;
  variant?: "rgb" | "gpu";
  reducedMotion?: boolean;
  scrollSpeedRef?: MutableRefObject<number>;
};

/**
 * Detailed 120 mm-style case fan: open square frame with backplate, segmented
 * RGB ring, nine swept blades and a machined hub. Faces local +Z. Blades, hub
 * and ring accents spin continuously with delta-time inertia so interior fans
 * stay visibly alive while the case is closed or exploded.
 */
function CoolingFan({
  materials,
  position = [0, 0, 0],
  rotation,
  size = 0.58,
  variant = "rgb",
  reducedMotion = false,
  scrollSpeedRef,
}: CoolingFanProps) {
  const rgb = variant === "rgb";
  const rotorRef = useRef<Group>(null);
  const ringGroupRef = useRef<Group>(null);
  const simulatedSpeedRef = useRef(0);
  const rotorAngleRef = useRef(0);
  const ringAngleRef = useRef(0);
  const depth = size * 0.16;
  const ringR = size * 0.38;
  const tube = size * 0.034;
  const hubR = size * 0.125;
  const bladeLen = size * 0.21;
  const bladeW = size * 0.066;
  const bladeCentre = hubR + bladeLen * 0.48;
  const ringZ = depth * 0.38;
  const bladeZ = depth * 0.24;
  const hubZ = depth * 0.3;
  const hubHeight = depth * 0.36;
  const ringSegments = 6;
  const ringColors = [
    materials.glowPink,
    materials.glowPurple,
    materials.glowBlue,
    materials.glowCyan,
    materials.glowGreen,
    materials.glowYellow,
  ];
  // GPU fans use an all-blue ARGB ring that drifts as the rotor spins.
  const gpuRingColors = [
    materials.glowBlue,
    materials.glowCyan,
    materials.glowBlue,
    materials.glowCyan,
    materials.glowBlue,
    materials.glowCyan,
  ];
  const arc = (Math.PI * 2) / ringSegments - 0.045;
  const rail = size * 0.09;

  useFrame((_, delta) => {
    const dt = clamp(Number.isFinite(delta) ? delta : 0, 0, 0.05);
    const baseRps = reducedMotion ? 0.12 : rgb ? 1.9 : 2.2;
    let targetRps = baseRps;

    if (!reducedMotion) {
      const scrollVelocity = scrollSpeedRef?.current ?? 0;
      if (Number.isFinite(scrollVelocity)) {
        // Case opening / closing and page scroll spin the interior fans up.
        targetRps += Math.min(Math.abs(scrollVelocity) * 0.6, 1.4);
      }
      // Stay under the 60 Hz nine-blade half-spacing alias limit while the
      // visible speed remains clearly readable on small interior fans.
      targetRps = Math.min(targetRps, 2.6);
    }

    const lambda =
      targetRps > simulatedSpeedRef.current ? 3.4 : 2.0;
    simulatedSpeedRef.current = Math.max(
      0,
      damp(simulatedSpeedRef.current, targetRps, lambda, dt)
    );

    const maxSafeRps = Math.min(2.6, 30 / FAN_BLADE_INDICES.length);
    const visibleRps = Math.min(simulatedSpeedRef.current, maxSafeRps);
    rotorAngleRef.current =
      (rotorAngleRef.current + visibleRps * Math.PI * 2 * dt) %
      (Math.PI * 2);
    if (rotorRef.current) rotorRef.current.rotation.z = rotorAngleRef.current;

    // Rotate the segmented ring group so its colors drift slowly around the
    // fan; the ring material instances stay shared with the rest of the case.
    const ringRps = reducedMotion ? 0.018 : 0.055;
    ringAngleRef.current =
      (ringAngleRef.current - ringRps * Math.PI * 2 * dt) %
      (Math.PI * 2);
    if (ringGroupRef.current) ringGroupRef.current.rotation.z = ringAngleRef.current;
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Backplate + raised square rim leave the rotor opening visible. */}
      <RoundedBox
        args={[size * 0.96, size * 0.96, depth * 0.5]}
        radius={size * 0.045}
        smoothness={2}
        position={[0, 0, -depth * 0.25]}
        material={rgb ? materials.darkMat : materials.gpuMat}
      />
      {([-1, 1] as const).map((side) => (
        <group key={`fan-rim-${side}`}>
          <RoundedBox
            args={[size, rail, depth * 0.74]}
            radius={rail * 0.34}
            smoothness={2}
            position={[0, side * (size * 0.5 - rail * 0.5), -depth * 0.04]}
            material={rgb ? materials.caseMat : materials.gpuMat}
          />
          <RoundedBox
            args={[rail, size - rail * 1.7, depth * 0.74]}
            radius={rail * 0.34}
            smoothness={2}
            position={[side * (size * 0.5 - rail * 0.5), 0, -depth * 0.04]}
            material={rgb ? materials.caseMat : materials.gpuMat}
          />
        </group>
      ))}

      {/* Deep bezel behind the LED ring. */}
      <mesh position={[0, 0, ringZ - tube * 0.42]} material={materials.fanRimDark}>
        <torusGeometry args={[ringR + tube * 0.18, tube * 0.42, 6, 32]} />
      </mesh>

      {/* Segmented RGB ring (rainbow for case fans, blue ARGB for GPU fans). */}
      <group ref={ringGroupRef} position={[0, 0, ringZ]}>
        {rgb ? (
          ringColors.map((material, index) => (
            <mesh
              key={index}
              rotation={[
                0,
                0,
                index * ((Math.PI * 2) / ringSegments) + 0.0225,
              ]}
              material={material}
              renderOrder={2}
            >
              <torusGeometry args={[ringR, tube, 6, 10, arc]} />
            </mesh>
          ))
        ) : (
          <>
            <mesh material={materials.fanRimDark} renderOrder={2}>
              <torusGeometry args={[ringR + tube * 0.18, tube * 0.5, 8, 36]} />
            </mesh>
            {gpuRingColors.map((material, index) => (
              <mesh
                key={`gpu-ring-${index}`}
                position={[0, 0, tube * 0.64]}
                rotation={[
                  0,
                  0,
                  index * ((Math.PI * 2) / ringSegments) + 0.0225,
                ]}
                material={material}
                renderOrder={3}
              >
                <torusGeometry
                  args={[ringR + tube * 0.12, tube * 0.52, 6, 10, arc]}
                />
              </mesh>
            ))}
          </>
        )}
      </group>

      {/* Spinning rotor: nine pitched blades, machined hub and hub marks. */}
      <group ref={rotorRef}>
        {FAN_BLADE_INDICES.map((index) => (
          <group
            key={index}
            rotation={[0, 0, (index / FAN_BLADE_INDICES.length) * Math.PI * 2]}
          >
            <mesh
              position={[0, bladeCentre, bladeZ]}
              rotation={[0.1, 0.62, -0.08]}
              material={rgb ? materials.fanBladeRgb : materials.fanBladeDark}
            >
              <boxGeometry args={[bladeW, bladeLen, depth * 0.12]} />
            </mesh>
          </group>
        ))}

        {/* Machined hub cap and inner bearing badge. */}
        <mesh
          position={[0, 0, hubZ]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.metalMat}
        >
          <cylinderGeometry args={[hubR, hubR * 0.9, hubHeight, 20]} />
        </mesh>
        <mesh
          position={[0, 0, hubZ + hubHeight * 0.5 + depth * 0.018]}
          rotation={[Math.PI / 2, 0, 0]}
          material={rgb ? materials.darkMat : materials.panelMat}
        >
          <cylinderGeometry
            args={[hubR * 0.62, hubR * 0.62, depth * 0.045, 18]}
          />
        </mesh>
        {[0, 1, 2].map((index) => {
          const angle = (index / 3) * Math.PI * 2;
          const markRadius = hubR * 0.42;
          return (
            <mesh
              key={`hub-mark-${index}`}
              position={[
                Math.cos(angle) * markRadius,
                Math.sin(angle) * markRadius,
                hubZ + hubHeight * 0.5 + depth * 0.046,
              ]}
              rotation={[0, 0, angle]}
              material={rgb ? materials.glowPurple : materials.glowBlue}
            >
              <boxGeometry
                args={[size * 0.028, size * 0.014, depth * 0.022]}
              />
            </mesh>
          );
        })}
      </group>

      {/* Corner screws. */}
      {([
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ] as const).map(([sx, sy]) => (
        <mesh
          key={`screw-${sx}-${sy}`}
          position={[
            sx * size * 0.4,
            sy * size * 0.4,
            depth * 0.34,
          ]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.trimMat}
        >
          <cylinderGeometry args={[size * 0.024, size * 0.024, 0.012, 8]} />
        </mesh>
      ))}
    </group>
  );
}

const RAINBOW_COLORS = [
  "glowPink",
  "glowPurple",
  "glowBlue",
  "glowCyan",
  "glowGreen",
  "glowYellow",
] as const;

type RainbowBarProps = {
  materials: PlaceholderMaterials;
  position: [number, number, number];
  length: number;
  thickness: number;
  depth?: number;
  vertical?: boolean;
  colors?: MeshStandardMaterial[];
};

/** Segmented RGB light bar with a slim dark diffuser backing. */
function RainbowBar({
  materials,
  position,
  length,
  thickness,
  depth = 0.035,
  vertical = false,
  colors,
}: RainbowBarProps) {
  const palette =
    colors ?? RAINBOW_COLORS.map((key) => materials[key]);
  const segment = length / palette.length;

  return (
    <group position={position}>
      <mesh position={[0, 0, 0]} material={materials.caseMat}>
        <boxGeometry
          args={
            vertical
              ? [thickness * 1.3, length * 1.04, depth]
              : [length * 1.02, thickness * 1.4, depth]
          }
        />
      </mesh>
      {palette.map((material, index) => {
        const offset = -length / 2 + segment * (index + 0.5);
        return (
          <mesh
            key={index}
            position={
              vertical ? [0, offset, depth * 0.42] : [offset, 0, depth * 0.42]
            }
            material={material}
            renderOrder={2}
          >
            <boxGeometry
              args={
                vertical
                  ? [thickness * 0.86, segment * 0.9, depth * 0.2]
                  : [segment * 0.9, thickness * 0.86, depth * 0.2]
              }
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Concentric rainbow ring used on the AIO pump cap. */
function GlowRing({
  materials,
  colors,
  radius,
  tube,
  position,
}: {
  materials: PlaceholderMaterials;
  /** Dedicated glow materials that can be animated without affecting other RGB. */
  colors?: MeshStandardMaterial[];
  radius: number;
  tube: number;
  position: [number, number, number];
}) {
  const ringColors = colors ?? [
    materials.glowPink,
    materials.glowPurple,
    materials.glowCyan,
    materials.glowGreen,
  ];
  const arc = Math.PI * 0.5 - 0.055;
  return (
    <group position={position}>
      {ringColors.map((material, index) => (
        <mesh
          key={index}
          rotation={[0, 0, index * Math.PI * 0.5 + 0.028]}
          material={material}
          renderOrder={2}
        >
          <torusGeometry args={[radius, tube, 7, 12, arc]} />
        </mesh>
      ))}
    </group>
  );
}

const PLACEHOLDER_SCALE = 1.3536; // another 20% larger than 1.128 (1.44x the original 0.94)
const PLACEHOLDER_BASE_YAW = -0.58;

// Fishtank cabinet dimensions (slightly wider/deeper than a standard tower so
// the wrapped front + side glass reads like a dual-chamber showcase case).
const SIDE_GLASS_CLOSED_Z = 0.57;
const SIDE_GLASS_OPEN_SHIFT_X = -1.06;
const SIDE_GLASS_OPEN_SHIFT_Z = 0.1;
const SIDE_GLASS_OPEN_YAW = 0.08;

const FRONT_TRAY_CLOSED_X = 0.78;
const FRONT_TRAY_OPEN_SHIFT_X = 0.58;
const FRONT_TRAY_OPEN_YAW = 0.12;

const FRONT_GLASS_CLOSED_X = 0.92;
const FRONT_GLASS_OPEN_SHIFT_X = 0.98;
const FRONT_GLASS_OPEN_YAW = -0.45;

const TOP_RADIATOR_LIFT = 0.34;
const BOTTOM_TRAY_DROP = 0.34;

// Keep the ground shadow aligned with the feet after the size changes, and
// let it travel with the bottom tray during the explode.
const SHADOW_CLOSED_Y = -1.05 * PLACEHOLDER_SCALE - 0.04;
const SHADOW_OPEN_DROP = BOTTOM_TRAY_DROP * PLACEHOLDER_SCALE;
const CONTACT_SHADOW_SCALE = 7.4;

// Two oversized front ARGB infinity fans fill the showcase face above the
// NAKUL KUMAR smart display strip.
const FRONT_TRAY_FAN_Y = [-0.285, 0.495] as const;

const CASING_POSTS = [
  [-0.86, -0.5],
  [-0.86, 0.5],
  [0.86, -0.5],
  [0.86, 0.5],
] as const;

const CASE_FEET = [
  [-0.72, -0.42],
  [0.72, -0.42],
  [-0.72, 0.42],
  [0.72, 0.42],
] as const;

const GPU_FAN_X = [-0.5, -0.06, 0.38] as const;
// Separate ARGB strips: each one sits just inside its own GPU's right edge.
// The GPU housing now matches the PSU shroud width (1.38), and a small vertical
// gap between the two strips keeps each strip attached to only one unit.
const GPU_STRIP_X = 0.59;
const SHROUD_STRIP_X = 0.5;
const GPU_STRIP_LENGTH = 0.34;
const SHROUD_STRIP_LENGTH = 0.16;
const GPU_STRIP_THICKNESS = 0.04;
const GPU_STRIP_DEPTH = 0.035;
const BOTTOM_FAN_X = [-0.52, 0, 0.52] as const;
const TOP_FAN_X = [-0.5, 0, 0.5] as const;
const RAM_SLOTS_X = [0.145, 0.225, 0.305, 0.385] as const;

type OpenState = {
  sideGlass: number;
  frontTray: number;
  frontGlass: number;
  top: number;
  bottom: number;
  camera: number;
};

const openSmooth = (t: number) => t * t * (3 - 2 * t);

/** Remap a sub-range of [0, 1] into a smooth 0 -> 1 phase. */
const openPhase = (value: number, start: number, end: number) =>
  openSmooth(clamp((value - start) / (end - start), 0, 1));

/**
 * Shared exploded-view timeline. Each panel has a slightly different window so
 * the glass releases first, the frame opens, then the top/bottom assemblies
 * settle last. Every phase reaches exactly 1 by progress 1, so the hold and
 * reverse play symmetrically.
 */
function getOpenState(raw: number): OpenState {
  const p = clamp(raw, 0, 1);
  return {
    sideGlass: openPhase(p, 0, 0.84),
    frontTray: openPhase(p, 0.035, 0.92),
    frontGlass: openPhase(p, 0.045, 0.94),
    top: openPhase(p, 0.03, 0.92),
    bottom: openPhase(p, 0.03, 0.92),
    camera: openPhase(p, 0, 0.95),
  };
}

const TOP_VRM_FINS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const VRM_CAPACITOR_X = [
  -0.44, -0.36, -0.28, -0.2, -0.12, -0.04, 0.04, 0.12,
] as const;
const SATA_PORTS = [0, 1, 2, 3] as const;
const BOARD_SCREWS = [
  [-0.64, 0.69],
  [0.48, 0.69],
  [-0.64, -0.59],
  [0.48, -0.59],
] as const;

/**
 * Fishtank-showcase motherboard: textured PCB, layered VRM armor with a neon
 * emblem, finned heatsinks, socket frame, M.2 shields, chipset armor, CMOS,
 * capacitors, EPS/24-pin headers and SATA ports.
 */
function MotherboardDetails({
  materials,
}: {
  materials: PlaceholderMaterials;
}) {
  return (
    <group name="motherboard">
      <mesh position={[-0.08, 0.05, -0.415]} material={materials.boardMat}>
        <boxGeometry args={[1.24, 1.42, 0.04]} />
      </mesh>
      <mesh position={[-0.08, 0.05, -0.393]} material={materials.motherboardMat}>
        <planeGeometry args={[1.24, 1.42]} />
      </mesh>

      {/* Mounting screws */}
      {BOARD_SCREWS.map(([x, y]) => (
        <mesh
          key={`board-screw-${x}-${y}`}
          position={[x, y, -0.388]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.metalMat}
        >
          <cylinderGeometry args={[0.018, 0.018, 0.015, 12]} />
        </mesh>
      ))}

      {/* CPU socket frame under the AIO pump */}
      <RoundedBox
        args={[0.35, 0.35, 0.03]}
        radius={0.024}
        smoothness={2}
        position={[-0.28, 0.25, -0.378]}
        material={materials.darkMat}
      />
      <mesh position={[-0.28, 0.25, -0.36]} material={materials.panelMat}>
        <boxGeometry args={[0.27, 0.27, 0.01]} />
      </mesh>

      {/* Rear-left I/O + VRM armor with illuminated emblem */}
      <RoundedBox
        args={[0.16, 0.4, 0.095]}
        radius={0.026}
        smoothness={3}
        position={[-0.585, 0.39, -0.345]}
        material={materials.armorMat}
      />
      <mesh position={[-0.585, 0.598, -0.322]} material={materials.silverMat}>
        <boxGeometry args={[0.15, 0.016, 0.07]} />
      </mesh>
      <mesh position={[-0.666, 0.39, -0.306]} material={materials.silverMat}>
        <boxGeometry args={[0.016, 0.35, 0.028]} />
      </mesh>
      {([0.27, 0.215] as const).map((y) => (
        <mesh key={`armor-groove-${y}`} position={[-0.585, y, -0.296]} material={materials.darkMat}>
          <boxGeometry args={[0.11, 0.012, 0.022]} />
        </mesh>
      ))}
      <mesh position={[-0.585, 0.39, -0.294]} material={materials.darkMat}>
        <boxGeometry args={[0.125, 0.21, 0.024]} />
      </mesh>
      <mesh
        position={[-0.585, 0.402, -0.278]}
        rotation={[0, 0, -0.08]}
        material={materials.motherboardEmblemMat}
        renderOrder={1}
      >
        <planeGeometry args={[0.148, 0.172]} />
      </mesh>
      <mesh position={[-0.585, 0.17, -0.292]} material={materials.glowPurple}>
        <boxGeometry args={[0.1, 0.01, 0.016]} />
      </mesh>

      {/* Angled armor bridge linking the two VRM heatsinks */}
      <mesh
        position={[-0.445, 0.535, -0.325]}
        rotation={[0, 0, -0.58]}
        material={materials.silverMat}
      >
        <boxGeometry args={[0.175, 0.032, 0.07]} />
      </mesh>

      {/* Top VRM heatsink with finned face */}
      <RoundedBox
        args={[0.42, 0.105, 0.09]}
        radius={0.022}
        smoothness={3}
        position={[-0.17, 0.575, -0.35]}
        material={materials.armorMat}
      />
      <mesh position={[-0.17, 0.632, -0.332]} material={materials.silverMat}>
        <boxGeometry args={[0.36, 0.014, 0.062]} />
      </mesh>
      <mesh position={[-0.17, 0.575, -0.302]} material={materials.darkMat}>
        <boxGeometry args={[0.36, 0.076, 0.018]} />
      </mesh>
      {TOP_VRM_FINS.map((index) => (
        <mesh
          key={`top-vrm-fin-${index}`}
          position={[-0.325 + index * 0.044, 0.575, -0.283]}
          material={materials.silverMat}
        >
          <boxGeometry args={[0.016, 0.064, 0.014]} />
        </mesh>
      ))}

      {/* 24-pin ATX header with exposed pins */}
      <RoundedBox
        args={[0.095, 0.17, 0.075]}
        radius={0.016}
        smoothness={2}
        position={[0.465, 0.2, -0.36]}
        material={materials.frameMat}
      />
      {[0, 1, 2, 3, 4, 5].map((row) =>
        [-1, 1].map((column) => (
          <mesh
            key={`atx-pin-${row}-${column}`}
            position={[
              0.465 + column * 0.019,
              0.2 + (row - 2.5) * 0.023,
              -0.319,
            ]}
            material={materials.metalMat}
          >
            <boxGeometry args={[0.011, 0.011, 0.009]} />
          </mesh>
        ))
      )}

      {/* 8-pin EPS header */}
      <RoundedBox
        args={[0.15, 0.07, 0.075]}
        radius={0.015}
        smoothness={2}
        position={[0.34, 0.61, -0.36]}
        material={materials.darkMat}
      />
      {[0, 1].map((row) =>
        [0, 1, 2, 3].map((column) => (
          <mesh
            key={`eps-pin-${row}-${column}`}
            position={[
              0.34 + (column - 1.5) * 0.029,
              0.61 + (row - 0.5) * 0.026,
              -0.319,
            ]}
            material={materials.metalMat}
          >
            <boxGeometry args={[0.012, 0.012, 0.009]} />
          </mesh>
        ))
      )}

      {/* Vertical SATA port stack on the right edge */}
      {SATA_PORTS.map((index) => (
        <group
          key={`sata-${index}`}
          position={[0.465, -0.055 - index * 0.06, -0.36]}
        >
          <mesh material={materials.darkMat}>
            <boxGeometry args={[0.085, 0.044, 0.07]} />
          </mesh>
          <mesh position={[0, 0.014, -0.037]} material={materials.metalMat}>
            <boxGeometry args={[0.066, 0.008, 0.008]} />
          </mesh>
          <mesh position={[-0.033, 0, -0.037]} material={materials.frameMat}>
            <boxGeometry args={[0.012, 0.034, 0.012]} />
          </mesh>
        </group>
      ))}

      {/* Layered M.2 shield with angled silver graphics */}
      <RoundedBox
        args={[0.54, 0.14, 0.035]}
        radius={0.024}
        smoothness={3}
        position={[-0.07, -0.155, -0.372]}
        material={materials.armorMat}
      />
      <RoundedBox
        args={[0.28, 0.075, 0.016]}
        radius={0.012}
        smoothness={2}
        position={[-0.06, -0.155, -0.344]}
        material={materials.gpuMat}
      />
      <mesh
        position={[0.07, -0.155, -0.334]}
        rotation={[0, 0, 0.62]}
        material={materials.silverMat}
      >
        <boxGeometry args={[0.176, 0.036, 0.014]} />
      </mesh>
      <mesh
        position={[-0.11, -0.19, -0.332]}
        rotation={[0, 0, -0.55]}
        material={materials.trimMat}
      >
        <boxGeometry args={[0.12, 0.018, 0.014]} />
      </mesh>
      <mesh
        position={[-0.1, -0.155, -0.333]}
        rotation={[0, 0, 0.62]}
        material={materials.glowCyan}
        renderOrder={1}
      >
        <boxGeometry args={[0.072, 0.008, 0.012]} />
      </mesh>
      <mesh
        position={[-0.295, -0.155, -0.341]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.silverMat}
      >
        <cylinderGeometry args={[0.014, 0.014, 0.02, 12]} />
      </mesh>

      {/* Armor spine linking the rear I/O block to the chipset heatsink */}
      <RoundedBox
        args={[0.12, 0.31, 0.06]}
        radius={0.022}
        smoothness={2}
        position={[-0.585, 0.035, -0.36]}
        material={materials.armorMat}
      />
      <mesh
        position={[-0.585, 0.055, -0.322]}
        rotation={[0, 0, -0.24]}
        material={materials.silverMat}
      >
        <boxGeometry args={[0.095, 0.03, 0.016]} />
      </mesh>
      <mesh position={[-0.585, -0.04, -0.326]} material={materials.glowPurple}>
        <boxGeometry args={[0.06, 0.008, 0.014]} />
      </mesh>

      {/* Chipset armor with diagonal metallic accents */}
      <RoundedBox
        args={[0.23, 0.16, 0.06]}
        radius={0.026}
        smoothness={3}
        position={[-0.55, -0.18, -0.35]}
        material={materials.armorMat}
      />
      <mesh
        position={[-0.55, -0.18, -0.31]}
        rotation={[0, 0, -0.58]}
        material={materials.silverMat}
      >
        <boxGeometry args={[0.185, 0.052, 0.016]} />
      </mesh>
      <mesh
        position={[-0.55, -0.18, -0.3]}
        rotation={[0, 0, -0.58]}
        material={materials.trimMat}
      >
        <boxGeometry args={[0.115, 0.02, 0.012]} />
      </mesh>

      {/* CMOS battery, crystal and BIOS chip */}
      <mesh
        position={[0.06, 0.025, -0.382]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.silverMat}
      >
        <cylinderGeometry args={[0.046, 0.046, 0.02, 24]} />
      </mesh>
      <mesh
        position={[0.06, 0.025, -0.37]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.panelMat}
      >
        <cylinderGeometry args={[0.033, 0.033, 0.01, 20]} />
      </mesh>
      <mesh position={[0.06, 0.125, -0.376]} material={materials.silverMat}>
        <boxGeometry args={[0.055, 0.026, 0.02]} />
      </mesh>
      <mesh position={[-0.01, -0.06, -0.376]} material={materials.darkMat}>
        <boxGeometry args={[0.07, 0.045, 0.022]} />
      </mesh>

      {/* Solid-state VRM capacitors in the gap above the pump */}
      {VRM_CAPACITOR_X.map((x) => (
        <mesh
          key={`vrm-cap-${x}`}
          position={[x, 0.485, -0.35]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.metalMat}
        >
          <cylinderGeometry args={[0.021, 0.021, 0.08, 12]} />
        </mesh>
      ))}
      {([[-0.45, 0.19], [-0.385, -0.22]] as const).map(([x, y]) => (
        <mesh
          key={`small-cap-${x}`}
          position={[x, y, -0.365]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.silverMat}
        >
          <cylinderGeometry args={[0.017, 0.017, 0.055, 10]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * PLACEHOLDER PC — fishtank showcase tower.
 * Replace with a real model by passing modelUrl="/models/pc.glb".
 *
 * Scroll progress (0 -> 1) opens the case like the original frame sequence:
 * side glass slides left, front fan stack swings right, front glass slides
 * further right, the top radiator lifts and the bottom fan tray drops.
 */
function PlaceholderPc({
  onReady,
  progressRef,
  reducedMotion,
  quality,
}: {
  onReady?: () => void;
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
  quality: FanQuality;
}) {
  const groupRef = useRef<Group>(null);
  const sideGlassRef = useRef<Group>(null);
  const frontTrayRef = useRef<Group>(null);
  const frontGlassRef = useRef<Group>(null);
  const topAssemblyRef = useRef<Group>(null);
  const bottomTrayRef = useRef<Group>(null);
  const mountedRef = useRef(false);
  const fanScrollSpeedRef = useRef(0);
  const previousFanProgressRef = useRef(0);
  const materials = usePlaceholderMaterials();

  // RAM and AIO pump get their own emissive material clones so their ARGB
  // lights can breathe continuously without pulsing the GPU strip or fans.
  const argbBreath = useMemo(() => {
    const createChannel = (source: MeshStandardMaterial) => {
      const material = source.clone();
      return { material, base: material.emissiveIntensity };
    };
    const ramChannels = [
      materials.glowPink,
      materials.glowPurple,
      materials.glowBlue,
      materials.glowCyan,
      materials.glowGreen,
      materials.glowYellow,
    ].map(createChannel);
    const aioRingChannels = [
      materials.glowPink,
      materials.glowPurple,
      materials.glowCyan,
      materials.glowGreen,
    ].map(createChannel);
    const aioCoreChannel = createChannel(materials.glowPurple);
    return {
      ramMaterials: ramChannels.map((channel) => channel.material),
      aioRingMaterials: aioRingChannels.map((channel) => channel.material),
      aioCoreMaterial: aioCoreChannel.material,
      channels: [...ramChannels, ...aioRingChannels, aioCoreChannel],
    };
  }, [materials]);

  const tubeGeometries = useMemo(() => {
    const buildTube = (xOffset: number, zOffset: number) =>
      new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(-0.14 + xOffset, 0.4, -0.155 + zOffset),
          new Vector3(-0.06 + xOffset, 0.55, -0.11 + zOffset),
          new Vector3(0.08 + xOffset, 0.72, -0.11 + zOffset),
          new Vector3(0.22 + xOffset, 0.82, -0.18 + zOffset),
          new Vector3(0.36 + xOffset, 0.86, -0.3 + zOffset),
        ]),
        26,
        0.034,
        8,
        false
      );
    return [buildTube(0, 0.028), buildTube(0.052, -0.018)];
  }, []);

  const cableGeometries = useMemo(() => {
    const buildCable = (points: Array<[number, number, number]>, radius: number) =>
      new TubeGeometry(
        new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))),
        28,
        radius,
        8,
        false
      );
    return [
      // 24-pin ATX cable curving down from the motherboard edge into the shroud.
      buildCable(
        [
          [0.52, 0.2, -0.32],
          [0.62, 0.06, -0.25],
          [0.62, -0.22, -0.18],
          [0.58, -0.5, -0.16],
          [0.44, -0.68, -0.2],
        ],
        0.026
      ),
      // Braided GPU power cable as it rises toward the top-right grommet.
      buildCable(
        [
          [0.34, -0.3, 0.08],
          [0.47, -0.18, 0.02],
          [0.56, 0.04, -0.07],
          [0.59, 0.2, -0.24],
          [0.54, 0.34, -0.32],
        ],
        0.021
      ),
      // EPS 8-pin feed sweeping from the top VRM toward the radiator edge.
      buildCable(
        [
          [0.34, 0.61, -0.32],
          [0.42, 0.67, -0.29],
          [0.52, 0.72, -0.27],
          [0.62, 0.73, -0.23],
          [0.69, 0.67, -0.19],
        ],
        0.018
      ),
    ];
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    onReady?.();
    const root = groupRef.current;
    return () => {
      mountedRef.current = false;
      // Defer so React StrictMode's dev-only effect replay does not dispose
      // assets that are still in use; a real unmount disposes immediately next tick.
      window.setTimeout(() => {
        if (!mountedRef.current) disposeSceneGraph(root);
      }, 0);
    };
  }, [onReady]);

  useFrame((state, delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.05);
    const rawOpen = reducedMotion ? 0 : clamp(progressRef.current, 0, 1);
    const open = getOpenState(rawOpen);

    // Continuous ARGB breathing: smooth dim/bright cycle on RAM + AIO pump.
    // Reduced motion holds the original steady brightness.
    const breathPhase =
      (state.clock.elapsedTime * Math.PI * 2) / ARGB_BREATH_PERIOD;
    const breathWave = 0.5 + 0.5 * Math.sin(breathPhase);
    const breathFactor = reducedMotion
      ? 1
      : ARGB_BREATH_MIN + (ARGB_BREATH_MAX - ARGB_BREATH_MIN) * breathWave;
    for (const channel of argbBreath.channels) {
      channel.material.emissiveIntensity = channel.base * breathFactor;
    }

    // Feed normalized scroll velocity to the front fans so they spin up while
    // the case opens / closes and settle back to their idle rpm at rest.
    const scrollVelocity =
      dt > 0 ? (rawOpen - previousFanProgressRef.current) / dt : 0;
    previousFanProgressRef.current = rawOpen;
    fanScrollSpeedRef.current = clamp(scrollVelocity, -6, 6);

    const sideGlass = sideGlassRef.current;
    if (sideGlass) {
      sideGlass.position.set(
        SIDE_GLASS_OPEN_SHIFT_X * open.sideGlass,
        0.012 * open.sideGlass,
        SIDE_GLASS_CLOSED_Z + SIDE_GLASS_OPEN_SHIFT_Z * open.sideGlass
      );
      sideGlass.rotation.y = SIDE_GLASS_OPEN_YAW * open.sideGlass;
    }

    const fanTray = frontTrayRef.current;
    if (fanTray) {
      fanTray.position.set(
        FRONT_TRAY_CLOSED_X + FRONT_TRAY_OPEN_SHIFT_X * open.frontTray,
        0,
        0.05 * open.frontTray
      );
      fanTray.rotation.y =
        Math.PI / 2 + (FRONT_TRAY_OPEN_YAW - Math.PI / 2) * open.frontTray;
    }

    const frontGlass = frontGlassRef.current;
    if (frontGlass) {
      frontGlass.position.x =
        FRONT_GLASS_CLOSED_X + FRONT_GLASS_OPEN_SHIFT_X * open.frontGlass;
      frontGlass.position.z = -0.03 * open.frontGlass;
      frontGlass.rotation.y =
        Math.PI / 2 + (FRONT_GLASS_OPEN_YAW - Math.PI / 2) * open.frontGlass;
    }

    const topAssembly = topAssemblyRef.current;
    if (topAssembly) {
      topAssembly.position.y = TOP_RADIATOR_LIFT * open.top;
    }

    const bottomTray = bottomTrayRef.current;
    if (bottomTray) {
      bottomTray.position.y = -BOTTOM_TRAY_DROP * open.bottom;
    }
  });

  const ramColors = argbBreath.ramMaterials;

  const gpuStripColors = [
    materials.glowPink,
    materials.glowPurple,
    materials.glowBlue,
    materials.glowCyan,
    materials.glowGreen,
    materials.glowYellow,
    materials.glowOrange,
    materials.glowPink,
  ];
  // Continues the GPU strip's segment size and rainbow order downward.
  const shroudStripColors = [
    materials.glowGreen,
    materials.glowCyan,
    materials.glowBlue,
    materials.glowPurple,
  ];

  return (
    <group ref={groupRef} name="placeholder-pc" scale={PLACEHOLDER_SCALE}>
      <group rotation={[0, PLACEHOLDER_BASE_YAW, 0]}>
        {/* Fixed fishtank chassis: far wall, rear wall, corner posts and rims */}
        <RoundedBox
          args={[1.8, 1.92, 0.065]}
          radius={0.028}
          smoothness={2}
          position={[-0.025, 0, -0.56]}
          material={materials.caseMat}
        />
        <RoundedBox
          args={[0.065, 1.92, 1.14]}
          radius={0.028}
          smoothness={2}
          position={[-0.875, 0, 0]}
          material={materials.caseMat}
        />
        {CASING_POSTS.map(([x, z]) => (
          <mesh key={`post-${x}-${z}`} position={[x, 0, z]} material={materials.caseMat}>
            <boxGeometry args={[0.07, 1.9, 0.07]} />
          </mesh>
        ))}
        {([-0.925, 0.925] as const).map((y) => (
          <group key={`rim-${y}`}>
            <mesh position={[-0.02, y, 0.5]} material={materials.caseMat}>
              <boxGeometry args={[1.78, 0.055, 0.07]} />
            </mesh>
            <mesh position={[-0.02, y, -0.5]} material={materials.caseMat}>
              <boxGeometry args={[1.78, 0.055, 0.07]} />
            </mesh>
            <mesh position={[0.86, y, 0]} material={materials.caseMat}>
              <boxGeometry args={[0.07, 0.055, 1.06]} />
            </mesh>
            <mesh position={[-0.86, y, 0]} material={materials.caseMat}>
              <boxGeometry args={[0.07, 0.055, 1.06]} />
            </mesh>
          </group>
        ))}

        {/* Rear I/O shield, expansion-slot brackets and tall vent grille */}
        <mesh position={[-0.825, 0.6, -0.22]} material={materials.frameMat}>
          <boxGeometry args={[0.025, 0.22, 0.34]} />
        </mesh>
        <mesh position={[-0.81, 0.66, -0.22]} material={materials.metalMat}>
          <boxGeometry args={[0.012, 0.035, 0.26]} />
        </mesh>
        <mesh position={[-0.81, 0.585, -0.22]} material={materials.metalMat}>
          <boxGeometry args={[0.012, 0.03, 0.2]} />
        </mesh>
        {Array.from({ length: 7 }, (_, index) => index).map((index) => (
          <mesh
            key={`pci-bracket-${index}`}
            position={[-0.832, -0.25 - index * 0.06, -0.14]}
            material={materials.trimMat}
          >
            <boxGeometry args={[0.018, 0.026, 0.3]} />
          </mesh>
        ))}
        <RoundedBox
          args={[0.028, 0.9, 0.2]}
          radius={0.01}
          smoothness={2}
          position={[-0.826, 0.03, 0.3]}
          material={materials.frameMat}
        />
        {Array.from({ length: 17 }, (_, index) => index).map((index) =>
          ([0.265, 0.335] as const).map((z) => (
            <mesh
              key={`vent-${index}-${z}`}
              position={[-0.809, 0.45 - index * 0.048, z]}
              material={materials.silverMat}
            >
              <boxGeometry args={[0.012, 0.018, 0.058]} />
            </mesh>
          ))
        )}

        {/* Detailed motherboard */}
        <MotherboardDetails materials={materials} />

        {/* Cylindrical AIO pump with machined housing and rainbow cap */}
        <mesh
          position={[-0.28, 0.25, -0.165]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.darkMat}
        >
          <cylinderGeometry args={[0.185, 0.2, 0.17, 36]} />
        </mesh>
        <mesh
          position={[-0.28, 0.25, -0.076]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.metalMat}
        >
          <cylinderGeometry args={[0.162, 0.175, 0.048, 36]} />
        </mesh>
        <mesh
          position={[-0.28, 0.25, -0.047]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.panelMat}
        >
          <cylinderGeometry args={[0.132, 0.138, 0.02, 32]} />
        </mesh>
        <GlowRing
          materials={materials}
          colors={argbBreath.aioRingMaterials}
          radius={0.12}
          tube={0.017}
          position={[-0.28, 0.25, -0.033]}
        />
        <mesh
          position={[-0.28, 0.25, -0.03]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.metalMat}
        >
          <cylinderGeometry args={[0.056, 0.056, 0.024, 24]} />
        </mesh>
        <mesh
          position={[-0.28, 0.25, -0.016]}
          rotation={[Math.PI / 2, 0, 0]}
          material={argbBreath.aioCoreMaterial}
        >
          <cylinderGeometry args={[0.031, 0.031, 0.012, 20]} />
        </mesh>

        {/* Rotary fittings + braided AIO tubes toward the top radiator */}
        <mesh
          position={[-0.15, 0.42, -0.14]}
          rotation={[0.38, 0, -0.34]}
          material={materials.metalMat}
        >
          <cylinderGeometry args={[0.05, 0.044, 0.085, 16]} />
        </mesh>
        <mesh
          position={[-0.09, 0.41, -0.17]}
          rotation={[0.3, 0, -0.22]}
          material={materials.metalMat}
        >
          <cylinderGeometry args={[0.048, 0.042, 0.08, 16]} />
        </mesh>
        {tubeGeometries.map((geometry, index) => (
          <mesh key={index} geometry={geometry} material={materials.tubeMat} />
        ))}

        {/* Four RGB RAM sticks with metallic heatspreaders */}
        {RAM_SLOTS_X.map((x) => (
          <group key={x} position={[x, 0.1, -0.28]}>
            <RoundedBox
              args={[0.062, 0.74, 0.062]}
              radius={0.012}
              smoothness={2}
              position={[0, 0, -0.024]}
              material={materials.darkMat}
            />
            <mesh position={[0, 0.35, 0.002]} material={materials.metalMat}>
              <boxGeometry args={[0.058, 0.026, 0.058]} />
            </mesh>
            <mesh position={[0, -0.35, 0.002]} material={materials.metalMat}>
              <boxGeometry args={[0.058, 0.026, 0.058]} />
            </mesh>
            <mesh position={[0, 0, -0.002]} material={materials.boardMat}>
              <boxGeometry args={[0.048, 0.69, 0.036]} />
            </mesh>
            {ramColors.map((material, index) => (
              <mesh
                key={index}
                position={[0, 0.3 - index * 0.12, 0.012]}
                material={material}
                renderOrder={2}
              >
                <boxGeometry args={[0.046, 0.106, 0.048]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Braided power cables + connectors */}
        {cableGeometries.map((geometry, index) => (
          <mesh key={index} geometry={geometry} material={materials.tubeMat} />
        ))}

        {/* Three-fan GPU with metal frame, backplate and RGB side strip.
            The housing is deliberately shallow: front faces (fans + strips)
            stay at their original z, while the left/right side faces stop
            protruding as far behind them. */}
        <group name="gpu">
          <RoundedBox
            args={[1.38, 0.4, 0.18]}
            radius={0.05}
            smoothness={3}
            position={[-0.06, -0.49, 0.042]}
            material={materials.metalMat}
          />
          <RoundedBox
            args={[1.34, 0.36, 0.2]}
            radius={0.045}
            smoothness={3}
            position={[-0.06, -0.49, 0.06]}
            material={materials.gpuMat}
          />
          <RoundedBox
            args={[1.31, 0.045, 0.2]}
            radius={0.02}
            smoothness={2}
            position={[-0.06, -0.302, 0.07]}
            material={materials.metalMat}
          />
          <RoundedBox
            args={[1.33, 0.34, 0.02]}
            radius={0.022}
            smoothness={2}
            position={[-0.06, -0.49, -0.058]}
            material={materials.frameMat}
          />
          <RoundedBox
            args={[0.055, 0.33, 0.2]}
            radius={0.02}
            smoothness={2}
            position={[-0.71, -0.49, 0.07]}
            material={materials.frameMat}
          />
          <RoundedBox
            args={[0.055, 0.32, 0.2]}
            radius={0.02}
            smoothness={2}
            position={[0.59, -0.49, 0.07]}
            material={materials.frameMat}
          />
          <mesh position={[-0.7275, -0.49, 0.075]} material={materials.trimMat}>
            <boxGeometry args={[0.035, 0.18, 0.192]} />
          </mesh>
          {GPU_FAN_X.map((x) => (
            <CoolingFan
              key={x}
              materials={materials}
              position={[x, -0.49, 0.17]}
              size={0.37}
              variant="gpu"
              reducedMotion={reducedMotion}
              scrollSpeedRef={fanScrollSpeedRef}
            />
          ))}
          <RoundedBox
            args={[0.15, 0.052, 0.09]}
            radius={0.012}
            smoothness={2}
            position={[0.32, -0.297, 0.05]}
            material={materials.darkMat}
          />
          <mesh position={[0.32, -0.267, 0.05]} material={materials.metalMat}>
            <boxGeometry args={[0.12, 0.012, 0.07]} />
          </mesh>
          <RainbowBar
            materials={materials}
            position={[GPU_STRIP_X, -0.49, 0.185]}
            length={GPU_STRIP_LENGTH}
            thickness={GPU_STRIP_THICKNESS}
            depth={GPU_STRIP_DEPTH}
            vertical
            colors={gpuStripColors}
          />
          <mesh position={[-0.39, -0.674, 0.175]} material={materials.glowPink}>
            <boxGeometry args={[0.66, 0.016, 0.018]} />
          </mesh>
          <mesh position={[0.27, -0.674, 0.175]} material={materials.glowBlue}>
            <boxGeometry args={[0.66, 0.016, 0.018]} />
          </mesh>
        </group>

        {/* PSU shroud with integrated illuminated nameplate, RGB edge and display */}
        <RoundedBox
          args={[1.38, 0.22, 0.5]}
          radius={0.03}
          smoothness={3}
          position={[-0.06, -0.79, -0.19]}
          material={materials.caseMat}
        />
        <RoundedBox
          args={[1.2, 0.2, 0.034]}
          radius={0.022}
          smoothness={2}
          position={[-0.06, -0.79, 0.065]}
          material={materials.darkMat}
        />
        <mesh
          position={[-0.06, -0.79, 0.083]}
          material={materials.shroudDisplayMat}
          renderOrder={1}
        >
          <planeGeometry args={[1.12, 0.175]} />
        </mesh>
        <mesh position={[-0.06, -0.894, 0.068]} material={materials.glowPurple}>
          <boxGeometry args={[0.94, 0.009, 0.012]} />
        </mesh>
        <RainbowBar
          materials={materials}
          position={[GPU_STRIP_X, -0.7675, 0.185]}
          length={0.185}
          thickness={GPU_STRIP_THICKNESS}
          depth={GPU_STRIP_DEPTH}
          vertical
          colors={shroudStripColors}
        />

        {/* Removable side glass panel (slides left when open) */}
        <group
          ref={sideGlassRef}
          name="side-glass"
          position={[0, 0, SIDE_GLASS_CLOSED_Z]}
        >
          <mesh material={materials.glassMat} renderOrder={4}>
            <boxGeometry args={[1.74, 1.8, 0.028]} />
          </mesh>
          <mesh
            position={[0, 0, 0.02]}
            material={materials.glassGlintMat}
            renderOrder={5}
          >
            <planeGeometry args={[1.68, 1.74]} />
          </mesh>
          {([-0.9, 0.9] as const).map((y) => (
            <mesh key={`glass-h-${y}`} position={[0, y, 0]} material={materials.caseMat}>
              <boxGeometry args={[1.86, 0.06, 0.055]} />
            </mesh>
          ))}
          {([-0.9, 0.9] as const).map((x) => (
            <mesh key={`glass-v-${x}`} position={[x, 0, 0]} material={materials.caseMat}>
              <boxGeometry args={[0.06, 1.86, 0.055]} />
            </mesh>
          ))}
        </group>

        {/* Front fan stack (swings right and turns toward the viewer) */}
        <group
          ref={frontTrayRef}
          name="front-fan-tray"
          position={[FRONT_TRAY_CLOSED_X, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          {/* One-sided dark backing: visible from the front as a backdrop,
              but culled from the interior side so the moving rotors and RGB
              stay clearly visible through the front fan stack. */}
          <mesh position={[0, 0, -0.012]} material={materials.caseMat}>
            <planeGeometry args={[1.02, 1.84]} />
          </mesh>
          {FRONT_TRAY_FAN_Y.map((y) => (
            <RgbFan
              key={y}
              position={[0, y, 0.06]}
              size={0.72}
              quality={quality}
              reducedMotion={reducedMotion}
              scrollSpeedRef={fanScrollSpeedRef}
              openBack
            />
          ))}
          {/* Smart LCD strip: NAKUL KUMAR + developer info, moves with the tray */}
          <RoundedBox
            args={[0.91, 0.22, 0.032]}
            radius={0.02}
            smoothness={2}
            position={[0, -0.8, 0.045]}
            material={materials.darkMat}
          />
          <mesh position={[0, -0.8, 0.062]} material={materials.frontDisplayMat}>
            <planeGeometry args={[0.84, 0.1969]} />
          </mesh>
        </group>

        {/* Front tempered glass (slides further right when open) */}
        <group
          ref={frontGlassRef}
          name="front-glass"
          position={[FRONT_GLASS_CLOSED_X, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <mesh material={materials.glassMat} renderOrder={4}>
            <boxGeometry args={[1.06, 1.8, 0.028]} />
          </mesh>
          <mesh
            position={[0, 0, 0.018]}
            material={materials.glassGlintMat}
            renderOrder={5}
          >
            <planeGeometry args={[0.98, 1.74]} />
          </mesh>
          {([-0.9, 0.9] as const).map((y) => (
            <mesh key={`front-h-${y}`} position={[0, y, 0]} material={materials.caseMat}>
              <boxGeometry args={[1.18, 0.06, 0.05]} />
            </mesh>
          ))}
          {([-0.56, 0.56] as const).map((x) => (
            <mesh key={`front-v-${x}`} position={[x, 0, 0]} material={materials.caseMat}>
              <boxGeometry args={[0.06, 1.86, 0.05]} />
            </mesh>
          ))}
        </group>

        {/* Removable top lid + tinted glass roof + radiator + three fans */}
        <group ref={topAssemblyRef} name="top-assembly">
          <RoundedBox
            args={[1.88, 0.06, 1.18]}
            radius={0.028}
            smoothness={3}
            position={[0, 0.978, 0]}
            material={materials.caseMat}
          />
          <RoundedBox
            args={[1.72, 0.015, 1.02]}
            radius={0.018}
            smoothness={2}
            position={[0, 1.006, 0]}
            material={materials.panelMat}
          />
          <RoundedBox
            args={[1.72, 0.012, 1.02]}
            radius={0.016}
            smoothness={2}
            position={[0, 1.016, 0]}
            material={materials.glassMat}
            renderOrder={4}
          />
          <mesh
            position={[0, 1.024, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.glassGlintMat}
            renderOrder={5}
          >
            <planeGeometry args={[1.62, 0.94]} />
          </mesh>
          {([-0.525, 0.525] as const).map((z) => (
            <mesh key={`top-trim-z-${z}`} position={[0, 1.007, z]} material={materials.trimMat}>
              <boxGeometry args={[1.74, 0.014, 0.016]} />
            </mesh>
          ))}
          {([-0.875, 0.875] as const).map((x) => (
            <mesh key={`top-trim-x-${x}`} position={[x, 1.007, 0]} material={materials.trimMat}>
              <boxGeometry args={[0.016, 0.014, 1.04]} />
            </mesh>
          ))}
          <mesh position={[0.68, 1.022, 0.546]} material={materials.metalMat}>
            <cylinderGeometry args={[0.028, 0.028, 0.018, 20]} />
          </mesh>
          <mesh position={[0.68, 1.033, 0.546]} material={materials.glowWhite}>
            <cylinderGeometry args={[0.014, 0.014, 0.008, 16]} />
          </mesh>
          {([0.56, 0.48] as const).map((x) => (
            <mesh key={`top-usb-${x}`} position={[x, 1.021, 0.546]} material={materials.darkMat}>
              <boxGeometry args={[0.06, 0.012, 0.022]} />
            </mesh>
          ))}
          <mesh position={[0, 0.943, 0]} material={materials.frameMat}>
            <boxGeometry args={[1.68, 0.02, 1.0]} />
          </mesh>
          <RoundedBox
            args={[1.58, 0.11, 0.48]}
            radius={0.028}
            smoothness={2}
            position={[0, 0.84, -0.02]}
            material={materials.gpuMat}
          />
          {Array.from({ length: 14 }, (_, index) => index).map((index) => (
            <mesh
              key={`radiator-fin-${index}`}
              position={[-0.65 + index * 0.1, 0.84, 0.218]}
              material={index % 2 === 0 ? materials.trimMat : materials.metalMat}
            >
              <boxGeometry args={[0.022, 0.082, 0.012]} />
            </mesh>
          ))}
          {TOP_FAN_X.map((x) => (
            <CoolingFan
              key={x}
              materials={materials}
              position={[x, 0.765, -0.02]}
              rotation={[Math.PI / 2, 0, 0]}
              size={0.46}
              variant="rgb"
              reducedMotion={reducedMotion}
              scrollSpeedRef={fanScrollSpeedRef}
            />
          ))}
        </group>

        {/* Removable bottom tray with three upward-facing RGB fans */}
        <group ref={bottomTrayRef} name="bottom-tray">
          <RoundedBox
            args={[1.86, 0.055, 1.16]}
            radius={0.022}
            smoothness={2}
            position={[0, -0.965, 0]}
            material={materials.caseMat}
          />
          {([-0.555, 0.555] as const).map((z) => (
            <mesh key={`tray-rail-${z}`} position={[0, -0.93, z]} material={materials.trimMat}>
              <boxGeometry args={[1.78, 0.016, 0.028]} />
            </mesh>
          ))}
          {BOTTOM_FAN_X.map((x) => (
            <CoolingFan
              key={x}
              materials={materials}
              position={[x, -0.902, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              size={0.46}
              variant="rgb"
              reducedMotion={reducedMotion}
              scrollSpeedRef={fanScrollSpeedRef}
            />
          ))}
          {CASE_FEET.map(([x, z]) => (
            <RoundedBox
              key={`foot-${x}-${z}`}
              args={[0.2, 0.06, 0.26]}
              radius={0.018}
              smoothness={2}
              position={[x, -1.02, z]}
              material={materials.darkMat}
            />
          ))}
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Real GLB loading (Draco + Meshopt)                                  */
/* ------------------------------------------------------------------ */

function GltfPc({
  modelUrl,
  onReady,
}: {
  modelUrl: string;
  onReady?: () => void;
}) {
  // Warm the loader cache as early as possible; useGLTF shares this cache.
  useGLTF.preload(modelUrl, GLTF_DRACO, GLTF_MESHOPT);
  const gltf = useGLTF(modelUrl, GLTF_DRACO, GLTF_MESHOPT);

  const model = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);

    const bounds = new Box3().setFromObject(clone);
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z);
    const scale = maxDimension > 0 ? TARGET_MODEL_SIZE / maxDimension : 1;

    clone.scale.setScalar(scale);
    clone.position.set(
      -center.x * scale,
      -center.y * scale,
      -center.z * scale
    );

    clone.traverse((child) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material;
      const list: Material[] = !material
        ? []
        : Array.isArray(material)
          ? material
          : [material];
      for (const item of list) {
        const record = item as Material & { envMapIntensity?: number };
        if (typeof record.envMapIntensity === "number") {
          record.envMapIntensity = ENVIRONMENT_INTENSITY;
        }
      }
    });

    return clone;
  }, [gltf.scene]);

  const mountedRef = useRef(false);
  const latestModelRef = useRef<Group>(model);

  useEffect(() => {
    mountedRef.current = true;
    latestModelRef.current = model;
    onReady?.();
    return () => {
      mountedRef.current = false;
    };
  }, [model, onReady]);

  useEffect(() => {
    latestModelRef.current = model;
    const captured = model;
    return () => {
      window.setTimeout(() => {
        if (!mountedRef.current) {
          disposeSceneGraph(captured);
          useGLTF.clear(modelUrl);
        } else if (latestModelRef.current !== captured) {
          disposeSceneGraph(captured);
        }
      }, 0);
    };
  }, [model, modelUrl]);

  return <primitive object={model} />;
}

/* ------------------------------------------------------------------ */
/* Rotation / float rig                                                */
/* ------------------------------------------------------------------ */

function PcRig({
  children,
  progressRef,
  spinRef,
  reducedMotion,
}: {
  children: ReactNode;
  progressRef: MutableRefObject<number>;
  spinRef: MutableRefObject<PointerSpinState>;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<Group>(null);
  const smoothRef = useRef({
    yaw: 0,
    tilt: 0,
    idleYaw: 0,
    idleDelay: IDLE_ROTATE_DELAY,
  });

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const spin = spinRef.current;
    const smooth = smoothRef.current;
    const progress = reducedMotion ? 0 : progressRef.current;

    // Drag inertia + spring-back of drag tilt.
    if (!spin.dragging) {
      spin.yaw += spin.velocity * dt;
      spin.velocity *= Math.exp(-INERTIA_DAMPING * dt);
      if (Math.abs(spin.velocity) < 0.001) spin.velocity = 0;
      spin.tilt = damp(spin.tilt, 0, TILT_RETURN_DAMPING, dt);
    }

    // Idle auto-rotate only while at the top, idle and not reduced-motion.
    // Idle yaw resets while scrolling so progress 0 always maps to the same
    // base orientation (plus the user's own drag yaw).
    const busy = spin.dragging || spin.pointerInside || progress > 0.0001;
    if (busy) {
      smooth.idleDelay = IDLE_ROTATE_DELAY;
      smooth.idleYaw = 0;
    } else {
      smooth.idleDelay = Math.max(0, smooth.idleDelay - dt);
    }

    const idleActive = !reducedMotion && smooth.idleDelay <= 0;
    if (idleActive) {
      smooth.idleYaw += IDLE_ROTATE_SPEED * dt;
    } else if (smooth.idleYaw !== 0) {
      smooth.idleYaw = damp(smooth.idleYaw, 0, IDLE_RESET_DAMPING, dt);
      if (Math.abs(smooth.idleYaw) < 0.0001) smooth.idleYaw = 0;
    }

    const parallaxActive = !reducedMotion && !spin.dragging && progress <= 0.0001;
    const pointerYaw = parallaxActive ? spin.pointerX * PARALLAX_YAW : 0;
    const pointerTilt = parallaxActive ? spin.pointerY * PARALLAX_TILT : 0;

    const scrollSpin = reducedMotion
      ? 0
      : progress * Math.PI * 2 * SCROLL_TURNS;
    const targetYaw = spin.yaw + scrollSpin + pointerYaw + smooth.idleYaw;
    const targetTilt = clamp(
      spin.tilt + pointerTilt,
      -TILT_LIMIT_RAD,
      TILT_LIMIT_RAD
    );

    smooth.yaw = damp(smooth.yaw, targetYaw, YAW_DAMPING, dt);
    smooth.tilt = damp(smooth.tilt, targetTilt, TILT_DAMPING, dt);

    // Snap tiny residuals so returning to the top ends at the exact angle.
    if (Math.abs(smooth.yaw - targetYaw) < 0.0001) smooth.yaw = targetYaw;
    if (Math.abs(smooth.tilt - targetTilt) < 0.0001) smooth.tilt = targetTilt;

    group.rotation.y = smooth.yaw;
    group.rotation.x = smooth.tilt;
    group.position.y = reducedMotion
      ? 0
      : Math.sin(state.clock.elapsedTime * IDLE_FLOAT_SPEED) *
        IDLE_FLOAT_AMPLITUDE;
  });

  return <group ref={groupRef}>{children}</group>;
}

/* ------------------------------------------------------------------ */
/* Scene contents                                                      */
/* ------------------------------------------------------------------ */

function ContactShadowRig({
  progressRef,
  reducedMotion,
}: {
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<Group>(null);

  useFrame(() => {
    const raw = reducedMotion ? 0 : clamp(progressRef.current, 0, 1);
    const open = getOpenState(raw).bottom;
    if (groupRef.current) {
      groupRef.current.position.y = SHADOW_CLOSED_Y - SHADOW_OPEN_DROP * open;
    }
  });

  return (
    <group ref={groupRef} position={[0, SHADOW_CLOSED_Y, 0]}>
      <ContactShadows
        position={[0, 0, 0]}
        opacity={0.55}
        scale={CONTACT_SHADOW_SCALE}
        blur={2.4}
        far={4}
        resolution={512}
        color="#000000"
      />
    </group>
  );
}

/**
 * Subtle dolly-back tied to the explode timeline. The closed model is 20%
 * larger, then the camera eases away just enough to keep the fully opened
 * panels inside the card with crisp margins, returning exactly at progress 0.
 */
function CameraDollyRig({
  progressRef,
  reducedMotion,
  enabled,
}: {
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
  enabled: boolean;
}) {
  const { camera } = useThree();

  useFrame(() => {
    const raw = enabled && !reducedMotion ? clamp(progressRef.current, 0, 1) : 0;
    const open = getOpenState(raw).camera;
    camera.position.set(
      0,
      CAMERA_Y,
      CAMERA_CLOSED_Z + (CAMERA_OPEN_Z - CAMERA_CLOSED_Z) * open
    );
    camera.lookAt(0, CAMERA_LOOK_Y, 0);
  });

  return null;
}

function SceneContent({
  modelUrl,
  progressRef,
  spinRef,
  reducedMotion,
  isMobile,
  onReady,
}: {
  modelUrl: string | null;
  progressRef: MutableRefObject<number>;
  spinRef: MutableRefObject<PointerSpinState>;
  reducedMotion: boolean;
  isMobile: boolean;
  onReady?: () => void;
}) {
  return (
    <>
      <SafeEnvironment />

      {/* Crisp key light is kept on all breakpoints. */}
      <ambientLight intensity={isMobile ? 0.34 : 0.22} />
      <directionalLight
        position={[3.5, 5, 4]}
        intensity={KEY_LIGHT_INTENSITY}
        color={KEY_LIGHT_COLOR}
      />

      {/* Extra purple rim light is desktop-only. */}
      {!isMobile && (
        <directionalLight
          position={[-3.5, 2.2, -3]}
          intensity={RIM_LIGHT_INTENSITY}
          color={RIM_LIGHT_COLOR}
        />
      )}

      <CameraDollyRig
        progressRef={progressRef}
        reducedMotion={reducedMotion}
        enabled={!modelUrl}
      />

      <PcRig
        progressRef={progressRef}
        spinRef={spinRef}
        reducedMotion={reducedMotion}
      >
        {modelUrl ? (
          <Suspense fallback={null}>
            <GltfPc modelUrl={modelUrl} onReady={onReady} />
          </Suspense>
        ) : (
          <PlaceholderPc
            onReady={onReady}
            progressRef={progressRef}
            reducedMotion={reducedMotion}
            quality={isMobile ? "low" : "high"}
          />
        )}
      </PcRig>

      {/* ContactShadows are desktop-only and follow the exploded tray. */}
      {!isMobile && (
        <ContactShadowRig
          progressRef={progressRef}
          reducedMotion={reducedMotion}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Public component                                                    */
/* ------------------------------------------------------------------ */

export default function PcScene({
  modelUrl = null,
  progressRef,
  active,
  reducedMotion = false,
  onReady,
  onError,
}: PcSceneProps) {
  const isMobile = useIsMobile();
  const [supported] = useState(() => supportsWebGL());
  const [failed, setFailed] = useState(false);
  const spin = usePointerSpin(supported && !failed);
  const cleanupRef = useRef<(() => void) | null>(null);

  const reportError = useCallback(() => {
    setFailed(true);
    onError?.();
  }, [onError]);

  useEffect(() => {
    if (!supported) reportError();
  }, [reportError, supported]);

  useEffect(
    () => () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    },
    []
  );

  if (!supported || failed) return null;

  return (
    <div
      className="absolute inset-0 select-none"
      style={{
        touchAction: "pan-y",
        cursor: "grab",
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
      {...spin.handlers}
    >
      <SceneErrorBoundary onError={reportError}>
        <Canvas
          dpr={isMobile ? MOBILE_DPR : DESKTOP_DPR}
          frameloop={active ? "always" : "never"}
          camera={{ fov: 35, position: [0, 0.4, 5], near: 0.1, far: 50 }}
          gl={{ antialias: true, alpha: true }}
          fallback={null}
          resize={{ offsetSize: true, scroll: false }}
          style={{ touchAction: "pan-y" }}
          onCreated={(state) => {
            cleanupRef.current?.();

            const gl = state.gl;
            gl.toneMapping = ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.1;
            gl.outputColorSpace = SRGBColorSpace;

            const canvas = gl.domElement;
            canvas.style.touchAction = "pan-y";
            state.camera.lookAt(0, 0.02, 0);

            const handleContextLost = (event: Event) => {
              event.preventDefault();
              reportError();
            };
            const handleCreationError = () => reportError();

            canvas.addEventListener("webglcontextlost", handleContextLost);
            canvas.addEventListener(
              "webglcontextcreationerror",
              handleCreationError
            );

            cleanupRef.current = () => {
              canvas.removeEventListener(
                "webglcontextlost",
                handleContextLost
              );
              canvas.removeEventListener(
                "webglcontextcreationerror",
                handleCreationError
              );
            };
          }}
        >
          <SceneContent
            modelUrl={modelUrl}
            progressRef={progressRef}
            spinRef={spin.stateRef}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            onReady={onReady}
          />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}
