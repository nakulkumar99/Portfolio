"use client";

import {
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import GlassFolder, {
  type FolderFile,
  type GlassFolderProps,
} from "./ui/glass-folder-cards";

gsap.registerPlugin(ScrollTrigger);

// -----------------------------------------------------------------------------
// Tweakable constants
// -----------------------------------------------------------------------------

const SCROLL_HEIGHT = "430vh";

const SPREAD_TILT = 8; // deg
const SCENE_START_Y_RATIO = 0.6; // x innerHeight (20vh less lead-in than 0.8)
const SCENE_START_SCALE = 0.55;
const ITEM_START_SCALE = 0.6;
const ITEM_REST_RATIO = 0.12; // x item width
const ITEM_RISE_RATIO = 0.55; // x item width

// The empty "overall" folder that opens first and lets the real folders out.
const SHELL_OPEN_ANGLE = -34; // deg, front glass hinged on its bottom edge
const SHELL_DROP_RATIO = 0.35; // x innerHeight while it drops and fades

// GlassFolder geometry: the visible folder (back + front) sits 54k below the
// root top inside a (272 + 54)k tall root; its centre is 190k from the top.
const SHELL_ROOT_HEIGHT_RATIO = 326 / 340;
const SHELL_VISIBLE_CENTER_RATIO = 190 / 340;

const RESPECT_REDUCED_MOTION = false;

// Smoothstep, used as the default ease on every tween.
const smoothstep = (t: number) => t * t * (3 - 2 * t);

const GRADIENT =
  "linear-gradient(180deg,rgba(7,7,13,0) 0%,rgba(7,7,13,0) 18%,rgba(30,27,75,0.58) 38%,rgba(91,33,182,0.42) 62%,rgba(162,28,207,0.24) 80%,rgba(7,7,13,0) 100%)";

const EMPTY_FILES: FolderFile[] = [];

type ClusterCenter = {
  dx: number;
  dy: number;
  tilt: number;
};

type FolderCardsProps = {
  /** The real project folders grid (`[data-fc-grid]`, items `[data-fc-item]`). */
  children: ReactNode;
  /** Width in px of the decorative empty folder that opens before the grid. */
  shellWidth: number;
  /** Text shown on the empty folder's front glass. */
  shellLabel?: string;
  shellMeta?: string;
  /** Hint line revealed once the real grid has settled. */
  footer?: ReactNode;
  /** Centered intro heading shown in the starting view before the scene rises. */
  intro?: ReactNode;
};

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export default function FolderCards({
  children,
  shellWidth,
  shellLabel = "",
  shellMeta = "",
  footer,
  intro,
}: FolderCardsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLParagraphElement>(null);
  const shellBackRef = useRef<HTMLDivElement>(null);
  const shellFrontRef = useRef<HTMLDivElement>(null);

  // The shell is decorative: keep both halves out of the tab order. (`inert`
  // is set imperatively because React 18's JSX types predate the attribute.)
  useEffect(() => {
    shellBackRef.current?.setAttribute("inert", "");
    shellFrontRef.current?.setAttribute("inert", "");
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const bgLayer = bgLayerRef.current;
    const scene = sceneRef.current;
    const introEl = introRef.current;
    const footerEl = footerRef.current;
    const shellBack = shellBackRef.current;
    const shellFront = shellFrontRef.current;
    const shellFrontPanel =
      shellFront?.querySelector<HTMLElement>(".gf-front") ?? null;

    if (
      !section ||
      !bgLayer ||
      !scene ||
      !introEl ||
      !shellBack ||
      !shellFront ||
      !shellFrontPanel
    ) {
      return;
    }

    const grid = section.querySelector<HTMLElement>("[data-fc-grid]");
    const items = gsap.utils.toArray<HTMLElement>("[data-fc-item]", section);

    if (!grid || items.length === 0) {
      return;
    }

    // ---- viewport-independent cluster targets -------------------------------
    // Each folder starts stacked at the grid's centre, then fans out to its
    // natural grid slot. Layout offsets ignore CSS transforms, so measuring
    // stays accurate while GSAP is transforming the items.
    let centers: ClusterCenter[] = items.map(() => ({
      dx: 0,
      dy: 0,
      tilt: 0,
    }));

    const measureCluster = () => {
      const gridW = grid.clientWidth;
      const gridH = grid.clientHeight;
      centers = items.map((item) => {
        const dx = gridW / 2 - (item.offsetLeft + item.offsetWidth / 2);
        const dy = gridH / 2 - (item.offsetTop + item.offsetHeight / 2);
        const tilt = dx > 1 ? -SPREAD_TILT : dx < -1 ? SPREAD_TILT : 0;
        return { dx, dy, tilt };
      });
    };

    measureCluster();

    // Mirrors the DOM's current interactivity (initially interactive until
    // the first setInteractive(false) marks the grid inert).
    let interactive = true;
    const setInteractive = (on: boolean) => {
      if (interactive === on) return;
      interactive = on;
      grid.toggleAttribute("inert", !on);
      grid.style.pointerEvents = on ? "" : "none";
    };
    setInteractive(false);

    let refreshRaf = 0;
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            measureCluster();
            cancelAnimationFrame(refreshRaf);
            refreshRaf = requestAnimationFrame(() => ScrollTrigger.refresh());
          })
        : null;
    ro?.observe(grid);

    ScrollTrigger.addEventListener("refreshInit", measureCluster);

    const reduced =
      RESPECT_REDUCED_MOTION &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      // ---- reduced motion: jump straight to the final state, no scrub ----
      if (reduced) {
        gsap.set(scene, { y: 0, scale: 1 });
        gsap.set(bgLayer, { yPercent: -50, opacity: 1 });
        gsap.set(introEl, { opacity: 0 });
        gsap.set(items, { x: 0, y: 0, scale: 1, rotation: 0 });
        gsap.set([shellBack, shellFront], { autoAlpha: 0, y: 0, scale: 1 });
        if (footerEl) gsap.set(footerEl, { opacity: 1 });
        setInteractive(true);
        return;
      }

      // ---- initial state ----
      gsap.set(scene, {
        y: () => window.innerHeight * SCENE_START_Y_RATIO,
        scale: SCENE_START_SCALE,
      });
      gsap.set(bgLayer, {
        yPercent: 0,
        opacity: 0.35,
      });
      gsap.set(introEl, { opacity: 1 });
      gsap.set([shellBack, shellFront], {
        y: 0,
        scale: 1,
        autoAlpha: 1,
      });
      gsap.set(shellFrontPanel, {
        transformPerspective: 760,
        transformOrigin: "50% 100%",
        rotateX: 0,
      });
      gsap.set(items, {
        x: (i: number) => centers[i]?.dx ?? 0,
        y: (i: number) =>
          (centers[i]?.dy ?? 0) +
          (items[i]?.offsetWidth ?? 0) * ITEM_REST_RATIO,
        scale: ITEM_START_SCALE,
        rotation: 0,
      });
      if (footerEl) gsap.set(footerEl, { opacity: 0 });

      // ---- one master timeline, total duration 1 ----
      const tl = gsap.timeline({
        defaults: { ease: smoothstep },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => setInteractive(self.progress >= 0.8),
          onRefresh: (self) => setInteractive(self.progress >= 0.8),
        },
      });

      // 1. stack state: re-applied at t=0 on every refresh so a resize
      // mid-sequence re-centres the cluster with the new grid offsets.
      tl.set(
        items,
        {
          x: (i: number) => centers[i]?.dx ?? 0,
          y: (i: number) =>
            (centers[i]?.dy ?? 0) +
            (items[i]?.offsetWidth ?? 0) * ITEM_REST_RATIO,
          scale: ITEM_START_SCALE,
          rotation: 0,
        },
        0,
      );

      // 2. intro heading: 0.00 -> 0.05 (clears before the folder scene arrives)
      tl.fromTo(
        introEl,
        { opacity: 1 },
        { opacity: 0, duration: 0.05, immediateRender: false },
        0,
      );

      // 3. gradient: 0.00 -> 0.30
      tl.fromTo(
        bgLayer,
        { yPercent: 0, opacity: 0.35 },
        { yPercent: -50, opacity: 1, duration: 0.3, immediateRender: false },
        0,
      );

      // 4. whole scene in (empty folder + stacked project folders): 0.00 -> 0.22
      tl.fromTo(
        scene,
        {
          y: () => window.innerHeight * SCENE_START_Y_RATIO,
          scale: SCENE_START_SCALE,
        },
        { y: 0, scale: 1, duration: 0.22, immediateRender: false },
        0,
      );

      // 5. empty overall folder opens its glass front: 0.22 -> 0.38
      tl.fromTo(
        shellFrontPanel,
        { rotateX: 0 },
        {
          rotateX: SHELL_OPEN_ANGLE,
          duration: 0.16,
          immediateRender: false,
        },
        0.22,
      );

      // 6. real folders rise out from inside the empty folder: 0.28 -> 0.46
      tl.fromTo(
        items,
        {
          y: (i: number) =>
            (centers[i]?.dy ?? 0) +
            (items[i]?.offsetWidth ?? 0) * ITEM_REST_RATIO,
        },
        {
          y: (i: number) =>
            (centers[i]?.dy ?? 0) -
            (items[i]?.offsetWidth ?? 0) * ITEM_RISE_RATIO,
          duration: 0.18,
          immediateRender: false,
        },
        0.28,
      );

      // 7. empty folder drops away and fades: 0.46 -> 0.64
      tl.fromTo(
        [shellBack, shellFront],
        { y: 0 },
        {
          y: () => window.innerHeight * SHELL_DROP_RATIO,
          duration: 0.18,
          ease: "power1.in",
          immediateRender: false,
        },
        0.46,
      );
      tl.fromTo(
        [shellBack, shellFront],
        { autoAlpha: 1 },
        {
          autoAlpha: 0,
          duration: 0.15,
          ease: "power1.in",
          immediateRender: false,
        },
        0.46,
      );

      // 8. real folders spread into the project grid: 0.48 -> 0.80
      tl.fromTo(
        items,
        { x: (i: number) => centers[i]?.dx ?? 0 },
        { x: 0, duration: 0.32, immediateRender: false },
        0.48,
      );
      tl.fromTo(
        items,
        {
          y: (i: number) =>
            (centers[i]?.dy ?? 0) -
            (items[i]?.offsetWidth ?? 0) * ITEM_RISE_RATIO,
          scale: ITEM_START_SCALE,
        },
        { y: 0, scale: 1, duration: 0.32, immediateRender: false },
        0.48,
      );

      // rotation peaks at the middle of the phase (0.64) and settles to 0
      items.forEach((item, i) => {
        tl.fromTo(
          item,
          { rotation: 0 },
          {
            rotation: () => centers[i]?.tilt ?? 0,
            duration: 0.16,
            ease: "sine.inOut",
            immediateRender: false,
          },
          0.48,
        );
        tl.fromTo(
          item,
          { rotation: () => centers[i]?.tilt ?? 0 },
          {
            rotation: 0,
            duration: 0.16,
            ease: "sine.inOut",
            immediateRender: false,
          },
          0.64,
        );
      });

      // 9. footer hint joins the settled grid: 0.72 -> 0.80
      if (footerEl) {
        tl.fromTo(
          footerEl,
          { opacity: 0 },
          { opacity: 1, duration: 0.08, immediateRender: false },
          0.72,
        );
      }

      // 10. hold: 0.80 -> 1.00 (keeps the master timeline duration at 1)
      tl.to({}, { duration: 0.2, ease: "none" }, 0.8);
    }, sectionRef);

    return () => {
      ScrollTrigger.removeEventListener("refreshInit", measureCluster);
      cancelAnimationFrame(refreshRaf);
      ro?.disconnect();
      grid.removeAttribute("inert");
      grid.style.pointerEvents = "";
      ctx.revert();
    };
  }, []);

  // Place the empty folder so its visible body is centred on the grid's centre
  // (its root box has headroom above the back panel for rising files).
  const shellBox: CSSProperties = {
    left: "50%",
    top: "50%",
    width: shellWidth,
    height: shellWidth * SHELL_ROOT_HEIGHT_RATIO,
    marginLeft: -shellWidth / 2,
    marginTop: -shellWidth * SHELL_VISIBLE_CENTER_RATIO,
  };

  const shellProps: GlassFolderProps = {
    label: shellLabel,
    meta: shellMeta,
    tone: "light",
    art: "verdant",
    seed: 5,
    files: EMPTY_FILES,
    action: "none",
    appear: false,
    width: shellWidth,
  };

  return (
    <section
      ref={sectionRef}
      className="relative w-full text-white"
      style={{ height: SCROLL_HEIGHT, fontFamily: "system-ui" }}
    >
      <div className="sticky top-0 grid h-[100svh] place-items-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            ref={bgLayerRef}
            className="absolute left-0 right-0 top-0 h-[200%]"
            style={{
              background: GRADIENT,
              willChange: "transform, opacity",
              opacity: 0.35,
            }}
          />
        </div>

        <div
          ref={sceneRef}
          className="relative flex w-full flex-col items-center justify-center px-6"
        >
          {/* board = the real grid's box; the empty folder is centred on it */}
          <div data-fc-board="" className="relative w-full max-w-[1180px]">
            {/* back half of the empty overall folder, behind the real folders */}
            <div
              ref={shellBackRef}
              data-fc-shell="back"
              aria-hidden="true"
              className="pointer-events-none absolute z-0"
              style={shellBox}
            >
              <GlassFolder {...shellProps} className="fc-shell-back" />
            </div>

            {/* the real project folders (they sit inside the empty folder) */}
            <div className="relative z-10">{children}</div>

            {/* front glass of the empty folder, in front of the real folders */}
            <div
              ref={shellFrontRef}
              data-fc-shell="front"
              aria-hidden="true"
              className="pointer-events-none absolute z-20"
              style={shellBox}
            >
              <GlassFolder {...shellProps} className="fc-shell-front" />
            </div>
          </div>

          {footer ? (
            <p
              ref={footerRef}
              data-fc-footer=""
              className="relative mt-7 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-white/50 md:mt-14"
            >
              {footer}
            </p>
          ) : null}
        </div>

        <div
          ref={introRef}
          className="pointer-events-none absolute inset-x-0 top-1/2 z-30 -translate-y-1/2 px-5 text-center sm:px-6"
        >
          {intro}
        </div>
      </div>
    </section>
  );
}
