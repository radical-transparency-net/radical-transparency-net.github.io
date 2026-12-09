# Interactive 60° Hex-Lace Pattern Maps Implementation Plan

**Date:** 2026-12-04  
**Status:** Planned  
**Summary:** Six-task TDD implementation plan for the native TypeScript/React 60-degree hex-lace cartography engine, 11 interactive pattern/overview maps, mobile-responsive viewport, and static SVG export pipeline.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 11 static Inkscape pattern SVGs with native interactive, mobile-responsive 60-degree hex-lace React/SVG maps (`rt-patterns-overview`, `rt-patterns-profile-subjects`, and `rt-p01`–`rt-p09`) whose stations and `rel=` transit edges navigate directly to internal `#/patterns/:id` routes or external normative specifications, while keeping `public/assets/patterns/*.svg` synchronized.

**Architecture:** Port the deterministic 2D hex-lace geometry from `visuals-branding-design/cartography/render_map.py` into a pure TypeScript engine (`src/cartography/`) backed by canonical `tokens.json` and `icons.json`, pair it with decoupled declarative map specs and a typed link registry (`src/data/cartography/`), and wrap the rendered SVG in a dynamic-width React viewport (`src/components/cartography/`) integrated into `PatternDiagramViewer` and `OverviewNarrativeSection`.

**Tech Stack:** React 18, TypeScript 5.6, Vite 5, Tailwind CSS 3, React Router 6 (`HashRouter`), Node built-in test runner (`node --test`) with bundled `esbuild` (`tests/helpers.mjs`).

**Spec:** [`.cape/context/2026-12-04-interactive-hex-lace-maps-design.md`](../context/2026-12-04-interactive-hex-lace-maps-design.md)

---

## Global Constraints

- Zero new runtime npm dependencies (use React 18, `react-router-dom`, `esbuild` from Vite, and Node built-ins).
- Zero Lorem Ipsum, `(DRAFT)` labels, or prototype URLs (`tests/no-placeholders.test.mjs`).
- Preserve all 20 legacy components checked by `tests/no-placeholders.test.mjs`.
- `HashRouter` routing (`#/patterns`, `#/patterns/:id`); internal links must navigate cleanly without HTTP 404s on GitHub Pages.
- Canonical visual grammar from `visuals-branding-design/cartography/tokens.json` (`grid.r = 26.0`, `node_r = 18.5`, `hub_r = 21.5`, `hub_outer_r = 26.0`, `lane_step = 9.5`, `fillet_r = 14.0`, `chevron_step = 45.0`) and all 14 icons from `icons.json`.
- `RT-P10` (*Detached Local Storage*) keeps `mapId: undefined` and `svgPath: undefined` on `PatternItem` (rendering `textDiagram`), while appearing as a `detached: true` dashed station on `rt-patterns-overview`.
- Dynamic-width legibility floor `minScale = 0.68`, zoom clamped `[0.5, 2.0]`, drag-vs-tap threshold `8px`, station hit radius `26` SVG units, edge hit stroke width `18` SVG units.
- Strictly English, factual tone; `node --test tests/*.test.mjs` and `npm run verify` must pass with zero errors.

---

## Review Focus

1. Collinear or zero-length edge segments / degenerate waypoints (`src/cartography/geometry.ts`) must produce finite SVG paths and chevrons with zero `NaN`/`Infinity` coordinates → pinned in **Task 2** (`tests/cartography-geometry.test.mjs`).
2. Dangling or malformed `linkRef` entries across the 11 maps (`src/data/cartography/`) must never link to non-existent `/patterns/:id` routes, non-`https://` URLs, or omit any of `RT-P01`–`RT-P10` on the Master Map → pinned in **Task 3** (`tests/cartography-links.test.mjs`).
3. SVG `<defs>` ID collision across concurrent map instances (`src/components/cartography/HexMapSvg.tsx`) must scope `mesh-vignette` and `mesh-fade-mask` IDs per instance via `useId()` so two mounted maps never break each other's backdrop masks → pinned in **Task 4** (`tests/cartography-components.test.mjs`).
4. Phone viewport legibility collapse & accidental link activation while touch-panning (`src/cartography/viewport.ts` / `InteractiveHexMap.tsx`) must switch to `minWidth = Math.round(W * 0.68)` scrollable mode on `360px`–`375px` viewports and treat pointer movement `> 8px` as a pan, not a click → pinned in **Task 5** (`tests/cartography-viewport.test.mjs`).
5. Static SVG asset drift or `RT-P10` text-diagram regression (`scripts/export-pattern-svgs.mjs` & `PatternDiagramViewer.tsx`) must keep all 11 `public/assets/patterns/*.svg` files synced with the hex-lace renderer (`layer-tullegrond`, `layer-stations`) while preserving `RT-P10`'s `textDiagram` and `svgPath: undefined` → pinned in **Task 6** (`tests/assets.test.mjs`, `tests/patterns.test.mjs`).

---

## File Structure

### Create
- `src/cartography/types.ts` — Core TypeScript contracts (`CartographyTokens`, `HexMapSpec`, `HexZoneSpec`, `HexNodeSpec`, `HexEdgeSpec`, `LinkTarget`, `ComputedMapGeometry`, `IconPrimitive`).
- `src/cartography/tokens.ts` — Canonical `CARTOGRAPHY_TOKENS` matching `visuals-branding-design/cartography/tokens.json`.
- `src/cartography/icons.ts` — Structured `STATION_ICONS` SVG primitive descriptors for all 14 station kinds matching `icons.json`.
- `src/cartography/geometry.ts` — Pure 2D hex-lace layout engine ported from `render_map.py` (`computeMapLayout` and geometric primitives).
- `src/cartography/svgSerializer.ts` — Standalone static `.svg` serializer consuming `computeMapLayout`, `CARTOGRAPHY_TOKENS`, and `STATION_ICONS`.
- `src/cartography/viewport.ts` — Pure responsive viewport sizing, zoom clamping, and tap-vs-drag helpers (`computeViewportLayout`, `clampZoom`, `isTapGesture`).
- `src/data/cartography/linkRegistry.ts` — Typed `LinkRefId` union and `linkRegistry` mapping pattern routes and normative spec URLs.
- `src/data/cartography/maps/overview.ts` — Declarative `HexMapSpec` for `rt-patterns-overview`.
- `src/data/cartography/maps/profileSubjects.ts` — Declarative `HexMapSpec` for `rt-patterns-profile-subjects`.
- `src/data/cartography/maps/patterns.ts` — Declarative `HexMapSpec` definitions for `rt-p01` through `rt-p09`.
- `src/data/cartography/index.ts` — Registry exporting `hexMapsById`, `ALL_HEX_MAP_IDS`, and `getHexMapById`.
- `src/components/cartography/HexMapSvg.tsx` — Presentational 5-layer React `<svg>` renderer with `useId()`-scoped `<defs>` and native `<a href>` wrappers.
- `src/components/cartography/CartographyLegend.tsx` — Responsive CSS-grid legend for semantic link families, line styles, and station glyphs.
- `src/components/cartography/InteractiveHexMap.tsx` — Responsive `ResizeObserver` viewport, zoom/legend toolbar, drag-vs-tap guard, and destination status strip.
- `scripts/export-pattern-svgs.mjs` — Node build script regenerating static SVGs in `public/assets/patterns/`.
- `tests/cartography-tokens.test.mjs`, `tests/cartography-geometry.test.mjs`, `tests/cartography-links.test.mjs`, `tests/cartography-components.test.mjs`, `tests/cartography-viewport.test.mjs` — Automated unit and contract tests.

### Modify
- `src/types/index.ts` — Add optional `mapId?: string` on `PatternItem`.
- `src/data/patterns.ts` — Populate `overviewMapId`, `subjectsMapId` on `patternsOverviewMeta` and `mapId` on `rt-p01`–`rt-p09` (`undefined` on `rt-p10`).
- `src/components/patterns/PatternDiagramViewer.tsx` — Add `mapId?: string` and `secondaryMapId?: string` rendering `InteractiveHexMap` with `svgPath`/`textDiagram` fallbacks.
- `src/pages/PatternsPage.tsx` — Pass `overviewMapId` and `subjectsMapId` into `PatternDiagramViewer`.
- `src/pages/PatternDetailPage.tsx` — Pass `pattern.mapId` into `PatternDiagramViewer`.
- `src/components/home/OverviewNarrativeSection.tsx` — Replace static `<img>` preview of `rt-patterns-overview.svg` with `<InteractiveHexMap mapId="rt-patterns-overview" initialView="fit" compact />`.
- `src/index.css` — Add `.hexmap-link:focus-visible` focus-ring styling and `prefers-reduced-motion` guard.
- `package.json` — Add `test` and `cartography:export` scripts.
- `public/assets/patterns/*.svg` — Regenerate all 11 static SVGs from the hex-lace renderer.
- `tests/patterns.test.mjs`, `tests/assets.test.mjs` — Verify `mapId` wiring, `RT-P10` preservation, and hex-lace SVG markers.

---

### Task 1: Cartography Types, Canonical Tokens & 14 Station Icons

**Files:**
- Create: `src/cartography/types.ts`
- Create: `src/cartography/tokens.ts`
- Create: `src/cartography/icons.ts`
- Test: `tests/cartography-tokens.test.mjs`

**Interfaces:**
- Consumes: none.
- Produces: `ThemeMode` (`'light' | 'dark'`), `SemanticFamilyKey`, `EdgeStyleKey`, `NodeKind`, `HexDirection`, `Point2D`, `LinkTarget`, `HexZoneSpec`, `HexNodeSpec`, `HexEdgeSpec`, `HexMapSpec`, `CartographyTokens`, `IconPrimitive`, `ComputedMapGeometry`, `CARTOGRAPHY_TOKENS`, `STATION_ICONS`.

- [ ] **Step 1: Write the failing test in `tests/cartography-tokens.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers.mjs';

test('CARTOGRAPHY_TOKENS and STATION_ICONS match canonical hex-lace specification', async () => {
  const { CARTOGRAPHY_TOKENS } = await loadTsModule('src/cartography/tokens.ts');
  const { STATION_ICONS } = await loadTsModule('src/cartography/icons.ts');

  assert.deepEqual(CARTOGRAPHY_TOKENS.grid, {
    r: 26.0,
    node_r: 18.5,
    hub_r: 21.5,
    hub_outer_r: 26.0,
    lane_step: 9.5,
    fillet_r: 14.0,
    chevron_step: 45.0,
  });

  const expectedFamilies = [
    'conformity',
    'conneg',
    'identity',
    'description',
    'structure',
    'lifecycle',
    'discovery',
    'transport',
    'deprecated',
  ];
  assert.deepEqual(Object.keys(CARTOGRAPHY_TOKENS.families), expectedFamilies);
  assert.equal(CARTOGRAPHY_TOKENS.families.conformity.light, '#1c4ed8');
  assert.equal(CARTOGRAPHY_TOKENS.families.identity.light, '#0e7c61');
  assert.equal(CARTOGRAPHY_TOKENS.surfaces.light.bg, '#ffffff');
  assert.equal(CARTOGRAPHY_TOKENS.surfaces.dark.bg, '#0b1c30');

  const expectedKinds = Object.keys(CARTOGRAPHY_TOKENS.node_kinds);
  assert.equal(expectedKinds.length, 14);
  for (const kind of expectedKinds) {
    assert.ok(Array.isArray(STATION_ICONS[kind]), `Missing icon primitives for ${kind}`);
    assert.ok(STATION_ICONS[kind].length > 0, `Empty icon primitives for ${kind}`);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/cartography-tokens.test.mjs`
Expected: FAIL because `src/cartography/tokens.ts` and `src/cartography/icons.ts` do not exist.

- [ ] **Step 3: Define cartography contracts in `src/cartography/types.ts`**

Define `ThemeMode`, `SemanticFamilyKey`, `EdgeStyleKey`, `NodeKind`, `HexDirection` (`'E' | 'SE' | 'SW' | 'W' | 'NW' | 'NE'`), `CompassPos` (`'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'`), `Point2D` (`[number, number]`), `LinkTarget`, `HexZoneSpec`, `HexNodeSpec` (with optional `detached?: boolean` and `linkRef?: string`), `HexEdgeSpec` (with optional `linkRef?: string`), `HexMapSpec`, `CartographyTokens`, `IconPrimitive` (discriminated union of `'polygon' | 'circle' | 'line' | 'path' | 'rect'` carrying geometric attributes and `role: 'stroke' | 'fill' | 'deprecated'`), and `ComputedMapGeometry` (`width`, `height`, `originX`, `originY`, `zones`, `meshLines`, `meshPins`, `edges`, `stations`, `edgeLabels`, `nodeLabels`). Keep zero React imports.

- [ ] **Step 4: Implement `CARTOGRAPHY_TOKENS` in `src/cartography/tokens.ts` and `STATION_ICONS` in `src/cartography/icons.ts`**

Copy exact `grid`, `surfaces`, `styles`, `families`, and `node_kinds` values from `visuals-branding-design/cartography/tokens.json` into `export const CARTOGRAPHY_TOKENS: CartographyTokens`. Translate all 14 normalized `[-8.5, +8.5]` SVG icon definitions from `icons.json` into typed `IconPrimitive[]` entries in `export const STATION_ICONS: Record<NodeKind, IconPrimitive[]>` (no raw HTML strings).

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/cartography-tokens.test.mjs`
Expected: PASS (1 passing).

- [ ] **Step 6: Commit**

```powershell
git add src/cartography/types.ts src/cartography/tokens.ts src/cartography/icons.ts tests/cartography-tokens.test.mjs; git commit -m "feat(cartography): add typed tokens, schemas, and 14 station icons"
```

---

### Task 2: Pure 2D Hex-Lace Geometry Engine & Static SVG Serializer

**Files:**
- Create: `src/cartography/geometry.ts`
- Create: `src/cartography/svgSerializer.ts`
- Test: `tests/cartography-geometry.test.mjs`

**Interfaces:**
- Consumes: `src/cartography/types.ts`, `CARTOGRAPHY_TOKENS`, `STATION_ICONS`.
- Produces:
  - `hexToPx(col: number, row: number, gridR: number): Point2D`
  - `pointyHexVertices(cx: number, cy: number, r: number): Point2D[]`
  - `offsetPolyline(pts: Point2D[], offset: number): Point2D[]`
  - `trimPolylineToHexes(pts: Point2D[], srcCenter: Point2D, srcR: number, tgtCenter: Point2D, tgtR: number): Point2D[]`
  - `buildFilletedPath(pts: Point2D[], filletR: number): { d: string; spans: Array<[Point2D, Point2D]> }`
  - `clipHalfPlanes(planes: Array<[HexDirection, Point2D, number]>): { points: Point2D[]; edgeMap: Partial<Record<HexDirection, [Point2D, Point2D]>> }`
  - `computeZoneGeometry(zone: HexZoneSpec, nodePos: Record<string, Point2D>, gridR: number)`
  - `buildBackdropMesh(width: number, height: number, originX: number, originY: number, gridR: number)`
  - `computeMapLayout(spec: HexMapSpec, tokens?: CartographyTokens): ComputedMapGeometry`
  - `serializeMapToSvg(spec: HexMapSpec, theme?: ThemeMode, tokens?: CartographyTokens): string`

- [ ] **Step 1: Write the failing test in `tests/cartography-geometry.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers.mjs';

test('hexToPx, pointyHexVertices, trimming, and zone hulls match odd-r hex lattice', async () => {
  const {
    hexToPx,
    pointyHexVertices,
    trimPolylineToHexes,
    buildFilletedPath,
    computeMapLayout,
  } = await loadTsModule('src/cartography/geometry.ts');

  const [x0, y0] = hexToPx(2, 0, 26);
  const [x1, y1] = hexToPx(2, 1, 26);
  assert.ok(Math.abs(x1 - x0 - 0.5 * Math.sqrt(3) * 26) < 1e-6);
  assert.equal(y1 - y0, 39);

  const verts = pointyHexVertices(100, 100, 18.5);
  assert.equal(verts.length, 6);
  for (const [vx, vy] of verts) {
    assert.ok(Math.abs(Math.hypot(vx - 100, vy - 100) - 18.5) < 1e-6);
  }

  const trimmed = trimPolylineToHexes([[0, 0], [120, 0]], [0, 0], 18.5, [120, 0], 18.5);
  assert.ok(trimmed[0][0] > 15 && trimmed[0][0] < 19);
  assert.ok(trimmed[1][0] > 101 && trimmed[1][0] < 105);

  // Review Focus #1: collinear and zero-length segments must never produce NaN/Infinity
  const degenerate = buildFilletedPath([[0, 0], [0, 0], [50, 0], [100, 0]], 14);
  assert.ok(degenerate.d.length > 0);
  assert.doesNotMatch(degenerate.d, /NaN|Infinity/);

  const layout = computeMapLayout({
    id: 'test-map',
    title: 'Test Map',
    zones: [{ id: 'z1', label: 'ZONE', shape: 'hex_hull', nodes: ['a', 'b'], pad: 1.0, shade: 0 }],
    nodes: {
      a: { col: 0, row: 0, kind: 'resource', label: '<a>', label_pos: 'W' },
      b: { col: 2, row: 2, kind: 'profile', hub: true, label: '<b>', label_pos: 'E' },
    },
    edges: [{ from: 'a', to: 'b', rel: 'rel=profile', family: 'conformity', route: [[2, 0]] }],
  });
  assert.ok(layout.width > 0 && Number.isFinite(layout.width));
  assert.ok(layout.height > 0 && Number.isFinite(layout.height));
  assert.equal(layout.zones.length, 1);
  assert.equal(layout.edges.length, 1);
  assert.doesNotMatch(layout.edges[0].pathD, /NaN|Infinity/);
});

test('serializeMapToSvg emits 5 deterministic layers without raw template bugs', async () => {
  const { serializeMapToSvg } = await loadTsModule('src/cartography/svgSerializer.ts');
  const svg = serializeMapToSvg({
    id: 'test-svg',
    title: 'Test SVG',
    nodes: {
      a: { col: 0, row: 0, kind: 'resource', label: '<a>', label_pos: 'W' },
      b: { col: 4, row: 0, kind: 'profile', label: '<b>', label_pos: 'E' },
    },
    edges: [{ from: 'a', to: 'b', rel: 'rel=profile', family: 'conformity' }],
  });
  for (const id of ['layer-zones', 'layer-tullegrond', 'layer-edges', 'layer-stations', 'layer-labels']) {
    assert.ok(svg.includes(`id="${id}"`), `Missing ${id}`);
  }
  assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/cartography-geometry.test.mjs`
Expected: FAIL because `src/cartography/geometry.ts` and `src/cartography/svgSerializer.ts` do not exist.

- [ ] **Step 3: Implement `src/cartography/geometry.ts`**

Port the deterministic algorithms from `render_map.py` (odd-r parity `hexToPx`, `offsetPolyline`, 16-step `sdPoly` bisection in `trimPolylineToHexes`, quadratic `Q` filleting skipping segments `< 1e-3` or collinear cross-products `< 1e-3` in `buildFilletedPath`, Sutherland-Hodgman `clipHalfPlanes` snapped upward to multiples of `0.5 * sqrt(3) * gridR` in `computeZoneGeometry`, `buildBackdropMesh`, upright span-aligned `computeLabelPlacement` with compass offsets `N`/`NE`/`E`/`SE`/`S`/`SW`/`W`/`NW`, rhythmic chevron sampling at `chevron_step = 45`, and docking beads). Guard every division with non-zero length checks so degenerate segments never emit `NaN`/`Infinity`.

- [ ] **Step 4: Implement `src/cartography/svgSerializer.ts`**

Implement `serializeMapToSvg(spec: HexMapSpec, theme: ThemeMode = 'light', tokens = CARTOGRAPHY_TOKENS): string` consuming `computeMapLayout` and `STATION_ICONS` to emit standalone XML-escaped `<svg>` documents matching the 5-layer grammar (including `node-hex-detached` dashed stroke when `node.detached` is true).

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/cartography-geometry.test.mjs`
Expected: PASS (2 passing).

- [ ] **Step 6: Commit**

```powershell
git add src/cartography/geometry.ts src/cartography/svgSerializer.ts tests/cartography-geometry.test.mjs; git commit -m "feat(cartography): implement 2D hex-lace geometry engine and SVG serializer"
```

---

### Task 3: Typed Link Registry & All 11 Declarative Map Specs

**Files:**
- Create: `src/data/cartography/linkRegistry.ts`
- Create: `src/data/cartography/maps/overview.ts`
- Create: `src/data/cartography/maps/profileSubjects.ts`
- Create: `src/data/cartography/maps/patterns.ts`
- Create: `src/data/cartography/index.ts`
- Test: `tests/cartography-links.test.mjs`

**Interfaces:**
- Consumes: `src/cartography/types.ts`, `CARTOGRAPHY_TOKENS`, `STATION_ICONS`, `computeMapLayout`, `src/data/patterns.ts` (`patternsData`).
- Produces: `LinkRefId` (union), `linkRegistry: Record<LinkRefId, LinkTarget>`, `overviewMapSpec`, `profileSubjectsMapSpec`, `patternMapSpecs` (`Record<string, HexMapSpec>` for `rt-p01`–`rt-p09`), `ALL_HEX_MAP_IDS` (`readonly string[]` of 11 IDs), `hexMapsById: Record<string, HexMapSpec>`, `getHexMapById(id: string): HexMapSpec | undefined`.

- [ ] **Step 1: Write the failing test in `tests/cartography-links.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers.mjs';

test('all 11 hex maps satisfy schema, compute finite geometry, and resolve valid link targets', async () => {
  const { ALL_HEX_MAP_IDS, getHexMapById } = await loadTsModule('src/data/cartography/index.ts');
  const { linkRegistry } = await loadTsModule('src/data/cartography/linkRegistry.ts');
  const { CARTOGRAPHY_TOKENS } = await loadTsModule('src/cartography/tokens.ts');
  const { STATION_ICONS } = await loadTsModule('src/cartography/icons.ts');
  const { computeMapLayout } = await loadTsModule('src/cartography/geometry.ts');
  const { patternsData } = await loadTsModule('src/data/patterns.ts');

  assert.equal(ALL_HEX_MAP_IDS.length, 11);
  const validPatternRoutes = new Set(patternsData.map((p) => `/patterns/${p.id}`));

  // Review Focus #2: every linkRef resolves cleanly and every external URL uses https://
  for (const [refId, target] of Object.entries(linkRegistry)) {
    assert.ok(target.label.length > 0 && target.description.length > 0, `Empty metadata on ${refId}`);
    if (target.kind === 'internal') {
      assert.ok(validPatternRoutes.has(target.to), `Unknown internal route ${target.to} on ${refId}`);
    } else {
      assert.match(target.url, /^https:\/\//, `Non-HTTPS URL on ${refId}: ${target.url}`);
      assert.doesNotMatch(target.url, /example\.org/i);
    }
  }

  for (const mapId of ALL_HEX_MAP_IDS) {
    const spec = getHexMapById(mapId);
    assert.ok(spec, `Missing map spec ${mapId}`);
    for (const [nid, node] of Object.entries(spec.nodes)) {
      assert.ok(node.kind in STATION_ICONS, `Invalid kind ${node.kind} on ${mapId}.${nid}`);
      if (node.linkRef) {
        assert.ok(node.linkRef in linkRegistry, `Missing linkRef ${node.linkRef} on ${mapId}.${nid}`);
      }
    }
    for (const edge of spec.edges) {
      assert.ok(edge.from in spec.nodes, `Missing from ${edge.from} in ${mapId}`);
      assert.ok(edge.to in spec.nodes, `Missing to ${edge.to} in ${mapId}`);
      assert.ok(edge.family in CARTOGRAPHY_TOKENS.families, `Invalid family ${edge.family} in ${mapId}`);
      if (edge.linkRef) {
        assert.ok(edge.linkRef in linkRegistry, `Missing edge linkRef ${edge.linkRef} in ${mapId}`);
      }
    }
    const layout = computeMapLayout(spec);
    assert.ok(layout.width > 0 && layout.height > 0);
  }

  // Overview Master Map must link all 10 RT patterns and top-tier standards
  const overview = getHexMapById('rt-patterns-overview');
  const overviewRefs = new Set([
    ...Object.values(overview.nodes).map((n) => n.linkRef).filter(Boolean),
    ...overview.edges.map((e) => e.linkRef).filter(Boolean),
  ]);
  for (const p of patternsData) {
    assert.ok(overviewRefs.has(p.id), `Overview map missing link to ${p.id}`);
  }
  assert.equal(overview.nodes.rt_p10?.detached, true, 'RT-P10 must be marked detached on overview map');
  for (const stdRef of ['rfc-8288', 'rfc-9264', 'rfc-9727', 'iana-link-relations', 'fair-signposting', 'oai-resourcesync']) {
    assert.ok(overviewRefs.has(stdRef), `Overview map missing standard ${stdRef}`);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/cartography-links.test.mjs`
Expected: FAIL because `src/data/cartography/*` files do not exist.

- [ ] **Step 3: Implement `src/data/cartography/linkRegistry.ts`**

Define `LinkRefId` and `linkRegistry` covering:
- Internal pattern routes (`'rt-p01'` through `'rt-p10'`, targeting `/patterns/rt-p01` … `/patterns/rt-p10`).
- External normative specs (`'iana-link-relations'`, `'iana-profile-uris'`, `'rfc-3986'`, `'rfc-5829'`, `'rfc-6573'`, `'rfc-6892'`, `'rfc-6903'`, `'rfc-6906'`, `'rfc-7284'`, `'rfc-8288'`, `'rfc-8574'`, `'rfc-8631'`, `'rfc-9110'`, `'rfc-9264'`, `'rfc-9309'`, `'rfc-9727'`, `'w3c-dx-prof'`, `'w3c-dx-prof-profile'`, `'w3c-powder-dr'`, `'schema-has-part'`, `'sitemaps'`, `'oai-resourcesync'`, `'fair-signposting'`).

- [ ] **Step 4: Implement `overview.ts`, `profileSubjects.ts`, `patterns.ts`, and `index.ts`**

Author each map strictly per Spec Section 3:
- `overview.ts` (`rt-patterns-overview`): 3 top-tier `shade: 0` `hex_hull` zones (`IANA REGISTERS`, `IETF RFCs`, `WEB DISCOVERY & SIGNPOSTING`), bottom-tier outer `shade: 1` `RT PATTERN SUITE (RT-P01 – RT-P10)` `hex_hull` zone with 3 inner `shade: 2` cluster zones, all 10 RT-P01–RT-P10 stations (`rt_p10` with `detached: true`), and semantic traceability threads.
- `profileSubjects.ts` (`rt-patterns-profile-subjects`): 4 stations (`URI` → `rfc-3986`, `Profile` hub → `rt-p01`, `Resource` hub → `rt-p04`, `Representation` `badge: "1..*"` → `rt-p03`) and 6 edges (`«identifies»`, `«is a»`, `«conformsTo»`, `«represents»`).
- `patterns.ts`: All 9 individual maps (`rt-p01-profile-declaration` through `rt-p09-release-links`, keyed by `'rt-p01'`–`'rt-p09'` or their canonical map IDs — expose lookup by both map ID `'rt-p01-profile-declaration'` and pattern slug `'rt-p01'` if convenient, while keeping `ALL_HEX_MAP_IDS` strictly the 11 canonical IDs matching `public/assets/patterns/*.svg`: `'rt-patterns-overview'`, `'rt-patterns-profile-subjects'`, `'rt-p01-profile-declaration'`, `'rt-p02-profile-composition'`, `'rt-p03-content-negotiation-menu'`, `'rt-p04-no-landing-page-solution'`, `'rt-p05-subsetting-api'`, `'rt-p06-hostwide-discovery'`, `'rt-p07-catalog-assistance'`, `'rt-p08-large-linksets'`, `'rt-p09-release-links'`). Copy exact node coordinates, routes, lanes, icons, and labels from `visuals-branding-design/cartography/maps/rt-p01..rt-p09.map.yaml` and attach the `linkRef` bindings specified in Spec Section 3.3.

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/cartography-links.test.mjs`
Expected: PASS (1 passing).

- [ ] **Step 6: Commit**

```powershell
git add src/data/cartography/ tests/cartography-links.test.mjs; git commit -m "feat(cartography): add link registry and all 11 declarative hex-lace maps"
```

---

### Task 4: Presentational `HexMapSvg` & Responsive `CartographyLegend` Components

**Files:**
- Create: `src/components/cartography/HexMapSvg.tsx`
- Create: `src/components/cartography/CartographyLegend.tsx`
- Modify: `src/index.css`
- Test: `tests/cartography-components.test.mjs`

**Interfaces:**
- Consumes: `src/cartography/types.ts`, `CARTOGRAPHY_TOKENS`, `STATION_ICONS`, `computeMapLayout`, `linkRegistry`.
- Produces:
  - `HexMapSvg: React.FC<{ spec: HexMapSpec; theme?: ThemeMode; activeTargetId?: string | null; onHoverTarget?: (info: { id: string; sourceLabel: string; target: LinkTarget } | null) => void; onNavigateInternal?: (to: string) => void; canTriggerClick?: () => boolean; className?: string; style?: React.CSSProperties }>`
  - `CartographyLegend: React.FC<{ theme?: ThemeMode; compact?: boolean }>`

- [ ] **Step 1: Write the failing test in `tests/cartography-components.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers.mjs';

test('HexMapSvg scopes defs IDs per instance, renders native links, and legend covers all families/kinds', async () => {
  const { HexMapSvg } = await loadTsModule('src/components/cartography/HexMapSvg.tsx');
  const { CartographyLegend } = await loadTsModule('src/components/cartography/CartographyLegend.tsx');
  const { getHexMapById } = await loadTsModule('src/data/cartography/index.ts');
  const { CARTOGRAPHY_TOKENS } = await loadTsModule('src/cartography/tokens.ts');

  const p01 = getHexMapById('rt-p01-profile-declaration');
  const subjects = getHexMapById('rt-patterns-profile-subjects');

  // Review Focus #3: two concurrent maps must not share mask/gradient IDs
  const html = renderToStaticMarkup(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(HexMapSvg, { spec: p01 }),
      React.createElement(HexMapSvg, { spec: subjects }),
    ),
  );
  const maskIds = [...html.matchAll(/<mask[^>]+id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(maskIds.length, 2);
  assert.notEqual(maskIds[0], maskIds[1]);

  assert.match(html, /href="#\/patterns\/rt-p02"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /aria-label=/);

  const legendHtml = renderToStaticMarkup(React.createElement(CartographyLegend, {}));
  for (const fam of Object.values(CARTOGRAPHY_TOKENS.families)) {
    assert.ok(legendHtml.includes(fam.label), `Legend missing family ${fam.label}`);
  }
  for (const kind of Object.values(CARTOGRAPHY_TOKENS.node_kinds)) {
    assert.ok(legendHtml.includes(kind.label), `Legend missing kind ${kind.label}`);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/cartography-components.test.mjs`
Expected: FAIL because `HexMapSvg.tsx` and `CartographyLegend.tsx` do not exist.

- [ ] **Step 3: Implement `src/components/cartography/HexMapSvg.tsx`, `CartographyLegend.tsx`, and focus CSS in `src/index.css`**

In `HexMapSvg.tsx`:
- Memoize `computeMapLayout(spec, CARTOGRAPHY_TOKENS)`.
- Derive unique `<radialGradient id={`mesh-vignette-${safeId}`}>` and `<mask id={`mesh-fade-mask-${safeId}`}>` from `React.useId().replace(/:/g, '')`.
- Render all 5 layers cleanly with React SVG elements (render `STATION_ICONS[kind]` primitives via a small helper — zero `dangerouslySetInnerHTML`).
- Wrap interactive stations (`r = 26` transparent hit circle) and interactive edges (`strokeWidth = 18` transparent hit path + label bounding hit box) in `<a className="hexmap-link" href={...}>` with descriptive `aria-label`. For `internal` targets (`href={`#${target.to}`}`), intercept unmodified primary clicks (`!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0`), check `canTriggerClick?.() ?? true`, prevent default, and invoke `onNavigateInternal?.(target.to)`.
- Highlight the `activeTargetId` element with a focus halo and dim non-active edges to `opacity: 0.45`.
- Support `node.detached` dashed outer rim on `RT-P10` in the overview map.

In `CartographyLegend.tsx`:
- Render semantic families, 4 line styles (`declared`, `inferred`, `transport`, `deprecated`), and 14 station glyphs (using `STATION_ICONS`) in a responsive CSS grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`).

In `src/index.css`:
- Add `.hexmap-link:focus-visible` outline styling and `@media (prefers-reduced-motion: reduce)` rule for transitions inside `.hexmap-link`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/cartography-components.test.mjs`
Expected: PASS (1 passing).

- [ ] **Step 5: Commit**

```powershell
git add src/components/cartography/HexMapSvg.tsx src/components/cartography/CartographyLegend.tsx src/index.css tests/cartography-components.test.mjs; git commit -m "feat(cartography): add HexMapSvg and responsive CartographyLegend components"
```

---

### Task 5: Dynamic-Width Viewport Helpers & `InteractiveHexMap` Component

**Files:**
- Create: `src/cartography/viewport.ts`
- Create: `src/components/cartography/InteractiveHexMap.tsx`
- Test: `tests/cartography-viewport.test.mjs`

**Interfaces:**
- Consumes: `src/data/cartography/index.ts` (`getHexMapById`), `src/components/cartography/HexMapSvg.tsx`, `src/components/cartography/CartographyLegend.tsx`, `react-router-dom` (`useNavigate`).
- Produces:
  - `MIN_LEGIBLE_SCALE = 0.68`, `MIN_ZOOM = 0.5`, `MAX_ZOOM = 2.0`, `TAP_MOVE_THRESHOLD_PX = 8`
  - `clampZoom(value: number): number`
  - `isTapGesture(start: { x: number; y: number } | null, end: { x: number; y: number }): boolean`
  - `computeViewportLayout(opts: { containerWidth: number; mapWidth: number; mapHeight: number; zoomMode: 'auto' | 'fit' | 'manual'; zoomFactor: number }): { renderWidth: number; renderHeight: number; isScrollable: boolean; effectiveScale: number }`
  - `InteractiveHexMap: React.FC<{ mapId: string; initialView?: 'auto' | 'fit'; compact?: boolean; showLegendDefault?: boolean }>`

- [ ] **Step 1: Write the failing test in `tests/cartography-viewport.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers.mjs';

test('viewport helpers maintain 0.68 legibility floor on phones and discriminate pan vs tap', async () => {
  const {
    MIN_LEGIBLE_SCALE,
    clampZoom,
    isTapGesture,
    computeViewportLayout,
  } = await loadTsModule('src/cartography/viewport.ts');

  assert.equal(MIN_LEGIBLE_SCALE, 0.68);
  assert.equal(clampZoom(0.1), 0.5);
  assert.equal(clampZoom(3.5), 2.0);
  assert.equal(clampZoom(1.25), 1.25);

  // Review Focus #4: wide overview map on 360px phone must switch to scrollable legible width
  const phoneWide = computeViewportLayout({
    containerWidth: 360,
    mapWidth: 1050,
    mapHeight: 600,
    zoomMode: 'auto',
    zoomFactor: 1,
  });
  assert.equal(phoneWide.isScrollable, true);
  assert.equal(phoneWide.renderWidth, Math.round(1050 * 0.68));
  assert.ok(phoneWide.effectiveScale >= 0.68);

  // Compact map on 360px phone fits cleanly without horizontal scrolling
  const phoneCompact = computeViewportLayout({
    containerWidth: 360,
    mapWidth: 480,
    mapHeight: 320,
    zoomMode: 'auto',
    zoomFactor: 1,
  });
  assert.equal(phoneCompact.isScrollable, false);
  assert.equal(phoneCompact.renderWidth, 360);

  // Explicit 'fit' mode (Home preview card) fits container without scrollbar
  const homePreview = computeViewportLayout({
    containerWidth: 420,
    mapWidth: 1050,
    mapHeight: 600,
    zoomMode: 'fit',
    zoomFactor: 1,
  });
  assert.equal(homePreview.isScrollable, false);
  assert.equal(homePreview.renderWidth, 420);

  // Drag-vs-tap discrimination at 8px threshold
  assert.equal(isTapGesture({ x: 100, y: 100 }, { x: 105, y: 105 }), true);
  assert.equal(isTapGesture({ x: 100, y: 100 }, { x: 112, y: 100 }), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/cartography-viewport.test.mjs`
Expected: FAIL because `src/cartography/viewport.ts` does not exist.

- [ ] **Step 3: Implement `src/cartography/viewport.ts` and `src/components/cartography/InteractiveHexMap.tsx`**

Implement pure `viewport.ts` calculations matching the assertions above. In `InteractiveHexMap.tsx`:
- Look up `getHexMapById(mapId)`; return `null` cleanly if missing.
- Measure container width via `ResizeObserver` (with safe fallback width when SSR/initial mount).
- Render toolbar with `-`, `Fit`, `100%`, `+`, and `Legend` toggle (plus pan indicator pill when `isScrollable` is true).
- Track `pointerdown`/`pointerup` coordinates via refs and pass `canTriggerClick={() => wasTapRef.current}` into `HexMapSvg`.
- Render fixed-height bottom destination status bar (`min-h-[44px]`) showing active hover/focus target badge (`Pattern → ...` or `External Spec ↗ ...`) and description, or idle prompt when inactive.
- Toggle `CartographyLegend` below the status bar when opened.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/cartography-viewport.test.mjs`
Expected: PASS (1 passing).

- [ ] **Step 5: Commit**

```powershell
git add src/cartography/viewport.ts src/components/cartography/InteractiveHexMap.tsx tests/cartography-viewport.test.mjs; git commit -m "feat(cartography): add responsive viewport scaling and InteractiveHexMap"
```

---

### Task 6: Portal Integration, Static SVG Export Script & Full Verification

**Files:**
- Modify: `src/types/index.ts`
- Modify: `src/data/patterns.ts`
- Modify: `src/components/patterns/PatternDiagramViewer.tsx`
- Modify: `src/pages/PatternsPage.tsx`
- Modify: `src/pages/PatternDetailPage.tsx`
- Modify: `src/components/home/OverviewNarrativeSection.tsx`
- Create: `scripts/export-pattern-svgs.mjs`
- Modify: `package.json`
- Modify: `public/assets/patterns/*.svg` (all 11 SVG files regenerated)
- Modify: `tests/patterns.test.mjs`
- Modify: `tests/assets.test.mjs`

**Interfaces:**
- Consumes: `serializeMapToSvg`, `ALL_HEX_MAP_IDS`, `getHexMapById`, `InteractiveHexMap`.
- Produces: Full portal integration on Home, `#/patterns`, and `#/patterns/:id`; `npm run cartography:export`; `npm test`; regenerated `public/assets/patterns/*.svg`.

- [ ] **Step 1: Write/update failing assertions in `tests/patterns.test.mjs` and `tests/assets.test.mjs`**

In `tests/patterns.test.mjs`:
- Assert `patternsOverviewMeta.overviewMapId === 'rt-patterns-overview'` and `patternsOverviewMeta.subjectsMapId === 'rt-patterns-profile-subjects'`, both resolving via `getHexMapById`.
- Assert each `rt-p01`–`rt-p09` has a valid `mapId` resolving via `getHexMapById`, while `rt-p10` preserves `mapId === undefined`, `svgPath === undefined`, and `textDiagram` populated (Review Focus #5).

In `tests/assets.test.mjs`:
- Assert every file in `patternSvgs` (all 11 `.svg` files) contains `id="layer-tullegrond"` and `id="layer-stations"` (confirming static exports are regenerated from the hex-lace renderer rather than legacy Inkscape files).

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/patterns.test.mjs tests/assets.test.mjs`
Expected: FAIL on missing `overviewMapId`/`subjectsMapId`/`mapId` and legacy Inkscape SVGs lacking `layer-tullegrond`.

- [ ] **Step 3: Wire portal types, data, components, and static SVG export script**

1. `src/types/index.ts`: Add `mapId?: string;` to `PatternItem`.
2. `src/data/patterns.ts`: Add `overviewMapId: 'rt-patterns-overview'` and `subjectsMapId: 'rt-patterns-profile-subjects'` to `patternsOverviewMeta`; add `mapId` to `rt-p01`–`rt-p09` (`rt-p10` leaves `mapId` undefined).
3. `src/components/patterns/PatternDiagramViewer.tsx`: Accept optional `mapId?: string` and `secondaryMapId?: string`. When the active view has a valid `getHexMapById(activeMapId)`, render `<InteractiveHexMap mapId={activeMapId} />`; otherwise fall back cleanly to `svgPath` (`<img>`) or `textDiagram` (`CodeBlock`).
4. `src/pages/PatternsPage.tsx` & `src/pages/PatternDetailPage.tsx`: Pass `mapId` / `secondaryMapId` props into `PatternDiagramViewer`.
5. `src/components/home/OverviewNarrativeSection.tsx`: Replace the `<Link to="/patterns"><img ... /></Link>` wrapper inside the Master Map card with `<InteractiveHexMap mapId="rt-patterns-overview" initialView="fit" compact />` (keeping the `Inspect Interactive Overview` header link to `/patterns`).
6. `scripts/export-pattern-svgs.mjs` & `package.json`: Add script using `esbuild` (same pattern as `tests/helpers.mjs`) to compile `src/cartography/svgSerializer.ts` + `src/data/cartography/index.ts` and write all 11 light-theme `.svg` files into `public/assets/patterns/`. Add `"test": "node --test tests/*.test.mjs"` and `"cartography:export": "node scripts/export-pattern-svgs.mjs"` to `package.json`.

- [ ] **Step 4: Run export script, full test suite, and `npm run verify`**

Run:
```powershell
npm run cartography:export; npm test; npm run verify
```
Expected: All 11 static SVGs regenerated in `public/assets/patterns/`, all test files under `tests/*.test.mjs` PASS, and `npm run verify` exits 0.

- [ ] **Step 5: Verify responsive rendering and click redirects in `npm run preview`**

Start `npm run preview` and inspect in a real browser across `1440px`, `768px`, and `375px` viewports:
- Home page (`#/`): Master Map fits inside the 5-column card; clicking `RT-P04` navigates to `#/patterns/rt-p04`; clicking `RFC 9264` opens `https://www.rfc-editor.org/info/rfc9264`.
- Patterns page (`#/patterns`): Switching between `RT-Patterns Overview` and `Resource vs. Representation Profiling` works; on `375px`, Master Map enters touch-scrollable legible mode (`0.68` floor), legend grid stacks cleanly to 1 column, and pan gestures do not accidentally fire links.
- Pattern detail pages (`#/patterns/rt-p01`–`#/patterns/rt-p09`, `#/patterns/rt-p10`): Hex-lace stations and `rel=` edges highlight on hover/focus, status strip updates cleanly, internal cross-pattern links navigate via `HashRouter`, and `RT-P10` renders its text diagram unchanged.

- [ ] **Step 6: Commit**

```powershell
git add package.json scripts/export-pattern-svgs.mjs src/ public/assets/patterns/ tests/patterns.test.mjs tests/assets.test.mjs; git commit -m "feat(patterns): integrate interactive 60-degree hex-lace pattern maps"
```
