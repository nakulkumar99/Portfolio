"use client";

import { CardDeal, type DealCard } from "./ui/card-deal";
import type { CSSProperties, ReactNode } from "react";

// Text shown in the centered hero line (small, responsive)
const ABOUT_LABEL = "Overview.";
const ABOUT_TEXT =
  "I'm a skilled Full Stack Web Developer with a strong foundation in HTML, CSS and JavaScript, Mern Stack, responsive, modern, and performance-focused websites and specialized expertise in frameworks like React and Express.js. With a passion for solving complex problems, I deliver efficient, scalable, and user-friendly solutions tailored to your needs.";

const settings = {
  tint: "#5b21b6",
  tintInk: "#ffffff",
  curl: 100,
};

/* The demo's Google Fonts. In a Next.js app, use next/font/google instead. */
if (
  typeof document !== "undefined" &&
  !document.getElementById("card-deal-fonts")
) {
  const style = document.createElement("style");
  style.id = "card-deal-fonts";
  style.textContent =
    "@import url('https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300..800&display=swap'); .rh-host-grotesk { font-family: 'Host Grotesk', sans-serif; }";
  document.head.appendChild(style);
}

const sans = {
  className: "rh-host-grotesk",
  style: { fontFamily: "'Host Grotesk', sans-serif" },
};

// Plain (un-tinted) card face: dark frosted glass matching the site's panels.
// The light-filled overlay still overrides --deal-bg with the purple tint.
const GLASS_FACE_STYLE: CSSProperties = {
  background:
    "linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(210,195,255,0.05) 22%, transparent 30%), var(--deal-bg, linear-gradient(155deg, rgba(85,72,115,0.72) 0%, rgba(42,35,60,0.82) 52%, rgba(62,48,85,0.78) 100%))",

  border: "1px solid rgba(255,255,255,0.14)",
  backdropFilter: "blur(28px) saturate(140%)",
  WebkitBackdropFilter: "blur(28px) saturate(140%)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(255,255,255,0.06), inset 0 0 44px rgba(255,255,255,0.04)",
};

// Smoked obsidian glass shell: crisp white rim, deep drop shadow, restrained violet bloom.
const CARD_GLASS_SHADOW =
  "0 0 0 1px rgba(255,255,255,0.10), 0 18px 50px rgba(0,0,0,0.55), 0 0 60px rgba(91,33,182,0.24)";

const ABOUT_STYLE = {
  ...sans.style,
  "--card-shadow": CARD_GLASS_SHADOW,
} as CSSProperties;

/** A gentle entrance: rises and fades in, a beat after `delay` seconds. */
function Rise({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        animation: `rh-rise 1.1s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s both`,
      }}
    >
      <style>{`@keyframes rh-rise { from { opacity: 0; transform: translateY(28px); } } @media (prefers-reduced-motion: reduce) { @keyframes rh-rise { from { opacity: 0; } } }`}</style>
      {children}
    </div>
  );
}

const ITEMS = [
  {
    title: "Full Stack Developer",
    line: "MERN stack, Pair Programming, modern websites.",
  },
  {
    title: "React.js Developer",
    line: "Component-driven interfaces with clean state.",
  },
  {
    title: "Backend Developer",
    line: "Express.js APIs built for speed and scale.",
  },
  {
    title: "Web Developer",
    line: "Design Systems, Code Reviews, user-friendly experiences.",
  },
];

const CARDS: DealCard[] = ITEMS.map((c) => ({
  label: `${c.title}: ${c.line}`,
  content: (
    // The card is the container and the padding sits inside, so cqw measures the whole card.
    // Coloured through the --deal-* variables, so the copy filled with the light gets white type on purple.
    <div
      className="h-full w-full text-[var(--deal-ink,#f5f3ff)] [container-type:size]"
      style={GLASS_FACE_STYLE}
    >
      <div className="flex h-full flex-col justify-between p-[6cqw]">
        <span className="text-[8cqw] leading-none font-medium tracking-[-0.03em]">
          {c.title}
        </span>
        <span className="max-w-[62%] text-[3.8cqw] leading-[1.3] text-[var(--deal-mute,rgba(255,255,255,0.72))]">
          {c.line}
        </span>
      </div>
    </div>
  ),
}));

const About = () => {
  return (
    <div id="about" className={sans.className} style={ABOUT_STYLE}>
      <CardDeal
        cards={CARDS}
        tint={settings.tint}
        tintInk={settings.tintInk}
        curl={settings.curl}
      >
        {/* A night band: a purple bloom rises from below as the cards land, and the foot fades to the page. */}
        <div className="absolute inset-0 bg-[#0a0a0a]" />
        <div
          className="absolute inset-x-[-20%] bottom-0 h-[110svh]"
          style={{
            opacity: "calc(0.08 + var(--form) * 0.92)",
            translate: "0 calc((1 - var(--form)) * 18svh)",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(55% 62% at 50% 100%, #ede9fe 0%, #c4b5fd 16%, #8b5cf6 32%, #7c3aed 46%, #5b21b6 64%, #3b0764 82%, transparent 96%)",
            }}
          />
        </div>
        <div
          className="absolute inset-x-0 bottom-0 h-[24svh]"
          style={{
            opacity: "clamp(0, (var(--form) - 0.6) * 2.5, 1)",
            background:
              "linear-gradient(180deg, rgba(10,10,10,0) 0%, rgba(10,10,10,0.1) 25%, rgba(10,10,10,0.4) 55%, rgba(10,10,10,0.85) 82%, #0a0a0a 100%)",
          }}
        />
        {/* Shared app dot grid above the bloom and fade, below the cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 app-dots"
        />
        {/* The hero line: rises in on load, then lifts, blurs and fades as the first card starts to come up. */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-5 pb-[6svh] text-center">
          <Rise>
            <div
              className="mx-auto max-w-2xl will-change-[transform,opacity,filter]"
              style={{
                opacity: "clamp(0, 1 - (var(--p) - 0.01) * 11, 1)",
                translate: "0 calc(clamp(0, var(--p) - 0.01, 0.1) * -60svh)",
                filter: "blur(calc(clamp(0, var(--p) - 0.01, 0.1) * 60px))",
              }}
            >
              <h1 className="text-[10px]  font-light uppercase tracking-[0.20em] mb-2 text-purple-300 sm:text-lg">
                INTRODUCTION
              </h1>
              <h1 className="text-[22px]  font-extrabold uppercase tracking-[0.20em] text-purple-300 sm:text-6xl">
                {ABOUT_LABEL}
              </h1>
              <p className="mt-3 text-balance text-[clamp(1rem,2vw,1.375rem)] font-medium leading-relaxed tracking-[-0.01em] text-white/85">
                {ABOUT_TEXT}
              </p>
            </div>
          </Rise>
        </div>
      </CardDeal>
      {/* <section className="flex min-h-[40svh] items-center justify-center px-5 text-center"> */}
      {/* <p className="text-[clamp(2rem,4vw,2.75rem)] leading-[1.09] font-medium tracking-[-0.025em] text-white">
          All Dealt. <span className="text-white/55">Point at the Grid.</span>
        </p> */}
      {/* </section> */}
    </div>
  );
};

export default About;
