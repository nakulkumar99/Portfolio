import {
  ArrowUp,
  ArrowUpRight,
  Code2,
  FileSearch,
  Github,
  Mail,
  MapPin,
  Sparkles,
} from "lucide-react";

const QUICK_LINKS = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Skills", href: "#skills" },
  { label: "Resume", href: "#resume" },
  { label: "Contact", href: "#contact" },
];

const SERVICES = [
  "Web Development",
  "UI/UX Design",
  "Full Stack Apps",
  "Website Optimization",
  "Chrome Extensions",
];

const CONTACT_ITEMS = [
  {
    icon: Mail,
    label: "Email",
    value: "nknakulkumar64@gmail.com",
    href: "mailto:nknakulkumar64@gmail.com",
    external: false,
  },
  {
    icon: MapPin,
    label: "Location",
    value: "Moradabad, India",
    href: "https://www.google.com/maps/search/?api=1&query=Moradabad%2C+India",
    external: true,
  },
];

const QUICK_ACTIONS = [
  { icon: Mail, label: "Email Nakul", href: "mailto:nknakulkumar64@gmail.com" },
  {
    icon: Github,
    label: "GitHub profile",
    href: "https://github.com/nakulkumar99",
  },
  { icon: FileSearch, label: "View resume", href: "#resume" },
];

const ACTION_FACE_CLASS =
  "absolute inset-0 grid place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-white/65 transition-colors duration-500 group-hover:border-purple-200/50 group-hover:bg-purple-500/20 group-hover:text-white [backface-visibility:hidden] motion-reduce:transition-none";

const Footer = () => {
  return (
    <footer className="relative w-full overflow-hidden pb-10 pt-20 text-white">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-400/50 to-transparent"
      />
      <div
        aria-hidden="true"
        className="footer-glow pointer-events-none absolute -bottom-48 left-1/2 h-[900px] w-[900px] -translate-x-1/2 rounded-full bg-purple-700/20 blur-[170px]"
      />
      <div
        aria-hidden="true"
        className="footer-float pointer-events-none absolute bottom-32 right-10 h-14 w-14 rounded-2xl border border-purple-400/30 bg-purple-500/20 md:right-20"
      />
      <div
        aria-hidden="true"
        className="footer-float-delayed pointer-events-none absolute bottom-20 left-8 h-10 w-10 rounded-full bg-blue-500/20 md:left-24"
      />

      <div className="relative z-20 mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-[1.3fr_0.75fr_1fr_1.2fr] lg:gap-10">
          {/* Brand */}
          <div>
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/70"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-purple-400/25 bg-purple-500/15 text-purple-300">
                <Code2 aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="text-2xl font-bold tracking-tight text-white">
                Nakul<span className="text-purple-300"> Kumar</span>
              </span>
            </a>

            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/55">
              Creating modern, immersive digital experiences with clean code
              &amp; creativity.
            </p>

            <div className="footer-actions-float mt-7 flex flex-wrap gap-3">
              {QUICK_ACTIONS.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  title={label}
                  {...(href.startsWith("http")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="group relative block h-11 w-11 rounded-xl transition-all duration-500 ease-out [perspective:520px] hover:-translate-y-1 hover:scale-110 hover:shadow-[0_0_15px_4px_rgba(192,132,252,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100"
                >
                  <span
                    aria-hidden="true"
                    className="relative block h-full w-full transition-transform duration-700 ease-in-out [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)] motion-reduce:transition-none motion-reduce:group-hover:[transform:none]"
                  >
                    <span className={ACTION_FACE_CLASS}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span
                      className={`${ACTION_FACE_CLASS} [transform:rotateY(180deg)]`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-white/85">
              Quick Links
            </h3>
            <ul className="mt-5 space-y-3 text-sm">
              {QUICK_LINKS.map(({ label, href }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="group inline-flex items-center gap-2 rounded-md text-white/50 transition-colors hover:text-purple-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/70"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1 w-1 rounded-full bg-purple-400/70 transition-colors group-hover:bg-purple-300"
                    />
                    {label}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:transition-none"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-white/85">
              Services
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-white/50">
              {SERVICES.map((service) => (
                <li key={service} className="flex items-center gap-2.5">
                  <Sparkles
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 text-purple-300/70"
                  />
                  {service}
                </li>
              ))}
            </ul>
          </div>

          {/* Contact info */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-white/85">
              Contact Info
            </h3>
            <ul className="mt-5 space-y-4">
              {CONTACT_ITEMS.map(
                ({ icon: Icon, label, value, href, external }) => (
                  <li key={label}>
                    <a
                      href={href}
                      {...(external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="group flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/70"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-purple-400/20 bg-purple-500/15 text-purple-200 transition-all duration-300 group-hover:scale-105 group-hover:border-purple-300/45 group-hover:bg-purple-500/25 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                        <Icon aria-hidden="true" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[10px] uppercase tracking-[0.18em] text-white/35">
                          {label}
                        </span>
                        <span className="block break-words text-sm text-white/70 transition-colors group-hover:text-white">
                          {value}
                        </span>
                      </span>
                    </a>
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 border-t border-white/10 pt-6">
          <div className="flex flex-col items-center justify-between gap-4 text-center text-xs text-white/40 sm:flex-row sm:text-left">
            <p>
              © {new Date().getFullYear()} Nakul Kumar • All Rights Reserved.
            </p>
            <div className="flex items-center gap-4">
              <p className="hidden sm:block">
                Built with React, Tailwind &amp; Three.js
              </p>
              <a
                href="#home"
                aria-label="Back to top"
                className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-white/55 transition-colors hover:border-purple-300/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/70 motion-reduce:transition-none"
              >
                <span>Back to top</span>
                <ArrowUp
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
