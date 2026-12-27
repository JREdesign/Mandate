import { useState } from 'react';
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, History, Settings2 } from 'lucide-react';
import { addMonths } from '../game/calendar';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { creditors, type Creditor } from '../game/finance/credit';
import { configureCredit } from '../game/finance/debt';
import { byDue, debtCalendar, nextMaturity, openObligation } from '../game/finance/maturities';
import type { Debt } from '../game/finance/types';
import type { GameState } from '../game/types';
import { annualRate, debtDate, DebtMoney, debtTitle, DebtValue } from './DebtFacts';
import { Explain } from './Explain';
import { quantity, usd } from './IndicatorCharts';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';
import { exactUsd } from './treasuryFigures';
import './treasuryDebt.css';

function LoanCard({ debt, state, onPayments, onCalendar }: {
  debt: Debt; state: GameState; onPayments: () => void; onCalendar: () => void;
}) {
  const repaid = debt.initial - debt.principal;
  const share = debt.initial > 0 ? repaid / debt.initial * 100 : 0;
  const next = debtCalendar([debt], state.currentDate, 0, 1)[0];
  const maturity = debt.principal > 0 ? nextMaturity(debt) : undefined;
  const status = debt.status === 'vencida' ? 'Con atrasos' : debt.status === 'liquidada' ? 'Liquidado' : 'En vigor';
  return <article className="treasury-loan">
    <header className="treasury-section-head">
      <div><h3>{debtTitle(debt)}</h3><time dateTime={debt.start}>Desde el {debtDate(debt.start)}</time></div>
      <span className="debt-loan-status" data-tone={debt.status === 'vencida' ? 'problem' : debt.status === 'liquidada' ? 'opportunity' : undefined}>{status}</span>
    </header>
    <dl className="debt-loan-values">
      <DebtMoney label="Importe inicial" amount={debt.initial} description={`Importe original del préstamo, formalizado el ${debtDate(debt.start)}.`} />
      <DebtMoney label="Pendiente de devolver" amount={debt.principal} description={`Importe aún por devolver, sin contar intereses. Ya se han devuelto ${exactUsd(repaid)} a esta entidad.`} />
      <DebtValue label="Tipo de interés" detail="Interés anual fijo acordado en el contrato. Cada mes se aplica una doceava parte de ese tipo al importe pendiente de devolución.">{annualRate(debt.rate)}</DebtValue>
      <DebtValue label="Próximo pago" detail={next ? `Según las condiciones actuales, habrá que abonar ${exactUsd(next.interest)} de intereses y devolver ${exactUsd(next.principal)} al final de mes. Los pagos atrasados siguen pendientes.`
        : debt.unpaid > 0 ? 'Todavía quedan intereses atrasados por pagar.' : 'Este préstamo no tiene más pagos ordinarios pendientes.'}>
        {next ? debtDate(next.date) : debt.unpaid > 0 ? 'Atrasado' : '—'}
      </DebtValue>
      <DebtValue label="Fin del contrato" detail={maturity && maturity !== debt.due ? `La primera devolución pendiente vence el ${debtDate(maturity)}.`
        : 'Fecha en que vence la última devolución prevista por el contrato.'}>{debtDate(debt.due)}</DebtValue>
      {debt.unpaid > 0 && <DebtMoney label="Intereses pendientes" amount={debt.unpaid} description="Intereses de cierres anteriores que siguen pendientes de pago." />}
    </dl>
    <div className="debt-repaid"><Explain title="Principal devuelto" content={<span className="tooltip-copy">{exactUsd(repaid)} devueltos de los {exactUsd(debt.initial)} iniciales.</span>}>
      <span>{quantity(share, 1)} % devuelto</span>
    </Explain><progress max={100} value={share} aria-label="Proporción del principal devuelto" /></div>
    <div className="treasury-actions">
      <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={onPayments}><History size={15} aria-hidden="true" />Historial de pagos</button>
      {openObligation(debt) && <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={onCalendar}><CalendarDays size={15} aria-hidden="true" />Calendario</button>}
    </div>
  </article>;
}

const pageSize = 6;
export function CreditorLoans({ state, creditor, focusDebtId, onClose }: { state: GameState; creditor: Creditor; focusDebtId?: string; onClose: () => void }) {
  const [closed, setClosed] = useState(false);
  const [page, setPage] = useState(0);
  const [isolated, setIsolated] = useState(!!focusDebtId);
  const [detail, setDetail] = useState<{ kind: 'calendar' | 'history'; debtId: string }>();
  const all = state.finance!.debts.filter(debt => debt.creditor === creditor);
  const exact = isolated ? all.find(debt => debt.id === focusDebtId) : undefined;
  const matching = exact ? [exact] : all.filter(debt => openObligation(debt) !== closed);
  const debts = matching.sort(closed ? (a, b) => (b.history.at(-1)?.date ?? b.start).localeCompare(a.history.at(-1)?.date ?? a.start) : byDue);
  const pageCount = Math.max(1, Math.ceil(debts.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const selected = all.find(debt => debt.id === detail?.debtId);
  return <>
    <TreasuryDialog title="Préstamos de la entidad" subtitle={creditors[creditor].name} icon={BookOpen} onClose={onClose} closeLabel="Cerrar préstamos">
      <div className="treasury-loans">
        {exact && <button className="treasury-link" type="button" onClick={() => { setClosed(!openObligation(exact)); setIsolated(false); }}>
          Ver todos los préstamos de la entidad
        </button>}
        {!exact && all.some(debt => !openObligation(debt)) && <div className="treasury-periods" role="group" aria-label="Estado de los préstamos">
          {[[false, 'Pendientes'], [true, 'Liquidados']].map(([value, name]) => <button key={String(value)} type="button" className="treasury-action"
            aria-pressed={closed === value} onClick={() => { setClosed(Boolean(value)); setPage(0); }}>{name}</button>)}
        </div>}
        {!debts.length && <p className="treasury-quiet">{closed ? 'No constan préstamos liquidados.' : 'Esta entidad no tiene préstamos pendientes con el Estado.'}</p>}
        {debts.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(debt => <LoanCard key={debt.id} state={state} debt={debt}
          onCalendar={() => setDetail({ kind: 'calendar', debtId: debt.id })} onPayments={() => setDetail({ kind: 'history', debtId: debt.id })} />)}
        {pageCount > 1 && <DebtPaging previous={currentPage > 0 ? () => setPage(currentPage - 1) : undefined}
          next={currentPage + 1 < pageCount ? () => setPage(currentPage + 1) : undefined} label={`${currentPage + 1} de ${pageCount}`} />}
      </div>
    </TreasuryDialog>
    {selected && detail?.kind === 'calendar' && <DebtCalendarWindow state={state} debts={[selected]} subtitle={creditors[creditor].name} onClose={() => setDetail(undefined)} />}
    {selected && detail?.kind === 'history' && <DebtPaymentHistory debt={selected} onClose={() => setDetail(undefined)} />}
  </>;
}

function DebtPaging({ previous, next, label }: { previous?: () => void; next?: () => void; label: string }) {
  return <div className="debt-paging">
    <button className="treasury-action" type="button" disabled={!previous} onClick={previous}><ChevronLeft size={16} aria-hidden="true" />Anterior</button>
    <span>{label}</span>
    <button className="treasury-action" type="button" disabled={!next} onClick={next}>Siguiente<ChevronRight size={16} aria-hidden="true" /></button>
  </div>;
}

export function DebtCalendarWindow({ state, debts, subtitle, onClose }: { state: GameState; debts: Debt[]; subtitle?: string; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const payments = debtCalendar(debts, state.currentDate, page * 12);
  const nextPageStart = addMonths(state.currentDate.slice(0, 7) + '-01', (page + 1) * 12 + 1);
  const hasNext = debts.some(debt => debt.principal > 0 && debt.due >= nextPageStart);
  return <TreasuryDialog title="Calendario de pagos" icon={CalendarDays} closeLabel="Cerrar calendario de deuda" onClose={onClose} subtitle={subtitle}>
    <p className="treasury-quiet">Cuotas e intereses que el Estado deberá pagar al final de cada mes si se mantienen las condiciones actuales.</p>
    {payments.length ? <ul className="debt-payment-list">{payments.map(payment => <li key={payment.date}>
      <time dateTime={payment.date}>{debtDate(payment.date)}</time>
      <Explain title="Pago previsto" content={<>
        <span className="treasury-tooltip-row">Principal que vence <b>{exactUsd(payment.principal)}</b></span>
        <span className="treasury-tooltip-row">Intereses del mes <b>{exactUsd(payment.interest)}</b></span>
        <span className="tooltip-copy">Supone que los pagos previos se atienden. Los atrasos anteriores se consultan aparte.</span>
      </>}>
        <strong>{usd(payment.total)}</strong>
      </Explain>
      <span>Principal {usd(payment.principal)}</span><span>Intereses {usd(payment.interest)}</span>
    </li>)}</ul> : <p className="debt-empty">Sin pagos ordinarios previstos en este periodo.</p>}
    {(page > 0 || hasNext) && <DebtPaging previous={page > 0 ? () => setPage(page - 1) : undefined}
      next={hasNext ? () => setPage(page + 1) : undefined} label={`${debtDate(addMonths(nextPageStart, -12))} a ${debtDate(addMonths(nextPageStart, -1))}`} />}
  </TreasuryDialog>;
}

function DebtPaymentHistory({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  return <TreasuryDialog title="Historial de pagos" subtitle={`${debtTitle(debt)} · ${debtDate(debt.start)}`} icon={History}
    closeLabel="Cerrar historial de pagos" onClose={onClose}>
    <dl className="debt-payment-totals">
      <DebtMoney label="Principal devuelto" amount={debt.initial - debt.principal} description="Parte del importe original del préstamo que el Estado ya ha devuelto." />
      <DebtMoney label="Intereses pagados" amount={debt.paidInterest} description="Intereses abonados desde que se formalizó el préstamo." />
    </dl>
    {debt.history.length ? <ul className="debt-payment-list">{debt.history.slice().reverse().map((payment, index) => <li key={`${payment.date}-${index}`}>
      <time dateTime={payment.date}>{debtDate(payment.date)}</time>
      <Explain title="Pago registrado" content={<span className="tooltip-copy">{exactUsd(payment.principal + payment.interest)} abonados en esa fecha. Las cuentas distinguen lo pagado en intereses de lo devuelto del préstamo.</span>}>
        <strong>{usd(payment.principal + payment.interest)}</strong>
      </Explain>
      <span>Principal {usd(payment.principal)}</span><span>Intereses {usd(payment.interest)}</span>
    </li>)}</ul> : <p className="debt-empty">Aún no hay pagos detallados conservados para este préstamo.</p>}
  </TreasuryDialog>;
}

export function AutomaticCreditWindow({ state, update, onClose }: { state: GameState; update?: FinanceUpdate; onClose: () => void }) {
  const finance = state.finance!;
  const [automatic, setAutomatic] = useState(finance.automatic);
  const [limit, setLimit] = useState(String(finance.limit));
  const cap = Number(limit);
  const allowed = canTakeDirectExecutiveDecision(state);
  const valid = limit.trim() && Number.isFinite(cap) && cap >= 0 && cap <= 5;
  const changed = automatic !== finance.automatic || cap !== finance.limit;
  return <TreasuryDialog title="Financiación automática" icon={Settings2} className="treasury-dialog-compact" closeLabel="Cerrar configuración de financiación" onClose={onClose}
    footer={<><button type="button" className="treasury-action" onClick={onClose}>Cerrar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!update || !allowed || !valid || !changed}
        onClick={() => update?.(current => configureCredit(current, automatic, cap))}>Guardar ajuste</button></>}>
    <div className="debt-auto-options">
      <p>Al final de cada mes, el Tesoro puede pedir préstamos automáticamente para afrontar pagos y mantener una reserva de dinero. El importe dependerá de cuánto crédito puedan ofrecer al país.</p>
      <label className="debt-switch"><input type="checkbox" checked={automatic} onChange={event => setAutomatic(event.target.checked)} disabled={!allowed} />Permitir emisiones automáticas</label>
      <label className="debt-amount">Límite mensual <input type="number" min={0} max={5} step="any" value={limit}
        disabled={!allowed || !automatic} onChange={event => setLimit(event.target.value)} /> % del PIB anual de referencia</label>
      <p className="treasury-quiet" role="status">{finance.automatic ? `El límite vigente es del ${quantity(finance.limit, 2)} % del PIB anual de referencia cada mes.` : 'La financiación automática está desactivada.'}{!allowed && ' La Constitución reserva este ajuste a la autoridad ejecutiva competente.'}</p>
      <p className="treasury-quiet">Las cuotas y los intereses se seguirán pagando al final de mes siempre que haya fondos.</p>
    </div>
  </TreasuryDialog>;
}
