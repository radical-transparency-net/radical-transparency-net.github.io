/**
 * Pure dynamic-width viewport scaling and pointer-gesture helpers for hex-lace maps.
 * Keep this module framework-agnostic with zero React imports.
 */

export const MIN_LEGIBLE_SCALE = 0.68;
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2.0;
export const ZOOM_STEP = 0.25;
export const TAP_MOVE_THRESHOLD_PX = 8;

export type ViewportZoomMode = 'auto' | 'fit' | 'manual';

export interface ViewportPoint {
  x: number;
  y: number;
}

export interface ComputeViewportLayoutOptions {
  containerWidth: number;
  mapWidth: number;
  mapHeight: number;
  zoomMode: ViewportZoomMode;
  zoomFactor: number;
}

export interface ViewportLayout {
  renderWidth: number;
  renderHeight: number;
  isScrollable: boolean;
  effectiveScale: number;
}

/** Clamp a requested zoom multiplier to [MIN_ZOOM, MAX_ZOOM], defaulting NaN to 1. */
export function clampZoom(value: number): number {
  if (Number.isNaN(value)) {
    return 1;
  }
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

/**
 * Determine whether stepping zoom in the given direction (-1 out, +1 in)
 * stays valid relative to [MIN_ZOOM, MAX_ZOOM] without inverting direction.
 */
export function canStepZoom(baseScale: number, direction: -1 | 1): boolean {
  if (!Number.isFinite(baseScale)) {
    return false;
  }
  return direction < 0 ? baseScale > MIN_ZOOM : baseScale < MAX_ZOOM;
}

/**
 * Step a zoom scale by delta, clamping within [MIN_ZOOM, MAX_ZOOM] and
 * returning baseScale unchanged when already at or past that bound.
 */
export function stepZoomScale(baseScale: number, delta: number): number {
  if (!Number.isFinite(baseScale)) {
    return 1;
  }
  if (!Number.isFinite(delta) || delta === 0) {
    return clampZoom(baseScale);
  }
  const direction: -1 | 1 = delta < 0 ? -1 : 1;
  if (!canStepZoom(baseScale, direction)) {
    return baseScale;
  }
  return clampZoom(Math.round((baseScale + delta) * 100) / 100);
}

export interface ZoomControlState {
  baseScale: number;
  atMinZoom: boolean;
  atMaxZoom: boolean;
}

/**
 * Compute the active zoom baseline and disabled boundary flags across
 * 'auto', 'fit', and 'manual' viewport modes.
 */
export function getZoomControlState(
  zoomMode: ViewportZoomMode,
  zoomFactor: number,
  effectiveScale: number,
): ZoomControlState {
  const baseScale = zoomMode === 'manual' ? clampZoom(zoomFactor) : effectiveScale;
  return {
    baseScale,
    atMinZoom: !canStepZoom(baseScale, -1),
    atMaxZoom: !canStepZoom(baseScale, 1),
  };
}

/**
 * Discriminate a pointer tap from a touch/mouse pan using the 8px movement threshold.
 * Returns true when no pointerdown origin was recorded (e.g., keyboard activation).
 */
export function isTapGesture(start: ViewportPoint | null, end: ViewportPoint): boolean {
  if (!start) {
    return true;
  }
  if (
    !Number.isFinite(start.x) ||
    !Number.isFinite(start.y) ||
    !Number.isFinite(end.x) ||
    !Number.isFinite(end.y)
  ) {
    return true;
  }
  return Math.hypot(end.x - start.x, end.y - start.y) <= TAP_MOVE_THRESHOLD_PX;
}

export interface TapPanGuard {
  onPointerDown: (pt: ViewportPoint) => void;
  onPointerMove: (pt: ViewportPoint) => void;
  onPointerUp: (pt: ViewportPoint) => void;
  onPointerCancel: () => void;
  onFocusCapture: () => void;
  onKeyDownCapture: () => void;
  onClick: () => void;
  canTriggerClick: () => boolean;
}

/**
 * Create a stateful drag-vs-tap guard for interactive map containers.
 * Preserves active pointer origins across focus events fired on pointerdown
 * while ensuring keyboard Tab/Enter activation without an active pointer works.
 */
export function createTapPanGuard(): TapPanGuard {
  let pointerStart: ViewportPoint | null = null;
  let wasTap = true;

  return {
    onPointerDown(pt: ViewportPoint) {
      pointerStart = { x: pt.x, y: pt.y };
      wasTap = true;
    },
    onPointerMove(pt: ViewportPoint) {
      if (pointerStart && !isTapGesture(pointerStart, pt)) {
        wasTap = false;
      }
    },
    onPointerUp(pt: ViewportPoint) {
      if (pointerStart) {
        wasTap = wasTap && isTapGesture(pointerStart, pt);
        pointerStart = null;
      }
    },
    onPointerCancel() {
      pointerStart = null;
      wasTap = false;
    },
    onFocusCapture() {
      if (pointerStart === null) {
        wasTap = true;
      }
    },
    onKeyDownCapture() {
      pointerStart = null;
      wasTap = true;
    },
    onClick() {
      pointerStart = null;
      wasTap = true;
    },
    canTriggerClick() {
      return wasTap;
    },
  };
}

/**
 * Compute rendered pixel dimensions and horizontal scrollability for a hex-lace map.
 * Enforces MIN_LEGIBLE_SCALE (0.68) in 'auto' mode so wide maps stay legible on narrow phones.
 */
export function computeViewportLayout(opts: ComputeViewportLayoutOptions): ViewportLayout {
  const safeMapW = Number.isFinite(opts.mapWidth) && opts.mapWidth > 0 ? opts.mapWidth : 1;
  const safeMapH = Number.isFinite(opts.mapHeight) && opts.mapHeight > 0 ? opts.mapHeight : 1;
  const hasMeasuredContainer =
    Number.isFinite(opts.containerWidth) && opts.containerWidth > 0;
  const safeContainerW = hasMeasuredContainer ? opts.containerWidth : safeMapW;

  let renderWidth: number;

  if (opts.zoomMode === 'manual') {
    const scale = clampZoom(opts.zoomFactor);
    renderWidth = Math.max(1, Math.round(safeMapW * scale));
  } else if (opts.zoomMode === 'fit') {
    renderWidth = Math.max(1, Math.round(safeContainerW));
  } else {
    const minLegibleWidth = Math.max(1, Math.round(safeMapW * MIN_LEGIBLE_SCALE));
    renderWidth =
      safeContainerW < minLegibleWidth ? minLegibleWidth : Math.max(1, Math.round(safeContainerW));
  }

  const effectiveScale = renderWidth / safeMapW;
  const renderHeight = Math.max(1, Math.round(effectiveScale * safeMapH));
  const isScrollable = hasMeasuredContainer && renderWidth > safeContainerW;

  return {
    renderWidth,
    renderHeight,
    isScrollable,
    effectiveScale,
  };
}
