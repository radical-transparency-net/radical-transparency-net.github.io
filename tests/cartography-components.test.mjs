import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';
import { loadTsModule } from './helpers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

/**
 * Compile a React TSX module while aliasing React and JSX runtime imports back to
 * the test process's single React instance so hooks (useId, useMemo, useState) work under SSR.
 */
async function loadReactTsxModule(relPath) {
  const pkgUrl = pathToFileURL(path.resolve(REPO_ROOT, 'package.json')).href;
  const reactKeys = Object.keys(React).filter(
    (k) => /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) && k !== 'default',
  );

  const sharedReactPlugin = {
    name: 'shared-react-singleton',
    setup(b) {
      b.onResolve({ filter: /^react(\/jsx-runtime|\/jsx-dev-runtime)?$/ }, (args) => ({
        path: args.path,
        namespace: 'shared-react',
      }));
      b.onLoad({ filter: /.*/, namespace: 'shared-react' }, (args) => {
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
    plugins: [sharedReactPlugin],
  });
  const code = result.outputFiles[0].text;
  const encoded = Buffer.from(code, 'utf8').toString('base64');
  return import(`data:text/javascript;base64,${encoded}`);
}

const decodeHtmlEntities = (html) =>
  html
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'");

test('HexMapSvg scopes defs IDs per instance, renders native links, and legend covers all families/kinds', async () => {
  const { HexMapSvg } = await loadReactTsxModule('src/components/cartography/HexMapSvg.tsx');
  const { CartographyLegend } = await loadReactTsxModule(
    'src/components/cartography/CartographyLegend.tsx',
  );
  const { getHexMapById } = await loadTsModule('src/data/cartography/index.ts');
  const { CARTOGRAPHY_TOKENS } = await loadTsModule('src/cartography/tokens.ts');

  const p01 = getHexMapById('rt-p01-profile-declaration');
  const p02 = getHexMapById('rt-p02-profile-composition');

  // Review Focus #3: two concurrent maps must not share mask/gradient IDs
  const html = renderToStaticMarkup(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(HexMapSvg, { spec: p01 }),
      React.createElement(HexMapSvg, { spec: p02 }),
    ),
  );
  const maskIds = [...html.matchAll(/<mask[^>]+id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(maskIds.length, 2);
  assert.notEqual(maskIds[0], maskIds[1]);
  assert.match(maskIds[0], /^mesh-fade-mask-/);
  assert.match(maskIds[1], /^mesh-fade-mask-/);

  const gradIds = [...html.matchAll(/<radialGradient[^>]+id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(gradIds.length, 2);
  assert.notEqual(gradIds[0], gradIds[1]);
  assert.match(gradIds[0], /^mesh-vignette-/);
  assert.match(gradIds[1], /^mesh-vignette-/);

  assert.ok(html.includes(`mask="url(#${maskIds[0]})"`));
  assert.ok(html.includes(`mask="url(#${maskIds[1]})"`));

  assert.match(html, /href="#\/patterns\/rt-p02"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /aria-label="[^"]*\(opens in new tab\)"/);

  const legendHtml = renderToStaticMarkup(React.createElement(CartographyLegend, {}));
  const legendText = decodeHtmlEntities(legendHtml);
  for (const fam of Object.values(CARTOGRAPHY_TOKENS.families)) {
    assert.ok(legendText.includes(fam.label), `Legend missing family ${fam.label}`);
    assert.ok(
      legendText.includes(`title="${fam.relations.join(', ')}"`),
      `Legend missing relation title tooltip for ${fam.label}`,
    );
  }
  for (const st of Object.values(CARTOGRAPHY_TOKENS.styles)) {
    assert.ok(legendText.includes(st.label), `Legend missing style ${st.label}`);
  }
  for (const kind of Object.values(CARTOGRAPHY_TOKENS.node_kinds)) {
    assert.ok(legendText.includes(kind.label), `Legend missing kind ${kind.label}`);
  }
  assert.match(legendHtml, /grid-cols-1/);
  assert.match(legendHtml, /sm:grid-cols-2/);
  assert.match(legendHtml, /lg:grid-cols-3/);
});

test('HexMapSvg renders 5 layers, hit targets, active dimming, detached rim, dark theme, and clean CSS', async () => {
  const { HexMapSvg, handleHexLinkClick } = await loadReactTsxModule(
    'src/components/cartography/HexMapSvg.tsx',
  );
  const { CartographyLegend } = await loadReactTsxModule(
    'src/components/cartography/CartographyLegend.tsx',
  );
  const { ALL_HEX_MAP_IDS, getHexMapById } = await loadTsModule('src/data/cartography/index.ts');
  const { linkRegistry } = await loadTsModule('src/data/cartography/linkRegistry.ts');

  const p01 = getHexMapById('rt-p01-profile-declaration');

  // Active edge dims non-active edges to opacity="0.45" and illuminates active edge halo
  const p01ActiveHtml = renderToStaticMarkup(
    React.createElement(HexMapSvg, {
      spec: p01,
      theme: 'dark',
      activeTargetId: 'edge:0',
    }),
  );

  for (const layer of [
    'layer-zones',
    'layer-tullegrond',
    'layer-edges',
    'layer-stations',
    'layer-labels',
  ]) {
    assert.ok(p01ActiveHtml.includes(layer), `Missing layer ${layer}`);
  }

  assert.match(p01ActiveHtml, /class="hexmap-link"/);
  assert.match(p01ActiveHtml, /r="26"/, 'Missing r=26 station hit circle');
  assert.match(p01ActiveHtml, /stroke-width="18"/, 'Missing stroke-width=18 edge hit path');
  assert.match(p01ActiveHtml, /<rect[^>]+rx="4"[^>]+fill="transparent"/, 'Missing edge label hit rect');
  assert.match(p01ActiveHtml, /opacity="0\.45"/, 'Non-active edges must dim to 0.45');
  assert.match(p01ActiveHtml, /hexmap-focus-halo/, 'Active target must render focus halo');
  assert.match(p01ActiveHtml, /#0b1c30/, 'Dark theme must use dark surface background');
  assert.doesNotMatch(p01ActiveHtml, /NaN|Infinity|undefined/);

  // Every map renders cleanly via React HexMapSvg without non-finite coordinates
  for (const mapId of ALL_HEX_MAP_IDS) {
    const mapSvg = renderToStaticMarkup(
      React.createElement(HexMapSvg, { spec: getHexMapById(mapId) }),
    );
    assert.doesNotMatch(mapSvg, /NaN|Infinity|undefined/, `Non-finite output on ${mapId}`);
  }

  // Detached station rim rendering
  const detachedSpec = {
    id: 'detached-fixture',
    title: 'Detached Fixture',
    nodes: {
      detached_node: {
        col: 2,
        row: 0,
        kind: 'linkset',
        detached: true,
        label: '<detached>',
        label_pos: 'E',
      },
    },
    edges: [],
  };
  const detachedHtml = renderToStaticMarkup(React.createElement(HexMapSvg, { spec: detachedSpec }));
  assert.match(detachedHtml, /node-hex-detached/);
  assert.match(detachedHtml, /stroke-dasharray="4 3"/);

  // Zero dangerouslySetInnerHTML in component sources
  const hexMapSrc = fs.readFileSync(
    path.resolve(REPO_ROOT, 'src/components/cartography/HexMapSvg.tsx'),
    'utf8',
  );
  assert.doesNotMatch(hexMapSrc, /dangerouslySetInnerHTML/);

  // Compact dark legend still includes all labels
  const compactLegend = renderToStaticMarkup(
    React.createElement(CartographyLegend, { theme: 'dark', compact: true }),
  );
  assert.match(compactLegend, /Conformity &amp; Typing/);
  assert.match(compactLegend, /Web Resource/);

  // Click interception contract: internal unmodified primary click vs modifiers vs drag suppression
  let navigatedTo = null;
  let prevented = false;
  const makeEvent = (overrides = {}) => ({
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    button: 0,
    preventDefault: () => {
      prevented = true;
    },
    ...overrides,
  });

  handleHexLinkClick(makeEvent(), linkRegistry['rt-p02'], {
    canTriggerClick: () => true,
    onNavigateInternal: (to) => {
      navigatedTo = to;
    },
  });
  assert.equal(prevented, true);
  assert.equal(navigatedTo, '/patterns/rt-p02');

  // Modifier click preserves native browser tab behavior
  navigatedTo = null;
  prevented = false;
  handleHexLinkClick(makeEvent({ ctrlKey: true }), linkRegistry['rt-p02'], {
    canTriggerClick: () => true,
    onNavigateInternal: (to) => {
      navigatedTo = to;
    },
  });
  assert.equal(prevented, false);
  assert.equal(navigatedTo, null);

  // Drag gesture (>8px pan) suppresses click navigation even on external links
  navigatedTo = null;
  prevented = false;
  handleHexLinkClick(makeEvent(), linkRegistry['rfc-6906'], {
    canTriggerClick: () => false,
    onNavigateInternal: (to) => {
      navigatedTo = to;
    },
  });
  assert.equal(prevented, true);
  assert.equal(navigatedTo, null);

  // Standalone <HexMapSvg> without onNavigateInternal preserves native #<to> hash navigation
  prevented = false;
  handleHexLinkClick(makeEvent(), linkRegistry['rt-p02'], {
    canTriggerClick: () => true,
  });
  assert.equal(prevented, false);

  // Drag suppression still cancels native navigation even when onNavigateInternal is omitted
  prevented = false;
  handleHexLinkClick(makeEvent(), linkRegistry['rt-p02'], {
    canTriggerClick: () => false,
  });
  assert.equal(prevented, true);

  // Focus-visible and reduced-motion CSS guards
  const css = fs.readFileSync(path.resolve(REPO_ROOT, 'src/index.css'), 'utf8');
  assert.match(css, /\.hexmap-link:focus-visible/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});
