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

function createMockCanvasContext() {
  const ops = [];
  const checkFinite = (fnName, args) => {
    for (const arg of args) {
      assert.equal(
        Number.isFinite(arg),
        true,
        `Non-finite argument in ctx.${fnName}(${args.join(', ')})`,
      );
    }
    ops.push(fnName);
  };

  return {
    ops,
    ctx: {
      strokeStyle: '#000000',
      fillStyle: '#000000',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      save() {
        ops.push('save');
      },
      restore() {
        ops.push('restore');
      },
      clearRect(...args) {
        checkFinite('clearRect', args);
      },
      setTransform(...args) {
        checkFinite('setTransform', args);
      },
      translate(...args) {
        checkFinite('translate', args);
      },
      scale(...args) {
        checkFinite('scale', args);
      },
      beginPath() {
        ops.push('beginPath');
      },
      closePath() {
        ops.push('closePath');
      },
      moveTo(...args) {
        checkFinite('moveTo', args);
      },
      lineTo(...args) {
        checkFinite('lineTo', args);
      },
      quadraticCurveTo(...args) {
        checkFinite('quadraticCurveTo', args);
      },
      arc(...args) {
        checkFinite('arc', args);
      },
      stroke() {
        ops.push('stroke');
      },
      fill() {
        ops.push('fill');
      },
    },
  };
}

test('src/lace pure TypeScript modules have zero React or DOM dependencies', () => {
  for (const rel of ['src/lace/medallion.ts', 'src/lace/animator.ts']) {
    const content = fs.readFileSync(path.resolve(REPO_ROOT, rel), 'utf8');
    assert.doesNotMatch(content, /from\s+['"]react['"]/);
    assert.doesNotMatch(content, /\b(window|document|HTMLElement|ResizeObserver)\b/);
  }
});

test('buildMedallionGeometry produces expected Bruges Schelprand counts, bounds, and sorting', async () => {
  const { buildMedallionGeometry, CENTER } = await loadTsModule('src/lace/medallion.ts');
  const geom = buildMedallionGeometry();

  assert.equal(geom.centerPts.length, 288);
  assert.equal(geom.outerPts.length, 288);
  assert.equal(geom.innerPts.length, 288);
  assert.equal(geom.crossTicks.length, 288);
  assert.equal(geom.picots.length, 72);

  assert.ok(
    geom.meshSegments.length > 100,
    `Expected > 100 meshSegments, got ${geom.meshSegments.length}`,
  );
  assert.ok(geom.pinNodes.length > 50, `Expected > 50 pinNodes, got ${geom.pinNodes.length}`);
  assert.ok(
    geom.anchorBeads.length > 20,
    `Expected > 20 anchorBeads, got ${geom.anchorBeads.length}`,
  );
  assert.ok(geom.spiders.length > 10, `Expected > 10 spiders, got ${geom.spiders.length}`);

  for (const spider of geom.spiders) {
    assert.equal(spider.legs.length, 6, 'Each spinnen spider must have 6 radial legs');
  }

  const assertPointBounded = (pt, label) => {
    assert.ok(
      Number.isFinite(pt.x) && Number.isFinite(pt.y),
      `${label} must have finite coordinates`,
    );
    assert.ok(
      pt.x >= -CENTER && pt.x <= CENTER && pt.y >= -CENTER && pt.y <= CENTER,
      `${label} coordinate (${pt.x}, ${pt.y}) out of [-${CENTER}, ${CENTER}] bounds`,
    );
  };

  for (const pt of geom.outerPts) assertPointBounded(pt, 'outerPts');
  for (const pt of geom.innerPts) assertPointBounded(pt, 'innerPts');
  for (const picot of geom.picots) assertPointBounded(picot.tip, 'picot.tip');
  for (const pt of geom.pinNodes) assertPointBounded(pt, 'pinNodes');
  for (const pt of geom.anchorBeads) assertPointBounded(pt, 'anchorBeads');
  for (const spider of geom.spiders) assertPointBounded(spider.center, 'spider.center');

  for (let i = 1; i < geom.meshSegments.length; i += 1) {
    assert.ok(
      geom.meshSegments[i - 1].dist >= geom.meshSegments[i].dist,
      'meshSegments must be sorted outer-to-inner (dist descending)',
    );
  }
  for (let i = 1; i < geom.spiders.length; i += 1) {
    assert.ok(
      geom.spiders[i - 1].dist >= geom.spiders[i].dist,
      'spiders must be sorted outer-to-inner (dist descending)',
    );
  }
});

test('computeBuildupStages progresses monotonically across stages', async () => {
  const { computeBuildupStages } = await loadTsModule('src/lace/animator.ts');

  const s0 = computeBuildupStages(0);
  assert.deepEqual(s0, { rails: 0, lintkant: 0, mesh: 0, spiders: 0 });

  const sEarly = computeBuildupStages(0.15);
  assert.ok(sEarly.rails > 0 && sEarly.rails < 1);
  assert.equal(sEarly.lintkant, 0);
  assert.equal(sEarly.mesh, 0);
  assert.equal(sEarly.spiders, 0);

  const sMid = computeBuildupStages(0.5);
  assert.equal(sMid.rails, 1);
  assert.ok(sMid.lintkant > 0.5 && sMid.lintkant < 1);
  assert.ok(sMid.mesh > 0 && sMid.mesh < 1);
  assert.equal(sMid.spiders, 0);

  const sLate = computeBuildupStages(0.85);
  assert.equal(sLate.rails, 1);
  assert.equal(sLate.lintkant, 1);
  assert.equal(sLate.mesh, 1);
  assert.ok(sLate.spiders > 0 && sLate.spiders < 1);

  const sDone = computeBuildupStages(1);
  assert.deepEqual(sDone, { rails: 1, lintkant: 1, mesh: 1, spiders: 1 });
  assert.deepEqual(computeBuildupStages(1.4), { rails: 1, lintkant: 1, mesh: 1, spiders: 1 });
});

test('drawMedallionFrame emits finite Canvas 2D operations scaling cleanly by stage progress', async () => {
  const { getMedallionGeometry } = await loadTsModule('src/lace/medallion.ts');
  const { drawMedallionFrame } = await loadTsModule('src/lace/animator.ts');
  const geom = getMedallionGeometry();

  const mockInvalid = createMockCanvasContext();
  drawMedallionFrame(mockInvalid.ctx, geom, 1, { size: 0, dpr: 2 });
  assert.equal(mockInvalid.ops.length, 0);

  const mockEarly = createMockCanvasContext();
  drawMedallionFrame(mockEarly.ctx, geom, 0.15, { size: 320, dpr: 2 });

  const mockMid = createMockCanvasContext();
  drawMedallionFrame(mockMid.ctx, geom, 0.65, { size: 320, dpr: 2 });

  const mockFull = createMockCanvasContext();
  drawMedallionFrame(mockFull.ctx, geom, 1, { size: 320, dpr: 2 });

  assert.ok(mockEarly.ops.length > 10);
  assert.ok(mockMid.ops.length > mockEarly.ops.length);
  assert.ok(mockFull.ops.length > mockMid.ops.length);
  assert.ok(mockFull.ops.includes('quadraticCurveTo'), 'Full frame must draw picots');
  assert.ok(mockFull.ops.includes('arc'), 'Full frame must draw beads and pins');
});

test('LaceBackdrop renders fixed corner medallion canvases and App mounts it above translucent heroes', async () => {
  const { LaceBackdrop } = await loadReactTsxModule('src/components/layout/LaceBackdrop.tsx');
  const html = renderToStaticMarkup(React.createElement(LaceBackdrop));

  assert.match(html, /data-testid="lace-backdrop"/);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /data-lace-slot="top-right"/);
  assert.match(html, /data-lace-slot="bottom-left"/);

  const appSrc = fs.readFileSync(path.resolve(REPO_ROOT, 'src/App.tsx'), 'utf8');
  assert.match(appSrc, /LaceBackdrop/);

  const heroFiles = [
    'src/components/home/HeroBanner.tsx',
    'src/pages/PatternsPage.tsx',
    'src/pages/PatternDetailPage.tsx',
    'src/pages/ToolsPage.tsx',
    'src/pages/ToolDetailPage.tsx',
    'src/pages/SemanticAssetsPage.tsx',
    'src/pages/CommunityPage.tsx',
  ];

  for (const rel of heroFiles) {
    const content = fs.readFileSync(path.resolve(REPO_ROOT, rel), 'utf8');
    assert.match(
      content,
      /bg-surface-container-low\/80/,
      `${rel} hero band should use bg-surface-container-low/80 so top-right lace shows through`,
    );
  }
});
