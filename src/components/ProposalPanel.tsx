import { useState, type ReactNode } from 'react';
import { ArrowDownUp, Banknote, BriefcaseBusiness, CalendarClock, Check, CircleHelp, Flag, Handshake, Landmark, Megaphone, MessageSquareQuote,
  Minus, Pencil, Plus, ScrollText, Send, Users, X } from 'lucide-react';
import { answerProposal, changeProposalElement, hasExactCounter, isOriginalIncomingOffer, leaveProposal, negotiationFor, newProposal, openCommitmentProposal,
  proposalActionUnavailable, proposalChoices, proposalContext, proposalSource, receivedCommitmentOffers, remainingTalk, replacementFor } from '../game/proposals';
import { elementTermsKey, isSubstantive, proposalCard } from '../game/proposals/catalog';
import type { ProposalElement, ProposalKind, ProposalSide } from '../game/proposals/model';
import type { GameState, PoliticalContact } from '../game/types';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';
import './proposals.css';

type Category = ProposalKind | 'budget';
const categories = {
  appointment: ['Nombramientos', BriefcaseBusiness], budget: ['Presupuestos', Banknote],
  commitment: ['Compromisos legislativos', ScrollText], parliament: ['Respaldo legislativo', Landmark],
  'public-support': ['Apoyo público', Megaphone], affiliation: ['Afiliación', Flag], mobilization: ['Movilizaciones', Users],
  extension: ['Plazos', CalendarClock], ideology: ['Argumentos', MessageSquareQuote],
} as const;
const categoryOf = (item: ProposalElement): Category => item.kind === 'commitment' && item.threshold !== undefined ? 'budget' : item.kind;
const statuses = {
  contraoferta: 'Contraoferta', aceptada: 'Acuerdo alcanzado', rechazada: 'Propuesta rechazada',
  abandonada: 'Propuesta retirada', agotada: 'Negociación agotada', cerrada: 'Negociación cerrada',
};
const columns: ProposalSide[] = ['offered', 'requested'];

interface Picker {
  side: ProposalSide;
  replace?: string;
  category?: Category;
  ministry?: string;
  budget?: string;
  quantity?: number;
}

export function ProposalPanel({ state, person, update, showCommitments, appointmentWarning }: {
  state: GameState; person: PoliticalContact; update: FinanceUpdate; showCommitments: () => void; appointmentWarning?: ReactNode;
}) {
  const [picker, setPicker] = useState<Picker>();
  const [confirmation, setConfirmation] = useState<{ action: 'send' | 'accept'; incumbent: string }>();
  const context = proposalContext(state, person.id);
  if (!context) return <p className="proposal-empty">Esta reunión no admite propuestas en este momento.</p>;
  const row = negotiationFor(context);
  const source = proposalSource(context, row);
  const offered = receivedCommitmentOffers(context);
  const exact = hasExactCounter(row);
  const incoming = isOriginalIncomingOffer(row);
  const remaining = remainingTalk(context, row);
  const editable = (!row.response || row.response.status === 'contraoferta') && !remaining;
  const gate = proposalActionUnavailable(context, row, exact ? 'accept' : 'send');
  const primary = exact ? 'accept' : 'send';
  const incumbent = replacementFor(row);
  const incumbentName = incumbent && state.civic.contacts.find(contact => contact.id === incumbent)?.name;
  const confirmed = confirmation?.action === primary && confirmation.incumbent === incumbent;
  const replace = picker?.replace && row.terms[picker.side].find(item => elementTermsKey(item) === picker.replace);
  const options = picker && editable ? proposalChoices(context, row, picker.side, replace || undefined) : [];
  const label = row.disposition <= 0 || row.round >= row.roundLimit ? 'Agotada'
    : row.roundLimit - row.round === 1 ? 'Última oportunidad' : row.disposition < 34 ? 'Baja' : row.disposition < 66 ? 'Moderada' : 'Alta';
  const hasTerms = row.terms.offered.length + row.terms.requested.length > 0;
  const hasAgreement = row.response?.status === 'aceptada' && !!row.agreements.at(-1)?.commitmentId;
  const mayReadOffer = !remaining && !row.counter && (!!row.response || !hasTerms);
  const choices = editable ? { offered: proposalChoices(context, row, 'offered'), requested: proposalChoices(context, row, 'requested') }
    : { offered: [], requested: [] };
  const blockedByScope = [...row.terms.offered, ...row.terms.requested].some(isSubstantive);

  function choose(side: ProposalSide, item?: ProposalElement, replacing?: ProposalElement) {
    setPicker(undefined);
    setConfirmation(undefined);
    update(current => changeProposalElement(current, person.id, side, item, replacing && elementTermsKey(replacing)));
  }

  function answer() {
    if (gate) return;
    setPicker(undefined);
    if (incumbent && !confirmed) return setConfirmation({ action: primary, incumbent });
    setConfirmation(undefined);
    update(current => answerProposal(current, person.id, primary, incumbent || undefined));
  }

  return <section className="proposal-sheet" aria-label="Propuestas">
    <div className="proposal-meter-line">
      <Explain title="Disposición a negociar" content={<span className="tooltip-copy">
        {row.round ? `Se han evaluado ${row.round} de hasta ${row.roundLimit} rondas. ` : 'El margen inicial depende de la relación y de los compromisos anteriores. '}
        Las condiciones alejadas de los intereses consumen más margen. La barra indica cuánto diálogo queda.
      </span>}>
        <span className="proposal-meter-title"><Handshake size={16} aria-hidden="true" />Disposición a negociar</span>
      </Explain>
      <span className="proposal-meter" data-low={row.disposition < 34} role="meter" aria-label="Disposición a negociar"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={row.disposition} aria-valuetext={label}>
        <span style={{ inlineSize: `${row.disposition}%` }} />
      </span>
      <strong>{label}</strong>
    </div>
    {row.response && <div className="proposal-response" data-status={row.response.status} role="status">
      {row.response.status === 'aceptada' ? <Check size={17} aria-hidden="true" /> : row.response.status === 'contraoferta'
        ? <ArrowDownUp size={17} aria-hidden="true" /> : <MessageSquareQuote size={17} aria-hidden="true" />}
      <div><strong>{incoming ? 'Propuesta recibida' : statuses[row.response.status]}</strong>
        <p>«{row.response.reply}»</p></div>
      {hasAgreement && <button type="button" className="civic-action" onClick={showCommitments}>Ver compromiso</button>}
    </div>}
    {offered.length > 0 && !row.sourceCommitmentId && <div className="proposal-incoming">
      <small>Propuestas recibidas</small>
      {offered.map(offer => <button key={offer.id} type="button" className="civic-action" disabled={!mayReadOffer}
        title={mayReadOffer ? undefined : 'Resuelve o retira la propuesta actual para abrir esta oferta.'} onClick={() => {
        setPicker(undefined);
        setConfirmation(undefined);
        update(current => openCommitmentProposal(current, person.id, offer.id));
      }}><ScrollText size={14} aria-hidden="true" />{offer.topic.title}</button>)}
    </div>}
    <div className="proposal-columns">
      {columns.map(side => {
        const fresh = choices[side];
        const visible = row.terms[side];
        const previous = row.counter?.previous[side] ?? [];
        const removed = previous.filter(item => !visible.some(next => next.kind === item.kind));
        return <section className="proposal-column" key={side} aria-label={side === 'offered' ? 'Tú ofreces' : person.gender === 'f' ? 'Ella ofrece' : 'Él ofrece'}>
          <h3>{side === 'offered' ? 'Tú ofreces' : person.gender === 'f' ? 'Ella ofrece' : 'Él ofrece'}</h3>
          {visible.map(item => {
            const card = proposalCard(context, item, source);
            const [, Icon] = categories[categoryOf(item)];
            const before = previous.find(candidate => candidate.kind === item.kind);
            const changed = !!row.counter && !previous.some(candidate => elementTermsKey(candidate) === elementTermsKey(item));
            const configurable = editable && proposalChoices(context, row, side, item).length > 0;
            const oldCard = changed && before ? proposalCard(context, before, source) : undefined;
            return <article className="proposal-item" key={elementTermsKey(item)} data-changed={changed}>
              <span className="proposal-item-icon"><Icon size={17} aria-hidden="true" /></span>
              <div className="proposal-item-text">
                <span className="proposal-item-type">{item.kind === 'appointment' ? 'Nombramiento' : card.detail}</span>
                <strong>{card.title}</strong>
                {card.amount && <b className="proposal-amount">{card.amount}</b>}
                {item.kind === 'appointment' && card.detail && <small>{card.detail}</small>}
                {changed && <small className="proposal-change">{oldCard ? `Antes · ${oldCard.amount ?? (item.kind === 'appointment' ? oldCard.title : oldCard.detail ?? oldCard.title)}` : 'Añadido'}</small>}
              </div>
              <div className="proposal-item-actions">
                {card.explanation && <Explain title={card.title} content={<span className="tooltip-copy">{card.explanation}</span>}>
                  <span className="proposal-help" aria-label={`Información sobre ${card.title}`}><CircleHelp size={15} aria-hidden="true" /></span>
                </Explain>}
                {configurable && <button type="button" className="proposal-icon-button" aria-label={`Modificar ${card.title}`} onClick={() => {
                  setConfirmation(undefined);
                  setPicker({ side, replace: elementTermsKey(item), category: categoryOf(item) });
                }}><Pencil size={14} aria-hidden="true" /></button>}
                {editable && <button type="button" className="proposal-icon-button" aria-label={`Quitar ${card.title}`} onClick={() => choose(side, undefined, item)}>
                  <X size={15} aria-hidden="true" />
                </button>}
              </div>
            </article>;
          })}
          {removed.map(item => <small className="proposal-change" key={elementTermsKey(item)}>Retirado · {proposalCard(context, item, source).title}</small>)}
          {!visible.length && <span className="proposal-empty-side">Sin contraprestación
            {editable && !fresh.length && <Explain title="Contraprestación" content={source ? 'Esta oferta permite ajustar su condición en la columna correspondiente.'
              : blockedByScope ? 'Puedes acordar una actuación por propuesta. Retira la actual para cambiar de lado.'
                : 'No hay actuaciones disponibles para esta parte en la reunión.'}>
              <CircleHelp size={14} aria-hidden="true" />
            </Explain>}
          </span>}
          {editable && fresh.length > 0 && <button type="button" className="civic-action proposal-add"
            aria-label={side === 'offered' ? 'Añadir elemento a mi oferta' : 'Añadir elemento al interlocutor'} onClick={() => {
            setPicker(picker?.side === side && !picker.replace ? undefined : { side });
            setConfirmation(undefined);
          }}><Plus size={16} aria-hidden="true" />Añadir elemento</button>}
        </section>;
      })}
    </div>
    {picker && options.length > 0 && <ElementPicker picker={picker} options={options} setPicker={setPicker}
      details={item => proposalCard(context, item, source)} onChoose={item => choose(picker.side, item, replace || undefined)} />}
    {!hasTerms && !row.response && !options.length && !columns.some(side => choices[side].some(isSubstantive)) &&
      <p className="proposal-empty">No hay actuaciones disponibles con este interlocutor en este momento.</p>}
    {editable && appointmentWarning && row.terms.offered.some(item => item.kind === 'appointment' && item.postId.startsWith('ministro-')) &&
      <p className="proposal-note">{appointmentWarning}</p>}
    {gate && !row.response && hasTerms && <p className="proposal-note">{gate}</p>}
    {gate && row.counter && <p className="proposal-note">{gate}</p>}
    {confirmed && incumbentName && <p className="proposal-note">El acuerdo relevará a {incumbentName}.</p>}
    <div className="proposal-footer">
      {row.counter && <button type="button" className="civic-action" onClick={() => {
        setPicker(undefined); setConfirmation(undefined); update(current => leaveProposal(current, person.id, true));
      }}>Rechazar</button>}
      {editable && (hasTerms || row.counter) && <button type="button" className="civic-action" onClick={() => {
        setPicker(undefined); setConfirmation(undefined); update(current => leaveProposal(current, person.id));
      }}>Abandonar</button>}
      {confirmed && <button type="button" className="civic-action" onClick={() => setConfirmation(undefined)}>Cancelar confirmación</button>}
      {(!row.response || row.counter) && <button type="button" className="civic-primary proposal-submit" disabled={!!gate} onClick={answer}>
        {exact ? <Check size={16} aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
        {confirmed ? exact ? 'Confirmar acuerdo' : 'Confirmar envío' : exact ? incoming ? 'Aceptar oferta' : 'Aceptar contraoferta'
          : row.counter ? 'Enviar contraoferta' : 'Enviar propuesta'}
      </button>}
      {row.response && !row.counter && !remaining && <button type="button" className="civic-primary proposal-submit" onClick={() => {
        setPicker(undefined); setConfirmation(undefined); update(current => newProposal(current, person.id));
      }}><Plus size={16} aria-hidden="true" />Nueva propuesta</button>}
    </div>
  </section>;
}

function ElementPicker({ picker, options, setPicker, details, onChoose }: {
  picker: Picker; options: ProposalElement[]; setPicker: (next?: Picker) => void; details: (item: ProposalElement) => ReturnType<typeof proposalCard>;
  onChoose: (item: ProposalElement) => void;
}) {
  const groups = [...new Set(options.map(categoryOf))];
  const category = picker.category && groups.includes(picker.category) ? picker.category : groups.length === 1 ? groups[0] : undefined;
  const filtered = category ? options.filter(item => categoryOf(item) === category) : [];
  const ministries = category === 'budget' ? [...new Set(filtered.map(item => details(item).detail ?? 'Presupuestos'))] : [];
  const ministry = ministries.includes(picker.ministry ?? '') ? picker.ministry : ministries[0];
  const budgetOptions = filtered.filter((item): item is Extract<ProposalElement, { kind: 'commitment' }> =>
    category === 'budget' && item.kind === 'commitment' && details(item).detail === ministry);
  const amounts = budgetOptions.filter(item => item.topicId === picker.budget).sort((a, b) => a.threshold! - b.threshold!);
  const index = Math.min(picker.quantity ?? 0, amounts.length - 1);
  const line = amounts[index];
  const entries = category === 'budget' ? [...new Map(budgetOptions.map(item => [item.topicId, item])).values()] : filtered;
  return <section className="proposal-picker" aria-label={picker.replace ? 'Modificar elemento' : 'Elegir elemento'}>
    <div className="proposal-picker-heading"><strong>{picker.replace ? 'Modificar elemento' : 'Elegir elemento'}</strong>
      <button type="button" className="proposal-icon-button" onClick={() => setPicker(undefined)} aria-label="Cerrar selector"><X size={16} aria-hidden="true" /></button>
    </div>
    {groups.length > 1 && <div className="proposal-families">{groups.map(id => {
      const [label, Icon] = categories[id];
      return <button key={id} type="button" aria-pressed={id === category} onClick={() => setPicker({ side: picker.side, replace: picker.replace, category: id })}>
        <Icon size={15} aria-hidden="true" />{label}
      </button>;
    })}</div>}
    {ministries.length > 1 && <div className="proposal-families" aria-label="Ministerios con compromisos presupuestarios">
      {ministries.map(name => <button type="button" key={name} aria-pressed={name === ministry}
        onClick={() => setPicker({ ...picker, category, ministry: name, budget: undefined, quantity: undefined })}>{name.replace(/^Ministerio (de la |de |del )/u, '')}</button>)}
    </div>}
    {line ? <div className="proposal-budget-step">
      <div><small>{details(line).detail}</small><strong>{details(line).title}</strong></div>
      <div className="proposal-quantity">
        <button className="civic-action" type="button" aria-label="Reducir refuerzo" disabled={index === 0}
          onClick={() => setPicker({ ...picker, quantity: index - 1 })}><Minus size={15} aria-hidden="true" /></button>
        <Explain title="Refuerzo al cierre" focusable content={details(line).explanation}><strong>{details(line).amount}</strong></Explain>
        <button className="civic-action" type="button" aria-label="Aumentar refuerzo" disabled={index === amounts.length - 1}
          onClick={() => setPicker({ ...picker, quantity: index + 1 })}><Plus size={15} aria-hidden="true" /></button>
      </div>
      <button className="civic-primary" type="button" onClick={() => onChoose(line)}>{picker.replace ? 'Aplicar' : 'Añadir'}</button>
    </div> : !!entries.length && <ul className="proposal-options atlas-scroll">{entries.map(item => {
      const card = details(item);
      return <li key={elementTermsKey(item)}><button type="button" onClick={() => {
        if (category === 'budget' && item.kind === 'commitment') setPicker({ ...picker, category, ministry, budget: item.topicId, quantity: 0 });
        else onChoose(item);
      }}><span><strong>{card.title}</strong>{category !== 'budget' && card.detail && <small>{card.detail}</small>}</span>
        {category !== 'budget' && card.amount && <b>{card.amount}</b>}</button></li>;
    })}</ul>}
  </section>;
}
