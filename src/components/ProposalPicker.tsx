import { useLayoutEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { getMinistryById } from '../game/ministries';
import { elementTermsKey, type ElementCard } from '../game/proposals/catalog';
import { internationalSubject } from '../game/proposals/internationalTerms';
import type { InternationalTerms } from '../game/diplomacy/agreements';
import type { ProposalElement } from '../game/proposals/model';
import type { GameState } from '../game/types';
import { CommitmentTerms } from './CommitmentTerms';
import { Explain } from './Explain';
import { InternationalTermsFields } from './InternationalTermsFields';

const categoryOf = (item: ProposalElement) => item.kind === 'commitment'
  ? item.threshold === undefined ? 'laws' : 'budget' : item.kind === 'parliament' ? 'laws' : item.kind;
const subjectOf = (item: ProposalElement) => item.kind === 'commitment' ? item.topicId
  : item.kind === 'parliament' ? item.matterId : item.kind === 'money' ? 'transferencia'
    : item.kind === 'public-support' ? item.topicId : item.kind === 'international' ? internationalSubject(item) : elementTermsKey(item);
const scopeOf = (card: ElementCard) => card.ministryId ?? card.scope;
const selectValue = <T extends string>(choices: readonly T[], value?: T): T | '' =>
  value && choices.includes(value) ? value : choices.length === 1 ? choices[0] : '';

export function ProposalPicker({ state, sideLabel, options, replacing, details, issue, onCancel, onChoose }: {
  state: GameState; sideLabel: string; options: ProposalElement[]; replacing?: ProposalElement;
  details: (item: ProposalElement) => ElementCard; issue: (item: ProposalElement) => string | undefined;
  onCancel: () => void; onChoose: (item: ProposalElement) => void;
}) {
  const [selection, setSelection] = useState(() => ({
    category: replacing && categoryOf(replacing),
    scope: replacing && scopeOf(details(replacing)),
    subject: replacing && subjectOf(replacing),
    terms: replacing && elementTermsKey(replacing),
  }));
  const [amount, setAmount] = useState(replacing?.kind === 'money' ? String(replacing.amountUSD) : '');
  const [due, setDue] = useState(replacing?.kind === 'money' ? replacing.days ?? 0 : 0);
  const [internationalDraft, setInternationalDraft] = useState<InternationalTerms>();
  const choices = replacing && !options.some(item => elementTermsKey(item) === elementTermsKey(replacing)) ? [...options, replacing] : options;
  const groups = new Map(choices.map(item => [categoryOf(item), categoryOf(item) === 'extension' ? 'Plazos' : details(item).category]));
  const category = selectValue([...groups.keys()], selection.category);
  const inCategory = choices.filter(item => categoryOf(item) === category).map(item => ({ item, card: details(item) }));
  const scopes = new Map(inCategory.flatMap(({ card }) => {
    const scope = scopeOf(card);
    return scope ? [[scope, card.ministryId ? getMinistryById(card.ministryId).name : scope] as const] : [];
  }));
  const hasScope = (category === 'budget' || category === 'laws') && scopes.size > 0;
  const scope = selectValue([...scopes.keys()], selection.scope);
  const inScope = inCategory.filter(({ card }) => !hasScope || scopeOf(card) === scope);
  const subjects = new Map(inScope.map(({ item, card }) => [subjectOf(item), item.kind === 'money' ? 'Transferencia personal' : card.title]));
  const subject = selectValue([...subjects.keys()], selection.subject);
  const panel = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [category, scope, subject]);
  const terms = inScope.filter(({ item }) => subjectOf(item) === subject)
    .sort((a, b) => (a.item.kind === 'commitment' ? a.item.threshold ?? 0 : 0) - (b.item.kind === 'commitment' ? b.item.threshold ?? 0 : 0));
  const selectedIndex = terms.findIndex(({ item }) => elementTermsKey(item) === selection.terms);
  const index = Math.max(0, selectedIndex);
  const selected = terms[index];
  const originalKey = replacing && elementTermsKey(replacing);
  const payable: ProposalElement | undefined = category === 'money' && /^\d+$/.test(amount)
    ? { kind: 'money', amountUSD: Number(amount), ...(due !== 0 && { days: due as 30 | 60 | 90 }) } : undefined;
  const candidate = category === 'money' ? payable : selected?.item.kind === 'international' && internationalDraft
    && internationalSubject(internationalDraft) === subjectOf(selected.item) ? internationalDraft : selected?.item;
  const problem = candidate && issue(candidate);
  const canChoose = candidate && !problem && elementTermsKey(candidate) !== originalKey;
  const heading = replacing ? 'Modificar elemento' : 'Elegir elemento';
  const setTerms = (key: string) => setSelection({ category: category || undefined, scope: scope || undefined, subject: subject || undefined, terms: key });
  const chooseIndex = (offset: number) => setTerms(elementTermsKey(terms[index + offset].item));
  const selectionLabel = category === 'budget' ? 'Partida presupuestaria' : category === 'laws' ? 'Expediente'
    : category === 'appointment' ? 'Cargo' : 'Elemento';
  return <section ref={panel} className="proposal-picker" aria-label={heading}>
    <header className="proposal-picker-heading"><strong>{heading}</strong><small>{sideLabel}</small></header>
    <div className="proposal-picker-fields">
      <label>Categoría
        <select className="civic-select" autoFocus value={category} onChange={event => {
          const next = [...groups.keys()].find(id => id === event.currentTarget.value);
          setSelection({ category: next, scope: undefined, subject: undefined, terms: undefined });
          setInternationalDraft(undefined);
        }}>
          {!category && <option value="">Elige una categoría</option>}
          {[...groups].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {hasScope && <label>{scopes.has('Constitución') ? scopes.size > 1 ? 'Ministerio o ámbito' : 'Ámbito' : 'Ministerio'}
        <select className="civic-select" value={scope} onChange={event =>
          setSelection({ category: category || undefined, scope: event.currentTarget.value, subject: undefined, terms: undefined })}>
          {!scope && <option value="">Elige el ámbito</option>}
          {[...scopes].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>}
      {subjects.size > 0 && category !== 'money' && <label>{selectionLabel}
        <select className="civic-select" value={subject} onChange={event => {
          setSelection({ category: category || undefined, scope: scope || undefined, subject: event.currentTarget.value, terms: undefined });
          setInternationalDraft(undefined);
        }}>
          {!subject && <option value="">Elige un elemento</option>}
          {[...subjects].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>}
    </div>
    {category === 'money' ? <div className="proposal-picker-fields">
      <label>Importe en USD<input className="civic-select" type="number" min="1" max={Number.MAX_SAFE_INTEGER} step="1" inputMode="numeric"
        value={amount} placeholder="Introduce un importe" onChange={event => setAmount(event.currentTarget.value)} /></label>
      <label>Cuándo se paga<select className="civic-select" value={due} onChange={event => setDue(Number(event.currentTarget.value))}>
        <option value="0">Al cerrar el acuerdo</option><option value="30">En un plazo de 30 días</option>
        <option value="60">En un plazo de 60 días</option><option value="90">En un plazo de 90 días</option>
      </select></label>
      <Explain title="Dinero personal" content="El dinero sale de la cuenta personal de quien paga. Si aplazáis el pago, quedará pendiente en Compromisos hasta que se efectúe.">
        <span className="proposal-condition">Cómo se hace el pago</span>
      </Explain>
    </div> : candidate?.kind === 'international' ? <div className="proposal-picker-terms">
      <InternationalTermsFields state={state} item={candidate} onChange={setInternationalDraft} />
      {selected?.card.explanation && <p className="proposal-note">{selected.card.explanation}</p>}
    </div> : selected && <div className="proposal-picker-terms">
      {selected.card.condition?.kind === 'allocation' ? <>
        <CommitmentTerms state={state} condition={selected.card.condition} topic={selected.card.detail} expandedHelp />
        <div className="proposal-quantity">
          <button className="civic-action" type="button" aria-label="Reducir nivel propuesto" disabled={index === 0} onClick={() => chooseIndex(-1)}>
            <Minus size={16} aria-hidden="true" />
          </button>
          <button className="civic-action" type="button" aria-label="Aumentar nivel propuesto" disabled={index === terms.length - 1} onClick={() => chooseIndex(1)}>
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
      </> : <>
        {terms.length > 1 ? <label className="proposal-condition">Condiciones
          <select className="civic-select" value={elementTermsKey(selected.item)} onChange={event => setTerms(event.currentTarget.value)}>
            {terms.map(({ item, card }) => <option key={elementTermsKey(item)} value={elementTermsKey(item)}>{card.detail ?? card.title}</option>)}
          </select>
        </label> : selected.card.detail && <span>{selected.card.detail}</span>}
        {selected.card.amount && <span className="proposal-amount">{selected.card.amount}</span>}
        {selected.item.kind === 'commitment' && selected.card.condition?.kind === 'bill'
          ? <Explain title="Cómo cumplir este compromiso" content={<span className="tooltip-copy">Quien se compromete debe impulsar el expediente. Su aprobación antes del vencimiento acredita el resultado acordado. La decisión corresponde al órgano competente.</span>}>
            Cómo cumplir este compromiso
          </Explain>
          : selected.card.explanation && <Explain title={selected.card.title} content={<span className="tooltip-copy">{selected.card.explanation}</span>}>Detalles</Explain>}
      </>}
    </div>}
    {problem && <p className="proposal-note" role="status">{problem}</p>}
    <footer className="proposal-footer">
      <button type="button" className="civic-action" onClick={onCancel}>Cancelar</button>
      <button type="button" className="civic-primary" disabled={!canChoose} onClick={() => candidate && onChoose(candidate)}>
        {replacing ? 'Aplicar cambios' : 'Añadir elemento'}
      </button>
    </footer>
  </section>;
}
