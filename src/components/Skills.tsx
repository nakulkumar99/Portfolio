import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import Globe from './ui/globe';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const TAU = Math.PI * 2;
const RAD_TO_DEG = 180 / Math.PI;

type TechTool = {
  name: string;
  icon: string;
  /** Extra classes for icons that need a colour filter to read on the dark chip. */
  iconClassName?: string;
};

const techIcons: TechTool[] = [
  { name: 'HTML5', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg' },
  { name: 'CSS3', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg' },
  { name: 'JavaScript', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg' },
  { name: 'React', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg' },
  { name: 'Redux', icon: 'https://icon.icepanel.io/Technology/svg/Redux.svg' },
  { name: 'npm', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/npm/npm-original-wordmark.svg' },
  { name: 'Bun', icon: 'https://user-images.githubusercontent.com/709451/182802334-d9c42afe-f35d-4a7b-86ea-9985f73f20c3.png' },
  { name: 'Tailwind CSS', icon: 'https://cdn.simpleicons.org/tailwindcss/06B6D4' },
  { name: 'Bootstrap', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/bootstrap/bootstrap-original.svg' },
  { name: 'C++', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/cplusplus/cplusplus-original.svg' },
  { name: 'C#', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/csharp/csharp-original.svg' },
  { name: 'Java', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/java/java-original.svg' },
  { name: 'MySQL', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mysql/mysql-original.svg' },
  { name: 'Mongodb', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mongodb/mongodb-original.svg' },
  { name: 'express.js', icon: 'https://skillicons.dev/icons?i=express' },
  { name: 'Node.js', icon: 'https://skillicons.dev/icons?i=nodejs' },
  { name: 'Cursor AI', icon: 'https://paulstamatiou.com/gear/cursor-app-icon.png' },
  { name: 'Git', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg' },
  { name: 'GitHub', icon: 'https://skillicons.dev/icons?i=github' },
  { name: 'ChatGPT', icon: 'https://cdn.jsdelivr.net/npm/simple-icons@13/icons/openai.svg', iconClassName: 'brightness-0 invert' },
  { name: 'Claude', icon: 'https://cdn.simpleicons.org/claude/D97757' },
  { name: 'OpenCode', icon: 'https://cdn.simpleicons.org/opencode/white' },
];

type OrbitRing = {
  /** Semi-axes as a fraction of the square stage size. */
  a: number;
  b: number;
  /** Base tilt in radians. */
  tilt: number;
  /** Gentle tilt oscillation in radians. */
  wobble: number;
  wobblePeriod: number;
  wobblePhase: number;
  /** Seconds for one full lap; negative runs counter-clockwise. */
  lapSeconds: number;
  /** Starting offset along the ellipse (fraction of its perimeter). */
  phase: number;
  highlightPhase: number;
  /** Share of the perimeter covered by the moving highlight arc. */
  arcFraction: number;
};

/**
 * Two large sketch-style rings that cross around the dotted globe, like the
 * reference drawing: one flat ellipse rising from lower-left to upper-right
 * (-17°) and one steep ellipse running from bottom-left to above-right (-66°).
 * Both share almost the same aspect ratio, so they cross near the upper-right
 * and lower-left edges of the globe instead of overlapping along whole arcs.
 * Thin rings pass over the sphere; tools ride them and steer gently around each
 * other where the rings intersect (see the collision pass in the rAF loop).
 */
const ORBIT_RINGS: readonly OrbitRing[] = [
  {
    a: 0.485,
    b: 0.175,
    tilt: (-17 * Math.PI) / 180,
    wobble: (3 * Math.PI) / 180,
    wobblePeriod: 15,
    wobblePhase: 0.6,
    lapSeconds: -32,
    phase: 0.03,
    highlightPhase: 0.1,
    arcFraction: 0.3,
  },
  {
    a: 0.498,
    b: 0.1797,
    tilt: (-66 * Math.PI) / 180,
    wobble: (2.5 * Math.PI) / 180,
    wobblePeriod: 19,
    wobblePhase: 0.2,
    lapSeconds: 36,
    phase: 0.1,
    highlightPhase: 0.05,
    arcFraction: 0.24,
  },
];

const ELLIPSE_SAMPLES = 256;

type EllipseTable = {
  total: number;
  x: Float32Array;
  y: Float32Array;
  cumulative: Float32Array;
};

/** Precompute an arc-length lookup table so tools stay evenly spaced on a ring. */
const buildEllipseTable = (a: number, b: number): EllipseTable => {
  const x = new Float32Array(ELLIPSE_SAMPLES);
  const y = new Float32Array(ELLIPSE_SAMPLES);
  const cumulative = new Float32Array(ELLIPSE_SAMPLES + 1);

  for (let i = 0; i < ELLIPSE_SAMPLES; i += 1) {
    const angle = (i / ELLIPSE_SAMPLES) * TAU;
    x[i] = a * Math.cos(angle);
    y[i] = b * Math.sin(angle);
  }
  for (let i = 0; i < ELLIPSE_SAMPLES; i += 1) {
    const next = (i + 1) % ELLIPSE_SAMPLES;
    cumulative[i + 1] = cumulative[i] + Math.hypot(x[next] - x[i], y[next] - y[i]);
  }

  return { total: cumulative[ELLIPSE_SAMPLES], x, y, cumulative };
};

const ORBIT_TABLES = ORBIT_RINGS.map((ring) => buildEllipseTable(ring.a, ring.b));

const sampleEllipse = (table: EllipseTable, fraction: number, out: { x: number; y: number }) => {
  const wrapped = ((fraction % 1) + 1) % 1;
  const target = wrapped * table.total;
  let lo = 0;
  let hi = ELLIPSE_SAMPLES;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (table.cumulative[mid] <= target) lo = mid;
    else hi = mid;
  }
  const segment = Math.max(1e-12, table.cumulative[lo + 1] - table.cumulative[lo]);
  const t = (target - table.cumulative[lo]) / segment;
  const next = (lo + 1) % ELLIPSE_SAMPLES;
  out.x = table.x[lo] + (table.x[next] - table.x[lo]) * t;
  out.y = table.y[lo] + (table.y[next] - table.y[lo]) * t;
};

/**
 * Split the tools evenly across the two rings: even-indexed tools (11) ride the
 * flat ring, odd-indexed tools (11) ride the steep ring. Each tool keeps its
 * slot so it can be placed by arc length along its ellipse.
 */
const { orbitTools, orbitCounts, orbitToolsByRing } = (() => {
  const counts = [0, 0];
  const tools = techIcons.map((tool, index) => {
    const ring = index % 2;
    const slot = counts[ring];
    counts[ring] += 1;
    return { ...tool, ring, slot, index };
  });
  return {
    orbitTools: tools,
    orbitCounts: counts,
    orbitToolsByRing: [tools.filter((tool) => tool.ring === 0), tools.filter((tool) => tool.ring === 1)],
  };
})();

const TOOL_COUNT = orbitTools.length;

/** Diameter of a tool chip in px at the current viewport (matches Tailwind sizes). */
const chipDiameterForViewport = (viewportWidth: number) =>
  viewportWidth >= 1024 ? 58 : viewportWidth >= 640 ? 54 : 50;

const Skills = () => {
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.15 });
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const animate = inView || reduceMotion;

  const stageRef = useRef<HTMLDivElement>(null);
  const ringGroupRefs = useRef<Array<SVGGElement | null>>([null, null]);
  const ringGlowRefs = useRef<Array<SVGEllipseElement | null>>([null, null]);
  const ringLineRefs = useRef<Array<SVGEllipseElement | null>>([null, null]);
  const chipRefs = useRef<Array<HTMLLIElement | null>>([]);
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const activeToolRef = useRef<string | null>(null);
  const reduceMotionRef = useRef(reduceMotion);

  useEffect(() => {
    activeToolRef.current = activeTool;
    reduceMotionRef.current = reduceMotion;
  }, [activeTool, reduceMotion]);

  // Clear a tapped/hovered tool when pressing anywhere outside a ring chip.
  useEffect(() => {
    if (!activeTool) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest('[data-orbit-tool]')) setActiveTool(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [activeTool]);

  /**
   * One rAF loop drives both rings and every tool: rings wobble around their
   * tilt, tools glide along the ellipse by arc length, and the highlight arc
   * follows the same lap. Because the two ellipses cross, a small relaxation
   * pass nudges any pair of tools that would overlap so chips from opposite
   * rings glide around each other at the intersections. Motion pauses while a
   * tool is hovered, focused or tapped, when the stage is off-screen, and under
   * reduced motion.
   */
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let raf = 0;
    let near = true;
    let lastKey = '';
    const point = { x: 0, y: 0 };
    const baseX = new Float64Array(TOOL_COUNT);
    const baseY = new Float64Array(TOOL_COUNT);
    const finalX = new Float64Array(TOOL_COUNT);
    const finalY = new Float64Array(TOOL_COUNT);
    const nearness = new Float64Array(TOOL_COUNT);

    const renderFrame = (elapsed: number) => {
      const size = stage.clientWidth;
      if (!size) return;
      const activeName = activeToolRef.current;

      // 1. Base positions for every tool along its ring.
      for (let ringIndex = 0; ringIndex < ORBIT_RINGS.length; ringIndex += 1) {
        const ring = ORBIT_RINGS[ringIndex];
        const tilt =
          ring.tilt + ring.wobble * Math.sin((TAU * elapsed) / ring.wobblePeriod + ring.wobblePhase);
        const cos = Math.cos(tilt);
        const sin = Math.sin(tilt);

        const group = ringGroupRefs.current[ringIndex];
        if (group) group.setAttribute('transform', `rotate(${(tilt * RAD_TO_DEG).toFixed(3)} 50 50)`);

        const progress = elapsed / ring.lapSeconds;
        const dashOffset = -(ring.phase + progress + ring.highlightPhase);
        const glow = ringGlowRefs.current[ringIndex];
        if (glow) glow.style.strokeDashoffset = String(dashOffset);
        const line = ringLineRefs.current[ringIndex];
        if (line) line.style.strokeDashoffset = String(dashOffset);

        const table = ORBIT_TABLES[ringIndex];
        const count = orbitCounts[ringIndex];
        const tools = orbitToolsByRing[ringIndex];
        for (let slot = 0; slot < tools.length; slot += 1) {
          const tool = tools[slot];
          sampleEllipse(table, slot / count + ring.phase + progress, point);
          const worldX = 0.5 + point.x * cos - point.y * sin;
          const worldY = 0.5 + point.x * sin + point.y * cos;
          baseX[tool.index] = worldX;
          baseY[tool.index] = worldY;
          finalX[tool.index] = worldX;
          finalY[tool.index] = worldY;
          nearness[tool.index] = point.y / ring.b;
        }
      }

      // 2. Collision pass: keep chip centers at least one chip + 2px apart so
      //    tools crossing at a ring intersection slip past one another.
      const chipPx = chipDiameterForViewport(window.innerWidth);
      const minDist = (chipPx + 2) / size;
      const minDistSq = minDist * minDist;
      for (let iteration = 0; iteration < 30; iteration += 1) {
        let adjusted = false;
        for (let i = 0; i < TOOL_COUNT; i += 1) {
          for (let j = i + 1; j < TOOL_COUNT; j += 1) {
            let dx = finalX[j] - finalX[i];
            let dy = finalY[j] - finalY[i];
            const distSq = dx * dx + dy * dy;
            if (distSq >= minDistSq) continue;
            let dist = Math.sqrt(distSq);
            if (dist < 1e-6) {
              dx = 1;
              dy = 0;
              dist = 1;
            }
            const push = (minDist - dist) * 0.5;
            const ux = dx / dist;
            const uy = dy / dist;
            finalX[i] -= ux * push;
            finalY[i] -= uy * push;
            finalX[j] += ux * push;
            finalY[j] += uy * push;
            adjusted = true;
          }
        }
        if (!adjusted) break;
      }

      // 3. Paint each chip: transform, depth cue and active highlight.
      for (let i = 0; i < TOOL_COUNT; i += 1) {
        const chip = chipRefs.current[i];
        if (!chip) continue;
        const tool = orbitTools[i];
        chip.style.transform = `translate3d(${(finalX[i] * size).toFixed(2)}px, ${(finalY[i] * size).toFixed(2)}px, 0) translate(-50%, -50%)`;
        const nearFactor = (nearness[i] + 1) / 2;
        const active = activeName === tool.name;
        chip.style.opacity = active ? '1' : (0.76 + 0.24 * nearFactor).toFixed(3);
        chip.style.zIndex = active ? '50' : String(20 + Math.round(nearFactor * 20));
      }
    };

    const paint = () => {
      const key = `${elapsedRef.current}|${stage.clientWidth}|${window.innerWidth}|${activeToolRef.current ?? ''}`;
      if (key === lastKey) return;
      lastKey = key;
      renderFrame(elapsedRef.current);
    };

    paint();

    const observer = new IntersectionObserver(
      (entries) => {
        near = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '160px' },
    );
    observer.observe(stage);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const last = lastFrameRef.current;
      lastFrameRef.current = now;
      if (!near) return;
      if (last !== null && !reduceMotionRef.current && activeToolRef.current === null) {
        elapsedRef.current += Math.min((now - last) / 1000, 0.06);
      }
      paint();
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  const enter = (delay: number) =>
    reduceMotion
      ? { initial: false as const, animate: { opacity: 1, y: 0 }, transition: { duration: 0 } }
      : {
          initial: { opacity: 0, y: 16 },
          animate: animate ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
          transition: { duration: 0.6, delay, ease: EASE },
        };

  const fade = (delay: number, duration: number) =>
    reduceMotion
      ? { initial: false as const, animate: { opacity: 1 }, transition: { duration: 0 } }
      : {
          initial: { opacity: 0 },
          animate: animate ? { opacity: 1 } : { opacity: 0 },
          transition: { duration, delay, ease: EASE },
        };

  return (
    <section
      ref={ref}
      id="skills"
      className="relative overflow-hidden pb-24 pt-[20vh] text-white md:pb-32"
    >
      {/* ambient purple glow over the global backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-[520px] w-[920px] max-w-full -translate-x-1/2 rounded-full bg-purple-700/15 blur-[150px]"
      />

      <div
        data-nav-landing
        className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 sm:px-6"
      >
        {/* Header */}
        <motion.div {...enter(0)} className="flex flex-col items-center text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-purple-300/70">
            Skills &amp; Stack
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white md:text-5xl">
            Tools I build with
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/50">
            The {techIcons.length} tools I use to design, build and ship fast, accessible web
            interfaces — orbiting the globe.
          </p>
        </motion.div>

        {/* Centred globe with two crossing orbit rings and the tools riding them */}
        <div ref={stageRef} className="relative mt-10 aspect-square w-full max-w-[720px] md:mt-12">
          {/* glow behind the globe */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[6%] rounded-full bg-purple-600/20 blur-[100px]"
          />

          {/* dotted globe — keep ancestors free of scale transforms so R3F measures the full square */}
          <motion.div aria-hidden="true" {...fade(0.1, 1.1)} className="absolute inset-0">
            <Globe className="h-full w-full" dots={3000} speed={0.5} size={0.035} theme="dark" />
          </motion.div>

          {/* two tilted sketch-style rings with moving highlight arcs */}
          <motion.div
            aria-hidden="true"
            {...fade(0.18, 0.9)}
            className="pointer-events-none absolute inset-0 z-10"
          >
            <svg viewBox="0 0 100 100" fill="none" className="h-full w-full overflow-visible">
              {ORBIT_RINGS.map((ring, ringIndex) => {
                const rx = ring.a * 100;
                const ry = ring.b * 100;
                const dashArray = `${ring.arcFraction} ${1 - ring.arcFraction}`;
                return (
                  <g
                    key={ringIndex}
                    ref={(node) => {
                      ringGroupRefs.current[ringIndex] = node;
                    }}
                    transform={`rotate(${(ring.tilt * RAD_TO_DEG).toFixed(2)} 50 50)`}
                  >
                    <ellipse
                      cx="50"
                      cy="50"
                      rx={rx}
                      ry={ry}
                      stroke="currentColor"
                      strokeWidth={1.3}
                      vectorEffect="non-scaling-stroke"
                      className="text-purple-200/[0.46]"
                    />
                    <ellipse
                      ref={(node) => {
                        ringGlowRefs.current[ringIndex] = node;
                      }}
                      cx="50"
                      cy="50"
                      rx={rx}
                      ry={ry}
                      pathLength={1}
                      stroke="currentColor"
                      strokeWidth={7}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      strokeDasharray={dashArray}
                      className="text-purple-400/25"
                    />
                    <ellipse
                      ref={(node) => {
                        ringLineRefs.current[ringIndex] = node;
                      }}
                      cx="50"
                      cy="50"
                      rx={rx}
                      ry={ry}
                      pathLength={1}
                      stroke="currentColor"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      strokeDasharray={dashArray}
                      className="text-purple-200/95"
                    />
                  </g>
                );
              })}
            </svg>
          </motion.div>

          {/* tools riding the rings */}
          <ul aria-label="Tools and technologies" className="absolute inset-0 z-20">
            {orbitTools.map((tool) => {
              const active = activeTool === tool.name;
              return (
                <li
                  key={tool.name}
                  ref={(node) => {
                    chipRefs.current[tool.index] = node;
                  }}
                  className="absolute left-0 top-0 z-20 will-change-transform"
                >
                  <motion.div {...enter(0.16 + tool.index * 0.03)}>
                    <button
                      type="button"
                      data-orbit-tool={tool.name}
                      aria-label={tool.name}
                      onPointerEnter={(event) => {
                        if (event.pointerType !== 'touch') setActiveTool(tool.name);
                      }}
                      onPointerLeave={(event) => {
                        if (event.pointerType !== 'touch') {
                          setActiveTool((current) => (current === tool.name ? null : current));
                        }
                      }}
                      onFocus={() => setActiveTool(tool.name)}
                      onBlur={() =>
                        setActiveTool((current) => (current === tool.name ? null : current))
                      }
                      onClick={() => setActiveTool(tool.name)}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          setActiveTool(null);
                          event.currentTarget.blur();
                        }
                      }}
                      className={`grid h-[50px] w-[50px] place-items-center rounded-full border backdrop-blur-md transition-[transform,background-color,border-color,box-shadow] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] motion-reduce:scale-100 motion-reduce:transition-none motion-reduce:hover:scale-100 sm:h-[54px] sm:w-[54px] lg:h-[58px] lg:w-[58px] ${
                        active
                          ? 'scale-110 border-purple-300/60 bg-[#1a1526]/95 shadow-[0_0_26px_rgba(167,139,250,0.4)]'
                          : 'border-white/[0.12] bg-[#0f0d16]/90 hover:scale-110 hover:border-purple-300/50 hover:bg-[#1a1526]/95 hover:shadow-[0_0_22px_rgba(167,139,250,0.3)]'
                      }`}
                    >
                      <img
                        src={tool.icon}
                        alt=""
                        decoding="async"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`h-8 w-8 object-contain sm:h-[34px] sm:w-[34px] lg:h-9 lg:w-9${tool.iconClassName ? ` ${tool.iconClassName}` : ''}`}
                      />
                    </button>
                  </motion.div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* hovered / focused / tapped tool name */}
        <div
          className="relative z-30 mt-4 flex h-8 items-center justify-center"
          aria-live="polite"
          aria-atomic="true"
        >
          {activeTool ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-400/10 px-3.5 py-1 text-xs font-medium tracking-wide text-white">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-purple-300" />
              {activeTool}
            </span>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/35">
              Hover or tap a moving tool to pause
            </span>
          )}
        </div>
      </div>
    </section>
  );
};

export default Skills;
