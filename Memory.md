# Memory — Nakul Kumar Portfolio

| Field | Value |
|-------|-------|
| Version | 1.0 |
| Last updated | 2026-12-23 |
| Purpose | Persistent project memory: state, decisions, constants, issues, next steps |
| Update rule | Append significant changes here after every task |

---

## 1. Snapshot

| Item | Value |
|------|-------|
| Project | Nakul Kumar — personal portfolio |
| Owner | Nakul Kumar |
| Live URL | http://localhost:5173/ |
| Repo root | `D:\Personal Files\Projects\Portfolio\Nakul_portfolio` |
| Branch | `main` |
| Stack | Vite 5.4.21 + React 18.3.1 + TypeScript 5.9.3 + Tailwind 3.4.19 |
| Animation | GSAP 3.15.1 (hero), Framer Motion 11.18.2, custom rAF (About) |
| 3D | three 0.161.0, @react-three/fiber 8.18.0, @react-three/drei 9.122.0 |
| Forms | Web3Forms API + `VITE_ACCESS_KEY` |
| Package manager | npm |
| OS | Windows |

---

## 2. Current Status

| Area | State |
|------|-------|
| Build (`npm run build`) | **PASS** — last run 2026-12-23 after Skills orbit redesign (19 tools on the globe's orbit rings) |
| Lint (`npm run lint`) | **FAIL** — config/deps mismatch (see §8) |
| Tests | None configured |
| Hero scroll-scrub | Working (3-beat: split left -> dock right -> center -> return) |
| About CardDeal | Working (purple themed, 4 cards) |
| Projects | Working — `FolderCards` 430vh scroll reveal: empty "Projects · 4 folders" glass folder opens, 4 real GlassFolders rise out and spread into the responsive grid (`···` menu on every folder, inert until settled) |
| Skills | Working — 12 skill bars beside a large dotted purple R3F globe (`ui/globe.tsx`) with all 19 tools as hover/focus/tap chips on two circular orbit rings (DOM tracks in `Skills.tsx`); active tool name shows in an `aria-live` caption; globe pauses off-screen and stops under reduced motion |
| Contact | Working (pre-existing) |
| Docs | This six-file set created 2026-12-23 |

**Current page order:** Navbar -> Hero (#home) -> About (#about) -> Projects (#projects) -> Skills (#skills) -> Contact (#contact).

---

## 3. Timeline / Change Log

| Date | What happened |
|------|---------------|
| Earlier commits | Base portfolio (Vite + React + TS + Tailwind), Navbar, Projects, Skills, Contact, ParticleRing |
| 2026-12-22 | Installed `gsap@3.15.1`; copied 96 frames to `public/frames/`; built `hero-scrub.tsx` with GSAP ScrollTrigger + canvas frame scrub + fallback; `Hero.tsx` wired to local frames |
| 2026-12-22 | Fixed Vite 5 build by pinning Rollup `4.70.2` override; updated package ranges |
| 2026-12-22 | Rewrote Hero for visibility (explicit card background, z-index layering, text color) |
| 2026-12-22 | Replaced About with `CardDeal` (`src/components/ui/card-deal.tsx`); themed purple; added Host Grotesk + Rise |
| 2026-12-22 | `npm run build` verified after About rewrite |
| 2026-12-23 | Created `Prd.md`, `Architecture.md`, `Rules.md`, `Phases.md`, `Design.md`, `Memory.md` |
| 2026-12-23 | Replaced Projects flip cards with `GlassFolder` (`src/components/ui/glass-folder-cards.tsx`); mapped 4 projects to folders; added responsive width hook; build verified |
| 2026-12-23 | Projects: removed `+` key, all folders use `···` menu (open folder / live demo / source); filtered `Untitled` sheets |
| 2026-12-23 | Added `FolderCards.tsx` (450vh GSAP ScrollTrigger intro) as the Projects opener; `#projects` moved to wrapper; build verified |
| 2026-12-23 | Rewrote `FolderCards` to animate the real 4-folder glass grid (empty two-layer "Projects" overall folder opens → folders rise out → shell drops/fades → grid spreads); added `useFolderLayout` (columns/folder width/overall width ×1.35); fixed stack re-centring on mid-sequence resize; build + headless Chrome verified at 1440×900, 1366×768, 800×480, 375×667 |
| 2026-12-23 | Trimmed 20vh from the top of the Projects scroll sequence: `SCROLL_HEIGHT` 450vh → 430vh and `SCENE_START_Y_RATIO` 0.8 → 0.6 (folder peeks at the bottom at progress 0 instead of an empty dark screen) |
| 2026-12-23 | Replaced `Skills.tsx` with a minimal UI merging all 12 skill bars + 19 tech tiles and a dotted purple globe (`ui/globe.tsx`, adapted from the 21st.dev prompt with inlined scene/theme/reduced-motion handling); globe pauses off-screen; build + headless Chrome verified at 1440×900 and 375×667 |
| 2026-12-23 | Skills corrected per user: tools now sit on the globe's two circular orbit rings (no toolbox grid), globe stage enlarged to 600px at 1440 (`sphere ≈ 447px`), all 19 tools spread evenly at `-90° + (360/19)° × i` alternating inner (39%) / outer (46%) rings; hover/focus/tap scales the chip, lights it purple and shows its name in a caption; 3D torus rings removed from `globe.tsx` (replaced by interactive DOM tracks); R3F measurement bug fixed by keeping entrance transforms off canvas ancestors; build + headless Chrome verified at 1440×900, 1280×720, 768×1024, 375×667, 360×640 |
| 2026-12-22 (paused) | User requested a new hero choreography (2 divs, `end: "+=200%"`, diagonal curve to bottom-right); user said **stop** before implementation |

---

## 4. Key Decisions

| # | Decision | Why | Status |
|---|----------|-----|--------|
| D1 | Stay on Vite (do not port to Next.js) | Project already Vite; user said "create in vite" | Active |
| D2 | No `@/` path alias | Not configured; relative imports keep setup minimal | Active |
| D3 | Hero PC visual = local 96-frame JPG sequence on canvas (not Three.js model) | Source asset was a frame pack | Active |
| D4 | Hero uses tall section + sticky stage, not `ScrollTrigger.pin` | Avoids pin-spacer layout side effects; reversible | Active |
| D5 | CardDeal uses custom rAF + CSS vars, no GSAP | Keeps About independent; children react via `--p/--form/--pan` | Active |
| D6 | About tint `#5b21b6` + dark `#0a0a0a` bloom | Match existing purple portfolio theme | Active |
| D7 | Keep Rollup override `4.70.2` | Rollup 4.71.1 broke Vite 5 build | Active |
| D8 | HeroInfoBar glass uses inline styles | Renders even if Tailwind does not scan the file | Active |
| D9 | `"use client"` kept in Hero/hero-scrub (no-op in Vite) | Harmless; left from Next-style snippets | Could remove |
| D10 | Original About "Overview." copy + role cards replaced by CardDeal cards | User asked to edit About to the CardDeal prompt | Active — confirm if copy should return |
| D11 | Empty overall folder = two decorative `GlassFolder` halves (`verdant`, seed 5, light) with the real grid layered between them; scoped via `.fc-shell-back` / `.fc-shell-front` CSS | Lets real folders visually sit inside and rise out of the glass folder without touching `GlassFolder` internals |
| D12 | Overall folder width = `round(folderWidth × OVERALL_FOLDER_SCALE)` (`1.35`, capped to available width) | User asked for an "overall folder size"; keeps it proportional on every viewport |
| D13 | `FolderCards` animates the real grid directly (no pink demo, no duplicated cards); grid `inert` until progress ≥ 0.8 | Single source of truth for the 4 project folders |
| D14 | Skills redesign keeps all original `skills` (12) and `techIcons` (19) data, adds a self-contained dotted globe (`src/components/ui/globe.tsx`), and renders the 19 tools as chips on two DOM orbit tracks in `Skills.tsx` instead of a separate toolbox grid | User supplied a 21st.dev Globe using missing `@/components/ui/globe-utils/*` + shadcn tokens; scene wrapper and purple palette hook are inlined, relative imports only, no new deps. User then asked to enlarge the globe and put hoverable tools on its rings: 3D torus meshes were dropped so tools can sit on the rings as accessible DOM buttons | Active |

---

## 5. File Map (Quick Reference)

| File | Role | Used by |
|------|------|---------|
| `src/main.tsx` | Root + StrictMode | Vite |
| `src/App.tsx` | Section composition | main |
| `src/index.css` | Tailwind directives + `.perspective` + `.fc-shell-back` / `.fc-shell-front` layer rules | main |
| `src/components/Navbar.tsx` | Fixed nav + mobile menu | App |
| `src/components/Hero.tsx` | Hero config + HeroInfoBar child | App |
| `src/components/hero-scrub.tsx` | GSAP hero engine (719 lines) | Hero |
| `src/components/HeroInfoBar.tsx` | Glass info/CTA bar | Hero |
| `src/components/About.tsx` | CardDeal usage + bloom layers | App |
| `src/components/ui/card-deal.tsx` | rAF card-deal engine | About |
| `src/components/Projects.tsx` | `#projects` wrapper: project data, `computeFolderLayout`/`useFolderLayout`, real 4-folder grid passed to `FolderCards`, `sr-only` descriptions | App |
| `src/components/FolderCards.tsx` | 430vh GSAP ScrollTrigger reveal: empty overall glass folder (2 layers) + real folder grid stack → spread, footer, inert gating | Projects |
| `src/components/ui/glass-folder-cards.tsx` | Self-contained GlassFolder engine (generated art, glass, files, menu) | Projects |
| `src/components/Skills.tsx` | Skills/tech data + minimal Skills UI (header, 12 bars, square orbit stage with Globe + 2 DOM ring tracks + 19 tool buttons, `activeTool` state, `aria-live` caption; in-view stagger, reduced-motion gating) | App |
| `src/components/ui/globe.tsx` | Self-contained R3F dotted purple globe (points + inner depth sphere only; inlined Canvas/theme/palette, `matchMedia` reduced-motion stop, IntersectionObserver `frameloop` pause; orbit rings live in `Skills.tsx`) | Skills |
| `src/components/TechIcon.tsx` | Legacy diamond tech icon (no longer imported) | — |
| `src/components/Contact.tsx` | Form + Web3Forms | App |
| `src/components/ParticleRing.tsx` | R3F particle ring | Contact |
| `src/components/utils.ts` | Point generators | ParticleRing |
| `public/frames/` | 96 hero JPGs (1280x720, ~19.6 MB) | hero-scrub |
| `.env` | `VITE_ACCESS_KEY` (gitignored) | Contact |

Unused / stale:
- `typed.js` dependency (not imported anywhere).
- Commented-out old info bar block in `Hero.tsx`.
- Empty `<h1>` in `ParticleRing.tsx`.
- `Projects.tsx` flip-card imports are gone; `framer-motion`, `react-intersection-observer`, and `lucide-react` are no longer imported by Projects (still used by other sections).
- `src/components/TechIcon.tsx` — no longer imported after the Skills redesign; kept untouched, safe to delete.

---

## 6. Tweakable Constants

### 6.1 `src/components/hero-scrub.tsx`

| Constant | Value | Meaning |
|----------|-------|---------|
| `PIN_VH_MULTIPLE` | `3` | Section height = 400vh |
| `SCRUB` | `0.8` | ScrollTrigger scrub |
| `ENTRY_DELAY` | `0.2` | Entry timeline delay |
| `CARD_VH` / `CARD_VW` | `55` / `94` | Base card size (svh / vw) |
| `CARD_START_SCALE_DESKTOP` | `0.6` | Card start scale desktop |
| `CARD_START_SCALE_MOBILE` | `0.82` | Card scale mobile |
| `DOCK_MAX_W` / `DOCK_MAX_H` | `820` / `540` | Right-dock max size |
| `DOCK_VW` | `0.55` | Dock max width share |
| `END_RIGHT_GAP_VW` | `0.03` | Right gap |
| `END_BOTTOM_GAP_VH` | `0.12` | Bottom gap (clears info bar) |
| `CARD_MAX_W` / `CARD_MAX_H` | `1100` / `720` | Center max size |
| `FIT_VW` / `FIT_VH` | `0.92` / `0.85` | Viewport fit factors |
| `TITLE_END_SCALE` | `0.55` | Headings scale at left |
| `TITLE_LEFT_GAP_VW` | `0.04` | Left gap for headings |
| `TITLE_STACK_GAP_VH` | `0.015` | Heading stack gap |
| `TAGLINE_GAP_PX` | `20` | Gap below KUMAR |
| `SEG` | `{ splitEnd: .26, centerStart: .34, centerEnd: .6, returnStart: .68, returnEnd: .94 }` | Timeline beats |
| `TITLE_SPLIT_END` | `0.22` | Heading split end |
| `TAGLINE_IN` | `[0.1, 0.26]` | Tagline in window |
| `LEFT_FADE_OUT` | `[0.34, 0.48]` | Left fade-out window |
| `TITLES_FADE_IN_DUR` | `0.12` | Titles fade-in duration |
| `FRAME_START` | `0.05` | Frame scrub start |
| `EASE_SCALE` / `EASE_X` | `power2.inOut` | Card scale/x ease |
| `EASE_Y` | `power3.inOut` | Card y ease |
| `EASE_TITLES` | `power2.inOut` | Titles ease |
| `DESKTOP_QUERY` | `(min-width: 768px)` | Desktop match |
| `MOBILE_QUERY` | `(max-width: 767px)` | Mobile match |

### 6.2 `CardDeal` props (`About.tsx` currently passes tint/tintInk/curl)

| Prop | Default | About value |
|------|---------|-------------|
| `columns` | `2` | default |
| `aspect` | `0.6` | default |
| `radius` | `24` | default |
| `length` | `3.6` | default |
| `tint` | `#0a45ff` | `#5b21b6` |
| `tintInk` | `#ffffff` | `#ffffff` |
| `curl` | `100` | `100` |
| `headroom` / `footroom` | `0.16` / `0.12` | default |
| Phone breakpoint | panel `W < 640` | fixed in engine |
| `SEG` | `24` strips | fixed in engine |

### 6.3 FolderCards + Projects layout

| Constant | Value | Where | Meaning |
|----------|-------|-------|---------|
| `SCROLL_HEIGHT` | `430vh` | `FolderCards.tsx` | Scroll track height |
| `SPREAD_TILT` | `8` | `FolderCards.tsx` | Max tilt (deg) while spreading |
| `SCENE_START_Y_RATIO` | `0.6` | `FolderCards.tsx` | Scene start offset × innerHeight (0.8 minus 20vh) |
| `SCENE_START_SCALE` | `0.55` | `FolderCards.tsx` | Scene start scale |
| `ITEM_START_SCALE` | `0.6` | `FolderCards.tsx` | Stacked project folder scale |
| `ITEM_REST_RATIO` | `0.12` | `FolderCards.tsx` | Stack rest offset × item width |
| `ITEM_RISE_RATIO` | `0.55` | `FolderCards.tsx` | Stack rise × item width |
| `SHELL_OPEN_ANGLE` | `-34` | `FolderCards.tsx` | Empty folder front `rotateX` (deg) |
| `SHELL_DROP_RATIO` | `0.35` | `FolderCards.tsx` | Empty folder drop × innerHeight |
| `SHELL_ROOT_HEIGHT_RATIO` | `326 / 340` | `FolderCards.tsx` | GlassFolder root height / width |
| `SHELL_VISIBLE_CENTER_RATIO` | `190 / 340` | `FolderCards.tsx` | Visible folder centre from root top / width |
| `RESPECT_REDUCED_MOTION` | `false` | `FolderCards.tsx` | Final-state branch for reduced motion |
| `OVERALL_FOLDER_SCALE` | `1.35` | `Projects.tsx` | Empty folder width / project folder width |
| `FOLDER_HEIGHT_RATIO` | `0.96` | `Projects.tsx` | GlassFolder height / width (layout estimate) |
| Timeline beats | hint 0–.05; gradient 0–.30; scene 0–.22; shell opens .22–.38; items rise .28–.46; shell drops/fades .46–.64; spread .48–.80; tilt peak .64; footer .72–.80; hold .80–1; interactivity ≥ .80 | `FolderCards.tsx` | Master timeline (total duration 1) |
| Columns | 3 if `vw ≥ 1280`; 4 if `vh < 520 && vw ≥ 560`; else 2 | `Projects.tsx` | Responsive grid |
| Reference sizes | 1440×900 → folders 328, overall 443, grid 1180×669; 375×667 → folders 155, overall 209, grid 327×321 | measured | Headless Chrome checks |

### 6.4 Other

| Item | Value | Where |
|------|-------|-------|
| Contact endpoint | `https://api.web3forms.com/submit` | `Contact.tsx` |
| Contact env | `VITE_ACCESS_KEY` | `.env` |
| Hero frames | 96, 1280x720 | `public/frames/` |
| Hero fallback | Unsplash `photo-1518770660439-4636190af475` | `Hero.tsx` |
| About font | Host Grotesk (Google Fonts) | `About.tsx` |
| Navbar scrolled threshold | 50px | `Navbar.tsx` |
| Skills globe props | `dots={2200}`, `speed={0.3}`, `size={0.035}`, `theme="dark"` | `Skills.tsx` → `ui/globe.tsx` |
| Globe rotation rate | `delta * 0.25 * speed` on `rotation.y` (skipped under reduced motion) | `ui/globe.tsx` |
| Globe geometry | Point sphere radius 2, inner depth sphere 1.97 (opacity 0.06), group tilt `[0.4, 0, 0.15]`; no torus meshes (orbit rings are DOM) | `ui/globe.tsx` |
| Globe camera / DPR | position `[0, 0, 7]`, fov 42, `dpr={[1, 2]}` | `ui/globe.tsx` |
| Globe palettes | dark `#a78bfa` / `#818cf8`; light `#7c3aed` / `#4f46e5` (`auto` follows `prefers-color-scheme`) | `ui/globe.tsx` |
| Globe off-screen pause | `IntersectionObserver` `rootMargin: "180px"` → `frameloop` `"always"` / `"never"` | `ui/globe.tsx` |
| Skills in-view threshold | `0.15`, `triggerOnce: true` | `Skills.tsx` |
| Skills layout | single column below `lg`; `lg:grid-cols-12`, `lg:gap-8`, bars `lg:col-span-5` (~441px at 1440), orbit stage `lg:col-span-7` (600px max) | `Skills.tsx` |
| Skills orbit stage | square, `max-w-[520px] lg:max-w-[600px]`; 600×600 at 1440×900 and 1280×720 (canvas 600×600, sphere ≈ 447px), 520 at 768×1024, 327 at 375×667, 312 at 360×640 | `Skills.tsx` |
| Orbit rings | `ORBIT_RADII = { inner: 39, outer: 46 }` (% of stage width/height); tracks are `2 × radius%` `rounded-full border border-purple-200/[0.14]` circles | `Skills.tsx` |
| Ring tool placement | `angle = -90° + (360 / 19) × index`; odd index or last index → outer ring (10 chips, incl. GitHub), other even indices → inner ring (9 chips); `left/top` % with `-translate-x-1/2 -translate-y-1/2` | `Skills.tsx` (`ringTools`) |
| Ring chip sizing | buttons `h-10 w-10` (40px) → `sm:h-11 sm:w-11` (44px) → `lg:h-12 lg:w-12` (48px); icon 55% of chip; `bg-[#0f0d16]/90`, `border-white/[0.12]`; active `scale-110`, `purple-300/60` border, `#1a1526/95` fill, purple glow | `Skills.tsx` |
| Ring chip spacing | adjacent tools are 18.95° apart; same-ring neighbours only occur on the outer ring (Git / GitHub): min center distance ≈ 90.9px at 600 stage (48px chips), ≈ 78.8px at 520 (44px), ≈ 49.5px at 327 / 47.2px at 312 (40px) — no overlaps even with the 1.1 active scale | computed / verified |
| Ring chip interactions | `activeTool` state; pointer enter/leave (ignores `pointerType === 'touch'`), focus/blur, click select; Escape clears + blurs; document `pointerdown` outside `[data-orbit-tool]` clears; caption `aria-live="polite"` pill or "Hover or tap a tool on the orbit" | `Skills.tsx` |
| Overall folder art | `art="verdant"`, `seed=5`, `tone="light"`, label `Projects`, meta `4 folders`, no files, no key | `Projects.tsx` → `FolderCards.tsx` `shellProps` |

---

## 7. Commands

```bash
npm install        # install deps
npm run dev        # Vite dev server
npm run build      # tsc && vite build
npm run preview    # preview production build
npm run lint       # currently broken — see §8
```

---

## 8. Known Issues & Tech Debt

| # | Issue | Severity | Notes / Next step |
|---|-------|----------|-------------------|
| 1 | `npm run lint` fails | High | Flat config imports `typescript-eslint` (missing); script uses `--ext` (flat config rejects on ESLint 8). Fix in Phase 5.1 |
| 2 | `typed.js` unused | Low | Remove dependency (Phase 5.3) |
| 3 | No `.env.example` | Medium | Add `VITE_ACCESS_KEY=` sample (Phase 5.2) |
| 4 | Contact form only logs to console | Medium | Add loading/success/error UI (Phase 5.4) |
| 5 | Hero frames 19.6 MB | Medium | Compress/convert/reduce (Phase 7.1) |
| 6 | External image hosts | Medium | Localize assets (Phase 7.2) |
| 7 | Bundle ~1.24 MB single chunk | Medium | Code-split heavy sections (Phase 7.3) |
| 8 | Framer Motion sections don't gate reduced motion | Medium | Navbar/Contact still gap (Skills now gated); Phase 8 |
| 9 | New hero 2-div spec not implemented | Info | Deferred; user paused. Confirm before changing hero |
| 10 | About original copy removed | Info | Confirm if "Overview." text should be restored |
| 11 | Empty `<h1>` in ParticleRing | Low | Remove (Phase 5.5) |
| 12 | Commented-out old bar in Hero.tsx | Low | Remove (Phase 5.7) |
| 13 | `"use client"` no-ops in Vite | Low | Optional cleanup |
| 14 | No tests / CI | Low | Phase 9 |
| 15 | No `@/` alias | Info | Use relative imports |
| 16 | `ParticleRing` references `THREE.Group` without explicit import | Info | Works via global types; build passes |
| 17 | `GlassFolder` injects `GF_CSS` once per instance (6 copies: 4 folders + 2 shell halves) | Low | Hoist to one `<style>` in `index.css` or a shared component |
| 18 | `FolderCards` `RESPECT_REDUCED_MOTION = false` (per earlier spec); shell/stack scrub still runs for reduced-motion users | Low | Flip flag or gate via `gsap.matchMedia()` when product decides |
| 19 | `FolderCards` embeds two decorative `GlassFolder` instances (shell) whose CSS relies on `.fc-shell-*` overrides in `index.css` | Info | Keep override list in sync if `GlassFolder` markup changes |
| 20 | `TechIcon.tsx` is unused after the Skills redesign | Low | Delete or reuse; kept untouched for reference |
| 21 | `Globe` `light` / `auto` palettes are implemented but Skills always passes `theme="dark"` | Info | Use `theme="auto"` if a light section is ever added |

---

## 9. Open Tasks / Next Actions

1. Decide whether to resume the deferred hero 2-div spec (Phase 6).
2. Fix lint setup (Phase 5.1) — install `typescript-eslint` and align ESLint script/config.
3. Add `.env.example` (Phase 5.2).
4. Add contact form status UI (Phase 5.4).
5. Remove unused `typed.js` (Phase 5.3).
6. Optimize hero frames + localize external images (Phase 7).
7. Audit reduced motion + accessibility (Phase 8).

---

## 10. Environment Notes

- `.env` is gitignored and contains `VITE_ACCESS_KEY` (do not print or commit its value).
- `AGENTS.md` is untracked in git (present at repo root).
- `dist/` and `node_modules/` are ignored.
- All current changes are uncommitted on `main` (see `git status`).
- Shell is PowerShell on Windows; workspace path contains spaces — quote paths.

---

## 11. Update Protocol

After any task, update this file with:
1. A row in **§3 Timeline** (date + what changed).
2. Any new decision in **§4 Key Decisions**.
3. Changed constants in **§6**.
4. New/resolved issues in **§8**.
5. Next actions in **§9**.

Keep entries short and factual. Do not record secrets.

---

## 12. Glossary

| Term | Meaning |
|------|---------|
| Hero scrub | GSAP ScrollTrigger-driven hero animation tied to scroll position |
| Frame scrub | Mapping scroll progress to one of 96 PC frames drawn on canvas |
| Dock / Center / Return | Hero timeline beats: card right, card center max, card back to start |
| CardDeal | About section engine that deals cards in on scroll |
| `--p` | CardDeal scroll progress (0–1) |
| `--form` | CardDeal landed ratio (0–1) |
| `--pan` | Phone stack scroll offset in px |
| Strip | One of 24 vertical slices used to fake card curl |
| Sticky stage | `position: sticky` viewport container that acts as the pin |
