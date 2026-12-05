"use client";

import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
} from "react";

interface IDragState {
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  scrollLeft: number;
  maxScrollLeft: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  moved: boolean;
  axis: "horizontal" | "vertical" | null;
}

/** Adds direct mouse dragging with a short, eased glide after release. */
export function useHorizontalMouseDrag({ handleTouch = false }: { handleTouch?: boolean } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<IDragState | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const restoreSnapRef = useRef<(() => void) | null>(null);
  const suppressClickRef = useRef(false);

  const settle = useCallback(() => {
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    restoreSnapRef.current?.();
    restoreSnapRef.current = null;
  }, []);

  const glide = useCallback(
    (container: HTMLDivElement, drag: IDragState) => {
      const start = drag.scrollLeft;
      const distance = Math.max(-180, Math.min(180, drag.velocity * 85));
      const end = Math.max(0, Math.min(drag.maxScrollLeft, start + distance));
      if (
        Math.abs(end - start) < 8 ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        settle();
        return;
      }

      const startTime = performance.now();
      const duration = 240;

      const step = (time: number) => {
        if (containerRef.current !== container) {
          settle();
          return;
        }
        const progress = Math.max(0, Math.min((time - startTime) / duration, 1));
        const easedProgress = 1 - (1 - progress) ** 3;
        container.scrollLeft = start + (end - start) * easedProgress;
        if (progress === 1) {
          settle();
          return;
        }
        animationFrameRef.current = window.requestAnimationFrame(step);
      };
      animationFrameRef.current = window.requestAnimationFrame(step);
    },
    [settle]
  );

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!event.isPrimary || dragRef.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      settle();
      if (event.pointerType !== "mouse" && !handleTouch) return;

      const container = event.currentTarget;
      const maxScrollLeft = container.scrollWidth - container.clientWidth;
      if (maxScrollLeft <= 0) return;

      dragRef.current = {
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        scrollLeft: container.scrollLeft,
        maxScrollLeft,
        lastX: event.clientX,
        lastTime: event.timeStamp,
        velocity: 0,
        moved: false,
        axis: event.pointerType === "mouse" ? "horizontal" : null,
      };
    },
    [handleTouch, settle]
  );

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      const container = containerRef.current;
      if (!drag || !container || drag.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      if (!drag.axis && Math.max(Math.abs(deltaX), Math.abs(deltaY)) > 6) {
        drag.axis = Math.abs(deltaX) > Math.abs(deltaY) ? "horizontal" : "vertical";
      }
      if (drag.axis !== "horizontal") return;

      if (!drag.moved) {
        if (Math.abs(deltaX) <= 4) return;
        drag.moved = true;

        // Snap points can pull the track away from the pointer on each scroll write.
        const previousSnap = container.style.scrollSnapType;
        drag.scrollLeft = container.scrollLeft;
        container.style.scrollSnapType = "none";
        restoreSnapRef.current = () => {
          container.style.scrollSnapType = previousSnap;
        };
      }

      const elapsed = Math.max(event.timeStamp - drag.lastTime, 8);
      const nextScrollLeft = Math.max(
        0,
        Math.min(drag.maxScrollLeft, drag.scrollLeft + drag.lastX - event.clientX)
      );
      const velocity = (nextScrollLeft - drag.scrollLeft) / elapsed;
      drag.velocity = velocity * 0.65 + drag.velocity * 0.35;
      drag.scrollLeft = nextScrollLeft;
      drag.lastX = event.clientX;
      drag.lastTime = event.timeStamp;
      container.scrollLeft = nextScrollLeft;
      if (event.cancelable) event.preventDefault();
    };

    const finishDrag = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      dragRef.current = null;
      suppressClickRef.current = drag.moved;
      const container = containerRef.current;
      if (
        container &&
        drag.pointerType === "mouse" &&
        drag.moved &&
        event.timeStamp - drag.lastTime < 70
      ) {
        glide(container, drag);
      } else {
        settle();
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    };

    const resetDrag = () => {
      dragRef.current = null;
      settle();
    };

    const cancelDrag = (event: PointerEvent) => {
      if (dragRef.current?.pointerId === event.pointerId) resetDrag();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", cancelDrag);
    window.addEventListener("blur", resetDrag);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", cancelDrag);
      window.removeEventListener("blur", resetDrag);
      resetDrag();
    };
  }, [glide, settle]);

  const onClickCapture = useCallback((event: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current || event.detail === 0) return;
    suppressClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  return { containerRef, onPointerDown, onClickCapture };
}
