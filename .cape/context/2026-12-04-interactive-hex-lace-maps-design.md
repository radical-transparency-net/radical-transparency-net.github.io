# Interactive 60° Hex-Lace Pattern Maps Design Specification

**Date:** 2026-12-04  
**Status:** Proposed  
**Summary:** Architectural design for translating the 60-degree hex-lace cartography system into native interactive, mobile-responsive React/SVG maps for RT-P01–RT-P09, the Master Map, and Profile Subjects.

---

## 1. Purpose, Context & Success Criteria

### Upstream & Portal Context
- **Visual Grammar Source:** [`radical-transparency-net/visuals-branding-design` (`feat/diagramming`)](https://github.com/radical-transparency-net/visuals-branding-design/tree/feat/diagramming) defines the declarative 5-layer 60-degree *tullegrond* hex-lace cartography system (`cartography/DESIGN.md`, `tokens.json`, `icons.json`, `render_map.py`, and `maps/rt-p01`–`rt-p09.map.yaml`).
- **Current Portal State:** `PatternsPage` (`#/patterns`), `PatternDetailPage` (`#/patterns/:id` covering `rt-p01` through `rt-p10`), `OverviewNarrativeSection` (`#/`), and `PatternDiagramViewer` currently render 11 legacy Inkscape SVGs under `public/assets/patterns/` (`rt-patterns-overview.svg`, `rt-patterns-profile-subjects.svg`, and `rt-p01`–`rt-p09`) via `<img src>`. Because `<img>` isolates SVG DOM subtrees, internal nodes, zones, and `rel=` transit edges cannot respond to hover, focus, or click navigation.
- **Architectural Choice:** **Approach A — Native React/TypeScript Hex-Lace Renderer Driven by Declarative Map Specs**, directly realizing the downstream TypeScript viewer contract documented in `cartography/DESIGN.md` (`tokens.json` + `icons.json`), with direct-click navigation across all valid map targets and dynamic-width responsive rendering for mobile and desktop viewports.

### Success Criteria
1. All 11 graphical diagrams (`rt-patterns-overview`, `rt-patterns-profile-subjects`, and `rt-p01`–`rt-p09`) render in the 5-layer 60-degree hex-lace grammar, while `RT-P10` (*Detached Local Storage*) preserves its non-HTTP filesystem boundary (`textDiagram` code block on its detail page, plus a dashed client-side node in the Master Map).
2. Clicking any interactive station, `rel=` transit edge, or standard node routes directly to its target (in-app `HashRouter` navigation for `#/patterns/:id`, or `target="_blank" rel="noopener noreferrer"` for external IANA, IETF RFC, W3C, Schema.org, Sitemaps.org, OAI ResourceSync, and FAIR Signposting specifications).
3. Maps remain legible and reliably tappable across narrow phone screens (`360px`–`430px`), tablets (`768px`), and desktop (`1440px`) without crushing typography or colliding with touch scrolling.
4. Static `.svg` assets in `public/assets/patterns/` remain synchronized with the TypeScript cartography specs so asset checks (`tests/assets.test.mjs`, `tests/patterns.test.mjs`) and direct SVG consumers stay consistent.
5. `npm test` and `npm run verify` (`npm run cape:index && tsc -b && vite build`) pass with zero errors.

---

## 2. Architecture & Module Boundaries

To preserve the repository's strict separation between content, deterministic geometry, and React UI components, the subsystem is partitioned into three layers:

### 2.1 Canonical Tokens & Pure Geometry Engine (`src/cartography/`, zero React imports)
- `src/cartography/tokens.ts`: Canonical visual tokens matching `visuals-branding-design/cartography/tokens.json` (`grid`, `surfaces.light`, `surfaces.dark`, `styles`, all 9 semantic `families` — `conformity`, `conneg`, `identity`, `description`, `structure`, `lifecycle`, `discovery`, `transport`, `deprecated` — and `node_kinds`).
- `src/cartography/icons.ts`: All 14 normalized geometric station glyphs centered in `[-8.5, +8.5]` matching `visuals-branding-design/cartography/icons.json` (`resource`, `concept`, `representation`, `pid`, `profile`, `metadata`, `linkset`, `api`, `subset`, `catalog`, `sitemap`, `robots`, `version`, `deprecated`).
- `src/cartography/types.ts`: Strongly typed interfaces mirroring `cartography/maps/*.map.yaml`:
  - `HexMapSpec`, `HexZoneSpec`, `HexNodeSpec` (including optional `detached?: boolean` for `RT-P10` on the Master Map and optional `linkRef?: LinkRefId`), and `HexEdgeSpec` (including optional `linkRef?: LinkRefId`).
  - `LinkTarget`: discriminated union `{ kind: 'internal'; to: string; label: string; description: string } | { kind: 'external'; url: string; label: string; description: string }`.
  - `ComputedMapGeometry`: resolved `viewBox`, zone polygons, backdrop mesh lines/pins, filleted edge paths, chevron transforms, docking beads, station polygons/hub rings, and haloed label placements.
- `src/cartography/geometry.ts`: Deterministic 2D layout engine ported from `render_map.py`: `hexToPx`, `pointyHexVertices`, `offsetPolyline`, `trimPolylineToHexes`, `buildFilletedPath`, `clipHalfPlanes`, `computeZoneGeometry`, `buildBackdropMesh`, `sampleChevrons`, `computeLabelPlacement`, and `computeMapLayout(spec, tokens)`.
- `src/cartography/svgSerializer.ts`: Emits standalone static `.svg` strings from `ComputedMapGeometry`, `tokens`, and `icons` for build-time or script-driven asset synchronization (`scripts/export-pattern-svgs.mjs` $\rightarrow$ `public/assets/patterns/*.svg`).

### 2.2 Declarative Map & Link Data (`src/data/cartography/`)
- `src/data/cartography/linkRegistry.ts`: Exports the strongly typed `LinkRefId` union and `linkRegistry: Record<LinkRefId, LinkTarget>` covering internal pattern routes (`/patterns/rt-p01` through `/patterns/rt-p10`) and external normative references.
- `src/data/cartography/maps/overview.ts`: Declarative `HexMapSpec` for `rt-patterns-overview`.
- `src/data/cartography/maps/profileSubjects.ts`: Declarative `HexMapSpec` for `rt-patterns-profile-subjects`.
- `src/data/cartography/maps/patterns.ts`: Declarative `HexMapSpec` definitions for `rt-p01` through `rt-p09` matching `visuals-branding-design/cartography/maps/rt-p01`–`rt-p09.map.yaml` with `linkRef` bindings attached.
- `src/data/cartography/index.ts`: Exports `hexMapsById`, `getHexMapById(id)`, and the ordered list of all 11 map IDs.

### 2.3 Interactive UI Components (`src/components/cartography/`) & Portal Integration
- `src/components/cartography/HexMapSvg.tsx`: Presentational React `<svg>` renderer emitting the 5 deterministic layers (`layer-zones`, `layer-tullegrond`, `layer-edges`, `layer-stations`, `layer-labels`) with `useId()`-scoped `<radialGradient>` and `<mask>` IDs, invisible hit targets on interactive nodes and edges, and hover/focus visual states.
- `src/components/cartography/InteractiveHexMap.tsx`: Stateful viewport container integrating `ResizeObserver` adaptive scaling, zoom/fit toolbar, drag-vs-tap discrimination, hover/focus tracking, fixed-height destination status bar, React Router `useNavigate()` handling for internal `<a href>` links, and toggleable `CartographyLegend`.
- `src/components/cartography/CartographyLegend.tsx`: Responsive CSS-grid legend (`3` columns on desktop, `2` on tablet, `1` on mobile) rendered directly from `tokens.ts` and `icons.ts` showing semantic link families, line styles, and station glyphs.
- `src/components/patterns/PatternDiagramViewer.tsx`: Extended with `mapId?: string` and `secondaryMapId?: string` props so `PatternsPage` and `PatternDetailPage` render `InteractiveHexMap` (falling back to `svgPath` or `textDiagram` for `RT-P10`).
- `src/components/home/OverviewNarrativeSection.tsx`: Replaces the static `<img>` preview of `rt-patterns-overview.svg` with `<InteractiveHexMap mapId="rt-patterns-overview" initialView="fit" compact />` so visitors can navigate directly from the Home page.
- `src/data/patterns.ts` & `src/types/index.ts`: Add `mapId?: string` to `PatternItem` (`rt-p01`–`rt-p09` populated; `rt-p10` remains `undefined`) and `overviewMapId` / `subjectsMapId` to `patternsOverviewMeta`.

---

## 3. Map Contents & Complete Link-Target Taxonomy

Clickability follows a strict utility rule: **every clickable element resolves to a concrete, meaningful specification or pattern target**. Generic placeholders (`<resource-uri>`, `<...>`) and unlabeled fan-out nodes remain non-clickable.

### 3.1 Master Map (`rt-patterns-overview`)
Translates the two-tier topology of the existing Master Map into monochrome honeycomb zones and color-coded semantic transit threads:

- **Top Tier — Three `shade: 0` `hex_hull` Zones (External Spec Links, `_blank`):**
  - **IANA REGISTERS:** `IANA Link Relations` (`https://www.iana.org/assignments/link-relations/link-relations.xhtml`), `IANA Profile URIs` (`https://www.iana.org/assignments/profile-uris/profile-uris.xhtml`).
  - **IETF RFCs:** `RFC 8288` Web Linking (hub, `https://www.rfc-editor.org/info/rfc8288`), `RFC 9264` Linksets (hub, `https://www.rfc-editor.org/info/rfc9264`), `RFC 7284` Profile Registry (`https://www.rfc-editor.org/info/rfc7284`), `RFC 9727` API Catalog (`https://www.rfc-editor.org/info/rfc9727`), `RFC 9309` Robots Exclusion (`https://www.rfc-editor.org/info/rfc9309`).
  - **WEB DISCOVERY & SIGNPOSTING:** `sitemap.xml` (`https://www.sitemaps.org/protocol.html`), `OAI ResourceSync (rs:ln)` (`https://www.openarchives.org/rs/1.1/resourcesync`), `FAIR Signposting` (`https://signposting.org/`), `SignMap` (`https://signposting.org/`).
- **Bottom Tier — Outer `shade: 1` `RT PATTERN SUITE (RT-P01 – RT-P10)` Zone with Three Inner `shade: 2` Cluster Zones (Internal `HashRouter` Links):**
  - *Profiles & Lifecycle:* `RT-P01` (hub, `/patterns/rt-p01`), `RT-P02` (`/patterns/rt-p02`), `RT-P09` (`/patterns/rt-p09`), `RT-P03` (`/patterns/rt-p03`).
  - *APIs, Split-up & Local:* `RT-P05` (`/patterns/rt-p05`), `RT-P08` (`/patterns/rt-p08`), `RT-P10` (`/patterns/rt-p10`, rendered with `detached: true` dashed rim to reflect its client-side filesystem scope).
  - *Discovery & Identity:* `RT-P04` (`/patterns/rt-p04`), `RT-P06` (`/patterns/rt-p06`), `RT-P07` (`/patterns/rt-p07`).
- **Traceability Transit Threads:**
  - *Inter-pattern:* `RT-P02 → RT-P01` (`conformity`), `RT-P09 → RT-P01` (`conformity`), `RT-P07 → RT-P06` (`discovery`).
  - *Pattern-to-standard:* `RT-P01 → RFC 7284 / IANA Profile URI` (`conformity`), `RT-P03 → RFC 8288` (`conneg`), `RT-P09 → RFC 8288` (`lifecycle`), `RT-P05 → RFC 9727 & RFC 9264` (`discovery`), `RT-P08 → RFC 9264` (`discovery`), `RT-P10 → RFC 9264` (dashed `inferred` style, `discovery`), `RT-P04 → FAIR Signposting` (`identity`), `RT-P06 → sitemap.xml / OAI ResourceSync / RFC 9309` (`transport` & `discovery`).
  - *Standards backbone:* `RFC 8288 → IANA Link Relations`, `RFC 9264 → RFC 8288`, `RFC 7284 → IANA Profile URIs`, `RFC 8288 → OAI ResourceSync & FAIR Signposting`.

### 3.2 Profile Subjects Map (`rt-patterns-profile-subjects`)
A 4-station 60-degree hex-lace lattice replacing the legacy `rt-patterns-profile-subjects.svg`:
- **Stations:** `URI` (`https://www.rfc-editor.org/info/rfc3986`), `Profile` (hub, `/patterns/rt-p01`), `Resource` (hub, `/patterns/rt-p04`), `Representation` (`badge: "1..*"`, `/patterns/rt-p03`).
- **Edges:** `«identifies»` (`URI → Resource` and `URI → Representation` → RFC 3986), `«is a»` (`Profile → Resource` → `/patterns/rt-p01`), `«conformsTo»` (`Resource → Profile` → `/patterns/rt-p01`, `Representation → Profile` → `/patterns/rt-p03`), `«represents»` (`Representation → Resource` → `/patterns/rt-p03`).

### 3.3 Individual Pattern Maps (`rt-p01`–`rt-p09`)
Each individual pattern preserves the exact node coordinates, routes, lane offsets, icons, and labels defined in `visuals-branding-design/cartography/maps/rt-p01`–`rt-p09.map.yaml`:

- **Labeled `rel=` & Protocol Edges → Normative Reference (`_blank`):**
  - `rel=profile` → RFC 6906 (`https://www.rfc-editor.org/info/rfc6906`)
  - `rel=type` → RFC 6903 (`https://www.rfc-editor.org/info/rfc6903`)
  - `rel=describedby` → W3C POWDER-DR (`https://www.w3.org/TR/powder-dr/#assoc-linking`)
  - `rel=describes` → RFC 6892 (`https://www.rfc-editor.org/info/rfc6892`)
  - `rel=http://schema.org/hasPart` / `rel=schema:hasPart` → Schema.org `hasPart` (`https://schema.org/hasPart`)
  - `rel=alternate` → IANA Link Relations (`https://www.iana.org/assignments/link-relations/link-relations.xhtml`)
  - `rel=self` → IANA Link Relations (`https://www.iana.org/assignments/link-relations/link-relations.xhtml`)
  - `rel=linkset` → RFC 9264 (`https://www.rfc-editor.org/info/rfc9264`)
  - `rel=cite-as` → RFC 8574 (`https://www.rfc-editor.org/info/rfc8574`)
  - `rel=collection` / `rel=item` → RFC 6573 (`https://www.rfc-editor.org/info/rfc6573`)
  - `rel=api-catalog` → RFC 9727 (`https://www.rfc-editor.org/info/rfc9727`)
  - `rel=service-desc` / `rel=service-doc` / `rel=service-meta` / `rel=status` → RFC 8631 (`https://www.rfc-editor.org/info/rfc8631`)
  - `rel=latest-version` / `rel=predecessor-version` / `rel=version-history` → RFC 5829 (`https://www.rfc-editor.org/info/rfc5829`)
  - `rs:ln rel="*"` → OAI ResourceSync (`https://www.openarchives.org/rs/1.1/resourcesync`)
  - `Sitemap:` / `<loc>` → Sitemaps.org (`https://www.sitemaps.org/protocol.html`)
  - `derived /robots.txt` → RFC 9309 (`https://www.rfc-editor.org/info/rfc9309`)
  - `HTTP 303 Location: ...` / `HTTP Location: ...` → RFC 9110 (`https://www.rfc-editor.org/info/rfc9110`)
  - Deprecated (`«no more»`), informal (`«optional landing page»`), and unlabeled fan-out edges remain non-clickable.
- **Stations → Concrete Normative URI or Cross-Pattern Route:**
  - Concrete normative URIs link externally: `<http://www.w3.org/ns/dx/prof/Profile>` (`rt-p01`) → `https://www.w3.org/TR/dx-prof/#Class:Profile`.
  - Role stations governed by another RT pattern link internally via `HashRouter`:
    - `rt-p01`: `<profile-uri>` → `/patterns/rt-p02` (profile composition)
    - `rt-p02`: `<composite-profile-uri>` → `/patterns/rt-p01` (profile declaration)
    - `rt-p03`: `<variant-menu-linkset-uri>` → `/patterns/rt-p08` (linkset splitting)
    - `rt-p04`: `<resource-pid-uri>` → `/patterns/rt-p09` (release PIDs)
    - `rt-p05`: `<api-catalog-uri>` → `/patterns/rt-p07`, `<dataset-pid-uri>` → `/patterns/rt-p09`
    - `rt-p07`: `<api-xyz>` → `/patterns/rt-p05`, `</robots.txt>` → `/patterns/rt-p06`, `<subset-fragment>` → `/patterns/rt-p05`
    - `rt-p08`: `<master-linkset-uri>` → `/patterns/rt-p03` (variant menu linksets)
    - `rt-p09`: `<profile-current-uri>` / `<profile-previous-uri>` → `/patterns/rt-p01`, `<api-current-uri>` → `/patterns/rt-p05`
  - Generic placeholders (`<resource-uri>`, `<...>`, unlabeled fan-out nodes, deprecated `<landing-page>`) remain non-clickable.

---

## 4. Interaction, Dynamic-Width Mobile Rendering & Accessibility

### 4.1 Dynamic-Width Viewport & Legibility Floor (`InteractiveHexMap.tsx`)
Blindly scaling a wide diagram (e.g., the Master Map or `rt-p07`/`rt-p09`) down to a `360px` phone width shrinks `11.5px` monospace labels to unreadable sizes and reduces hex tap targets below touch ergonomics. `InteractiveHexMap` solves this dynamically:

- **Container Measurement:** A `ResizeObserver` tracks the container width (`containerWidth`) and compares it against the map's intrinsic `viewBox` width (`W`).
- **Legibility Floor (`minScale = 0.68`):**
  - When `containerWidth >= W * 0.68` (desktop, tablet, or compact maps such as `rt-p01` and `rt-patterns-profile-subjects` on phones), the SVG scales fluidly (`width: 100%`, `height: auto`) with no horizontal scrollbars.
  - When `containerWidth < W * 0.68` in auto mode, the canvas maintains `minWidth = Math.round(W * 0.68)` inside an `overflow-x-auto overscroll-x-contain` touch-scrollable container with a subtle horizontal-pan hint, preserving readable labels and tappable hexes.
- **Viewport Toolbar:** Provides compact `-`, `Fit`, `100%`, and `+` zoom controls (clamped between `0.5x` and `2.0x`) plus a `Legend` toggle button. On the Home page preview card (`OverviewNarrativeSection`), `initialView="fit"` and `compact` are enabled so the Master Map fits cleanly inside the 5-column card on desktop without scrollbars while remaining directly interactive.
- **Drag-vs-Tap Guard:** Records pointer coordinates on `pointerdown`; if movement exceeds `8px` before `pointerup`, click navigation is suppressed so touch panning never triggers unintended redirects.

### 4.2 Hit Targets, Link Semantics & Visual Feedback
- **Generous Hit Areas:** Interactive stations include a transparent circular hit target (`r = 26` SVG units); interactive edges include a transparent wide hit path (`stroke-width: 18`) along the filleted polyline plus an invisible hit box around the `rel=` label.
- **Native SVG `<a href>` Anchors:**
  - Internal targets render `<a href="#/patterns/rt-p0X">` with an `onClick` handler that calls `event.preventDefault()` and React Router `navigate('/patterns/rt-p0X')` only on unmodified primary clicks (preserving middle-click, `Ctrl`/`Cmd`-click, right-click "Copy link", and URL preview).
  - External targets render `<a href="https://..." target="_blank" rel="noopener noreferrer">`.
- **Hover / Focus Highlighting:** Hovering or focusing an interactive station or edge applies a cobalt/teal focus halo around the active element and softens non-active edges (`opacity: 0.45`) to clarify path provenance.
- **Zero-Clip Destination Status Strip:** A fixed-height status strip anchored beneath the map canvas displays the active element's title, destination badge (`Pattern → RT-P07` or `External Spec ↗ RFC 9727`), and action hint (`Click or press Enter to open`), avoiding floating popovers that clip off phone viewports or shift layout height.
- **Accessibility:** Every `<a href>` carries an explicit `aria-label` (combining node/edge label, target summary, and `(opens in new tab)` when external), high-contrast `:focus-visible` SVG outline rings, keyboard `Tab` / `Enter` activation, and `prefers-reduced-motion` support.

---

## 5. Error Handling, Static Asset Sync & Verification

### 5.1 Isolation & Fallbacks
- **Scoped SVG `<defs>` IDs:** `HexMapSvg` generates unique IDs via React `useId()` (`mesh-vignette-${uid}`, `mesh-fade-mask-${uid}`) so mounting multiple hex-lace maps on the same page or across transitions never causes mask collisions.
- **Compile-Time Reference Integrity:** `linkRef` properties are typed as `LinkRefId`, ensuring TypeScript (`tsc -b`) catches any missing or misspelled link key at build time.
- **Graceful Fallbacks:** `RT-P10` keeps `mapId: undefined` and continues rendering its `textDiagram` `CodeBlock`. If `PatternDiagramViewer` receives an unrecognized `mapId`, it falls back cleanly to `svgPath` or `textDiagram` without throwing.

### 5.2 Static Asset Synchronization (`public/assets/patterns/`)
- Add `scripts/export-pattern-svgs.mjs` (exposed as `npm run cartography:export`) using `computeMapLayout` and `svgSerializer.ts` to write static `.svg` files for all 11 maps into `public/assets/patterns/` (`rt-patterns-overview.svg`, `rt-patterns-profile-subjects.svg`, and `rt-p01`–`rt-p09`).
- This ensures existing static asset integrity tests (`tests/assets.test.mjs`, `tests/patterns.test.mjs`) and direct SVG consumers reflect the 60-degree hex-lace diagrams.

### 5.3 Verification Gates
1. **Cartography Geometry Tests (`tests/cartography-geometry.test.mjs`):** Verify odd-r `hexToPx` parity, `pointyHexVertices` symmetry, hex-boundary trimming, filleted arc generation without `NaN`/`Infinity`, half-plane zone hulls, and finite non-empty `viewBox` dimensions for all 11 maps.
2. **Cartography Link & Schema Tests (`tests/cartography-links.test.mjs`):** Verify every node `kind` exists in `icons.ts`, every edge references valid nodes and a valid semantic `family` in `tokens.ts`, every `linkRef` resolves in `linkRegistry`, internal links target existing `patternsData` routes, external links use `https://`, and the Master Map links all 10 patterns (`RT-P01`–`RT-P10`) plus top-tier standards.
3. **Full Test & Build Gates:** Run `npm test` and `npm run verify` (`npm run cape:index && tsc -b && vite build`) with zero errors.
4. **Multi-Viewport Browser Verification:** Inspect `npm run preview` across desktop (`1440px`), tablet (`768px`), and mobile (`375px`) viewports to confirm `minScale = 0.68` scroll/fit switching, toolbar zoom controls, drag-vs-tap suppression, collapsible legend grid reflow, keyboard `Tab`/`Enter` focus rings, and end-to-end click routing on Home, `#/patterns`, and `#/patterns/rt-p01`–`rt-p09`.
