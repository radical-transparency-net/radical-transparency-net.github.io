import React from 'react';
import { fmt, pointyHexVertices } from '../../cartography/geometry';
import { STATION_ICONS } from '../../cartography/icons';
import { CARTOGRAPHY_TOKENS } from '../../cartography/tokens';
import type { EdgeStyleKey, NodeKind, SemanticFamilyKey, ThemeMode } from '../../cartography/types';
import { CHEVRON_PATH_D, StationIconPrimitives } from './HexMapSvg';

export interface CartographyLegendProps {
  theme?: ThemeMode;
  compact?: boolean;
}

const HEX_POINTS_MINI = pointyHexVertices(0, 0, 17)
  .map(([x, y]) => `${fmt(x)},${fmt(y)}`)
  .join(' ');

const HUB_RING_POINTS_MINI = pointyHexVertices(0, 0, 20.5)
  .map(([x, y]) => `${fmt(x)},${fmt(y)}`)
  .join(' ');

export const CartographyLegend: React.FC<CartographyLegendProps> = ({
  theme = 'light',
  compact = false,
}) => {
  const surf = CARTOGRAPHY_TOKENS.surfaces[theme];
  const deprecatedColor = CARTOGRAPHY_TOKENS.families.deprecated[theme];
  const isDark = theme === 'dark';

  const containerCls = isDark
    ? 'rounded-lg border border-[#213145] bg-[#0b1c30] text-[#eef4ff]'
    : 'rounded-lg border border-outline-variant/60 bg-surface-container-low text-on-surface';

  const cardCls = isDark
    ? 'rounded-md border border-[#213145] bg-[#13253b]/70'
    : 'rounded-md border border-surface-container-high/70 bg-surface-container-lowest';

  const mutedCls = isDark ? 'text-[#9db0ca]' : 'text-on-surface-variant';
  const padCls = compact ? 'p-space-md gap-space-md' : 'p-space-lg gap-space-lg';

  const families = Object.entries(CARTOGRAPHY_TOKENS.families) as Array<
    [SemanticFamilyKey, (typeof CARTOGRAPHY_TOKENS.families)[SemanticFamilyKey]]
  >;
  const styles = Object.entries(CARTOGRAPHY_TOKENS.styles) as Array<
    [EdgeStyleKey, (typeof CARTOGRAPHY_TOKENS.styles)[EdgeStyleKey]]
  >;
  const nodeKinds = Object.entries(CARTOGRAPHY_TOKENS.node_kinds) as Array<
    [NodeKind, (typeof CARTOGRAPHY_TOKENS.node_kinds)[NodeKind]]
  >;

  return (
    <section
      aria-label="Cartography legend"
      className={`flex flex-col ${padCls} ${containerCls}`}
    >
      <div>
        <h3 className={`font-badge-caps text-badge-caps uppercase tracking-wider mb-space-sm ${mutedCls}`}>
          Semantic Link Families (9)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {families.map(([key, fam]) => {
            const color = fam[theme];
            const relationsLabel = fam.relations.join(', ');
            return (
              <div key={key} className={`flex items-start gap-2.5 px-3 py-2 ${cardCls}`}>
                <svg
                  width="32"
                  height="16"
                  viewBox="0 0 32 16"
                  className="shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  <line
                    x1="2"
                    y1="8"
                    x2="26"
                    y2="8"
                    stroke={color}
                    strokeWidth={2.9}
                    strokeLinecap="round"
                  />
                  <g transform="translate(15, 8) scale(0.9)">
                    <path d={CHEVRON_PATH_D} fill={color} />
                  </g>
                  <circle cx="28" cy="8" r="2.6" fill={color} />
                </svg>
                <div className="min-w-0">
                  <div className="font-body-sm text-body-sm font-semibold leading-snug">
                    {fam.label}
                  </div>
                  {!compact && (
                    <div
                      title={relationsLabel}
                      className={`font-label-code-sm text-label-code-sm truncate ${mutedCls}`}
                    >
                      {relationsLabel}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className={`font-badge-caps text-badge-caps uppercase tracking-wider mb-space-sm ${mutedCls}`}>
          Line Styles &amp; Mechanics (4)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {styles.map(([key, st]) => {
            const strokeColor = key === 'deprecated' ? deprecatedColor : surf.ink;
            return (
              <div key={key} className={`flex items-center gap-2.5 px-3 py-2 ${cardCls}`}>
                <svg
                  width="40"
                  height="16"
                  viewBox="0 0 40 16"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <line
                    x1="2"
                    y1="8"
                    x2="35"
                    y2="8"
                    stroke={strokeColor}
                    strokeWidth={st.stroke_width}
                    strokeDasharray={st.dasharray ?? undefined}
                    strokeLinecap="round"
                  />
                  <g transform={`translate(20, 8) scale(${st.chevron_scale})`}>
                    <path d={CHEVRON_PATH_D} fill={strokeColor} />
                  </g>
                  <circle cx="36" cy="8" r={Math.max(2.1, st.stroke_width * 0.9)} fill={strokeColor} />
                </svg>
                <div className="min-w-0">
                  <div className="font-body-sm text-body-sm font-semibold leading-snug">
                    {st.label}
                  </div>
                  {!compact && (
                    <div className={`font-label-code-sm text-label-code-sm ${mutedCls}`}>
                      {key}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className={`font-badge-caps text-badge-caps uppercase tracking-wider mb-space-sm ${mutedCls}`}>
          Station Symbology (14)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {nodeKinds.map(([kind, meta]) => {
            const isDeprecated = kind === 'deprecated';
            const isHub = kind === 'concept';
            return (
              <div key={kind} className={`flex items-start gap-2.5 px-3 py-2 ${cardCls}`}>
                <svg
                  width="36"
                  height="36"
                  viewBox="-23 -23 46 46"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  {isHub && (
                    <polygon
                      points={HUB_RING_POINTS_MINI}
                      fill="none"
                      stroke={surf.node_rim}
                      strokeWidth={1.1}
                      strokeOpacity={0.65}
                      strokeLinejoin="round"
                    />
                  )}
                  <polygon
                    points={HEX_POINTS_MINI}
                    fill={surf.node_fill}
                    stroke={isDeprecated ? deprecatedColor : surf.node_rim}
                    strokeWidth={2}
                    strokeDasharray={isDeprecated ? '4 3' : undefined}
                    strokeLinejoin="round"
                  />
                  <StationIconPrimitives
                    primitives={STATION_ICONS[kind]}
                    strokeColor={surf.node_rim}
                    deprecatedColor={deprecatedColor}
                  />
                </svg>
                <div className="min-w-0">
                  <div className="font-body-sm text-body-sm font-semibold leading-snug">
                    {meta.label}
                  </div>
                  {!compact && (
                    <p className={`font-body-sm text-body-sm leading-snug ${mutedCls}`}>
                      {meta.description}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
