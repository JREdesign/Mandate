import { useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, BookOpen, CalendarDays, ClipboardList, Globe2, Handshake, HardHat, LockKeyhole, MessageCircle, ScrollText, SlidersHorizontal, UsersRound, Wallet, X, type LucideIcon } from 'lucide-react';
import { isAvailableInterlocutor, isMeetingSlotOpen } from '../game/appointments';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { getMinistryTitle, type MinistryId } from '../game/ministries';
import { COMMON_MINISTRY_TABS, MINISTRY_TAB_LABELS, SPECIALIZED_MINISTRY_TABS } from '../game/ministryCapabilities';
import { ministryManagement } from '../game/policyExecution';
import type { AppointmentTarget, GameState, NewsReference } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { Explain } from './Explain';
import { quantity, usd } from './IndicatorCharts';
import { MinisterAdviceSummary, type MinisterAdviceLead } from './MinisterAdviceWindow';
import { MinistryAccounts, type MinistryAccountOptions } from './MinistryAccounts';
import { MinistryPeople } from './MinistryPeople';
import { useDraggableWindow } from './useDraggableWindow';
import { VacantPortrait } from './VacantPortrait';
import './treasury.css';
import './treasuryCharts.css';

const tabIcons = {
  resumen: BookOpen, legislacion: ScrollText, presupuestos: Wallet, construccion: HardHat,
  financiacion: Wallet, casos: ClipboardList, encarceladas: LockKeyhole,
  diplomacia: Globe2, acuerdos: Handshake, organizaciones: UsersRound,
  'politica-economica': SlidersHorizontal,
};

export const commonMinisterialTabs = COMMON_MINISTRY_TABS.map(tab => [tab, MINISTRY_TAB_LABELS[tab], tabIcons[tab]] as const);

export function ministerialTabs<Id extends keyof typeof SPECIALIZED_MINISTRY_TABS>(id: Id) {
  const tabs: readonly (typeof SPECIALIZED_MINISTRY_TABS[Id][number])[] = SPECIALIZED_MINISTRY_TABS[id];
  return tabs.map(tab => [tab, MINISTRY_TAB_LABELS[tab], tabIcons[tab]] as const);
}

type Props<Tab extends string> = {
  state: GameState;
  ministry: MinistryId;
  icon: ReactNode;
  brief: { assessment: ReactNode; advice?: MinisterAdviceLead };
  institutionalPosts?: Readonly<Record<string, string>>;
  tabs: readonly (readonly [Tab, string, LucideIcon])[];
  active: Tab;
  onTab: (tab: Tab) => void;
  onClose: () => void;
  onMeet: (id: string) => void;
  onScheduleMeeting: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
  onAdvice: () => void;
  accounts?: MinistryAccountOptions;
  treasuryAccounts?: ReactNode;
  onReference?: (reference: NewsReference) => void;
  summary?: { indicators?: ReactNode; areas?: ReactNode; followUp?: ReactNode; related?: ReactNode };
  modal?: boolean;
  children: ReactNode;
};

export function ministerIdentity(state: GameState, ministry: MinistryId) {
  const minister = state.civic.contacts.find(person => person.id === state.civic.cabinet[ministry] && !person.deceased && !person.retiredOn);
  const title = getMinistryTitle(ministry);
  return { minister, title, office: title.replace(/^Ministerio/, minister?.gender === 'f' ? 'Ministra' : 'Ministro') };
}

export function MinisterialWindow<Tab extends string>({ state, ministry, icon, brief, institutionalPosts, tabs, active, onTab,
  onClose, onMeet, onScheduleMeeting, onPickCandidate, onAdvice, modal, accounts, treasuryAccounts, onReference, summary, children }: Props<Tab>) {
  const titleId = useId();
  const paneId = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const content = useRef<HTMLDivElement>(null);
  const tabStart = useRef<HTMLDivElement>(null);
  const positions = useRef<Partial<Record<Tab, number>>>({});
  const previous = useRef(active);
  const lastScroll = useRef(0);
  useLayoutEffect(() => {
    const node = content.current;
    if (!node || previous.current === active) return;
    positions.current[previous.current] = lastScroll.current;
    const offset = tabStart.current ? tabStart.current.getBoundingClientRect().top - node.getBoundingClientRect().top + node.scrollTop : 0;
    node.scrollTop = positions.current[active] ?? Math.min(lastScroll.current, offset);
    lastScroll.current = node.scrollTop;
    previous.current = active;
  }, [active, content]);
  const Frame = modal ? 'dialog' : 'section';
  useLayoutEffect(() => {
    const node = windowRef.current;
    if (!(node instanceof HTMLDialogElement)) return;
    node.showModal();
    return () => node.close();
  }, [modal, windowRef]);
  const { minister, title, office } = ministerIdentity(state, ministry);
  const management = ministryManagement(state.civic, ministry);
  const columns = Math.min(4, Math.max(1, tabs.length));
  const tabLayout = { '--ministerial-tab-columns': columns,
    '--ministerial-tab-rows': Math.max(1, Math.ceil(tabs.length / columns)) } as CSSProperties;
  const appointment = minister && state.agenda.find(event => event.meeting?.personId === minister.id
    && (event.status === 'active' || event.status === 'pending' || event.status === 'proposed' && isMeetingSlotOpen(state, event.date, event.meeting.slot)));
  const canMeet = minister && isAvailableInterlocutor(state, minister);

  return <div data-map-ui="true" className="portfolio-window-layer treasury-window-layer">
    <Frame ref={node => { windowRef.current = node; }} role="dialog" aria-labelledby={titleId} data-testid="ministry-portfolio-window" data-tab={active} data-ministry={ministry}
      onCancel={modal ? event => { event.preventDefault(); event.stopPropagation(); onClose(); } : undefined}
      className="civic portfolio-window treasury-surface treasury-window" onPointerDown={event => event.stopPropagation()} onWheel={event => event.stopPropagation()}>
      <header className="portfolio-header treasury-title" {...dragHandle}>
        <h2 id={titleId}>{icon}{title}</h2>
        <button type="button" className="map-control portfolio-close" aria-label="Cerrar cartera ministerial" onClick={onClose} autoFocus><X size={19} aria-hidden="true" /></button>
      </header>
      <div className="treasury-scroll" ref={content} style={tabLayout} onScroll={event => { lastScroll.current = event.currentTarget.scrollTop; }}>
        <div className="treasury-brief">
          <section className="treasury-minister" aria-label={office}>
            {minister ? <>
              <PersonalityPortraitButton className="portfolio-portrait portfolio-minister-portrait treasury-portrait" person={minister} state={state} onOpen={onMeet}>
                <ArrowUpRight className="portfolio-portrait-link" size={14} aria-hidden="true" />
              </PersonalityPortraitButton>
              <div className="treasury-minister-info">
                <h3>{office}</h3>
                <strong>{minister.name}</strong>
                <div className="treasury-minister-metrics">
                  <Explain title="Efectividad de gestión" content={<>
                    <span className="tooltip-copy">La capacidad de gestión mide la facilidad con que el Ministerio lleva a la práctica sus decisiones. Su puntuación, entre 50 y 100, combina una capacidad administrativa básica con la competencia, la integridad y la capacidad de interlocución de su titular.</span>
                    <ul>{management.factors.map(factor =>
                      <li key={factor.label}>{factor.label} · {quantity(factor.value, 2)} puntos</li>)}</ul>
                  </>}>
                    Efectividad de gestión <b>{management.effectiveness} %</b>
                  </Explain>
                  <Explain title="Integridad" content={<span className="tooltip-copy">La integridad indica la resistencia personal de {minister.name} ante la corrupción. En su ficha puede consultar los demás rasgos disponibles.</span>}>
                    Integridad <b>{minister.integrity} %</b>
                  </Explain>
                </div>
                {(canMeet || active !== 'resumen') && <div className="treasury-actions">
                  {canMeet && <button type="button" className="treasury-action"
                    onClick={() => appointment ? onMeet(minister.id) : onScheduleMeeting(minister.id)}>
                    <CalendarDays size={15} aria-hidden="true" />{appointment ? 'Consultar reunión' : 'Solicitar reunión'}
                  </button>}
                  {active !== 'resumen' && <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={onAdvice}>
                    <MessageCircle size={15} aria-hidden="true" />Consejo rápido
                  </button>}
                </div>}
              </div>
            </> : <>
              <VacantPortrait className="portfolio-portrait portfolio-minister-portrait treasury-portrait"
                label={`Buscar titular para el ${title}`} onSelect={() => onPickCandidate({ portfolioId: ministry })} />
              <div className="treasury-minister-info"><strong>Sin titular</strong></div>
            </>}
          </section>
          <section className="treasury-assessment">
            <h3>Valoración del Ministerio</h3>
            <p>{brief.assessment}</p>
          </section>
          {active === 'resumen' && <MinisterAdviceSummary lead={brief.advice} assessment={brief.assessment} onOpen={onAdvice} />}
        </div>
        <div className="treasury-tabs-start" ref={tabStart} />
        <nav className="treasury-tabs" aria-label={`Contenido del ${title}`}>
          {tabs.map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={id === active} aria-controls={paneId}
            onClick={() => { if (id !== active) onTab(id); }}><Icon size={24} aria-hidden="true" />{label}</button>)}
        </nav>
        <section className="treasury-pane" id={paneId} aria-label={tabs.find(([id]) => id === active)?.[1]}>
          {(active === 'resumen' || ministry === 'hacienda' && treasuryAccounts) &&
            <div className="ministerial-summary" hidden={active !== 'resumen'}>
              {ministry === 'hacienda' ? treasuryAccounts ?? <p className="treasury-quiet">Las cuentas generales del Estado aún no están disponibles.</p>
                : <MinistryAccounts state={state} ministry={ministry} options={accounts}
                  openTreasury={state.finance && onReference && (() => onReference({ kind: 'treasury-spending', id: ministry }))} />}
              {summary?.indicators}
              {summary?.areas}
              {summary?.followUp}
              {institutionalPosts && <MinistryPeople state={state} institutionalPosts={institutionalPosts} onMeet={onMeet} />}
              {summary?.related}
            </div>}
          {active === 'presupuestos' && accounts?.plan && <section aria-label="Situación presupuestaria" className="treasury-assessment">
            <h3>Situación presupuestaria</h3>
            <p className="treasury-quiet"><Explain title="Dotación ordinaria prevista" content={<span className="tooltip-copy">
              Previsión de doce meses con las asignaciones, los costes y las obligaciones vigentes. Los pagos dependen de la ejecución efectiva y de los fondos disponibles en Hacienda.
            </span>}><strong>{usd(accounts.plan.monthly * 12)} al año</strong> de dotación ordinaria</Explain>.</p>
            {!canTakeDirectExecutiveDecision(state) && <small className="treasury-quiet">El Gobierno en ejercicio puede modificar las partidas que admiten ajustes.</small>}
          </section>}
          {children}
        </section>
      </div>
    </Frame>
  </div>;
}
