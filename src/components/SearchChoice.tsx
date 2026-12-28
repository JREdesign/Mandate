import { ChevronDown, Search } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { normalizeSearchText } from '../game/regions';
import './searchChoice.css';

export type SearchOption = { id: string; label: string; group?: string; icon?: ReactNode };

export function SearchChoice({ label, options, value, onChange, placeholder = 'Buscar…', empty = 'No hay resultados para esta búsqueda.' }: {
  label: string; options: readonly SearchOption[]; value: string; onChange: (id: string) => void; placeholder?: string; empty?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const highlighted = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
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
  useEffect(() => {
    if (!open || !list.current || !highlighted.current) return;
    const pane = list.current.getBoundingClientRect();
    const option = highlighted.current.getBoundingClientRect();
    if (option.top < pane.top) list.current.scrollTop += option.top - pane.top;
    if (option.bottom > pane.bottom) list.current.scrollTop += option.bottom - pane.bottom;
  }, [open, active?.id]);

  function show() {
    setOpen(true);
    setQuery('');
    setCursor(value);
  }

  function close() {
    setOpen(false);
    setQuery('');
  }

  function select(option: SearchOption) {
    onChange(option.id);
    close();
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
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

  return <div className="search-choice" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) close();
  }}>
    <label htmlFor={id}>{label}</label>
    <div className="search-choice-input">
      {open ? <Search size={16} aria-hidden="true" /> : <span aria-hidden="true">{selected?.icon}</span>}
      <input id={id} ref={input} role="combobox" aria-controls={`${id}-list`} aria-expanded={open} aria-autocomplete="list"
        aria-activedescendant={open && active ? `${id}-${active.id}` : undefined} autoComplete="off"
        placeholder={placeholder} value={open ? query : selected?.label ?? ''}
        onFocus={show} onClick={() => { if (!open) show(); }} onKeyDown={handleKey}
        onChange={event => { setOpen(true); setQuery(event.currentTarget.value); setCursor(undefined); }} />
      <button type="button" aria-label={open ? `Cerrar la lista de ${label.toLocaleLowerCase('es')}` : `Abrir la lista de ${label.toLocaleLowerCase('es')}`}
        tabIndex={-1} onMouseDown={event => event.preventDefault()} onClick={() => {
          if (open) close();
          else { input.current?.focus(); show(); }
        }}><ChevronDown size={16} aria-hidden="true" /></button>
    </div>
    <div id={`${id}-list`} ref={list} role="listbox" aria-label={label} className="search-choice-list" hidden={!open}>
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
  </div>;
}
