import { ArrowDownLeft, ArrowUpRight, BookOpen } from 'lucide-react';
import { creditors, type Creditor } from '../game/finance/credit';
import type { Entry, Finance } from '../game/finance/types';
import { debtDate } from './DebtFacts';
import { Explain } from './Explain';
import { usd } from './IndicatorCharts';
import { exactUsd } from './treasuryFigures';

function description(entry: Entry) {
  if (entry.kind === 'emisión') return { label: 'Fondos recibidos', detail: 'Dinero recibido mediante un préstamo, que deberá devolverse en el futuro.' };
  if (entry.kind === 'principal') return { label: 'Devolución de principal', detail: 'Pago que reduce la deuda. Se registra por separado del gasto por intereses.' };
  if (entry.kind === 'ingreso' && entry.item === 'Ayuda no reembolsable') return { label: entry.item, detail: 'Ayuda que se contabiliza como ingreso y no hay que devolver.' };
  if (entry.item === 'Intereses' && entry.cash < 0) return {
    label: entry.kind === 'atrasos' ? 'Pago de intereses atrasados' : 'Pago de intereses',
    detail: 'Intereses ya pagados. Este pago no reduce el importe del préstamo que queda por devolver.',
  };
}

export function TreasuryDebtLedger({ finance, onLoan }: { finance: Finance; onLoan: (creditor: Creditor, id: string) => void }) {
  const rows = [...finance.archive, ...finance.entries].reverse().flatMap(entry => {
    const meaning = description(entry);
    return meaning ? [{ entry, ...meaning }] : [];
  }).slice(0, 12);
  return <details className="treasury-detail treasury-debt-ledger">
    <summary>Movimientos de deuda registrados</summary>
    {!rows.length ? <p className="treasury-quiet">Todavía no constan cobros ni pagos de financiación en esta campaña.</p>
      : <ul>{rows.map(({ entry, label, detail }) => {
        const debt = finance.debts.find(item => item.id === entry.ref);
        const id = debt?.creditor ?? entry.entity;
        const creditor = id && Object.hasOwn(creditors, id) ? id as Creditor : undefined;
        const Arrow = entry.cash > 0 ? ArrowDownLeft : ArrowUpRight;
        return <li key={entry.id}>
          <Arrow size={17} aria-hidden="true" />
          <div><strong>{label}</strong><small>{debtDate(entry.date)}{creditor && ` · ${creditors[creditor].name}`}</small></div>
          <Explain title={label} content={<span className="tooltip-copy">
            {exactUsd(entry.amount)} según las cuentas de Hacienda del {debtDate(entry.date)}. {detail}
          </span>}><b>{entry.cash > 0 ? '+' : '−'}{usd(entry.amount)}</b></Explain>
          {creditor && debt && <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={() => onLoan(creditor, debt.id)}>
            <BookOpen size={15} aria-hidden="true" />Ver préstamo
          </button>}
        </li>;
      })}</ul>}
  </details>;
}
