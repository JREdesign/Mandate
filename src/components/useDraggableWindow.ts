import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import './windowDragging.css';

const EDGE = 8;
const controls = 'button, a, input, select, textarea, summary, [contenteditable="true"], [role="tooltip"]';

export function useDraggableWindow<T extends HTMLElement>(visible = true) {
  const windowRef = useRef<T>(null);
  const offset = useRef({ x: 0, y: 0 });
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number }>(null);

  function move(x: number, y: number) {
    const node = windowRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const originX = rect.left - offset.current.x;
    const originY = rect.top - offset.current.y;
    const clamp = (value: number, origin: number, size: number, limit: number) =>
      Math.max(EDGE - origin, Math.min(value, Math.max(EDGE, limit - size - EDGE) - origin));
    const next = {
      x: clamp(x, originX, rect.width, window.innerWidth),
      y: clamp(y, originY, rect.height, window.innerHeight),
    };
    offset.current = next;
    node.style.setProperty('--window-offset-x', next.x + 'px');
    node.style.setProperty('--window-offset-y', next.y + 'px');
    node.classList.add('game-window-moved');
  }

  useEffect(() => {
    offset.current = { x: 0, y: 0 };
    drag.current = null;
    const node = windowRef.current;
    if (!node) return;
    const keepVisible = () => {
      if (node.classList.contains('game-window-moved') && node.getClientRects().length) {
        move(offset.current.x, offset.current.y);
      }
    };
    const observer = new ResizeObserver(keepVisible);
    observer.observe(node);
    window.addEventListener('resize', keepVisible);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', keepVisible);
    };
  }, [visible]);

  function stop(event: PointerEvent<HTMLElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.draggingWindow;
  }

  return {
    windowRef,
    dragHandle: {
      'data-window-handle': '',
      'aria-description': 'Arrastra para mover la ventana. También puedes usar las flechas.',
      tabIndex: 0,
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button !== 0 || drag.current || (event.target as Element).closest(controls)) return;
        const { x, y } = offset.current;
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: x, top: y };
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
        move(offset.current.x + direction[0], offset.current.y + direction[1]);
      },
    },
  };
}
