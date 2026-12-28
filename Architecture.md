# Architecture — Nakul Kumar Portfolio

| Field | Value |
|-------|-------|
| Version | 1.0 |
| Last updated | 2026-12-23 |
| Scope | Whole repository (`src/`, config, assets) |

---

## 1. High-Level Summary

A **client-rendered Single Page Application** built with **Vite + React 18 + TypeScript + Tailwind CSS 3**.
No router, no global state store, no backend. Each page section is a self-contained component that owns
its own markup, data, and animation. Third-party services are limited to:

- **Web3Forms** (contact form POST)
- **External image/CDN hosts** (project images, tech icons, one hero fallback image)
- **Google Fonts** (Host Grotesk, injected at runtime by the About section)

```
Browser
  |
  v
index.html (SEO meta + #root)
  |
  v
src/main.tsx  ->  React.StrictMode  ->  App.tsx
                                         |
        +------------+------------+------+------+------------+
        |            |            |             |            |
     Navbar        Hero         About        Projects      Skills      Contact
                     |            |                          |            |
              HeroScrub     CardDeal                    Globe        ParticleRing
                     |                                              |
               HeroInfoBar                                       utils.ts
```

---

## 2. Tech Stack

| Layer | Technology | Version | Notes |
|-------|------------|---------|-------|
| Build tool | Vite | 5.4.21 | `@vitejs/plugin-react` 4.7.0 |
| UI | React / React DOM | 18.3.1 | StrictMode enabled |
| Language | TypeScript | 5.9.3 | `strict`, `noUnusedLocals`, `noUnusedParameters` |
| Styling | Tailwind CSS | 3.4.19 | PostCSS + Autoprefixer |
| Scroll animation | GSAP + ScrollTrigger | 3.15.1 | Hero + Projects (`FolderCards`) |
| UI animation | Framer Motion | 11.18.2 | Navbar, Skills, Contact |
| 3D | Three.js | 0.161.0 | Direct types/usage |
| 3D React | @react-three/fiber | 8.18.0 | Skills globe + ParticleRing |
| 3D helpers | @react-three/drei | 9.122.0 | `OrbitControls`, `Sphere` (ParticleRing only) |
| In-view detection | react-intersection-observer | 9.16.0 | Skills, Contact (GlassFolder uses native `IntersectionObserver`) |
| Icons | lucide-react | 0.358.0 | Navbar (HeroInfoBar uses inline SVG) |
| Typing (unused) | typed.js | 2.1.0 | Not imported anywhere — safe to remove |
| Lint | ESLint | 8.57.1 | **Currently broken** — see §12 |
| Forms | Web3Forms API | — | `POST https://api.web3forms.com/submit` |

**Build override:** `"overrides": { "rollup": "4.70.2" }` in `package.json` (Rollup 4.71.1 broke the Vite 5 build).

---

## 3. Repository Structure

```
Nakul_portfolio/
├── index.html                  # SEO meta, OG/Twitter, #root, /src/main.tsx
├── package.json                # scripts, deps, rollup override
├── vite.config.ts              # react plugin, optimizeDeps exclude lucide-react
├── tsconfig.json               # project references -> app + node configs
├── tsconfig.app.json           # strict TS for src/
├── tsconfig.node.json          # strict TS for vite.config.ts
├── tailwind.config.js          # content: index.html + src/**/*.{js,ts,jsx,tsx}
├── postcss.config.js           # tailwindcss + autoprefixer
├── eslint.config.js            # flat config (requires eslint 9 / typescript-eslint)
├── .env                        # VITE_ACCESS_KEY (gitignored)
├── public/
│   └── frames/                 # ezgif-frame-001.jpg ... 096.jpg (1280x720)
├── src/
│   ├── main.tsx                # createRoot + StrictMode
│   ├── App.tsx                 # section composition
│   ├── index.css               # tailwind directives + .perspective utility
│   ├── vite-env.d.ts           # vite/client types
│   └── components/
│       ├── Navbar.tsx          # fixed nav + mobile menu
│       ├── Hero.tsx            # HeroScrub config + HeroInfoBar child
│       ├── hero-scrub.tsx      # GSAP ScrollTrigger hero engine (719 lines)
│       ├── HeroInfoBar.tsx     # glass info/CTA bar
│       ├── About.tsx           # About content + CardDeal usage + bloom layers
│       ├── ui/
│       │   ├── card-deal.tsx   # rAF card-deal engine (no GSAP)
│       │   ├── glass-folder-cards.tsx # self-contained GlassFolder engine (art, glass, files, menu)
│       │   └── globe.tsx       # self-contained dotted purple globe (R3F points + inner depth sphere)
│       ├── FolderCards.tsx     # 430vh GSAP folder-open scroll intro (used by Projects)
│       ├── Projects.tsx        # FolderCards + project data + GlassFolder mapping + responsive width
│       ├── Skills.tsx          # skills/tech data + minimal UI (bars, orbit stage, Globe, ring tool chips)
│       ├── TechIcon.tsx        # legacy diamond tech icon (unused after Skills redesign)
│       ├── Contact.tsx         # form + Web3Forms submit + ParticleRing
│       ├── ParticleRing.tsx    # R3F particle ring canvas
│       └── utils.ts            # point generators for ParticleRing
├── Prd.md / Architecture.md / Rules.md / Phases.md / Design.md / Memory.md
├── AGENTS.md                   # engineering instructions
└── README.md                   # setup + highlights
```

**No path alias:** imports are relative (`./ui/card-deal`, `./components/Hero`).

---

## 4. Render Flow

1. `index.html` loads `/src/main.tsx` as a module.
2. `main.tsx` mounts `<App />` inside `<StrictMode>`.
3. `App.tsx` renders the six sections in order inside a `min-h-screen bg-[#0a0a0a]` wrapper.
4. Each section runs its own effects/observers on mount. There is no shared app state or context.

### Component dependency graph

```
App
├── Navbar            (framer-motion, lucide-react)
├── Hero              (hero-scrub)
│   └── HeroScrub     (gsap, gsap/ScrollTrigger)
│       └── HeroInfoBar (no deps, inline styles)
├── About             (ui/card-deal)
│   └── CardDeal      (react only)
├── Projects          (gsap via FolderCards, ui/glass-folder-cards)
│   ├── FolderCards   (gsap + ScrollTrigger)
│   └── GlassFolder   (react only, injected CSS + shared canvas art painter)
├── Skills            (framer-motion, react-intersection-observer, ui/globe)
│   └── Globe         (r3f, three; dotted sphere + inner depth sphere only)
└── Contact           (framer-motion, react-intersection-observer)
    └── ParticleRing  (r3f, drei, utils)
        └── utils
```

---

## 5. Section Architecture

### 5.1 Navbar (`Navbar.tsx`)

- Local state: `isOpen` (mobile menu), `scrolled` (scrollY > 50).
- `useEffect` adds a passive-ish scroll listener (not marked passive) and cleans it up.
- Framer Motion variants: `menuVariants` (slide from x: 100%, spring), `linkVariants`.
- `AnimatePresence` for mobile menu enter/exit.
- Fixed `top-0 z-50`.

### 5.2 Hero (`Hero.tsx` + `hero-scrub.tsx` + `HeroInfoBar.tsx`)

**`Hero.tsx`** is a thin config wrapper:
- `FRAME_COUNT = 96`, `frameUrl(i) = /frames/ezgif-frame-${i+1 padded to 3}.jpg`
- `FALLBACK_IMAGE` = Unsplash circuit board
- Props: `titleTop="NAKUL"`, `titleBottom="KUMAR"`, `accentHex="#5b21b6"`
- Child: `<HeroInfoBar />` (rendered in the hero's `children` overlay layer)

**`hero-scrub.tsx`** is the most complex file (719 lines). It is a self-contained GSAP engine:

| Concern | Implementation |
|---------|----------------|
| Section height | `(PIN_VH_MULTIPLE + 1) * 100vh` = 400vh on desktop; 100svh reduced/mobile |
| Pinning | Inner `position: sticky; top: 0; height: 100svh` (no `ScrollTrigger.pin`) |
| ScrollTrigger | `trigger: section`, `start: "top top"`, `end: "bottom bottom"`, `scrub: 0.8`, `invalidateOnRefresh: true` |
| Responsive | `gsap.matchMedia()`: desktop `(min-width: 768px)`, mobile `(max-width: 767px)` |
| Frame loading | Batches: 20 immediate, then 20 every 80ms; frame 0 high priority; 4.5s fallback timeout |
| Frame drawing | Canvas 2D; nearest-loaded-frame fallback; skips redraw if index unchanged |
| Fallback | `<img>` with Unsplash URL shown until canvas ready / if frames fail |
| Poses | Measured from layout offsets (`offsetLeft/offsetTop` chain) relative to sticky stage, never from transforms |
| Card poses | `cardStart` -> `cardDock` -> `cardCenter` -> `cardStart` |
| Heading poses | `titleStart` -> `titleLeft` (scaled 0.55, left 4vw, centered stack) -> fade out -> back |
| Tagline | `leftContent` positioned at `top: 0`, animated to `taglineY()` |
| Pointer tilt | `pointermove` -> `gsap.to(tiltRef, { rotationX/Y, transformPerspective: 1200 })` |
| Cleanup | `gsap.context` / `matchMedia` revert |

Tweakable constants live at the top of the file (see `Memory.md` §6).

**`HeroInfoBar.tsx`**:
- Pure presentational; glassmorphism done with inline styles so it renders even if Tailwind misses the file.
- Tailwind used only for layout, text, hover/focus states.
- Renders `eyebrow`, `description`, "View Projects" (`#projects`), "Get in touch" (`#contact`), GitHub link.

### 5.3 About (`About.tsx` + `ui/card-deal.tsx`)

**`About.tsx`**:
- Defines 4 `ITEMS` (Full Stack, React.js, Backend, Performance) mapped to `DealCard[]`.
- Injects Host Grotesk Google Font once at module level (`#card-deal-fonts`).
- `Rise` helper: CSS keyframe `rh-rise` fade/translate entrance.
- Renders `<CardDeal>` with `tint="#5b21b6"`, `tintInk="#ffffff"`, `curl={100}`.
- Children layers inside the pinned panel:
  1. `#0a0a0a` night band
  2. purple radial bloom (opacity/translate driven by `--form`)
  3. bottom fade-to-page gradient
  4. hero line that lifts/blurs/fades with `--p`
- Outer wrapper carries `id="about"`.
- Followed by a `min-h-[50svh]` "All Dealt. Point at the Grid." block.

**`ui/card-deal.tsx`** (props: `cards, columns=2, aspect=0.6, radius=24, length=3.6, tint, tintInk, curl=100, headroom=0.16, footroom=0.12, children, className`):
- No GSAP/Framer — a hand-written `requestAnimationFrame` loop.
- Section height: `calc(length * 100svh + overflow * 1.6px)`.
- Sticky panel (`h-svh overflow-hidden`) exposes CSS vars: `--p` (scroll progress), `--form` (landed ratio), `--pan` (phone stack scroll).
- Layout function (on mount + `ResizeObserver`):
  - Phone when panel width < 640px -> 1 column; else `min(columns, n)`.
  - Card size from available width (`min(W*0.9, 1100)`) and height (`H*(1-headroom-footroom)`).
  - Cards in left half rise from lower-left (`side=-1`), right half from lower-right (`side=1`); 1-column alternates.
  - Sets each card's width/height/margin and panel perspective (`max(900, W*1.1)px`).
- Frame loop:
  - Progress from section bounding rect: `-rect.top / (rect.height - H)`, smoothed with `1 - exp(-dt*7)`.
  - Staggered flights: `START=0.04`, `FLIGHT=(0.8-START)/(1+(n-1)*0.32)`, `STEP=FLIGHT*0.32`.
  - Each card follows a quadratic Bezier (from corner -> via -> cell) + `translateZ` arc + rotateX/Y/Z untwist.
  - Curl: each card is split into `SEG=24` strips (12 per side) using `rotateY` and `--r` / `--l`; flat copy shown once `bend < 0.25`.
  - Fill: `--fill` grows then drains; `Face` uses a radial `mask-image` anchored top-right to reveal a tinted copy of the same content.
  - Shading: `--sh`, `--edge-r`, `--edge-l` overlays.
  - Pointer glow: `--gx`/`--gy` eased toward pointer; rests at grid center on leave.
- Lifecycle: `IntersectionObserver` (rootMargin 100px) + window scroll + pointer + ResizeObserver; loop sleeps when idle/off-screen.
- Reduced motion: `matchMedia("(prefers-reduced-motion: reduce)")` -> `target = 1`, no flight (cards appear landed), `--fill = 0`.
- Accessibility: cards container is visual-only; `sr-only` list exposes `label`s.

### 5.4 Projects (`Projects.tsx` + `FolderCards.tsx` + `ui/glass-folder-cards.tsx`)

`Projects.tsx` renders `<div id="projects">` containing the `FolderCards` scroll sequence plus an `sr-only` list of project descriptions; the real 4-folder grid is passed into `FolderCards` as `children`.

**FolderCards (`FolderCards.tsx`)** — scroll-scrubbed reveal with an empty overall folder:
- Props: `children` (the real grid with `data-fc-grid` / `data-fc-item`), `shellWidth` (px), optional `footer`.
- Section `height: 430vh`; inner sticky stage (`top: 0`, `100svh`, grid-centered, `overflow: hidden`) holds the moving gradient `bg`, the dotted-desk overlay, the scene, and the `Scroll ↓` hint.
- Scene contains a `relative w-full max-w-[1180px]` board whose box matches the real grid. Board layers back-to-front: back half of the empty overall folder (`z-0`), the real project grid (`z-10`), front half of the empty folder (`z-20`).
- Empty overall folder = two decorative `GlassFolder` instances (`shellWidth`, `label="Projects"`, `meta="4 folders"`, `art="verdant"`, `seed=5`, `tone="light"`, empty `files`, `action="none"`, `appear={false}`). `src/index.css` splits the layers: `.fc-shell-back` hides front/files/key/label/menu; `.fc-shell-front` hides back/shadow/rim/files/key/menu and disables the `.gf-front` CSS transition (GSAP scrubs its `rotateX`). Both wrappers are `aria-hidden`, `pointer-events-none`, and receive `inert` imperatively (`shellBackRef` / `shellFrontRef`).
- Shell box is centred on the grid centre: `height = 326/340 × shellWidth`, `marginLeft = -shellWidth / 2`, `marginTop = -(190/340) × shellWidth` (GlassFolder's visible folder centre, not its root top, lands on the grid centre).
- One scrubbed GSAP timeline (total duration 1, default ease smoothstep): stack set at t=0 (function-based, re-applied on refresh); hint fade 0–.05; gradient yPercent 0→-50 + opacity .35→1 0–.30; whole scene in (`y = 0.6 × innerHeight → 0`, scale .55→1) 0–.22; empty folder front `rotateX 0→-34°` (perspective 760px, origin 50% 100%) .22–.38; real folders rise out of the empty folder (`y → grid dy − 0.55 × item width`) .28–.46; empty folder drops `0.35 × innerHeight` and fades to 0 .46–.64; spread x→0 / y→0 / scale .6→1 .48–.80; rotation ±8° peaks at .64 via `sine.inOut` .48–.80; footer hint 0→1 .72–.80; hold .80–1.
- `ResizeObserver` on the grid + `ScrollTrigger` `refreshInit` re-measure the cluster offsets; function-based values + `invalidateOnRefresh: true` so mid-sequence resizes re-centre the stack.
- Interaction: grid gets `inert` + `pointer-events: none` until progress ≥ 0.8.
- Initial/final states via `gsap.set`; `RESPECT_REDUCED_MOTION = false` (if enabled, reduced-motion users get the final state, both shell halves hidden with `autoAlpha: 0`, grid interactive).
- No React state during scroll; cleanup removes the `refreshInit` listener, cancels rAF, disconnects the observer, clears grid inert and calls `ctx.revert()`.

**Glass folders (`Projects.tsx` + `ui/glass-folder-cards.tsx`)**:
- `projects` array (4 items): title, description, image (retained in data, not currently rendered), tags, github, demo, plus presentation fields `art`, `sheetArt`, `seed`, `tone`, `placement`.
- `Projects.tsx`: `computeFolderLayout()` + `useFolderLayout()` (recomputed on window resize): columns = 3 at `vw ≥ 1280`, 4 when `vh < 520 && vw ≥ 560`, else 2. Folder width is clamped to `96–340px` from both available width and row height (`height / width = 0.96`). `overallWidth = min(availW, round(width × OVERALL_FOLDER_SCALE))` with `OVERALL_FOLDER_SCALE = 1.35`; passed to `FolderCards` as `shellWidth`.
- Grid: `grid w-full items-end justify-items-center gap-x-4 gap-y-6 md:gap-x-14 md:gap-y-10` with inline `gridTemplateColumns: repeat(columns, minmax(0, 1fr))`; footer text is passed to `FolderCards` via `footer`; `sr-only` project list stays outside `FolderCards`.
- `GlassFolder`: self-contained React-only component. Layers back-to-front: back panel with generated art, files, frosted-glass front panel.
  - Rest: flat/closed; hover/focus: front hinges toward viewer, files lift; open (click/Enter/Space): files fan out and become links/buttons.
  - Files per folder: Live Demo (`href = demo`, art sheet), Source Code (`href = github`), Stack (`tags.join(" · ")`).
  - `action`: every folder uses `more`, with a menu containing Open folder, Open live demo, and View source code (the two link actions create a temporary `<a target="_blank" rel="noopener noreferrer">` and click it synchronously).
  - Generated artwork: domain-warped noise field shaded as liquid, painted over frames into canvases by a shared 7ms/frame queue and cached per `[recipe, seed, w, h]`.
  - Keyboard/AT: Escape/outside press close; menu supports Arrow/Home/End/Tab; closed files `inert`; `prefers-reduced-motion` disables transitions/animations in CSS.
  - No `Untitled` placeholder sheets: initial/rendered files and `addFile` ignore names matching `Untitled`.
  - CSS is injected per instance via `<style>{GF_CSS}</style>`; uses `svh`, `color-mix`, `mask-image`, `:has()`, `inert`.

### 5.5 Skills (`Skills.tsx` + `ui/globe.tsx`)

- `skills` array (12) with levels; `techIcons` array (19) with external icon URLs — both data sets unchanged from the original section.
- Section: `#0a0a0a`, `overflow-hidden`, faint 24px dotted backdrop (`radial-gradient` inline style) + top-centered purple glow (`purple-700/15`, `max-w-full`, blur 140px), `max-w-6xl px-6`, `py-24 md:py-32`.
- Header: eyebrow "Skills & Stack", `h2` "Tools I build with", right-side summary copy built from the two array lengths.
- Layout: `lg:grid-cols-12`, `lg:gap-8`, with bars in `lg:col-span-5` and the orbit stage + caption in `lg:col-span-7`; below `lg` they stack (bars → orbit stage → caption). No toolbox grid / `h3` exists anymore.
- Skill bars: each row is a `motion.li` with name + mono percentage, and a `role="progressbar"` track (`aria-label`, `aria-valuemin/max/now`) wrapping a `motion.div` fill whose width animates `0% -> level%`; bars grid is `sm:grid-cols-2` with `gap-x-8 gap-y-6 sm:gap-y-5`.
- Orbit stage: square `max-w-[520px] lg:max-w-[600px]`, centered; purple radial glow (`inset-[12%]`, `purple-600/20`, blur 85px) behind. At 1440 the stage and R3F canvas are 600×600 (sphere ≈ 447px across); at 375 the stage is 327×327.
- Ring distribution (module-level constants): `ORBIT_RADII = { inner: 39, outer: 46 }` as percent of stage width; `ringTools = techIcons.map(...)` puts tool `i` at `angle = -90° + (360 / techIcons.length) * i`, with `x = 50 + radius * cos(angle)`, `y = 50 + radius * sin(angle)` stored as percentages. `isOuter = i % 2 === 1 || i === techIcons.length - 1`: odd indices plus the last tool (GitHub) go to the outer ring (10 chips) and the remaining even indices to the inner ring (9 chips), so the one same-ring neighbour pair (Git / GitHub) sits on the wider outer ring and the tightest gap at 360px stays ~7px (no overlap even at 1.1 active scale).
- Ring tracks: two absolutely centered DOM circles (`left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2`) sized `2 × radius%` in width and height, `rounded-full border border-purple-200/[0.14]`, wrapped in an `aria-hidden` `pointer-events-none` layer that fades in with `fade(0.18, 0.9)`.
- Tool chips: `<ul aria-label="Tools and technologies">` overlaid on the stage; each `<li>` is absolutely positioned at `left/top` percentages with `-translate-x-1/2 -translate-y-1/2`; a `motion.div` (`enter(0.16 + index * 0.03)`) wraps a `<button type="button" data-orbit-tool={name} aria-label={name}>` sized `h-10 w-10 sm:h-11 sm:w-11 lg:h-12 lg:w-12` (40/44/48px), `rounded-full border` with `border-white/[0.12] bg-[#0f0d16]/90`, purple glow/border + `bg-[#1a1526]/95` when active or hovered, `transition-[transform,background-color,border-color,box-shadow] duration-300`, `focus-visible` ring, `motion-reduce:` classes that cancel scaling/transitions; the icon is `<img src={icon} alt="" decoding="async" referrerPolicy="no-referrer" draggable={false} className="h-[55%] w-[55%] object-contain">` (eager, so all 19 appear as soon as the section is in view). Active `li` gets `z-30`.
- Interaction: `activeTool` state; `onPointerEnter` / `onPointerLeave` set/clear only when `event.pointerType !== 'touch'`; `onFocus` / `onBlur` set/clear; `onClick` always sets (tap/click selects without toggling off); `Escape` inside a chip clears and blurs; an effect attaches a document `pointerdown` listener while a tool is active and clears it when the press target is not inside `[data-orbit-tool]`. Below the stage, a fixed-height (`h-8`) caption with `aria-live="polite" aria-atomic="true"` renders a purple pill with the active tool name, otherwise the mono hint "Hover or tap a tool on the orbit".
- `Globe` (`src/components/ui/globe.tsx`): self-contained port of the 21st.dev dotted globe — the missing `@/components/ui/globe-utils/*` deps are inlined (theme lookup + Canvas wrapper), no shadcn tokens, relative imports only.
  - `GlobeMesh`: `fibonacciSphere(dots, 2)` into a `Float32Array`, `<points>` + `<bufferAttribute args={[positions, 3]}>`, `pointsMaterial` (primary, size, sizeAttenuation, transparent, opacity 0.9, depthWrite false); faint inner sphere radius 1.97 (muted, opacity 0.06, depthWrite false); group rotation `[0.4, 0, 0.15]`. The reference's two torus rings are intentionally not rendered here — the orbit rings are the interactive DOM tracks in `Skills.tsx` so the 19 tools can sit on them and be hovered/focused/tapped.
  - `useFrame`: `rotation.y += delta * 0.25 * speed` unless `prefers-reduced-motion` matches (`useMediaQuery` hook with `matchMedia` listener).
  - Palette: `dark` primary `#a78bfa` / muted `#818cf8`; `light` primary `#7c3aed` / muted `#4f46e5`; `auto` resolves via `prefers-color-scheme`. Skills passes `<Globe className="h-full w-full" dots={2200} speed={0.3} size={0.035} theme="dark" />`.
  - Canvas: camera `[0, 0, 7]`, fov 42, `dpr={[1, 2]}`, transparent antialiased `gl`; `frameloop` `"always"` while an `IntersectionObserver` (`rootMargin: "180px"`) reports the wrapper visible, `"never"` otherwise. No ancestor of the canvas uses a `scale` transform (the globe wrapper fades opacity only) because R3F measures the untransformed wrapper; a scaled entrance previously left the canvas under-sized inside its box.
- Motion: `useInView({ triggerOnce: true, threshold: 0.15 })` on the section; header (`enter(0)`), bars (`enter(0.08 + index * 0.04)`, fill delay `0.12 + index * 0.05`), globe `fade(0.1, 1.1)`, ring tracks `fade(0.18, 0.9)`, chips `enter(0.16 + index * 0.03)`; `useReducedMotion()` switches every motion element to final state with duration 0.
- `TechIcon.tsx`: no longer imported by Skills (kept untouched as legacy); unused file.

### 5.6 Contact (`Contact.tsx` + `ParticleRing.tsx` + `utils.ts`)

- Controlled form state `{ name, email, message }`.
- Submit:
  - `new FormData(e.currentTarget)`, append `access_key` from `import.meta.env.VITE_ACCESS_KEY || ""`.
  - `POST https://api.web3forms.com/submit` JSON.
  - On `data.success`: reset state. Else `console.error`. Errors `console.error`.
  - **No visible status UI yet.**
- `ParticleRing`:
  - R3F `Canvas` camera `[10, -7.5, -5]`, fov 60, `OrbitControls` with autoRotate, distance 10–20.
  - `PointCircle`: rotating ring group + scattered group (`useFrame`).
  - `utils.ts` generates `pointsInner` (40, r=4), `pointsMiddle` (60, r=6, randomness .5), `pointsOuter` (80, r=8, randomness 1), `pointsScattered` (300, bounds 10).
  - `Point` is `memo`ized `Sphere` with emissive material.
  - Empty `<h1>` remains in `ParticleRing` (leftover).

---

## 6. Data & State Flow

| Data | Type | Where | Mutability |
|------|------|-------|------------|
| Navbar open/scrolled | `useState` | Navbar | local |
| Hero readiness / framesOk / aspect | `useState` | hero-scrub | local (not on scroll) |
| Hero scroll progress | GSAP timeline | hero-scrub | no React state |
| Hero frame images | `useRef<HTMLImageElement[]>` | hero-scrub | preloaded |
| CardDeal progress | CSS vars + refs | card-deal | no React state |
| Folder open/menu/files | `useState` + refs | glass-folder-cards | local |
| Folder layout (`width`, `overallWidth`, `columns`) | `useState` | Projects | local (resize listener) |
| FolderCards scroll timeline | GSAP refs only | FolderCards | no React state; `tl.set(items, …)` at t=0 re-applied on refresh |
| Skills in-view | `useInView` (`triggerOnce`) | Skills | local |
| Skills active tool | `useState<string \| null>` | Skills | local (hover/focus/click; cleared on Escape or outside press) |
| Globe in-view / palette / reduced motion | `useState` + `matchMedia` | ui/globe | local (no shared state) |
| Contact form | `useState` | Contact | local |
| Env key | `import.meta.env.VITE_ACCESS_KEY` | Contact | build-time |

No context providers, no Redux/Zustand, no server cache.

---

## 7. Animation Architecture

| Section | Engine | Trigger | Lifecycle |
|---------|--------|---------|-----------|
| Navbar | Framer Motion | mount / menu toggle | React |
| Hero | GSAP ScrollTrigger + rAF-less scrub | scroll | `gsap.context` + `matchMedia`, reverted on unmount |
| Hero tilt | GSAP `to` on pointer | pointer events | overwrite auto |
| About | custom rAF loop | scroll + pointer + resize | observers + cancelAnimationFrame |
| Projects (FolderCards) | GSAP timeline + ScrollTrigger scrub | scroll through 430vh section | `gsap.context` + `ctx.revert()` |
| Projects (GlassFolder) | CSS transitions + shared rAF canvas art queue | native IntersectionObserver (entrance) + pointer/keyboard | observer + CSS |
| Skills | Framer Motion + R3F `useFrame` (`ui/globe`) + DOM chip state | in-view once (threshold 0.15), pointer/focus on ring chips, globe rotation while on screen | R3F loop paused off-screen via `IntersectionObserver` → `frameloop`; document `pointerdown` listener only while a tool is active |
| Contact | Framer Motion | in-view | React |
| ParticleRing | R3F `useFrame` | continuous while mounted | R3F |

**Reduced motion:**
- Hero: `usePrefersReducedMotion` + early return (static).
- CardDeal: `matchMedia` check -> landed state.
- HeroInfoBar: `motion-reduce:transition-none` on buttons.
- Projects FolderCards: `RESPECT_REDUCED_MOTION = false` per spec; if flipped to `true`, reduced-motion users get the final static state with no scrub.
- Projects GlassFolder: `@media (prefers-reduced-motion: reduce)` in `GF_CSS` disables transitions/animations and tilt.
- Skills: `useReducedMotion` skips Framer entrances and bar-width animation (final state immediately); globe rotation is skipped in `useFrame` when `matchMedia("(prefers-reduced-motion: reduce)")` matches; `motion-reduce:scale-100 motion-reduce:transition-none motion-reduce:hover:scale-100` on ring chips disables hover/active scaling and transitions. Hover/focus caption still works.
- Navbar/Contact Framer Motion: **not explicitly gated** (gap).

---

## 8. Build & Tooling

| Command | Action |
|---------|--------|
| `npm run dev` | Vite dev server |
| `npm run build` | `tsc && vite build` -> `dist/` |
| `npm run preview` | Preview production build |
| `npm run lint` | **Broken** (see §12) |

- **TypeScript:** two configs referenced from root; `src` uses `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `jsx: react-jsx`, `moduleResolution: bundler`.
- **Tailwind:** content scans `index.html` and `src/**/*.{js,ts,jsx,tsx}`. No theme extension or plugins.
- **PostCSS:** tailwindcss + autoprefixer.
- **Vite:** react plugin; `optimizeDeps.exclude: ['lucide-react']`.
- **Env:** `.env` is gitignored; `VITE_ACCESS_KEY` is required for the contact form.

### Last verified production build (2026-12-23, after Skills redesign)

- `tsc && vite build` passed.
- Output: `dist/assets/index-*.css` ~31.5 kB (gzip 6.13 kB), `dist/assets/index-*.js` ~1,279.7 kB (gzip 380.43 kB).
- Vite emits the >500 kB chunk warning (expected until code-splitting).

---

## 9. Performance Hotspots & Constraints

| Hotspot | Current behaviour | Risk |
|---------|-------------------|------|
| Hero frames | 96 JPGs, ~19.6 MB total, batched preload | Slow on mobile / slow networks |
| Hero canvas | Draws on ScrollTrigger `onUpdate` | Fine; index-change guard |
| CardDeal | 4 cards x 24 strips = 96 strip nodes + duplicated faces, rAF loop | DOM-heavy but sleeps when idle |
| GlassFolder art | 4 project folders + 2 shell halves (both shell halves share one cached `verdant` seed-5 painting) queue canvas paintings; cache keyed by recipe/seed/size; 7ms/frame budget | First paint of each unique art takes a few frames |
| FolderCards | 430vh scroll track with sticky stage; scrubbed GSAP timeline + function-based values | Long scroll section; ref-only rendering keeps it cheap |
| Skills globe | R3F Canvas (600×600 at 1440) with 2200-point sphere + inner depth sphere; orbit rings are 2 DOM circles and the 19 tools are DOM buttons (hover/focus/tap); `frameloop` paused off-screen via `IntersectionObserver`, rotation stopped under reduced motion | GPU use only while section is near viewport; 19 small button hit areas on the rings |
| ParticleRing | 480 spheres + autoRotate + 300 scattered | Heavy on low-end mobile |
| Bundle | Single chunk ~1.28 MB | Slow first paint |
| External images | Many third-party hosts | Broken images / privacy / latency |

---

## 10. Extension Guide

### Add a project
Edit the `projects` array in `src/components/Projects.tsx`. Required: `title, description, image, tags[], github, demo`; presentation fields: `art`, `sheetArt`, `seed`, `tone`, `placement`. `description` is rendered in the `sr-only` list; `image` is retained but not rendered (folders use generated art).

### Tune FolderCards scroll intro
Constants live at the top of `src/components/FolderCards.tsx` (`SCROLL_HEIGHT`, `SPREAD_TILT`, `SCENE_START_Y_RATIO`, `SCENE_START_SCALE`, `ITEM_START_SCALE`, `ITEM_REST_RATIO`, `ITEM_RISE_RATIO`, `SHELL_OPEN_ANGLE`, `SHELL_DROP_RATIO`, `RESPECT_REDUCED_MOTION`). Timeline segment times are the numeric positions on the `tl.fromTo(...)` calls. The empty overall folder's size relative to a project folder is `OVERALL_FOLDER_SCALE` in `src/components/Projects.tsx`; its art/label/meta are `shellProps` in `FolderCards.tsx` (passed `shellLabel` / `shellMeta` from `Projects.tsx`).

### Add a skill / tech icon
Edit `skills` or `techIcons` in `src/components/Skills.tsx`. Icons are plain `<img>` URLs rendered inside ring chips. Tool positions are derived automatically: `ringTools` spreads `techIcons.length` tools by `360 / count` degrees starting at `-90°` (top) and alternates inner/outer rings, with the last tool placed on the outer ring when the count is odd; ring radii are `ORBIT_RADII` (39% inner, 46% outer). For a much larger tool count, re-check chip sizes/spacing at 360px. Tune the globe via `<Globe dots speed size theme>` in `Skills.tsx` (currently `dots={2200} speed={0.3} size={0.035} theme="dark"`); camera, palettes, inlined theme lookup and off-screen/reduced-motion logic live in `src/components/ui/globe.tsx`. Orbit tracks and the caption live in `Skills.tsx`.

### Change About cards
Edit `ITEMS` in `src/components/About.tsx`; each item becomes one `DealCard`. Tune `CardDeal` props on the JSX.

### Tune hero animation
All constants are at the top of `src/components/hero-scrub.tsx` (see `Memory.md` §6). Poses are functions of layout so resize stays correct.

### Add a new section
1. Create `src/components/<Name>.tsx` exporting a default component with a `<section id="...">`.
2. Add it to `src/App.tsx`.
3. If it needs a nav link, add it to `Navbar.tsx`.
4. Update `Prd.md`, `Architecture.md`, `Design.md`, `Memory.md`.

### Change the contact endpoint
Edit the `fetch` URL / payload in `src/components/Contact.tsx` and update `VITE_ACCESS_KEY`.

---

## 11. Architectural Decisions & Constraints

| Decision | Rationale |
|----------|-----------|
| Vite (not Next.js) | Project was already Vite; user confirmed "create in vite" |
| No router | Single-page anchor navigation is sufficient |
| No `@/` alias | Not configured; relative imports keep config minimal |
| Sticky stage instead of `ScrollTrigger.pin` | Avoids pin-spacer layout side effects; same visual result |
| Hero PC = local frame sequence on canvas | Source asset was a JPG frame pack; no GLB model |
| CardDeal = custom rAF, no GSAP | Keeps About independent from GSAP; CSS-var driven children |
| Rollup override 4.70.2 | Rollup 4.71.1 broke Vite 5 build |
| Inline styles for glass bar | Renders even if Tailwind fails to scan the file |
| Purple `#5b21b6` hero/About accent | Matches existing portfolio purple theme |

---

## 12. Known Architectural Debt

1. **`npm run lint` is broken.**
   - `eslint.config.js` is a flat config that imports `typescript-eslint` (not installed) and uses `@eslint/js` + `globals` (present only transitively).
   - `package.json` script uses `--ext ts,tsx`, which flat config rejects on ESLint 8.
   - Fix options: install `typescript-eslint` and use ESLint 9 / flat-config flag, or revert to `.eslintrc` with `@typescript-eslint` 7.
2. **`typed.js` is an unused dependency.**
3. **`hero-scrub.tsx` is large (719 lines).** Candidate for splitting constants, frame loader, and pose math into helpers.
4. **No `.env.example`** for `VITE_ACCESS_KEY`.
5. **Framer Motion sections don't gate reduced motion** (Navbar, Projects, Contact; Skills now gates via `useReducedMotion`).
6. **Contact form has no loading/success/error UI.**
7. **External assets** (project images, tech icons, hero fallback) are not local.
8. **No tests or CI.**
9. **`ParticleRing.tsx`** has a leftover empty `<h1>`.
10. **`"use client"` directives** in `Hero.tsx` / `hero-scrub.tsx` are no-ops in Vite.
11. **Duplicate/stale naming:** component file is `hero-scrub.tsx` (kebab) while others are PascalCase; imports match, but keep consistent going forward.
12. **`TechIcon.tsx` is unused** after the Skills redesign; kept untouched for reference, safe to delete.
