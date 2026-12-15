import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X, type LucideIcon } from 'lucide-react';
import { useDraggableWindow } from './useDraggableWindow';
import './treasury.css';

export function TreasuryDialog({ title, icon: Icon, onClose, closeLabel, subtitle, footer, className = '', children }: {
  title: string; icon: LucideIcon; onClose: () => void; closeLabel: string; subtitle?: string; footer?: ReactNode;
  className?: string; children: ReactNode;
}) {
  const heading = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLDialogElement>();
  useEffect(() => {
    const node = windowRef.current;
    node?.showModal();
    return () => node?.close();
  }, [windowRef]);

  return createPortal(<dialog ref={windowRef} className={`treasury-surface treasury-dialog ${className}`} aria-labelledby={heading}
    data-map-ui="true" onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}>
    <header className="treasury-dialog-header" {...dragHandle}>
      <Icon size={25} aria-hidden="true" />
      <div>{subtitle && <p>{subtitle}</p>}<h2 id={heading}>{title}</h2></div>
      <button type="button" className="map-control" aria-label={closeLabel} onClick={onClose} autoFocus><X size={18} aria-hidden="true" /></button>
    </header>
    <div className="treasury-dialog-body">{children}</div>
    {footer && <footer className="treasury-dialog-footer">{footer}</footer>}
  </dialog>, document.body);
}
