import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppointmentTarget, GameState } from '../game/types';
import { MinisterialWindow, ministerialTabs } from './MinisterialWindow';
import { renderMinistryIcon } from './MinistryDock';

const tabs = ministerialTabs('economia');
type Tab = typeof tabs[number][0];
const preparation: Record<Tab, string> = {
  resumen: 'El resumen reunirá la información necesaria para dirigir la política económica cuando se desarrolle la cartera.',
  legislacion: 'El catálogo de Economía está pendiente de desarrollo.',
  presupuestos: 'Las asignaciones propias de la cartera están pendientes de desarrollo.',
  construccion: 'Las actuaciones de construcción propias de Economía están pendientes de desarrollo.',
};

export function EconomyMinistryWindow({ state, onClose, onMeet, onScheduleMeeting, onPickCandidate, renderTools }: {
  state: GameState; onClose: () => void; onMeet: (id: string) => void; onScheduleMeeting: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void; renderTools: (tab: Tab, onBack: () => void) => ReactNode;
}) {
  const [tab, select] = useState<Tab>('resumen');
  const [tools, showTools] = useState(false);
  const returnFocus = useRef(false);
  const toolButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (tools || !returnFocus.current) return;
    returnFocus.current = false;
    toolButton.current?.focus();
  }, [tools]);

  return <>
    <div hidden={tools} className={tools ? undefined : 'contents'}>
      <MinisterialWindow state={state} ministry="economia" icon={renderMinistryIcon('economia', 'size-6')} brief={{}}
        tabs={tabs} active={tab} onTab={select} onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting}>
        <section className="transport-section economy-ministry-preparation">
          <p>{preparation[tab]}</p>
          <button type="button" ref={toolButton} className="treasury-link" aria-haspopup="dialog" onClick={() => showTools(true)}>
            Consultar herramientas vigentes <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>
      </MinisterialWindow>
    </div>
    {tools && renderTools(tab, () => { returnFocus.current = true; showTools(false); })}
  </>;
}
