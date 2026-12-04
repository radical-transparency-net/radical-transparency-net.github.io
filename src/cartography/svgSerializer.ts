import { computeMapLayout, fmt } from './geometry';
import { STATION_ICONS } from './icons';
import { CARTOGRAPHY_TOKENS } from './tokens';
import type {
  CartographyTokens,
  ComputedEdge,
  ComputedLabelPlacement,
  ComputedStation,
  ComputedZone,
  HexMapSpec,
  IconPrimitive,
  IconRole,
  Point2D,
  ThemeMode,
} from './types';

const CHEVRON_PATH_D = 'M -4.2 -3.3 L 3.4 0 L -4.2 3.3 L -1.8 0 Z';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPoints(pts: Point2D[]): string {
  return pts.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(' ');
}

function iconRoleClass(role: IconRole): string {
  if (role === 'fill') {
    return 'icon-fill';
  }
  if (role === 'deprecated') {
    return 'icon-deprecated';
  }
  return 'icon-stroke';
}

function renderIconPrimitives(primitives: IconPrimitive[]): string {
  return primitives
    .map((prim) => {
      const cls = iconRoleClass(prim.role);
      const sw = prim.strokeWidth !== undefined ? ` stroke-width="${fmt(prim.strokeWidth)}"` : '';
      switch (prim.type) {
        case 'polygon':
          return `<polygon class="${cls}" points="${escapeXml(prim.points)}"${sw}/>`;
        case 'circle':
          return `<circle class="${cls}" cx="${fmt(prim.cx)}" cy="${fmt(prim.cy)}" r="${fmt(prim.r)}"${sw}/>`;
        case 'line':
          return `<line class="${cls}" x1="${fmt(prim.x1)}" y1="${fmt(prim.y1)}" x2="${fmt(prim.x2)}" y2="${fmt(prim.y2)}"${sw}/>`;
        case 'path':
          return `<path class="${cls}" d="${escapeXml(prim.d)}"${sw}/>`;
        case 'rect': {
          const rx = prim.rx !== undefined ? ` rx="${fmt(prim.rx)}"` : '';
          return `<rect class="${cls}" x="${fmt(prim.x)}" y="${fmt(prim.y)}" width="${fmt(prim.width)}" height="${fmt(prim.height)}"${rx}${sw}/>`;
        }
      }
    })
    .join('');
}

function emitTextElement(
  label: ComputedLabelPlacement,
  cssClass: string,
  fillColor?: string,
): string {
  if (label.lines.length === 0) {
    return '';
  }
  const fillAttr = fillColor ? ` fill="${escapeXml(fillColor)}"` : '';
  const xfAttr = label.transform ? ` transform="${escapeXml(label.transform)}"` : '';

  if (label.lines.length === 1) {
    return (
      `<text class="${cssClass}" x="${fmt(label.x)}" y="${fmt(label.y)}" ` +
      `text-anchor="${label.anchor}" dominant-baseline="central"${fillAttr}${xfAttr}>` +
      `${escapeXml(label.lines[0])}</text>`
    );
  }

  const tspans = label.lines
    .map((line, idx) => {
      const dyAttr = idx === 0 ? '0' : fmt(label.lineHeight);
      return `<tspan x="${fmt(label.x)}" dy="${dyAttr}">${escapeXml(line)}</tspan>`;
    })
    .join('');

  return (
    `<text class="${cssClass}" x="${fmt(label.x)}" y="${fmt(label.yStart)}" ` +
    `text-anchor="${label.anchor}" dominant-baseline="central"${fillAttr}${xfAttr}>` +
    `${tspans}</text>`
  );
}

function renderMultilineLabel(
  label: ComputedLabelPlacement,
  cssClass: string,
  haloClass?: string,
  fillColor?: string,
): string {
  if (haloClass) {
    return emitTextElement(label, haloClass) + emitTextElement(label, cssClass, fillColor);
  }
  return emitTextElement(label, cssClass, fillColor);
}

function renderThemeCss(tokens: CartographyTokens, theme: ThemeMode): string {
  const surf = tokens.surfaces[theme];
  const deprecatedCol = tokens.families.deprecated[theme];
  const monoFont = "'JetBrains Mono', 'Liberation Mono', ui-monospace, monospace";
  const sansFont = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

  return [
    `.canvas-bg { fill: ${surf.bg}; }`,
    `.mesh-line { fill: none; stroke: ${surf.mesh_stroke}; stroke-opacity: ${surf.mesh_opacity}; stroke-linecap: round; stroke-linejoin: round; }`,
    `.mesh-pin { fill: ${surf.mesh_stroke}; fill-opacity: ${surf.mesh_pin_opacity}; }`,
    `.zone-box { fill: ${surf.zone_fill}; stroke: ${surf.zone_fill}; stroke-opacity: ${surf.zone_border_opacity}; stroke-dasharray: 5 4; stroke-width: 1.15; stroke-linejoin: round; }`,
    `.zone-tag-halo { font-family: ${sansFont}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; fill: none; stroke: ${surf.halo}; stroke-width: 3.5px; stroke-opacity: 0.72; stroke-linejoin: round; stroke-linecap: round; }`,
    `.zone-tag { font-family: ${sansFont}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; fill: ${surf.muted}; }`,
    `.node-hex { fill: ${surf.node_fill}; stroke: ${surf.node_rim}; stroke-width: 2.1; stroke-linejoin: round; }`,
    `.node-hex-detached { fill: ${surf.node_fill}; stroke: ${surf.node_rim}; stroke-width: 2.1; stroke-dasharray: 4 3; stroke-linejoin: round; }`,
    `.node-hex-deprecated { fill: ${surf.node_fill}; stroke: ${deprecatedCol}; stroke-width: 2.1; stroke-dasharray: 4 3; stroke-linejoin: round; }`,
    `.hub-ring { fill: none; stroke: ${surf.node_rim}; stroke-width: 1.1; stroke-opacity: 0.65; stroke-linejoin: round; }`,
    `.hub-pin { fill: ${surf.node_rim}; fill-opacity: 0.75; }`,
    `.icon-stroke { fill: none; stroke: ${surf.node_rim}; stroke-linecap: round; stroke-linejoin: round; }`,
    `.icon-fill { fill: ${surf.node_rim}; }`,
    `.icon-deprecated { fill: none; stroke: ${deprecatedCol}; stroke-linecap: round; }`,
    `.uri-label-halo { font-family: ${monoFont}; font-size: 11.5px; font-weight: 600; fill: none; stroke: ${surf.halo}; stroke-width: 5px; stroke-linejoin: round; stroke-linecap: round; }`,
    `.uri-label { font-family: ${monoFont}; font-size: 11.5px; font-weight: 600; fill: ${surf.ink}; }`,
    `.rel-label-halo { font-family: ${monoFont}; font-size: 10.5px; font-weight: 700; fill: none; stroke: ${surf.halo}; stroke-width: 4.5px; stroke-linejoin: round; stroke-linecap: round; }`,
    `.rel-label { font-family: ${monoFont}; font-size: 10.5px; font-weight: 700; }`,
    `.node-badge-bg { fill: ${surf.ink}; }`,
    `.node-badge-text { font-family: ${monoFont}; font-size: 9px; font-weight: 700; fill: ${surf.node_fill}; text-anchor: middle; }`,
  ].join('\n  ');
}

function renderZoneElement(zone: ComputedZone, zoneOpacities: [number, number, number]): string {
  const zop = zoneOpacities[zone.shade % zoneOpacities.length];
  let shapeEl = '';
  if (zone.shape === 'poly') {
    shapeEl = `<polygon class="zone-box" points="${formatPoints(zone.points)}" style="fill-opacity: ${zop}"/>`;
  } else if (zone.bounds) {
    const b = zone.bounds;
    shapeEl =
      `<rect class="zone-box" x="${fmt(b.x)}" y="${fmt(b.y)}" ` +
      `width="${fmt(b.width)}" height="${fmt(b.height)}" rx="14" style="fill-opacity: ${zop}"/>`;
  }
  const labelEl = zone.label
    ? renderMultilineLabel(zone.label, 'zone-tag', 'zone-tag-halo')
    : '';
  return shapeEl + labelEl;
}

function renderEdgesLayer(
  edges: ComputedEdge[],
  tokens: CartographyTokens,
  theme: ThemeMode,
): string {
  const haloHex = tokens.surfaces[theme].halo;
  const edgePaths: string[] = [];
  const edgeChevrons: string[] = [];
  const edgeDockBeads: string[] = [];

  for (const edge of edges) {
    const famHex = tokens.families[edge.family][theme];
    const stCfg = tokens.styles[edge.style];
    const sw = stCfg.stroke_width;
    const dash = stCfg.dasharray ? ` stroke-dasharray="${escapeXml(stCfg.dasharray)}"` : '';

    edgePaths.push(
      `<path d="${escapeXml(edge.pathD)}" fill="none" stroke="${famHex}" ` +
        `stroke-width="${fmt(sw)}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`,
    );

    edgeDockBeads.push(
      `<circle cx="${fmt(edge.dockBead[0])}" cy="${fmt(edge.dockBead[1])}" ` +
        `r="${fmt(Math.max(2.1, sw * 0.92))}" fill="${famHex}" stroke="${haloHex}" stroke-width="1.0"/>`,
    );

    for (const chev of edge.chevrons) {
      edgeChevrons.push(
        `<g transform="translate(${fmt(chev.x)}, ${fmt(chev.y)}) rotate(${fmt(chev.angleDeg)}) scale(${fmt(chev.scale)})">` +
          `<path d="${CHEVRON_PATH_D}" fill="${haloHex}" stroke="${haloHex}" stroke-width="2.2" stroke-linejoin="round"/>` +
          `<path d="${CHEVRON_PATH_D}" fill="${famHex}"/>` +
          `</g>`,
      );
    }
  }

  return `${edgePaths.join('')}${edgeChevrons.join('')}${edgeDockBeads.join('')}`;
}

function renderStationElement(station: ComputedStation): string {
  const parts: string[] = [];

  if (station.hub && station.outerVertices) {
    parts.push(`<polygon class="hub-ring" points="${formatPoints(station.outerVertices)}"/>`);
    for (const [vx, vy] of station.outerVertices) {
      parts.push(`<circle class="hub-pin" cx="${fmt(vx)}" cy="${fmt(vy)}" r="1.45"/>`);
    }
  }

  const hexClass =
    station.kind === 'deprecated'
      ? 'node-hex-deprecated'
      : station.detached
        ? 'node-hex-detached'
        : 'node-hex';

  parts.push(`<polygon class="${hexClass}" points="${formatPoints(station.innerVertices)}"/>`);
  parts.push(
    `<g transform="translate(${fmt(station.cx)}, ${fmt(station.cy)})">` +
      `${renderIconPrimitives(STATION_ICONS[station.kind])}</g>`,
  );

  if (station.badge) {
    const b = station.badge;
    parts.push(
      `<rect class="node-badge-bg" x="${fmt(b.x - 0.5 * b.width)}" y="${fmt(b.y - 0.5 * b.height)}" ` +
        `width="${fmt(b.width)}" height="${fmt(b.height)}" rx="7"/>` +
        `<text class="node-badge-text" x="${fmt(b.x)}" y="${fmt(b.y)}" dominant-baseline="central">` +
        `${escapeXml(b.text)}</text>`,
    );
  }

  return parts.join('');
}

/** Serialize a declarative HexMapSpec into a standalone 5-layer XML-escaped SVG string. */
export function serializeMapToSvg<L extends string = string>(
  spec: HexMapSpec<L>,
  theme: ThemeMode = 'light',
  tokens: CartographyTokens = CARTOGRAPHY_TOKENS,
): string {
  const layout = computeMapLayout(spec, tokens);
  const surf = tokens.surfaces[theme];
  const css = renderThemeCss(tokens, theme);

  const zonesMarkup = layout.zones
    .map((zone) => renderZoneElement(zone, surf.zone_opacities))
    .join('');

  const meshPinsMarkup = layout.meshPins
    .map(([vx, vy]) => `<circle class="mesh-pin" cx="${fmt(vx)}" cy="${fmt(vy)}" r="1.05"/>`)
    .join('');

  const edgesMarkup = renderEdgesLayer(layout.edges, tokens, theme);
  const stationsMarkup = layout.stations.map(renderStationElement).join('');

  const edgeLabelsMarkup = layout.edgeLabels
    .map((el) =>
      renderMultilineLabel(el, 'rel-label', 'rel-label-halo', tokens.families[el.family][theme]),
    )
    .join('');

  const nodeLabelsMarkup = layout.nodeLabels
    .map((nl) => renderMultilineLabel(nl, 'uri-label', 'uri-label-halo'))
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${layout.width} ${layout.height}">
  <style>
  ${css}
  </style>
  <defs>
    <radialGradient id="mesh-vignette" cx="50%" cy="50%" r="65%">
      <stop offset="55%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#282828"/>
    </radialGradient>
    <mask id="mesh-fade-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${layout.width}" height="${layout.height}">
      <rect x="0" y="0" width="${layout.width}" height="${layout.height}" fill="url(#mesh-vignette)"/>
    </mask>
  </defs>
  <rect class="canvas-bg" x="0" y="0" width="${layout.width}" height="${layout.height}" rx="10"/>
  <g id="layer-zones">
    ${zonesMarkup}
  </g>
  <g id="layer-tullegrond" mask="url(#mesh-fade-mask)">
    <path class="mesh-line" stroke-width="0.7" d="${escapeXml(layout.meshLines)}"/>
    <g>${meshPinsMarkup}</g>
  </g>
  <g id="layer-edges">
    ${edgesMarkup}
  </g>
  <g id="layer-stations">
    ${stationsMarkup}
  </g>
  <g id="layer-labels">
    ${edgeLabelsMarkup}
    ${nodeLabelsMarkup}
  </g>
</svg>
`;
}
