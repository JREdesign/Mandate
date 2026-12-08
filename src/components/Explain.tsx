import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import type { OpinionModifier } from '../game/types';
import './civic.css';

/** Hover, keyboard focus and touch all reveal the same calculation used by the simulation. */
export function Explain({ title, children, content }: { title: string; children: ReactNode; content: ReactNode }) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const surface = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [open, setOpen] = useState(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    const node = surface.current;
    const trigger = anchor.current;
    if (!open || !node || !trigger) return;
    node.showPopover?.();
    const place = () => {
      const rect = trigger.getBoundingClientRect();
      const { width, height } = node.getBoundingClientRect();
      const below = rect.bottom + 8;
      const roomRight = rect.right + width + 8 <= window.innerWidth - 12;
      const roomLeft = rect.left - width - 8 >= 12;
      const left = roomRight ? rect.right + 8 : roomLeft ? rect.left - width - 8 : Math.min(rect.left, window.innerWidth - width - 12);
      const above = below + height > window.innerHeight - 12;
      const top = Math.min(roomRight || roomLeft ? rect.top : above ? rect.top - height - 8 : below, window.innerHeight - height - 12);
      node.style.left = `${Math.max(12, left)}px`;
      node.style.top = `${Math.max(12, top)}px`;
    };
    const outside = (e: PointerEvent) => { if (!trigger.contains(e.target as Node)) setOpen(false); };
    const resize = new ResizeObserver(place);
    resize.observe(node);
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('pointerdown', outside);
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('pointerdown', outside);
      if (node.hidePopover && node.matches(':popover-open')) node.hidePopover();
    };
  }, [open]);
  const show = () => {
    clearTimeout(timer.current);
    setOpen(true);
  };
  const scheduleShow = () => { clearTimeout(timer.current); timer.current = setTimeout(show, 220); };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 180); };
  return <span ref={anchor} className="explain" tabIndex={0} aria-label={title} aria-describedby={open ? id : undefined}
    onPointerEnter={scheduleShow} onPointerLeave={hide} onFocus={show}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) hide(); }}
    onClick={event => {
      if ((event.target as Element).closest('button,a,select,input')) { clearTimeout(timer.current); setOpen(false); return; }
      event.stopPropagation();
      show();
    }}
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); } }}>
    {children}
    {open && <span ref={surface} popover="manual" id={id} role="tooltip" className="modifier-tooltip"
      onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={hide} onClick={event => event.stopPropagation()}>
      <strong className="tooltip-title">{title}</strong>{content}
    </span>}
  </span>;
}

export function ModifierRows({ modifiers }: { modifiers: OpinionModifier[] }) {
  return <span className="modifier-rows">{modifiers.filter(m => m.value !== 0).map(m => <span key={m.id} className="modifier-row">
    <span>{m.detail ? <Explain title={m.label} content={<span className="tooltip-copy">{m.detail}</span>}>{m.label}</Explain> : m.label}
      {m.expiresOn && <small>Hasta el {formatCalendarDateShort(m.expiresOn)}</small>}
    </span>
    <b className={m.value > 0 ? 'opinion-good' : 'opinion-bad'}>{m.value > 0 ? '+' : ''}{Number(m.value.toFixed(1))}</b>
  </span>)}</span>;
}
