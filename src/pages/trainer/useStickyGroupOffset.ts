import { useLayoutEffect } from "react";
import type { RefObject } from "react";

const STICKY_HEIGHT_PROPERTY = "--trainer-sticky-h";

// Publishes the sticky group's rendered height as --trainer-sticky-h on the root, so
// `scroll-padding-top` keeps anchor jumps and focus clear of the pinned chrome. A ResizeObserver
// tracks wrapping and the condensed state, so no height is hardcoded.
export function useStickyGroupOffset(containerRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const root = document.documentElement;
    const applyHeight = () => {
      root.style.setProperty(STICKY_HEIGHT_PROPERTY, `${element.offsetHeight}px`);
    };

    applyHeight();

    const observer = new ResizeObserver(applyHeight);
    observer.observe(element);

    return () => {
      observer.disconnect();
      root.style.removeProperty(STICKY_HEIGHT_PROPERTY);
    };
  }, [containerRef]);
}
