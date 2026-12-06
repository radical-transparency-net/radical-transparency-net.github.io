import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers.mjs';

const CANONICAL_MAP_IDS = [
  'rt-patterns-overview',
  'rt-patterns-profile-subjects',
  'rt-p01-profile-declaration',
  'rt-p02-profile-composition',
  'rt-p03-content-negotiation-menu',
  'rt-p04-no-landing-page-solution',
  'rt-p05-subsetting-api',
  'rt-p06-hostwide-discovery',
  'rt-p07-catalog-assistance',
  'rt-p08-large-linksets',
  'rt-p09-release-links',
];

function estimateLabelBox(label, fontSize) {
  const maxCols = Math.max(...label.lines.map((line) => line.length));
  const width = Math.max(12, maxCols * fontSize * 0.6);
  const height = Math.max(12, label.lines.length * label.lineHeight);
  let x0 = label.x - width / 2;
  if (label.anchor === 'start') {
    x0 = label.x;
  } else if (label.anchor === 'end') {
    x0 = label.x - width;
  }
  const y0 = label.yStart - label.lineHeight * 0.5;
  return { x0, y0, x1: x0 + width, y1: y0 + height };
}

function boxesOverlap(a, b, pad = 2) {
  return (
    a.x0 - pad < b.x1 &&
    a.x1 + pad > b.x0 &&
    a.y0 - pad < b.y1 &&
    a.y1 + pad > b.y0
  );
}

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
  for (const stdRef of [
    'rfc-8288',
    'rfc-9264',
    'rfc-9727',
    'iana-link-relations',
    'fair-signposting',
    'oai-resourcesync',
  ]) {
    assert.ok(overviewRefs.has(stdRef), `Overview map missing standard ${stdRef}`);
  }
});

test('all 11 maps expose canonical IDs, clean non-colliding geometry, and Spec §3 link semantics', async () => {
  const { ALL_HEX_MAP_IDS, hexMapsById, getHexMapById, patternMapSpecs } = await loadTsModule(
    'src/data/cartography/index.ts',
  );
  const { computeMapLayout } = await loadTsModule('src/cartography/geometry.ts');

  assert.deepEqual([...ALL_HEX_MAP_IDS], CANONICAL_MAP_IDS);
  assert.deepEqual(Object.keys(hexMapsById), CANONICAL_MAP_IDS);
  assert.equal(Object.keys(patternMapSpecs).length, 9);
  assert.equal(getHexMapById('rt-p01')?.id, 'rt-p01-profile-declaration');
  assert.equal(getHexMapById('non-existent'), undefined);
  for (const protoKey of ['toString', 'constructor', '__proto__', 'valueOf', 'hasOwnProperty']) {
    assert.equal(
      getHexMapById(protoKey),
      undefined,
      `Prototype key ${protoKey} must return undefined`,
    );
  }

  for (const mapId of ALL_HEX_MAP_IDS) {
    const spec = hexMapsById[mapId];
    assert.equal(spec.id, mapId);
    const layout = computeMapLayout(spec);

    // Every edge path must be finite and non-empty
    for (const edge of layout.edges) {
      assert.ok(edge.pathD.length > 0, `Empty pathD on ${mapId} edge ${edge.from}->${edge.to}`);
      assert.doesNotMatch(edge.pathD, /NaN|Infinity/, `Non-finite pathD on ${mapId}`);
    }

    // No two stations may overlap (center distance >= 56px)
    for (let i = 0; i < layout.stations.length; i++) {
      for (let j = i + 1; j < layout.stations.length; j++) {
        const a = layout.stations[i];
        const b = layout.stations[j];
        const dist = Math.hypot(b.cx - a.cx, b.cy - a.cy);
        assert.ok(
          dist >= 56,
          `Stations ${a.id} and ${b.id} collide in ${mapId} (dist=${dist.toFixed(1)})`,
        );
      }
    }

    // Station labels must not overlap station hex bodies or other station labels
    for (let i = 0; i < layout.nodeLabels.length; i++) {
      const nl = layout.nodeLabels[i];
      const box = estimateLabelBox(nl, 11.5);
      for (const st of layout.stations) {
        const stBox = {
          x0: st.cx - st.radius * 0.85,
          y0: st.cy - st.radius * 0.85,
          x1: st.cx + st.radius * 0.85,
          y1: st.cy + st.radius * 0.85,
        };
        assert.equal(
          boxesOverlap(box, stBox, 0),
          false,
          `Node label "${nl.nodeId}" overlaps station "${st.id}" in ${mapId}`,
        );
      }
      for (let j = i + 1; j < layout.nodeLabels.length; j++) {
        const other = estimateLabelBox(layout.nodeLabels[j], 11.5);
        assert.equal(
          boxesOverlap(box, other, 0),
          false,
          `Node labels "${nl.nodeId}" and "${layout.nodeLabels[j].nodeId}" overlap in ${mapId}`,
        );
      }
    }
  }

  // Spec §3.1 Overview zones & complete external standards coverage
  const overview = getHexMapById('rt-patterns-overview');
  assert.equal(overview.zones?.filter((z) => z.shade === 0).length, 3);
  assert.equal(overview.zones?.filter((z) => z.shade === 1).length, 1);
  assert.equal(overview.zones?.filter((z) => z.shade === 2).length, 3);
  const overviewRefs = new Set([
    ...Object.values(overview.nodes).map((n) => n.linkRef).filter(Boolean),
    ...overview.edges.map((e) => e.linkRef).filter(Boolean),
  ]);
  for (const ref of [
    'iana-link-relations',
    'iana-profile-uris',
    'rfc-7284',
    'rfc-8288',
    'rfc-9264',
    'rfc-9309',
    'rfc-9727',
    'sitemaps',
    'oai-resourcesync',
    'fair-signposting',
  ]) {
    assert.ok(overviewRefs.has(ref), `Overview missing required standard ${ref}`);
  }

  // Spec §3.2 Profile Subjects: 4 stations, 6 edges
  const subjects = getHexMapById('rt-patterns-profile-subjects');
  assert.equal(Object.keys(subjects.nodes).length, 4);
  assert.equal(subjects.edges.length, 6);
  const subjectNodeRefs = Object.values(subjects.nodes).map((n) => n.linkRef);
  assert.deepEqual(new Set(subjectNodeRefs), new Set(['rfc-3986', 'rt-p01', 'rt-p04', 'rt-p03']));
  const repNode = Object.values(subjects.nodes).find((n) => n.label === 'Representation');
  assert.equal(repNode?.badge, '1..*');

  // Spec §3.3 Individual pattern clickability rules: placeholders & deprecated/unlabeled edges have no linkRef
  const p01 = getHexMapById('rt-p01');
  assert.equal(p01.nodes.resource.linkRef, undefined);
  assert.equal(p01.nodes.profile.linkRef, 'rt-p02');
  assert.equal(p01.nodes.prof_type.linkRef, 'w3c-dx-prof-profile');
  assert.equal(p01.nodes.prof_desc.linkRef, undefined);

  const p04 = getHexMapById('rt-p04');
  assert.equal(p04.nodes.pid.linkRef, 'rt-p09');
  assert.equal(p04.nodes.landing.linkRef, undefined);
  const noMoreEdge = p04.edges.find((e) => e.rel === '«no more»');
  const optionalEdge = p04.edges.find((e) => e.rel === '«optional landing page»');
  assert.equal(noMoreEdge?.linkRef, undefined);
  assert.equal(optionalEdge?.linkRef, undefined);

  const p05 = getHexMapById('rt-p05');
  assert.equal(p05.nodes.svc_status.linkRef, undefined);
  assert.equal(p05.nodes.api_catalog.linkRef, 'rt-p07');
  assert.equal(p05.nodes.dataset_pid.linkRef, 'rt-p09');

  const p06 = getHexMapById('rt-p06');
  for (const emptyEdge of p06.edges.filter((e) => e.rel === '')) {
    assert.equal(emptyEdge.linkRef, undefined);
  }
  assert.equal(p06.nodes.lnk5.linkRef, undefined);
});

test('overview and profile-subjects maps have clean non-overlapping zones and labels', async () => {
  const { getHexMapById } = await loadTsModule('src/data/cartography/index.ts');
  const { computeMapLayout, sdPoly } = await loadTsModule('src/cartography/geometry.ts');

  function obbPoly(label, fontSize) {
    const cols = Math.max(...label.lines.map((line) => line.length));
    const width = Math.max(12, cols * fontSize * 0.6);
    const height = Math.max(12, label.lines.length * label.lineHeight);
    let cx = label.x;
    if (label.anchor === 'start') cx = label.x + width / 2;
    if (label.anchor === 'end') cx = label.x - width / 2;
    const cy = label.yStart + ((label.lines.length - 1) * label.lineHeight) / 2;
    const rad = ((label.angleDeg ?? 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const hw = width / 2;
    const hh = height / 2;
    return [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ].map(([dx, dy]) => [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]);
  }

  function polysOverlap(a, b) {
    for (const poly of [a, b]) {
      for (let i = 0; i < poly.length; i++) {
        const p1 = poly[i];
        const p2 = poly[(i + 1) % poly.length];
        const nx = -(p2[1] - p1[1]);
        const ny = p2[0] - p1[0];
        const projA = a.map((p) => nx * p[0] + ny * p[1]);
        const projB = b.map((p) => nx * p[0] + ny * p[1]);
        if (
          Math.max(...projA) <= Math.min(...projB) + 0.5 ||
          Math.max(...projB) <= Math.min(...projA) + 0.5
        ) {
          return false;
        }
      }
    }
    return true;
  }

  for (const mapId of ['rt-patterns-overview', 'rt-patterns-profile-subjects']) {
    const layout = computeMapLayout(getHexMapById(mapId));
    const labels = [
      ...layout.nodeLabels.map((l) => ({ tag: `node:${l.nodeId}`, poly: obbPoly(l, 11.5) })),
      ...layout.edgeLabels.map((l) => ({ tag: `edge:${l.edgeIndex}`, poly: obbPoly(l, 10.5) })),
      ...layout.zones
        .filter((z) => z.label)
        .map((z) => ({ tag: `zone:${z.id}`, poly: obbPoly(z.label, 10.5) })),
    ];

    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        assert.equal(
          polysOverlap(labels[i].poly, labels[j].poly),
          false,
          `${mapId}: ${labels[i].tag} overlaps ${labels[j].tag}`,
        );
      }
      for (const st of layout.stations) {
        assert.equal(
          polysOverlap(labels[i].poly, st.innerVertices),
          false,
          `${mapId}: ${labels[i].tag} overlaps station ${st.id}`,
        );
      }
    }

    if (mapId === 'rt-patterns-overview') {
      const topZones = layout.zones.filter((z) => z.shade === 0);
      const suite = layout.zones.find((z) => z.shade === 1);
      const clusters = layout.zones.filter((z) => z.shade === 2);

      assert.ok(
        layout.width / layout.height >= 1.25,
        `Overview map must use a balanced landscape aspect ratio (>= 1.25), got ${(
          layout.width / layout.height
        ).toFixed(2)}`,
      );

      const getYBounds = (zone) => {
        const ys = zone.points.map((p) => p[1]);
        return { minY: Math.min(...ys), maxY: Math.max(...ys) };
      };

      const topBounds = topZones.map(getYBounds);
      assert.ok(
        Math.max(...topBounds.map((b) => b.minY)) - Math.min(...topBounds.map((b) => b.minY)) <= 2,
        'Top-tier zones must share aligned top Y bounds',
      );
      assert.ok(
        Math.max(...topBounds.map((b) => b.maxY)) - Math.min(...topBounds.map((b) => b.maxY)) <= 2,
        'Top-tier zones must share aligned bottom Y bounds',
      );

      const clusterBounds = clusters.map(getYBounds);
      assert.ok(
        Math.max(...clusterBounds.map((b) => b.minY)) -
          Math.min(...clusterBounds.map((b) => b.minY)) <=
          2,
        'Bottom-tier cluster zones must share aligned top Y bounds',
      );
      assert.ok(
        Math.max(...clusterBounds.map((b) => b.maxY)) -
          Math.min(...clusterBounds.map((b) => b.maxY)) <=
          2,
        'Bottom-tier cluster zones must share aligned bottom Y bounds',
      );

      for (const tz of topZones) {
        assert.equal(polysOverlap(tz.points, suite.points), false, `${tz.id} overlaps suite`);
      }
      for (let i = 0; i < clusters.length; i++) {
        for (let j = i + 1; j < clusters.length; j++) {
          assert.equal(
            polysOverlap(clusters[i].points, clusters[j].points),
            false,
            `${clusters[i].id} overlaps ${clusters[j].id}`,
          );
        }
        const outside = clusters[i].points.filter((p) => sdPoly(p[0], p[1], suite.points) > -2);
        assert.equal(outside.length, 0, `${clusters[i].id} must nest inside suite`);
      }
    }
  }
});
