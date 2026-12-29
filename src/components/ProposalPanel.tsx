import { useState, type ReactNode } from 'react';
import { ArrowDownUp, Banknote, BriefcaseBusiness, CalendarClock, Check, CircleHelp, FileKey, Flag, Handshake, Landmark, Megaphone, MessageSquareQuote,
  Package, Pencil, Plus, Scale, ScrollText, Send, ShieldAlert, Users, X } from 'lucide-react';
import { commitmentActionLabel } from '../game/commitmentActions';
import { representedCountries, type InternationalTerms, type SupplyTerm } from '../game/diplomacy/agreements';
import type { TradeIntent } from '../game/exchange/types';
import { AgreementCommitment } from './CommitmentsPanel';
import { CommitmentLink, CommitmentTerms } from './CommitmentTerms';
import { answerProposal, changeProposalElement, hasExactCounter, isOriginalIncomingOffer, leaveProposal, negotiationFor, newProposal, openCommitmentProposal,
  proposalActionUnavailable, proposalChoiceIssue, proposalChoices, proposalConfirmationKey, proposalContext, proposalMinutes, proposalSource,
  receivedCommitmentOffers, remainingTalk, replacementFor } from '../game/proposals';
import { elementGoal, elementTermsKey, isSubstantive, proposalCard, proposalCardContext } from '../game/proposals/catalog';
import { canReportNegotiationConduct } from '../game/proposals/conduct';
import { evaluateProposalLaw, lawForParticipant } from '../game/proposals/law';
import { internationalCategory } from '../game/proposals/internationalTerms';
import { estateExchangeLabel, type ProposalElement, type ProposalSide } from '../game/proposals/model';
import type { GameState, PoliticalContact } from '../game/types';
import { Explain } from './Explain';
import { InternationalCategories, InternationalDealEditor, type InternationalCategory } from './InternationalDealEditor';
import { ProposalPicker } from './ProposalPicker';
import type { FinanceUpdate } from './PublicFinance';
import './proposals.css';

const icons = {
  appointment: BriefcaseBusiness, commitment: ScrollText, parliament: Landmark,
  'public-support': Megaphone, affiliation: Flag, mobilization: Users, extension: CalendarClock, ideology: MessageSquareQuote,
  money: Banknote, asset: Package, secret: FileKey, initiative: ScrollText, international: Handshake,
} as const;
const statuses = {
  contraoferta: 'Contraoferta', aceptada: 'Acuerdo alcanzado', rechazada: 'Propuesta rechazada',
  abandonada: 'Propuesta retirada', agotada: 'Negociación agotada', cerrada: 'Negociación cerrada',
};
const columns: ProposalSide[] = ['offered', 'requested'];
const sameSubject = (a: ProposalElement, b: ProposalElement) => isSubstantive(a) && isSubstantive(b)
  ? elementGoal(a) === elementGoal(b) : a.kind === b.kind;

interface Picker {
  side: ProposalSide;
  replace?: string;
}

export function ProposalPanel({ state, person, update, showCommitments, showAgreement, appointmentWarning, tradeIntent, suspended, openProduct }: {
  state: GameState; person: PoliticalContact; update: FinanceUpdate; showCommitments: (id: string) => void;
  showAgreement?: (id: string) => void; appointmentWarning?: ReactNode;
  tradeIntent?: TradeIntent; suspended?: boolean; openProduct?: (id: string, partner: string, direction: TradeIntent['direction']) => void;
}) {
  const [picker, setPicker] = useState<Picker>();
  const [internationalPicker, setInternationalPicker] = useState<{ category: InternationalCategory; editing?: Picker; intent?: TradeIntent } | undefined>(
    () => tradeIntent ? { category: 'trade', intent: tradeIntent } : undefined);
  const [confirmation, setConfirmation] = useState<{ action: 'send' | 'accept'; key: string }>();
  const context = proposalContext(state, person.id);
  if (!context) return <p className="proposal-empty">Esta reunión no permite negociar en este momento.</p>;
  const row = negotiationFor(context);
  const source = proposalSource(context, row);
  const offered = receivedCommitmentOffers(context);
  const exact = hasExactCounter(row);
  const incoming = isOriginalIncomingOffer(row);
  const editable = !row.response || row.response.status === 'contraoferta';
  const gate = proposalActionUnavailable(context, row, exact ? 'accept' : 'send');
  const primary = exact ? 'accept' : 'send';
  const cost = proposalMinutes(context, row);
  const law = evaluateProposalLaw(row.terms);
  const personalLaw = lawForParticipant(law, 'offered');
  const key = proposalConfirmationKey(row);
  const incumbent = replacementFor(row);
  const incumbentName = incumbent && state.civic.contacts.find(contact => contact.id === incumbent)?.name;
  const confirmed = confirmation?.action === primary && confirmation.key === key;
  const replace = picker?.replace && row.terms[picker.side].find(item => elementTermsKey(item) === picker.replace);
  const options = picker && editable ? proposalChoices(context, row, picker.side, replace || undefined).filter(item => item.kind !== 'international') : [];
  const label = row.disposition <= 0 || row.round >= row.roundLimit ? 'Agotada'
    : row.roundLimit - row.round === 1 ? 'Última oportunidad' : row.disposition < 34 ? 'Baja' : row.disposition < 66 ? 'Moderada' : 'Alta';
  const shownMargin = { Agotada: 0, 'Última oportunidad': 15, Baja: 30, Moderada: 60, Alta: 90 }[label];
  const hasTerms = row.terms.offered.length + row.terms.requested.length > 0;
  const agreement = row.response?.status === 'aceptada' ? row.agreements.at(-1) : undefined;
  const commitmentIds = agreement?.commitmentIds ?? (agreement?.commitmentId ? [agreement.commitmentId] : []);
  const agreementCommitments = commitmentIds.flatMap(id => state.civic.interlocution?.commitments.find(record => record.id === id) ?? []);
  const pending = agreementCommitments.filter(record => record.status === 'aceptado').length;
  const closure = agreementCommitments.some(record => record.status === 'incumplido') ? 'Uno de los compromisos quedó incumplido.'
    : agreementCommitments.some(record => record.status === 'sin efecto') ? 'Una de las obligaciones quedó sin efecto.'
      : agreementCommitments.length && !pending ? 'Se han cumplido todos los compromisos.' : undefined;
  const exchangeLabel = !row.response || agreement || row.counter ? estateExchangeLabel(row.terms) : undefined;
  const sideLabel = (side: ProposalSide) => side === 'offered' ? 'Tú ofreces'
    : person.foreignOffice ? 'La otra parte ofrece' : person.gender === 'f' ? 'Ella ofrece' : 'Él ofrece';
  const mayReadOffer = !row.counter && (!!row.response || !hasTerms);
  const reportId = row.counter?.offenceId;
  const choices = editable ? { offered: proposalChoices(context, row, 'offered'), requested: proposalChoices(context, row, 'requested') }
    : { offered: [], requested: [] };
  const partners = representedCountries(state, person);
  const editing = internationalPicker?.editing;
  const internationalReplace = editing && row.terms[editing.side].find((item): item is InternationalTerms => item.kind === 'international' && elementTermsKey(item) === editing.replace);
  const supplies = [...choices.offered, ...choices.requested].filter((item): item is SupplyTerm => item.kind === 'international' && item.act === 'suministro');
  const internationalSide = (item: InternationalTerms): ProposalSide => editing?.side ?? (item.act === 'suministro' && item.delivery.direction === 'exportacion' ? 'offered' : 'requested');

  function choose(side: ProposalSide, item?: ProposalElement, replacing?: ProposalElement) {
    setPicker(undefined);
    setInternationalPicker(undefined);
    setConfirmation(undefined);
    update(current => changeProposalElement(current, person.id, side, item, replacing && elementTermsKey(replacing)));
  }

  function answer() {
    if (gate) return;
    setPicker(undefined);
    if ((incumbent || law) && !confirmed) return setConfirmation({ action: primary, key });
    setConfirmation(undefined);
    update(current => answerProposal(current, person.id, primary, incumbent || undefined, confirmed && law ? key : undefined));
  }

  return <section className="proposal-sheet" aria-label="Negociaciones">
    <div className="proposal-meter-line">
      <Explain title="Margen para seguir negociando" content={<span className="tooltip-copy">
        La relación y los compromisos anteriores influyen en las ganas de negociar. Presentar condiciones pone a prueba su paciencia, sobre todo si se alejan de sus intereses. Consultar o editar el borrador es gratuito.
      </span>}>
        <span className="proposal-meter-title"><Handshake size={16} aria-hidden="true" />Disposición a negociar</span>
      </Explain>
      <span className="proposal-meter" data-low={shownMargin <= 30} aria-hidden="true">
        <span style={{ inlineSize: `${shownMargin}%` }} />
      </span>
      <strong>{label}</strong>
    </div>
    {row.response && <div className="proposal-response" data-status={row.response.status} role="status">
      {row.response.status === 'aceptada' ? <Check size={17} aria-hidden="true" /> : row.response.status === 'contraoferta'
        ? <ArrowDownUp size={17} aria-hidden="true" /> : <MessageSquareQuote size={17} aria-hidden="true" />}
      <div className="proposal-response-content"><strong>{incoming ? 'Propuesta recibida' : statuses[row.response.status]}</strong>
        <p>{row.response.reply}</p>
        {agreement && exchangeLabel && <p className="commitment-note">{exchangeLabel}</p>}
        {!!pending && <p className="commitment-note">{pending === 1 ? 'Queda un compromiso pendiente.' : `Quedan ${pending} compromisos pendientes.`}</p>}
        {closure && <p className="commitment-note">{closure}</p>}
        {agreementCommitments.map(record => <AgreementCommitment key={record.id} state={state} row={record} onContinue={() => showCommitments(record.id)} />)}
        {showAgreement && agreement?.references?.filter(reference => reference.kind === 'trade-agreement').map(reference =>
          <button key={reference.id} type="button" className="civic-action" onClick={() => showAgreement(reference.id)}>
            <ScrollText size={14} aria-hidden="true" /> Consultar el acuerdo internacional
          </button>)}
      </div>
    </div>}
    {offered.length > 0 && !row.sourceCommitmentId && <div className="proposal-incoming">
      <small>Propuestas recibidas</small>
      {offered.map(offer => <button key={offer.id} type="button" className="civic-action" disabled={!mayReadOffer}
        title={mayReadOffer ? undefined : 'Resuelve o retira la propuesta actual para abrir esta oferta.'} onClick={() => {
        setPicker(undefined);
        setConfirmation(undefined);
        update(current => openCommitmentProposal(current, person.id, offer.id));
      }}><ScrollText size={14} aria-hidden="true" />{commitmentActionLabel(state, offer.topic, offer.condition)}</button>)}
    </div>}
    {editable && partners.length > 0 && <InternationalCategories onSelect={category => {
      setPicker(undefined);
      setConfirmation(undefined);
      setInternationalPicker({ category });
    }} />}
    <div className="proposal-columns">
      {columns.map(side => {
        const fresh = choices[side].filter(item => item.kind !== 'international');
        const visible = row.terms[side];
        const previous = row.counter?.previous[side] ?? [];
        const removed = previous.filter(item => !visible.some(next => sameSubject(item, next)));
        return <section className="proposal-column" key={side} aria-label={sideLabel(side)}>
          <h3>{sideLabel(side)}</h3>
          {visible.map(item => {
            const termsSource = source ?? (item.kind === 'commitment' ? agreementCommitments.find(record => record.topic.id === item.topicId) : undefined);
            const card = proposalCard(context, item, termsSource, side);
            const Icon = card.condition?.kind === 'allocation' ? Banknote : icons[item.kind];
            const before = previous.find(candidate => sameSubject(candidate, item));
            const changed = !!row.counter && !previous.some(candidate => elementTermsKey(candidate) === elementTermsKey(item));
            const configurable = editable && (item.kind === 'international'
              ? item.act === 'suministro' || 'months' in item : proposalChoices(context, row, side, item).length > 0);
            const oldCard = changed && before ? proposalCard(context, before, source, side) : undefined;
            const showTerms = item.kind === 'commitment' && card.condition && !termsSource?.acceptedOn;
            return <article className="proposal-item" key={elementTermsKey(item)} data-changed={changed}>
              <span className="proposal-item-icon"><Icon size={17} aria-hidden="true" /></span>
              <div className="proposal-item-text">
                <span className="proposal-item-type">{proposalCardContext(card)}</span>
                <strong>{card.title}</strong>
                {!showTerms && card.amount && <b className="proposal-amount">{card.amount}</b>}
                {!showTerms && card.detail && <small>{card.detail}</small>}
                {changed && <small className="proposal-change">{oldCard ? `Antes: ${oldCard.title}${oldCard.amount ? ', ' + oldCard.amount : ''}${oldCard.detail ? ', ' + oldCard.detail : ''}` : 'Condición añadida'}</small>}
              </div>
              <div className="proposal-item-actions">
                {card.explanation && <Explain title={card.title} content={<span className="tooltip-copy">{card.explanation}</span>}>
                  <span className="proposal-help" aria-label={`Información sobre ${card.title}`}><CircleHelp size={15} aria-hidden="true" /></span>
                </Explain>}
                {configurable && <button type="button" className="proposal-icon-button" aria-label={`Modificar ${card.title}`} onClick={() => {
                  setConfirmation(undefined);
                  const editing = { side, replace: elementTermsKey(item) };
                  if (item.kind === 'international') {
                    setPicker(undefined);
                    setInternationalPicker({ category: internationalCategory(state, item), editing });
                  } else setPicker(editing);
                }}><Pencil size={14} aria-hidden="true" /></button>}
                {editable && <button type="button" className="proposal-icon-button" aria-label={`Quitar ${card.title}`} onClick={() => choose(side, undefined, item)}>
                  <X size={15} aria-hidden="true" />
                </button>}
              </div>
              {showTerms && card.condition && <div className="proposal-item-terms"><CommitmentTerms state={state} condition={card.condition} topic={card.detail} /></div>}
              {agreement && item.kind === 'parliament' && card.condition && <div className="proposal-item-terms">
                <CommitmentLink state={state} condition={card.condition} confirmation />
              </div>}
            </article>;
          })}
          {removed.map(item => <small className="proposal-change" key={elementTermsKey(item)}>Condición retirada: {proposalCard(context, item, source, side).title}</small>)}
          {!visible.length && <span className="proposal-empty-side">{side === 'offered' ? 'Por tu parte, ninguna condición' : 'Por su parte, ninguna condición'}
            {editable && !fresh.length && !partners.length && <Explain title="Condiciones disponibles" content="En esta reunión no hay más actuaciones disponibles para esta parte.">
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
    {editable && exchangeLabel && <p className="proposal-note">{exchangeLabel}</p>}
    {picker && options.length > 0 && <ProposalPicker key={picker.replace ?? picker.side} state={state} sideLabel={sideLabel(picker.side)}
      options={options} replacing={replace || undefined}
      details={item => proposalCard(context, item, source, picker.side)} onCancel={() => setPicker(undefined)}
      issue={item => proposalChoiceIssue(context, row, picker.side, item, replace || undefined)}
      onChoose={item => choose(picker.side, item, replace || undefined)} />}
    {editable && internationalPicker && partners.length > 0 && <InternationalDealEditor state={state}
      key={editing?.replace ?? internationalPicker.category} category={internationalPicker.category} partners={partners} suspended={suspended}
      preferredPartner={context.meeting.meeting?.diplomaticPartner} intent={internationalPicker.intent} replacing={internationalReplace}
      supplies={supplies} detail={item => proposalCard(context, item, source, internationalSide(item))}
      issue={item => row.sourceCommitmentId && !source ? 'La oferta que abrió la negociación ya no está disponible.'
        : proposalChoiceIssue(context, row, internationalSide(item), item, internationalReplace)}
      onChoose={item => choose(internationalSide(item), item, internationalReplace)} onClose={() => setInternationalPicker(undefined)} onProduct={openProduct} />}
    {!hasTerms && !row.response && !options.length && !columns.some(side => choices[side].some(isSubstantive)) &&
      <p className="proposal-empty">No hay actuaciones disponibles con este interlocutor en este momento.</p>}
    {editable && appointmentWarning && row.terms.offered.some(item => item.kind === 'appointment' && item.postId.startsWith('ministro-')) &&
      <p className="proposal-note">{appointmentWarning}</p>}
    {gate && !row.response && hasTerms && <p className="proposal-note">{gate}</p>}
    {gate && row.counter && <p className="proposal-note">{gate}</p>}
    {confirmed && law && <div className="proposal-legal" role="alert">
      <ShieldAlert size={20} aria-hidden="true" />
      <div><strong>La propuesta incluye una actuación ilegal</strong><p>{law.warning}</p>
        <p>{personalLaw ? (primary === 'send' ? 'Presentarla puede constituir un delito aunque la otra parte la rechace. ' : 'Aceptar estas condiciones puede tener consecuencias penales. ')
          + 'Aumentará tu corrupción real. La otra parte puede denunciar lo ocurrido y, si llega a conocerse, puede perjudicarte políticamente.'
          : 'La amenaza procede de la otra parte. Puedes rechazar la oferta y denunciar lo ocurrido.'}</p>
      </div>
    </div>}
    {confirmed && incumbentName && <p className="proposal-note">{exact
      ? `Si aceptas el acuerdo, ${incumbentName} dejará el cargo.`
      : `Si la otra parte acepta la propuesta, ${incumbentName} dejará el cargo.`}</p>}
    <div className="proposal-footer">
      {reportId && canReportNegotiationConduct(state, reportId) && <button type="button" className="civic-action" onClick={() => {
        setPicker(undefined); setConfirmation(undefined); update(current => leaveProposal(current, person.id, true, reportId));
      }}><Scale size={15} aria-hidden="true" />Rechazar y denunciar</button>}
      {row.counter && <button type="button" className="civic-action" onClick={() => {
        setPicker(undefined); setConfirmation(undefined); update(current => leaveProposal(current, person.id, true));
      }}>Rechazar</button>}
      {editable && !row.counter && hasTerms && <button type="button" className="civic-action" onClick={() => {
        setPicker(undefined); setConfirmation(undefined); update(current => leaveProposal(current, person.id));
      }}>Descartar borrador</button>}
      {confirmed && <button type="button" className="civic-action" onClick={() => setConfirmation(undefined)}>Cancelar confirmación</button>}
      {(!row.response || row.counter) && <button type="button" className="civic-primary proposal-submit" disabled={!!gate} onClick={answer}>
        {exact ? <Check size={16} aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
        {confirmed ? exact ? 'Confirmar acuerdo' : 'Confirmar envío' : exact ? incoming ? 'Aceptar oferta' : 'Aceptar contraoferta'
          : row.counter ? 'Enviar contraoferta' : 'Enviar propuesta'}{cost > 0 && ` · ${cost} min`}
      </button>}
      {row.response && !row.counter && !remainingTalk(row) && <button type="button" className="civic-primary proposal-submit" onClick={() => {
        setPicker(undefined); setConfirmation(undefined); update(current => newProposal(current, person.id));
      }}><Plus size={16} aria-hidden="true" />Nueva propuesta</button>}
    </div>
  </section>;
}
