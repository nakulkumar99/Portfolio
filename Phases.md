# Phases — Nakul Kumar Portfolio

| Field | Value |
|-------|-------|
| Version | 1.0 |
| Last updated | 2026-12-23 |
| Purpose | Track what is done, what is active, and what comes next |

**Status legend:** `DONE` · `ACTIVE` · `NEXT` · `BACKLOG` · `DEFERRED`

> Rule: only mark a phase `DONE` when its acceptance criteria are verified (see `Rules.md` §12).

---

## Phase Overview

| Phase | Name | Status |
|-------|------|--------|
| 0 | Foundation & tooling | DONE |
| 1 | Core portfolio sections | DONE |
| 2 | Hero scroll-scrub experience | DONE |
| 3 | About CardDeal section | DONE |
| 4 | Project documentation | DONE |
| 5 | Stabilization & quality fixes | NEXT |
| 6 | Hero spec alignment (2-div diagonal curve) | DEFERRED (needs decision) |
| 7 | Performance, assets & bundle | BACKLOG |
| 8 | Accessibility & motion audit | BACKLOG |
| 9 | Testing & CI | BACKLOG |

---

## Phase 0 — Foundation & Tooling `DONE`

**Goal:** Working Vite + React + TypeScript + Tailwind project.

- [x] Vite 5 + React 18 + TypeScript strict setup
- [x] Tailwind 3 + PostCSS + Autoprefixer
- [x] ESLint config file added (flat config)
- [x] SEO meta / OG / Twitter / canonical in `index.html`
- [x] `.env` (gitignored) with `VITE_ACCESS_KEY`
- [x] Rollup override `4.70.2` to fix Vite 5 build
- [x] `npm run build` verified

**Acceptance:** `npm run build` succeeds; dev server renders App.

---

## Phase 1 — Core Portfolio Sections `DONE`

**Goal:** All main content sections live and styled.

- [x] `Navbar` — fixed, scroll-aware, mobile menu
- [x] `Hero` — titles, PC visual, info bar
- [x] `Projects` — 4 project folders (GlassFolder), generated art, file links, add/more menu
- [x] `Skills` — centered 720px dotted purple R3F globe with two continuously moving tilted SVG rings and all 19 tools as hover/focus/tap chips on them (8 inner / 11 outer, arc-length spacing, flowing highlight arcs, active-tool caption; pauses on active tool, off-screen and reduced motion; no skill bars or percentages)
- [x] `Contact` — form + Web3Forms + `ParticleRing`
- [x] `App.tsx` composition + section anchors

**Acceptance:** Every section renders; anchors from Navbar scroll to the correct section; contact form posts to Web3Forms.

---

## Phase 2 — Hero Scroll-Scrub Experience `DONE`

**Goal:** Cinematic scroll-driven hero with reversible animation and graceful fallbacks.

- [x] 96 local frames copied to `public/frames/ezgif-frame-001..096.jpg`
- [x] Batched frame preloading + canvas scrub
- [x] Unsplash fallback image + failure handling
- [x] GSAP + ScrollTrigger timeline over 400vh sticky stage
- [x] Three beats: headings split left -> card docks right -> card centers max 1100x720 -> return
- [x] Tagline reveal + headings fade
- [x] Pointer tilt (desktop)
- [x] Mobile (< 768px) static layout, no choreography
- [x] `prefers-reduced-motion` static path
- [x] Cleanup via `gsap.context` / `matchMedia`
- [x] `HeroInfoBar` glass bar integrated as hero child

**Acceptance:** Scroll forward/back scrubs smoothly, reverses exactly, unpins into normal page scroll; mobile/reduced-motion render static hero; build passes.

**Note:** A newer hero spec (two separate divs, `end: "+=200%"`, diagonal curve to bottom-right) was requested but **not implemented** — user paused work. See Phase 6.

---

## Phase 3 — About CardDeal Section `DONE`

**Goal:** Replace the static About grid with the scroll-dealt card experience.

- [x] Added `src/components/ui/card-deal.tsx` (rAF engine, 24-strip curl, light fill, pointer glow)
- [x] Rewrote `src/components/About.tsx` to use `CardDeal`
- [x] 4 About cards: Full Stack, React.js, Backend, Performance
- [x] Themed to purple `#5b21b6` + dark `#0a0a0a` background
- [x] Hero line + "All Dealt" footer block
- [x] `id="about"` anchor preserved
- [x] Host Grotesk font injection + `Rise` entrance
- [x] Phone one-column + reduced-motion landed state
- [x] `npm run build` verified

**Acceptance:** Cards deal in on scroll, light follows pointer after landing, section works on mobile, reduced motion shows landed cards, build passes.

**Note:** Original "Overview." paragraph + role icon cards were replaced. Restore only if explicitly requested.

---

## Phase 4 — Project Documentation `DONE`

**Goal:** Make the project easier to understand and maintain.

- [x] `Prd.md` — product requirements
- [x] `Architecture.md` — stack, structure, section engines, data flow, debt
- [x] `Rules.md` — coding, animation, accessibility, verification rules
- [x] `Phases.md` — roadmap (this file)
- [x] `Design.md` — tokens, typography, components, motion, responsive
- [x] `Memory.md` — decisions, constants, state, open issues

**Acceptance:** All six docs exist at repo root, are consistent with code, and cross-reference each other.

---

## Phase 5 — Stabilization & Quality Fixes `NEXT`

**Goal:** Remove friction and known defects before adding anything new.

| # | Task | Priority | Effort | Status |
|---|------|----------|--------|--------|
| 5.1 | Fix `npm run lint`: install `typescript-eslint` (or align ESLint 8 + `.eslintrc`), fix script/config mismatch | P0 | S | NEXT |
| 5.2 | Add `.env.example` with `VITE_ACCESS_KEY=` | P0 | XS | NEXT |
| 5.3 | Remove unused `typed.js` dependency | P1 | XS | NEXT |
| 5.4 | Contact form: add loading / success / error UI (no console-only feedback) | P1 | S | NEXT |
| 5.5 | Remove leftover empty `<h1>` in `ParticleRing.tsx` | P2 | XS | NEXT |
| 5.6 | Remove no-op `"use client"` directives (optional) | P2 | XS | NEXT |
| 5.7 | Remove commented-out old HeroInfoBar block in `Hero.tsx` | P2 | XS | NEXT |
| 5.8 | Standardize section heading scale (Skills/Contact differ; Projects now uses folder labels) | P2 | S | BACKLOG |

**Acceptance:** `npm run lint` passes; `.env.example` present; contact form shows visible feedback; no unused deps; build passes.

---

## Phase 6 — Hero Spec Alignment `DEFERRED`

**Goal (from last user request, not implemented):** Two separate hero divs — left stacked `NAKUL` / `KUMAR`, right PC card — with a different scroll choreography.

Requested behaviour (for reference only):
- Pin hero, `scrub: ~0.8`, `start: "top top"`, `end: "+=200%"`
- NAKUL slides down-left, KUMAR slides up-left into left div
- PC card moves diagonally toward bottom-right on a gentle curve while scaling from ~560x320 to max 1100x720, clamped by `Math.min(window.innerWidth * 0.92 / 1100, window.innerHeight * 0.85 / 720)`
- Transform/opacity only, refs + `gsap.context`, `invalidateOnRefresh`, reduced motion, < 768px stacked with no pin

**Status:** `DEFERRED` — user said "stop" before implementation. Confirm with owner whether to replace the current 3-beat hero or keep it.

**Acceptance (when resumed):** new choreography matches approved spec, current fallback/frame loading/mobile/reduced-motion still work, build passes, `Memory.md` + `Architecture.md` updated.

---

## Phase 7 — Performance, Assets & Bundle `BACKLOG`

**Goal:** Reduce payload and improve first-load performance.

| # | Task | Priority | Notes |
|---|------|----------|-------|
| 7.1 | Compress hero frames / reduce count / convert to WebP | P1 | Currently 96 JPGs, ~19.6 MB |
| 7.2 | Move project images and tech icons to local `public/` assets | P1 | Removes third-party URL fragility |
| 7.3 | Code-split heavy sections (`React.lazy`) to cut >1 MB main chunk | P2 | Skills/Contact/About are heaviest |
| 7.4 | Lazy-mount R3F canvases when near viewport | P2 | ParticleRing + Skills globe (globe pauses off-screen but stays mounted) |
| 7.5 | Consider pausing ParticleRing when off-screen | P2 | Battery/GPU |
| 7.6 | Add image `loading="lazy"` where appropriate | P2 | Below-the-fold only |

**Acceptance:** Measurable reduction in initial JS/asset weight; no visual regression; build passes.

---

## Phase 8 — Accessibility & Motion Audit `BACKLOG`

**Goal:** Consistent accessibility and reduced-motion behaviour everywhere.

- [x] Gate Skills Framer Motion entrance, rAF ring/tool motion, globe rotation and hover scale behind `useReducedMotion` / `matchMedia`
- [ ] Gate Framer Motion animations (Navbar, Contact) behind `useReducedMotion` or CSS
- [ ] Add visible focus styles where missing
- [ ] Audit color contrast (gray-400 / white/55 on `#0a0a0a`, purple-300 on dark)
- [ ] Add skip-to-content link
- [ ] Add `aria-live` status for contact form
- [ ] Review CardDeal sr-only list + hero aria labels
- [ ] Keyboard test of mobile menu, project folders (open/fan files/menu reachable?), form

**Acceptance:** Keyboard-only walkthrough works; reduced motion disables all non-essential motion; no critical axe violations.

---

## Phase 9 — Testing & CI `BACKLOG`

**Goal:** Catch regressions automatically.

- [ ] Add unit tests for pure helpers (`utils.ts`, pose math if extracted)
- [ ] Add component smoke tests (sections render)
- [ ] Add production build check in CI
- [ ] Add lint check once Phase 5.1 is fixed
- [ ] Optional: Playwright smoke test for hero + About scroll

**Acceptance:** CI runs build + lint + tests on every push/PR.

---

## Backlog (Unsorted Ideas — Require Approval)

- Restore original About "Overview." copy above the cards.
- Add a small footer / copyright line.
- Add `prefers-reduced-motion` toggle or debug switch.
- Extract hero-scrub constants and pose helpers into `src/components/hero/` modules.
- Replace Google Fonts runtime injection with a local/self-hosted font.
- Add analytics (privacy-friendly) — not decided.

---

## Definition of Phase Complete

A phase can move to `DONE` only when:
1. All `[x]` acceptance items are verified.
2. `npm run build` passes.
3. Relevant docs are updated.
4. `Memory.md` change log has an entry with the date.

---

## Change Log

| Date | Change |
|------|--------|
| 2026-12-23 | Phases 0–4 marked done; Phases 5–9 defined; Hero 2-div spec recorded as deferred |
| 2026-12-23 | Skills redesign verified: bars removed, globe centered and enlarged to 720px, two moving tilted SVG rings (inner 0.23×0.17 ellipse, outer 0.47×0.375 ellipse) carrying 8 + 11 tools; build + headless Chrome checks passed at 1440/1280/768/375/360 |
