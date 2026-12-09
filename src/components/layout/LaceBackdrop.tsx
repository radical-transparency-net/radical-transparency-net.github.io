import React, { useEffect, useRef } from 'react';
import {
  BUILDUP_DURATION_MS,
  LACE_INK_HEX,
  drawMedallionFrame,
} from '../../lace/animator';
import { getMedallionGeometry } from '../../lace/medallion';

const BOTTOM_LEFT_DELAY_MS = 350;

const MEDALLION_MASK_STYLE: React.CSSProperties = {
  maskImage: 'radial-gradient(circle at center, black 44%, rgba(0, 0, 0, 0.55) 68%, transparent 88%)',
  WebkitMaskImage:
    'radial-gradient(circle at center, black 44%, rgba(0, 0, 0, 0.55) 68%, transparent 88%)',
};

interface MedallionCanvasSlot {
  canvas: HTMLCanvasElement;
  delayMs: number;
  size: number;
}

export const LaceBackdrop: React.FC = () => {
  const topRightRef = useRef<HTMLCanvasElement | null>(null);
  const bottomLeftRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const geom = getMedallionGeometry();
    const slots: MedallionCanvasSlot[] = [];

    if (topRightRef.current) {
      slots.push({ canvas: topRightRef.current, delayMs: 0, size: 0 });
    }
    if (bottomLeftRef.current) {
      slots.push({ canvas: bottomLeftRef.current, delayMs: BOTTOM_LEFT_DELAY_MS, size: 0 });
    }
    if (slots.length === 0) return undefined;

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = motionQuery?.matches ?? false;
    let completed = reducedMotion;
    let rafId: number | null = null;
    let startTime: number | null = null;

    const syncCanvasSize = (slot: MedallionCanvasSlot): number => {
      const rect = slot.canvas.getBoundingClientRect();
      const cssSize = Math.round(Math.min(rect.width, rect.height));
      if (cssSize <= 0) {
        slot.size = 0;
        return 0;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelSize = Math.round(cssSize * dpr);
      if (slot.canvas.width !== pixelSize || slot.canvas.height !== pixelSize) {
        slot.canvas.width = pixelSize;
        slot.canvas.height = pixelSize;
      }
      slot.size = cssSize;
      return dpr;
    };

    const renderAll = (elapsedMs: number): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const slot of slots) {
        const activeDpr = syncCanvasSize(slot) || dpr;
        if (slot.size <= 0) continue;

        const ctx = slot.canvas.getContext('2d');
        if (!ctx) continue;

        const progress = reducedMotion
          ? 1
          : Math.max(0, Math.min(1, (elapsedMs - slot.delayMs) / BUILDUP_DURATION_MS));

        drawMedallionFrame(ctx, geom, progress, {
          size: slot.size,
          dpr: activeDpr,
          ink: LACE_INK_HEX,
        });
      }
    };

    const stopAnimation = (): void => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const step = (now: number): void => {
      if (startTime === null) {
        startTime = now;
      }
      const elapsed = now - startTime;
      renderAll(elapsed);

      if (reducedMotion || elapsed >= BUILDUP_DURATION_MS + BOTTOM_LEFT_DELAY_MS) {
        completed = true;
        stopAnimation();
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    if (reducedMotion) {
      renderAll(BUILDUP_DURATION_MS + BOTTOM_LEFT_DELAY_MS);
    } else {
      rafId = window.requestAnimationFrame(step);
    }

    const handleResizeOrMotion = (): void => {
      reducedMotion = motionQuery?.matches ?? false;
      if (reducedMotion || completed) {
        completed = true;
        stopAnimation();
        renderAll(BUILDUP_DURATION_MS + BOTTOM_LEFT_DELAY_MS);
      }
    };

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(handleResizeOrMotion);
      for (const slot of slots) {
        observer.observe(slot.canvas);
      }
    }

    window.addEventListener('resize', handleResizeOrMotion);
    if (motionQuery && typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', handleResizeOrMotion);
    }

    return () => {
      stopAnimation();
      observer?.disconnect();
      window.removeEventListener('resize', handleResizeOrMotion);
      if (motionQuery && typeof motionQuery.removeEventListener === 'function') {
        motionQuery.removeEventListener('change', handleResizeOrMotion);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="lace-backdrop"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
    >
      <canvas
        ref={topRightRef}
        data-lace-slot="top-right"
        style={MEDALLION_MASK_STYLE}
        className="absolute -top-20 -right-20 sm:-top-28 sm:-right-28 lg:-top-36 lg:-right-32 w-[280px] h-[280px] sm:w-[440px] sm:h-[440px] lg:w-[560px] lg:h-[560px] opacity-[0.08]"
      />
      <canvas
        ref={bottomLeftRef}
        data-lace-slot="bottom-left"
        style={MEDALLION_MASK_STYLE}
        className="hidden sm:block absolute -bottom-24 -left-24 lg:-bottom-32 lg:-left-32 sm:w-[340px] sm:h-[340px] lg:w-[440px] lg:h-[440px] opacity-[0.065]"
      />
    </div>
  );
};
