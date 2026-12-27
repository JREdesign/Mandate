import { useId, useLayoutEffect, type ReactNode } from 'react';
import { X, type LucideIcon } from 'lucide-react';
import { useDraggableWindow } from './useDraggableWindow';
import './personality.css';

export function PersonalityFrame({ title, icon: Icon, meeting, overMeeting, suspended, identity, tabs, footer, onClose, section, children }: {
  title: string; icon: LucideIcon; meeting?: boolean; overMeeting?: boolean; suspended?: boolean; identity: ReactNode; tabs: ReactNode; footer?: ReactNode;
  onClose: () => void; section: string; children: ReactNode;
}) {
  const heading = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLDialogElement>();
  useLayoutEffect(() => {
    if (suspended) return;
    const dialog = windowRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, [windowRef, suspended]);

  return <dialog ref={windowRef} className={`civic game-window-frame personality-window ${meeting ? 'personality-window--meeting' : overMeeting ? 'personality-window--over-meeting' : ''}`}
    hidden={suspended} aria-labelledby={heading} data-map-ui="true" onCancel={event => {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }}>
    <header className="personality-title" {...dragHandle}>
      <Icon aria-hidden="true" size={17} /><h2 id={heading}>{title}</h2>
      <button type="button" className="map-control" aria-label={meeting ? 'Cerrar ventana de reunión' : 'Cerrar ficha'} onClick={onClose} autoFocus>
        <X aria-hidden="true" size={17} />
      </button>
    </header>
    {identity}
    {tabs}
    <div key={meeting ? 'meeting' : section} className="personality-scroll game-window-scroll atlas-scroll">{children}</div>
    {footer && <footer className="personality-footer">{footer}</footer>}
  </dialog>;
}

export function PersonalityTabs<T extends string>({ label, tabs, active, onChange, restricted }: {
  label: string; tabs: readonly (readonly [T, string, LucideIcon])[]; active: T; onChange: (tab: T) => void; restricted?: boolean;
}) {
  return <nav className="personality-tabs" aria-label={label}>{tabs.map(([id, name, Icon], index) =>
    <button type="button" key={id} aria-pressed={id === active} disabled={restricted && index > 0} onClick={() => onChange(id)}>
      <Icon size={16} aria-hidden="true" />{name}
    </button>)}</nav>;
}
