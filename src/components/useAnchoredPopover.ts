import { useLayoutEffect, type RefObject } from 'react';

/** Use the browser's top layer so an anchored surface can escape window scroll panes. */
export function useAnchoredPopover(surface: RefObject<HTMLElement | null>, anchor: Element | null,
  position: (node: HTMLElement, rect: DOMRect) => void) {
  useLayoutEffect(() => {
    const node = surface.current;
    if (!node || !anchor) return;
    node.showPopover?.();
    const place = () => position(node, anchor.getBoundingClientRect());
    const resize = new ResizeObserver(place);
    resize.observe(node);
    resize.observe(anchor);
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      if (node.hidePopover && node.matches(':popover-open')) node.hidePopover();
    };
  }, [anchor, surface, position]);
}
