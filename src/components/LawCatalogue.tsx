import { useState, type ReactNode } from 'react';
import { FileText, ReceiptText } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { canExerciseExecutive } from '../game/constitution/rules';
import { TAX_BASES } from '../game/finance/catalog';
import type { LawDefinition } from '../game/measures';
import { getMinistryById, type MinistryId } from '../game/ministries';
import { currentValue, taxActive, valueLabel } from '../game/policies';
import type { LegislationActions } from './CivicWorkspace';
import { Explain } from './Explain';
import { LawDossier } from './LawDossier';

type Selection = { lawId: string; repeal: boolean };

export function LawCatalogue({ focusLawId, onHistory, groups, children, ministry, ...actions }: LegislationActions & {
  focusLawId?: string;
  onHistory: (lawId: string) => void;
  groups: readonly { label: string; description?: string; laws: readonly LawDefinition[] }[];
  children?: ReactNode;
  ministry: MinistryId;
}) {
  const { state } = actions;
  const listed = focusLawId && groups.some(group => group.laws.some(law => law.id === focusLawId));
  const focusedLaw = focusLawId && LAW_BY_ID[focusLawId];
  const additional = !listed && focusedLaw && focusedLaw.ministry === ministry ? focusedLaw : undefined;
  const [selection, setSelection] = useState<Selection | undefined>(() =>
    focusLawId && (listed || additional) ? { lawId: focusLawId, repeal: false } : undefined);
  const editable = canExerciseExecutive(state);

  function row(law: LawDefinition) {
    const tax = Object.hasOwn(TAX_BASES, law.id);
    const active = tax && taxActive(state.civic, law.id);
    const pending = state.civic.bills.some(bill => bill.lawId === law.id);
    const Icon = tax ? ReceiptText : FileText;
    const edit = (repeal: boolean) => setSelection({ lawId: law.id, repeal });
    const label = pending ? 'En trámite' : !editable ? 'Consultar' : tax && !active ? 'Instaurar' : 'Modificar';
    const status = tax && !active ? (state.civic.enacted[law.policyId] ? 'Suprimido' : 'Sin instaurar')
      : law.provisions ? 'Vigente · ' + law.provisions.length + ' disposiciones'
      : `Vigente · ${valueLabel(law.id, currentValue(state.civic, law.id))}`;
    return <li className="treasury-law" key={law.id}>
      <Icon className="treasury-law-icon" size={19} aria-hidden="true" />
      <div className="treasury-law-name">
        <button type="button" className="treasury-law-reference" aria-haspopup="dialog" title="Consultar expediente e historial de la ley"
          onClick={() => onHistory(law.id)}>{law.title}</button>
        <small><Explain title="Estado de la ley" content={<span className="tooltip-copy">
          {state.civic.enacted[law.policyId] ? 'La situación corresponde al último texto aprobado.' : 'Corresponde a la normativa del inicio de la campaña.'} {tax ? TAX_BASES[law.id] : law.summary}
        </span>}>{status}</Explain>{law.ministry !== ministry && ` · ${getMinistryById(law.ministry).name}`}</small>
      </div>
      <div className="treasury-actions">
        <button type="button" className="treasury-action" aria-label={`${label} · ${law.title}`}
          aria-haspopup="dialog" onClick={() => edit(false)}>{label}</button>
        {editable && active && !pending && <button type="button" className="treasury-action treasury-action-quiet" aria-label={`Suprimir · ${law.title}`}
          aria-haspopup="dialog" onClick={() => edit(true)}>Suprimir</button>}
      </div>
    </li>;
  }

  return <div className="treasury-laws">
    {additional && <section><h3>Disposición consultada</h3><ul>{row(additional)}</ul></section>}
    {groups.filter(group => group.laws.length > 0).map(group => <section key={group.label}>
      <h3>{group.label}</h3>
      {group.description && <p className="treasury-caption">{group.description}</p>}
      <ul>{group.laws.map(row)}</ul>
    </section>)}
    {children}
    {selection && <LawDossier {...actions} lawId={selection.lawId} repeal={selection.repeal} onClose={() => setSelection(undefined)} />}
  </div>;
}
