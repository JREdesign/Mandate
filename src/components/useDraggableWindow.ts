import { useCallback, useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import './windowDragging.css';

const EDGE = 8;
const controls = 'button, a, input, select, textarea, summary, [contenteditable="true"], [role="tooltip"]';

export function useDraggableWindow<T extends HTMLElement>(
  visible = true,
  options?: { onMoveEnd?: (rect: DOMRect) => void },
) {
  const windowRef = useRef<T>(null);
  const position = useRef<{ x: number; y: number }>(null);
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number }>(null);
  const onMoveEndRef = useRef(options?.onMoveEnd);
  onMoveEndRef.current = options?.onMoveEnd;

  const move = useCallback((x: number, y: number) => {
    const node = windowRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const [offsetX, offsetY] = node.classList.contains('game-window-moved')
      ? getComputedStyle(node).translate.split(' ').map(Number.parseFloat) : [];
    const originX = rect.left - (offsetX || 0);
    const originY = rect.top - (offsetY || 0);
    position.current = { x, y };
    const clamp = (value: number, size: number, limit: number) =>
      Math.max(EDGE, Math.min(value, limit - size - EDGE));
    const next = {
      x: clamp(x, rect.width, window.innerWidth) - originX,
      y: clamp(y, rect.height, window.innerHeight) - originY,
    };
    node.style.setProperty('--window-offset-x', next.x + 'px');
    node.style.setProperty('--window-offset-y', next.y + 'px');
    node.classList.add('game-window-moved');
  }, []);

  useLayoutEffect(() => {
    drag.current = null;
    const node = windowRef.current;
    if (!node) return;
    const reposition = () => {
      const desired = position.current;
      if (desired && node.getClientRects().length) move(desired.x, desired.y);
    };
    const observer = new ResizeObserver(reposition);
    observer.observe(node);
    window.addEventListener('resize', reposition);
    reposition();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', reposition);
    };
  }, [visible]);

  function stop(event: PointerEvent<HTMLElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.draggingWindow;
    const node = windowRef.current;
    if (node) onMoveEndRef.current?.(node.getBoundingClientRect());
  }

  return {
    windowRef,
    moveTo: move,
    dragHandle: {
      'data-window-handle': '',
      'aria-description': 'Arrastra para mover la ventana. También puedes usar las flechas.',
      tabIndex: 0,
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button !== 0 || drag.current || (event.target as Element).closest(controls)) return;
        const rect = windowRef.current?.getBoundingClientRect();
        if (!rect) return;
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.dataset.draggingWindow = '';
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const start = drag.current;
        if (!start || start.id !== event.pointerId) return;
        move(start.left + event.clientX - start.x, start.top + event.clientY - start.y);
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onLostPointerCapture: stop,
      onKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (event.target !== event.currentTarget) return;
        const directions: Record<string, [number, number]> = {
          ArrowUp: [0, -16], ArrowDown: [0, 16], ArrowLeft: [-16, 0], ArrowRight: [16, 0],
        };
        const direction = directions[event.key];
        if (!direction) return;
        event.preventDefault();
        event.stopPropagation();
        const rect = windowRef.current?.getBoundingClientRect();
        if (rect) {
          move(rect.left + direction[0], rect.top + direction[1]);
          const updated = windowRef.current?.getBoundingClientRect();
          if (updated) onMoveEndRef.current?.(updated);
        }
      },
    },
  };
}
