# PRD — Nakul Kumar Portfolio

| Field | Value |
|-------|-------|
| Document | Product Requirements Document |
| Version | 1.0 |
| Last updated | 2026-12-23 |
| Owner | Nakul Kumar |
| Status | Living document |
| Live site | http://localhost:5173/ |

---

## 1. Product Overview

A single-page personal portfolio for **Nakul Kumar**, a Full Stack Web Developer.
The site showcases skills, projects, an "About" story, and a contact form, wrapped in a
dark, purple-accented, motion-heavy experience (scroll-scrubbed hero, animated card deal,
interactive glass project folders, dotted globe with moving tool rings).

**One-liner:** An interactive 3D portfolio that proves front-end craft through the
experience itself, not just through the copy.

---

## 2. Goals

| # | Goal | How it is measured |
|---|------|--------------------|
| G1 | Present Nakul as a capable Full Stack / React developer | Recruiter or client can understand role + stack in < 30s |
| G2 | Showcase real projects with links | Every project has working GitHub + live demo links |
| G3 | Make contact effortless | Contact form submits to Web3Forms and resets on success |
| G4 | Deliver a memorable, smooth visual experience | Hero scrub + About deal animation run at 60fps on desktop |
| G5 | Stay responsive and accessible | Usable on phones, keyboard navigable, reduced-motion respected |
| G6 | Keep the codebase simple enough to maintain solo | One section = one component, data at top of file, no global state |

## 3. Non-Goals

- No backend of our own (static SPA; contact goes through Web3Forms).
- No user accounts, authentication, CMS, or database.
- No blog, comments, or multi-page routing (single page + hash anchors).
- No e-commerce or payments.
- No server-side rendering / SEO framework migration (site is Vite SPA).

---

## 4. Target Audience

| Persona | Need | Primary sections |
|---------|------|------------------|
| Recruiter / hiring manager | Fast read of role, stack, projects, contact | Hero, About, Projects, Contact |
| Potential client | Proof of quality + easy way to reach out | Hero, Projects, Contact |
| Developer peer | Interesting implementation, source links | Hero, About, Projects |

---

## 5. Information Architecture

Single page, top to bottom:

```
Navbar (fixed)
  #home      -> Hero
  #about     -> About
  #projects  -> Projects
  #skills    -> Skills
  #contact   -> Contact
```

Render order in `src/App.tsx`:
`Navbar -> Hero -> About -> Projects -> Skills -> Contact`

> Note: Navbar link order is Home, About, Projects, Skills, Contact.
> Section render order is Hero, About, Projects, Skills, Contact (same order).

---

## 6. Functional Requirements

### 6.1 Global / Navigation

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-NAV-1 | Navbar is fixed to the top of the viewport | Must |
| FR-NAV-2 | Navbar is transparent at scrollY <= 50 and gains a dark blurred background after | Must |
| FR-NAV-3 | Desktop shows text links for Home, About, Projects, Skills, Contact | Must |
| FR-NAV-4 | Mobile (< 768px) shows a hamburger that opens an animated menu | Must |
| FR-NAV-5 | Clicking a mobile link closes the menu and jumps to the section anchor | Must |
| FR-NAV-6 | Brand shows the code icon + "Nakul Kumar" | Must |

### 6.2 Hero (`#home`)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-HERO-1 | Full-viewport hero with titles `NAKUL` (top) and `KUMAR` (bottom) | Must |
| FR-HERO-2 | PC card renders a 96-frame local image sequence (`/frames/ezgif-frame-001..096.jpg`) on a canvas | Must |
| FR-HERO-3 | If frames fail to load, fall back to a static Unsplash image | Must |
| FR-HERO-4 | Desktop (>= 768px): scroll drives a scrubbed GSAP timeline over 400vh of section height | Must |
| FR-HERO-5 | Timeline beats: headings split to a left stack, tagline fades in, card docks right; card flies to center at max 1100x720; everything returns to start | Must |
| FR-HERO-6 | Animation is fully reversible by scrolling up | Must |
| FR-HERO-7 | Frame index is scrubbed with scroll progress (forward to center, reverse on return) | Must |
| FR-HERO-8 | Pointer movement applies a subtle 3D tilt to the card | Should |
| FR-HERO-9 | Mobile (< 768px) shows a static stacked hero with no scroll choreography | Must |
| FR-HERO-10 | `prefers-reduced-motion` disables the scroll animation and shows a static hero | Must |
| FR-HERO-11 | Bottom glass info bar shows role, short pitch, "View Projects", "Get in touch", GitHub | Must |

### 6.3 About (`#about`)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-ABOUT-1 | Scroll-driven "card deal" section: four cards rise from the lower corners, curl, flatten into a 2-column grid | Must |
| FR-ABOUT-2 | Cards fill with the purple tint in flight and drain after landing | Must |
| FR-ABOUT-3 | A purple glow rises as cards land and follows the pointer through grid gaps | Must |
| FR-ABOUT-4 | Hero line fades/blurs out as the first card rises | Must |
| FR-ABOUT-5 | Phones (< 640px panel width) use one column and scroll the stack as cards land | Must |
| FR-ABOUT-6 | `prefers-reduced-motion` jumps to the landed state (no flight) | Must |
| FR-ABOUT-7 | Card content is screen-reader accessible via an `sr-only` list | Must |
| FR-ABOUT-8 | Section is anchored as `#about` | Must |

### 6.4 Projects (`#projects`)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-PROJ-0 | Open the Projects section with a 430vh sticky scroll sequence (`FolderCards`): gradient sweep, an empty "overall" glass folder (`Projects · 4 folders`) hinges open, the 4 real project folders rise out of it, the empty folder drops away, and the folders spread into the real grid and hold | Must |
| FR-PROJ-1 | Render 4 project folders from a local `projects` array | Must |
| FR-PROJ-2 | Each folder shows generated artwork, title, and file count; its files expose Live Demo, Source Code, and Stack | Must |
| FR-PROJ-3 | Hover/focus leans the glass front and lifts the files; click/Enter/Space opens the folder and fans its files | Must |
| FR-PROJ-4 | Open files expose "Live Demo" (demo URL) and "Source Code" (GitHub) links | Must |
| FR-PROJ-5 | The empty overall folder is 1.35× a project folder's width (clamped to available width); the 4-folder board fits inside `100svh` on desktop and mobile | Should |
| FR-PROJ-6 | Every folder uses the `···` key to open a frosted keyboard-driven menu with live demo / source actions | Should |
| FR-PROJ-7 | Folder width/columns/overall folder width reflow on viewport resize; project descriptions stay in an `sr-only` list | Must |
| FR-PROJ-8 | The real folder grid is non-interactive (`inert`) until the scroll sequence has settled (progress ≥ 0.8) | Should |

### 6.5 Skills (`#skills`)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-SKILL-1 | Center the dotted purple globe in a square stage up to 720px on desktop (+20% vs the previous 600px stage) and show only the orbiting ring system — no core-skills heading, percentages or progress bars | Must |
| FR-SKILL-2 | Place all 19 tools as icon chips on two continuously moving tilted elliptical rings centred on the globe: 8 tools on the inner ring (inside the dotted sphere) and 11 on the outer ring (wrapping around it), evenly spaced by arc length | Must |
| FR-SKILL-3 | Each ring wobbles gently around its tilt and carries a moving highlight arc; both tool chips and highlight arcs travel continuously around their ring (inner counter-clockwise, outer clockwise), while the globe rotates continuously on its own loop | Must |
| FR-SKILL-4 | Hover, keyboard focus or tap highlights the chip and shows its name in a live caption; while a tool is active the ring/tool motion pauses so it can be read, then resumes when cleared (leave, blur, outside click/tap, Escape) | Must |
| FR-SKILL-5 | Keep the two rings radially separated by at least 0.145 × stage width (≥45px at a 360px viewport) so chips on different rings never collide at any screen width down to 360px | Must |
| FR-SKILL-6 | The ring rAF loop and the globe's R3F loop both pause while off-screen; under `prefers-reduced-motion`, skip entrance motion, ring wobble, highlight/tool motion, globe rotation and chip hover scaling (static ring layout shown immediately) while hover/focus names still work | Must |

### 6.6 Contact (`#contact`)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-CONTACT-1 | Form fields: Name, Email, Message (all required) | Must |
| FR-CONTACT-2 | Submit posts JSON to `https://api.web3forms.com/submit` with `access_key` from `VITE_ACCESS_KEY` | Must |
| FR-CONTACT-3 | On success, reset the form | Must |
| FR-CONTACT-4 | Render the 3D particle ring beside the form | Must |
| FR-CONTACT-5 | Show user-visible success / error feedback | Should (not yet implemented) |

---

## 7. Non-Functional Requirements

### 7.1 Performance

- Only animate `transform` and `opacity` (no width/height animation).
- Scroll handlers must not trigger React re-renders.
- Hero frames preload in batches (20 initial, then 20 per ~80ms).
- Heavy 3D/scroll work must pause or degrade when off-screen / reduced motion.
- Production build must pass `tsc && vite build`.
- Current known budget pressure: single JS bundle ~1.28 MB (gzip ~381 kB); chunk warning is expected until code-splitting is added.

### 7.2 Responsiveness

- Breakpoints: `sm` 640px, `md` 768px, `lg` 1024px.
- Mobile-first Tailwind classes.
- No horizontal overflow on any section.

### 7.3 Accessibility

- Semantic landmarks (`section`, `nav`, headings, labels).
- All interactive elements reachable by keyboard and have visible focus styles where custom.
- Decorative visuals marked `aria-hidden`.
- `prefers-reduced-motion` respected in Hero, About, HeroInfoBar, Skills and Projects (GlassFolder CSS); `FolderCards` has a final-state reduced-motion branch enabled via `RESPECT_REDUCED_MOTION` (currently `false` per spec).
- Contact form uses `label htmlFor` and `required`.
- External links use `rel="noopener noreferrer"` (or `noreferrer`).

### 7.4 SEO

- `index.html` provides title, description, keywords, author, canonical URL, Open Graph and Twitter tags.
- `noscript` fallback content for bots.

### 7.5 Browser Support

- Modern evergreen browsers (Chrome, Edge, Firefox, Safari).
- Uses `svh`, CSS container query units (`cqw`), `color-mix()`, `clamp()`, `mask-image`, `:has()`.
  Older browsers may degrade; no polyfills planned.

### 7.6 Security & Privacy

- Secrets live only in `.env` (gitignored). Only `VITE_*` variables are exposed to the client.
- No user data stored; contact submissions go directly to Web3Forms.

---

## 8. Content & Data Requirements

| Content | Source | Location |
|---------|--------|----------|
| Hero titles | Hard-coded props | `src/components/Hero.tsx` |
| Hero frames | 96 local JPGs (1280x720, ~19.6 MB total) | `public/frames/` |
| Hero fallback image | Unsplash URL | `src/components/Hero.tsx` |
| About cards | Local `ITEMS` array | `src/components/About.tsx` |
| Projects | Local `projects` array (4 items) + GlassFolder engine + FolderCards scroll intro | `src/components/Projects.tsx`, `src/components/FolderCards.tsx`, `src/components/ui/glass-folder-cards.tsx` |
| Skills | Local `ORBIT_RINGS` config + `techIcons` (19 tools) | `src/components/Skills.tsx` |
| Tech icons | Local `techIcons` array (19 external URLs) | `src/components/Skills.tsx` |
| Contact access key | `VITE_ACCESS_KEY` | `.env` |
| Fonts | Host Grotesk via Google Fonts runtime inject | `src/components/About.tsx` |

> Content is currently edited in code. A CMS is out of scope.

---

## 9. Success Metrics

- Recruiter can identify role + stack from the first viewport.
- All project links resolve and open in a new tab.
- Contact form delivers to the configured inbox (Web3Forms dashboard).
- No console errors on load in production.
- Lighthouse: Performance >= 80, Accessibility >= 90 (target, not yet measured in CI).

---

## 10. Constraints & Assumptions

- Stack is **Vite + React + TypeScript + Tailwind** (not Next.js, despite earlier prompts).
- No `@/` path alias; use relative imports.
- No new libraries without explicit approval; GSAP and Framer Motion are already available.
- The hero PC visual is a **frame sequence on canvas**, not a Three.js model.
- The site is deployed as a static SPA (Netlify).

---

## 11. Out of Scope (Current Release)

- Backend, database, auth, CMS.
- Multi-language support.
- Analytics dashboard.
- Automated visual regression / E2E tests.

---

## 12. Open Questions / Risks

| Risk / Question | Impact | Mitigation |
|-----------------|--------|------------|
| External image/CDN URLs may break | Project/skill images missing | Move to local assets in a later phase |
| 19.6 MB of hero frames | Slow first load on mobile | Compress / reduce frame count / lazy load |
| `npm run lint` is currently broken | No static checks in CI | Fix flat-config + missing `typescript-eslint` |
| Contact form gives no visible feedback | Users may resubmit | Add loading/success/error states |
| Hero animation spec may change again | Rework of `hero-scrub.tsx` | Keep poses/constants isolated and documented |
| Single JS bundle > 1 MB | Slower initial load | Route/section code-splitting |

---

## 13. Change Log

| Date | Change |
|------|--------|
| 2026-12-22 | Hero scroll-scrub + About CardDeal sections implemented |
| 2026-12-23 | Project documentation set created (PRD, Architecture, Rules, Phases, Design, Memory) |
| 2026-12-23 | Projects scroll intro + Skills redesign: removed skill bars, centered 720px globe stage, added two continuously moving tilted SVG rings with 19 orbiting tools and flowing highlight arcs (pauses on active tool / off-screen / reduced motion) |
