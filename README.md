# Streamline — AI Data Automation Landing Page

Premium, responsive SaaS landing page built for the **Next-Gen AI Platform Speed Run** brief.
Vanilla JS, zero frameworks, zero UI/animation libraries.

## Live Demo
- Live URL: _add your deployment link here_
- Demo video: _add your screen-recording link here_

## Stack
- **HTML5** — semantic structure (`<main>`, `<header>`, `<section>`, `<article>`, `<nav>`, `<footer>`)
- **Vanilla CSS** — custom properties for design tokens, no Tailwind/Bootstrap dependency
- **Vanilla JS (ES5/ES6, no transpiler)** — chosen deliberately over a framework. React/Vue's
  reconciler works *against* the brief's "no global re-render" constraint; direct DOM text-node
  writes give a hard guarantee that a virtual-DOM diff cannot.

## Why vanilla JS over a framework
The brief's strictest scoring guardrail (15 pts) requires that changing currency or billing cycle
**never** triggers a parent/sibling re-render — verified via Chrome DevTools. A framework component
re-render model makes this guarantee fragile (memoization, key strategies, context propagation all
have to be defended). Direct, cached references to the exact text nodes that need updating remove
the entire class of failure. See `js/pricing-engine.js`.

## Feature 1 — Matrix-Driven Pricing & Performance-Isolated Currency Switcher
`js/pricing-engine.js`

- A single configuration matrix (`PRICING_MATRIX`) holds: per-tier base USD rate, per-cycle
  multiplier (annual = flat 0.8, i.e. 20% discount), and per-currency tariff/rate.
- `computePrice(tier, cycle, currency)` is a pure function — no hardcoded price ever appears in
  the HTML; markup only contains `data-field` placeholders, populated at runtime.
- On init, every card's target text nodes (`symbol`, `amount`, `period`, `sub`) are queried **once**
  and cached by reference in `cardTargets`. All subsequent updates write directly to
  `node.textContent` — no `innerHTML`, no node creation/removal, no class toggles on `.price-card`
  or `.pricing__grid`.
- Verified with a `MutationObserver` scoped to `#pricingGrid`: toggling currency + cycle produces
  only `childList` mutations on the three/four leaf text nodes per card — zero attribute or
  structural mutations on any ancestor.

## Feature 2 — Bento-to-Accordion Wrapper with State Persistence
`js/bento-accordion.js`

- Single shared `activeIndex` state variable, updated on desktop via `mouseenter`/`focusin` (hover
  is a context signal only — bento panels are always visible on desktop).
- `matchMedia('(max-width: 768px)')` with a `change` listener drives the breakpoint transition.
- **Context Lock**: when the breakpoint is crossed while a bento node is hovered/focused, that exact
  `activeIndex` is carried into `enterMobileMode()`, which opens the matching accordion panel
  immediately with a WAAPI height animation — no flash of closed state.
- All accordion open/close transitions use `Element.animate()` (Web Animations API) against the
  measured `scrollHeight`, at 350ms with `cubic-bezier(0.65,0,0.35,1)` — matching the brief's
  300–400ms structural-reflow easing band. No Framer Motion, Radix, Shadcn, or HeadlessUI.

## Motion timing (per spec)
| Type | Duration | Easing |
|---|---|---|
| Micro-interactions (hover/toggle) | 175ms | `cubic-bezier(0.16,1,0.3,1)` (ease-out) |
| Structural reflows (accordion, layout) | 350ms | `cubic-bezier(0.65,0,0.35,1)` (ease-in-out) |

Defined once as CSS custom properties (`--dur-micro`, `--dur-reflow`, `--ease-out`, `--ease-inout`)
in `css/styles.css` and reused by both CSS transitions and the WAAPI calls in JS.

## Entry loader / orchestration budget
`js/loader.js` + the `.loader` rules in `css/styles.css`. Pure CSS animation (signal-line draw +
fade) plus the hero's own signal-path draw-in are both scoped to fit inside the brief's hard
500ms total orchestration cap — verified by reading the actual computed animation/delay values,
not just eyeballing it. The loader overlay also has `pointer-events: none`, so the page underneath
is genuinely clickable and interactive before the loader visually finishes — confirmed by hit-testing
the header nav 50ms after navigation start. `prefers-reduced-motion` collapses every entrance and
transition to its end state instantly.

## Design system
- **Palette** (real brand tokens, supplied mid-build): Oceanic Noir `#172B36` (background),
  Nocturnal Expedition `#114C5A` (raised surfaces), Forsythia `#FFC801` (primary accent),
  Deep Saffron `#FF9932` (secondary accent), Arctic Powder `#F1F6F4` (primary text), Mystic Mint
  `#D9E8E2` (muted text). The light-vs-dark pairing was confirmed by recomputing the WCAG contrast
  ratios shown in the provided palette reference: each light swatch's labeled ratio matched its
  contrast against pure black text, and each dark swatch's labeled ratio matched its contrast
  against pure white text — confirming light-surface/dark-text and dark-surface/light-text as the
  intended pairing rule, which is what's implemented throughout.
- **Type**: Space Grotesk (display), Inter (body), JetBrains Mono (data/pricing/eyebrows) with a
  full system-font fallback chain, pending the brief's actual two specified typefaces.
- **Signature element**: the hero "signal path" SVG — a hand-built waveform that draws itself in on
  load, standing in for "raw data becoming a clean signal," instead of a generic gradient blob.

## Assets
SVG icons in `assets/svg/` are original, hand-built (no external icon library), applied via CSS
`mask` so they inherit `currentColor`/the accent token without extra markup.

## Browser support
Modern evergreen browsers. `Element.animate()` (WAAPI) and `matchMedia` `addEventListener` have a
`addListener` fallback for older Safari.

## Running locally
No build step. Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

## Deployment
Any static host works (Vercel, Netlify, GitHub Pages) since there's no build step — just deploy
the repository root.
