import { useState, type ReactNode } from 'react';
import { FileText, ReceiptText } from 'lucide-react';
import { TAX_BASES } from '../game/finance/catalog';
import { treasuryLaws } from '../game/finance/treasury';
import { getMinistryById } from '../game/ministries';
import { currentValue, taxActive, valueLabel } from '../game/policies';
import type { LegislationActions } from './CivicWorkspace';
import type { BusinessNavigation } from './EnterprisePanels';
import { MinistryMarket } from './ExchangePanels';
import { LawDossier } from './LawDossier';
import { PRESIDENTIAL_REMUNERATION } from '../game/finance/remunerationLaw';
import { Explain } from './Explain';
import type { LawDefinition } from '../game/measures';

type Selection = { lawId: string; repeal: boolean };

export function LawCatalogue({ focusLawId, onHistory, groups, children, ministry = 'hacienda', ...actions }: LegislationActions & {
  focusLawId?: string; onHistory: (lawId: string) => void; groups: readonly { label: string; description?: string; laws: LawDefinition[] }[];
  children?: ReactNode; ministry?: string;
}) {
  const { state } = actions;
  const [selection, setSelection] = useState<Selection | undefined>(() =>
    focusLawId && groups.some(group => group.laws.some(law => law.id === focusLawId)) ? { lawId: focusLawId, repeal: false } : undefined);

  function row(law: LawDefinition) {
    const tax = Object.hasOwn(TAX_BASES, law.id);
    const active = tax && taxActive(state.civic, law.id);
    const pending = state.civic.bills.some(bill => bill.lawId === law.id);
    const Icon = tax ? ReceiptText : FileText;
    const edit = (repeal: boolean) => setSelection({ lawId: law.id, repeal });
    const label = pending ? 'En trámite' : tax && !active ? 'Instaurar' : 'Modificar';
    const status = tax && !active ? (state.civic.enacted[law.policyId] ? 'Suprimido' : 'Sin instaurar')
      : law.provisions ? 'Vigente · ' + law.provisions.length + ' disposiciones'
      : `Vigente · ${valueLabel(law.id, currentValue(state.civic, law.id))}`;
    return <li className="treasury-law" key={law.id}>
      <Icon className="treasury-law-icon" size={19} aria-hidden="true" />
      <div className="treasury-law-name">
        <button type="button" className="treasury-law-reference" aria-haspopup="dialog" title="Consultar historial y expediente legal"
          onClick={() => onHistory(law.id)}>{law.title}</button>
        <small><Explain title="Estado de la ley" content={<span className="tooltip-copy">
          {state.civic.enacted[law.policyId] ? 'Último texto aprobado.' : 'Normativa vigente desde el inicio de la campaña.'} {tax ? TAX_BASES[law.id] : law.summary}
        </span>}>{status}</Explain>{law.ministry !== ministry && ` · ${getMinistryById(law.ministry).name}`}</small>
      </div>
      <div className="treasury-actions">
        <button type="button" className="treasury-action" aria-label={`${label} · ${law.title}`}
          aria-haspopup="dialog"
          onClick={() => edit(false)}>{label}</button>
        {active && !pending && <button type="button" className="treasury-action treasury-action-quiet" aria-label={`Suprimir · ${law.title}`}
          aria-haspopup="dialog"
          onClick={() => edit(true)}>Suprimir</button>}
      </div>
    </li>;
  }

  return <div className="treasury-laws">
    {groups.filter(group => group.laws.length > 0).map(group => <section key={group.label}>
      <h3>{group.label}</h3>
      {group.description && <p className="transport-caption">{group.description}</p>}
      <ul>{group.laws.map(row)}</ul>
    </section>)}
    {children}
    {selection && <LawDossier {...actions} lawId={selection.lawId} repeal={selection.repeal} onClose={() => setSelection(undefined)} />}
  </div>;
}

export function FinanceLegislation({ focusLawId, businessNavigation, onHistory, ...actions }: LegislationActions & {
  focusLawId?: string; businessNavigation?: BusinessNavigation; onHistory: (lawId: string) => void;
}) {
  const { state } = actions;
  const [marketOpen, setMarketOpen] = useState(false);
  const taxLaws = treasuryLaws.filter(law => Object.hasOwn(TAX_BASES, law.id));
  const groups = [
    { label: 'Tributos vigentes', laws: taxLaws.filter(law => taxActive(state.civic, law.id)) },
    { label: 'Tributos disponibles para instaurar', laws: taxLaws.filter(law => !taxActive(state.civic, law.id)) },
    { label: 'Retribuciones públicas', laws: treasuryLaws.filter(law => law.id === PRESIDENTIAL_REMUNERATION) },
    { label: 'Otras leyes de Hacienda', laws: treasuryLaws.filter(law => !Object.hasOwn(TAX_BASES, law.id) && law.id !== PRESIDENTIAL_REMUNERATION) },
  ];
  return <LawCatalogue {...actions} groups={groups} focusLawId={focusLawId} onHistory={onHistory}>
    {businessNavigation && state.exchange && <details className="treasury-detail" onToggle={event => setMarketOpen(event.currentTarget.open)}>
      <summary>Mercados y acuerdos arancelarios</summary>
      {marketOpen && <div>
        <p>Negocia el arancel aplicable a cada producto con el país correspondiente.</p>
        <MinistryMarket state={state} ministry="hacienda" navigation={businessNavigation} />
      </div>}
    </details>}
  </LawCatalogue>;
}
