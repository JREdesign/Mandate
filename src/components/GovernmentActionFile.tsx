import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Explain } from './Explain';
import './constructionPresentation.css';

export function GovernmentActionFile({ title, subtitle, icon: Icon, status, projectId, focused, children }: {
  title: ReactNode; subtitle: ReactNode; icon: LucideIcon;
  status: { label: string; tone: string; Icon: LucideIcon; detail: string };
  projectId?: string; focused?: boolean; children: ReactNode;
}) {
  return <li className="government-action-file" data-project-id={projectId} data-work-state={status.tone} data-focused={focused || undefined}>
    <header className="government-action-heading">
      <Icon aria-hidden="true" size={20} />
      <div><h4>{title}</h4><p>{subtitle}</p></div>
      <span className="government-action-state">
        <Explain title={status.label} content={<span className="tooltip-copy">{status.detail}</span>}>
          <status.Icon size={15} aria-hidden="true" /> {status.label}
        </Explain>
      </span>
    </header>
    {children}
  </li>;
}
