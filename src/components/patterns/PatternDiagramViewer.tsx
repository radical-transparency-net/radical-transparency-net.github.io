import React, { useState } from 'react';
import { getHexMapById } from '../../data/cartography';
import { InteractiveHexMap } from '../cartography/InteractiveHexMap';
import { CodeBlock } from '../common/CodeBlock';

interface PatternDiagramViewerProps {
  mapId?: string;
  secondaryMapId?: string;
  svgPath?: string;
  secondarySvgPath?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  textDiagram?: string;
  alt: string;
  caption?: string;
}

export const PatternDiagramViewer: React.FC<PatternDiagramViewerProps> = ({
  mapId,
  secondaryMapId,
  svgPath,
  secondarySvgPath,
  primaryLabel = 'Pattern Landscape',
  secondaryLabel = 'Resource vs. Representation',
  textDiagram,
  alt,
  caption,
}) => {
  const [activeView, setActiveView] = useState<'primary' | 'secondary'>('primary');
  const hasSecondary = Boolean(
    (secondaryMapId && getHexMapById(secondaryMapId)) || secondarySvgPath,
  );
  const effectiveView = hasSecondary ? activeView : 'primary';
  const activeMapId = effectiveView === 'secondary' ? secondaryMapId : mapId;
  const resolvedMap = activeMapId ? getHexMapById(activeMapId) : undefined;
  const activeSrc = effectiveView === 'secondary' && secondarySvgPath ? secondarySvgPath : svgPath;

  return (
    <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm border border-surface-container-high/40">
      {hasSecondary && (
        <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-md pb-space-sm border-b border-surface-container-high/40">
          <span className="font-badge-caps text-badge-caps uppercase tracking-wider text-outline">
            Architecture Diagrams
          </span>
          <div className="flex items-center gap-space-xs">
            <button
              type="button"
              onClick={() => setActiveView('primary')}
              aria-pressed={effectiveView === 'primary'}
              className={`px-space-sm py-1 rounded text-body-sm font-semibold transition-colors ${
                effectiveView === 'primary'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {primaryLabel}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('secondary')}
              aria-pressed={effectiveView === 'secondary'}
              className={`px-space-sm py-1 rounded text-body-sm font-semibold transition-colors ${
                effectiveView === 'secondary'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {secondaryLabel}
            </button>
          </div>
        </div>
      )}

      {resolvedMap ? (
        <InteractiveHexMap mapId={resolvedMap.id} />
      ) : activeSrc ? (
        <div className="w-full rounded-lg bg-surface-container-low p-space-md overflow-x-auto flex items-center justify-center">
          <img
            src={activeSrc}
            alt={alt}
            className="w-full max-w-full h-auto mx-auto"
          />
        </div>
      ) : textDiagram ? (
        <CodeBlock code={textDiagram} language="text" multiline />
      ) : null}

      {caption && (
        <p className="mt-space-sm font-body-sm text-body-sm text-on-surface-variant text-center">
          {caption}
        </p>
      )}
    </div>
  );
};
