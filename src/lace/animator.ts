import {
  CANVAS_SIZE,
  CENTER,
  type LineSegment,
  type MedallionGeometry,
  type PicotLoop,
  type Point2D,
} from './medallion';

export const BUILDUP_DURATION_MS = 3200;
export const LACE_INK_HEX = '#0b1c30';

export interface StageProgress {
  readonly rails: number;
  readonly lintkant: number;
  readonly mesh: number;
  readonly spiders: number;
}

export interface DrawMedallionOptions {
  readonly size: number;
  readonly dpr: number;
  readonly ink?: string;
}

/**
 * Minimal structural subset of CanvasRenderingContext2D required for drawing,
 * allowing lightweight mock contexts in Node unit tests.
 */
export interface CanvasContext2DLike {
  save(): void;
  restore(): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  translate(x: number, y: number): void;
  scale(x: number, y: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number): void;
  stroke(): void;
  fill(): void;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  fillStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  globalAlpha: number;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function stageWindow(progress: number, start: number, end: number): number {
  if (end <= start) return progress >= end ? 1 : 0;
  return easeOutCubic((progress - start) / (end - start));
}

export function computeBuildupStages(progress: number): StageProgress {
  const p = clamp01(progress);
  if (p >= 1) {
    return { rails: 1, lintkant: 1, mesh: 1, spiders: 1 };
  }
  return {
    rails: stageWindow(p, 0.0, 0.3),
    lintkant: stageWindow(p, 0.22, 0.55),
    mesh: stageWindow(p, 0.42, 0.85),
    spiders: stageWindow(p, 0.72, 1.0),
  };
}

function strokeProgressiveLoop(
  ctx: CanvasContext2DLike,
  pts: readonly Point2D[],
  fraction: number,
  lineWidth: number,
  alpha: number,
): void {
  const n = pts.length;
  if (n < 2 || fraction <= 0) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();

  if (fraction >= 0.999) {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < n; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const exactSteps = fraction * n;
  const wholeSteps = Math.floor(exactSteps);
  const frac = exactSteps - wholeSteps;

  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i <= wholeSteps && i < n; i += 1) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }

  if (frac > 0.001 && wholeSteps < n) {
    const a = pts[wholeSteps];
    const b = pts[(wholeSteps + 1) % n];
    ctx.lineTo(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac);
  }

  ctx.stroke();
  ctx.restore();
}

function drawPicots(
  ctx: CanvasContext2DLike,
  picots: readonly PicotLoop[],
  fraction: number,
): void {
  const count = Math.floor(fraction * picots.length);
  if (count <= 0) return;

  ctx.save();
  ctx.lineWidth = 0.82;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  for (let i = 0; i < count; i += 1) {
    const picot = picots[i];
    ctx.moveTo(picot.b1.x, picot.b1.y);
    ctx.quadraticCurveTo(picot.c1.x, picot.c1.y, picot.tip.x, picot.tip.y);
    ctx.quadraticCurveTo(picot.c2.x, picot.c2.y, picot.b2.x, picot.b2.y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawCrossTicks(
  ctx: CanvasContext2DLike,
  ticks: readonly LineSegment[],
  fraction: number,
): void {
  const count = Math.floor(fraction * ticks.length);
  if (count <= 0) return;

  ctx.save();
  ctx.lineWidth = 0.56;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  for (let i = 0; i < count; i += 1) {
    const seg = ticks[i];
    ctx.moveTo(seg.a.x, seg.a.y);
    ctx.lineTo(seg.b.x, seg.b.y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawMeshSegments(
  ctx: CanvasContext2DLike,
  segments: readonly LineSegment[],
  fraction: number,
): void {
  const total = segments.length;
  if (total === 0 || fraction <= 0) return;

  const exact = fraction * total;
  const fullCount = Math.min(total, Math.floor(exact));
  const frontierWidth = 10;

  ctx.save();
  ctx.lineWidth = 0.92;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();

  const solidEnd = fraction >= 0.999 ? total : Math.max(0, fullCount - frontierWidth);
  for (let i = 0; i < solidEnd; i += 1) {
    const seg = segments[i];
    ctx.moveTo(seg.a.x, seg.a.y);
    ctx.lineTo(seg.b.x, seg.b.y);
  }
  ctx.stroke();

  if (fraction < 0.999) {
    const activeEnd = Math.min(total, fullCount + 1);
    ctx.beginPath();
    for (let i = solidEnd; i < activeEnd; i += 1) {
      const seg = segments[i];
      const localT = clamp01(exact - i);
      if (localT <= 0) continue;
      ctx.moveTo(seg.a.x, seg.a.y);
      ctx.lineTo(
        seg.a.x + (seg.b.x - seg.a.x) * localT,
        seg.a.y + (seg.b.y - seg.a.y) * localT,
      );
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawNodes(
  ctx: CanvasContext2DLike,
  nodes: readonly Point2D[],
  radius: number,
  fraction: number,
  alpha: number,
): void {
  const count = Math.floor(fraction * nodes.length);
  if (count <= 0) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (let i = 0; i < count; i += 1) {
    const pt = nodes[i];
    ctx.moveTo(pt.x + radius, pt.y);
    ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function drawSpiders(
  ctx: CanvasContext2DLike,
  geom: MedallionGeometry,
  fraction: number,
): void {
  const total = geom.spiders.length;
  if (total === 0 || fraction <= 0) return;

  const exact = fraction * total;
  const fullCount = Math.min(total, Math.floor(exact));
  const activeCount = fraction >= 0.999 ? total : Math.min(total, fullCount + 1);

  ctx.save();
  ctx.lineWidth = 0.62;
  ctx.globalAlpha = 0.92;

  for (let i = 0; i < activeCount; i += 1) {
    const spider = geom.spiders[i];
    const localT = fraction >= 0.999 ? 1 : clamp01(exact - i);
    if (localT <= 0.02) continue;

    ctx.beginPath();
    for (let k = 0; k < spider.legs.length; k += 1) {
      const leg = spider.legs[k];
      const lx = spider.center.x + (leg.x - spider.center.x) * localT;
      const ly = spider.center.y + (leg.y - spider.center.y) * localT;
      ctx.moveTo(spider.center.x, spider.center.y);
      ctx.lineTo(lx, ly);
    }
    ctx.stroke();

    const beadR = 1.6 * Math.min(1, localT * 1.4);
    ctx.beginPath();
    ctx.arc(spider.center.x, spider.center.y, beadR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawMedallionFrame(
  ctx: CanvasContext2DLike,
  geom: MedallionGeometry,
  progress: number,
  options: DrawMedallionOptions,
): void {
  const { size, dpr, ink = LACE_INK_HEX } = options;
  if (!Number.isFinite(size) || size <= 0 || !Number.isFinite(dpr) || dpr <= 0) {
    return;
  }

  const stages = computeBuildupStages(progress);
  const scaleFactor = size / CANVAS_SIZE;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  ctx.scale(scaleFactor, scaleFactor);
  ctx.translate(CENTER, CENTER);

  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Stage 1: Scalloped outer & inner lintkant rails
  if (stages.rails > 0) {
    strokeProgressiveLoop(ctx, geom.outerPts, stages.rails, 1.05, 0.95);
    strokeProgressiveLoop(ctx, geom.innerPts, stages.rails, 1.05, 0.95);
  }

  // Stage 2: Center warp spine, alternating linen cross-ticks, and outward picots
  if (stages.lintkant > 0) {
    strokeProgressiveLoop(ctx, geom.centerPts, stages.lintkant, 0.5, 0.65);
    drawCrossTicks(ctx, geom.crossTicks, stages.lintkant);
    drawPicots(ctx, geom.picots, stages.lintkant);
  }

  // Stage 3: Ribbon anchor beads, 60° tullegrond hex mesh, and bobbin pin nodes
  if (stages.mesh > 0) {
    drawNodes(ctx, geom.anchorBeads, 1.05, stages.mesh, 0.9);
    drawMeshSegments(ctx, geom.meshSegments, stages.mesh);
    drawNodes(ctx, geom.pinNodes, 0.95, Math.max(0, (stages.mesh - 0.15) / 0.85), 0.88);
  }

  // Stage 4: 6-legged spinnen spider crossings
  if (stages.spiders > 0) {
    drawSpiders(ctx, geom, stages.spiders);
  }

  ctx.restore();
}
