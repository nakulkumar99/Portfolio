# Rules — Nakul Kumar Portfolio

| Field | Value |
|-------|-------|
| Version | 1.0 |
| Last updated | 2026-12-23 |
| Applies to | Every change in this repository |
| Precedence | `AGENTS.md` -> this file -> `Architecture.md` / `Design.md` |

---

## 1. Golden Rules (Read First)

1. **Understand before editing.** Read the relevant file(s) and trace data/animation flow first.
2. **Change only what is needed.** No drive-by refactors, no renames, no dependency swaps.
3. **Keep it simple.** One section = one component. Data arrays at the top of the file. No global state.
4. **Preserve working features.** Hero scrub, About CardDeal, Projects glass folders, Skills, Contact must keep working.
5. **No new libraries** without explicit approval. Already available: React, GSAP, Framer Motion, Three/R3F/Drei, lucide-react, react-intersection-observer.
6. **Strict TypeScript.** No `any`, no `@ts-ignore` unless documented, no unused locals/params.
7. **Animate only `transform` and `opacity`.** Never animate `width`, `height`, `top`, `left`.
8. **No React state on scroll.** Use refs + CSS variables / GSAP / rAF.
9. **Respect `prefers-reduced-motion`** in every new animation.
10. **Verify before claiming done.** Run `npm run build` and inspect the diff.
11. **Update docs when behaviour, structure, or design changes** (`Prd.md`, `Architecture.md`, `Design.md`, `Memory.md`).

---

## 2. TypeScript & Code Style

- `strict` is on; `noUnusedLocals` and `noUnusedParameters` are on.
- Use explicit types for props, refs, and exported functions.
- Prefer `type` / `interface` over inline object shapes when reused.
- Use `import type { ... }` for type-only imports.
- No `any`. Use `unknown` + narrowing if truly needed.
- Avoid non-null assertions (`!`) unless the element is guaranteed by the component's own JSX; document if non-obvious.
- Use relative imports (`./ui/card-deal`, `./components/Hero`). There is no `@/` alias.
- Keep formatting consistent with the surrounding file (2 spaces, double or single quotes per file convention).
- Comments: explain *why*, not *what*. Keep section banners in large engine files (`hero-scrub.tsx`, `card-deal.tsx`).

---

## 3. React Conventions

- Function components only; default export for section components.
- Hooks at the top level only; no conditional hooks.
- Every `useEffect` that adds listeners, observers, rAF, or GSAP contexts **must clean up**.
- Use `gsap.context()` / `gsap.matchMedia()` and call `.revert()` on cleanup.
- Refs for DOM + animation state; React state only for UI state (menu open, form values, readiness flags).
- Do not create state that mirrors scroll progress.
- Keep section data (`projects`, `skills`, `techIcons`, `ITEMS`) as module-level constants.
- `key` must be stable (use names where possible, not array index for user-facing lists).
- Section anchors: `#home`, `#about`, `#projects`, `#skills`, `#contact`.

### Component file naming
- Section components: `PascalCase.tsx` (`Navbar.tsx`, `Hero.tsx`, `About.tsx`, `Projects.tsx`, `Skills.tsx`, `Contact.tsx`).
- UI/engine components: `src/components/ui/kebab-case.tsx` (`card-deal.tsx`) or existing `hero-scrub.tsx`.
- Do not rename existing files unless explicitly asked; imports depend on them.

---

## 4. Animation Rules

### All animations
- Only `transform` (`x`, `y`, `scale`, `rotate*`, `translate*`) and `opacity`.
- Add `will-change: transform` (or `will-change-transform`) only to elements that actually animate.
- Provide a static, usable state when `prefers-reduced-motion: reduce`.
- Animations must be reversible or idempotent; no one-way state traps.

### GSAP (Hero)
- Register plugins once at module scope: `gsap.registerPlugin(ScrollTrigger)`.
- Use `gsap.context` / `gsap.matchMedia` and revert on cleanup.
- Use function-based values (`() => ...`) for anything that depends on layout; set `invalidateOnRefresh: true`.
- Measure layout via `offsetLeft/offsetTop/offsetWidth/offsetHeight`; never measure from transformed rects.
- Keep all tweakable constants at the top of `hero-scrub.tsx`.
- Easing: `power2.inOut` (titles/scale/x), `power3.inOut` (card y), as already set.
- Mobile (< 768px): no scroll choreography, no pin; static stacked layout.
- Desktop ScrollTrigger: `start: "top top"`, `end: "bottom bottom"` (400vh section = `PIN_VH_MULTIPLE = 3`), `scrub: 0.8`.

### CardDeal (About)
- Engine is a single rAF loop with `IntersectionObserver` + `ResizeObserver` + pointer + scroll wake.
- Progress is exposed to children only through CSS vars `--p`, `--form`, `--pan`; never React state.
- Loop must sleep when off-screen or settled (`running = false`).
- Keep the phone breakpoint at `W < 640`, `SEG = 24` strips per card, and `prefers-reduced-motion` landed state.

### Framer Motion
- Use `useInView({ triggerOnce: true })` for scroll entrances.
- Keep durations 0.5–1.2s and delays predictable (`index * step`).
- Do not wrap the whole app in animation providers.
- When adding new Framer Motion animations, check reduced-motion and add `useReducedMotion` or CSS fallback if needed.

### CSS
- Tailwind transitions: 300–500ms for hover states.
- Custom keyframes (`rh-rise`) must include a `prefers-reduced-motion` variant.

---

## 5. Responsive & Layout Rules

- Mobile-first Tailwind classes.
- Breakpoints: `sm` 640, `md` 768, `lg` 1024.
- Hero choreography only at `>= 768px`; below that, static stacked hero.
- CardDeal switches to one column at panel width `< 640px`.
- Navbar switches to hamburger below `md` (768px).
- Never introduce horizontal scroll; test at 360px, 768px, 1024px, 1440px.
- Sections use `py-20` (or `py-16 sm:py-20`) and `container mx-auto px-6` for consistency unless intentionally different.

---

## 6. Accessibility Rules

- Use semantic elements (`nav`, `section`, `form`, `label`, `button`, `a`).
- Every form input needs a `label htmlFor` matching its `id`.
- Icon-only buttons need `aria-label`.
- Decorative visuals get `aria-hidden="true"` (or `aria-hidden`).
- Meaningful images get `alt`; decorative/fallback images get `alt=""`.
- Keep keyboard focus visible (`focus-visible:ring-*`).
- External links: `target="_blank"` + `rel="noopener noreferrer"` (or `noreferrer`).
- Maintain readable contrast on the dark background; avoid tiny low-contrast text.
- Provide a non-visual equivalent for visual-only content (e.g., CardDeal `sr-only` list).
- Respect reduced motion (see §4).

---

## 7. SEO & Content Rules

- Keep `index.html` meta tags (title, description, canonical, OG, Twitter) accurate.
- Update `noscript` fallback if the core pitch changes.
- Do not remove section anchors or nav links without updating both.
- Content lives in code arrays; keep copy plain and consistent in tone.
- Do not invent project links, metrics, or claims.

---

## 8. Security & Environment Rules

- Never commit `.env` or real keys. `.env` is gitignored.
- Only `VITE_*` variables are exposed to the browser; never put server secrets in them.
- Keep `VITE_ACCESS_KEY` in `.env` locally and in the host's environment settings.
- Do not add `dangerouslySetInnerHTML` with untrusted content.
- Contact form posts only to the configured Web3Forms endpoint.

---

## 9. Performance Rules

- Prefer CSS transforms/opacity over layout-triggering properties.
- Do not add scroll listeners that call `setState`.
- Use `IntersectionObserver` / `ResizeObserver` instead of polling.
- Preload frames in batches; keep the fallback image path intact.
- Keep 3D scenes scoped to their sections; do not mount extra canvases unnecessarily.
- Avoid adding large dependencies or unoptimized assets.
- If a bundle grows, consider `React.lazy` / dynamic import for heavy sections (not yet configured).

---

## 10. Dependency Rules

- Do not install a package unless the task explicitly requires it and no existing tool covers it.
- Current approved animation/3D stack: `gsap`, `framer-motion`, `three`, `@react-three/fiber`, `@react-three/drei`.
- `typed.js` is currently unused — do not build on it without a decision.
- Keep `package.json` override `rollup: 4.70.2` until the Vite/Rollup issue is resolved.

---

## 11. Git & Workflow Rules

- Work on `main` only if that is the current workflow; do not force-push.
- Keep commits focused; describe the "why".
- Never discard uncommitted user work; inspect `git status` / `git diff` before overwriting.
- Do not commit generated output (`dist/`, `node_modules/`).
- Do not commit `.env`.

---

## 12. Verification & Definition of Done

A change is done only when:

- [ ] `npm run build` passes (`tsc && vite build`) with no new errors.
- [ ] No new TypeScript errors or unused locals/params.
- [ ] Behaviour verified at desktop (>= 1024px), tablet (768px), and mobile (360–390px) widths.
- [ ] `prefers-reduced-motion` path still works for touched animations.
- [ ] Keyboard/focus and labels still correct for touched UI.
- [ ] `git diff` reviewed; no unrelated changes.
- [ ] Relevant docs updated (`Prd.md`, `Architecture.md`, `Design.md`, `Memory.md`).
- [ ] No new dependencies (or approved).
- [ ] No console errors introduced.

> `npm run lint` is currently broken (see `Architecture.md` §12). Do not claim lint passed.
> Fixing the lint setup is a planned task in `Phases.md`.

---

## 13. Do Not

- Do not animate `width` / `height` / layout properties.
- Do not store scroll progress in React state.
- Do not leave `setInterval`/`requestAnimationFrame`/listeners/observers without cleanup.
- Do not remove the hero fallback image or frame-failure handling.
- Do not remove `aria-hidden` / `sr-only` accessibility layers.
- Do not hard-code secrets.
- Do not migrate the project to Next.js or another framework.
- Do not add `@/` imports without configuring the alias in both Vite and TS.
- Do not delete `AGENTS.md` or these docs.
- Do not rewrite large files wholesale when a targeted patch is enough.

---

## 14. Documentation Update Protocol

When you change something, update:

| Change type | Files to update |
|-------------|-----------------|
| New/removed feature or requirement | `Prd.md`, `Phases.md`, `Memory.md` |
| New file, dependency, data flow, or engine change | `Architecture.md`, `Memory.md` |
| New rule or convention | `Rules.md` |
| Visual tokens, motion, layout, components | `Design.md` |
| Any completed task / decision / known issue | `Memory.md`, `Phases.md` |
