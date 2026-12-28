/**
 * Resume checklist
 * [ ] PDF is one page and text-based (select text works, not a scanned image)
 * [ ] File named Nakul_Full_Stack_Developer.pdf and saved in /public
 * [ ] Roles, dates and skills match the portfolio and LinkedIn
 * [ ] No phone/home address on the page or in the PDF unless I choose to
 * [ ] Re-upload the PDF and update RESUME_UPDATED whenever the resume changes
 * [ ] Download and View online both work on a phone
 */

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Clock,
  Download,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

// -----------------------------------------------------------------------------
// Tweakable constants
// -----------------------------------------------------------------------------

const RESUME_URL = "/Nakul_Full_Stack_Developer.pdf";
const RESUME_UPDATED = "December 2026";

const CONTACT_EMAIL = "nknakulkumar64@gmail.com";
const GITHUB_URL = "https://github.com/nakulkumar99";
// Derived from the profile link printed in the supplied PDF.
const LINKEDIN_URL = "https://www.linkedin.com/in/-nakul-kumar";

// -----------------------------------------------------------------------------
// Glass styles shared with HeroInfoBar
// -----------------------------------------------------------------------------

const GLASS_CARD_STYLE: CSSProperties = {
  border: "1px solid rgba(255,255,255,0.28)",
  background:
    "linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.06) 45%, rgba(255,255,255,0.14) 100%)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  boxShadow:
    "0 12px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -1px 0 rgba(255,255,255,0.08), inset 0 0 28px rgba(255,255,255,0.05)",
};

const REFLECTION_STYLE: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  background:
    "linear-gradient(115deg, transparent 16%, rgba(255,255,255,0.26) 28%, rgba(255,255,255,0.05) 38%, transparent 50%)",
};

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

const PRIMARY_BUTTON_STYLE: CSSProperties = {
  background:
    "linear-gradient(180deg, rgba(192,132,252,0.85), rgba(126,34,206,0.85))",
  border: "1px solid rgba(255,255,255,0.35)",
  boxShadow:
    "0 8px 24px rgba(147,51,234,0.45), inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(0,0,0,0.12)",
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
};

const SECONDARY_BUTTON_STYLE: CSSProperties = {
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.20), rgba(255,255,255,0.08))",
  border: "1px solid rgba(255,255,255,0.26)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), 0 4px 14px rgba(0,0,0,0.18)",
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
};

const Resume = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const content = contentRef.current;
    if (!section || !content) return;

    const ctx = gsap.context(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.fromTo(
        content,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: section,
            start: "top 85%",
            once: true,
          },
        },
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="resume"
      className="relative overflow-hidden pt-20 pb-[30rem] text-white md:pt-28 md:pb-[50rem]"
    >
      {/* Ambient glow; the global backdrop stays visible behind the glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-10 h-72 w-[38rem] max-w-full -translate-x-1/2 rounded-full bg-purple-700/15 blur-[120px]"
      />

      <div className="relative mx-auto w-full max-w-4xl px-4 sm:px-6">
        <div ref={contentRef} className="will-change-transform">
          <div
            style={GLASS_CARD_STYLE}
            className="relative overflow-hidden rounded-3xl p-6 text-center transition-transform duration-300 ease-out hover:-translate-y-1 sm:p-8 md:p-10 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <span aria-hidden="true" style={REFLECTION_STYLE} />
            <span aria-hidden="true" style={EDGE_LIGHT_STYLE} />

            <div className="relative">
              <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-purple-200/80">
                Resume
              </p>

              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white md:text-5xl">
                My resume,{" "}
                <span className="bg-gradient-to-r from-purple-300 via-fuchsia-300 to-purple-200 bg-clip-text text-transparent">
                  ready to share.
                </span>
              </h2>

              <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/60 md:text-base">
                A one-page overview of my experience, projects, technical
                skills, education, and certifications.
              </p>

              <p className="mt-4 inline-flex items-center justify-center gap-2 font-mono text-[10px] tracking-[0.12em] text-white/45">
                <Clock
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-purple-200/70"
                />
                <span>Last updated {RESUME_UPDATED}</span>
              </p>

              <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <a
                  href={RESUME_URL}
                  download
                  style={PRIMARY_BUTTON_STYLE}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto"
                >
                  <Download aria-hidden="true" className="h-4 w-4" />
                  Download Resume
                </a>

                <a
                  href={RESUME_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={SECONDARY_BUTTON_STYLE}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium text-white/90 transition duration-300 hover:-translate-y-0.5 hover:text-white hover:brightness-125 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto"
                >
                  <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  View online
                </a>
              </div>

              <div className="mt-8 border-t border-white/10 pt-6">
                <div className="flex flex-col items-center justify-center gap-2.5 sm:flex-row sm:flex-wrap">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    style={SECONDARY_BUTTON_STYLE}
                    className="inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-sm text-white/80 transition duration-300 hover:-translate-y-0.5 hover:text-white hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <Mail
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-purple-200"
                    />
                    <span className="break-all">{CONTACT_EMAIL}</span>
                  </a>

                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={SECONDARY_BUTTON_STYLE}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2 text-sm text-white/80 transition duration-300 hover:-translate-y-0.5 hover:text-white hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <Github
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-purple-200"
                    />
                    GitHub
                  </a>

                  <a
                    href={LINKEDIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={SECONDARY_BUTTON_STYLE}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2 text-sm text-white/80 transition duration-300 hover:-translate-y-0.5 hover:text-white hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <Linkedin
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-purple-200"
                    />
                    LinkedIn
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Resume;
