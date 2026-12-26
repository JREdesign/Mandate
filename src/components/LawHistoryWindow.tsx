import { ArrowRight } from 'lucide-react';
import { addMonths, formatCalendarDateShort } from '../game/calendar';
import { LAW_BY_ID } from '../game/civicData';
import { TAX_BASES } from '../game/finance/catalog';
import { financeHistory, fiscalMonthLabel, isInheritedFinance } from '../game/finance/history';
import { householdAccounts } from '../game/finance/taxes';
import type { FinanceReportPeriod } from '../game/finance/types';
import { ordinaryLawWait } from '../game/legislativeStability';
import { billValue, changedProvisions, currentProvisions, currentValue, openingLawValue, valueLabel } from '../game/policies';
import type { GameState } from '../game/types';
import { Lines, quantity, usd } from './IndicatorCharts';
import { LawDossierDialog } from './LawDossierDialog';
import { LegislativeWaitNotice } from './LegislativeWaitNotice';

const verdicts = { aprobada: 'Aprobada', rechazada: 'Rechazada', retirada: 'Retirada' } as const;

function TaxReceipts({ state, lawId }: { state: GameState; lawId: string }) {
  const months = state.finance ? financeHistory(state.finance, state.currentDate).monthly : [];
  const receipt = (period: FinanceReportPeriod) => isInheritedFinance(period) ? period.sources[lawId] : period.sources[lawId] ?? 0;
  const last = months.at(-1), previous = months.at(-2);
  const receipts = last && receipt(last);
  const previousReceipts = previous && receipt(previous);
  const delta = last && previous && receipts !== undefined && previousReceipts !== undefined && addMonths(previous.date, 1) === last.date
    ? receipts - previousReceipts : undefined;
  const rows = months.slice(-12).flatMap(month => {
    const amount = receipt(month);
    return amount === undefined ? [] : [{ ...month, amount, date: addMonths(month.date, 1) }];
  });
  const households = lawId === 'irpf' && state.territorialEconomy ? householdAccounts(state) : undefined;
  return <section className="law-history-section" aria-label="Recaudación">
    <h3>Recaudación</h3>
    {last && receipts !== undefined ? <p>{fiscalMonthLabel(last.date)}{isInheritedFinance(last) && ' · Referencia heredada'} · <strong>{usd(receipts)}</strong>
      {delta !== undefined && ` · ${delta > 0 ? '+' : ''}${usd(delta)} frente al mes anterior${previous && isInheritedFinance(previous) && !isInheritedFinance(last) ? ' (heredado)' : ''}`}</p>
      : <p>{last ? 'La referencia de apertura no incluye un importe para este impuesto.' : 'La recaudación estará disponible tras el primer cierre.'}</p>}
    {households && <p>El tipo medio estimado sobre el salario es del {quantity(100 * households.incomeTax / Math.max(.001, households.gross), 2)} %.</p>}
    {rows.some(isInheritedFinance) && <p>El gráfico incluye estimaciones de 2026, anteriores al inicio de la campaña.</p>}
    {rows.length > 0 && <Lines title="Recaudación mensual" unit="mil millones USD" rows={rows}
      annual={false} flow series={[[ 'Recaudación', month => month.amount ]]} />}
  </section>;
}

export function LawHistoryWindow({ state, lawId, billId, onClose }: { state: GameState; lawId: string; billId?: string; onClose: () => void }) {
  const law = LAW_BY_ID[lawId];
  const tax = Object.hasOwn(TAX_BASES, lawId);
  const opening = openingLawValue(lawId, state.playerNationId);
  const current = currentValue(state.civic, lawId);
  const wait = law.administrative ? undefined : ordinaryLawWait(state, lawId);
  const label = (value: number) => value === 0 && tax ? `Sin aplicar · ${valueLabel(lawId, value)}`
    : value === 0 && !law.control ? 'Sin medida promulgada' : valueLabel(lawId, value);
  let inForce = opening;
  const history = state.civic.history.filter(record => record.lawId === lawId).reverse().map(record => {
    const before = record.previousValue ?? inForce;
    const proposed = billValue(record);
    const after = record.status === 'aprobada' ? proposed : before;
    inForce = after;
    return { record, before, proposed, after };
  }).reverse().filter(({ record }) => !billId || record.id === billId);

  return <LawDossierDialog title={law.title} label="Expediente legislativo" closeLabel="Cerrar expediente" className="law-history-dossier" onClose={onClose}>
    <div className="law-dossier-body atlas-scroll">
      <p className="law-summary">{law.summary}</p>
      {law.provisions ? <dl className="law-history-values">{law.provisions.map(row => <div key={row.id}><dt>{row.label}</dt>
        <dd>{row.options[currentProvisions(state.civic, lawId)[row.id]]}</dd></div>)}</dl> : <dl className="law-history-values">
        <div><dt>Situación vigente</dt><dd>{label(current)}</dd></div>
        <div><dt>Al comenzar la partida</dt><dd>{label(opening)}</dd></div>
      </dl>}
      {wait && <LegislativeWaitNotice wait={wait} />}
      <section className="law-history-section">
        <h3>Historial</h3>
        {history.length ? <ol className="law-history-timeline">
          {history.map(({ record, before, proposed, after }) => <li key={record.id} data-status={record.status}>
            <header><strong>{verdicts[record.status]}</strong><time dateTime={record.date}>{formatCalendarDateShort(record.date)}</time></header>
            {record.provisions ? <ul>{changedProvisions(record).map(row => <li key={row.id}>
              {row.label} · {row.options[record.previousProvisions?.[row.id] ?? row.baseline]} → {row.options[record.provisions![row.id]]}
            </li>)}</ul> : record.status === 'aprobada' ? <p className="law-history-change">
              <span><span className="sr-only">Antes </span>{label(before)}</span><ArrowRight size={14} aria-hidden="true" />
              <b><span className="sr-only">Después </span>{label(after)}</b>
            </p> : <p>Se propuso {label(proposed)}. Siguió vigente {label(before)}.</p>}
            {record.result ? <p className="law-history-vote">
              {record.result.yes} a favor · {record.result.no} en contra · {record.result.abstain} {record.result.abstain === 1 ? 'abstención' : 'abstenciones'}
            </p> : record.authority === 'ejecutiva' && <p className="law-history-vote">Aprobación directa del Ejecutivo</p>}
          </li>)}
        </ol> : <p>Todavía no se ha resuelto ninguna propuesta sobre esta ley.</p>}
      </section>
      {tax && <TaxReceipts state={state} lawId={lawId} />}
    </div>
  </LawDossierDialog>;
}
