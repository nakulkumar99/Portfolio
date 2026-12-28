"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  HeadlineLine,
  LeftText,
  LeftTextBackdrop,
  useLeftTextEffects,
} from "./LeftText";

gsap.registerPlugin(ScrollTrigger);

const PcScene = lazy(() => import("./PcScene"));

/* ------------------------------------------------------------------ */
/* Tweakable constants                                                 */
/* ------------------------------------------------------------------ */

// Scroll distance of the whole animation, in viewport heights ("+=340%")
const PIN_VH_MULTIPLE = 3.4;
const SCRUB = 0.7;
const ENTRY_DELAY = 0.2;

// Card base layout is the LARGEST size the card can reach (1100x720 max).
// Every animated scale is <= 1, so the canvas is only ever downscaled —
// keeping it sharp at full center size instead of upscaling a small bitmap.
const CARD_BASE_W = 1100;
const CARD_BASE_H = 720;
const CARD_VW = 92; // CSS base width: min(1100px, 92vw)
const CARD_START_SCALE_MOBILE = 0.86;

// Start pose targets (visual size), converted to a <= 1 scale of the base.
const CARD_START_MAX_W = 640;
const CARD_START_MAX_H = 420;
const CARD_START_VW = 0.42;
const CARD_START_VH = 0.43;

// Reduced-motion static pose targets.
const CARD_REDUCED_MAX_W = 560;
const CARD_REDUCED_MAX_H = 380;
const CARD_REDUCED_VW = 0.5;
const CARD_REDUCED_VH = 0.46;

// Headings keep flowing around an invisible spacer matching the previous card
// footprint, so their layout positions and choreography stay unchanged while
// the real card base box is the full 1100x720 maximum.
const HEADING_SPACER_VH = 48;
const HEADING_SPACER_VW = 94;
const HEADING_SPACER_ASPECT = 1160 / 720;

// Beat 2 "dock": card sits bottom-right next to the left text
const DOCK_MAX_W = 820;
const DOCK_MAX_H = 540;
const DOCK_VW = 0.55; // never wider than 55% of the viewport
const END_RIGHT_GAP_VW = 0.03;
const END_BOTTOM_GAP_VH = 0.15; // keeps the card clear of the bottom glass bar

// Beat 3 "center": center size up to the full 1100x720 base, clear of nav/bar
const CARD_MAX_W = CARD_BASE_W;
const CARD_MAX_H = CARD_BASE_H;
const FIT_VW = 0.92;
const FIT_VH = 0.85;

// Left section (headings + tagline)
const TITLE_END_SCALE = 0.55;
const TITLE_LEFT_GAP_VW = 0.04;
const TITLE_STACK_GAP_VH = 0.015;
const TAGLINE_GAP_PX = 20; // space between KUMAR and the tagline

// Timeline beats (0 to 1 of the scroll distance)
const SEG = {
  splitEnd: 0.24, // headings slide left, tagline fades in, card docks right
  centerStart: 0.3, // card flies to center and grows to max
  centerEnd: 0.58,
  returnStart: 0.7, // everything glides back to the starting stage
  returnEnd: 0.95, // short hold after this, then the page scrolls on
};
const TITLE_SPLIT_END = 0.2;
const TAGLINE_IN: [number, number] = [0.08, 0.24];
const LEFT_FADE_OUT: [number, number] = [0.3, 0.42];
const TITLES_FADE_IN_DUR = 0.12;

// Blur swipe: a frosted layer sweeps DOWN behind the card, holds while the
// card is centered, then keeps sweeping down and out as everything returns
const BLUR_IN: [number, number] = [0.26, 0.46];
const BLUR_OUT: [number, number] = [0.74, 0.94];
const BLUR_PX = 22;
const BLUR_MASK =
  "linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%)";

// Scroll-linked explode progress: 0 -> 1 until the card is centered, hold, 1 -> 0 on return
const FRAME_START = 0.04;

// Eases. x leads and y lags a little, so the card travels on a gentle arc
const EASE_SCALE = "power2.inOut";
const EASE_X = "power2.inOut";
const EASE_Y = "power3.inOut";
const EASE_TITLES = "power2.inOut";

const DESKTOP_QUERY = "(min-width: 768px)";
const MOBILE_QUERY = "(max-width: 767px)";

/* ------------------------------------------------------------------ */

export type HeroScrubProps = {
  id?: string;
  /** URL passed to PcScene. Leave unset/null to use the built-in placeholder PC. */
  modelUrl?: string | null;
  titleTop: string;
  titleBottom: string;
  bgClassName?: string;
  accentHex?: string;
  fallbackImage?: string;
  /** Shown under the stacked headings on the left (desktop only). Pass null to hide. */
  leftContent?: ReactNode;
  children?: ReactNode;
};

type Pose = { x: number; y: number; scale: number };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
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

/**
 * Center of an element relative to `root`, from layout offsets only.
 * Transforms (GSAP x/y/scale, hover tilt) do not affect offsetLeft/offsetTop,
 * so this is safe to call at any scroll position.
 */
function layoutCenter(
  el: HTMLElement,
  root: HTMLElement
): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 };
}

export function HeroScrub({
  id,
  modelUrl = null,
  titleTop,
  titleBottom,
  bgClassName = "",
  accentHex = "#3a9b8a",
  fallbackImage,
  leftContent = <LeftText />,
  children,
}: HeroScrubProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const titleTopRef = useRef<HTMLHeadingElement>(null);
  const titleBottomRef = useRef<HTMLHeadingElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const blurRef = useRef<HTMLDivElement>(null);
  /** Scroll-linked explode progress 0 -> 1 -> hold -> 0, read by PcScene useFrame. */
  const progressRef = useRef(0);

  const [sceneReady, setSceneReady] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  const reduced = usePrefersReducedMotion();

  // New inner-element text effects only; the master timeline below is untouched.
  useLeftTextEffects(sectionRef, reduced);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleSceneError = useCallback(() => {
    setSceneReady(false);
    setSceneFailed(true);
  }, []);

  // Pause the 3D render loop whenever the sticky hero stage leaves the viewport.
  useEffect(() => {
    const stage = stickyRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setHeroVisible(entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Entry animation
  useEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: ENTRY_DELAY });
      tl.from(bgRef.current, { opacity: 0, duration: 1.4, ease: "power2.out" });
      tl.from(
        cardRef.current,
        { opacity: 0, duration: 1.1, ease: "power3.out" },
        0.35
      );
      tl.from(
        titleTopRef.current,
        { opacity: 0, y: 30, duration: 1, ease: "expo.out" },
        0.5
      );
      tl.from(
        titleBottomRef.current,
        { opacity: 0, y: -30, duration: 1, ease: "expo.out" },
        0.62
      );
    }, sectionRef);
    return () => ctx.revert();
  }, [reduced]);

  // Reduced motion: static, fully readable PC size (no scroll-driven pose).
  useEffect(() => {
    if (!reduced) return;
    const card = cardRef.current;
    if (!card) return;
    progressRef.current = 0;

    const applyStaticPose = () => {
      const mobile = window.matchMedia(MOBILE_QUERY).matches;
      if (mobile) {
        gsap.set(card, {
          x: 0,
          y: 0,
          scale: CARD_START_SCALE_MOBILE,
          transformOrigin: "50% 50%",
        });
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxW = Math.min(CARD_REDUCED_MAX_W, vw * CARD_REDUCED_VW);
      const maxH = Math.min(CARD_REDUCED_MAX_H, vh * CARD_REDUCED_VH);
      const baseW = card.offsetWidth;
      const baseH = card.offsetHeight;
      const scale =
        baseW > 0 && baseH > 0
          ? Math.min(1, maxW / baseW, maxH / baseH)
          : 1;

      gsap.set(card, {
        x: 0,
        y: 0,
        scale,
        transformOrigin: "50% 50%",
      });
    };

    applyStaticPose();
    window.addEventListener("resize", applyStaticPose);
    return () => window.removeEventListener("resize", applyStaticPose);
  }, [reduced]);

  // Scroll-driven choreography (sticky layout, no ScrollTrigger pin)
  useEffect(() => {
    if (reduced) return;
    const section = sectionRef.current;
    const stage = stickyRef.current;
    const card = cardRef.current;
    const top = titleTopRef.current;
    const bottom = titleBottomRef.current;
    const left = leftRef.current; // optional
    const blur = blurRef.current; // optional
    if (!section || !stage || !card || !top || !bottom) return;

    // 0 -> 1 while the card flies to the center, held, then 1 -> 0 on return
    const frameProgress = (p: number) => {
      if (p <= SEG.centerEnd) {
        return clamp01((p - FRAME_START) / (SEG.centerEnd - FRAME_START));
      }
      if (p < SEG.returnStart) return 1;
      return (
        1 - clamp01((p - SEG.returnStart) / (SEG.returnEnd - SEG.returnStart))
      );
    };

    // Only a ref is touched during scroll — no React state, no canvas redraw.
    const updateProgress = (p: number) => {
      progressRef.current = frameProgress(p);
    };

    /* ---------- poses (all measured from layout, never from transforms) ---------- */

    const fitScale = (maxW: number, maxH: number) => {
      const baseW = card.offsetWidth;
      const baseH = card.offsetHeight;
      if (baseW <= 0 || baseH <= 0) return 1;
      // Base layout is the maximum card size: never upscale.
      return Math.min(1, maxW / baseW, maxH / baseH);
    };

    const cardStart = (): Pose => {
      const vw = stage.offsetWidth;
      const vh = stage.offsetHeight;
      const scale = fitScale(
        Math.min(CARD_START_MAX_W, vw * CARD_START_VW),
        Math.min(CARD_START_MAX_H, vh * CARD_START_VH)
      );
      return { x: 0, y: 0, scale };
    };

    const cardDock = (): Pose => {
      const vw = stage.offsetWidth;
      const vh = stage.offsetHeight;
      const scale = fitScale(
        Math.min(DOCK_MAX_W, vw * DOCK_VW, vw * FIT_VW),
        Math.min(DOCK_MAX_H, vh * FIT_VH)
      );
      const start = layoutCenter(card, stage);
      const w = card.offsetWidth * scale;
      const h = card.offsetHeight * scale;
      return {
        scale,
        x: vw - vw * END_RIGHT_GAP_VW - w / 2 - start.x,
        y: vh - vh * END_BOTTOM_GAP_VH - h / 2 - start.y,
      };
    };

    const cardCenter = (): Pose => {
      const vw = stage.offsetWidth;
      const vh = stage.offsetHeight;
      // Keep the enlarged card inside the space between the nav and the
      // bottom info bar instead of letting it sit under the controls.
      const topInset = Math.max(72, vh * 0.09);
      const bottomInset = vh * 0.17;
      const availableH = Math.max(240, vh - topInset - bottomInset);
      const scale = fitScale(
        Math.min(CARD_MAX_W, vw * FIT_VW),
        Math.min(CARD_MAX_H, availableH, vh * FIT_VH)
      );
      const start = layoutCenter(card, stage);
      return {
        scale,
        x: vw / 2 - start.x,
        y: topInset + availableH / 2 - start.y,
      };
    };

    const titleStart = (): Pose => ({ x: 0, y: 0, scale: 1 });

    const titleLeft = (el: HTMLElement, position: "top" | "bottom"): Pose => {
      const vw = stage.offsetWidth;
      const vh = stage.offsetHeight;
      const start = layoutCenter(el, stage);
      const w = el.offsetWidth * TITLE_END_SCALE;
      const h = el.offsetHeight * TITLE_END_SCALE;
      const gap = vh * TITLE_STACK_GAP_VH;
      const endX = vw * TITLE_LEFT_GAP_VW + w / 2;
      const endY =
        position === "top"
          ? vh / 2 - gap / 2 - h / 2
          : vh / 2 + gap / 2 + h / 2;
      return { scale: TITLE_END_SCALE, x: endX - start.x, y: endY - start.y };
    };

    // The tagline wrapper sits at top:0, so y is its absolute top inside the stage
    const taglineY = () => {
      const vh = stage.offsetHeight;
      return (
        vh / 2 +
        (vh * TITLE_STACK_GAP_VH) / 2 +
        bottom.offsetHeight * TITLE_END_SCALE +
        TAGLINE_GAP_PX
      );
    };

    const mm = gsap.matchMedia(section);

    mm.add(DESKTOP_QUERY, () => {
      gsap.set(card, { transformOrigin: "50% 50%" });
      gsap.set([top, bottom], { transformOrigin: "50% 50%" });

      const master = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom", // = +=340% with PIN_VH_MULTIPLE = 3.4
          scrub: SCRUB,
          invalidateOnRefresh: true,
          onUpdate: (self) => updateProgress(self.progress),
          onRefresh: (self) => updateProgress(self.progress),
        },
      });

      // Sync to the current scroll position immediately (refresh, resize,
      // initial hash landing, etc.) without triggering React renders.
      updateProgress(master.scrollTrigger?.progress ?? 0);

      // Adds x / y / scale tweens for one move. Every move declares both its
      // start and end pose, so scrubbing in any direction (or jumping) stays exact.
      const addMove = (
        target: HTMLElement,
        from: () => Pose,
        to: () => Pose,
        at: number,
        dur: number,
        eases: { x: string; y: string; scale: string },
        immediateRender: boolean
      ) => {
        master.fromTo(
          target,
          { x: () => from().x },
          { x: () => to().x, ease: eases.x, duration: dur, immediateRender },
          at
        );
        master.fromTo(
          target,
          { y: () => from().y },
          { y: () => to().y, ease: eases.y, duration: dur, immediateRender },
          at
        );
        master.fromTo(
          target,
          { scale: () => from().scale },
          {
            scale: () => to().scale,
            ease: eases.scale,
            duration: dur,
            immediateRender,
          },
          at
        );
      };

      const cardEases = { x: EASE_X, y: EASE_Y, scale: EASE_SCALE };
      const titleEases = {
        x: EASE_TITLES,
        y: EASE_TITLES,
        scale: EASE_TITLES,
      };

      /* ---- PC card: start -> dock (right) -> center (max) -> start ---- */
      addMove(card, cardStart, cardDock, 0, SEG.splitEnd, cardEases, true);
      addMove(
        card,
        cardDock,
        cardCenter,
        SEG.centerStart,
        SEG.centerEnd - SEG.centerStart,
        cardEases,
        false
      );
      addMove(
        card,
        cardCenter,
        cardStart,
        SEG.returnStart,
        SEG.returnEnd - SEG.returnStart,
        cardEases,
        false
      );

      /* ---- Headings: center column -> left stack -> fade -> back ---- */
      const headings: Array<[HTMLElement, "top" | "bottom"]> = [
        [top, "top"],
        [bottom, "bottom"],
      ];
      headings.forEach(([el, pos]) => {
        const leftPose = () => titleLeft(el, pos);
        addMove(el, titleStart, leftPose, 0, TITLE_SPLIT_END, titleEases, false);
        master.fromTo(
          el,
          { opacity: 1 },
          {
            opacity: 0,
            ease: "power1.in",
            duration: LEFT_FADE_OUT[1] - LEFT_FADE_OUT[0],
            immediateRender: false,
          },
          LEFT_FADE_OUT[0]
        );
        addMove(
          el,
          leftPose,
          titleStart,
          SEG.returnStart,
          SEG.returnEnd - SEG.returnStart,
          titleEases,
          false
        );
        master.fromTo(
          el,
          { opacity: 0 },
          {
            opacity: 1,
            ease: "power1.out",
            duration: TITLES_FADE_IN_DUR,
            immediateRender: false,
          },
          SEG.returnStart
        );
      });

      /* ---- Tagline: fades in under KUMAR, fades out before the card takes over ---- */
      if (left) {
        master.fromTo(
          left,
          { opacity: 0, y: () => taglineY() + 28 },
          {
            opacity: 1,
            y: () => taglineY(),
            ease: "power2.out",
            duration: TAGLINE_IN[1] - TAGLINE_IN[0],
            immediateRender: true,
          },
          TAGLINE_IN[0]
        );
        master.fromTo(
          left,
          { opacity: 1 },
          {
            opacity: 0,
            ease: "power1.in",
            duration: LEFT_FADE_OUT[1] - LEFT_FADE_OUT[0],
            immediateRender: false,
          },
          LEFT_FADE_OUT[0]
        );
      }

      /* ---- Blur swipe: frosted layer sweeps down behind the card, then exits downward ---- */
      if (blur) {
        master.fromTo(
          blur,
          { yPercent: -100, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            ease: "power2.inOut",
            duration: BLUR_IN[1] - BLUR_IN[0],
            immediateRender: true,
          },
          BLUR_IN[0]
        );
        master.fromTo(
          blur,
          { yPercent: 0, autoAlpha: 1 },
          {
            yPercent: 100,
            autoAlpha: 0,
            ease: "power2.inOut",
            duration: BLUR_OUT[1] - BLUR_OUT[0],
            immediateRender: false,
          },
          BLUR_OUT[0]
        );
      }

      // Short hold at the end, then the page scrolls on normally
      master.to({}, { duration: 1 - SEG.returnEnd }, SEG.returnEnd);
    });

    // Under 768px: simple stacked layout, no pin, no scroll animation
    mm.add(MOBILE_QUERY, () => {
      progressRef.current = 0;
      gsap.set(card, {
        x: 0,
        y: 0,
        scale: CARD_START_SCALE_MOBILE,
        transformOrigin: "50% 50%",
      });
    });

    return () => mm.revert();
  }, [reduced]);

  // Tall section on desktop (inner sticky div = pin). 100svh on mobile.
  const tallHeight = reduced
    ? "100svh"
    : `${(PIN_VH_MULTIPLE + 1) * 100}vh`;

  return (
    <section
      id={id}
      ref={sectionRef}
      className={`relative h-[100svh] w-full overflow-clip text-white md:h-[var(--hero-h)] ${bgClassName}`}
      style={{ "--hero-h": tallHeight } as CSSProperties}
      aria-label="Cinematic scroll-scrubbed hero"
    >
      <h1 className="sr-only" aria-label="Nakul Kumar — Full Stack Web Developer">
        Nakul Kumar — Full Stack Web Developer
      </h1>

      <div
        ref={stickyRef}
        className="sticky top-0 flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden"
      >
        <div
          ref={bgRef}
          aria-hidden
          className="absolute inset-0 z-0"
          style={{
            background: `radial-gradient(64% 58% at 50% 42%, ${accentHex}cc 0%, ${accentHex}4d 36%, transparent 74%)`,
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 z-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0) 55%)",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 z-0"
          style={{
            background:
              "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)",
          }}
        />

        {/* Faint grid/scanline texture behind the left text column (below the card). */}
        <LeftTextBackdrop />

        {/* Blur swipe layer: sits above the background, below the card and headings */}
        <div
          ref={blurRef}
          aria-hidden
          className="pointer-events-none invisible absolute inset-x-0 z-[2] hidden will-change-transform md:block"
          style={{
            top: "-20%",
            height: "140%",
            backdropFilter: `blur(${BLUR_PX}px) saturate(1.15)`,
            WebkitBackdropFilter: `blur(${BLUR_PX}px) saturate(1.15)`,
            background:
              "linear-gradient(to bottom, rgba(18,6,40,0.12), rgba(18,6,40,0.38))",
            maskImage: BLUR_MASK,
            WebkitMaskImage: BLUR_MASK,
          }}
        />

        {/* Left section content: hidden until the headings dock on the left */}
        {leftContent && (
          <div
            ref={leftRef}
            className="pointer-events-none absolute top-0 z-[5] hidden max-w-[17rem] opacity-0 will-change-transform md:block"
            style={{ left: `${TITLE_LEFT_GAP_VW * 100}vw` }}
          >
            {leftContent}
          </div>
        )}

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-2 pb-[11.5rem] pt-[4.75rem] sm:pb-[8.5rem] md:gap-2.5 md:pb-[clamp(6.75rem,15.5svh,9rem)] md:pt-[clamp(4.5rem,8.5svh,5.5rem)]">
          <h2
            ref={titleTopRef}
            aria-hidden
            className="relative z-0 text-center font-black uppercase will-change-transform drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
            style={{
              fontSize: "clamp(2.75rem, min(10vw, 14svh), 8.5rem)",
              lineHeight: 0.85,
              letterSpacing: "-0.04em",
            }}
          >
            <HeadlineLine text={titleTop} line="top" />
          </h2>

          <div
            aria-hidden
            className="shrink-0"
            style={{
              width: 0,
              height: `min(${HEADING_SPACER_VH}svh, calc(${HEADING_SPACER_VW}vw / ${HEADING_SPACER_ASPECT}))`,
            }}
          />

          <h2
            ref={titleBottomRef}
            aria-hidden
            className="relative z-0 text-center font-black uppercase will-change-transform drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
            style={{
              fontSize: "clamp(2.75rem, min(10vw, 14svh), 8.5rem)",
              lineHeight: 0.85,
              letterSpacing: "-0.04em",
            }}
          >
            <HeadlineLine text={titleBottom} line="bottom" />
          </h2>
        </div>

        {/* Transparent 3D layer: no card background, border, ring, or shadow. */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pb-[11.5rem] pt-[4.75rem] sm:pb-[8.5rem] md:pb-[clamp(6.75rem,15.5svh,9rem)] md:pt-[clamp(4.5rem,8.5svh,5.5rem)]">
          <div
            ref={cardRef}
            className="pointer-events-auto relative will-change-transform"
            style={{
              width: `min(${CARD_BASE_W}px, ${CARD_VW}vw)`,
              aspectRatio: `${CARD_BASE_W} / ${CARD_BASE_H}`,
            }}
          >
            {fallbackImage && (
              <img
                src={fallbackImage}
                alt=""
                aria-hidden
                draggable={false}
                className={`pointer-events-none absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-500 ${
                  sceneReady && !sceneFailed ? "opacity-0" : "opacity-100"
                }`}
                style={{ transform: "scale(1.18)" }}
              />
            )}
            {!sceneFailed && (
              <Suspense fallback={null}>
                <PcScene
                  modelUrl={modelUrl}
                  progressRef={progressRef}
                  active={heroVisible}
                  reducedMotion={reduced}
                  onReady={handleSceneReady}
                  onError={handleSceneError}
                />
              </Suspense>
            )}
          </div>
        </div>

        {children && (
          <div className="pointer-events-none absolute inset-0 z-30">
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
