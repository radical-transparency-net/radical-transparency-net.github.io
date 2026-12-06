import React from 'react';
import { Link } from 'react-router-dom';
import { resolveFamily } from '../../cartography/geometry';
import { CARTOGRAPHY_TOKENS } from '../../cartography/tokens';
import type { HexMapSpec, LinkTarget, ThemeMode } from '../../cartography/types';
import { linkRegistry, type LinkRefId } from '../../data/cartography/linkRegistry';

export interface MobileMapOutlineProps {
  spec: HexMapSpec<LinkRefId>;
  theme?: ThemeMode;
}

/** Return true when a map declares both top-tier (shade 0) and cluster (shade 2) node groups. */
export function hasMultiTierZones(spec: HexMapSpec<LinkRefId>): boolean {
  const zones = spec.zones ?? [];
  const hasTop = zones.some((z) => z.shade === 0 && (z.nodes?.length ?? 0) > 0);
  const hasClusters = zones.some((z) => z.shade === 2 && (z.nodes?.length ?? 0) > 0);
  return hasTop && hasClusters;
}

function formatSingleLineLabel(rawLabel: string | undefined, fallback: string): string {
  if (!rawLabel) {
    return fallback;
  }
  const parts = rawLabel
    .split('\n')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return fallback;
  }
  if (parts.length === 2 && /^RT-P\d+/i.test(parts[0])) {
    return `${parts[0]} — ${parts[1]}`;
  }
  return parts.join(' ');
}

function formatTargetShortLabel(rawLabel: string | undefined, fallback: string): string {
  if (!rawLabel) {
    return fallback;
  }
  const firstLine = rawLabel.split('\n')[0]?.trim();
  return firstLine || fallback;
}

export const MobileMapOutline: React.FC<MobileMapOutlineProps> = ({
  spec,
  theme = 'light',
}) => {
  const zones = spec.zones ?? [];
  const topZones = zones.filter((z) => z.shade === 0 && (z.nodes?.length ?? 0) > 0);
  const suiteZone = zones.find((z) => z.shade === 1);
  const clusterZones = zones.filter((z) => z.shade === 2 && (z.nodes?.length ?? 0) > 0);

  const isDark = theme === 'dark';
  const cardCls = isDark
    ? 'border-[#213145] bg-[#13253b]/70 text-[#eef4ff]'
    : 'border-outline-variant/50 bg-surface-container-low text-on-surface';
  const rowCls = isDark
    ? 'border-[#2b3f57] bg-[#0b1c30] text-[#eef4ff] hover:bg-[#19304a]'
    : 'border-outline-variant/40 bg-surface-container-lowest text-on-surface hover:bg-surface-container';
  const chipCls = isDark
    ? 'border-[#2b3f57] bg-[#0b1c30] text-[#eef4ff] hover:bg-[#19304a]'
    : 'border-outline-variant/50 bg-surface-container-lowest text-on-surface hover:bg-surface-container-high';
  const headingCls = isDark ? 'text-[#9db0ca]' : 'text-outline';
  const mutedCls = isDark ? 'text-[#9db0ca]' : 'text-on-surface-variant';
  const badgeDetachedCls = isDark
    ? 'border-[#729eff]/60 text-[#9fc0ff] bg-[#729eff]/10'
    : 'border-outline-variant text-on-surface-variant bg-surface-container';

  const resolveLinkTarget = (ref?: LinkRefId): LinkTarget | undefined =>
    ref && Object.prototype.hasOwnProperty.call(linkRegistry, ref)
      ? linkRegistry[ref]
      : undefined;

  return (
    <div aria-label="Structured ecosystem overview" className="flex flex-col gap-space-md">
      {/* Top Tier: Foundational Standards */}
      {topZones.length > 0 && (
        <div className="flex flex-col gap-space-sm">
          <div className="flex items-center justify-between gap-2">
            <span className={`font-badge-caps text-badge-caps uppercase tracking-wider font-semibold ${headingCls}`}>
              Foundational Standards
            </span>
          </div>
          <div className="flex flex-col gap-space-sm">
            {topZones.map((zone) => (
              <div key={zone.id} className={`rounded-lg border p-3 ${cardCls}`}>
                <div className={`font-badge-caps text-badge-caps uppercase tracking-wider font-semibold mb-2 ${headingCls}`}>
                  {zone.label}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(zone.nodes ?? []).map((nodeId) => {
                    const node = spec.nodes[nodeId];
                    if (!node) {
                      return null;
                    }
                    const labelText = formatSingleLineLabel(node.label, nodeId);
                    const target = resolveLinkTarget(node.linkRef);

                    if (target?.kind === 'external') {
                      return (
                        <a
                          key={nodeId}
                          href={target.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={target.description}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[40px] rounded-md border font-label-code-sm text-label-code-sm font-semibold transition-colors ${chipCls}`}
                        >
                          <span>{labelText}</span>
                          <span aria-hidden="true" className={mutedCls}>
                            ↗
                          </span>
                        </a>
                      );
                    }

                    if (target?.kind === 'internal') {
                      return (
                        <Link
                          key={nodeId}
                          to={target.to}
                          title={target.description}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[40px] rounded-md border font-label-code-sm text-label-code-sm font-semibold transition-colors ${chipCls}`}
                        >
                          <span>{labelText}</span>
                          <span aria-hidden="true" className={mutedCls}>
                            →
                          </span>
                        </Link>
                      );
                    }

                    return (
                      <span
                        key={nodeId}
                        className={`inline-flex items-center px-2.5 py-1.5 min-h-[40px] rounded-md border font-label-code-sm text-label-code-sm font-semibold ${chipCls}`}
                      >
                        {labelText}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tier Connector */}
      {topZones.length > 0 && clusterZones.length > 0 && (
        <div className="flex items-center gap-2 px-1">
          <div className={`h-px flex-1 ${isDark ? 'bg-[#213145]' : 'bg-outline-variant/40'}`} />
          <span className={`font-label-code-sm text-label-code-sm ${mutedCls}`}>
            Patterns reference these standards ↓
          </span>
          <div className={`h-px flex-1 ${isDark ? 'bg-[#213145]' : 'bg-outline-variant/40'}`} />
        </div>
      )}

      {/* Bottom Tier: Pattern Suite Clusters */}
      {clusterZones.length > 0 && (
        <div className="flex flex-col gap-space-sm">
          <span className={`font-badge-caps text-badge-caps uppercase tracking-wider font-semibold ${headingCls}`}>
            {suiteZone?.label ?? 'Pattern Suite'}
          </span>
          <div className="flex flex-col gap-space-sm">
            {clusterZones.map((cluster) => (
              <div key={cluster.id} className={`rounded-lg border p-3 ${cardCls}`}>
                <div className={`font-badge-caps text-badge-caps uppercase tracking-wider font-semibold mb-2 ${headingCls}`}>
                  {cluster.label}
                </div>
                <div className="flex flex-col gap-2">
                  {(cluster.nodes ?? []).map((nodeId) => {
                    const node = spec.nodes[nodeId];
                    if (!node) {
                      return null;
                    }
                    const title = formatSingleLineLabel(node.label, nodeId);
                    const target = resolveLinkTarget(node.linkRef);
                    const outgoing = spec.edges.filter((edge) => edge.from === nodeId);

                    const headerContent = (
                      <div className="flex items-center justify-between gap-2 w-full">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-body-sm text-body-sm font-semibold">
                            {title}
                          </span>
                          {node.detached && (
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded border border-dashed font-label-code-sm text-label-code-sm ${badgeDetachedCls}`}
                            >
                              Detached
                            </span>
                          )}
                        </div>
                        <span aria-hidden="true" className={`shrink-0 font-label-code-sm ${mutedCls}`}>
                          {target?.kind === 'external' ? '↗' : '→'}
                        </span>
                      </div>
                    );

                    return (
                      <div key={nodeId} className={`rounded-md border p-2.5 flex flex-col gap-1.5 ${rowCls}`}>
                        {target?.kind === 'internal' ? (
                          <Link
                            to={target.to}
                            title={target.description}
                            className="min-h-[44px] flex items-center transition-opacity hover:opacity-85"
                          >
                            {headerContent}
                          </Link>
                        ) : target?.kind === 'external' ? (
                          <a
                            href={target.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={target.description}
                            className="min-h-[44px] flex items-center transition-opacity hover:opacity-85"
                          >
                            {headerContent}
                          </a>
                        ) : (
                          <div className="min-h-[44px] flex items-center">{headerContent}</div>
                        )}

                        {outgoing.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {outgoing.map((edge, idx) => {
                              const famKey = resolveFamily(edge, CARTOGRAPHY_TOKENS);
                              const famColor = CARTOGRAPHY_TOKENS.families[famKey][theme];
                              const targetNode = spec.nodes[edge.to];
                              const targetShort = formatTargetShortLabel(targetNode?.label, edge.to);
                              const relLabel = edge.rel || 'link';
                              return (
                                <span
                                  key={`${nodeId}-${edge.to}-${idx}`}
                                  style={{ borderColor: famColor }}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border-l-2 font-label-code-sm text-label-code-sm ${
                                    isDark ? 'bg-[#13253b] text-[#eef4ff]' : 'bg-surface-container text-on-surface-variant'
                                  }`}
                                >
                                  <span className="font-semibold" style={{ color: famColor }}>
                                    {relLabel}
                                  </span>
                                  <span aria-hidden="true">→</span>
                                  <span>{targetShort}</span>
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
