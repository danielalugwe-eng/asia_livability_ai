// Movement helpers. All of them stand still for readers who ask their device for less motion.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

const query = matchMedia("(prefers-reduced-motion: reduce)");
export const still = () => query.matches;

/** Slides list items from their old place to their new one. Items need a data-id. */
export function useSlide(list: RefObject<HTMLElement | null>) {
  const places = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    for (const item of (list.current?.children ?? []) as Iterable<HTMLElement>) {
      const id = item.dataset.id!;
      const to = item.offsetTop;
      const from = places.current.get(id);
      next.set(id, to);
      if (from === undefined || from === to || still()) continue;
      item.animate([{ transform: `translateY(${from - to}px)` }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    places.current = next;
  });
}

/** Counts up to a number for the eye. Give screen readers the real one. */
export function useCount(goal: number) {
  const [shown, setShown] = useState(still() ? goal : 0);
  useEffect(() => {
    if (still()) { setShown(goal); return; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(time) {
      const t = Math.min(1, Math.max(0, (time - start) / 700));
      setShown(goal * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [goal]);
  return shown;
}
