import type { CSSProperties, ReactNode } from "react";

export type HeroInfoBarProps = {
  eyebrow?: string;
  description?: ReactNode;
  projectsHref?: string;
  contactHref?: string;
  githubHref?: string;
};

/**
 * Glass bar for the bottom of the hero. Use it as a child of <HeroScrub>:
 *
 *   <HeroScrub ...>
 *     <HeroInfoBar />
 *   </HeroScrub>
 *
 * HeroScrub's children layer is pointer-events-none, so the bar turns pointer
 * events back on for itself. The glass look (fill, blur, reflection, edge
 * light) is set with inline styles so it renders even if Tailwind does not
 * scan this file; Tailwind is only used for spacing, text and hover states.
 */

const BAR_STYLE: CSSProperties = {
  position: "absolute",
  left: "50%",
  bottom: 12,
  transform: "translateX(-50%)",
  width: "min(92vw, 52rem)",
  pointerEvents: "auto",
  overflow: "hidden",
  isolation: "isolate",
  borderRadius: 20,
  border: "1px solid rgba(255,255,255,0.28)",
  background:
    "linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.06) 45%, rgba(255,255,255,0.14) 100%)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  boxShadow:
    "0 12px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -1px 0 rgba(255,255,255,0.08), inset 0 0 28px rgba(255,255,255,0.05)",
};

// Diagonal glass reflection across the bar
const REFLECTION_STYLE: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  background:
    "linear-gradient(115deg, transparent 16%, rgba(255,255,255,0.26) 28%, rgba(255,255,255,0.05) 38%, transparent 50%)",
};

// Bright hairline along the top edge
const EDGE_LIGHT_STYLE: CSSProperties = {
  position: "absolute",
  left: 0,
  right: 0,
  top: 0,
  height: 1,
  pointerEvents: "none",
  background:
    "linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)",
};

const PRIMARY_GLASS: CSSProperties = {
  background:
    "linear-gradient(180deg, rgba(192,132,252,0.85), rgba(126,34,206,0.85))",
  border: "1px solid rgba(255,255,255,0.35)",
  boxShadow:
    "0 8px 24px rgba(147,51,234,0.45), inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(0,0,0,0.12)",
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
};

const CLEAR_GLASS: CSSProperties = {
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.20), rgba(255,255,255,0.08))",
  border: "1px solid rgba(255,255,255,0.26)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.4), 0 4px 14px rgba(0,0,0,0.18)",
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
};

export function HeroInfoBar({
  eyebrow = "Full Stack Web Developer",
  description = (
    <>
      Building immersive, high-performance web experiences with React,
      Three.js &amp; modern tech.
    </>
  ),
  projectsHref = "#projects",
  contactHref = "#contact",
  githubHref = "https://github.com/nakulkumar99",
}: HeroInfoBarProps) {
  return (
    <div style={BAR_STYLE}>
      <span aria-hidden style={REFLECTION_STYLE} />
      <span aria-hidden style={EDGE_LIGHT_STYLE} />

      <div className="relative flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-md">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-purple-200 sm:text-xs">
            {eyebrow}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/80 sm:text-sm">
            {description}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Primary: glass purple with a shine sweep on hover */}
          <a
            href={projectsHref}
            style={PRIMARY_GLASS}
            className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full px-5 py-2 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200/80 motion-reduce:transition-none"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 -left-[60%] w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-[420%]"
            />
            <span className="relative">View Projects</span>
            <svg
              viewBox="0 0 16 16"
              aria-hidden
              className="relative h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />
            </svg>
          </a>

          {/* Secondary: clear glass */}
          <a
            href={contactHref}
            style={CLEAR_GLASS}
            className="inline-flex items-center rounded-full px-5 py-2 text-sm font-medium text-white/90 transition duration-300 hover:-translate-y-0.5 hover:text-white hover:brightness-125 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 motion-reduce:transition-none"
          >
            Get in touch
          </a>

          {/* GitHub: round glass icon button */}
          <a
            href={githubHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile"
            style={CLEAR_GLASS}
            className="grid h-9 w-9 place-items-center rounded-full text-white/85 transition duration-300 hover:-translate-y-0.5 hover:text-white hover:brightness-125 active:translate-y-0 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 motion-reduce:transition-none"
          >
            <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4" fill="currentColor">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}