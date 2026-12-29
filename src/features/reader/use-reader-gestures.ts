import { useEffect, useEffectEvent, type RefObject } from "react";
import {
  clampZoom,
  MAX_ZOOM,
  MIN_ZOOM,
  type Point,
} from "@/features/reader/reader-layout";

export function useReaderGestures(
  board: RefObject<HTMLDivElement | null>,
  percent: number,
  onZoom: (value: number, point: Point) => void,
) {
  const currentZoom = useEffectEvent(() => percent);
  const applyZoom = useEffectEvent(onZoom);
  useEffect(() => {
    const element = board.current;
    if (!element) return;
    let frame = 0;
    let queued: { value: number; focus: Point } | undefined;
    let pinch: { startingZoom: number; distance: number } | undefined;

    function schedule(
      container: HTMLDivElement,
      value: number,
      x: number,
      y: number,
    ) {
      const rect = container.getBoundingClientRect();
      queued = {
        value: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)),
        focus: { x: x - rect.left, y: y - rect.top },
      };
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = queued;
        queued = undefined;
        if (next) applyZoom(clampZoom(next.value), next.focus);
      });
    }
    function wheel(event: WheelEvent) {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const delta =
        event.deltaY *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
      schedule(
        element!,
        (queued?.value ?? currentZoom()) * Math.exp(-delta / 250),
        event.clientX,
        event.clientY,
      );
    }
    function touch(event: TouchEvent) {
      const [first, second] = [event.touches[0], event.touches[1]];
      if (event.touches.length !== 2 || !first || !second) {
        pinch = undefined;
        return;
      }
      const distance = Math.hypot(
        first.clientX - second.clientX,
        first.clientY - second.clientY,
      );
      if (!pinch)
        pinch = {
          startingZoom: queued?.value ?? currentZoom(),
          distance: Math.max(1, distance),
        };
      if (event.cancelable) event.preventDefault();
      if (event.type === "touchmove") {
        schedule(
          element!,
          (pinch.startingZoom * distance) / pinch.distance,
          (first.clientX + second.clientX) / 2,
          (first.clientY + second.clientY) / 2,
        );
      }
    }
    element.addEventListener("wheel", wheel, { passive: false });
    element.addEventListener("touchstart", touch, { passive: false });
    element.addEventListener("touchmove", touch, { passive: false });
    element.addEventListener("touchend", touch);
    element.addEventListener("touchcancel", touch);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("wheel", wheel);
      element.removeEventListener("touchstart", touch);
      element.removeEventListener("touchmove", touch);
      element.removeEventListener("touchend", touch);
      element.removeEventListener("touchcancel", touch);
    };
  }, [board]);
}
