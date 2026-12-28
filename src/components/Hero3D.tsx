"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------------ */
/* Hero choreography                                                    */
/* ------------------------------------------------------------------ */

const PIN_VH_MULTIPLE = 3.2;
const IMMERSE_ZOOM = 1.35;
const CARD_W = 4.3;
const CARD_H = 2.85;
const CARD_IMAGE_PATH = "/hero-workstation.webp";
const CARD_IMAGE_ASPECT = 974 / 632;
const CAMERA_FOV = 36;
const CAMERA_Z = 9;

type Hero3DProps = {
  id?: string;
  accentHex?: string;
  children?: ReactNode;
};

type Shard = {
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
  color: string;
};

const SHARDS: Shard[] = [
  {
    position: [-2.95, 1.55, 0.15],
    rotation: [0.2, 0.5, 0.15],
    size: [0.72, 0.46, 0.045],
    color: "#8b5cf6",
  },
  {
    position: [3.0, 1.32, -0.25],
    rotation: [-0.15, -0.35, -0.2],
    size: [0.6, 0.4, 0.04],
    color: "#6366f1",
  },
  {
    position: [-2.78, -1.52, 0.35],
    rotation: [0.25, 0.35, -0.12],
    size: [0.55, 0.36, 0.04],
    color: "#38bdf8",
  },
  {
    position: [2.86, -1.46, 0.25],
    rotation: [-0.25, 0.5, 0.18],
    size: [0.68, 0.44, 0.045],
    color: "#a855f7",
  },
  {
    position: [0.35, 2.18, -0.45],
    rotation: [0.45, 0.1, 0.1],
    size: [0.8, 0.5, 0.04],
    color: "#818cf8",
  },
];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  return reduced;
}

/* ------------------------------------------------------------------ */
/* 3D scene                                                             */
/* ------------------------------------------------------------------ */

function useGlowTexture() {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    gradient.addColorStop(0, "rgba(196, 181, 253, 0.95)");
    gradient.addColorStop(0.24, "rgba(139, 92, 246, 0.55)");
    gradient.addColorStop(0.55, "rgba(59, 130, 246, 0.18)");
    gradient.addColorStop(1, "rgba(59, 130, 246, 0)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
}

function useParticleField(count = 140) {
  return useMemo(() => {
    const positions = new Float32Array(count * 3);
    let seed = 1337;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const radius = 2.7 + random() * 5.2;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = radius * Math.cos(phi) * 0.55 - 1.8;
    }
    return positions;
  }, [count]);
}

function HoloCard({ accentHex }: { accentHex: string }) {
  const texture = useLoader(TextureLoader, CARD_IMAGE_PATH) as Texture;

  useEffect(() => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  }, [texture]);

  const imageWidth = CARD_W - 0.24;
  const imageHeight = imageWidth / CARD_IMAGE_ASPECT;

  return (
    <group>
      {/* Glass slab */}
      <RoundedBox args={[CARD_W, CARD_H, 0.1]} radius={0.16} smoothness={5}>
        <meshStandardMaterial
          color="#0b0618"
          metalness={0.72}
          roughness={0.22}
          emissive="#2e1065"
          emissiveIntensity={0.55}
          transparent
          opacity={0.84}
        />
      </RoundedBox>

      {/* Soft colored rim */}
      <RoundedBox
        args={[CARD_W + 0.07, CARD_H + 0.07, 0.04]}
        radius={0.17}
        smoothness={5}
        position={[0, 0, -0.055]}
      >
        <meshBasicMaterial
          color={accentHex}
          transparent
          opacity={0.34}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </RoundedBox>

      {/* Optimized workstation cutout */}
      <mesh position={[0, 0, 0.064]}>
        <planeGeometry args={[imageWidth, imageHeight]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.01}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>

      {/* Very light glass sheen over the face */}
      <mesh position={[0, 0, 0.068]}>
        <planeGeometry args={[CARD_W - 0.08, CARD_H - 0.08]} />
        <meshBasicMaterial
          color="#c4b5fd"
          transparent
          opacity={0.045}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function HeroScene({
  progressRef,
  reduced,
  accentHex,
}: {
  progressRef: MutableRefObject<number>;
  reduced: boolean;
  accentHex: string;
}) {
  const rootRef = useRef<Group>(null);
  const orbitARef = useRef<Group>(null);
  const orbitBRef = useRef<Group>(null);
  const orbitCRef = useRef<Group>(null);
  const orbitFrontRef = useRef<Group>(null);
  const shardsRef = useRef<Group>(null);
  const starsRef = useRef<Group>(null);
  const glowRef = useRef<Mesh>(null);
  const glowMatRef = useRef<MeshBasicMaterial>(null);

  const smoothRef = useRef({ p: 0, px: 0, py: 0 });
  const glowTexture = useGlowTexture();
  const particles = useParticleField();

  useFrame((state, delta) => {
    const smooth = smoothRef.current;
    const targetP = reduced ? 0 : progressRef.current;
    smooth.p += (targetP - smooth.p) * Math.min(1, delta * 7);

    const targetPx = reduced ? 0 : state.pointer.x;
    const targetPy = reduced ? 0 : state.pointer.y;
    smooth.px += (targetPx - smooth.px) * Math.min(1, delta * 4.5);
    smooth.py += (targetPy - smooth.py) * Math.min(1, delta * 4.5);

    const p = smooth.p;
    const t = reduced ? 0 : state.clock.elapsedTime;
    const mobile = state.size.width < 768;

    // 0 -> 1 -> 0 bell curve: push in, hold at full immersion, settle back.
    const immersion =
      smoothstep(0.13, 0.44, p) * (1 - smoothstep(0.82, 0.98, p));

    const camera = state.camera as PerspectiveCamera;
    const vh =
      2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const vw = vh * camera.aspect;

    const baseScale = Math.min(
      1,
      (vw * (mobile ? 0.8 : 0.35)) / CARD_W,
      (vh * (mobile ? 0.34 : 0.42)) / CARD_H,
    );
    const maxScale = (vh * 0.86) / CARD_H;
    const scale = Math.min(
      baseScale * (1 + immersion * IMMERSE_ZOOM),
      maxScale,
    );

    if (rootRef.current) {
      const bob = reduced ? 0 : Math.sin(t * 0.85) * 0.045;
      const mobileLift = mobile ? 0.38 : 0;
      rootRef.current.scale.setScalar(scale);
      rootRef.current.position.set(
        smooth.px * 0.12,
        mobileLift + bob - smooth.py * 0.09 - immersion * 0.05,
        0,
      );

      const idleY = reduced ? 0 : Math.sin(t * 0.45) * 0.05;
      const idleX = reduced ? 0 : Math.sin(t * 0.6) * 0.025;
      const flatten = 1 - immersion * 0.94;
      rootRef.current.rotation.set(
        (0.1 + idleX - smooth.py * 0.12) * flatten,
        (-0.26 + idleY + smooth.px * 0.16) * flatten,
        (Math.sin(t * 0.35) * 0.015 + smooth.px * 0.02) *
          (1 - immersion * 0.85),
      );
    }

    if (orbitARef.current) {
      orbitARef.current.rotation.z = t * 0.16 + p * Math.PI * 0.9;
    }
    if (orbitBRef.current) {
      orbitBRef.current.rotation.z = -t * 0.12 - p * Math.PI * 1.1;
    }
    if (orbitCRef.current) {
      orbitCRef.current.rotation.z = t * 0.09 + p * Math.PI * 0.6;
    }
    if (orbitFrontRef.current) {
      orbitFrontRef.current.rotation.z = -t * 0.2 - p * Math.PI * 1.5;
    }
    if (shardsRef.current) {
      shardsRef.current.rotation.y = t * 0.055 + p * 0.95;
      shardsRef.current.rotation.x = Math.sin(t * 0.25) * 0.05;
    }
    if (starsRef.current) {
      starsRef.current.rotation.y = t * 0.012 + p * 0.5;
      starsRef.current.rotation.z = Math.sin(t * 0.1) * 0.035;
    }
    if (glowRef.current) {
      const pulse = reduced ? 0 : Math.sin(t * 1.35) * 0.035;
      glowRef.current.scale.setScalar(1 + pulse + immersion * 0.22);
    }
    if (glowMatRef.current) {
      glowMatRef.current.opacity = 0.46 + immersion * 0.24;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Ambient bloom behind the card (no post-processing required) */}
      <mesh ref={glowRef} position={[0, 0, -0.65]}>
        <planeGeometry args={[9.2, 7]} />
        <meshBasicMaterial
          ref={glowMatRef}
          map={glowTexture ?? undefined}
          transparent
          opacity={0.46}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Deep-space particle dust */}
      <group ref={starsRef}>
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[particles, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            color="#c4b5fd"
            size={0.026}
            sizeAttenuation
            transparent
            opacity={0.62}
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
          />
        </points>
      </group>

      {/* Orbital infrastructure */}
      <group position={[0, 0, -0.45]}>
        <group ref={orbitARef} rotation={[1.08, 0.22, 0]}>
          <mesh>
            <torusGeometry args={[2.55, 0.012, 8, 192]} />
            <meshBasicMaterial
              color="#a78bfa"
              transparent
              opacity={0.55}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[2.55, 0, 0]}>
            <sphereGeometry args={[0.06, 16, 16]} />
            <meshBasicMaterial color="#f5f3ff" toneMapped={false} />
          </mesh>
          <mesh position={[-1.8, 0, 0]}>
            <sphereGeometry args={[0.035, 12, 12]} />
            <meshBasicMaterial color="#60a5fa" toneMapped={false} />
          </mesh>
        </group>

        <group ref={orbitBRef} rotation={[0.65, -0.55, 0.4]}>
          <mesh>
            <torusGeometry args={[2.95, 0.01, 8, 192]} />
            <meshBasicMaterial
              color="#60a5fa"
              transparent
              opacity={0.48}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[2.95, 0, 0]}>
            <sphereGeometry args={[0.05, 16, 16]} />
            <meshBasicMaterial color="#dbeafe" toneMapped={false} />
          </mesh>
        </group>

        <group ref={orbitCRef} rotation={[-0.35, 0.75, -0.6]}>
          <mesh>
            <torusGeometry args={[3.32, 0.009, 8, 192]} />
            <meshBasicMaterial
              color="#c084fc"
              transparent
              opacity={0.36}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[3.32, 0, 0]}>
            <sphereGeometry args={[0.042, 12, 12]} />
            <meshBasicMaterial color="#f3e8ff" toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* Floating glass shards */}
      <group ref={shardsRef}>
        {SHARDS.map((shard, index) => (
          <group
            key={index}
            position={shard.position}
            rotation={shard.rotation}
          >
            {/* Colored halo */}
            <RoundedBox
              args={[
                shard.size[0] + 0.07,
                shard.size[1] + 0.07,
                shard.size[2] * 0.6,
              ]}
              radius={0.07}
              smoothness={3}
              position={[0, 0, -0.015]}
            >
              <meshBasicMaterial
                color={shard.color}
                transparent
                opacity={0.28}
                blending={AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </RoundedBox>
            {/* Glass body */}
            <RoundedBox args={shard.size} radius={0.05} smoothness={3}>
              <meshStandardMaterial
                color="#100a20"
                emissive={shard.color}
                emissiveIntensity={0.5}
                metalness={0.8}
                roughness={0.24}
                transparent
                opacity={0.78}
              />
            </RoundedBox>
          </group>
        ))}
      </group>

      {/* Workstation hologram card */}
      <Suspense fallback={null}>
        <HoloCard accentHex={accentHex} />
      </Suspense>

      {/* Foreground arc that crosses the face for depth */}
      <group
        ref={orbitFrontRef}
        position={[0, 0, 0.34]}
        rotation={[0.58, 0.32, -0.3]}
      >
        <mesh>
          <torusGeometry args={[2.72, 0.009, 8, 160, Math.PI * 1.3]} />
          <meshBasicMaterial
            color="#c4b5fd"
            transparent
            opacity={0.55}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[2.72, 0, 0]}>
          <sphereGeometry args={[0.05, 14, 14]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Hero shell                                                           */
/* ------------------------------------------------------------------ */

export function Hero3D({
  id = "home",
  accentHex = "#7c3aed",
  children,
}: Hero3DProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleTopRef = useRef<HTMLHeadingElement>(null);
  const titleBottomRef = useRef<HTMLHeadingElement>(null);
  const progressRef = useRef(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) {
      progressRef.current = 0;
      return;
    }
    const section = sectionRef.current;
    const titleTop = titleTopRef.current;
    const titleBottom = titleBottomRef.current;
    if (!section || !titleTop || !titleBottom) return;

    const media = gsap.matchMedia();
    media.add("(min-width: 768px)", () => {
      progressRef.current = 0;
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
          },
        },
      });

      timeline
        .to(
          titleTop,
          {
            x: () => -(window.innerWidth * 0.36),
            opacity: 0,
            ease: "power2.in",
            duration: 0.17,
          },
          0.04,
        )
        .to(
          titleBottom,
          {
            x: () => window.innerWidth * 0.36,
            opacity: 0,
            ease: "power2.in",
            duration: 0.17,
          },
          0.04,
        )
        .to(
          titleTop,
          {
            x: 0,
            opacity: 1,
            ease: "power2.out",
            duration: 0.18,
          },
          0.82,
        )
        .to(
          titleBottom,
          {
            x: 0,
            opacity: 1,
            ease: "power2.out",
            duration: 0.18,
          },
          0.82,
        );

      return () => {
        progressRef.current = 0;
      };
    });

    return () => media.revert();
  }, [reduced]);

  return (
    <section
      id={id}
      ref={sectionRef}
      className="relative h-[100svh] w-full overflow-clip text-white md:h-[var(--hero-h)]"
      style={
        {
          "--hero-h": reduced
            ? "100svh"
            : `${(PIN_VH_MULTIPLE + 1) * 100}svh`,
        } as CSSProperties
      }
      aria-label="Cinematic 3D scroll hero"
    >
      <h1 className="sr-only">Nakul Kumar — Full Stack Web Developer</h1>

      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Local aura layered over the app-wide backdrop */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              "radial-gradient(50% 46% at 50% 48%, rgba(124,58,237,0.20) 0%, rgba(79,70,229,0.08) 44%, transparent 74%)",
          }}
        />

        {/* Three.js scene */}
        <div className="absolute inset-0 z-[1]">
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0, CAMERA_Z], fov: CAMERA_FOV }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: "high-performance",
            }}
          >
            <Suspense fallback={null}>
              <HeroScene
                progressRef={progressRef}
                reduced={reduced}
                accentHex={accentHex}
              />
            </Suspense>
          </Canvas>
        </div>

        {/* Headline layer */}
        <h2
          ref={titleTopRef}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[clamp(5rem,12svh,7rem)] z-20 select-none text-center font-black uppercase will-change-transform drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
          style={{
            fontSize: "clamp(3.25rem, 10vw, 9rem)",
            lineHeight: 0.85,
            letterSpacing: "-0.04em",
          }}
        >
          NAKUL
        </h2>

        <h2
          ref={titleBottomRef}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-[clamp(13.5rem,25svh,15rem)] z-20 select-none text-center font-black uppercase will-change-transform drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)] md:bottom-[clamp(8.25rem,15svh,9.5rem)]"
          style={{
            fontSize: "clamp(3.25rem, 10vw, 9rem)",
            lineHeight: 0.85,
            letterSpacing: "-0.04em",
          }}
        >
          KUMAR
        </h2>

        {/* Info bar / actions */}
        {children && (
          <div className="pointer-events-none absolute inset-0 z-30">
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

export default Hero3D;
