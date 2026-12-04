import React, { useId, useMemo, useState } from 'react';
import { computeMapLayout, fmt, pointyHexVertices } from '../../cartography/geometry';
import { STATION_ICONS } from '../../cartography/icons';
import { CARTOGRAPHY_TOKENS } from '../../cartography/tokens';
import type {
  ComputedEdge,
  ComputedEdgeLabel,
  ComputedLabelPlacement,
  ComputedStation,
  ComputedZone,
  HexMapSpec,
  IconPrimitive,
  LinkTarget,
  Point2D,
  ThemeMode,
} from '../../cartography/types';
import { linkRegistry } from '../../data/cartography/linkRegistry';

export const CHEVRON_PATH_D = 'M -4.2 -3.3 L 3.4 0 L -4.2 3.3 L -1.8 0 Z';

const MONO_FONT = "'JetBrains Mono', 'Liberation Mono', ui-monospace, monospace";
const SANS_FONT = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

export interface HexMapHoverInfo {
  id: string;
  sourceLabel: string;
  target: LinkTarget;
}

export interface HexMapSvgProps {
  spec: HexMapSpec;
  theme?: ThemeMode;
  activeTargetId?: string | null;
  onHoverTarget?: (info: HexMapHoverInfo | null) => void;
  onNavigateInternal?: (to: string) => void;
  canTriggerClick?: () => boolean;
  className?: string;
  style?: React.CSSProperties;
}

export interface HexLinkClickEvent {
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  button: number;
  preventDefault: () => void;
}

/**
 * Enforce tap-vs-pan suppression and intercept unmodified primary clicks
 * on internal HashRouter pattern links.
 */
export function handleHexLinkClick(
  event: HexLinkClickEvent,
  target: LinkTarget,
  options: {
    canTriggerClick?: () => boolean;
    onNavigateInternal?: (to: string) => void;
  },
): void {
  if (options.canTriggerClick && !options.canTriggerClick()) {
    event.preventDefault();
    return;
  }
  if (target.kind === 'internal') {
    const isUnmodifiedPrimary =
      !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0;
    if (isUnmodifiedPrimary && options.onNavigateInternal) {
      event.preventDefault();
      options.onNavigateInternal(target.to);
    }
  }
}

function formatPoints(pts: Point2D[]): string {
  return pts.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(' ');
}

function normalizeLabelText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function formatLinkAriaLabel(sourceLabel: string, target: LinkTarget): string {
  const cleanSource = normalizeLabelText(sourceLabel);
  const suffix = target.kind === 'external' ? ' (opens in new tab)' : '';
  if (!cleanSource || cleanSource === target.label) {
    return `${target.label}${suffix}`;
  }
  return `${cleanSource} — ${target.label}${suffix}`;
}

function computeEdgeLabelHitBox(label: ComputedEdgeLabel): {
  x: number;
  y: number;
  width: number;
  height: number;
  transform?: string;
} {
  const maxCols = Math.max(...label.lines.map((line) => line.length), 1);
  const width = Math.max(24, maxCols * 6.5 + 8);
  const height = Math.max(18, label.lines.length * label.lineHeight + 6);
  let x = label.x - width * 0.5;
  if (label.anchor === 'start') {
    x = label.x - 4;
  } else if (label.anchor === 'end') {
    x = label.x - width + 4;
  }
  const y = label.y - height * 0.5;
  return { x, y, width, height, transform: label.transform };
}

/** Render typed station icon primitives as React SVG elements without raw HTML injection. */
export const StationIconPrimitives: React.FC<{
  primitives: IconPrimitive[];
  strokeColor: string;
  deprecatedColor: string;
}> = ({ primitives, strokeColor, deprecatedColor }) => (
  <>
    {primitives.map((prim, idx) => {
      const isFill = prim.role === 'fill';
      const isDeprecated = prim.role === 'deprecated';
      const commonProps = isFill
        ? { fill: strokeColor, stroke: 'none' }
        : {
            fill: 'none',
            stroke: isDeprecated ? deprecatedColor : strokeColor,
            strokeLinecap: 'round' as const,
            strokeLinejoin: isDeprecated ? undefined : ('round' as const),
            strokeWidth: prim.strokeWidth,
          };

      switch (prim.type) {
        case 'polygon':
          return <polygon key={idx} points={prim.points} {...commonProps} />;
        case 'circle':
          return (
            <circle
              key={idx}
              cx={fmt(prim.cx)}
              cy={fmt(prim.cy)}
              r={fmt(prim.r)}
              {...commonProps}
            />
          );
        case 'line':
          return (
            <line
              key={idx}
              x1={fmt(prim.x1)}
              y1={fmt(prim.y1)}
              x2={fmt(prim.x2)}
              y2={fmt(prim.y2)}
              {...commonProps}
            />
          );
        case 'path':
          return <path key={idx} d={prim.d} {...commonProps} />;
        case 'rect':
          return (
            <rect
              key={idx}
              x={fmt(prim.x)}
              y={fmt(prim.y)}
              width={fmt(prim.width)}
              height={fmt(prim.height)}
              rx={prim.rx !== undefined ? fmt(prim.rx) : undefined}
              {...commonProps}
            />
          );
      }
    })}
  </>
);

interface SvgMultilineLabelProps {
  label: ComputedLabelPlacement;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  letterSpacing?: string;
  fill: string;
  haloColor?: string;
  haloWidth?: number;
  haloOpacity?: number;
  opacity?: number;
}

const SvgMultilineLabel: React.FC<SvgMultilineLabelProps> = ({
  label,
  fontFamily,
  fontSize,
  fontWeight,
  letterSpacing,
  fill,
  haloColor,
  haloWidth,
  haloOpacity,
  opacity,
}) => {
  if (label.lines.length === 0) {
    return null;
  }

  const baseY = label.lines.length === 1 ? fmt(label.y) : fmt(label.yStart);
  const children =
    label.lines.length === 1
      ? label.lines[0]
      : label.lines.map((line, idx) => (
          <tspan key={idx} x={fmt(label.x)} dy={idx === 0 ? 0 : fmt(label.lineHeight)}>
            {line}
          </tspan>
        ));

  return (
    <g opacity={opacity} style={{ pointerEvents: 'none' }}>
      {haloColor && (
        <text
          x={fmt(label.x)}
          y={baseY}
          textAnchor={label.anchor}
          dominantBaseline="central"
          transform={label.transform}
          fill="none"
          stroke={haloColor}
          strokeWidth={haloWidth}
          strokeOpacity={haloOpacity}
          strokeLinejoin="round"
          strokeLinecap="round"
          fontFamily={fontFamily}
          fontSize={fontSize}
          fontWeight={fontWeight}
          letterSpacing={letterSpacing}
        >
          {children}
        </text>
      )}
      <text
        x={fmt(label.x)}
        y={baseY}
        textAnchor={label.anchor}
        dominantBaseline="central"
        transform={label.transform}
        fill={fill}
        fontFamily={fontFamily}
        fontSize={fontSize}
        fontWeight={fontWeight}
        letterSpacing={letterSpacing}
      >
        {children}
      </text>
    </g>
  );
};

function resolveTarget(linkRef?: string): LinkTarget | undefined {
  if (!linkRef) {
    return undefined;
  }
  return (linkRegistry as Record<string, LinkTarget>)[linkRef];
}

export const HexMapSvg: React.FC<HexMapSvgProps> = ({
  spec,
  theme = 'light',
  activeTargetId,
  onHoverTarget,
  onNavigateInternal,
  canTriggerClick,
  className,
  style,
}) => {
  const layout = useMemo(() => computeMapLayout(spec, CARTOGRAPHY_TOKENS), [spec]);
  const [internalActiveId, setInternalActiveId] = useState<string | null>(null);

  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const vignetteId = `mesh-vignette-${safeId}`;
  const maskId = `mesh-fade-mask-${safeId}`;

  const surf = CARTOGRAPHY_TOKENS.surfaces[theme];
  const deprecatedCol = CARTOGRAPHY_TOKENS.families.deprecated[theme];
  const focusHaloColor = theme === 'dark' ? '#4cc9f0' : '#0051d5';

  const effectiveActiveId = activeTargetId !== undefined ? activeTargetId : internalActiveId;

  const edgeLabelsByIndex = useMemo(() => {
    const map = new Map<number, ComputedEdgeLabel>();
    for (const el of layout.edgeLabels) {
      map.set(el.edgeIndex, el);
    }
    return map;
  }, [layout.edgeLabels]);

  const activateTarget = (info: HexMapHoverInfo) => {
    setInternalActiveId(info.id);
    onHoverTarget?.(info);
  };

  const deactivateTarget = (elementId: string) => {
    setInternalActiveId((prev) => (prev === elementId ? null : prev));
    onHoverTarget?.(null);
  };

  const makeInteractiveLinkProps = (
    elementId: string,
    sourceLabel: string,
    target: LinkTarget,
  ) => {
    const hoverInfo: HexMapHoverInfo = {
      id: elementId,
      sourceLabel: normalizeLabelText(sourceLabel),
      target,
    };

    return {
      className: 'hexmap-link',
      href: target.kind === 'internal' ? `#${target.to}` : target.url,
      target: target.kind === 'external' ? '_blank' : undefined,
      rel: target.kind === 'external' ? 'noopener noreferrer' : undefined,
      'aria-label': formatLinkAriaLabel(sourceLabel, target),
      onClick: (e: React.MouseEvent<HTMLAnchorElement>) =>
        handleHexLinkClick(e, target, { canTriggerClick, onNavigateInternal }),
      onMouseEnter: () => activateTarget(hoverInfo),
      onMouseLeave: () => deactivateTarget(elementId),
      onFocus: () => activateTarget(hoverInfo),
      onBlur: () => deactivateTarget(elementId),
    };
  };

  const renderZone = (zone: ComputedZone) => {
    const zop = surf.zone_opacities[zone.shade % surf.zone_opacities.length];
    return (
      <g key={zone.id}>
        {zone.shape === 'poly' ? (
          <polygon
            points={formatPoints(zone.points)}
            fill={surf.zone_fill}
            fillOpacity={zop}
            stroke={surf.zone_fill}
            strokeOpacity={surf.zone_border_opacity}
            strokeDasharray="5 4"
            strokeWidth={1.15}
            strokeLinejoin="round"
          />
        ) : zone.bounds ? (
          <rect
            x={fmt(zone.bounds.x)}
            y={fmt(zone.bounds.y)}
            width={fmt(zone.bounds.width)}
            height={fmt(zone.bounds.height)}
            rx={14}
            fill={surf.zone_fill}
            fillOpacity={zop}
            stroke={surf.zone_fill}
            strokeOpacity={surf.zone_border_opacity}
            strokeDasharray="5 4"
            strokeWidth={1.15}
            strokeLinejoin="round"
          />
        ) : null}
        {zone.label && (
          <SvgMultilineLabel
            label={zone.label}
            fontFamily={SANS_FONT}
            fontSize={10.5}
            fontWeight={700}
            letterSpacing="0.08em"
            fill={surf.muted}
            haloColor={surf.halo}
            haloWidth={3.5}
            haloOpacity={0.72}
          />
        )}
      </g>
    );
  };

  const renderEdge = (edge: ComputedEdge) => {
    const edgeId = `edge:${edge.index}`;
    const target = resolveTarget(edge.linkRef);
    const isActive = effectiveActiveId === edgeId;
    const isDimmed = effectiveActiveId !== null && !isActive;
    const famHex = CARTOGRAPHY_TOKENS.families[edge.family][theme];
    const stCfg = CARTOGRAPHY_TOKENS.styles[edge.style];
    const sw = stCfg.stroke_width;
    const edgeLabel = edgeLabelsByIndex.get(edge.index);
    const sourceLabel = edgeLabel ? edgeLabel.lines.join(' ') : edge.rel || `${edge.from} → ${edge.to}`;

    const visualEdge = (
      <g className="hexmap-edge" opacity={isDimmed ? 0.45 : undefined}>
        {isActive && (
          <path
            className="hexmap-focus-halo"
            d={edge.pathD}
            fill="none"
            stroke={focusHaloColor}
            strokeOpacity={theme === 'dark' ? 0.38 : 0.26}
            strokeWidth={sw + 7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <path
          d={edge.pathD}
          fill="none"
          stroke={famHex}
          strokeWidth={fmt(sw)}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={stCfg.dasharray ?? undefined}
        />
        {edge.chevrons.map((chev, idx) => (
          <g
            key={idx}
            transform={`translate(${fmt(chev.x)}, ${fmt(chev.y)}) rotate(${fmt(chev.angleDeg)}) scale(${fmt(chev.scale)})`}
          >
            <path
              d={CHEVRON_PATH_D}
              fill={surf.halo}
              stroke={surf.halo}
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
            <path d={CHEVRON_PATH_D} fill={famHex} />
          </g>
        ))}
        <circle
          cx={fmt(edge.dockBead[0])}
          cy={fmt(edge.dockBead[1])}
          r={fmt(Math.max(2.1, sw * 0.92))}
          fill={famHex}
          stroke={surf.halo}
          strokeWidth={1}
        />
      </g>
    );

    if (!target) {
      return <React.Fragment key={edgeId}>{visualEdge}</React.Fragment>;
    }

    const labelHitBox = edgeLabel ? computeEdgeLabelHitBox(edgeLabel) : null;

    return (
      <a key={edgeId} {...makeInteractiveLinkProps(edgeId, sourceLabel, target)}>
        {visualEdge}
        <path
          d={edge.pathD}
          fill="none"
          stroke="transparent"
          strokeWidth={18}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {labelHitBox && (
          <rect
            x={fmt(labelHitBox.x)}
            y={fmt(labelHitBox.y)}
            width={fmt(labelHitBox.width)}
            height={fmt(labelHitBox.height)}
            rx={4}
            fill="transparent"
            transform={labelHitBox.transform}
          />
        )}
      </a>
    );
  };

  const renderStation = (station: ComputedStation) => {
    const stationId = `node:${station.id}`;
    const target = resolveTarget(station.linkRef);
    const isActive = effectiveActiveId === stationId;
    const isDeprecated = station.kind === 'deprecated';
    const hexClass = isDeprecated
      ? 'node-hex-deprecated'
      : station.detached
        ? 'node-hex-detached'
        : 'node-hex';

    const stationContent = (
      <>
        {isActive && (
          <polygon
            className="hexmap-focus-halo"
            points={formatPoints(pointyHexVertices(station.cx, station.cy, station.radius + 4.5))}
            fill="none"
            stroke={focusHaloColor}
            strokeWidth={3}
            strokeOpacity={theme === 'dark' ? 0.9 : 0.8}
            strokeLinejoin="round"
          />
        )}
        {station.hub && station.outerVertices && (
          <>
            <polygon
              className="hub-ring"
              points={formatPoints(station.outerVertices)}
              fill="none"
              stroke={surf.node_rim}
              strokeWidth={1.1}
              strokeOpacity={0.65}
              strokeLinejoin="round"
            />
            {station.outerVertices.map(([vx, vy], idx) => (
              <circle
                key={idx}
                className="hub-pin"
                cx={fmt(vx)}
                cy={fmt(vy)}
                r={1.45}
                fill={surf.node_rim}
                fillOpacity={0.75}
              />
            ))}
          </>
        )}
        <polygon
          className={hexClass}
          points={formatPoints(station.innerVertices)}
          fill={surf.node_fill}
          stroke={isDeprecated ? deprecatedCol : surf.node_rim}
          strokeWidth={2.1}
          strokeDasharray={isDeprecated || station.detached ? '4 3' : undefined}
          strokeLinejoin="round"
        />
        <g transform={`translate(${fmt(station.cx)}, ${fmt(station.cy)})`}>
          <StationIconPrimitives
            primitives={STATION_ICONS[station.kind]}
            strokeColor={surf.node_rim}
            deprecatedColor={deprecatedCol}
          />
        </g>
        {station.badge && (
          <>
            <rect
              x={fmt(station.badge.x - 0.5 * station.badge.width)}
              y={fmt(station.badge.y - 0.5 * station.badge.height)}
              width={fmt(station.badge.width)}
              height={fmt(station.badge.height)}
              rx={7}
              fill={surf.ink}
            />
            <text
              x={fmt(station.badge.x)}
              y={fmt(station.badge.y)}
              dominantBaseline="central"
              textAnchor="middle"
              fontFamily={MONO_FONT}
              fontSize={9}
              fontWeight={700}
              fill={surf.node_fill}
            >
              {station.badge.text}
            </text>
          </>
        )}
      </>
    );

    if (!target) {
      return <g key={stationId}>{stationContent}</g>;
    }

    const sourceLabel = station.label ?? station.id;

    return (
      <a key={stationId} {...makeInteractiveLinkProps(stationId, sourceLabel, target)}>
        {stationContent}
        <circle cx={fmt(station.cx)} cy={fmt(station.cy)} r={26} fill="transparent" />
      </a>
    );
  };

  const rootClassName = ['block h-auto select-none', className || 'w-full'].join(' ');

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      aria-label={spec.title}
      className={rootClassName}
      style={style}
    >
      <title>{spec.title}</title>
      <defs>
        <radialGradient id={vignetteId} cx="50%" cy="50%" r="65%">
          <stop offset="55%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#282828" />
        </radialGradient>
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x={0}
          y={0}
          width={layout.width}
          height={layout.height}
        >
          <rect x={0} y={0} width={layout.width} height={layout.height} fill={`url(#${vignetteId})`} />
        </mask>
      </defs>

      <rect x={0} y={0} width={layout.width} height={layout.height} rx={10} fill={surf.bg} />

      <g id={`layer-zones-${safeId}`} data-layer="layer-zones">
        {layout.zones.map(renderZone)}
      </g>

      <g id={`layer-tullegrond-${safeId}`} data-layer="layer-tullegrond" mask={`url(#${maskId})`}>
        <path
          d={layout.meshLines}
          fill="none"
          stroke={surf.mesh_stroke}
          strokeOpacity={surf.mesh_opacity}
          strokeWidth={0.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g>
          {layout.meshPins.map(([vx, vy], idx) => (
            <circle
              key={idx}
              cx={fmt(vx)}
              cy={fmt(vy)}
              r={1.05}
              fill={surf.mesh_stroke}
              fillOpacity={surf.mesh_pin_opacity}
            />
          ))}
        </g>
      </g>

      <g id={`layer-edges-${safeId}`} data-layer="layer-edges">
        {layout.edges.map(renderEdge)}
      </g>

      <g id={`layer-stations-${safeId}`} data-layer="layer-stations">
        {layout.stations.map(renderStation)}
      </g>

      <g id={`layer-labels-${safeId}`} data-layer="layer-labels">
        {layout.edgeLabels.map((el) => {
          const isDimmed = effectiveActiveId !== null && effectiveActiveId !== `edge:${el.edgeIndex}`;
          return (
            <SvgMultilineLabel
              key={`el:${el.edgeIndex}`}
              label={el}
              fontFamily={MONO_FONT}
              fontSize={10.5}
              fontWeight={700}
              fill={CARTOGRAPHY_TOKENS.families[el.family][theme]}
              haloColor={surf.halo}
              haloWidth={4.5}
              opacity={isDimmed ? 0.45 : undefined}
            />
          );
        })}
        {layout.nodeLabels.map((nl) => (
          <SvgMultilineLabel
            key={`nl:${nl.nodeId}`}
            label={nl}
            fontFamily={MONO_FONT}
            fontSize={11.5}
            fontWeight={600}
            fill={surf.ink}
            haloColor={surf.halo}
            haloWidth={5}
          />
        ))}
      </g>
    </svg>
  );
};
