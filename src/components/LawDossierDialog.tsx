import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ScrollText, X } from 'lucide-react';
import { useDraggableWindow } from './useDraggableWindow';
import './lawDossier.css';

export function LawDossierDialog({ title, label, closeLabel, onClose, describedBy, className = '', children }: {
  title: string; label: string; closeLabel: string; onClose: () => void; describedBy?: string; className?: string; children: ReactNode;
}) {
  const heading = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLDialogElement>();
  useEffect(() => {
    const node = windowRef.current;
    node?.showModal();
    return () => node?.close();
  }, [windowRef]);

  return createPortal(<dialog ref={windowRef} className={`law-dossier ${className}`} aria-labelledby={heading} aria-describedby={describedBy}
    onCancel={event => { event.preventDefault(); onClose(); }} data-map-ui="true">
    <header className="law-dossier-header" {...dragHandle}>
      <span className="law-seal" aria-hidden="true"><ScrollText size={22} strokeWidth={1.5} /></span>
      <div><p>{label}</p><h2 id={heading}>{title}</h2></div>
      <button className="law-close" type="button" aria-label={closeLabel} onClick={onClose}><X size={21} aria-hidden="true" /></button>
    </header>
    {children}
  </dialog>, document.body);
}
