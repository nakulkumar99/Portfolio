import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type GlobeTheme = "light" | "dark" | "auto";

export type GlobeProps = {
  /** Number of surface dots. */
  dots?: number;
  /** Rotation speed multiplier. */
  speed?: number;
  /** Dot size. */
  size?: number;
  className?: string;
  /** Palette mode; `auto` follows `prefers-color-scheme`. */
  theme?: GlobeTheme;
  /** Pause the render loop while the globe is off screen. */
  pauseOffscreen?: boolean;
};

/**
 * A dotted purple globe: Fibonacci-sphere surface dots with a faint inner
 * sphere for depth. Ported from the 21st.dev reference to this Vite setup:
 * the scene container and theme lookup are inlined here (no shadcn tokens,
 * no path alias), and rotation stops under `prefers-reduced-motion`.
 *
 * The two orbiting rings and the 22 tool chips are layered over this canvas
 * by the Skills section, where they stay interactive and accessible.
 */

const PALETTES: Record<"light" | "dark", { primary: string; muted: string }> = {
  dark: { primary: "#a78bfa", muted: "#818cf8" },
  light: { primary: "#7c3aed", muted: "#4f46e5" },
};

let sharedDotGlowTexture: THREE.CanvasTexture | null = null;

/** Soft radial sprite used only by an additive points layer for a subtle dot glow. */
function getDotGlowTexture() {
  if (sharedDotGlowTexture) return sharedDotGlowTexture;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.3, "rgba(255, 255, 255, 0.68)");
  gradient.addColorStop(0.66, "rgba(255, 255, 255, 0.16)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  sharedDotGlowTexture = new THREE.CanvasTexture(canvas);
  sharedDotGlowTexture.colorSpace = THREE.SRGBColorSpace;
  sharedDotGlowTexture.needsUpdate = true;
  return sharedDotGlowTexture;
}

/** Evenly distribute `count` points on a sphere (Fibonacci sphere). */
function fibonacciSphere(count: number, radius: number) {
  const positions = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(count - 1, 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    positions[i * 3] = Math.cos(theta) * r * radius;
    positions[i * 3 + 1] = y * radius;
    positions[i * 3 + 2] = Math.sin(theta) * r * radius;
  }
  return positions;
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = React.useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia(query).matches;
  });

  React.useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

function GlobeMesh({
  dots,
  speed,
  size,
  primaryColor,
  mutedColor,
  still,
}: {
  dots: number;
  speed: number;
  size: number;
  primaryColor: string;
  mutedColor: string;
  still: boolean;
}) {
  const groupRef = React.useRef<THREE.Group>(null);
  const positions = React.useMemo(() => fibonacciSphere(dots, 2), [dots]);
  const dotGlowTexture = getDotGlowTexture();

  useFrame((_, delta) => {
    if (!still && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.25 * speed;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.4, 0, 0.15]}>
      {/* dotted surface */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={primaryColor}
          size={size}
          sizeAttenuation
          transparent
          opacity={0.9}
          depthWrite={false}
        />
      </points>

      {/* subtle additive glow on the dotted surface only */}
      {dotGlowTexture && (
        <points renderOrder={1}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            color={primaryColor}
            map={dotGlowTexture}
            size={size * 2.4}
            sizeAttenuation
            transparent
            opacity={0.40}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      )}

      {/* faint inner sphere for depth */}
      <mesh>
        <sphereGeometry args={[1.97, 32, 32]} />
        <meshBasicMaterial color={mutedColor} transparent opacity={0.06} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function Globe({
  dots = 1800,
  speed = 0.3,
  size = 0.035,
  className,
  theme = "dark",
  pauseOffscreen = true,
}: GlobeProps) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [inView, setInView] = React.useState(true);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const systemLight = useMediaQuery("(prefers-color-scheme: light)");
  const resolvedTheme = theme === "auto" ? (systemLight ? "light" : "dark") : theme;
  const palette = PALETTES[resolvedTheme];

  React.useEffect(() => {
    if (!pauseOffscreen) return;
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "180px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pauseOffscreen]);

  return (
    <div ref={wrapRef} className={`relative h-full w-full${className ? ` ${className}` : ""}`}>
      <Canvas
        camera={{ position: [0, 0, 6], fov: 42 }}
        dpr={[1, 2]}
        frameloop={inView ? "always" : "never"}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <GlobeMesh
          dots={dots}
          speed={speed}
          size={size}
          primaryColor={palette.primary}
          mutedColor={palette.muted}
          still={reduceMotion}
        />
      </Canvas>
    </div>
  );
}

export default Globe;
