import { useEffect, useRef, useState } from 'react';
import { FileText, ReceiptText } from 'lucide-react';
import { TAX_BASES } from '../game/finance/catalog';
import { treasuryLaws } from '../game/finance/treasury';
import { getMinistryById } from '../game/ministries';
import { currentValue, taxActive, valueLabel } from '../game/policies';
import type { LegislationActions } from './CivicWorkspace';
import type { BusinessNavigation } from './EnterprisePanels';
import { MinistryMarket } from './ExchangePanels';
import { LawDossier } from './LawDossier';

const taxLaws = treasuryLaws.filter(law => Object.hasOwn(TAX_BASES, law.id));
const otherLaws = treasuryLaws.filter(law => !Object.hasOwn(TAX_BASES, law.id));
type Selection = { lawId: string; repeal: boolean };

export function FinanceLegislation({ focusLawId, businessNavigation, onHistory, ...actions }: LegislationActions & {
  focusLawId?: string; businessNavigation?: BusinessNavigation; onHistory: (lawId: string) => void;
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
    const status = tax && !active ? (state.civic.enacted[law.policyId] ? 'Suprimido' : 'Sin instaurar')
      : `Vigente · ${valueLabel(law.id, currentValue(state.civic, law.id))}`;
    return <li className="treasury-law" key={law.id} ref={focusLawId === law.id ? focusedLaw : undefined}>
      <Icon className="treasury-law-icon" size={19} aria-hidden="true" />
      <div className="treasury-law-name">
        <button type="button" className="treasury-law-reference" aria-haspopup="dialog" title="Consultar el expediente"
          onClick={() => onHistory(law.id)}>{law.title}</button>
        <small>{status}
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
    {otherLaws.length > 0 && <section><h3>Otras leyes de Hacienda</h3><ul>{otherLaws.map(law => row(law, false))}</ul></section>}
    {businessNavigation && state.exchange && <details className="treasury-detail" onToggle={event => setMarketOpen(event.currentTarget.open)}>
      <summary>Mercados y acuerdos arancelarios</summary>
      {marketOpen && <div>
        <p>Negocia el arancel aplicable a cada producto con el país correspondiente.</p>
        <MinistryMarket state={state} ministry="hacienda" navigation={businessNavigation} />
      </div>}
    </details>}
    {selection?.lawId === 'iva' && <LawDossier {...actions} lawId="iva" repeal={selection.repeal} onClose={() => setSelection(undefined)} />}
  </div>;
}
