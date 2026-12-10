import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useDraggableWindow } from './useDraggableWindow';

export function EntityDetailWindow({ title, subtitle, icon, closeLabel, testId, children, onClose }: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  closeLabel: string;
  testId: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const heading = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  return <section ref={windowRef} role="dialog" aria-labelledby={heading} data-map-ui="true" data-testid={testId}
    className="fixed top-[calc(var(--hud-bar-height)+1rem)] right-4 z-[39] flex max-h-[min(650px,calc(100dvh-var(--hud-bar-height)-6rem))] w-[min(460px,calc(100vw-2rem))] flex-col overflow-hidden border-t border-mandate-accent bg-mandate-panel shadow-2xl">
    <header {...dragHandle} className="flex items-start gap-3 border-b border-mandate-border p-3">
      {icon}
      <div className="min-w-0 flex-1">
        <h2 id={heading} className="font-display font-semibold text-mandate-text">{title}</h2>
        <p className="text-xs text-mandate-muted">{subtitle}</p>
      </div>
      <button type="button" className="map-control grid size-8 shrink-0 place-items-center" aria-label={closeLabel} onClick={onClose}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </header>
    <div className="civic atlas-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3">{children}</div>
  </section>;
}
