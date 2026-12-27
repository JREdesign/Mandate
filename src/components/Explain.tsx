import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import {
  formatModifierValue,
  isReferenceModifier,
  semanticModifierTone,
  semanticToneClassName,
  type SemanticDirection,
} from '../game/publicOpinion';
import type { NewsReference, OpinionModifier } from '../game/types';
import './civic.css';

/** Shared tooltip surface. Charts can anchor it directly to an SVG mark or a legend button. */
export function ExplanationTooltip({ id, title, content, anchor, surfaceRef, compact, chart, preferAbove, onEnter, onLeave }: {
  id: string; title: string; content: ReactNode; anchor: Element | null; surfaceRef?: RefObject<HTMLSpanElement | null>;
  compact?: boolean; chart?: boolean; preferAbove?: boolean; onEnter?: () => void; onLeave?: () => void;
}) {
  const ownRef = useRef<HTMLSpanElement>(null);
  const surface = surfaceRef ?? ownRef;
  useLayoutEffect(() => {
    const node = surface.current;
    if (!node || !anchor) return;
    node.showPopover?.();
    const place = () => {
      const rect = anchor.getBoundingClientRect();
      const { width, height } = node.getBoundingClientRect();
      const topAbove = rect.top - height - 8;
      if (preferAbove && topAbove >= 12) {
        const centered = rect.left + (rect.width - width) / 2;
        node.style.left = `${Math.max(12, Math.min(centered, window.innerWidth - width - 12))}px`;
        node.style.top = `${topAbove}px`;
        return;
      }
      const below = rect.bottom + 8;
      const roomRight = rect.right + width + 8 <= window.innerWidth - 12;
      const roomLeft = rect.left - width - 8 >= 12;
      const left = roomRight ? rect.right + 8 : roomLeft ? rect.left - width - 8 : Math.min(rect.left, window.innerWidth - width - 12);
      const above = below + height > window.innerHeight - 12;
      const top = Math.min(roomRight || roomLeft ? rect.top : above ? rect.top - height - 8 : below, window.innerHeight - height - 12);
      node.style.left = `${Math.max(12, left)}px`;
      node.style.top = `${Math.max(12, top)}px`;
    };
    const resize = new ResizeObserver(place);
    resize.observe(node);
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      if (node.hidePopover && node.matches(':popover-open')) node.hidePopover();
    };
  }, [anchor, surface, preferAbove]);
  const className = compact ? 'modifier-tooltip identity-tooltip-card' : 'modifier-tooltip';
  return <span ref={surface} popover="manual" id={id} role="tooltip" className={className}
    style={chart ? { pointerEvents: 'none' } : undefined}
    onPointerEnter={onEnter} onPointerLeave={onLeave} onClick={event => event.stopPropagation()}>
    <strong className="tooltip-title">{title}</strong>{content}
  </span>;
}

/** Hover, keyboard focus and touch all reveal the same calculation used by the simulation. */
export function Explain({ title, children, content, focusable = true, compact = false, preferAbove }: {
  title: string; children: ReactNode; content: ReactNode; focusable?: boolean; compact?: boolean; preferAbove?: boolean;
}) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const surface = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [open, setOpen] = useState(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!anchor.current?.contains(event.target as Node)) {
        clearTimeout(timer.current);
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const show = () => {
    clearTimeout(timer.current);
    setOpen(true);
  };
  const scheduleShow = () => { clearTimeout(timer.current); timer.current = setTimeout(show, 220); };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 180); };
  const isNestedTrigger = (target: EventTarget | null) => target instanceof Element && !surface.current?.contains(target)
    && target.closest('.explain') !== anchor.current;
  const close = () => { clearTimeout(timer.current); setOpen(false); };
  return <span ref={anchor} className={compact ? 'explain identity-tooltip' : 'explain'} tabIndex={focusable ? 0 : undefined}
    aria-label={title} aria-describedby={open ? id : undefined}
    onPointerEnter={event => { if (!isNestedTrigger(event.target)) scheduleShow(); }}
    onPointerOver={event => { if (isNestedTrigger(event.target)) close(); }}
    onPointerLeave={hide} onFocus={event => { if (!isNestedTrigger(event.target)) show(); }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) hide(); }}
    onClick={event => {
      if ((event.target as Element).closest('button,a,select,input')) { clearTimeout(timer.current); setOpen(false); return; }
      event.stopPropagation();
      show();
    }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    }}>
    {children}
    {open && <ExplanationTooltip id={id} title={title} content={content} anchor={anchor.current} surfaceRef={surface} compact={compact} preferAbove={preferAbove}
      onEnter={() => clearTimeout(timer.current)} onLeave={hide} />}
  </span>;
}

export function ModifierRows({
  modifiers,
  onReference,
  direction,
}: {
  modifiers: OpinionModifier[];
  onReference?: (reference: NewsReference) => void;
  direction?: SemanticDirection;
}) {
  return <span className="modifier-rows">{modifiers.filter(m => m.value !== 0).map(m => {
    const isRef = isReferenceModifier(m);
    const toneClass = direction
      ? semanticToneClassName(semanticModifierTone(m.value, direction, isRef))
      : isRef
        ? 'semantic-neutral'
        : m.value > 0 ? 'opinion-good' : 'opinion-bad';
    const formatted = direction
      ? formatModifierValue(m.value, isRef)
      : isRef
        ? formatModifierValue(m.value, true)
        : `${m.value > 0 ? '+' : ''}${Number(m.value.toFixed(1))}`;
    return <span key={m.id} className="modifier-row">
      <span>{m.reference && onReference ? <button type="button" className="civic-link modifier-reference" title={m.detail}
        onClick={() => onReference(m.reference!)}>{m.label}</button>
        : m.detail ? <Explain title={m.label} content={<span className="tooltip-copy">{m.detail}</span>}>{m.label}</Explain> : m.label}
        {m.expiresOn && <small>Hasta el {formatCalendarDateShort(m.expiresOn)}</small>}
      </span>
      <b className={toneClass}>{formatted}</b>
    </span>;
  })}</span>;
}
