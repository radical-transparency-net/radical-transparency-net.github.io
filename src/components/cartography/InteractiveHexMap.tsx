import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { computeMapLayout } from '../../cartography/geometry';
import { CARTOGRAPHY_TOKENS } from '../../cartography/tokens';
import type { ThemeMode } from '../../cartography/types';
import {
  canStepZoom,
  computeViewportLayout,
  createTapPanGuard,
  getZoomControlState,
  stepZoomScale,
  ZOOM_STEP,
  type TapPanGuard,
  type ViewportZoomMode,
} from '../../cartography/viewport';
import { getHexMapById } from '../../data/cartography';
import { CartographyLegend } from './CartographyLegend';
import { HexMapSvg, type HexMapHoverInfo } from './HexMapSvg';
import { hasMultiTierZones, MobileMapOutline } from './MobileMapOutline';

export interface InteractiveHexMapProps {
  mapId: string;
  initialView?: 'auto' | 'fit';
  compact?: boolean;
  showLegendDefault?: boolean;
  theme?: ThemeMode;
  mobileGuide?: boolean;
}

/** Return theme-calibrated status badge styling for internal and external map links. */
export function getStatusBadgeClasses(kind: 'internal' | 'external', theme: ThemeMode): string {
  if (kind === 'internal') {
    return theme === 'dark'
      ? 'bg-[#729eff]/20 text-[#9fc0ff]'
      : 'bg-secondary/15 text-secondary';
  }
  return theme === 'dark'
    ? 'bg-[#43d1a8]/20 text-[#72e6c4]'
    : 'bg-on-tertiary-container/15 text-on-tertiary-container';
}

export const InteractiveHexMap: React.FC<InteractiveHexMapProps> = ({
  mapId,
  initialView = 'auto',
  compact = false,
  showLegendDefault = false,
  theme = 'light',
  mobileGuide,
}) => {
  const navigate = useNavigate();
  const spec = useMemo(() => getHexMapById(mapId), [mapId]);
  const layout = useMemo(
    () => (spec ? computeMapLayout(spec, CARTOGRAPHY_TOKENS) : null),
    [spec],
  );
  const showMobileGuide = Boolean(spec && (mobileGuide ?? hasMultiTierZones(spec)));

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const gestureGuardRef = useRef<TapPanGuard | null>(null);
  if (!gestureGuardRef.current) {
    gestureGuardRef.current = createTapPanGuard();
  }

  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [zoomMode, setZoomMode] = useState<ViewportZoomMode>(initialView);
  const [zoomFactor, setZoomFactor] = useState<number>(1);
  const [showLegend, setShowLegend] = useState<boolean>(showLegendDefault);
  const [activeInfo, setActiveInfo] = useState<HexMapHoverInfo | null>(null);
  const [mobileView, setMobileView] = useState<'auto' | 'guide' | 'map'>('auto');

  useEffect(() => {
    setZoomMode(initialView);
    setZoomFactor(1);
    setActiveInfo(null);
    setMobileView('auto');
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = 0;
    }
  }, [mapId, initialView]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) {
      return;
    }

    const updateWidth = (measured?: number) => {
      const next = Math.round(measured ?? el.clientWidth);
      if (next > 0) {
        setContainerWidth((prev) => (prev === next ? prev : next));
      }
    };

    updateWidth(el.clientWidth);

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        updateWidth(entry ? entry.contentRect.width : el.clientWidth);
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    if (typeof window !== 'undefined') {
      const handleResize = () => updateWidth(el.clientWidth);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }

    return undefined;
  }, [spec, mobileView]);

  const canTriggerClick = useCallback(
    () => gestureGuardRef.current?.canTriggerClick() ?? true,
    [],
  );
  const handleNavigateInternal = useCallback(
    (to: string) => {
      navigate(to);
    },
    [navigate],
  );

  if (!spec || !layout) {
    return null;
  }

  const viewport = computeViewportLayout({
    containerWidth,
    mapWidth: layout.width,
    mapHeight: layout.height,
    zoomMode,
    zoomFactor,
  });

  const { baseScale, atMinZoom, atMaxZoom } = getZoomControlState(
    zoomMode,
    zoomFactor,
    viewport.effectiveScale,
  );

  const stepZoom = (delta: number) => {
    if (!Number.isFinite(delta) || delta === 0) {
      return;
    }
    const direction: -1 | 1 = delta < 0 ? -1 : 1;
    if (!canStepZoom(baseScale, direction)) {
      return;
    }
    setZoomMode('manual');
    setZoomFactor(stepZoomScale(baseScale, delta));
  };

  const handleFit = () => {
    setZoomMode('fit');
    setZoomFactor(1);
  };

  const handleReset100 = () => {
    setZoomMode('manual');
    setZoomFactor(1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    gestureGuardRef.current?.onPointerDown({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    gestureGuardRef.current?.onPointerMove({ x: e.clientX, y: e.clientY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    gestureGuardRef.current?.onPointerUp({ x: e.clientX, y: e.clientY });
  };

  const useExplicitPixelWidth =
    zoomMode === 'manual' || (viewport.isScrollable && containerWidth > 0);
  const svgClassName = useExplicitPixelWidth ? 'max-w-none shrink-0' : 'w-full';
  const svgStyle: React.CSSProperties | undefined = useExplicitPixelWidth
    ? { width: `${viewport.renderWidth}px` }
    : undefined;

  const isDark = theme === 'dark';
  const shellCls = isDark
    ? 'border-[#213145] bg-[#0b1c30] text-[#eef4ff]'
    : 'border-outline-variant/60 bg-surface-container-lowest text-on-surface';
  const barCls = isDark
    ? 'border-[#213145] bg-[#13253b]/80 text-[#eef4ff]'
    : 'border-surface-container-high/70 bg-surface-container-low text-on-surface';
  const btnBase = isDark
    ? 'border-[#2b3f57] bg-[#0b1c30] text-[#eef4ff] hover:bg-[#19304a]'
    : 'border-outline-variant/70 bg-surface-container-lowest text-on-surface hover:bg-surface-container-high';
  const btnActive = isDark
    ? 'border-[#4cc9f0] bg-[#1c3b5c] text-[#eef4ff]'
    : 'border-secondary bg-secondary text-on-secondary';
  const mutedTextCls = isDark ? 'text-[#9db0ca]' : 'text-on-surface-variant';
  const is100Active = zoomMode === 'manual' && Math.abs(zoomFactor - 1) < 0.01;
  const scalePercent = Math.round(viewport.effectiveScale * 100);

  const interactiveWrapperCls =
    showMobileGuide && mobileView !== 'map'
      ? 'hidden md:flex flex-col gap-space-sm'
      : 'flex flex-col gap-space-sm';
  const outlineWrapperCls = mobileView === 'map' ? 'hidden' : 'md:hidden';

  return (
    <div className={`flex flex-col gap-space-sm rounded-xl border ${compact ? 'p-space-sm' : 'p-space-md'} ${shellCls}`}>
      {showMobileGuide && (
        <div
          role="group"
          aria-label="Mobile map view mode"
          className="md:hidden grid grid-cols-2 gap-1.5"
        >
          <button
            type="button"
            onClick={() => setMobileView('guide')}
            aria-pressed={mobileView !== 'map'}
            className={`min-h-[38px] px-3 py-1.5 rounded border text-body-sm font-semibold transition-colors ${
              mobileView !== 'map' ? btnActive : btnBase
            }`}
          >
            Guided View
          </button>
          <button
            type="button"
            onClick={() => setMobileView('map')}
            aria-pressed={mobileView === 'map'}
            className={`min-h-[38px] px-3 py-1.5 rounded border text-body-sm font-semibold transition-colors ${
              mobileView === 'map' ? btnActive : btnBase
            }`}
          >
            Interactive Map
          </button>
        </div>
      )}

      {showMobileGuide && (
        <div className={outlineWrapperCls}>
          <MobileMapOutline spec={spec} theme={theme} />
        </div>
      )}

      <div className={interactiveWrapperCls}>
        <div className="flex flex-wrap items-center justify-between gap-space-xs">
          <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Map viewport controls">
            <button
              type="button"
              onClick={() => stepZoom(-ZOOM_STEP)}
              disabled={atMinZoom}
              aria-label="Zoom out"
              className={`min-h-[36px] min-w-[36px] px-2 py-1 rounded border text-body-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${btnBase}`}
            >
              -
            </button>
            <button
              type="button"
              onClick={handleFit}
              aria-pressed={zoomMode === 'fit'}
              className={`min-h-[36px] px-2.5 py-1 rounded border text-body-sm font-semibold transition-colors ${zoomMode === 'fit' ? btnActive : btnBase}`}
            >
              Fit
            </button>
            <button
              type="button"
              onClick={handleReset100}
              aria-pressed={is100Active}
              className={`min-h-[36px] px-2.5 py-1 rounded border text-body-sm font-semibold transition-colors ${is100Active ? btnActive : btnBase}`}
            >
              100%
            </button>
            <button
              type="button"
              onClick={() => stepZoom(ZOOM_STEP)}
              disabled={atMaxZoom}
              aria-label="Zoom in"
              className={`min-h-[36px] min-w-[36px] px-2 py-1 rounded border text-body-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${btnBase}`}
            >
              +
            </button>
            <span className={`ml-1 font-label-code-sm text-label-code-sm ${mutedTextCls}`}>
              {scalePercent}%
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-space-xs">
            {viewport.isScrollable && (
              <span
                className={`px-2.5 py-0.5 rounded-full border font-label-code-sm text-label-code-sm ${
                  isDark
                    ? 'border-[#2b3f57] bg-[#13253b] text-[#9db0ca]'
                    : 'border-outline-variant/60 bg-surface-container text-on-surface-variant'
                }`}
              >
                Scroll horizontally to pan
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowLegend((prev) => !prev)}
              aria-pressed={showLegend}
              aria-expanded={showLegend}
              className={`min-h-[36px] px-2.5 py-1 rounded border text-body-sm font-semibold transition-colors ${showLegend ? btnActive : btnBase}`}
            >
              Legend
            </button>
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => gestureGuardRef.current?.onPointerCancel()}
          onKeyDownCapture={() => gestureGuardRef.current?.onKeyDownCapture()}
          onFocusCapture={() => gestureGuardRef.current?.onFocusCapture()}
          onClick={() => gestureGuardRef.current?.onClick()}
          className={`w-full overflow-x-auto overscroll-x-contain touch-pan-x touch-pan-y rounded-lg border ${
            isDark ? 'border-[#213145]' : 'border-surface-container-high/60'
          }`}
        >
          <HexMapSvg
            spec={spec}
            theme={theme}
            activeTargetId={activeInfo?.id ?? null}
            onHoverTarget={setActiveInfo}
            onNavigateInternal={handleNavigateInternal}
            canTriggerClick={canTriggerClick}
            className={svgClassName}
            style={svgStyle}
          />
        </div>

        <div
          aria-live="polite"
          className={`min-h-[44px] flex flex-wrap items-center justify-between gap-space-xs rounded-lg border px-3 py-2 ${barCls}`}
        >
          {activeInfo ? (
            <>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded font-label-code-sm text-label-code-sm font-semibold ${getStatusBadgeClasses(activeInfo.target.kind, theme)}`}
                >
                  {activeInfo.target.kind === 'internal'
                    ? `Pattern → ${activeInfo.target.label}`
                    : `External Spec ↗ ${activeInfo.target.label}`}
                </span>
                <span className="font-body-sm text-body-sm sm:truncate">
                  {activeInfo.target.description}
                </span>
              </div>
              <span className={`font-label-code-sm text-label-code-sm shrink-0 ${mutedTextCls}`}>
                {activeInfo.target.kind === 'external'
                  ? 'Opens in new tab'
                  : 'Click or press Enter to open'}
              </span>
            </>
          ) : (
            <span className={`font-body-sm text-body-sm ${mutedTextCls}`}>
              Hover, tap, or focus any station or relation thread to inspect its destination.
            </span>
          )}
        </div>

        {showLegend && <CartographyLegend theme={theme} compact={compact} />}
      </div>
    </div>
  );
};
