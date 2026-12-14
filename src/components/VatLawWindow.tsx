import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Building2, Coins, HardHat, Landmark, Minus, Plus, ScrollText, ShoppingBasket, Store, UsersRound, X, type LucideIcon } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { axisLabel, LAW_BY_ID, stanceLabel } from '../game/civicData';
import { ordinaryLawRoute } from '../game/constitution/ordinaryLaw';
import { canExerciseExecutive } from '../game/constitution/rules';
import { evaluateVatConsequences, vatForecastReference } from '../game/finance/vatConsequences';
import { billOutlook, proposalUnavailable, type GroupReaction } from '../game/legislation';
import { organizationById } from '../game/organizations';
import { parliamentaryDefeatRisk } from '../game/parliamentaryDefeats';
import { billAxis, billValue, clamp, currentValue, round3, taxActive, validValue, valueLabel } from '../game/policies';
import type { BillText, GameState } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import { LawVoteForecast } from './LawVoteForecast';
import { useDraggableWindow } from './useDraggableWindow';
import { VatLawConsequences } from './VatLawConsequences';
import './lawDossier.css';

const law = LAW_BY_ID.iva;
const control = law.control!;
const amount = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const groupIcons: Partial<Record<string, LucideIcon>> = {
  consumidores: ShoppingBasket, trabajo: HardHat, pymes: Store, empresas: Building2,
};
const reactions = {
  'A favor': { tone: 'yes', label: 'Positiva', Mark: Plus },
  'En contra': { tone: 'no', label: 'Negativa', Mark: Minus },
  'Sin decidir': { tone: 'mixed', label: 'Neutral', Mark: Minus },
} as const;

function interpretation(text: BillText, current: number): string {
  const rate = billValue(text);
  if (text.taxAction === 'suprimir') return 'Retira el impuesto general sobre las compras.';
  if (text.taxAction === 'crear' && rate === 0) return 'Restablece el impuesto con un tipo del 0 %.';
  if (rate === current) return 'Mantiene la carga vigente sobre el consumo.';
  return rate < current
    ? 'Alivia la carga fiscal sobre el consumo.'
    : 'Busca recaudar más al elevar la carga sobre el consumo.';
}

function SocialReactions({ civic, groups, onMeet }: {
  civic: GameState['civic']; groups?: GroupReaction[]; onMeet: LegislationActions['onMeet'];
}) {
  return <ul className="law-social-list" data-preview={groups ? 'active' : 'neutral'}>
    {Object.keys(law.groupEffects ?? {}).map(id => {
      const reaction = groups?.find(group => group.contact.affiliationId === id);
      const contact = reaction?.contact ?? civic.contacts.find(person =>
        person.kind === 'social' && person.affiliationId === id && !person.deceased && !person.retiredOn);
      const name = organizationById(civic, id)?.name ?? contact?.name;
      if (!name) return null;
      const Icon = groupIcons[id] ?? UsersRound;
      const stance = reaction && stanceLabel(reaction.score);
      const { tone, label, Mark } = stance ? reactions[stance === 'A favor' || stance === 'En contra' ? stance : 'Sin decidir']
        : { tone: 'mixed', label: '—', Mark: Minus };
      return <li key={id}>
        <button className="law-social-group" type="button" disabled={!contact} onClick={() => contact && onMeet(contact.id)}
          title={contact ? `Consultar a ${contact.name}` : undefined}>
          <span className="law-social-icon"><Icon size={21} aria-hidden="true" /></span>
          <span className="law-social-name">{name}</span>
          <span className="law-social-stance" data-vote={tone}>
            {reaction ? <Mark size={12} aria-hidden="true" /> : <span className="sr-only">Sin previsión</span>}{label}
          </span>
        </button>
      </li>;
    })}
  </ul>;
}

type Props = Omit<LegislationActions, 'onArticle'> & { repeal: boolean; onClose: () => void };

export function VatLawWindow({ state, repeal, onClose, onPropose, onWithdraw, onAdvance, onMeet }: Props) {
  const heading = useId();
  const summary = useId();
  const inputId = useId();
  const readingId = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLDialogElement>();
  const [edited, setEdited] = useState<number | undefined>(control.proposal);
  const { civic, politics, constitution } = state;
  const pending = civic.bills.find(bill => bill.lawId === law.id);
  const active = taxActive(civic, law.id);
  const current = currentValue(civic, law.id);
  const taxAction: BillText['taxAction'] = repeal ? 'suprimir' : active ? 'modificar' : 'crear';
  const draftRate = repeal ? 0 : edited ?? NaN;
  const text = useMemo((): BillText | undefined => pending ?? (validValue(law.id, draftRate)
    ? { lawId: law.id, amended: false, taxAction, value: draftRate } : undefined), [pending, draftRate, taxAction]);
  const rate = text ? billValue(text) : undefined;
  const removesTax = text?.taxAction === 'suprimir';
  const editable = !pending && !repeal;
  const unchanged = editable && active && rate !== undefined && Math.abs(rate - current) < .0001;
  const canEstimate = !!text && !unchanged && (!repeal || active || !!pending);
  const outlook = useMemo(() => canEstimate && text ? billOutlook({ civic, politics, constitution }, text, pending?.pledges) : undefined,
    [canEstimate, text, civic, politics, constitution, pending]);
  // The market comparison uses the day's conditions, so clock ticks within a day leave this reference intact.
  const reference = useMemo(() => vatForecastReference(state), [state.currentDate, state.playerNationId, civic, politics, constitution,
    state.leader, state.nations, state.territorialEconomy, state.exchange, state.finance, state.construction, state.enterprises]);
  const originalValue = pending ? pending.originalValue : current;
  const forecast = useMemo(() => text && outlook ? evaluateVatConsequences(reference, text, outlook, originalValue) : undefined,
    [reference, text, outlook, originalValue]);
  const impact = forecast?.annualRevenue;
  const bindingVote = !!pending || ordinaryLawRoute(state, law.id) === 'parlamento';
  const advisoryVote = !bindingVote && constitution.provisions['poder-legislativo'] === 'consultivo';
  const showParliament = bindingVote || advisoryVote;
  const reason = pending ? undefined : proposalUnavailable(state, law.id, draftRate, repeal);
  const canSubmit = !pending && !unchanged && !reason;
  const rejectionRisk = bindingVote && state.leader.popularity > 0 && !reason ? parliamentaryDefeatRisk('ley') : undefined;
  const adjust = (delta: number) => setEdited(round3(clamp((text ? draftRate : current) + delta, control.min, control.max)));

  useEffect(() => {
    const node = windowRef.current;
    node?.showModal();
    return () => node?.close();
  }, [windowRef]);

  return createPortal(<dialog ref={windowRef} className="law-dossier" aria-labelledby={heading} aria-describedby={summary}
    onCancel={event => { event.preventDefault(); onClose(); }} data-map-ui="true">
    <header className="law-dossier-header" {...dragHandle}>
      <span className="law-seal" aria-hidden="true"><ScrollText size={22} strokeWidth={1.5} /></span>
      <div>
        <p>Proyecto de ley</p>
        <h2 id={heading}>{law.title}</h2>
      </div>
      <button className="law-close" type="button" aria-label="Cerrar ficha del IVA" onClick={onClose}><X size={21} aria-hidden="true" /></button>
    </header>

    <form className="law-dossier-form" noValidate onSubmit={event => {
      event.preventDefault();
      if (canSubmit) onPropose(law.id, draftRate, repeal);
    }}>
      <div className="law-dossier-body atlas-scroll">
        <p id={summary} className="law-summary">{law.summary}</p>
        <div className="law-current">
          <span>Tipo vigente</span>
          <strong>{active ? valueLabel(law.id, current) : 'Sin instaurar'}</strong>
        </div>

        <div className="law-briefing">
          <section className="law-proposal" aria-label="Propuesta">
            {editable ? <>
              <label htmlFor={inputId} className="law-proposal-label">Tipo propuesto</label>
              <div className="law-rate-controls">
                <button type="button" aria-label="Reducir el IVA" disabled={rate === control.min} onClick={() => adjust(-control.step)}><Minus size={17} aria-hidden="true" /></button>
                <div className="law-rate">
                  <input id={inputId} type="number" inputMode="decimal" min={control.min} max={control.max} step={control.step}
                    value={edited ?? ''} aria-invalid={!text || undefined} aria-describedby={readingId}
                    onChange={event => setEdited(event.currentTarget.value === '' ? undefined : event.currentTarget.valueAsNumber)} />
                  <span aria-hidden="true">{control.unit}</span>
                </div>
                <button type="button" aria-label="Aumentar el IVA" disabled={rate === control.max} onClick={() => adjust(control.step)}><Plus size={17} aria-hidden="true" /></button>
              </div>
            </> : <>
              <span className="law-proposal-label">{pending ? 'Propuesta en trámite' : 'Propuesta'}</span>
              <strong className="law-rate-static">{removesTax ? 'Suprimir el IVA' : valueLabel(law.id, rate!)}</strong>
              {pending && <p className="law-plenary-date" role="status">Pleno del {formatCalendarDateShort(pending.voteDate)}{pending.amended && ' · Texto negociado'}</p>}
            </>}
            <div id={readingId} className="law-reading">
              {unchanged ? <div className="law-unchanged" role="status"><strong>Sin cambios</strong><span>Este es el valor actual</span></div>
                : text ? <p>{rate !== current && <strong>{axisLabel(billAxis(text, civic))} · </strong>}{interpretation(text, current)}</p>
                : <p>{`Introduce un tipo entre ${control.min} y ${control.max} %, en incrementos de ${valueLabel(law.id, control.step)}.`}</p>}
            </div>
            <div className="law-impact" aria-live="polite">
              <span className="law-impact-title"><Coins size={15} aria-hidden="true" /> Impacto fiscal anual estimado</span>
              <strong data-vote={impact === undefined || impact === 0 ? 'mixed' : impact > 0 ? 'yes' : 'no'}
                aria-label={impact === undefined ? 'Sin estimación fiscal' : undefined}>
                {impact === undefined ? '—' : <>{amount.format(impact * 1000)} <span>millones USD</span></>}
              </strong>
              <span className="law-impact-note" title={reference.fiscalBasis?.opening ? 'Base estimada del mes de apertura' : undefined}>
                A actividad económica constante
              </span>
            </div>
          </section>

          <VatLawConsequences forecast={forecast} />
        </div>

        <section className="law-vote-section" aria-label="Votación parlamentaria">
          <h3>{advisoryVote ? 'Posición consultiva del Parlamento' : showParliament ? 'Estimación de voto en el Parlamento' : 'Trámite legislativo'}</h3>
          {!showParliament ? <p className="law-empty">La Constitución permite la aprobación directa por el Ejecutivo.</p>
            : politics.totalSeats <= 0 ? <p className="law-empty">El Parlamento carece de miembros.</p>
            : <LawVoteForecast politics={politics} vote={outlook?.result} binding={bindingVote} rejectionRisk={rejectionRisk}
              representativeFor={partyId => civic.contacts.find(person => person.postId === `parlamentario-${partyId}`)?.id}
              onMeet={onMeet} />}
        </section>

        <section className="law-society" aria-label="Reacciones sociales">
          <h3>Sociedad</h3>
          <p>Reacción estimada de los colectivos más afectados</p>
          <SocialReactions civic={civic} groups={outlook?.groups} onMeet={onMeet} />
        </section>
      </div>

      <footer className="law-dossier-footer">
        {pending ? <>
          <button type="button" className="law-secondary" disabled={!canExerciseExecutive(state)} onClick={() => onWithdraw(pending.id)}>Retirar propuesta</button>
          <button type="button" className="law-primary" onClick={() => { onClose(); onAdvance(pending.id); }}>Ir al pleno <ArrowRight size={17} aria-hidden="true" /></button>
        </> : <>
          {reason && text && !unchanged && <p className="law-blocker" role="status">{reason}</p>}
          <button className="law-primary" type="submit" disabled={!canSubmit}>
            <Landmark size={17} aria-hidden="true" />
            {bindingVote ? 'Presentar la propuesta al Parlamento' : 'Aprobar por el Ejecutivo'}
          </button>
        </>}
      </footer>
    </form>
  </dialog>, document.body);
}
