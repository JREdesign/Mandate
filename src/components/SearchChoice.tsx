import { ChevronDown, Search } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { normalizeSearchText } from '../game/regions';
import { useAnchoredPopover } from './useAnchoredPopover';
import './searchChoice.css';

export type SearchOption = { id: string; label: string; group?: string; icon?: ReactNode };

function placeResults(node: HTMLElement, rect: DOMRect) {
  const gap = 4;
  const edge = 8;
  const desired = Math.min(256, window.innerHeight * .42);
  const below = window.innerHeight - rect.bottom - gap - edge;
  const above = rect.top - gap - edge;
  const opensAbove = below < desired && above > below;
  const width = Math.min(rect.width, window.innerWidth - 2 * edge);
  node.style.width = `${width}px`;
  node.style.maxHeight = `${Math.max(0, Math.min(desired, opensAbove ? above : below))}px`;
  node.style.left = `${Math.max(edge, Math.min(rect.left, window.innerWidth - width - edge))}px`;
  node.style.top = `${opensAbove ? rect.top - gap - node.offsetHeight : rect.bottom + gap}px`;
}

export function SearchChoice({ label, options, value, onChange, placeholder = 'Buscar…', empty = 'No hay resultados para esta búsqueda.' }: {
  label: string; options: readonly SearchOption[]; value: string; onChange: (id: string) => void; placeholder?: string; empty?: string;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const highlighted = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState<string>();
  const indexed = useMemo(() => options.map(option => ({ ...option, search: normalizeSearchText(option.label) })), [options]);
  const words = normalizeSearchText(query).split(/\s+/);
  const filtered = indexed.filter(option => words.every(word => option.search.includes(word)));
  const selected = options.find(option => option.id === value);
  const active = filtered.find(option => option.id === cursor) ?? filtered[0];
  const groups = new Map<string | undefined, typeof filtered>();
  for (const option of filtered) {
    const entries = groups.get(option.group);
    if (entries) entries.push(option);
    else groups.set(option.group, [option]);
  }
  useAnchoredPopover(surface, open ? anchor : null, placeResults);
  useLayoutEffect(() => {
    const list = surface.current;
    if (!open || !list || !highlighted.current) return;
    const pane = list.getBoundingClientRect();
    const option = highlighted.current.getBoundingClientRect();
    if (option.top < pane.top) list.scrollTop += option.top - pane.top;
    if (option.bottom > pane.bottom) list.scrollTop += option.bottom - pane.bottom;
  }, [open, query, active?.id]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
  }, []);
  useEffect(() => {
    if (!open || !anchor) return;
    const outside = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside);
    const visible = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) close(); });
    visible.observe(anchor);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside);
      visible.disconnect();
    };
  }, [anchor, close, open]);

  function show() {
    setOpen(true);
    setQuery('');
    setCursor(value);
  }

  function select(option: SearchOption) {
    onChange(option.id);
    close();
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      if (!open) show();
      else if (filtered.length) {
        const index = filtered.findIndex(option => option === active);
        const next = index + (event.key === 'ArrowDown' ? 1 : -1);
        setCursor(filtered[Math.min(filtered.length - 1, Math.max(0, next))].id);
      }
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      event.stopPropagation();
      if (active) select(active);
    } else if (!open && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      setOpen(true);
      setQuery(event.key);
      setCursor(undefined);
    }
  }

  return <div ref={root} className="search-choice" onKeyDown={event => {
    if (event.key !== 'Escape' || !open || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }}>
    <label htmlFor={id}>{label}</label>
    <div ref={setAnchor} className="search-choice-input">
      {open ? <Search size={16} aria-hidden="true" /> : <span aria-hidden="true">{selected?.icon}</span>}
      <input id={id} ref={input} role="combobox" aria-controls={`${id}-list`} aria-expanded={open} aria-autocomplete="list"
        aria-activedescendant={open && active ? `${id}-${active.id}` : undefined} autoComplete="off"
        placeholder={placeholder} value={open ? query : selected?.label ?? ''}
        onFocus={show} onClick={() => { if (!open) show(); }} onKeyDown={handleKey}
        onChange={event => { setOpen(true); setQuery(event.currentTarget.value); setCursor(undefined); }} />
      <button type="button" aria-label={open ? `Cerrar la lista de ${label.toLocaleLowerCase('es')}` : `Abrir la lista de ${label.toLocaleLowerCase('es')}`}
        tabIndex={-1} onMouseDown={event => event.preventDefault()} onClick={() => {
          if (open) close();
          else { input.current?.focus({ preventScroll: true }); show(); }
        }}><ChevronDown size={16} aria-hidden="true" /></button>
    </div>
    <div ref={surface} popover="manual" hidden={!open} tabIndex={-1} className="search-choice-popover atlas-scroll" data-map-ui="true">
      <div id={`${id}-list`} role="listbox" aria-label={label}>
        {open && [...groups].map(([group, entries]) => <div key={group ?? ''} role={group ? 'group' : undefined} aria-label={group}>
          {group && <div className="search-choice-group" aria-hidden="true">{group}</div>}
          {entries.map(option => <div key={option.id} id={`${id}-${option.id}`} role="option" aria-selected={value === option.id}
            data-active={option === active} ref={option === active ? highlighted : undefined}
            onMouseDown={event => event.preventDefault()} onClick={() => select(option)}>
            <span aria-hidden="true">{option.icon}</span>{option.label}
          </div>)}
        </div>)}
      </div>
      {open && !filtered.length && <p className="search-choice-empty" role="status">{empty}</p>}
    </div>
  </div>;
}
