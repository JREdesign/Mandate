import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import './ministryCards.css';

export function MinistryCard({ title, icon: Icon, caption, accent, onOpen, children, footer }: {
  title: string; icon: LucideIcon; caption?: string; accent?: string; onOpen?: () => void;
  children: ReactNode; footer?: ReactNode;
}) {
  const heading = <><Icon size={18} aria-hidden="true" /><span>{title}</span></>;
  return <article className="ministry-card" style={accent ? { '--ministry-card-accent': accent } as CSSProperties : undefined}>
    <header>
      <h4>{onOpen ? <button type="button" className="ministry-card-open" onClick={onOpen} aria-haspopup="dialog">
        {heading}<ArrowRight size={14} aria-hidden="true" />
      </button> : heading}</h4>
      {caption && <p className="treasury-quiet">{caption}</p>}
    </header>
    {children}
    {footer && <footer className="ministry-card-footer">{footer}</footer>}
  </article>;
}
