import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTsModule } from './helpers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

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

test('geometry handles degenerate fillets, zone variants, upright labels, chevrons, and empty collections', async () => {
  const {
    offsetPolyline,
    buildFilletedPath,
    clipHalfPlanes,
    computeZoneGeometry,
    buildBackdropMesh,
    computeMapLayout,
  } = await loadTsModule('src/cartography/geometry.ts');

  // Corner duplicate still fillets cleanly; 180-degree reversal and coincident points remain finite
  const cornerDup = buildFilletedPath([[0, 0], [60, 0], [60, 0], [60, 60]], 14);
  assert.match(cornerDup.d, /Q\s/);
  assert.doesNotMatch(cornerDup.d, /NaN|Infinity/);

  const reversal = buildFilletedPath([[0, 0], [50, 0], [0, 0]], 14);
  assert.ok(reversal.d.length > 0);
  assert.doesNotMatch(reversal.d, /NaN|Infinity/);

  const coincident = buildFilletedPath([[10, 20], [10, 20], [10, 20]], 14);
  assert.ok(coincident.d.length > 0);
  assert.doesNotMatch(coincident.d, /NaN|Infinity/);

  // Offset polyline preserves length and avoids NaN on duplicate/parallel segments
  const shifted = offsetPolyline([[0, 0], [0, 0], [100, 0]], 9.5);
  assert.equal(shifted.length, 2);
  assert.ok(Math.abs(shifted[0][1] - 9.5) < 1e-6);

  // clipHalfPlanes + computeZoneGeometry for hex, hex_hull, and rect
  const clipped = clipHalfPlanes([
    ['E', [1, 0], 50],
    ['W', [-1, 0], 50],
    ['SE', [0.5, Math.sqrt(3) / 2], 50],
    ['SW', [-0.5, Math.sqrt(3) / 2], 50],
    ['NW', [-0.5, -Math.sqrt(3) / 2], 50],
    ['NE', [0.5, -Math.sqrt(3) / 2], 50],
  ]);
  assert.equal(clipped.points.length, 6);
  assert.ok(clipped.edgeMap.NE && clipped.edgeMap.W);

  const hexZone = computeZoneGeometry(
    { id: 'zh', label: 'HEX', shape: 'hex', shade: 0, center: [2, 1], radius: 1.5, expand: { E: 0.5 } },
    {},
    26,
  );
  assert.equal(hexZone.shape, 'poly');
  assert.ok(hexZone.points.length >= 6);

  const rectZone = computeZoneGeometry(
    { id: 'zr', label: 'RECT', shape: 'rect', shade: 1, cells: [0, 0, 3, 2], label_pos: 'TL' },
    {},
    26,
  );
  assert.equal(rectZone.shape, 'rect');
  assert.ok(rectZone.bounds && rectZone.bounds.width > 0 && rectZone.bounds.height > 0);

  const mesh = buildBackdropMesh(300, 200, 100, 80, 26);
  assert.ok(mesh.meshLines.includes('M '));
  assert.ok(mesh.meshPins.length > 0);

  // Empty map (empty nodes, zones, edges) still produces finite dimensions
  const emptyLayout = computeMapLayout({
    id: 'empty',
    title: 'Empty',
    zones: [],
    nodes: {},
    edges: [],
  });
  assert.ok(emptyLayout.width > 0 && Number.isFinite(emptyLayout.width));
  assert.ok(emptyLayout.height > 0 && Number.isFinite(emptyLayout.height));

  // Westward / upward angled edges keep label angle in (-90, +90], multi-line labels compute yStart,
  // and explicit empty edge label suppresses label output
  const multiLayout = computeMapLayout({
    id: 'multi',
    title: 'Multi',
    zones: [
      { id: 'z1', label: 'LINE 1\nLINE 2', shape: 'rect', shade: 2, cells: [0, 0, 4, 2] },
    ],
    nodes: {
      src: { col: 4, row: 2, kind: 'resource', label: 'line A\nline B', label_pos: 'NE', badge: '1..*' },
      tgt: { col: 0, row: 0, kind: 'version', detached: true, label: '<detached>', label_pos: 'SW' },
    },
    edges: [
      { from: 'src', to: 'tgt', rel: 'rel=latest-version', family: 'lifecycle', label: 'rel=latest-version\n(current)' },
      { from: 'src', to: 'tgt', rel: 'rel=self', family: 'identity', lane: 1, label: '' },
    ],
  });
  assert.equal(multiLayout.edgeLabels.length, 1);
  const el = multiLayout.edgeLabels[0];
  assert.ok(el.angleDeg > -90 && el.angleDeg <= 90);
  assert.deepEqual(el.lines, ['rel=latest-version', '(current)']);
  assert.ok(el.yStart < el.y);
  assert.ok(multiLayout.edges[0].chevrons.length >= 1);
  assert.equal(multiLayout.stations.find((s) => s.id === 'tgt')?.detached, true);
  assert.equal(multiLayout.stations.find((s) => s.id === 'src')?.badge?.text, '1..*');
  assert.equal(multiLayout.zones[0].label?.lines.length, 2);
});

test('serializeMapToSvg handles detached/deprecated rims, XML escaping, multiline tspans, themes, and zero React imports', async () => {
  const { serializeMapToSvg } = await loadTsModule('src/cartography/svgSerializer.ts');

  const svgDark = serializeMapToSvg(
    {
      id: 'escape-test',
      title: 'A & B <Map>',
      zones: [
        { id: 'z1', label: 'CLUSTER & SUITE', shape: 'hex_hull', nodes: ['a', 'b'], pad: 1.0, shade: 1 },
      ],
      nodes: {
        a: { col: 0, row: 0, kind: 'resource', label: '<a&b>\nsecond', label_pos: 'W', detached: true, badge: '1..*' },
        b: { col: 4, row: 0, kind: 'deprecated', label: '<b>', label_pos: 'E' },
      },
      edges: [
        { from: 'a', to: 'b', rel: 'rel=deprecated', family: 'deprecated', style: 'deprecated', label: '«no more»\nredirect' },
      ],
    },
    'dark',
  );

  assert.match(svgDark, /class="node-hex-detached"/);
  assert.match(svgDark, /class="node-hex-deprecated"/);
  assert.match(svgDark, /&lt;a&amp;b&gt;/);
  assert.match(svgDark, /CLUSTER &amp; SUITE/);
  assert.match(svgDark, /<tspan /);
  assert.match(svgDark, /#0b1c30/);
  assert.doesNotMatch(svgDark, /NaN|Infinity|undefined/);

  for (const rel of ['src/cartography/geometry.ts', 'src/cartography/svgSerializer.ts']) {
    const src = fs.readFileSync(path.resolve(REPO_ROOT, rel), 'utf8');
    assert.doesNotMatch(src, /from\s+['"]react['"]/, `${rel} must not import React`);
  }
});
