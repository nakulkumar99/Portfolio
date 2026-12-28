# Design — Nakul Kumar Portfolio

| Field | Value |
|-------|-------|
| Version | 1.0 |
| Last updated | 2026-12-23 |
| Theme | Dark, purple-accented, motion-forward portfolio |

---

## 1. Design Principles

1. **Dark stage, bright accents.** Near-black canvas (`#0a0a0a`) makes purple glows and 3D particles pop.
2. **Motion is the proof.** Scroll and hover interactions demonstrate front-end skill; they must stay smooth and reversible.
3. **One idea per section.** Hero = PC scrub, About = card deal, Projects = scroll folder intro -> glass project folders, Skills = orbit + bars, Contact = particle ring.
4. **Readable first.** Motion never hides content permanently; static fallbacks exist for reduced motion and small screens.
5. **Consistent purple language.** Buttons, focus rings, tags, glows, and highlights all use the purple family.
6. **Keep content editable in code.** No CMS; copy lives in local arrays.

---

## 2. Color Tokens

### Core

| Token | Value | Usage |
|-------|-------|-------|
| Page background | `#0a0a0a` | App wrapper, every section, night band |
| Surface / card | `#0f1729` | Legacy project card surface (no longer used) |
| Glass folder | translucent white / smoked-dark gradients + generated art | Projects (`GlassFolder` front/back panels) |
| Text primary | `#ffffff` | Headings, labels, body on dark |
| Text secondary | `#9ca3af` (`gray-400`) | Paragraphs, project descriptions |
| Text muted | `white/55` – `white/80` | About hero line, info bar copy |

### Purple family

| Token | Value | Usage |
|-------|-------|-------|
| Hero / About accent | `#5b21b6` | Hero background accent, CardDeal tint |
| Primary action | `purple-600` (`#9333ea`) | Buttons, links |
| Primary hover | `purple-700` (`#7e22ce`) | Button hover |
| Secondary accent | `purple-500` (`#a855f7`) | Skill bars, icons |
| Light accent | `purple-400` (`#c084fc`) | Tags, percentages |
| Soft accent | `purple-300` (`#d8b4fe`) | Eyebrows |
| Tint fills | `purple-900/20`, `purple-900/30`, `purple-900/40` | Inputs, icon tiles, bar tracks |
| Borders | `purple-500/20`, `purple-500/40` | Input borders, icon tile borders |

### CardDeal bloom (purple radial)

`#ede9fe -> #c4b5fd -> #8b5cf6 -> #7c3aed -> #5b21b6 -> #3b0764 -> transparent`

### 3D particles & globe

| Value | Usage |
|-------|-------|
| `#8b5cf6` / `#6366f1` | ParticleRing alternating ring points |
| `#a78bfa` / `#818cf8` | Skills globe dark palette: surface dots / inner depth sphere |
| `#7c3aed` / `#4f46e5` | Skills globe light palette (only used if `theme` is `light` / `auto`) |

### Glass (HeroInfoBar)

- Bar fill: `rgba(255,255,255,0.20) -> rgba(255,255,255,0.06) -> rgba(255,255,255,0.14)`
- Border: `rgba(255,255,255,0.28)`
- Blur: `blur(24px) saturate(180%)`
- Primary button: `rgba(192,132,252,0.85) -> rgba(126,34,206,0.85)`
- Clear button: `rgba(255,255,255,0.20) -> rgba(255,255,255,0.08)`

> Legacy About colors (`#151030`, `#1a1744`, `#2a2666`, `#4a3f9f`) are no longer used after the CardDeal rewrite. Do not reintroduce them.

---

## 3. Typography

| Role | Font | Size | Weight | Notes |
|------|------|------|--------|-------|
| Global sans | Tailwind default stack | — | — | `index.css` has no custom font |
| Hero titles | default | `clamp(2.75rem, 10vw, 8.5rem)` | 900 (`font-black`) | uppercase, line-height 0.85, tracking -0.04em, drop shadow |
| Folder title | GlassFolder default | `18px` | 500 | ink `#141416` (light) / `#f5f5f7` (dark) |
| Folder meta | monospace | `12px` | 400 | muted ink, tracking 0.03em |
| Sheet name | GlassFolder default | `12.5px` | 560 | dark `#18181b` on paper, `#fafafa` on art/dark |
| Sheet meta | monospace | `10px` | 400 | muted, tracking 0.02em |
| Navbar brand | default | `text-xl` | 700 | "Nakul Kumar" |
| Nav links | default | base | 400 | gray-300 -> white |
| HeroInfoBar eyebrow | default | 10px / 12px sm | 600 | uppercase, tracking 0.28em, purple-200 |
| HeroInfoBar copy | default | xs / sm | 400 | white/80 |
| About section | **Host Grotesk** (Google Fonts) | hero line `clamp(2.4rem, 6vw, 4.5rem)`; cards use `cqw` | 500 | injected at runtime by `About.tsx` |
| About card title | Host Grotesk | `8cqw` | 500 | tracking -0.03em |
| About card body | Host Grotesk | `3.8cqw` | 400 | line-height 1.3, max-width 62%, muted |
| Section headings (Contact) | default | `text-4xl` | 700 | "Get in Touch" |
| Skills eyebrow | default (mono stack) | `11px` | 400 | uppercase, tracking 0.3em, purple-300/70, "Skills & Stack" |
| Skills heading | default | `text-3xl md:text-5xl` | 600 | tracking-tight, "Tools I build with" |
| Skill name / level | default / mono | `text-sm` / `11px` | 500 / 400 | name white/85, level white/40 tabular-nums |
| Skills orbit caption | default / mono | `text-xs` / `10px` | 500 / 400 | active tool pill (`purple-400/10`, white) or mono uppercase hint white/35, tracking 0.2em |

**Type debt:** Contact heading (`text-4xl`) differs from the newer Skills heading (`text-3xl md:text-5xl`, semibold); Projects uses GlassFolder labels. Candidate for standardization in Phase 5.8.

---

## 4. Spacing, Grid & Layout

| Item | Rule |
|------|------|
| Section padding | `py-20` (Hero/About full-viewport; Contact `py-20`); Skills `py-24 md:py-32`; Projects `px-6 py-16`, `min-h-[100svh]` |
| Container | `container mx-auto px-6` (some sections `px-4 sm:px-6`); Skills `max-w-6xl px-6` |
| Max content width | `max-w-[1180px]` (Projects grid), `max-w-3xl` (copy), `max-w-2xl` (contact form) |
| Border radius | `rounded-lg` inputs/buttons, `rounded-full` pills/icon buttons, CardDeal `24px` default, GlassFolder sheets `16px` / keys `18px` / menu `16px` |
| Grid: Projects | 1 col -> `md:2` -> `xl:3`, `gap-x-14 gap-y-10`, items end-aligned and centered; dotted desk (`22px` grid, white 13%) |
| Grid: Skills layout | single column (bars -> orbit stage -> caption); `lg`: 12-col grid with bars span 5 and orbit stage span 7, `lg:gap-8` |
| Grid: Skills bars | 1 / `sm:2`, `gap-x-8 gap-y-6` (`sm:gap-y-5`) |
| Grid: Skills orbit stage | square, `max-w-[520px]` below `lg`, `max-w-[600px]` at `lg`; ring radii 39% (9 chips) and 46% (10 chips); chips 40px / 44px (`sm`) / 48px (`lg`) |
| Grid: About CardDeal | 2 cols desktop, 1 col under 640px panel width, gap 12–22px |
| Contact layout | `flex-col md:flex-row`, gap 12; form left, particle ring right |
| Navbar | fixed, `container mx-auto px-6`, height via `py-2` (scrolled) / `py-4` |

---

## 5. Component Design Specs

### 5.1 Navbar
- Fixed `top-0 z-50`, transparent at top, `bg-black/80 backdrop-blur-lg py-2` after 50px scroll.
- Brand: purple `Code2` icon (`w-8 h-8`) + bold white name.
- Desktop links: gray-300, hover white, gap 8.
- Mobile: animated hamburger (3 bars, 500ms), slide-in panel from right (`x: 100% -> 0`, spring), dark `bg-black/95 backdrop-blur-lg`, stacked links.
- Entrance: slides down from `y: -100` to `0`.

### 5.2 Hero
- Background: accent color (`#5b21b6`) overlaid with `bg-black/30`, a top radial highlight, and a center-out vignette.
- Titles: stacked center initially, then split to a left column at 4vw with scale 0.55, tighter stack, tagline below; fade out when the card takes center; return at end.
- PC card:
  - Base layout size: `width: min(94vw, calc(55svh * aspect))`, `height: min(55svh, 94vw / aspect)`, `aspectRatio: aspect`.
  - Desktop start scale 0.6; mobile 0.82.
  - Dock (right): max 820x540, max 55vw, right gap 3vw, bottom gap 12vh.
  - Center (max): 1100x720, clamped to 92vw / 85vh.
  - Rounded 12px / 16px md, ring white/10, deep shadow, inner vignette.
  - Frame canvas crossfades over Unsplash fallback.
- Pointer tilt: up to ±5deg rotationX/Y with 1200px perspective, 0.6s ease-out, 0.8s return.
- Info bar: bottom-centered glass bar `min(92vw, 52rem)`, radius 20px, purple glass primary button with shine sweep, clear glass secondary + round GitHub button.

### 5.3 About CardDeal
- Pinned panel (`100svh`) with `#0a0a0a` night band.
- Purple bloom rises from bottom as cards land (`opacity: 0.08 -> 1`, `translateY` 18svh -> 0).
- Bottom fade gradient to page background.
- Hero line centered: "Four Things I Do." / "Scroll to Deal Them." (second line white/55); lifts -60svh, blurs to 60px, fades out with `--p`.
- Cards:
  - White face by default; purple tint (`#5b21b6`) fill with white ink in flight.
  - 24-strip curl, radius 24px, aspect 0.6.
  - Rise from lower-left (left half) / lower-right (right half) with a quadratic Bezier, Z arc 140, rotation untwist.
  - Soft radial mask fill anchored top-right.
  - Shading overlays for depth/edges.
- Pointer light: radial 34vmax glow following pointer, resting at grid center.
- Foot block: `min-h-[50svh]`, "All Dealt. Point at the Grid." (second phrase white/55).

### 5.4 Projects
**Scroll intro (`FolderCards`)**
- 430vh track with `100svh` sticky stage; page-bg `#0a0a0a`, system-ui, white text.
- Moving gradient layer (200% tall) `#0a0a0a -> #1e1b4b -> #5b21b6 -> #a21caf -> #0a0a0a`, yPercent 0 -> -50 and opacity .35 -> 1 across 0–30%; dotted desk overlay visible behind the scene.
- Empty overall folder ("Projects · 4 folders"): two decorative `GlassFolder` halves (`art="verdant"`, `seed=5`, `tone="light"`, no files, no key) rendered back-to-front with the real project grid between them (back panel z-0, grid z-10, front glass z-20), so the real folders sit inside the folder and emerge from behind its glass.
- Empty folder width = `1.35 × folder width` (`OVERALL_FOLDER_SCALE`, capped at available width); its visible body (`0.8 × width`, from the `326/340` GlassFolder root) is centred on the grid centre. Front glass is tilted by GSAP with `transformPerspective: 760`; the `.gf-front` CSS transition is disabled on the shell.
- Front glass hinges open to `rotateX(-34°)` over 22–38%; real folders rise out of the folder over 28–46%; the empty folder drops `0.35 × innerHeight` and fades out over 46–64%.
- Real folders start as a centred stack at `scale .6` (`y = rest + 0.12 × width` of headroom), rise, then spread to their grid slots (`x → 0`, `y → 0`, `scale → 1`) over 48–80%, with a ±8° tilt peaking at 64% (sine.inOut) and settling flat at 80%.
- Footer hint `Hover to lean · Click to open · ··· for more` fades in over 72–80%; the grid stays `inert` / non-interactive until progress ≥ 80%.
- Hint `Scroll ↓` fades out in the first 5%; whole scene enters from `0.6 × innerHeight` at scale .55 over 0–22%.
- Layout is re-measured on resize (`ResizeObserver` + `refreshInit`); the t=0 timeline set re-centres the stack after a mid-sequence resize. `RESPECT_REDUCED_MOTION` (default `false`) gates a final-state branch that hides both shell halves.

**Glass folders**
- Dotted desk background (`#0a0a0a`, white radial dots at 13% opacity), centred folder grid, footer hint in mono 11px uppercase white/50.
- Four `GlassFolder` cards: generated back-panel artwork presets (aurora/dusk/ember/verdant), light/dark glass tones, labels at bottom-left/top-left/top-right.
- Rest: flat/closed; files just peek. Hover/focus: glass front hinges forward, files lift slightly. Open: front falls further, files fan into named sheets.
- Files: Live Demo (art sheet, links to demo), Source Code (links to GitHub), Stack (tags joined).
- Keys: every folder uses the `···` key (no `+` key) to open a frosted keyboard menu with Open live demo / View source code.
- Responsive sizing (`computeFolderLayout` / `useFolderLayout`): columns = 3 at width ≥ 1280px, 4 when height < 520px and width ≥ 560px, else 2. Folder width = `clamp(96, min(340, widthByColumn, rowHeight / 0.96))` so the whole board fits inside `100svh`; overall folder = `min(available width, round(folder width × 1.35))`. At 1440×900: 3-column grid, folders 328px, overall 443px. At 375×667: 2×2 grid, folders 155px, overall 209px.
- Project descriptions remain in an `sr-only` list; `prefers-reduced-motion` disables transitions/animations.

### 5.5 Skills
- Section: `#0a0a0a` with a faint 24px dotted backdrop, a top-centered purple glow (`purple-700/15`, blur 140px), and a two-column header: eyebrow "Skills & Stack" + `h2` "Tools I build with" on the left, summary copy ("12 core skills and 19 tools…") on the right.
- Layout: `lg:grid-cols-12` with bars in `lg:col-span-5` and the orbit stage + caption in `lg:col-span-7` (`lg:gap-8`); single column below `lg`. There is no separate toolbox grid.
- Core skills: "Core skills / Proficiency" label row with bottom border; 12 rows in `sm:grid-cols-2`; each row = name + mono percentage, 3px track `bg-white/[0.07]`, fill gradient `violet-500 -> purple-400 -> fuchsia-400` animated `0% -> level%`.
- Orbit stage: square `max-w-[520px] lg:max-w-[600px]` (600px at 1440, 327px at 375) with a purple radial glow behind (`inset-[12%]`, `purple-600/20`, blur 85px).
  - Globe (`ui/globe.tsx`): transparent R3F Canvas filling the stage, camera `[0, 0, 7]`, fov 42, dpr `[1, 2]`. `GlobeMesh` (`rotation [0.4, 0, 0.15]`): 2200 Fibonacci-sphere dots (`pointsMaterial` radius 2, size 0.035, `#a78bfa`, opacity 0.9) + faint inner sphere (`#818cf8`, opacity 0.06); `useFrame` adds `delta * 0.25 * speed` to `rotation.y`. The reference's 3D torus rings are not drawn; orbit rings are DOM tracks in `Skills.tsx` so tools can sit on them and be hovered/focused/tapped. Canvas ancestors never take a `scale` transform (entrance is opacity only) so R3F measures the full square.
  - Orbit rings: two DOM circles centered on the stage at 39% (inner) and 46% (outer) radius, `rounded-full border border-purple-200/[0.14]`, sized `2 × radius%`.
  - Tool chips: all 19 tools at `angle = -90° + (360° / 19) × index`; odd indices and the last index (GitHub) sit on the outer ring (10 chips), the other even indices on the inner ring (9 chips) — this keeps the only same-ring neighbouring pair (Git / GitHub) on the wider ring. Each chip is positioned by `left/top` percentages with `-translate-x-1/2 -translate-y-1/2`. Chip is `h-10 w-10 sm:h-11 sm:w-11 lg:h-12 lg:w-12` (40/44/48px), `rounded-full border-white/[0.12] bg-[#0f0d16]/90`, 55% icon (`alt=""`); hover/active: `scale-110`, purple border `purple-300/60`, `#1a1526/95` fill, purple glow shadow.
  - Interaction: `activeTool` state; pointer enter/leave (ignored for `pointerType === 'touch'`), focus/blur, click set it; Escape clears and blurs; a document `pointerdown` outside `[data-orbit-tool]` clears it. Caption below the stage (`aria-live="polite"`, `h-8`) shows a purple pill "● {name}" when active, otherwise mono hint "Hover or tap a tool on the orbit".
  - Decorative canvas, glow and ring tracks are `aria-hidden`; `useFrame` stops rotating under `prefers-reduced-motion`; `IntersectionObserver` (180px rootMargin) swaps `frameloop` between `always` and `never` so it stops rendering off-screen.
- Motion: `useInView` once at threshold 0.15 drives Framer Motion fades/rises (header, bars, chips staggered from 0.16s by 0.03s, globe/track opacity fades) and bar-width animations (1.3s, `cubic-bezier(0.22, 1, 0.36, 1)`); skipped under `prefers-reduced-motion`.

### 5.6 Contact
- Left: "Get in Touch" heading, form (Name, Email, Message) with purple-tinted inputs, focus border purple-500, full-width purple-600 submit.
- Right: ParticleRing canvas (auto-rotating purple/indigo ring + scattered points).
- In-view fade-up.

### 5.7 ParticleRing
- R3F Canvas camera `[10, -7.5, -5]`, fov 60, OrbitControls autoRotate (speed 0.5), distance 10–20, no pan.
- Ring groups: inner 40 (r=4), middle 60 (r=6), outer 80 (r=8); 300 scattered points in bounds 10.
- Points: emissive spheres, alternating `#8b5cf6` / `#6366f1`.

---

## 6. Motion Design

### 6.1 Hero (GSAP ScrollTrigger)

| Property | Value |
|----------|-------|
| Scroll distance | 400vh (`PIN_VH_MULTIPLE = 3`) |
| Scrub | 0.8 |
| Start / end | `top top` / `bottom bottom` |
| Card eases | x/scale `power2.inOut`, y `power3.inOut` |
| Title ease | `power2.inOut` |
| Beat map | split 0–0.26; center 0.34–0.60; return 0.68–0.94; hold to 1 |
| Title split | 0–0.22 |
| Tagline in | 0.10–0.26 |
| Left fade out | 0.34–0.48 |
| Frame scrub | forward 0.05 -> 0.60, hold, reverse 0.68 -> 0.94 |

### 6.2 CardDeal (rAF)

| Property | Value |
|----------|-------|
| Section length | `3.6 * 100svh` (+ overflow on phone) |
| Progress smoothing | `1 - exp(-dt * 7)`, dt clamped to 0.05s |
| Flight | `FLIGHT = (0.8 - 0.04) / (1 + (n-1)*0.32)`, `STEP = FLIGHT * 0.32` |
| Card curve | quadratic Bezier corner -> via -> cell; Z arc 140 |
| Rotations | rx 28deg, ry -s*62deg, rz -s*58deg, decaying with `(1-t)^1.5` |
| Curl | `curl=100` * `(1-t)^1.2`, 24 strips, flat under 0.25deg |
| Fill | grows to t=0.55, drains from run 0.95 over 0.4 |
| Pointer glow | ease `1 - exp(-dt * 6)`, radius 34vmax |
| Idle | loop stops when settled or off-screen |

### 6.3 Framer Motion

| Section | Entrance | Hover |
|---------|----------|-------|
| Navbar | y -100 -> 0; menu spring (stiffness 100, damping 20, stagger 0.1) | color/background transitions 300ms |
| Skills | header/bars/chips fade + rise (0.6s each, chips stagger 0.03s from 0.16s); globe/track opacity fades; bars width 0 -> level, 1.3s `cubic-bezier(0.22,1,0.36,1)` | chip scale 110, purple border/glow 300ms, caption pill shows tool name; globe rotates continuously |
| Contact | opacity 0/y 20 -> 1/0, 0.8s | input border, button color |

### 6.4 Reduced Motion

- Hero: static, no scroll timeline (`usePrefersReducedMotion`).
- CardDeal: cards jump to landed state, no flight, no fill.
- HeroInfoBar: `motion-reduce:transition-none`.
- About `Rise`: keyframe only fades opacity (no translate).
- Projects: GlassFolder CSS `@media (prefers-reduced-motion: reduce)` zeroes transitions/delays, disables animations and tilt; FolderCards has a final-state branch via `RESPECT_REDUCED_MOTION` (currently `false`).
- Skills: `useReducedMotion` skips all entrance/bar animations (final state rendered immediately); the globe's `useFrame` rotation is skipped via a `matchMedia` check; `motion-reduce:` classes disable chip hover/active scaling and transitions.
- **Gap:** Navbar and Contact Framer Motion entrances are not explicitly gated — tracked in Phase 8.

---

## 7. Responsive Behaviour

| Breakpoint | Navbar | Hero | About | Projects | Skills | Contact |
|------------|--------|------|-------|----------|--------|---------|
| `< 640px` | hamburger | static stacked | 1-col card deal, stack scrolls | 2×2 folders (155px at 375), overall folder 209px | 1-col bars, 520px-max orbit stage (327px at 375, 40px chips, 520px at 640) | stacked |
| `640–767px` | hamburger | static stacked | 2-col (panel >= 640) | 2-col folders, scaled by row height | 2-col bars, orbit stage up to 520px (44px chips) | stacked |
| `768–1023px` | desktop links | scroll choreography | 2-col | 2-col folders, scaled by row height | 2-col bars, orbit stage up to 520px (44px chips) | row |
| `>= 1024px` | desktop links | scroll choreography | 2-col | 2 cols until `xl` (1280px), then 3 cols (3 + 1 grid); 4 cols when height < 520px and width >= 560px | 12-col: 5-col bars + 7-col orbit stage (600px max, 48px chips) side by side | row |

Hero mobile detection uses `gsap.matchMedia("(max-width: 767px)")`; CardDeal uses panel width `< 640px`.

---

## 8. Accessibility Design Notes

- Hero: section `aria-label="Cinematic scroll-scrubbed hero"`, titles `aria-hidden` (decorative large type), canvas/fallback `aria-hidden`.
- HeroInfoBar: decorative spans `aria-hidden`, GitHub button `aria-label`, `focus-visible` rings, reduced-motion transitions.
- About: CardDeal visual cards hidden from AT; `sr-only` list announces each card's `label`; section anchored `#about`.
- Projects: FolderCards uses refs only, GSAP timeline cleanup via `ctx.revert()`, decorative bg and the empty overall folder (`aria-hidden` + `inert` + `pointer-events-none`) are hidden from AT/keyboard; glass folders expose `aria-expanded` + descriptive labels, open files are links/buttons, closed files `inert`, `more` menu supports keyboard (Escape closes and restores focus), section has `sr-only` project descriptions, generated art canvases `aria-hidden`, `prefers-reduced-motion` honored in GlassFolder CSS.
- Skills: each bar track is `role="progressbar"` with `aria-label`, `aria-valuemin/max/now` and a visible percentage; each tool chip is a `<button type="button">` with `aria-label={name}` inside a labelled list ("Tools and technologies") and an `alt=""` icon; hover/focus/click shows the name in an `aria-live="polite"` caption pill below the stage; Escape clears and blurs, pressing outside any `[data-orbit-tool]` clears; the globe canvas, glow, ring tracks and dotted backdrop are `aria-hidden`; `prefers-reduced-motion` disables entrance motion, bar animation, globe rotation and chip hover scaling.
- Contact: labels + `required`; no status region yet (gap).
- Navbar: hamburger `aria-label="Toggle menu"`.

---

## 9. Assets & Fonts

| Asset | Location / Source | Notes |
|-------|-------------------|-------|
| Hero frames | `public/frames/ezgif-frame-001..096.jpg` | 1280x720, ~19.6 MB total |
| Hero fallback | Unsplash photo `1518770660439-4636190af475` | network-dependent |
| About font | Google Fonts `Host Grotesk` | runtime `<style>` injection in `About.tsx` |
| Project images | External URLs retained in `projects` data | not currently rendered (folder art is generated in canvas) |
| FolderCards visuals | Tailwind classes + CSS gradients + GlassFolder shell halves (generated art) | no images/fonts fetched |
| Tech icons | devicons, simpleicons, skillicons, githubusercontent, icepanel, paulstamatiou (plain `<img>` in Skills ring chips) | network-dependent |
| Skills globe | Generated in `src/components/ui/globe.tsx` (Fibonacci points + inner depth sphere; orbit rings are DOM tracks in `Skills.tsx`) | no external asset |
| 3D particles | generated in `utils.ts` | no external asset |

---

## 10. Visual Debt / Inconsistencies

1. Section heading sizes/weights differ (Contact `text-4xl` bold; Skills `text-3xl md:text-5xl` semibold; Projects uses GlassFolder labels instead of a heading).
2. Two different font families (default sans vs Host Grotesk in About, plus GlassFolder's own system/mono stack).
3. `GlassFolder` injects its `GF_CSS` once per folder instance (6 copies: 4 project folders + 2 shell halves) — could be hoisted to a single style tag.
4. `ParticleRing` has an empty `<h1>` leftover.
5. `HeroInfoBar` uses inline styles while the rest uses Tailwind — intentional for resilience, but keep it isolated.
6. About `Rise` injects a `<style>` per render; harmless but could be moved to `index.css`.
7. Original About "Overview." copy + role cards were removed; if restored, place above or inside cards.
8. `projects[].image` is retained in data but not rendered; either use it as folder/file art or remove it.

---

## 11. Design Change Checklist

- [ ] Uses existing purple/`#0a0a0a` palette (or adds a documented token).
- [ ] Responsive at 360 / 768 / 1024 / 1440.
- [ ] Only transform/opacity animated; `will-change` only where needed.
- [ ] Reduced-motion path exists.
- [ ] Focus states + labels + aria intact.
- [ ] Contrast acceptable on dark background.
- [ ] No new external asset host without approval.
- [ ] `npm run build` passes.
- [ ] `Design.md` and `Memory.md` updated.
