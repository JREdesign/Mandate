import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, CalendarDays, Landmark, MessageCircle, X } from 'lucide-react';
import { isAvailableInterlocutor, isMeetingSlotOpen } from '../game/appointments';
import { formatCalendarDateShort } from '../game/calendar';
import { LAW_BY_ID } from '../game/civicData';
import type { Request } from '../game/finance/debt';
import { treasuryLaws, treasuryOverview } from '../game/finance/treasury';
import { getMinistryTitle, type MinistryId } from '../game/ministries';
import { ministryActivity } from '../game/ministryData';
import { lawTitle } from '../game/policies';
import { ministryManagement } from '../game/policyExecution';
import type { AppointmentTarget, GameState } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import { ContactPortrait } from './ContactPortrait';
import { DebtPanel } from './DebtPanel';
import type { BusinessNavigation } from './EnterprisePanels';
import { Explain } from './Explain';
import { FinanceLegislation } from './FinanceLegislation';
import { quantity } from './IndicatorCharts';
import { PublicFinance, type FinanceUpdate } from './PublicFinance';
import { TreasuryAttention, TreasuryBudget, TreasuryIndicators, treasuryAssessment } from './TreasuryOverview';
import { useDraggableWindow } from './useDraggableWindow';
import { VacantPortrait } from './VacantPortrait';
import './treasury.css';

const tabs = [
  ['resumen', 'Resumen'], ['legislacion', 'Legislación'], ['financiacion', 'Financiación'],
] as const;
type Tab = (typeof tabs)[number][0];
type View =
  | { tab: 'resumen'; jump?: 'attention' }
  | { tab: 'legislacion'; lawId?: string }
  | { tab: 'financiacion'; jump?: 'operations' | 'maturities' | 'spending'; request?: Request; ministry?: MinistryId };

interface Props extends LegislationActions {
  focusLawId?: string;
  onFinanceAction?: FinanceUpdate;
  onScheduleMeeting: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
  onClose: () => void;
  businessNavigation?: BusinessNavigation;
}

function ReportDisclosure({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <details className="treasury-detail" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{title}</summary>{open && <div>{children}</div>}
  </details>;
}

function TreasuryHistory({ state, onLaw }: { state: GameState; onLaw: (id: string) => void }) {
  const lawIds = new Set(treasuryLaws.map(law => law.id));
  const laws = state.civic.history.filter(entry => lawIds.has(entry.lawId) || LAW_BY_ID[entry.lawId]?.ministry === 'hacienda');
  const activity = ministryActivity(state.newsFeed, { ministryId: 'hacienda' });
  const rows = [
    ...laws.map(entry => ({ id: entry.id, date: entry.date, title: lawTitle(entry), status: entry.status, lawId: lawIds.has(entry.lawId) ? entry.lawId : undefined })),
    ...activity.map(({ event }) => ({ id: event.id, date: event.date, title: event.headline, status: 'Operación', lawId: undefined })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return rows.length ? <ul className="treasury-history">
    {rows.map(({ id, lawId, title, status, date }) => <li key={id}>
      {lawId ? <button type="button" className="treasury-link" onClick={() => onLaw(lawId)}>{title}</button> : <strong>{title}</strong>}
      <small>{status} · {formatCalendarDateShort(date)}</small>
    </li>)}
  </ul> : <p>Aún no hay registros.</p>;
}

export function TreasuryWindow({ focusLawId, onFinanceAction, onScheduleMeeting, onPickCandidate, onClose, businessNavigation, ...actions }: Props) {
  const { state, onMeet } = actions;
  const titleId = useId();
  const paneId = useId();
  const attentionId = useId();
  const spendingId = useId();
  const operationsId = useId();
  const maturitiesId = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const scroll = useRef<HTMLDivElement>(null);
  const tabsStart = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(() => focusLawId && treasuryLaws.some(law => law.id === focusLawId)
    ? { tab: 'legislacion', lawId: focusLawId } : { tab: 'resumen' });
  const [spendingOpen, setSpendingOpen] = useState(false);
  const { finance, currentDate, civic, constitution, politics, territorialEconomy, nations, construction, enterprises, exchange } = state;
  const overview = useMemo(() => treasuryOverview(state),
    [finance, currentDate, civic, constitution, politics, territorialEconomy, nations, construction, enterprises, exchange, state.phase, state.playerNationId]);
  const minister = civic.contacts.find(person => person.id === civic.cabinet.hacienda);
  const management = ministryManagement(civic, 'hacienda');
  const hasMeeting = minister && state.agenda.some(event => event.meeting?.personId === minister.id &&
    (event.status === 'active' || event.status === 'pending' || event.status === 'proposed' && isMeetingSlotOpen(state, event.date, event.meeting.slot)));

  useEffect(() => {
    if (view.tab === 'legislacion' || !view.jump) return;
    const destinations = { attention: attentionId, operations: operationsId, maturities: maturitiesId, spending: spendingId };
    const target = document.getElementById(destinations[view.jump]);
    target?.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  }, [view, attentionId, operationsId, maturitiesId, spendingId]);

  function showTab(next: View) {
    if (scroll.current && tabsStart.current && scroll.current.scrollTop > tabsStart.current.offsetTop) {
      scroll.current.scrollTop = tabsStart.current.offsetTop;
    }
    setSpendingOpen(next.tab === 'financiacion' && next.jump === 'spending');
    setView(next);
  }

  return <div data-map-ui="true" className="portfolio-window-layer treasury-window-layer">
    <section ref={windowRef} role="dialog" aria-labelledby={titleId} data-testid="ministry-portfolio-window"
      className="civic portfolio-window treasury-window" onPointerDown={event => event.stopPropagation()} onWheel={event => event.stopPropagation()}>
      <header className="portfolio-header treasury-title" {...dragHandle}>
        <h2 id={titleId}><Landmark size={26} aria-hidden="true" />{getMinistryTitle('hacienda')}</h2>
        <button type="button" className="map-control portfolio-close" aria-label="Cerrar cartera ministerial" onClick={onClose} autoFocus><X size={19} aria-hidden="true" /></button>
      </header>
      <div className="treasury-scroll" ref={scroll}>
        <div className="treasury-brief">
          <section className="treasury-minister" aria-label="Titular de Hacienda">
            {minister ? <>
              <button type="button" className="portfolio-portrait portfolio-minister-portrait treasury-portrait"
                aria-label={`Ver ficha de ${minister.name}`} onClick={() => onMeet(minister.id)}>
                <ContactPortrait person={minister} state={state} /><ArrowUpRight className="portfolio-portrait-link" size={14} aria-hidden="true" />
              </button>
              <div className="treasury-minister-info">
                <h3>{minister.gender === 'f' ? 'Ministra de Hacienda' : 'Ministro de Hacienda'}</h3>
                <strong>{minister.name}</strong>
                <div className="treasury-minister-metrics">
                  <Explain title="Efectividad de gestión" content={<><ul>{management.factors.map(factor =>
                    <li key={factor.label}>{factor.label} · {quantity(factor.value, 2)}</li>)}</ul>
                    <span className="tooltip-copy">Influye en la capacidad de aplicar las medidas del ministerio.</span></>}>
                    Efectividad de gestión <b>{management.effectiveness} %</b>
                  </Explain>
                  <span>Integridad <b>{minister.integrity} %</b></span>
                </div>
                <div className="treasury-actions">
                  {isAvailableInterlocutor(state, minister) && <button type="button" className="treasury-action"
                    onClick={() => hasMeeting ? onMeet(minister.id) : onScheduleMeeting(minister.id)}>
                    <CalendarDays size={15} aria-hidden="true" />{hasMeeting ? 'Consultar reunión' : 'Solicitar reunión'}
                  </button>}
                  <button type="button" className="treasury-action" onClick={() => showTab({ tab: 'resumen', jump: 'attention' })}>
                    <MessageCircle size={15} aria-hidden="true" />Consejo rápido
                  </button>
                </div>
              </div>
            </> : <>
              <VacantPortrait className="portfolio-portrait portfolio-minister-portrait treasury-portrait" label="Buscar titular de Hacienda"
                onSelect={() => onPickCandidate({ portfolioId: 'hacienda' })} />
              <div className="treasury-minister-info"><strong>Cartera vacante</strong></div>
            </>}
          </section>
          <section className="treasury-assessment">
            <h3>{minister ? `Valoración ${minister.gender === 'f' ? 'de la ministra' : 'del ministro'}` : 'Situación de Hacienda'}</h3>
            {minister ? <blockquote>«{treasuryAssessment(overview)}»</blockquote> : <p>{treasuryAssessment(overview)}</p>}
          </section>
          <TreasuryIndicators overview={overview} date={currentDate} />
        </div>
        <div className="treasury-tabs-start" ref={tabsStart} />
        <nav className="treasury-tabs" aria-label="Contenido de Hacienda">
          {tabs.map(([id, label]) => <button key={id} type="button" aria-pressed={id === view.tab} aria-controls={paneId}
            onClick={() => { if (id !== view.tab) showTab({ tab: id }); }}>{label}</button>)}
        </nav>
        <section className="treasury-pane" id={paneId} aria-label={tabs.find(([id]) => id === view.tab)?.[1]}>
          {view.tab === 'resumen' && <>
            <TreasuryBudget overview={overview} date={currentDate} />
            <section className="treasury-attention" aria-labelledby={attentionId}>
              <h3 id={attentionId} tabIndex={-1}>Asuntos que requieren tu atención</h3>
              <TreasuryAttention overview={overview} onDebt={request => showTab({ tab: 'financiacion', jump: request ? 'operations' : 'maturities', request })}
                onSpending={ministry => showTab({ tab: 'financiacion', jump: 'spending', ministry })} />
            </section>
            <div className="treasury-reports">
              <ReportDisclosure title="Cuentas, previsión y libro de Hacienda"><PublicFinance state={state} tab="resumen" /></ReportDisclosure>
              <ReportDisclosure title="Desglose y evolución de los ingresos"><PublicFinance state={state} tab="ingresos" /></ReportDisclosure>
              <ReportDisclosure title="Historial de Hacienda"><TreasuryHistory state={state} onLaw={lawId => showTab({ tab: 'legislacion', lawId })} /></ReportDisclosure>
            </div>
          </>}
          {view.tab === 'legislacion' && <FinanceLegislation key={view.lawId ?? 'catalogue'} {...actions} focusLawId={view.lawId} businessNavigation={businessNavigation} />}
          {view.tab === 'financiacion' && <div className="treasury-funding">
            <details className="treasury-detail" open={spendingOpen} onToggle={event => setSpendingOpen(event.currentTarget.open)}>
              <summary id={spendingId}>Gasto y financiación de los ministerios</summary>
              {spendingOpen && <div><PublicFinance state={state} tab="gastos" initialMinistry={view.ministry} update={onFinanceAction} /></div>}
            </details>
            <DebtPanel state={state} meet={onMeet} update={onFinanceAction} initialRequest={view.request} operationsId={operationsId} maturitiesId={maturitiesId} />
          </div>}
        </section>
      </div>
    </section>
  </div>;
}
