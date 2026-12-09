export const CANVAS_SIZE = 256;
export const CENTER = 128;
export const LOBE_COUNT = 8;
export const RIBBON_BASE_R = 95.5;
export const RIBBON_AMP = 14.5;
export const RIBBON_SMOOTH = 0.03;
export const RIBBON_HALF_WIDTH = 4.2;
export const RIBBON_SAMPLES = 288;
export const PICOT_EVERY = 4;
export const HEX_RADIUS = 8.6;
export const SPIDER_MOD = 4;

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface LineSegment {
  readonly a: Point2D;
  readonly b: Point2D;
  /** Radial distance from medallion center (used to animate outer-to-inner weave). */
  readonly dist: number;
}

export interface PicotLoop {
  readonly b1: Point2D;
  readonly b2: Point2D;
  readonly c1: Point2D;
  readonly c2: Point2D;
  readonly tip: Point2D;
}

export interface SpiderMotif {
  readonly center: Point2D;
  readonly legs: readonly Point2D[];
  readonly dist: number;
}

export interface MedallionGeometry {
  readonly centerPts: readonly Point2D[];
  readonly outerPts: readonly Point2D[];
  readonly innerPts: readonly Point2D[];
  readonly crossTicks: readonly LineSegment[];
  readonly picots: readonly PicotLoop[];
  readonly meshSegments: readonly LineSegment[];
  readonly anchorBeads: readonly Point2D[];
  readonly pinNodes: readonly Point2D[];
  readonly spiders: readonly SpiderMotif[];
}

function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

function vkey(p: Point2D): string {
  return `${Math.round(p.x * 10)},${Math.round(p.y * 10)}`;
}

function ekey(aKey: string, bKey: string): string {
  return aKey <= bKey ? `${aKey}|${bKey}` : `${bKey}|${aKey}`;
}

export function schelpR(theta: number): number {
  const halfLobes = LOBE_COUNT / 2;
  const c = Math.cos(halfLobes * theta);
  return RIBBON_BASE_R + RIBBON_AMP * Math.sqrt(c * c + RIBBON_SMOOTH);
}

function resampleClosedCurve(points: readonly Point2D[], count: number): Point2D[] {
  const n = points.length;
  const cumLen: number[] = [0];
  let total = 0;

  for (let i = 0; i < n; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % n];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    cumLen.push(total);
  }

  const resampled: Point2D[] = [];
  let segIdx = 0;

  for (let k = 0; k < count; k += 1) {
    const target = (k / count) * total;
    while (segIdx < n - 1 && cumLen[segIdx + 1] < target) {
      segIdx += 1;
    }
    const a = points[segIdx];
    const b = points[(segIdx + 1) % n];
    const segStart = cumLen[segIdx];
    const segLen = cumLen[segIdx + 1] - segStart;
    const t = segLen > 1e-9 ? (target - segStart) / segLen : 0;
    resampled.push({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    });
  }

  return resampled;
}

export function buildSchelprandSpine(
  samples: number = RIBBON_SAMPLES,
  nRaw: number = 720,
): Point2D[] {
  const raw: Point2D[] = [];
  for (let i = 0; i < nRaw; i += 1) {
    const theta = (2 * Math.PI * i) / nRaw;
    const r = schelpR(theta);
    raw.push({
      x: r * Math.cos(theta),
      y: r * Math.sin(theta),
    });
  }
  return resampleClosedCurve(raw, samples);
}

/**
 * Signed distance to a closed polygon: negative inside, positive outside.
 */
function sdPoly(px: number, py: number, poly: readonly Point2D[]): number {
  const n = poly.length;
  let inside = false;
  let minD2 = Number.POSITIVE_INFINITY;

  for (let i = 0; i < n; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;

    let t = len2 > 1e-12 ? ((px - a.x) * dx + (py - a.y) * dy) / len2 : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;

    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    const d2 = (px - projX) * (px - projX) + (py - projY) * (py - projY);
    if (d2 < minD2) minD2 = d2;

    const crossesY = (a.y > py) !== (b.y > py);
    if (crossesY) {
      const xIntersect = a.x + ((py - a.y) * dx) / (b.y - a.y);
      if (px < xIntersect) inside = !inside;
    }
  }

  const dist = Math.sqrt(minD2);
  return inside ? -dist : dist;
}

function closestPolyPoint(px: number, py: number, poly: readonly Point2D[]): Point2D {
  const n = poly.length;
  let minD2 = Number.POSITIVE_INFINITY;
  let bestX = px;
  let bestY = py;

  for (let i = 0; i < n; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;

    let t = len2 > 1e-12 ? ((px - a.x) * dx + (py - a.y) * dy) / len2 : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;

    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    const d2 = (px - projX) * (px - projX) + (py - projY) * (py - projY);
    if (d2 < minD2) {
      minD2 = d2;
      bestX = projX;
      bestY = projY;
    }
  }

  return { x: bestX, y: bestY };
}

function bisectBoundary(
  pIn: Point2D,
  pOut: Point2D,
  poly: readonly Point2D[],
  targetSd: number = 0,
  iters: number = 14,
): Point2D {
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < iters; k += 1) {
    const mid = 0.5 * (lo + hi);
    const mx = pIn.x + (pOut.x - pIn.x) * mid;
    const my = pIn.y + (pOut.y - pIn.y) * mid;
    if (sdPoly(mx, my, poly) <= targetSd) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const t = 0.5 * (lo + hi);
  return {
    x: pIn.x + (pOut.x - pIn.x) * t,
    y: pIn.y + (pOut.y - pIn.y) * t,
  };
}

function buildPicotLoop(p: Point2D, nx: number, ny: number): PicotLoop {
  const length = 4.2;
  const width = 1.9;
  const ux = nx;
  const uy = ny;
  const rx = -uy;
  const ry = ux;

  return {
    b1: { x: p.x + rx * (width * 0.36), y: p.y + ry * (width * 0.36) },
    b2: { x: p.x - rx * (width * 0.36), y: p.y - ry * (width * 0.36) },
    tip: { x: p.x + ux * length, y: p.y + uy * length },
    c1: { x: p.x + ux * (length * 0.72) + rx * width, y: p.y + uy * (length * 0.72) + ry * width },
    c2: { x: p.x + ux * (length * 0.72) - rx * width, y: p.y + uy * (length * 0.72) - ry * width },
  };
}

interface LintkantResult {
  outerPts: Point2D[];
  innerPts: Point2D[];
  crossTicks: LineSegment[];
  picots: PicotLoop[];
}

function buildLintkantRibbon(spine: readonly Point2D[]): LintkantResult {
  const n = spine.length;
  const outerPts: Point2D[] = [];
  const innerPts: Point2D[] = [];
  const crossTicks: LineSegment[] = [];
  const picots: PicotLoop[] = [];

  for (let i = 0; i < n; i += 1) {
    const pPrev = spine[(i - 1 + n) % n];
    const pCurr = spine[i];
    const pNext = spine[(i + 1) % n];

    const txRaw = pNext.x - pPrev.x;
    const tyRaw = pNext.y - pPrev.y;
    const tLen = Math.hypot(txRaw, tyRaw) || 1;
    const tx = txRaw / tLen;
    const ty = tyRaw / tLen;

    let nx = ty;
    let ny = -tx;
    if (nx * pCurr.x + ny * pCurr.y < 0) {
      nx = -nx;
      ny = -ny;
    }

    const pOut: Point2D = {
      x: pCurr.x + nx * RIBBON_HALF_WIDTH,
      y: pCurr.y + ny * RIBBON_HALF_WIDTH,
    };
    const pIn: Point2D = {
      x: pCurr.x - nx * RIBBON_HALF_WIDTH,
      y: pCurr.y - ny * RIBBON_HALF_WIDTH,
    };

    outerPts.push(pOut);
    innerPts.push(pIn);

    const tilt = i % 2 === 0 ? 0.72 : -0.72;
    const tickA: Point2D = { x: pOut.x + tx * tilt, y: pOut.y + ty * tilt };
    const tickB: Point2D = { x: pIn.x - tx * tilt, y: pIn.y - ty * tilt };
    crossTicks.push({
      a: tickA,
      b: tickB,
      dist: Math.hypot(pCurr.x, pCurr.y),
    });

    if (i % PICOT_EVERY === 0) {
      picots.push(buildPicotLoop(pOut, nx, ny));
    }
  }

  return { outerPts, innerPts, crossTicks, picots };
}

interface TullegrondResult {
  meshSegments: LineSegment[];
  anchorBeads: Point2D[];
  pinNodes: Point2D[];
  spiders: SpiderMotif[];
}

function buildTullegrondInRibbon(innerPts: readonly Point2D[]): TullegrondResult {
  const dxCol = Math.sqrt(3) * HEX_RADIUS;
  const dyRow = 1.5 * HEX_RADIUS;

  const verts = new Map<string, Point2D>();
  const rawEdges = new Set<string>();
  const anchorKeys = new Set<string>();
  const spiders: SpiderMotif[] = [];

  for (let rIdx = -10; rIdx <= 10; rIdx += 1) {
    for (let cIdx = -10; cIdx <= 10; cIdx += 1) {
      const cx = (cIdx + (rIdx % 2 !== 0 ? 0.5 : 0)) * dxCol;
      const cy = rIdx * dyRow;

      if (Math.hypot(cx, cy) >= 120) continue;

      const hexPts: Point2D[] = [];
      for (let k = 0; k < 6; k += 1) {
        const angleRad = ((30 + 60 * k) * Math.PI) / 180;
        const vx = roundCoord(cx + HEX_RADIUS * Math.cos(angleRad));
        const vy = roundCoord(cy + HEX_RADIUS * Math.sin(angleRad));
        const pt: Point2D = { x: vx, y: vy };
        hexPts.push(pt);
        const key = vkey(pt);
        if (!verts.has(key)) {
          verts.set(key, pt);
        }
      }

      const sdCenter = sdPoly(cx, cy, innerPts);
      const spiderParity = (((rIdx + 2 * cIdx) % SPIDER_MOD) + SPIDER_MOD) % SPIDER_MOD;
      if (-sdCenter >= 9.5 && spiderParity === 0) {
        spiders.push({
          center: { x: cx, y: cy },
          legs: hexPts,
          dist: Math.hypot(cx, cy),
        });
      }

      for (let k = 0; k < 6; k += 1) {
        const ka = vkey(hexPts[k]);
        const kb = vkey(hexPts[(k + 1) % 6]);
        rawEdges.add(ekey(ka, kb));
      }
    }
  }

  const sdCache = new Map<string, number>();
  for (const [key, pt] of verts.entries()) {
    sdCache.set(key, sdPoly(pt.x, pt.y, innerPts));
  }

  const keptEdges = new Map<string, [string, string]>();

  const addKeptEdge = (ka: string, kb: string): void => {
    if (ka === kb) return;
    const key = ekey(ka, kb);
    if (!keptEdges.has(key)) {
      keptEdges.set(key, ka <= kb ? [ka, kb] : [kb, ka]);
    }
  };

  for (const edgeKey of rawEdges) {
    const [ka, kb] = edgeKey.split('|');
    const sda = sdCache.get(ka) ?? 1;
    const sdb = sdCache.get(kb) ?? 1;
    const pa = verts.get(ka);
    const pb = verts.get(kb);
    if (!pa || !pb) continue;

    if (sda <= -1.4 && sdb <= -1.4) {
      const mx = 0.5 * (pa.x + pb.x);
      const my = 0.5 * (pa.y + pb.y);
      if (sdPoly(mx, my, innerPts) <= -0.3) {
        addKeptEdge(ka, kb);
      }
    } else if ((sda <= -1.4 && sdb > -1.4) || (sdb <= -1.4 && sda > -1.4)) {
      const pIn = sda <= -1.4 ? pa : pb;
      const pOut = sda <= -1.4 ? pb : pa;
      const kIn = sda <= -1.4 ? ka : kb;
      const hit = bisectBoundary(pIn, pOut, innerPts, 0, 14);
      if (Math.hypot(hit.x - pIn.x, hit.y - pIn.y) >= 1.2) {
        const kHit = vkey(hit);
        if (!verts.has(kHit)) {
          verts.set(kHit, hit);
        }
        anchorKeys.add(kHit);
        addKeptEdge(kIn, kHit);
      }
    }
  }

  const buildDegrees = (): Map<string, number> => {
    const deg = new Map<string, number>();
    for (const [ka, kb] of keptEdges.values()) {
      deg.set(ka, (deg.get(ka) ?? 0) + 1);
      deg.set(kb, (deg.get(kb) ?? 0) + 1);
    }
    return deg;
  };

  const degBefore = buildDegrees();
  for (const [k, d] of degBefore.entries()) {
    if (d !== 1 || anchorKeys.has(k)) continue;
    const p = verts.get(k);
    if (!p) continue;
    const sdVal = sdCache.get(k) ?? sdPoly(p.x, p.y, innerPts);
    if (-sdVal <= 11.5) {
      const hit = closestPolyPoint(p.x, p.y, innerPts);
      const kHit = vkey(hit);
      if (!verts.has(kHit)) {
        verts.set(kHit, hit);
      }
      anchorKeys.add(kHit);
      addKeptEdge(k, kHit);
    }
  }

  // Iteratively prune any remaining non-anchor degree-1 stubs
  let pruned = true;
  while (pruned) {
    pruned = false;
    const deg = buildDegrees();
    for (const [edgeKey, [ka, kb]] of Array.from(keptEdges.entries())) {
      const pruneA = (deg.get(ka) ?? 0) === 1 && !anchorKeys.has(ka);
      const pruneB = (deg.get(kb) ?? 0) === 1 && !anchorKeys.has(kb);
      if (pruneA || pruneB) {
        keptEdges.delete(edgeKey);
        pruned = true;
      }
    }
  }

  const finalDeg = buildDegrees();
  const meshSegments: LineSegment[] = [];
  for (const [ka, kb] of keptEdges.values()) {
    const pa = verts.get(ka);
    const pb = verts.get(kb);
    if (!pa || !pb) continue;
    const mx = 0.5 * (pa.x + pb.x);
    const my = 0.5 * (pa.y + pb.y);
    meshSegments.push({
      a: pa,
      b: pb,
      dist: Math.hypot(mx, my),
    });
  }

  // Sort mesh inward from outer ribbon toward center for organic progressive buildup
  meshSegments.sort((s1, s2) => s2.dist - s1.dist);
  spiders.sort((sp1, sp2) => sp2.dist - sp1.dist);

  const anchorBeads: Point2D[] = [];
  for (const k of anchorKeys) {
    if ((finalDeg.get(k) ?? 0) >= 1) {
      const p = verts.get(k);
      if (p) anchorBeads.push(p);
    }
  }

  const pinNodes: Point2D[] = [];
  for (const [k, d] of finalDeg.entries()) {
    if (d >= 2 && !anchorKeys.has(k)) {
      const p = verts.get(k);
      if (p) pinNodes.push(p);
    }
  }

  return { meshSegments, anchorBeads, pinNodes, spiders };
}

export function buildMedallionGeometry(): MedallionGeometry {
  const centerPts = buildSchelprandSpine(RIBBON_SAMPLES, 720);
  const { outerPts, innerPts, crossTicks, picots } = buildLintkantRibbon(centerPts);
  const { meshSegments, anchorBeads, pinNodes, spiders } = buildTullegrondInRibbon(innerPts);

  return {
    centerPts,
    outerPts,
    innerPts,
    crossTicks,
    picots,
    meshSegments,
    anchorBeads,
    pinNodes,
    spiders,
  };
}

let cachedMedallionGeometry: MedallionGeometry | null = null;

export function getMedallionGeometry(): MedallionGeometry {
  if (!cachedMedallionGeometry) {
    cachedMedallionGeometry = buildMedallionGeometry();
  }
  return cachedMedallionGeometry;
}
