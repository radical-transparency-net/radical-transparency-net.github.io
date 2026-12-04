import type { IconPrimitive, NodeKind } from './types';

/**
 * All 14 normalized [-8.5, +8.5] station symbology glyphs translated into typed
 * SVG primitives from visuals-branding-design/cartography/icons.json.
 */
export const STATION_ICONS: Record<NodeKind, IconPrimitive[]> = {
  resource: [
    { type: 'polygon', role: 'stroke', points: '0,-7.5 7.5,0 0,7.5 -7.5,0', strokeWidth: 1.6 },
    { type: 'circle', role: 'fill', cx: 0, cy: 0, r: 2.1 },
  ],
  concept: [
    { type: 'circle', role: 'stroke', cx: 0, cy: 0, r: 4.6, strokeWidth: 1.65 },
    { type: 'circle', role: 'fill', cx: 0, cy: 0, r: 1.6 },
    { type: 'line', role: 'stroke', x1: 0, y1: -8.0, x2: 0, y2: -5.8, strokeWidth: 1.5 },
    { type: 'line', role: 'stroke', x1: 0, y1: 5.8, x2: 0, y2: 8.0, strokeWidth: 1.5 },
    { type: 'line', role: 'stroke', x1: -8.0, y1: 0, x2: -5.8, y2: 0, strokeWidth: 1.5 },
    { type: 'line', role: 'stroke', x1: 5.8, y1: 0, x2: 8.0, y2: 0, strokeWidth: 1.5 },
  ],
  representation: [
    { type: 'path', role: 'stroke', d: 'M -5.5 -7.5 H 1.8 L 5.5 -3.8 V 7.5 H -5.5 Z', strokeWidth: 1.6 },
    { type: 'path', role: 'stroke', d: 'M 1.8 -7.5 V -3.8 H 5.5', strokeWidth: 1.4 },
    { type: 'line', role: 'stroke', x1: -3.0, y1: 0.8, x2: 3.0, y2: 0.8, strokeWidth: 1.4 },
    { type: 'line', role: 'stroke', x1: -3.0, y1: 3.8, x2: 2.0, y2: 3.8, strokeWidth: 1.4 },
  ],
  pid: [
    { type: 'circle', role: 'stroke', cx: 0, cy: -5.2, r: 2.1, strokeWidth: 1.55 },
    { type: 'line', role: 'stroke', x1: 0, y1: -3.1, x2: 0, y2: 7.0, strokeWidth: 1.65 },
    { type: 'line', role: 'stroke', x1: -3.8, y1: -0.8, x2: 3.8, y2: -0.8, strokeWidth: 1.55 },
    { type: 'path', role: 'stroke', d: 'M -6.2 2.4 A 6.4 6.4 0 0 0 6.2 2.4', strokeWidth: 1.65 },
  ],
  profile: [
    { type: 'polygon', role: 'stroke', points: '0,-7.8 6.8,-3.9 6.8,3.9 0,7.8 -6.8,3.9 -6.8,-3.9', strokeWidth: 1.5 },
    { type: 'path', role: 'stroke', d: 'M -3.4 0.2 L -1.0 2.7 L 3.8 -2.5', strokeWidth: 1.75 },
  ],
  metadata: [
    { type: 'circle', role: 'fill', cx: -5.5, cy: -4.2, r: 1.25 },
    { type: 'line', role: 'stroke', x1: -2.2, y1: -4.2, x2: 6.0, y2: -4.2, strokeWidth: 1.6 },
    { type: 'circle', role: 'fill', cx: -5.5, cy: 0.0, r: 1.25 },
    { type: 'line', role: 'stroke', x1: -2.2, y1: 0.0, x2: 6.0, y2: 0.0, strokeWidth: 1.6 },
    { type: 'circle', role: 'fill', cx: -5.5, cy: 4.2, r: 1.25 },
    { type: 'line', role: 'stroke', x1: -2.2, y1: 4.2, x2: 4.2, y2: 4.2, strokeWidth: 1.6 },
  ],
  linkset: [
    { type: 'line', role: 'stroke', x1: 0, y1: -5.6, x2: -5.4, y2: 4.4, strokeWidth: 1.5 },
    { type: 'line', role: 'stroke', x1: 0, y1: -5.6, x2: 5.4, y2: 4.4, strokeWidth: 1.5 },
    { type: 'line', role: 'stroke', x1: -5.4, y1: 4.4, x2: 5.4, y2: 4.4, strokeWidth: 1.5 },
    { type: 'circle', role: 'fill', cx: 0, cy: -5.6, r: 2.1 },
    { type: 'circle', role: 'fill', cx: -5.4, cy: 4.4, r: 2.1 },
    { type: 'circle', role: 'fill', cx: 5.4, cy: 4.4, r: 2.1 },
  ],
  api: [
    { type: 'path', role: 'stroke', d: 'M -2.5 -6.5 C -5.0 -6.5 -4.8 -2.0 -7.0 0.0 C -4.8 2.0 -5.0 6.5 -2.5 6.5', strokeWidth: 1.7 },
    { type: 'path', role: 'stroke', d: 'M 2.5 -6.5 C 5.0 -6.5 4.8 -2.0 7.0 0.0 C 4.8 2.0 5.0 6.5 2.5 6.5', strokeWidth: 1.7 },
    { type: 'circle', role: 'fill', cx: 0, cy: 0, r: 1.7 },
  ],
  subset: [
    { type: 'polygon', role: 'stroke', points: '-6.8,-6.0 6.8,-6.0 2.0,0.4 2.0,6.6 -2.0,4.8 -2.0,0.4', strokeWidth: 1.6 },
  ],
  catalog: [
    { type: 'rect', role: 'stroke', x: -6.4, y: -6.4, width: 5.0, height: 5.0, rx: 1.0, strokeWidth: 1.5 },
    { type: 'rect', role: 'stroke', x: 1.4, y: -6.4, width: 5.0, height: 5.0, rx: 1.0, strokeWidth: 1.5 },
    { type: 'rect', role: 'stroke', x: -6.4, y: 1.4, width: 5.0, height: 5.0, rx: 1.0, strokeWidth: 1.5 },
    { type: 'rect', role: 'stroke', x: 1.4, y: 1.4, width: 5.0, height: 5.0, rx: 1.0, strokeWidth: 1.5 },
  ],
  sitemap: [
    { type: 'rect', role: 'fill', x: -2.0, y: -7.2, width: 4.0, height: 3.2, rx: 0.8 },
    { type: 'path', role: 'stroke', d: 'M 0 -4.0 V -0.4 M -5.6 -0.4 H 5.6 M -5.6 -0.4 V 3.4 M 0 -0.4 V 3.4 M 5.6 -0.4 V 3.4', strokeWidth: 1.5 },
    { type: 'circle', role: 'fill', cx: -5.6, cy: 5.0, r: 1.7 },
    { type: 'circle', role: 'fill', cx: 0, cy: 5.0, r: 1.7 },
    { type: 'circle', role: 'fill', cx: 5.6, cy: 5.0, r: 1.7 },
  ],
  robots: [
    { type: 'path', role: 'stroke', d: 'M -6.8 6.5 H 6.8 M -5.0 6.5 V -3.5 L 0 -6.8 L 5.0 -3.5 V 6.5', strokeWidth: 1.6 },
    { type: 'rect', role: 'fill', x: -1.6, y: 0.5, width: 3.2, height: 6.0, rx: 0.6 },
  ],
  version: [
    { type: 'path', role: 'stroke', d: 'M -5.8 -2.8 A 6.6 6.6 0 1 1 -5.8 3.2', strokeWidth: 1.65 },
    { type: 'path', role: 'stroke', d: 'M -7.6 -1.4 L -5.8 -3.4 L -3.4 -2.2', strokeWidth: 1.5 },
    { type: 'circle', role: 'fill', cx: 0, cy: 0, r: 1.9 },
  ],
  deprecated: [
    { type: 'line', role: 'deprecated', x1: -5.6, y1: -5.6, x2: 5.6, y2: 5.6, strokeWidth: 2.4 },
    { type: 'line', role: 'deprecated', x1: 5.6, y1: -5.6, x2: -5.6, y2: 5.6, strokeWidth: 2.4 },
  ],
};
