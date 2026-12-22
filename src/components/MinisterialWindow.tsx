import { useId, useLayoutEffect, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { ArrowUpRight, CalendarDays, MessageCircle, X, type LucideIcon } from 'lucide-react';
import { isAvailableInterlocutor, isMeetingSlotOpen } from '../game/appointments';
import { getMinistryTitle, type MinistryId } from '../game/ministries';
import { ministryManagement } from '../game/policyExecution';
import type { AppointmentTarget, GameState } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { MinistryPeople } from './MinistryPeople';
import { useDraggableWindow } from './useDraggableWindow';
import { VacantPortrait } from './VacantPortrait';
import './treasury.css';
import './treasuryCharts.css';

type Props<Tab extends string> = {
  state: GameState;
  ministry: MinistryId;
  icon: ReactNode;
  brief?: { assessment: string; indicators?: ReactNode };
  institutionalPosts?: Readonly<Record<string, string>>;
  tabs: readonly (readonly [Tab, string, LucideIcon])[];
  active: Tab;
  onTab: (tab: Tab) => void;
  scroll?: RefObject<HTMLDivElement | null>;
  tabsStart?: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onMeet: (id: string) => void;
  onScheduleMeeting: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
  onAdvice: () => void;
  modal?: boolean;
  children: ReactNode;
};

export function ministerIdentity(state: GameState, ministry: MinistryId) {
  const minister = state.civic.contacts.find(person => person.id === state.civic.cabinet[ministry] && !person.deceased && !person.retiredOn);
  const title = getMinistryTitle(ministry);
  return { minister, title, office: title.replace(/^Ministerio/, minister?.gender === 'f' ? 'Ministra' : 'Ministro') };
}

export function MinisterialWindow<Tab extends string>({ state, ministry, icon, brief, institutionalPosts, tabs, active, onTab, scroll, tabsStart,
  onClose, onMeet, onScheduleMeeting, onPickCandidate, onAdvice, modal, children }: Props<Tab>) {
  const titleId = useId();
  const paneId = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const Frame = modal ? 'dialog' : 'section';
  useLayoutEffect(() => {
    const node = windowRef.current;
    if (!(node instanceof HTMLDialogElement)) return;
    node.showModal();
    return () => node.close();
  }, [modal, windowRef]);
  const { minister, title, office } = ministerIdentity(state, ministry);
  const management = ministryManagement(state.civic, ministry);
  const tabLayout = { '--ministerial-tab-columns': Math.min(4, Math.max(1, tabs.length)),
    '--ministerial-tab-rows': Math.max(1, Math.ceil(tabs.length / 4)) } as CSSProperties;
  const appointment = minister && state.agenda.find(event => event.meeting?.personId === minister.id
    && (event.status === 'active' || event.status === 'pending' || event.status === 'proposed' && isMeetingSlotOpen(state, event.date, event.meeting.slot)));

  return <div data-map-ui="true" className="portfolio-window-layer treasury-window-layer">
    <Frame ref={node => { windowRef.current = node; }} role="dialog" aria-labelledby={titleId} data-testid="ministry-portfolio-window" data-tab={active} data-ministry={ministry}
      onCancel={modal ? event => { event.preventDefault(); event.stopPropagation(); onClose(); } : undefined}
      className="civic portfolio-window treasury-surface treasury-window" onPointerDown={event => event.stopPropagation()} onWheel={event => event.stopPropagation()}>
      <header className="portfolio-header treasury-title" {...dragHandle}>
        <h2 id={titleId}>{icon}{title}</h2>
        <button type="button" className="map-control portfolio-close" aria-label="Cerrar cartera ministerial" onClick={onClose} autoFocus><X size={19} aria-hidden="true" /></button>
      </header>
      <div className="treasury-scroll" ref={scroll} style={tabLayout}>
        {brief && <div className="treasury-brief">
          <section className="treasury-minister" aria-label={office}>
            {minister ? <>
              <PersonalityPortraitButton className="portfolio-portrait portfolio-minister-portrait treasury-portrait" person={minister} state={state} onOpen={onMeet}>
                <ArrowUpRight className="portfolio-portrait-link" size={14} aria-hidden="true" />
              </PersonalityPortraitButton>
              <div className="treasury-minister-info">
                <h3>{office}</h3>
                <strong>{minister.name}</strong>
                <div className="treasury-minister-metrics">
                  <Explain title="Efectividad de gestión" content={<><ul>{management.factors.map(factor =>
                    <li key={factor.label}>{factor.label} · {quantity(factor.value, 2)}</li>)}</ul>
                    <span className="tooltip-copy">Influye en la capacidad de aplicar las medidas del ministerio.</span></>}>
                    Efectividad de gestión <b>{management.effectiveness} %</b>
                  </Explain>
                  <Explain title="Integridad" content={<span className="tooltip-copy">Valor de integridad en la ficha de {minister.name}.</span>}>
                    Integridad <b>{minister.integrity} %</b>
                  </Explain>
                </div>
                <div className="treasury-actions">
                  {isAvailableInterlocutor(state, minister) && <button type="button" className="treasury-action"
                    onClick={() => appointment ? onMeet(minister.id) : onScheduleMeeting(minister.id)}>
                    <CalendarDays size={15} aria-hidden="true" />{appointment ? 'Consultar reunión' : 'Solicitar reunión'}
                  </button>}
                  <button type="button" className="treasury-action treasury-primary" aria-haspopup="dialog" onClick={onAdvice}>
                    <MessageCircle size={15} aria-hidden="true" />Consejo rápido
                  </button>
                </div>
              </div>
            </> : <>
              <VacantPortrait className="portfolio-portrait portfolio-minister-portrait treasury-portrait"
                label={`Buscar titular de ${title.replace('Ministerio de ', '')}`} onSelect={() => onPickCandidate({ portfolioId: ministry })} />
              <div className="treasury-minister-info"><strong>Cartera vacante</strong></div>
            </>}
          </section>
          <section className="treasury-assessment">
            <h3>{minister ? `Valoración ${minister.gender === 'f' ? 'de la ministra' : 'del ministro'}` : `Situación de ${title.replace('Ministerio de ', '')}`}</h3>
            {minister ? <blockquote>«{brief.assessment}»</blockquote> : <p>{brief.assessment}</p>}
          </section>
          {brief.indicators}
        </div>}
        <div className="treasury-tabs-start" ref={tabsStart} />
        <nav className="treasury-tabs" aria-label={`Contenido de ${title.replace('Ministerio de ', '')}`}>
          {tabs.map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={id === active} aria-controls={paneId}
            onClick={() => { if (id !== active) onTab(id); }}><Icon size={24} aria-hidden="true" />{label}</button>)}
        </nav>
        <section className="treasury-pane" id={paneId} aria-label={tabs.find(([id]) => id === active)?.[1]}>
          {children}
          {active === 'resumen' && <MinistryPeople state={state} ministry={ministry} institutionalPosts={institutionalPosts}
            onMeet={onMeet} onPickCandidate={onPickCandidate} />}
        </section>
      </div>
    </Frame>
  </div>;
}
