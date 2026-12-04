import { STATION_ICONS } from './icons';
import { CARTOGRAPHY_TOKENS } from './tokens';
import type {
  CartographyTokens,
  CompassPos,
  ComputedChevron,
  ComputedEdge,
  ComputedEdgeLabel,
  ComputedLabelPlacement,
  ComputedMapGeometry,
  ComputedNodeLabel,
  ComputedStation,
  ComputedZone,
  EdgeStyleKey,
  HexDirection,
  HexEdgeSpec,
  HexMapSpec,
  HexNodeSpec,
  HexZoneSpec,
  Point2D,
  SemanticFamilyKey,
  TextAnchor,
} from './types';

const SQRT3 = Math.sqrt(3);

export const HEX_DIRS: ReadonlyArray<[HexDirection, Point2D]> = [
  ['E', [1.0, 0.0]],
  ['SE', [0.5, SQRT3 / 2.0]],
  ['SW', [-0.5, SQRT3 / 2.0]],
  ['W', [-1.0, 0.0]],
  ['NW', [-0.5, -SQRT3 / 2.0]],
  ['NE', [0.5, -SQRT3 / 2.0]],
];

export const HEX_NORMALS: Record<HexDirection, Point2D> = {
  E: [1.0, 0.0],
  SE: [0.5, SQRT3 / 2.0],
  SW: [-0.5, SQRT3 / 2.0],
  W: [-1.0, 0.0],
  NW: [-0.5, -SQRT3 / 2.0],
  NE: [0.5, -SQRT3 / 2.0],
};

const COMPASS_VECS: Record<CompassPos, [number, number, TextAnchor]> = {
  N: [0.0, -1.0, 'middle'],
  S: [0.0, 1.0, 'middle'],
  E: [1.0, 0.0, 'start'],
  W: [-1.0, 0.0, 'end'],
  NE: [0.76, -0.76, 'start'],
  NW: [-0.76, -0.76, 'end'],
  SE: [0.76, 0.76, 'start'],
  SW: [-0.76, 0.76, 'end'],
};

export interface RawZoneGeometry {
  shape: 'poly' | 'rect';
  points: Point2D[];
  edgeMap?: Partial<Record<HexDirection, [Point2D, Point2D]>>;
  bounds?: { x: number; y: number; width: number; height: number };
  spec: HexZoneSpec;
}

/** Format a finite floating-point coordinate using at most 2 decimals without trailing zeros. */
export function fmt(v: number): string {
  if (!Number.isFinite(v)) {
    return '0';
  }
  let s = v.toFixed(2);
  if (s.includes('.')) {
    s = s.replace(/0+$/, '').replace(/\.$/, '');
  }
  return s === '-0' || s === '' ? '0' : s;
}

/** Return the 6 vertices of a pointy-top hexagon centered at (cx, cy) with circumradius r. */
export function pointyHexVertices(cx: number, cy: number, r: number): Point2D[] {
  const verts: Point2D[] = [];
  for (let k = 0; k < 6; k++) {
    const rad = ((30 + 60 * k) * Math.PI) / 180;
    verts.push([cx + r * Math.cos(rad), cy + r * Math.sin(rad)]);
  }
  return verts;
}

/** Convert odd-r hex lattice coordinates (supporting fractional interpolation) to pixel coordinates. */
export function hexToPx(col: number, row: number, gridR: number): Point2D {
  const dx = SQRT3 * gridR;
  const dy = 1.5 * gridR;
  const rInt = Math.round(row);
  let rowShift: number;
  if (Math.abs(row - rInt) < 1e-6) {
    rowShift = rInt % 2 !== 0 ? 0.5 : 0.0;
  } else {
    const r0 = Math.floor(row);
    const t = row - r0;
    const s0 = r0 % 2 !== 0 ? 0.5 : 0.0;
    const s1 = (r0 + 1) % 2 !== 0 ? 0.5 : 0.0;
    rowShift = s0 + t * (s1 - s0);
  }
  return [(col + rowShift) * dx, row * dy];
}

function sdSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay;
  const h = denom > 0 ? Math.max(0.0, Math.min(1.0, (pax * bax + pay * bay) / denom)) : 0.0;
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function pointInPoly(x: number, y: number, poly: Point2D[]): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Signed distance from point (x, y) to polygon boundary (negative inside, positive outside). */
export function sdPoly(x: number, y: number, poly: Point2D[]): number {
  const n = poly.length;
  if (n === 0) {
    return 0;
  }
  let minD2 = Infinity;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % n];
    const d = sdSegment(x, y, ax, ay, bx, by);
    const d2 = d * d;
    if (d2 < minD2) {
      minD2 = d2;
    }
  }
  const d = Math.sqrt(minD2);
  return pointInPoly(x, y, poly) ? -d : d;
}

/** Bisect along segment [pIn, pOut] to locate the level set fn(x, y) == target. */
export function bisectBoundary(
  pIn: Point2D,
  pOut: Point2D,
  fn: (x: number, y: number) => number,
  target = 0.0,
  iters = 16,
): Point2D {
  let [loX, loY] = pIn;
  let [hiX, hiY] = pOut;
  let vLo = fn(loX, loY) - target;
  for (let i = 0; i < iters; i++) {
    const mx = 0.5 * (loX + hiX);
    const my = 0.5 * (loY + hiY);
    const vM = fn(mx, my) - target;
    if ((vLo <= 0 && vM <= 0) || (vLo >= 0 && vM >= 0)) {
      loX = mx;
      loY = my;
      vLo = vM;
    } else {
      hiX = mx;
      hiY = my;
    }
  }
  return [0.5 * (loX + hiX), 0.5 * (loY + hiY)];
}

function dedupeAdjacentPoints(pts: Point2D[], minDist: number): Point2D[] {
  if (pts.length === 0) {
    return [];
  }
  const out: Point2D[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = out[out.length - 1];
    const cur = pts[i];
    if (Math.hypot(cur[0] - prev[0], cur[1] - prev[1]) > minDist) {
      out.push(cur);
    }
  }
  return out;
}

function lineIntersect(p1: Point2D, p2: Point2D, p3: Point2D, p4: Point2D): Point2D | null {
  const [x1, y1] = p1;
  const [x2, y2] = p2;
  const [x3, y3] = p3;
  const [x4, y4] = p4;
  const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (!Number.isFinite(den) || Math.abs(den) < 1e-6) {
    return null;
  }
  const det12 = x1 * y2 - y1 * x2;
  const det34 = x3 * y4 - y3 * x4;
  const px = (det12 * (x3 - x4) - (x1 - x2) * det34) / den;
  const py = (det12 * (y3 - y4) - (y1 - y2) * det34) / den;
  if (!Number.isFinite(px) || !Number.isFinite(py)) {
    return null;
  }
  return [px, py];
}

/** Offset a polyline perpendicularly using the right-hand SVG normal (-ty, tx). */
export function offsetPolyline(pts: Point2D[], offset: number): Point2D[] {
  if (Math.abs(offset) < 1e-6 || pts.length < 2) {
    return pts.map(([x, y]) => [x, y]);
  }
  const clean = dedupeAdjacentPoints(pts, 1e-6);
  if (clean.length < 2) {
    return pts.map(([x, y]) => [x, y]);
  }

  const shiftedSegs: Array<[Point2D, Point2D]> = [];
  for (let i = 0; i < clean.length - 1; i++) {
    const [ax, ay] = clean[i];
    const [bx, by] = clean[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const segLen = Math.hypot(dx, dy) || 1.0;
    const nx = -dy / segLen;
    const ny = dx / segLen;
    shiftedSegs.push([
      [ax + nx * offset, ay + ny * offset],
      [bx + nx * offset, by + ny * offset],
    ]);
  }

  const out: Point2D[] = [shiftedSegs[0][0]];
  for (let i = 0; i < shiftedSegs.length - 1; i++) {
    const s1 = shiftedSegs[i];
    const s2 = shiftedSegs[i + 1];
    const inter = lineIntersect(s1[0], s1[1], s2[0], s2[1]);
    if (
      inter === null ||
      Math.hypot(inter[0] - s1[1][0], inter[1] - s1[1][1]) > Math.abs(offset) * 3.0
    ) {
      out.push([0.5 * (s1[1][0] + s2[0][0]), 0.5 * (s1[1][1] + s2[0][1])]);
    } else {
      out.push(inter);
    }
  }
  out.push(shiftedSegs[shiftedSegs.length - 1][1]);
  return out;
}

/** Trim start and end segments of a polyline flush to source and target pointy-hex rims. */
export function trimPolylineToHexes(
  pts: Point2D[],
  srcCenter: Point2D,
  srcR: number,
  tgtCenter: Point2D,
  tgtR: number,
): Point2D[] {
  if (pts.length < 2) {
    return pts.map(([x, y]) => [x, y]);
  }
  let out: Point2D[] = pts.map(([x, y]) => [x, y]);

  const srcPoly = pointyHexVertices(srcCenter[0], srcCenter[1], srcR);
  if (sdPoly(out[0][0], out[0][1], srcPoly) < 0.0) {
    for (let idx = 0; idx < out.length - 1; idx++) {
      const a = out[idx];
      const b = out[idx + 1];
      if (sdPoly(b[0], b[1], srcPoly) >= 0.0) {
        const hit = bisectBoundary(a, b, (x, y) => sdPoly(x, y, srcPoly), 0.0, 16);
        out = [hit, ...out.slice(idx + 1)];
        break;
      }
    }
  }

  const tgtPoly = pointyHexVertices(tgtCenter[0], tgtCenter[1], tgtR);
  const last = out[out.length - 1];
  if (sdPoly(last[0], last[1], tgtPoly) < 0.0) {
    for (let idx = out.length - 1; idx > 0; idx--) {
      const bIn = out[idx];
      const aOut = out[idx - 1];
      if (sdPoly(aOut[0], aOut[1], tgtPoly) >= 0.0) {
        const hit = bisectBoundary(bIn, aOut, (x, y) => sdPoly(x, y, tgtPoly), 0.0, 16);
        out = [...out.slice(0, idx), hit];
        break;
      }
    }
  }

  const cleaned = dedupeAdjacentPoints(out, 0.8);
  return cleaned.length >= 2 ? cleaned : out;
}

/** Build a quadratic-filleted SVG path and straight spans, guarding zero-length/collinear turns. */
export function buildFilletedPath(
  pts: Point2D[],
  filletR: number,
): { d: string; spans: Array<[Point2D, Point2D]> } {
  if (pts.length < 2) {
    return { d: '', spans: [] };
  }
  const clean = dedupeAdjacentPoints(pts, 1e-3);
  if (clean.length === 1) {
    const p = clean[0];
    return {
      d: `M ${fmt(p[0])} ${fmt(p[1])} L ${fmt(p[0])} ${fmt(p[1])}`,
      spans: [[p, p]],
    };
  }
  if (clean.length === 2) {
    return {
      d: `M ${fmt(clean[0][0])} ${fmt(clean[0][1])} L ${fmt(clean[1][0])} ${fmt(clean[1][1])}`,
      spans: [[clean[0], clean[1]]],
    };
  }

  const safeFilletR = Number.isFinite(filletR) && filletR > 0 ? filletR : 0;
  const cmds: string[] = [`M ${fmt(clean[0][0])} ${fmt(clean[0][1])}`];
  const spans: Array<[Point2D, Point2D]> = [];
  let curStart = clean[0];

  for (let i = 1; i < clean.length - 1; i++) {
    const pPrev = clean[i - 1];
    const pCur = clean[i];
    const pNext = clean[i + 1];
    const vInX = pCur[0] - pPrev[0];
    const vInY = pCur[1] - pPrev[1];
    const vOutX = pNext[0] - pCur[0];
    const vOutY = pNext[1] - pCur[1];
    const lIn = Math.hypot(vInX, vInY);
    const lOut = Math.hypot(vOutX, vOutY);
    if (!Number.isFinite(lIn) || !Number.isFinite(lOut) || lIn < 1e-3 || lOut < 1e-3) {
      continue;
    }

    const uInX = vInX / lIn;
    const uInY = vInY / lIn;
    const uOutX = vOutX / lOut;
    const uOutY = vOutY / lOut;

    if (Math.abs(uInX * uOutY - uInY * uOutX) < 1e-3) {
      continue;
    }

    const cut = Math.min(safeFilletR, 0.42 * lIn, 0.42 * lOut);
    if (!Number.isFinite(cut) || cut <= 1e-6) {
      continue;
    }

    const pEnter: Point2D = [pCur[0] - uInX * cut, pCur[1] - uInY * cut];
    const pExit: Point2D = [pCur[0] + uOutX * cut, pCur[1] + uOutY * cut];
    cmds.push(`L ${fmt(pEnter[0])} ${fmt(pEnter[1])}`);
    cmds.push(`Q ${fmt(pCur[0])} ${fmt(pCur[1])}, ${fmt(pExit[0])} ${fmt(pExit[1])}`);
    spans.push([curStart, pEnter]);
    curStart = pExit;
  }

  const endPt = clean[clean.length - 1];
  cmds.push(`L ${fmt(endPt[0])} ${fmt(endPt[1])}`);
  spans.push([curStart, endPt]);
  return { d: cmds.join(' '), spans };
}

/** Intersect 2D half-planes (nx*x + ny*y <= d) using Sutherland-Hodgman polygon clipping. */
export function clipHalfPlanes(planes: Array<[HexDirection, Point2D, number]>): {
  points: Point2D[];
  edgeMap: Partial<Record<HexDirection, [Point2D, Point2D]>>;
} {
  const big = 1e5;
  let poly: Point2D[] = [
    [-big, -big],
    [big, -big],
    [big, big],
    [-big, big],
  ];

  for (const [, [nx, ny], d] of planes) {
    if (poly.length === 0) {
      break;
    }
    const out: Point2D[] = [];
    const nPts = poly.length;
    for (let i = 0; i < nPts; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % nPts];
      const da = nx * a[0] + ny * a[1] - d;
      const db = nx * b[0] + ny * b[1] - d;
      const aIn = da <= 1e-6;
      const bIn = db <= 1e-6;
      if (aIn && bIn) {
        out.push(b);
      } else if (aIn && !bIn) {
        const t = Math.abs(da - db) > 1e-9 ? da / (da - db) : 0.0;
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      } else if (!aIn && bIn) {
        const t = Math.abs(da - db) > 1e-9 ? da / (da - db) : 0.0;
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        out.push(b);
      }
    }
    poly = out;
  }

  const cleaned = dedupeAdjacentPoints(poly, 1e-3);
  if (
    cleaned.length >= 2 &&
    Math.hypot(
      cleaned[0][0] - cleaned[cleaned.length - 1][0],
      cleaned[0][1] - cleaned[cleaned.length - 1][1],
    ) <= 1e-3
  ) {
    cleaned.pop();
  }

  const edgeMap: Partial<Record<HexDirection, [Point2D, Point2D]>> = {};
  const m = cleaned.length;
  for (const [dname, [nx, ny], d] of planes) {
    for (let i = 0; i < m; i++) {
      const p0 = cleaned[i];
      const p1 = cleaned[(i + 1) % m];
      if (
        Math.abs(nx * p0[0] + ny * p0[1] - d) < 1e-2 &&
        Math.abs(nx * p1[0] + ny * p1[1] - d) < 1e-2 &&
        Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 1.0
      ) {
        edgeMap[dname] = [p0, p1];
        break;
      }
    }
  }

  return { points: cleaned, edgeMap };
}

function snapHexPlanes(
  ptsIn: Point2D[],
  padDx: number,
  expand: Partial<Record<HexDirection, number>>,
  gridR: number,
): Array<[HexDirection, Point2D, number]> {
  const dx = SQRT3 * gridR;
  const halfDx = 0.5 * dx;
  const planes: Array<[HexDirection, Point2D, number]> = [];
  for (const [dname, [nx, ny]] of HEX_DIRS) {
    let base = -Infinity;
    for (const [px, py] of ptsIn) {
      const proj = nx * px + ny * py;
      if (proj > base) {
        base = proj;
      }
    }
    const rawD = base + (padDx + (expand[dname] ?? 0.0)) * dx;
    const snappedD = Math.ceil((rawD - 1e-6) / halfDx) * halfDx;
    planes.push([dname, [nx, ny], snappedD]);
  }
  return planes;
}

/** Compute lattice-snapped honeycomb (`hex`, `hex_hull`) or rectangular zone geometry in grid space. */
export function computeZoneGeometry(
  zone: HexZoneSpec,
  nodePos: Record<string, Point2D>,
  gridR: number,
): RawZoneGeometry {
  if (zone.shape === 'hex') {
    if (!zone.center) {
      throw new Error(`hex zone "${zone.id}" requires center coordinates`);
    }
    const centerPt = hexToPx(zone.center[0], zone.center[1], gridR);
    const radiusDx = zone.radius ?? 2.0;
    const planes = snapHexPlanes([centerPt], radiusDx, zone.expand ?? {}, gridR);
    const { points, edgeMap } = clipHalfPlanes(planes);
    return { shape: 'poly', points, edgeMap, spec: zone };
  }

  if (zone.shape === 'hex_hull') {
    const ptsIn: Point2D[] = [];
    for (const nid of zone.nodes ?? []) {
      const pos = nodePos[nid];
      if (!pos) {
        throw new Error(`hex_hull zone "${zone.id}" references unknown node "${nid}"`);
      }
      ptsIn.push(pos);
    }
    if (Array.isArray(zone.cells)) {
      for (const cell of zone.cells) {
        if (Array.isArray(cell)) {
          ptsIn.push(hexToPx(cell[0], cell[1], gridR));
        }
      }
    }
    if (ptsIn.length === 0) {
      throw new Error(`hex_hull zone "${zone.id}" requires nodes or cells`);
    }
    const padDx = zone.pad ?? 1.0;
    const planes = snapHexPlanes(ptsIn, padDx, zone.expand ?? {}, gridR);
    const { points, edgeMap } = clipHalfPlanes(planes);
    return { shape: 'poly', points, edgeMap, spec: zone };
  }

  let c0: number;
  let r0: number;
  let c1: number;
  let r1: number;
  if (Array.isArray(zone.cells) && zone.cells.length === 4 && typeof zone.cells[0] === 'number') {
    [c0, r0, c1, r1] = zone.cells as [number, number, number, number];
  } else if (
    Array.isArray(zone.cells) &&
    zone.cells.length >= 2 &&
    Array.isArray(zone.cells[0]) &&
    Array.isArray(zone.cells[1])
  ) {
    [c0, r0] = zone.cells[0];
    [c1, r1] = zone.cells[1];
  } else {
    throw new Error(`rect zone "${zone.id}" requires cells`);
  }

  const p0 = hexToPx(c0, r0, gridR);
  const p1 = hexToPx(c1, r1, gridR);
  const x0 = Math.min(p0[0], p1[0]) - gridR * 1.15;
  const y0 = Math.min(p0[1], p1[1]) - gridR * 1.15;
  const x1 = Math.max(p0[0], p1[0]) + gridR * 1.15;
  const y1 = Math.max(p0[1], p1[1]) + gridR * 1.15;
  const points: Point2D[] = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  return {
    shape: 'rect',
    bounds: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 },
    points,
    spec: zone,
  };
}

/** Generate 60-degree tullegrond backdrop mesh path and vertex pin coordinates. */
export function buildBackdropMesh(
  width: number,
  height: number,
  originX: number,
  originY: number,
  gridR: number,
): { meshLines: string; meshPins: Point2D[] } {
  if (!Number.isFinite(gridR) || gridR <= 0 || width <= 0 || height <= 0) {
    return { meshLines: '', meshPins: [] };
  }

  const dx = SQRT3 * gridR;
  const dy = 1.5 * gridR;
  const cMin = Math.floor((-originX - dx) / dx) - 1;
  const cMax = Math.ceil((width - originX + dx) / dx) + 1;
  const rMin = Math.floor((-originY - dy) / dy) - 1;
  const rMax = Math.ceil((height - originY + dy) / dy) + 1;

  const vkey = (pt: Point2D): [number, number, string] => {
    const ix = Math.round(pt[0] * 10) || 0;
    const iy = Math.round(pt[1] * 10) || 0;
    return [ix, iy, `${ix},${iy}`];
  };

  const edgeSeen = new Set<string>();
  const edgeCmds: string[] = [];
  const nodeCoords = new Map<string, Point2D>();

  for (let rIdx = rMin; rIdx <= rMax; rIdx++) {
    for (let cIdx = cMin; cIdx <= cMax; cIdx++) {
      const [px, py] = hexToPx(cIdx, rIdx, gridR);
      const cx = originX + px;
      const cy = originY + py;
      const verts = pointyHexVertices(cx, cy, gridR);
      for (let k = 0; k < 6; k++) {
        const p1 = verts[k];
        const p2 = verts[(k + 1) % 6];
        const inBand =
          (-dx <= p1[0] && p1[0] <= width + dx && -dy <= p1[1] && p1[1] <= height + dy) ||
          (-dx <= p2[0] && p2[0] <= width + dx && -dy <= p2[1] && p2[1] <= height + dy);
        if (!inBand) {
          continue;
        }
        const [ix1, iy1, k1] = vkey(p1);
        const [ix2, iy2, k2] = vkey(p2);
        const firstIs1 = ix1 < ix2 || (ix1 === ix2 && iy1 < iy2);
        const ek = firstIs1 ? `${k1}|${k2}` : `${k2}|${k1}`;
        if (!edgeSeen.has(ek)) {
          edgeSeen.add(ek);
          edgeCmds.push(`M ${fmt(p1[0])} ${fmt(p1[1])} L ${fmt(p2[0])} ${fmt(p2[1])}`);
          nodeCoords.set(k1, p1);
          nodeCoords.set(k2, p2);
        }
      }
    }
  }

  const meshPins: Point2D[] = [];
  for (const [vx, vy] of nodeCoords.values()) {
    if (-4 <= vx && vx <= width + 4 && -4 <= vy && vy <= height + 4) {
      meshPins.push([vx, vy]);
    }
  }

  return { meshLines: edgeCmds.join(' '), meshPins };
}

/** Resolve semantic family for an edge from explicit `family` or `rel` relation token. */
export function resolveFamily(
  edge: Pick<HexEdgeSpec, 'family' | 'rel'>,
  tokens: CartographyTokens,
): SemanticFamilyKey {
  if (edge.family) {
    return edge.family;
  }
  const rel = String(edge.rel ?? '').trim();
  const relClean = rel.split(';')[0].replace(/rel=/g, '').trim();
  for (const [famKey, fam] of Object.entries(tokens.families) as Array<
    [SemanticFamilyKey, CartographyTokens['families'][SemanticFamilyKey]]
  >) {
    if (fam.relations.includes(relClean)) {
      return famKey;
    }
  }
  throw new Error(`Cannot resolve relation family for edge rel="${edge.rel}"`);
}

function labelNormal(tx: number, ty: number, side: string): Point2D {
  const nx = -ty;
  const ny = tx;
  if (side === 'top') {
    return ny > 0 ? [-nx, -ny] : [nx, ny];
  }
  if (side === 'bottom') {
    return ny < 0 ? [-nx, -ny] : [nx, ny];
  }
  if (side === 'left') {
    return nx > 0 ? [-nx, -ny] : [nx, ny];
  }
  if (side === 'right') {
    return nx < 0 ? [-nx, -ny] : [nx, ny];
  }
  return ny > 0 ? [-nx, -ny] : [nx, ny];
}

function normalizeLabelAngleDeg(tx: number, ty: number): number {
  let ang = (Math.atan2(ty, tx) * 180) / Math.PI;
  if (ang > 90.0) {
    ang -= 180.0;
  } else if (ang <= -90.0) {
    ang += 180.0;
  }
  return ang;
}

/** Build multi-line label placement metrics centered vertically on (x, y). */
export function computeLabelPlacement(
  text: string,
  x: number,
  y: number,
  anchor: TextAnchor,
  lineHeight: number,
  rawAngleDeg = 0,
  rotationThreshold = 0.5,
): ComputedLabelPlacement {
  const lines = text.split('\n');
  const yStart = lines.length === 1 ? y : y - 0.5 * (lines.length - 1) * lineHeight;
  const shouldRotate = Math.abs(rawAngleDeg) > rotationThreshold;
  const angleDeg = shouldRotate ? rawAngleDeg : 0;
  const transform = shouldRotate
    ? `rotate(${fmt(angleDeg)}, ${fmt(x)}, ${fmt(y)})`
    : undefined;
  return {
    lines,
    x,
    y,
    yStart,
    lineHeight,
    anchor,
    angleDeg,
    ...(transform !== undefined ? { transform } : {}),
  };
}

/** Sample rhythmic directional chevrons along straight filleted spans. */
export function sampleChevrons(
  spans: Array<[Point2D, Point2D]>,
  chevronStep: number,
  scale: number,
): ComputedChevron[] {
  const chevrons: ComputedChevron[] = [];
  if (!Number.isFinite(chevronStep) || chevronStep <= 0) {
    return chevrons;
  }
  for (const [a, b] of spans) {
    const spanLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!Number.isFinite(spanLen) || spanLen < 22.0) {
      continue;
    }
    const tx = (b[0] - a[0]) / spanLen;
    const ty = (b[1] - a[1]) / spanLen;
    const angleDeg = (Math.atan2(ty, tx) * 180) / Math.PI;
    const nChev = Math.max(1, Math.round((spanLen - 10.0) / chevronStep));
    const halfSpanUsed = 0.5 * (nChev - 1) * chevronStep;
    const midS = 0.5 * spanLen;
    for (let idx = 0; idx < nChev; idx++) {
      let s = midS - halfSpanUsed + idx * chevronStep;
      s = Math.max(13.0, Math.min(spanLen - 13.0, s));
      chevrons.push({
        x: a[0] + tx * s,
        y: a[1] + ty * s,
        angleDeg,
        scale,
      });
    }
  }
  return chevrons;
}

function buildComputedZones(
  zoneGeoms: RawZoneGeometry[],
  toCanvas: (pt: Point2D) => Point2D,
): ComputedZone[] {
  const zones: ComputedZone[] = [];
  for (const zg of zoneGeoms) {
    const zn = zg.spec;
    const shade = (((zn.shade ?? 0) % 3) + 3) % 3 as 0 | 1 | 2;
    const canvasPts = zg.points.map(toCanvas);

    if (zg.shape === 'poly') {
      let label: ComputedLabelPlacement | undefined;
      if (zn.label) {
        const edgeMap = zg.edgeMap ?? {};
        let ledge: HexDirection | undefined = zn.label_edge ?? 'NE';
        if (!edgeMap[ledge]) {
          ledge = (Object.keys(edgeMap) as HexDirection[])[0];
        }
        const edgeSeg = ledge ? edgeMap[ledge] : undefined;
        if (ledge && edgeSeg) {
          const p0 = toCanvas(edgeSeg[0]);
          const p1 = toCanvas(edgeSeg[1]);
          const flip =
            p1[0] < p0[0] - 1e-3 || (Math.abs(p1[0] - p0[0]) <= 1e-3 && p1[1] < p0[1]);
          const ea = flip ? p1 : p0;
          const eb = flip ? p0 : p1;
          const rawLen = Math.hypot(eb[0] - ea[0], eb[1] - ea[1]);
          const tx = rawLen > 1e-6 ? (eb[0] - ea[0]) / rawLen : 1.0;
          const ty = rawLen > 1e-6 ? (eb[1] - ea[1]) / rawLen : 0.0;
          const lt = zn.label_t ?? 0.5;
          const [nx, ny] = HEX_NORMALS[ledge];
          const lside = zn.label_side ?? 'inside';
          const sign = lside === 'outside' ? 1.0 : -1.0;
          const loff = zn.label_offset ?? (lside === 'outside' ? 11.0 : 13.0);
          const lx = ea[0] + (eb[0] - ea[0]) * lt + sign * nx * loff + (zn.label_dx ?? 0.0);
          const ly = ea[1] + (eb[1] - ea[1]) * lt + sign * ny * loff + (zn.label_dy ?? 0.0);
          const ang = normalizeLabelAngleDeg(tx, ty);
          label = computeLabelPlacement(
            zn.label,
            lx,
            ly,
            zn.label_anchor ?? 'middle',
            12.5,
            ang,
            0.5,
          );
        }
      }
      zones.push({
        id: zn.id,
        shape: 'poly',
        shade,
        points: canvasPts,
        ...(label ? { label } : {}),
      });
    } else {
      const b = zg.bounds!;
      const [zx, zy] = toCanvas([b.x, b.y]);
      const bounds = { x: zx, y: zy, width: b.width, height: b.height };
      let label: ComputedLabelPlacement | undefined;
      if (zn.label) {
        const lpos = zn.label_pos ?? 'BL';
        const lx = lpos.includes('L') ? zx + 12 : zx + b.width - 12;
        const ly = lpos.includes('T') ? zy + 15 : zy + b.height - 12;
        const anchor: TextAnchor = zn.label_anchor ?? (lpos.includes('L') ? 'start' : 'end');
        label = computeLabelPlacement(zn.label, lx, ly, anchor, 12.5, 0);
      }
      zones.push({
        id: zn.id,
        shape: 'rect',
        shade,
        points: canvasPts,
        bounds,
        ...(label ? { label } : {}),
      });
    }
  }
  return zones;
}

function buildEdgeLabelPlacement<L extends string>(
  ed: HexEdgeSpec<L>,
  edgeIndex: number,
  family: SemanticFamilyKey,
  spans: Array<[Point2D, Point2D]>,
): ComputedEdgeLabel<L> | null {
  const labelText = ed.label !== undefined ? ed.label : ed.rel;
  if (!labelText || spans.length === 0) {
    return null;
  }

  let segIdx: number;
  if (ed.label_seg !== undefined) {
    segIdx = Math.max(0, Math.min(Math.trunc(ed.label_seg), spans.length - 1));
  } else {
    segIdx = 0;
    let bestLen = -1;
    for (let i = 0; i < spans.length; i++) {
      const len = Math.hypot(spans[i][1][0] - spans[i][0][0], spans[i][1][1] - spans[i][0][1]);
      if (len > bestLen) {
        bestLen = len;
        segIdx = i;
      }
    }
  }

  const [sa, sb] = spans[segIdx];
  const rawLen = Math.hypot(sb[0] - sa[0], sb[1] - sa[1]);
  const tx = rawLen > 1e-6 ? (sb[0] - sa[0]) / rawLen : 1.0;
  const ty = rawLen > 1e-6 ? (sb[1] - sa[1]) / rawLen : 0.0;
  const lt = ed.label_t ?? 0.5;
  const lside = ed.label_side ?? 'top';
  const loff = ed.label_offset ?? 12.5;
  const [nx, ny] = labelNormal(tx, ty, lside);
  const lx = sa[0] + (sb[0] - sa[0]) * lt + nx * loff + (ed.label_dx ?? 0.0);
  const ly = sa[1] + (sb[1] - sa[1]) * lt + ny * loff + (ed.label_dy ?? 0.0);

  const rot = ed.label_rotate ?? true;
  let anchor: TextAnchor = ed.label_anchor ?? 'middle';
  let rawAng = 0;
  if (rot) {
    rawAng = normalizeLabelAngleDeg(tx, ty);
  } else if (lside === 'left') {
    anchor = ed.label_anchor ?? 'end';
  } else if (lside === 'right') {
    anchor = ed.label_anchor ?? 'start';
  }

  const placement = computeLabelPlacement(labelText, lx, ly, anchor, 12.0, rawAng, 1.0);
  return {
    ...placement,
    edgeIndex,
    family,
    rel: ed.rel,
    ...(ed.linkRef !== undefined ? { linkRef: ed.linkRef } : {}),
  };
}

function buildComputedEdges<L extends string>(
  edgesRaw: HexEdgeSpec<L>[],
  nodePos: Record<string, Point2D>,
  nodeRadius: Record<string, number>,
  gridR: number,
  tokens: CartographyTokens,
  toCanvas: (pt: Point2D) => Point2D,
): { edges: ComputedEdge<L>[]; edgeLabels: ComputedEdgeLabel<L>[] } {
  const { lane_step: laneStep, fillet_r: filletR, chevron_step: chevronStep } = tokens.grid;
  const edges: ComputedEdge<L>[] = [];
  const edgeLabels: ComputedEdgeLabel<L>[] = [];

  edgesRaw.forEach((ed, index) => {
    const srcRaw = nodePos[ed.from];
    const tgtRaw = nodePos[ed.to];
    if (!srcRaw || !tgtRaw) {
      throw new Error(`Edge ${ed.from} -> ${ed.to} references missing node`);
    }

    const srcC = toCanvas(srcRaw);
    const tgtC = toCanvas(tgtRaw);
    const rawPts: Point2D[] = [
      srcC,
      ...(ed.route ?? []).map(([c, r]) => toCanvas(hexToPx(c, r, gridR))),
      tgtC,
    ];
    const shifted = offsetPolyline(rawPts, (ed.lane ?? 0.0) * laneStep);
    const trimmed = trimPolylineToHexes(
      shifted,
      srcC,
      nodeRadius[ed.from] + 1.5,
      tgtC,
      nodeRadius[ed.to] + 2.2,
    );

    const { d: pathD, spans } = buildFilletedPath(trimmed, filletR);
    const family = resolveFamily(ed, tokens);
    const style: EdgeStyleKey = ed.style ?? 'declared';
    const cScale = tokens.styles[style].chevron_scale;
    const dockBead = trimmed[trimmed.length - 1] ?? tgtC;
    const chevrons = sampleChevrons(spans, chevronStep, cScale);

    edges.push({
      index,
      from: ed.from,
      to: ed.to,
      rel: ed.rel,
      family,
      style,
      pathD,
      spans,
      dockBead,
      chevrons,
      ...(ed.linkRef !== undefined ? { linkRef: ed.linkRef } : {}),
    });

    const el = buildEdgeLabelPlacement(ed, index, family, spans);
    if (el) {
      edgeLabels.push(el);
    }
  });

  return { edges, edgeLabels };
}

function buildComputedStations<L extends string>(
  nodesRaw: Record<string, HexNodeSpec<L>>,
  nodePos: Record<string, Point2D>,
  tokens: CartographyTokens,
  toCanvas: (pt: Point2D) => Point2D,
): { stations: ComputedStation<L>[]; nodeLabels: ComputedNodeLabel<L>[] } {
  const { node_r: nodeR, hub_r: hubR, hub_outer_r: hubOuterR } = tokens.grid;
  const stations: ComputedStation<L>[] = [];
  const nodeLabels: ComputedNodeLabel<L>[] = [];

  for (const [nid, nd] of Object.entries(nodesRaw)) {
    const kind = nd.kind ?? 'resource';
    if (!(kind in STATION_ICONS)) {
      throw new Error(`Unknown node kind "${kind}" on node "${nid}"`);
    }
    const [cx, cy] = toCanvas(nodePos[nid]);
    const hub = Boolean(nd.hub);
    const detached = Boolean(nd.detached);
    const rInner = hub ? hubR : nodeR;
    const outerRadius = hub ? hubOuterR : nodeR;
    const outerVertices = hub ? pointyHexVertices(cx, cy, hubOuterR) : undefined;
    const innerVertices = pointyHexVertices(cx, cy, rInner);

    let badge: ComputedStation<L>['badge'];
    if (nd.badge !== undefined && nd.badge !== '') {
      const text = String(nd.badge);
      const bx = cx + rInner * 0.78;
      const by = cy - rInner * 0.78;
      const bw = Math.max(16.0, 6.5 * text.length + 6.0);
      badge = { text, x: bx, y: by, width: bw, height: 14 };
    }

    stations.push({
      id: nid,
      cx,
      cy,
      kind,
      hub,
      detached,
      ...(outerVertices ? { outerVertices } : {}),
      innerVertices,
      radius: outerRadius,
      ...(badge ? { badge } : {}),
      ...(nd.label !== undefined ? { label: nd.label } : {}),
      ...(nd.linkRef !== undefined ? { linkRef: nd.linkRef } : {}),
    });

    if (nd.label) {
      const lpos = nd.label_pos ?? 'N';
      const [vx, vy, anchor] = COMPASS_VECS[lpos] ?? COMPASS_VECS.N;
      const dist = outerRadius + 12.0;
      const lx = cx + vx * dist + (nd.label_dx ?? 0.0);
      const ly = cy + vy * dist + (nd.label_dy ?? 0.0);
      const placement = computeLabelPlacement(nd.label, lx, ly, anchor, 13.5, 0);
      nodeLabels.push({
        ...placement,
        nodeId: nid,
        ...(nd.linkRef !== undefined ? { linkRef: nd.linkRef } : {}),
      });
    }
  }

  return { stations, nodeLabels };
}

/** Compute full deterministic 2D hex-lace map layout from a declarative map specification. */
export function computeMapLayout<L extends string = string>(
  spec: HexMapSpec<L>,
  tokens: CartographyTokens = CARTOGRAPHY_TOKENS,
): ComputedMapGeometry<L> {
  const rawGridR = spec.grid?.r ?? tokens.grid.r;
  const gridR = Number.isFinite(rawGridR) && rawGridR > 0 ? rawGridR : tokens.grid.r;
  const padL = spec.padding?.left ?? 110;
  const padR = spec.padding?.right ?? 110;
  const padT = spec.padding?.top ?? 65;
  const padB = spec.padding?.bottom ?? 65;

  const nodesRaw = spec.nodes ?? {};
  const zonesRaw = spec.zones ?? [];
  const edgesRaw = spec.edges ?? [];

  const xs: number[] = [];
  const ys: number[] = [];
  const nodePos: Record<string, Point2D> = {};
  const nodeRadius: Record<string, number> = {};

  for (const [nid, nd] of Object.entries(nodesRaw)) {
    const pt = hexToPx(nd.col, nd.row, gridR);
    nodePos[nid] = pt;
    nodeRadius[nid] = nd.hub ? tokens.grid.hub_outer_r : tokens.grid.node_r;
    xs.push(pt[0]);
    ys.push(pt[1]);
  }

  for (const ed of edgesRaw) {
    for (const [wc, wr] of ed.route ?? []) {
      const [wx, wy] = hexToPx(wc, wr, gridR);
      xs.push(wx);
      ys.push(wy);
    }
  }

  const zoneGeoms = zonesRaw.map((zn) => computeZoneGeometry(zn, nodePos, gridR));
  for (const zg of zoneGeoms) {
    for (const [vx, vy] of zg.points) {
      xs.push(vx);
      ys.push(vy);
    }
  }

  if (xs.length === 0) {
    xs.push(0);
    ys.push(0);
  }

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const width = Math.max(1, Math.ceil(maxX - minX + padL + padR));
  const height = Math.max(1, Math.ceil(maxY - minY + padT + padB));
  const originX = padL - minX;
  const originY = padT - minY;
  const toCanvas = ([x, y]: Point2D): Point2D => [originX + x, originY + y];

  const zones = buildComputedZones(zoneGeoms, toCanvas);
  const { meshLines, meshPins } = buildBackdropMesh(width, height, originX, originY, gridR);
  const { edges, edgeLabels } = buildComputedEdges(
    edgesRaw,
    nodePos,
    nodeRadius,
    gridR,
    tokens,
    toCanvas,
  );
  const { stations, nodeLabels } = buildComputedStations(nodesRaw, nodePos, tokens, toCanvas);

  return {
    id: spec.id,
    title: spec.title,
    width,
    height,
    originX,
    originY,
    zones,
    meshLines,
    meshPins,
    edges,
    stations,
    edgeLabels,
    nodeLabels,
  };
}
