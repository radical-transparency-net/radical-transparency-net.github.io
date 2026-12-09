import { buildSync } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(REPO_ROOT, 'public', 'assets', 'patterns');

/**
 * Compile and dynamically import a TypeScript module using Vite's bundled esbuild.
 */
async function loadTsModule(relPath) {
  const entry = path.resolve(REPO_ROOT, relPath);
  const result = buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    logLevel: 'error',
  });
  const code = result.outputFiles[0].text;
  const encoded = Buffer.from(code, 'utf8').toString('base64');
  return import(`data:text/javascript;base64,${encoded}`);
}

async function main() {
  const { serializeMapToSvg } = await loadTsModule('src/cartography/svgSerializer.ts');
  const { ALL_HEX_MAP_IDS, getHexMapById } = await loadTsModule('src/data/cartography/index.ts');

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  for (const mapId of ALL_HEX_MAP_IDS) {
    const spec = getHexMapById(mapId);
    if (!spec) {
      throw new Error(`Missing hex map specification for ID: ${mapId}`);
    }
    const svg = serializeMapToSvg(spec, 'light');
    const outPath = path.join(OUTPUT_DIR, `${mapId}.svg`);
    fs.writeFileSync(outPath, svg, 'utf8');
    console.log(`Exported: ${path.relative(REPO_ROOT, outPath)}`);
  }

  console.log(`Exported ${ALL_HEX_MAP_IDS.length} hex-lace pattern SVGs.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
