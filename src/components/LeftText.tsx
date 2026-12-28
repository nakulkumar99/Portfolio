import { useLayoutEffect, type CSSProperties, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------------ */
/* Tweakable constants                                                 */
/* ------------------------------------------------------------------ */

export const LEFT_TEXT_TUNING = {
  // Entrance (seconds) — ~1.25 s total including the small start delay.
  ENTRANCE_DELAY: 0.15,
  HEADLINE_DURATION: 0.9,
  HEADLINE_STAGGER: 0.12,
  HEADLINE_START_Y_PERCENT: 110,
  EYEBROW_DURATION: 0.8,
  EYEBROW_START_X: 10,
  EYEBROW_START_SCALE_X: 1.06,
  RULE_DELAY: 0.28,
  RULE_DURATION: 0.72,
  DESCRIPTION_DELAY: 0.5,
  DESCRIPTION_DURATION: 0.65,
  DESCRIPTION_START_Y: 16,

  // Compact (< 768px) entrance is shorter; the glow and cursor shift are off.
  COMPACT_DURATION_SCALE: 0.72,
  COMPACT_STAGGER_SCALE: 0.68,

  // Idle sheen: 2.4 s sweep followed by rest so starts repeat every ~7 s.
  SHINE_INTERVAL: 7,
  SHINE_DURATION: 2.4,
  SHINE_INITIAL_DELAY: 1.5,
  SHEEN_OPACITY: 0.72,

  // Breathing glow (desktop, non-reduced motion only).
  GLOW_OPACITY: 0.25,
  GLOW_SCALE: 1.06,
  GLOW_DURATION: 6,

  // Scrubbed scroll effects.
  PARALLAX_VH: 6,
  SCROLL_SCRUB: 0.6,
  COPY_FADE_START: 0.35,
  COPY_FADE_END: 0.55,

  // Desktop-only cursor depth shift (max px, opposite to the pointer).
  CURSOR_SHIFT_PX: 6,
  CURSOR_DURATION: 0.55,

  // Faint background texture.
  GRID_OPACITY: 0.05,
} as const;

const T = LEFT_TEXT_TUNING;

const DESKTOP_QUERY = "(min-width: 768px)";
const DESKTOP_MOTION_QUERY = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

/* ------------------------------------------------------------------ */
/* Manual split spans / static CSS                                     */
/* ------------------------------------------------------------------ */

const HEADLINE_BASE_STYLE: CSSProperties = {
  backgroundImage:
    "linear-gradient(100deg, #ffffff 0%, #ffffff 38%, #c4b5fd 50%, #ffffff 62%, #ffffff 100%)",
  backgroundSize: "300% 100%",
  backgroundPosition: "100% 0%",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  WebkitTextFillColor: "transparent",
};

const HEADLINE_SHEEN_STYLE: CSSProperties = {
  backgroundImage:
    "linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.45) 36%, #c4b5fd 50%, rgba(255,255,255,0.45) 64%, rgba(255,255,255,0) 100%)",
  backgroundSize: "300% 100%",
  backgroundPosition: "100% 0%",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  WebkitTextFillColor: "transparent",
};

type HeadlineLineProps = {
  text: string;
  line: "top" | "bottom";
};

/**
 * One manual line split: an overflow-hidden mask around the moving line and
 * two clipped-text layers (scroll shine + idle sheen). Every inner span is
 * aria-hidden; the single accessible heading lives in HeroScrub's h1.
 */
export function HeadlineLine({ text, line }: HeadlineLineProps) {
  return (
    <span
      className="block will-change-transform"
      data-left-text={`${line}-parallax`}
      aria-hidden="true"
    >
      <span className="block overflow-hidden" aria-hidden="true">
        <span
          className="relative block will-change-transform"
          data-left-text={`${line}-line`}
          aria-hidden="true"
        >
          <span
            className="block"
            data-left-text={`${line}-base`}
            aria-hidden="true"
            style={HEADLINE_BASE_STYLE}
          >
            {text}
          </span>
          <span
            className="pointer-events-none absolute inset-0 block select-none"
            data-left-text={`${line}-sheen`}
            aria-hidden="true"
            style={HEADLINE_SHEEN_STYLE}
          >
            {text}
          </span>
        </span>
      </span>
    </span>
  );
}

/**
 * Faint CSS grid/scanline texture behind the left text column. Sits below the
 * blur/card layers and never receives pointer events.
 */
export function LeftTextBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="left-text-grid pointer-events-none absolute inset-y-[9%] left-0 z-[1] hidden w-[48vw] md:block"
      style={{ opacity: T.GRID_OPACITY }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Left text block                                                     */
/* ------------------------------------------------------------------ */

/**
 * The eyebrow, thin gradient rule and 3-line description shown under the
 * docked headings. The outer <p> elements stay untouched by GSAP so the
 * existing hero measurements never change; only the inner spans animate.
 */
export function LeftText() {
  return (
    <div className="relative">
      {/* Static radial glow, breathes on desktop via useLeftTextEffects. */}
      <span
        aria-hidden="true"
        data-left-text="glow"
        className="pointer-events-none absolute left-1/2 top-1/2 -ml-[12rem] -mt-[12rem] hidden h-[24rem] w-[24rem] rounded-full opacity-0 will-change-transform md:block"
        style={{
          background:
            "radial-gradient(closest-side, rgba(139,92,246,0.95) 0%, rgba(124,58,237,0.45) 42%, rgba(124,58,237,0) 74%)",
        }}
      />

      <div
        className="relative z-10"
        data-left-text="copy-block"
        style={{ willChange: "transform, opacity" }}
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-purple-300 sm:text-xs">
          <span
            className="inline-block origin-left select-text"
            data-left-text="eyebrow"
            style={{ willChange: "transform, opacity" }}
          >
            Full Stack Web Developer
          </span>
        </p>

        <div aria-hidden="true" className="mt-2 h-px w-full overflow-hidden">
          <span
            data-left-text="rule"
            className="block h-px w-full origin-left will-change-transform"
            style={{
              background:
                "linear-gradient(90deg, #a78bfa 0%, rgba(167,139,250,0) 100%)",
            }}
          />
        </div>

        <p className="mt-2 text-xs leading-relaxed text-white/80 sm:text-sm">
          <span
            className="block select-text"
            data-left-text="description"
            style={{ willChange: "transform, opacity" }}
          >
            Building immersive, high-performance web experiences with React,
            Three.js &amp; modern tech.
          </span>
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Effects                                                             */
/* ------------------------------------------------------------------ */

type LeftTextPart =
  | "top-parallax"
  | "bottom-parallax"
  | "top-line"
  | "bottom-line"
  | "top-base"
  | "bottom-base"
  | "top-sheen"
  | "bottom-sheen"
  | "copy-block"
  | "eyebrow"
  | "rule"
  | "description"
  | "glow";

function queryParts(scope: HTMLElement, ...parts: LeftTextPart[]): HTMLElement[] {
  return parts.flatMap((part) =>
    Array.from(scope.querySelectorAll<HTMLElement>(`[data-left-text="${part}"]`))
  );
}

/**
 * Owns every new text effect in one gsap.context:
 * - one entrance timeline (runs once on mount),
 * - one idle sheen loop + one desktop glow loop,
 * - one desktop quickTo cursor shift,
 * - exactly one separate scrubbed ScrollTrigger timeline.
 *
 * It never selects the existing heading h2s, the left wrapper, the card,
 * the blur layer or any master-timeline target.
 */
export function useLeftTextEffects(
  sectionRef: RefObject<HTMLElement>,
  reduced: boolean
): void {
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const lines = queryParts(section, "top-line", "bottom-line");
      const parallaxLayers = queryParts(
        section,
        "top-parallax",
        "bottom-parallax"
      );
      const bases = queryParts(section, "top-base", "bottom-base");
      const sheens = queryParts(section, "top-sheen", "bottom-sheen");
      const copyBlocks = queryParts(section, "copy-block");
      const eyebrows = queryParts(section, "eyebrow");
      const rules = queryParts(section, "rule");
      const descriptions = queryParts(section, "description");
      const glows = queryParts(section, "glow");

      if (reduced) {
        // Final static state: visible, readable, no loops or scroll motion.
        gsap.set(lines, { yPercent: 0 });
        gsap.set(parallaxLayers, { y: 0, x: 0 });
        gsap.set(bases, { backgroundPosition: "100% 0%" });
        gsap.set(sheens, { opacity: 0 });
        gsap.set(copyBlocks, { opacity: 1, y: 0, x: 0 });
        if (eyebrows.length) {
          gsap.set(eyebrows, { opacity: 1, x: 0, scaleX: 1 });
        }
        if (rules.length) gsap.set(rules, { scaleX: 1 });
        if (descriptions.length) gsap.set(descriptions, { opacity: 1, y: 0 });
        if (glows.length) {
          gsap.set(glows, { opacity: T.GLOW_OPACITY, scale: 1 });
        }
        return;
      }

      const isDesktop = window.matchMedia(DESKTOP_QUERY).matches;
      const durationScale = isDesktop ? 1 : T.COMPACT_DURATION_SCALE;
      const staggerScale = isDesktop ? 1 : T.COMPACT_STAGGER_SCALE;

      /* ---------- initial states (before first paint) ---------- */
      gsap.set(lines, { yPercent: T.HEADLINE_START_Y_PERCENT });
      gsap.set(parallaxLayers, { y: 0, x: 0 });
      gsap.set(bases, { backgroundPosition: "100% 0%" });
      gsap.set(sheens, {
        backgroundPosition: "100% 0%",
        opacity: T.SHEEN_OPACITY,
      });
      gsap.set(copyBlocks, { opacity: 1, y: 0, x: 0 });
      if (eyebrows.length) {
        gsap.set(eyebrows, { opacity: 0, x: -T.EYEBROW_START_X, scaleX: 1 });
      }
      if (rules.length) gsap.set(rules, { scaleX: 0, transformOrigin: "0% 50%" });
      if (descriptions.length) gsap.set(descriptions, { opacity: 0, y: 0 });
      if (glows.length) gsap.set(glows, { opacity: 0, scale: 1 });

      /* ---------- 1. entrance: once on load ---------- */
      const entrance = gsap.timeline({ delay: T.ENTRANCE_DELAY });

      if (lines.length) {
        entrance.to(
          lines,
          {
            yPercent: 0,
            duration: T.HEADLINE_DURATION * durationScale,
            stagger: T.HEADLINE_STAGGER * staggerScale,
            ease: "expo.out",
          },
          0
        );
      }

      if (eyebrows.length) {
        entrance.fromTo(
          eyebrows,
          {
            opacity: 0,
            x: -T.EYEBROW_START_X,
            scaleX: T.EYEBROW_START_SCALE_X,
            transformOrigin: "0% 50%",
          },
          {
            opacity: 1,
            x: 0,
            scaleX: 1,
            duration: T.EYEBROW_DURATION * durationScale,
            ease: "power3.out",
          },
          0.05
        );
      }

      if (rules.length) {
        entrance.fromTo(
          rules,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: T.RULE_DURATION * durationScale,
            ease: "power2.out",
          },
          T.RULE_DELAY
        );
      }

      if (descriptions.length) {
        entrance.fromTo(
          descriptions,
          { opacity: 0, y: T.DESCRIPTION_START_Y },
          {
            opacity: 1,
            y: 0,
            duration: T.DESCRIPTION_DURATION * durationScale,
            ease: "power3.out",
          },
          T.DESCRIPTION_DELAY
        );
      }

      /* ---------- 2. idle sheen loop (separate overlay spans) ---------- */
      if (sheens.length) {
        const sweep = gsap.timeline({
          delay: T.SHINE_INITIAL_DELAY,
          repeat: -1,
          repeatDelay: Math.max(0, T.SHINE_INTERVAL - T.SHINE_DURATION),
        });
        sweep.fromTo(
          sheens,
          { backgroundPosition: "100% 0%" },
          {
            backgroundPosition: "0% 0%",
            duration: T.SHINE_DURATION,
            ease: "power2.inOut",
          }
        );
      }

      /* ---------- 3. one separate scrubbed ScrollTrigger timeline ---------- */
      const scrollTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: T.SCROLL_SCRUB,
          invalidateOnRefresh: true,
        },
      });

      const parallaxY = () => -(window.innerHeight * T.PARALLAX_VH) / 100;

      if (parallaxLayers.length) {
        scrollTl.fromTo(
          parallaxLayers,
          { y: 0 },
          { y: parallaxY, duration: 1, ease: "none" },
          0
        );
      }

      if (bases.length) {
        scrollTl.fromTo(
          bases,
          { backgroundPosition: "100% 0%" },
          { backgroundPosition: "0% 0%", duration: 1, ease: "none" },
          0
        );
      }

      if (copyBlocks.length) {
        scrollTl.fromTo(
          copyBlocks,
          { y: 0 },
          { y: parallaxY, duration: 1, ease: "none" },
          0
        );
        scrollTl.fromTo(
          copyBlocks,
          { opacity: 1 },
          {
            opacity: 0,
            duration: T.COPY_FADE_END - T.COPY_FADE_START,
            ease: "none",
          },
          T.COPY_FADE_START
        );
      }

      /* ---------- 4. desktop-only glow + cursor depth ---------- */
      const mm = gsap.matchMedia();
      mm.add(DESKTOP_MOTION_QUERY, () => {
        if (glows.length) {
          gsap.set(glows, {
            opacity: T.GLOW_OPACITY,
            scale: 1,
            transformOrigin: "50% 50%",
          });
          gsap.to(glows, {
            scale: T.GLOW_SCALE,
            duration: T.GLOW_DURATION,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        }

        const cursorTargets = [...parallaxLayers, ...copyBlocks];
        if (!cursorTargets.length || T.CURSOR_SHIFT_PX <= 0) return undefined;

        const setters = cursorTargets.map((target) =>
          gsap.quickTo(target, "x", {
            duration: T.CURSOR_DURATION,
            ease: "power3.out",
          })
        );

        const updateShift = (event: PointerEvent) => {
          if (event.pointerType === "touch") return;
          const normalized = (event.clientX / window.innerWidth - 0.5) * 2;
          const limited = Math.max(-1, Math.min(1, normalized));
          const shift = -limited * T.CURSOR_SHIFT_PX;
          for (const set of setters) set(shift);
        };

        const resetShift = () => {
          for (const set of setters) set(0);
        };

        window.addEventListener("pointermove", updateShift, { passive: true });
        document.documentElement.addEventListener("pointerleave", resetShift);

        return () => {
          window.removeEventListener("pointermove", updateShift);
          document.documentElement.removeEventListener("pointerleave", resetShift);
        };
      });

      return () => mm.revert();
    }, section);

    return () => ctx.revert();
  }, [reduced, sectionRef]);
}
