import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import * as ReactRouterDom from 'react-router-dom';
import { build } from 'esbuild';
import { loadTsModule } from './helpers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

async function loadReactRouterTsxModule(relPath) {
  const pkgUrl = pathToFileURL(path.resolve(REPO_ROOT, 'package.json')).href;
  const reactKeys = Object.keys(React).filter(
    (k) => /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) && k !== 'default',
  );
  const routerKeys = Object.keys(ReactRouterDom).filter(
    (k) => /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) && k !== 'default',
  );

  const sharedDepsPlugin = {
    name: 'shared-react-and-router',
    setup(b) {
      b.onResolve({ filter: /^(react(\/jsx-runtime|\/jsx-dev-runtime)?|react-router-dom)$/ }, (args) => ({
        path: args.path,
        namespace: 'shared-deps',
      }));
      b.onLoad({ filter: /.*/, namespace: 'shared-deps' }, (args) => {
        if (args.path === 'react') {
          return {
            contents: [
              `import { createRequire } from 'node:module';`,
              `const require = createRequire(${JSON.stringify(pkgUrl)});`,
              `const mod = require('react');`,
              `export default mod;`,
              `export const { ${reactKeys.join(', ')} } = mod;`,
            ].join('\n'),
            loader: 'js',
          };
        }
        if (args.path === 'react-router-dom') {
          return {
            contents: [
              `import { createRequire } from 'node:module';`,
              `const require = createRequire(${JSON.stringify(pkgUrl)});`,
              `const mod = require('react-router-dom');`,
              `export default mod;`,
              `export const { ${routerKeys.join(', ')} } = mod;`,
            ].join('\n'),
            loader: 'js',
          };
        }
        return {
          contents: [
            `import { createRequire } from 'node:module';`,
            `const require = createRequire(${JSON.stringify(pkgUrl)});`,
            `const mod = require(${JSON.stringify(args.path)});`,
            `export default mod;`,
            `export const { jsx, jsxs, Fragment, jsxDEV } = mod;`,
          ].join('\n'),
          loader: 'js',
        };
      });
    },
  };

  const entry = path.resolve(REPO_ROOT, relPath);
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    logLevel: 'silent',
    plugins: [sharedDepsPlugin],
  });
  const code = result.outputFiles[0].text;
  const encoded = Buffer.from(code, 'utf8').toString('base64');
  return import(`data:text/javascript;base64,${encoded}`);
}

test('viewport helpers maintain 0.68 legibility floor on phones and discriminate pan vs tap', async () => {
  const {
    MIN_LEGIBLE_SCALE,
    MIN_ZOOM,
    MAX_ZOOM,
    TAP_MOVE_THRESHOLD_PX,
    clampZoom,
    isTapGesture,
    computeViewportLayout,
  } = await loadTsModule('src/cartography/viewport.ts');

  assert.equal(MIN_LEGIBLE_SCALE, 0.68);
  assert.equal(MIN_ZOOM, 0.5);
  assert.equal(MAX_ZOOM, 2.0);
  assert.equal(TAP_MOVE_THRESHOLD_PX, 8);
  assert.equal(clampZoom(0.1), 0.5);
  assert.equal(clampZoom(3.5), 2.0);
  assert.equal(clampZoom(1.25), 1.25);
  assert.equal(clampZoom(Number.NaN), 1);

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

  // Manual zoom clamps and toggles scrollability relative to containerWidth
  const manualZoomed = computeViewportLayout({
    containerWidth: 600,
    mapWidth: 1000,
    mapHeight: 500,
    zoomMode: 'manual',
    zoomFactor: 1.5,
  });
  assert.equal(manualZoomed.renderWidth, 1500);
  assert.equal(manualZoomed.renderHeight, 750);
  assert.equal(manualZoomed.isScrollable, true);
  assert.equal(manualZoomed.effectiveScale, 1.5);

  // Unmeasured containerWidth <= 0 yields finite, positive dimensions
  const unmeasured = computeViewportLayout({
    containerWidth: 0,
    mapWidth: 1050,
    mapHeight: 600,
    zoomMode: 'auto',
    zoomFactor: 1,
  });
  assert.equal(unmeasured.renderWidth, 1050);
  assert.equal(unmeasured.renderHeight, 600);
  assert.equal(unmeasured.isScrollable, false);
  assert.equal(unmeasured.effectiveScale, 1);

  // Drag-vs-tap discrimination at 8px threshold
  assert.equal(isTapGesture({ x: 100, y: 100 }, { x: 105, y: 105 }), true);
  assert.equal(isTapGesture({ x: 100, y: 100 }, { x: 108, y: 100 }), true);
  assert.equal(isTapGesture({ x: 100, y: 100 }, { x: 112, y: 100 }), false);
  assert.equal(isTapGesture(null, { x: 112, y: 100 }), true);
});

test('InteractiveHexMap renders toolbar, status strip, optional legend, and handles unknown mapId', async () => {
  const { InteractiveHexMap } = await loadReactRouterTsxModule(
    'src/components/cartography/InteractiveHexMap.tsx',
  );

  const missingHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/' },
      React.createElement(InteractiveHexMap, { mapId: 'does-not-exist' }),
    ),
  );
  assert.equal(missingHtml, '');

  const html = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/' },
      React.createElement(InteractiveHexMap, {
        mapId: 'rt-p07-catalog-assistance',
        initialView: 'fit',
        compact: true,
        showLegendDefault: true,
      }),
    ),
  );

  assert.match(html, /type="button"/);
  assert.match(html, />Fit</);
  assert.match(html, />100%</);
  assert.match(html, />Legend</);
  assert.match(html, /min-h-\[44px\]/);
  assert.match(html, /aria-label="Cartography legend"/);
  assert.match(html, /layer-tullegrond/);
  assert.doesNotMatch(html, /NaN|Infinity|undefined/);
});

test('createTapPanGuard preserves pointer origin across focus on pointerdown and supports keyboard Tab/Enter', async () => {
  const { createTapPanGuard } = await loadTsModule('src/cartography/viewport.ts');

  const guard = createTapPanGuard();
  assert.equal(guard.canTriggerClick(), true);

  // Regression: dragging >8px starting on a focusable <a href> fires focus on pointerdown
  guard.onPointerDown({ x: 100, y: 100 });
  guard.onFocusCapture();
  guard.onPointerMove({ x: 118, y: 100 });
  guard.onPointerUp({ x: 118, y: 100 });
  assert.equal(guard.canTriggerClick(), false, 'Focus during pointerdown must not clear drag origin');
  guard.onClick();
  assert.equal(guard.canTriggerClick(), true, 'Bubbling click resets guard after suppression');

  // Panning >8px and returning near origin still counts as a pan
  guard.onPointerDown({ x: 50, y: 50 });
  guard.onFocusCapture();
  guard.onPointerMove({ x: 75, y: 50 });
  guard.onPointerUp({ x: 52, y: 50 });
  assert.equal(guard.canTriggerClick(), false);

  // Keyboard Tab (focus without active pointer) + Enter restores activation even if prior drag fired no click
  guard.onFocusCapture();
  assert.equal(guard.canTriggerClick(), true);

  guard.onPointerDown({ x: 100, y: 100 });
  guard.onPointerUp({ x: 125, y: 100 });
  assert.equal(guard.canTriggerClick(), false);
  guard.onKeyDownCapture();
  assert.equal(guard.canTriggerClick(), true);

  // Tap <=8px with focus on <a href> still allows click
  guard.onPointerDown({ x: 200, y: 200 });
  guard.onFocusCapture();
  guard.onPointerUp({ x: 204, y: 203 });
  assert.equal(guard.canTriggerClick(), true);
});

test('zoom helpers disable out-of-range steps in fit/auto modes and avoid direction inversion', async () => {
  const {
    ZOOM_STEP,
    canStepZoom,
    stepZoomScale,
    getZoomControlState,
    computeViewportLayout,
  } = await loadTsModule('src/cartography/viewport.ts');
  const { getStatusBadgeClasses } = await loadReactRouterTsxModule(
    'src/components/cartography/InteractiveHexMap.tsx',
  );

  assert.equal(ZOOM_STEP, 0.25);

  // Fit mode with wide map in narrow container -> effectiveScale ~0.34 (< MIN_ZOOM = 0.5)
  const fitSmall = computeViewportLayout({
    containerWidth: 360,
    mapWidth: 1050,
    mapHeight: 600,
    zoomMode: 'fit',
    zoomFactor: 1,
  });
  assert.ok(fitSmall.effectiveScale < 0.5);
  const smallState = getZoomControlState('fit', 1, fitSmall.effectiveScale);
  assert.equal(smallState.atMinZoom, true, 'Zoom-out (-) must be disabled when fit scale < 0.5');
  assert.equal(smallState.atMaxZoom, false);
  assert.equal(canStepZoom(fitSmall.effectiveScale, -1), false);
  assert.equal(canStepZoom(fitSmall.effectiveScale, 1), true);
  assert.equal(stepZoomScale(fitSmall.effectiveScale, -ZOOM_STEP), fitSmall.effectiveScale);
  const steppedInFromSmall = stepZoomScale(fitSmall.effectiveScale, ZOOM_STEP);
  assert.ok(steppedInFromSmall > fitSmall.effectiveScale);
  assert.equal(steppedInFromSmall, 0.59);
  assert.equal(stepZoomScale(0.2, ZOOM_STEP), 0.5);

  // Auto mode with compact map in wide container -> effectiveScale = 2.25 (> MAX_ZOOM = 2.0)
  const autoWide = computeViewportLayout({
    containerWidth: 720,
    mapWidth: 320,
    mapHeight: 240,
    zoomMode: 'auto',
    zoomFactor: 1,
  });
  assert.equal(autoWide.effectiveScale, 2.25);
  const wideState = getZoomControlState('auto', 1, autoWide.effectiveScale);
  assert.equal(wideState.atMinZoom, false);
  assert.equal(wideState.atMaxZoom, true, 'Zoom-in (+) must be disabled when auto scale > 2.0');
  assert.equal(canStepZoom(autoWide.effectiveScale, -1), true);
  assert.equal(canStepZoom(autoWide.effectiveScale, 1), false);
  assert.equal(stepZoomScale(autoWide.effectiveScale, ZOOM_STEP), autoWide.effectiveScale);
  assert.equal(stepZoomScale(autoWide.effectiveScale, -ZOOM_STEP), 2.0);
  assert.equal(stepZoomScale(2.4, -ZOOM_STEP), 2.0);

  // Exact bounds at MIN_ZOOM (0.5) and MAX_ZOOM (2.0) across modes
  assert.equal(getZoomControlState('fit', 1, 0.5).atMinZoom, true);
  assert.equal(getZoomControlState('fit', 1, 0.5).atMaxZoom, false);
  assert.equal(getZoomControlState('auto', 1, 2.0).atMinZoom, false);
  assert.equal(getZoomControlState('auto', 1, 2.0).atMaxZoom, true);
  assert.equal(getZoomControlState('manual', 0.5, 0.5).atMinZoom, true);
  assert.equal(getZoomControlState('manual', 2.0, 2.0).atMaxZoom, true);
  assert.equal(stepZoomScale(1.0, ZOOM_STEP), 1.25);
  assert.equal(stepZoomScale(1.0, -ZOOM_STEP), 0.75);

  // Dark-theme status badges use high-contrast light-on-dark tokens
  assert.match(getStatusBadgeClasses('internal', 'dark'), /text-\[#9fc0ff\]/);
  assert.match(getStatusBadgeClasses('external', 'dark'), /text-\[#72e6c4\]/);
  assert.match(getStatusBadgeClasses('internal', 'light'), /text-secondary/);
  assert.match(getStatusBadgeClasses('external', 'light'), /text-on-tertiary-container/);
});

test('MobileMapOutline renders structured Guided View for multi-tier zoned specs while single-pattern InteractiveHexMap omits it', async () => {
  const { InteractiveHexMap } = await loadReactRouterTsxModule(
    'src/components/cartography/InteractiveHexMap.tsx',
  );
  const { MobileMapOutline, hasMultiTierZones } = await loadReactRouterTsxModule(
    'src/components/cartography/MobileMapOutline.tsx',
  );

  const multiTierSpec = {
    id: 'multi-tier-fixture',
    title: 'Multi-tier Fixture',
    zones: [
      { id: 'z-top', label: 'IETF RFCs', shape: 'hex_hull', nodes: ['rfc_8288'], shade: 0 },
      { id: 'z-suite', label: 'RT PATTERN SUITE', shape: 'hex_hull', nodes: ['rt_p01', 'rt_p10'], shade: 1 },
      { id: 'z-cluster', label: 'PROFILES & LIFECYCLE', shape: 'hex_hull', nodes: ['rt_p01', 'rt_p10'], shade: 2 },
    ],
    nodes: {
      rfc_8288: { col: 0, row: 0, kind: 'concept', label: 'RFC 8288\nWeb Linking', label_pos: 'S', linkRef: 'rfc-8288' },
      rt_p01: { col: 0, row: 4, kind: 'profile', label: 'RT-P01\nProfile Declaration', label_pos: 'S', linkRef: 'rt-p01' },
      rt_p10: { col: 2, row: 4, kind: 'linkset', detached: true, label: 'RT-P10\nDetached Local Storage', label_pos: 'S', linkRef: 'rt-p10' },
    },
    edges: [
      { from: 'rt_p01', to: 'rfc_8288', rel: 'rel=profile', family: 'conformity', linkRef: 'rfc-8288' },
    ],
  };

  assert.equal(hasMultiTierZones(multiTierSpec), true);

  const outlineHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/' },
      React.createElement(MobileMapOutline, { spec: multiTierSpec }),
    ),
  );

  assert.match(outlineHtml, /aria-label="Structured ecosystem overview"/);
  assert.ok(outlineHtml.includes('IETF RFCs'));
  assert.ok(outlineHtml.includes('PROFILES &amp; LIFECYCLE'));
  assert.ok(outlineHtml.includes('href="/patterns/rt-p01"'));
  assert.ok(outlineHtml.includes('href="/patterns/rt-p10"'));
  assert.match(outlineHtml, /target="_blank"/);
  assert.match(outlineHtml, /Detached/);

  const singlePatternHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/patterns/rt-p01' },
      React.createElement(InteractiveHexMap, { mapId: 'rt-p01-profile-declaration' }),
    ),
  );
  assert.doesNotMatch(singlePatternHtml, /Guided View/);
  assert.doesNotMatch(singlePatternHtml, /aria-label="Structured ecosystem overview"/);
});
