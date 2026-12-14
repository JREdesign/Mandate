import { useEffect, useRef, useState } from 'react';
import { FileText, ReceiptText } from 'lucide-react';
import { addMonths, formatCalendarDateShort } from '../game/calendar';
import { TAX_BASES } from '../game/finance/catalog';
import { householdAccounts } from '../game/finance/taxes';
import { treasuryLaws } from '../game/finance/treasury';
import { getMinistryById } from '../game/ministries';
import { currentValue, lawTitle, taxActive, valueLabel } from '../game/policies';
import type { GameState } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import type { BusinessNavigation } from './EnterprisePanels';
import { MinistryMarket } from './ExchangePanels';
import { Lines, quantity, usd } from './IndicatorCharts';
import { LawDossier } from './LawDossier';

const taxLaws = treasuryLaws.filter(law => Object.hasOwn(TAX_BASES, law.id));
const otherLaws = treasuryLaws.filter(law => !Object.hasOwn(TAX_BASES, law.id));
type Selection = { lawId: string; repeal: boolean };

function LawHistory({ state, lawId, tax }: { state: GameState; lawId: string; tax: boolean }) {
  const [open, setOpen] = useState(false);
  const history = state.civic.history.filter(entry => entry.lawId === lawId).slice().reverse();
  return <details className="treasury-law-history" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{tax ? 'Historial y recaudación' : 'Historial de la disposición'}</summary>
    {open && <div>
      {history.length ? <ul>{history.map(entry => <li key={entry.id}>
        {formatCalendarDateShort(entry.date)} · {lawTitle(entry)} · {entry.status}
      </li>)}</ul> : <p>Aún no hay reformas registradas.</p>}
      {tax && <TaxReceipts state={state} lawId={lawId} />}
    </div>}
  </details>;
}

function TaxReceipts({ state, lawId }: { state: GameState; lawId: string }) {
  const months = state.finance!.monthly;
  const last = months.at(-1), previous = months.at(-2);
  const receipts = last?.sources[lawId] ?? 0;
  const delta = receipts - (previous?.sources[lawId] ?? 0);
  const households = lawId === 'irpf' ? householdAccounts(state) : undefined;
  return <>
    {last ? <p>Último mes cerrado · <strong>{usd(receipts)}</strong>{previous && ` · ${delta > 0 ? '+' : ''}${usd(delta)} frente al mes anterior`}</p>
      : <p>La recaudación estará disponible tras el primer cierre.</p>}
    {households && <p>Tipo medio estimado sobre salarios · {quantity(100 * households.incomeTax / Math.max(.001, households.gross), 2)} %.</p>}
    <Lines title="Recaudación mensual" unit="mil millones USD" rows={months.slice(-12).map(month => ({ ...month, date: addMonths(month.date, 1) }))}
      annual={false} flow series={[[ 'Recaudación', month => month.sources[lawId] ?? 0 ]]}/>
  </>;
}

export function FinanceLegislation({ focusLawId, businessNavigation, ...actions }: LegislationActions & {
  focusLawId?: string; businessNavigation?: BusinessNavigation;
}) {
  const { state } = actions;
  const [selection, setSelection] = useState<Selection | undefined>(() =>
    focusLawId && treasuryLaws.some(law => law.id === focusLawId) ? { lawId: focusLawId, repeal: false } : undefined);
  const [marketOpen, setMarketOpen] = useState(false);
  const focusedLaw = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (focusLawId !== 'iva') focusedLaw.current?.scrollIntoView({ block: 'nearest' });
  }, [focusLawId]);

  function row(law: (typeof treasuryLaws)[number], tax: boolean) {
    const active = tax && taxActive(state.civic, law.id);
    const pending = state.civic.bills.some(bill => bill.lawId === law.id);
    const vat = law.id === 'iva';
    const open = selection?.lawId === law.id;
    const Icon = tax ? ReceiptText : FileText;
    const edit = (repeal: boolean) => setSelection(!vat && open && selection.repeal === repeal ? undefined : { lawId: law.id, repeal });
    const label = pending ? 'En trámite' : tax && !active ? 'Instaurar' : 'Modificar';
    return <li className="treasury-law" key={law.id} ref={focusLawId === law.id ? focusedLaw : undefined}>
      <Icon className="treasury-law-icon" size={19} aria-hidden="true" />
      <div className="treasury-law-name">
        <strong>{law.title}</strong>
        <small>{tax && !active ? 'Sin instaurar' : `Vigente · ${valueLabel(law.id, currentValue(state.civic, law.id))}`}
          {law.ministry !== 'hacienda' && ` · ${getMinistryById(law.ministry).name}`}</small>
      </div>
      <div className="treasury-actions">
        <button type="button" className="treasury-action" aria-label={`${label} · ${law.title}`}
          aria-haspopup={vat ? 'dialog' : undefined} aria-expanded={vat ? undefined : open && !selection.repeal}
          onClick={() => edit(false)}>{label}</button>
        {active && !pending && <button type="button" className="treasury-action treasury-action-quiet" aria-label={`Suprimir · ${law.title}`}
          aria-haspopup={vat ? 'dialog' : undefined} aria-expanded={vat ? undefined : open && selection.repeal}
          onClick={() => edit(true)}>Suprimir</button>}
      </div>
      <LawHistory state={state} lawId={law.id} tax={tax} />
      {open && !vat && <div className="treasury-law-editor">
        <LawDossier {...actions} key={`${law.id}/${selection.repeal}`} lawId={law.id} repeal={selection.repeal} onClose={() => setSelection(undefined)} />
      </div>}
    </li>;
  }

  const active = taxLaws.filter(law => taxActive(state.civic, law.id));
  const inactive = taxLaws.filter(law => !taxActive(state.civic, law.id));
  return <div className="treasury-laws">
    {active.length > 0 && <section><h3>Tributos vigentes</h3><ul>{active.map(law => row(law, true))}</ul></section>}
    {inactive.length > 0 && <section><h3>Tributos disponibles para instaurar</h3><ul>{inactive.map(law => row(law, true))}</ul></section>}
    {otherLaws.length > 0 && <section><h3>Otras disposiciones de Hacienda</h3><ul>{otherLaws.map(law => row(law, false))}</ul></section>}
    {businessNavigation && state.exchange && <details className="treasury-detail" onToggle={event => setMarketOpen(event.currentTarget.open)}>
      <summary>Mercados y acuerdos arancelarios</summary>
      {marketOpen && <div>
        <p>Los tipos bilaterales se negocian por producto y socio con el procedimiento comercial vigente.</p>
        <MinistryMarket state={state} ministry="hacienda" navigation={businessNavigation} />
      </div>}
    </details>}
    {selection?.lawId === 'iva' && <LawDossier {...actions} lawId="iva" repeal={selection.repeal} onClose={() => setSelection(undefined)} />}
  </div>;
}
