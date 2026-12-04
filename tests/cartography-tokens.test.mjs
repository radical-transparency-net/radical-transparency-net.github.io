import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTsModule } from './helpers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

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

  assert.deepEqual(Object.keys(CARTOGRAPHY_TOKENS.styles), [
    'declared',
    'inferred',
    'transport',
    'deprecated',
  ]);
  assert.equal(CARTOGRAPHY_TOKENS.styles.declared.dasharray, null);
  assert.equal(CARTOGRAPHY_TOKENS.styles.inferred.dasharray, '7 5');

  const expectedKinds = Object.keys(CARTOGRAPHY_TOKENS.node_kinds);
  assert.equal(expectedKinds.length, 14);
  for (const kind of expectedKinds) {
    assert.ok(Array.isArray(STATION_ICONS[kind]), `Missing icon primitives for ${kind}`);
    assert.ok(STATION_ICONS[kind].length > 0, `Empty icon primitives for ${kind}`);
  }
});

test('STATION_ICONS use structured SVG primitives and cartography modules have zero React imports', async () => {
  const { STATION_ICONS } = await loadTsModule('src/cartography/icons.ts');
  const validTypes = new Set(['polygon', 'circle', 'line', 'path', 'rect']);
  const validRoles = new Set(['stroke', 'fill', 'deprecated']);

  assert.equal(Object.keys(STATION_ICONS).length, 14);
  for (const [kind, primitives] of Object.entries(STATION_ICONS)) {
    for (const prim of primitives) {
      assert.ok(validTypes.has(prim.type), `Invalid primitive type ${prim.type} in ${kind}`);
      assert.ok(validRoles.has(prim.role), `Invalid primitive role ${prim.role} in ${kind}`);
    }
  }

  for (const rel of ['src/cartography/types.ts', 'src/cartography/tokens.ts', 'src/cartography/icons.ts']) {
    const src = fs.readFileSync(path.resolve(REPO_ROOT, rel), 'utf8');
    assert.doesNotMatch(src, /from\s+['"]react['"]/, `${rel} must not import React`);
  }
});
