import { useState, type ReactNode } from 'react';
import { BadgePercent, BookOpen, CalendarDays, CalendarPlus, Landmark, Settings2, ShieldCheck, TriangleAlert, type LucideIcon } from 'lucide-react';
import { isAvailableInterlocutor, isMeetingSlotOpen } from '../game/appointments';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { fiscalMonthLabel } from '../game/finance/history';
import { creditorIds, creditors, representative, type Creditor } from '../game/finance/credit';
import { principal } from '../game/finance/ledger';
import { debtCalendar, interestDue } from '../game/finance/maturities';
import { relationshipExplanation } from '../game/opinions';
import type { GameState } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { annualRate, debtDate, signedNumber } from './DebtFacts';
import { Explain } from './Explain';
import { RelationshipValue } from './RelationshipValue';
import { quantity } from './IndicatorCharts';
import type { FinanceUpdate } from './PublicFinance';
import { AutomaticCreditWindow, CreditorLoans, DebtCalendarWindow } from './TreasuryDebtDialogs';
import { TreasuryDebtLedger } from './TreasuryDebtLedger';
import { exactUsd } from './treasuryFigures';
import './treasuryDebt.css';

type OpenWindow = { kind: 'calendar' | 'configuration' } | { kind: 'loans'; creditor: Creditor; debtId?: string };

function FinanceIndicator({ icon: Icon, label, value, unit, note, detail, tone }: {
  icon: LucideIcon; label: string; value: string; unit?: string; note?: string; detail: ReactNode; tone?: 'problem' | 'risk' | 'opportunity';
}) {
  return <li>
    <Icon size={22} aria-hidden="true" />
    <span>{label}</span>
    <Explain title={label} content={detail}><strong className="treasury-indicator-value" data-tone={tone}>{value}
      {unit && <span className="debt-unit">{unit}</span>}
    </strong></Explain>
    {note && <small>{note}</small>}
  </li>;
}

function FinancingSummary({ state }: { state: GameState }) {
  const { current, debts, confidence, creditAssessment, monthly } = state.finance!;
  const average = current.debt > 0 ? interestDue(debts) * 1200 / current.debt : undefined;
  const next = debtCalendar(debts, state.currentDate, 0, 1)[0];
  const late = current.arrears + current.overdue;
  const matchingAssessment = creditAssessment?.value === confidence ? creditAssessment : undefined;
  return <ul className="treasury-indicators financing-indicators" data-arrears={late > 0} aria-label="Situación de la deuda pública">
    <FinanceIndicator icon={Landmark} label="Deuda pendiente" value={quantity(current.debt * 1000)} unit="M USD" detail={<span className="tooltip-copy">
      {exactUsd(current.debt)} al {debtDate(state.currentDate)}. Dinero que el Estado aún debe devolver por todos sus préstamos. Los intereses se contabilizan aparte.
    </span>} />
    <FinanceIndicator icon={BadgePercent} label="Interés medio" value={average === undefined ? '—' : annualRate(average)} detail={<span className="tooltip-copy">
      {average === undefined ? 'No hay préstamos pendientes de devolución que permitan calcular el interés medio.'
        : `Media de los tipos anuales, dando más peso a los préstamos por los que aún se debe más dinero. Actualmente se generarían ${exactUsd(interestDue(debts))} de intereses cada mes.`}
    </span>} />
    <FinanceIndicator icon={ShieldCheck} label="Confianza de los prestamistas" value={`${quantity(confidence, 2)} / 100`}
      detail={matchingAssessment ? <>
        <span className="tooltip-copy">Valoración de {fiscalMonthLabel(matchingAssessment.date).toLowerCase()}. Las condiciones actuales del país apuntaban a una confianza de {quantity(matchingAssessment.target, 2)} sobre 100.</span>
        <span className="treasury-tooltip-row">Base <b>{matchingAssessment.base}</b></span>
        {matchingAssessment.factors.filter(factor => factor.value !== 0).map(factor => <span className="treasury-tooltip-row" key={factor.label}>
          {factor.label}<b>{signedNumber(factor.value)}</b>
        </span>)}
        <span className="tooltip-copy">La confianza se ajusta gradualmente: el cálculo conserva un {quantity((1 - matchingAssessment.targetWeight) * 100, 0)} % de su valor anterior ({quantity(matchingAssessment.previous, 2)}) y un {quantity(matchingAssessment.targetWeight * 100, 0)} % de la nueva valoración.</span>
      </> : <span className="tooltip-copy">{monthly.length ? 'Última valoración disponible.' : 'Confianza al comienzo de la campaña.'} Cada mes se ajusta según el crecimiento económico, la estabilidad, la deuda, las cuentas públicas y los impagos.</span>} />
    <FinanceIndicator icon={CalendarDays} label="Próximo pago de deuda" value={next ? quantity(next.total * 1000) : '—'} unit={next && 'M USD'} note={next && debtDate(next.date)}
      detail={<span className="tooltip-copy">{next ? `${debtDate(next.date)}. ${exactUsd(next.principal)} de principal que vence y ${exactUsd(next.interest)} de intereses al saldo actual. Los atrasos anteriores se consultan aparte.`
        : 'No hay un pago ordinario previsto para el próximo final de mes.'}</span>} />
    {late > 0 && <FinanceIndicator icon={TriangleAlert} label="Pagos atrasados" value={quantity(late * 1000)} unit="M USD" tone="problem" detail={<>
      <span className="tooltip-copy">Pagos cuyo plazo ya ha vencido al {debtDate(state.currentDate)}.</span>
      <span className="treasury-tooltip-row">Gastos e intereses impagados <b>{exactUsd(current.arrears)}</b></span>
      <span className="treasury-tooltip-row">Principal vencido <b>{exactUsd(current.overdue)}</b></span>
    </>} />}
  </ul>;
}

function CreditorCard({ state, creditor, id, meet, schedule, onLoans }: {
  state: GameState; creditor: Creditor; id: string; meet: (id: string) => void; schedule: (id: string) => void; onLoans: () => void;
}) {
  const { name, type } = creditors[creditor];
  const actor = representative(state, creditor);
  const opinion = actor && actor.id !== state.constitution.playerPersonId ? relationshipExplanation(state, actor) : undefined;
  const amount = principal(state.finance!.debts.filter(debt => debt.creditor === creditor));
  const hasMeeting = actor && state.agenda.some(event => event.meeting?.personId === actor.id &&
    (event.status === 'active' || event.status === 'pending' || event.status === 'proposed' && isMeetingSlotOpen(state, event.date, event.meeting.slot)));
  const role = actor?.role.startsWith(`${name} · `) ? actor.role.slice(name.length + 3) : 'Representante de la entidad';
  return <article className="creditor-card" id={id} tabIndex={-1} aria-label={name}>
    <div className="creditor-person">
      {actor ? <PersonalityPortraitButton className="creditor-portrait" person={actor} state={state} onOpen={meet} />
        : <span className="creditor-portrait creditor-vacancy"><Landmark size={26} aria-hidden="true" /></span>}
      <div>
        <h4>{name}</h4>
        {actor ? <><strong className="creditor-name">{actor.name}</strong>
          <p>{role}</p></> : <p>Sin representante designado</p>}
      </div>
      <div className="creditor-figures">
        <div><small>Deuda pendiente</small><Explain title="Deuda con esta entidad" content={<span className="tooltip-copy">
          {exactUsd(amount)} de principal al {debtDate(state.currentDate)}. {type}.
        </span>}><strong>{quantity(amount * 1000)} <span className="debt-unit">M USD</span></strong></Explain></div>
        {opinion && <div><small>Relación con la entidad</small><strong><RelationshipValue opinion={opinion} title={`Relación con ${name}`} /></strong></div>}
      </div>
    </div>
    <div className="treasury-actions">
      <button type="button" className="treasury-action" aria-label={`Préstamos de ${name}`} aria-haspopup="dialog" onClick={onLoans}>
        <BookOpen size={16} aria-hidden="true" />Préstamos
      </button>
      {isAvailableInterlocutor(state, actor) && <button type="button" className="treasury-action creditor-meeting" onClick={() => hasMeeting ? meet(actor.id) : schedule(actor.id)}>
        <CalendarPlus size={16} aria-hidden="true" />{hasMeeting ? 'Consultar reunión' : 'Solicitar reunión'}
      </button>}
    </div>
  </article>;
}

export function DebtPanel({ state, update, meet, schedule, anchor, initialDialog }: {
  state: GameState; update?: FinanceUpdate; meet: (id: string) => void; schedule: (id: string) => void; anchor: string;
  initialDialog?: 'calendar' | 'configuration';
}) {
  const [dialog, setDialog] = useState<OpenWindow | undefined>(() => initialDialog ? { kind: initialDialog } : undefined);
  const close = () => setDialog(undefined);
  const finance = state.finance!;
  return <div className="treasury-financing">
    <FinancingSummary state={state} />
    <TreasuryDebtLedger finance={finance} onLoan={(creditor, debtId) => setDialog({ kind: 'loans', creditor, debtId })} />
    <section className="treasury-creditors" aria-labelledby={anchor}>
      <div className="treasury-section-head">
        <h3 id={anchor} tabIndex={-1}>Acreedores del Estado</h3>
        <div className="treasury-actions">
          <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={() => setDialog({ kind: 'calendar' })}>
            <CalendarDays size={16} aria-hidden="true" />Calendario de pagos
          </button>
          <Explain title="Financiación automática" focusable={false} content={<span className="tooltip-copy">
            {finance.automatic ? `El Tesoro puede pedir hasta el ${quantity(finance.limit, 2)} % del PIB anual de referencia cada mes.` : 'El Tesoro tiene desactivada la financiación automática.'} Puedes consultar o ajustar este límite.
          </span>}><button type="button" className="treasury-action" aria-label="Configurar financiación automática" aria-haspopup="dialog"
            onClick={() => setDialog({ kind: 'configuration' })}><Settings2 size={17} aria-hidden="true" /></button></Explain>
        </div>
      </div>
      <p className="treasury-caption">{canTakeDirectExecutiveDecision(state)
        ? 'Para negociar un préstamo o devolver deuda antes de su vencimiento, solicita una reunión con la entidad. Las condiciones se revisan en la cita.'
        : 'Puedes consultar préstamos y vencimientos. Las operaciones de deuda requieren autorización de quien ejerce el mando del Gobierno.'}</p>
      <div className="creditor-grid">{creditorIds.map(creditor => <CreditorCard key={creditor} creditor={creditor} state={state}
        id={`${anchor}-${creditor}`} meet={meet} schedule={schedule} onLoans={() => setDialog({ kind: 'loans', creditor })} />)}</div>
    </section>
    {dialog?.kind === 'loans' && <CreditorLoans state={state} creditor={dialog.creditor} focusDebtId={dialog.debtId} onClose={close} />}
    {dialog?.kind === 'calendar' && <DebtCalendarWindow state={state} debts={finance.debts} onClose={close} />}
    {dialog?.kind === 'configuration' && <AutomaticCreditWindow state={state} update={update} onClose={close} />}
  </div>;
}
