import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
      b.onResolve(
        { filter: /^(react(\/jsx-runtime|\/jsx-dev-runtime)?|react-router-dom)$/ },
        (args) => ({
          path: args.path,
          namespace: 'shared-deps',
        }),
      );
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

test('patternsData covers RT-P01 to RT-P10 with valid SVGs, mapIds, anchors, and cross-links', async () => {
  const { patternsOverviewMeta, patternsData, getPatternById, getAdjacentPatterns } =
    await loadTsModule('src/data/patterns.ts');
  const { getHexMapById } = await loadTsModule('src/data/cartography/index.ts');

  const expectedIds = [
    'rt-p01',
    'rt-p02',
    'rt-p03',
    'rt-p04',
    'rt-p05',
    'rt-p06',
    'rt-p07',
    'rt-p08',
    'rt-p09',
    'rt-p10',
  ];

  assert.equal(patternsData.length, 10);
  assert.deepEqual(
    patternsData.map((p) => p.id),
    expectedIds,
  );

  // Case-insensitive lookup and missing slug behavior
  assert.equal(getPatternById('RT-P03')?.code, 'RT-P03');
  assert.equal(getPatternById('missing'), undefined);

  // Adjacent boundaries
  assert.deepEqual(
    {
      prev: getAdjacentPatterns('rt-p01').prev,
      nextId: getAdjacentPatterns('rt-p01').next?.id,
    },
    { prev: null, nextId: 'rt-p02' },
  );
  assert.deepEqual(
    {
      prevId: getAdjacentPatterns('rt-p10').prev?.id,
      next: getAdjacentPatterns('rt-p10').next,
    },
    { prevId: 'rt-p09', next: null },
  );

  // Overview map IDs resolve cleanly
  assert.equal(patternsOverviewMeta.overviewMapId, 'rt-patterns-overview');
  assert.equal(patternsOverviewMeta.subjectsMapId, 'rt-patterns-profile-subjects');
  assert.ok(
    getHexMapById(patternsOverviewMeta.overviewMapId),
    `Missing hex map for overviewMapId: ${patternsOverviewMeta.overviewMapId}`,
  );
  assert.ok(
    getHexMapById(patternsOverviewMeta.subjectsMapId),
    `Missing hex map for subjectsMapId: ${patternsOverviewMeta.subjectsMapId}`,
  );

  // Overview SVGs exist
  for (const rel of [patternsOverviewMeta.overviewSvgPath, patternsOverviewMeta.subjectsSvgPath]) {
    assert.ok(rel.startsWith('./assets/patterns/'), `Expected relative path: ${rel}`);
    assert.equal(fs.existsSync(path.join('public', rel.slice(2))), true, `Missing ${rel}`);
  }

  const validIds = new Set(expectedIds);
  for (const p of patternsData) {
    assert.equal(
      p.respecUrl,
      `https://radical-transparency-net.github.io/spec-linkset-usage-patterns/#${p.id}`,
    );
    assert.ok(p.goal.length > 20);
    assert.ok(p.motivation.length > 20);
    assert.ok(p.encodingSnippet.length > 10);
    for (const relId of p.relatedPatternIds) {
      assert.equal(validIds.has(relId), true, `Invalid relatedPatternId ${relId} on ${p.id}`);
    }

    if (p.id === 'rt-p10') {
      assert.equal(p.mapId, undefined);
      assert.equal(p.svgPath, undefined);
      assert.ok(p.cautionNote && p.cautionNote.length > 20);
      assert.ok(p.textDiagram && p.textDiagram.length > 20);
    } else {
      assert.ok(p.mapId, `Missing mapId on ${p.id}`);
      assert.ok(getHexMapById(p.mapId), `Unresolvable mapId ${p.mapId} on ${p.id}`);
      assert.ok(p.svgPath?.startsWith('./assets/patterns/'), `Missing svgPath on ${p.id}`);
      const fileOnDisk = path.join('public', p.svgPath.slice(2));
      assert.equal(fs.existsSync(fileOnDisk), true, `Missing SVG on disk: ${fileOnDisk}`);
    }
  }
});

test('PatternDiagramViewer, OverviewNarrativeSection, and Pattern pages integrate interactive hex maps with clean fallbacks', async () => {
  const { PatternDiagramViewer } = await loadReactRouterTsxModule(
    'src/components/patterns/PatternDiagramViewer.tsx',
  );
  const { OverviewNarrativeSection } = await loadReactRouterTsxModule(
    'src/components/home/OverviewNarrativeSection.tsx',
  );
  const { PatternsPage } = await loadReactRouterTsxModule('src/pages/PatternsPage.tsx');
  const { PatternDetailPage } = await loadReactRouterTsxModule('src/pages/PatternDetailPage.tsx');
  const { getPatternById } = await loadTsModule('src/data/patterns.ts');

  // 1. Valid mapId renders InteractiveHexMap instead of static <img>
  const interactiveHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/patterns/rt-p01' },
      React.createElement(PatternDiagramViewer, {
        mapId: 'rt-p01-profile-declaration',
        svgPath: './assets/patterns/rt-p01-profile-declaration.svg',
        alt: 'RT-P01 diagram',
      }),
    ),
  );
  assert.match(interactiveHtml, /layer-tullegrond/);
  assert.match(interactiveHtml, /hexmap-link/);
  assert.doesNotMatch(interactiveHtml, /<img\b/);

  // 2. Unknown mapId falls back cleanly to static <img> with responsive class
  const fallbackImgHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/patterns/rt-p01' },
      React.createElement(PatternDiagramViewer, {
        mapId: 'non-existent-map-id',
        svgPath: './assets/patterns/rt-p01-profile-declaration.svg',
        alt: 'Fallback diagram',
      }),
    ),
  );
  assert.match(fallbackImgHtml, /<img[^>]+src="\.\/assets\/patterns\/rt-p01-profile-declaration\.svg"/);
  assert.match(fallbackImgHtml, /class="w-full max-w-full h-auto mx-auto"/);
  assert.doesNotMatch(fallbackImgHtml, /layer-tullegrond/);

  // 3. RT-P10 renders textDiagram unchanged without map or <img>
  const rtP10 = getPatternById('rt-p10');
  const rtP10DetailHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/patterns/rt-p10' },
      React.createElement(
        ReactRouterDom.Routes,
        null,
        React.createElement(ReactRouterDom.Route, {
          path: '/patterns/:id',
          element: React.createElement(PatternDetailPage),
        }),
      ),
    ),
  );
  assert.ok(rtP10?.textDiagram);
  assert.ok(rtP10DetailHtml.includes('filename.ext.ls.json'));
  assert.doesNotMatch(rtP10DetailHtml, /layer-tullegrond/);
  assert.doesNotMatch(rtP10DetailHtml, /<img\b/);

  // 4. RT-P01 detail page renders interactive hex map
  const rtP01DetailHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/patterns/rt-p01' },
      React.createElement(
        ReactRouterDom.Routes,
        null,
        React.createElement(ReactRouterDom.Route, {
          path: '/patterns/:id',
          element: React.createElement(PatternDetailPage),
        }),
      ),
    ),
  );
  assert.match(rtP01DetailHtml, /layer-tullegrond/);
  assert.match(rtP01DetailHtml, /href="#\/patterns\/rt-p02"/);

  // 5. PatternsPage renders interactive overview map with toggle controls
  const patternsPageHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/patterns' },
      React.createElement(PatternsPage),
    ),
  );
  assert.match(patternsPageHtml, /layer-tullegrond/);
  assert.match(patternsPageHtml, /RT-Patterns Overview/);
  assert.match(patternsPageHtml, /Resource vs\. Representation Profiling/);

  // 6. OverviewNarrativeSection stacks Context & Problem Statement above full-width Master Map (auto view)
  const homeOverviewHtml = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/' },
      React.createElement(OverviewNarrativeSection),
    ),
  );
  assert.match(homeOverviewHtml, /layer-tullegrond/);
  assert.match(homeOverviewHtml, /Inspect Interactive Overview/);
  assert.doesNotMatch(homeOverviewHtml, /<img[^>]+rt-patterns-overview\.svg/);

  const problemIdx = homeOverviewHtml.indexOf('Context &amp; Problem Statement');
  const mapIdx = homeOverviewHtml.indexOf('Master Map');
  assert.ok(problemIdx >= 0 && mapIdx > problemIdx, 'Problem Statement must appear above Master Map');

  assert.match(
    homeOverviewHtml,
    /<button[^>]+aria-pressed="false"[^>]*>Fit<\/button>/,
    'OverviewNarrativeSection should use initialView="auto" so Fit is not active by default',
  );

  const overviewNarrativeSrc = fs.readFileSync(
    path.resolve(REPO_ROOT, 'src/components/home/OverviewNarrativeSection.tsx'),
    'utf8',
  );
  assert.match(overviewNarrativeSrc, /mapId="rt-patterns-overview"/);
  assert.match(overviewNarrativeSrc, /initialView="auto"/);
  assert.doesNotMatch(overviewNarrativeSrc, /lg:grid-cols-12[^>]*items-stretch/);
});
