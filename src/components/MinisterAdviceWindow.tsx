import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CircleAlert, Lightbulb, MessageCircle, TriangleAlert, X } from 'lucide-react';
import { formatCalendarDateLong } from '../game/calendar';
import type { MinisterAdvice } from '../game/finance/treasuryAdvice';
import type { GameState, PoliticalContact } from '../game/types';
import { ContactPortrait } from './ContactPortrait';
import { useDraggableWindow } from './useDraggableWindow';

export const adviceLabel = { problem: 'Problema', risk: 'Riesgo', opportunity: 'Oportunidad' } as const;

export function AdviceIcon({ item }: { item: Pick<MinisterAdvice<unknown>, 'direction' | 'tone'> }) {
  const Icon = (item.direction === 'down' && ArrowDownRight) || (item.direction === 'up' && ArrowUpRight)
    || (item.tone === 'opportunity' ? Lightbulb : item.tone === 'risk' ? TriangleAlert : CircleAlert);
  return <Icon size={22} aria-hidden="true" />;
}

export function MinisterAdviceWindow<Target>({ state, title, minister, office, assessment, advice, returnLabel, onAction, onClose }: {
  state: GameState; title: string; minister?: PoliticalContact; office: string; assessment: string; advice: MinisterAdvice<Target>[];
  returnLabel: string; onAction: (target: Target) => void; onClose: () => void;
}) {
  const heading = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLDialogElement>();
  useEffect(() => {
    const node = windowRef.current;
    node?.showModal();
    return () => node?.close();
  }, [windowRef]);

  return createPortal(<dialog ref={windowRef} className="treasury-surface minister-advice" aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); onClose(); }} data-map-ui="true">
    <header className="minister-advice-header" {...dragHandle}>
      <MessageCircle size={25} aria-hidden="true" /><h2 id={heading}>{title}</h2>
      <button type="button" className="map-control" aria-label="Cerrar consejo" onClick={onClose} autoFocus><X size={18} aria-hidden="true" /></button>
    </header>
    <div className="minister-advice-body">
      <section className="minister-advice-identity">
        {minister && <div className="portfolio-portrait minister-advice-portrait"><ContactPortrait person={minister} state={state} /></div>}
        <div>
          {minister && <><h3>{minister.name}</h3><span>{office}</span></>}
          {minister ? <blockquote>«{assessment}»</blockquote> : <p>{assessment}</p>}
        </div>
      </section>
      {advice.length ? <ul className="minister-advice-list">
        {advice.map(item => <li key={item.id} data-tone={item.tone}>
          <AdviceIcon item={item} />
          <article>
            <h3>{item.title}<span>{adviceLabel[item.tone]}</span></h3>
            <p className="minister-advice-finding">{item.finding}</p>
            <p>{item.consequence}</p>
            <p>{item.recommendation}</p>
            <button type="button" className="treasury-link" onClick={() => onAction(item.action.target)}>
              {item.action.label} <ArrowRight size={14} aria-hidden="true" />
            </button>
          </article>
        </li>)}
      </ul> : <p className="treasury-quiet">Las cuentas actuales no señalan asuntos que requieran una decisión.</p>}
    </div>
    <footer className="minister-advice-footer">
      <button type="button" className="treasury-action" onClick={onClose}>{returnLabel}</button>
      <time dateTime={state.currentDate}>{formatCalendarDateLong(state.currentDate)}</time>
    </footer>
  </dialog>, document.body);
}
