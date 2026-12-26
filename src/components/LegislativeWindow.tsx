import { useId, useMemo, useState } from 'react';
import { ArrowRight, Building2, Check, Coins, HardHat, Landmark, Minus, Plus, ShoppingBasket, Store, UsersRound, type LucideIcon } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { axisLabel, LAW_BY_ID, lawIssueWeights, stanceLabel } from '../game/civicData';
import { articleLabel } from '../game/constitution/catalog';
import { constitutionalLawConflict, ordinaryLawRoute, organizationRegulation } from '../game/constitution/ordinaryLaw';
import { canExerciseExecutive } from '../game/constitution/rules';
import { evaluateVatConsequences, vatForecastReference } from '../game/finance/vatConsequences';
import { TAX_BASES } from '../game/finance/catalog';
import { PRESIDENTIAL_REMUNERATION, SALARY_EDITOR_STEP } from '../game/finance/remunerationLaw';
import { evaluateLawForecast, lawForecastReference } from '../game/lawForecast';
import { billOutlook, proposalUnavailable, type GroupReaction } from '../game/legislation';
import { ordinaryLawWait } from '../game/legislativeStability';
import { organizationById } from '../game/organizations';
import { parliamentaryDefeatRisk } from '../game/parliamentaryDefeats';
import { billAxis, billValue, changedProvisions, clamp, currentProvisions, currentValue, round3, taxActive, taxProposal, validValue, valueLabel } from '../game/policies';
import { EMERGENCY_EXTENSION } from '../game/interior/laws';
import { JUDGE_GOAL, JUSTICE_FRAMEWORKS } from '../game/justice/laws';
import { interiorProfile } from '../game/interior/profile';
import type { BillText, GameState } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import { LawDossierDialog } from './LawDossierDialog';
import { useLegislativeDraft } from './legislativeDrafts';
import { LawHistoryWindow } from './LawHistoryWindow';
import { LawVoteForecast } from './LawVoteForecast';
import { LegislativeWaitNotice } from './LegislativeWaitNotice';
import { VatLawConsequences } from './VatLawConsequences';
import { ForecastConsequences } from './ForecastConsequences';
import { Explain, ModifierRows } from './Explain';
import { InteriorCapacityNotes } from './InteriorCapacityNotes';
import { CourtStaffNotes } from './JusticeIndicators';
import { PresidentialPayDetails } from './PresidentialPayDetails';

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
  if (text.lawId !== 'iva') {
    if (text.taxAction === 'suprimir') return 'La figura dejaría de cobrarse si se aprueba.';
    if (text.taxAction === 'crear') return 'La figura empezaría a cobrarse si se aprueba.';
    if (!LAW_BY_ID[text.lawId].control || LAW_BY_ID[text.lawId].control?.variants)
      return 'Se sustituiría la disposición vigente por la opción propuesta.';
    return 'El nuevo valor sustituiría al vigente.';
  }
  if (text.taxAction === 'suprimir') return 'Retira el impuesto general sobre las compras.';
  if (text.taxAction === 'crear') return 'Vuelve a aplicar el impuesto general sobre las compras.';
  if (rate === current) return 'Mantiene la carga vigente sobre el consumo.';
  return rate < current
    ? 'Alivia la carga fiscal sobre el consumo.'
    : 'Busca recaudar más al elevar la carga sobre el consumo.';
}

function SocialReactions({ civic, groups, onMeet, lawId }: {
  civic: GameState['civic']; groups?: GroupReaction[]; onMeet: LegislationActions['onMeet']; lawId: string;
}) {
  const law = LAW_BY_ID[lawId];
  const explicit = Object.keys(law.groupEffects ?? {});
  const interested = explicit.length ? explicit : civic.contacts.filter(person => person.kind === 'social' && !person.retiredOn && !person.deceased)
    .map(person => {
      const org = organizationById(civic, person.affiliationId);
      const interest = org && org.category !== 'medio' ? lawIssueWeights(law).reduce((sum, [issue, weight]) =>
        sum + weight * Math.abs(org.interests[issue] ?? 0), 0) * org.reach : 0;
      return { id: person.affiliationId, interest };
    }).filter(row => row.interest > 0).sort((a, b) => b.interest - a.interest).slice(0, 4).map(row => row.id);
  return <ul className="law-social-list" data-preview={groups ? 'active' : 'neutral'}>
    {[...new Set(interested)].map(id => {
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
          <Explain title={name} focusable={false} content={reaction
            ? <><span className="tooltip-copy">{reaction.reason}</span><ModifierRows modifiers={reaction.modifiers} /></>
            : <span className="tooltip-copy">Cuando se concrete una propuesta, podrá consultar la reacción prevista de este colectivo.</span>}>
            <span className="law-social-stance" data-vote={tone}>
              {reaction ? <Mark size={12} aria-hidden="true" /> : <span className="sr-only">Sin previsión</span>}{label}
            </span>
          </Explain>
        </button>
      </li>;
    })}
  </ul>;
}

type Props = LegislationActions & { lawId: string; repeal: boolean; onClose: () => void };

export function LegislativeWindow({ state, lawId, repeal, onClose, onPropose, onWithdraw, onAdvance, onMeet, onArticle }: Props) {
  const law = LAW_BY_ID[lawId];
  const control = law.control;
  const composite = law.provisions;
  const indexToAgents = law.id === 'plantilla-policia' ? (interiorProfile(state.playerNationId)?.officers ?? 100) / 100 : 1;
  const controlUnit = law.id === 'plantilla-policia' ? 'agentes' : control?.unit;
  const vat = lawId === 'iva';
  const salary = lawId === PRESIDENTIAL_REMUNERATION;
  const tax = Object.hasOwn(TAX_BASES, lawId);
  const summary = useId();
  const inputId = useId();
  const readingId = useId();
  const [historyOpen, setHistoryOpen] = useState(false);
  const { civic, politics, constitution } = state;
  const pending = civic.bills.find(bill => bill.lawId === law.id);
  const active = taxActive(civic, law.id);
  const current = currentValue(civic, law.id);
  const currentOptions = useMemo(() => composite ? currentProvisions(civic, law.id) : undefined, [civic, composite, law.id]);
  const lastDossier = civic.history.filter(bill => bill.lawId === law.id).at(-1)?.id;
  const { draft, change, clear } = useLegislativeDraft(lawId, JSON.stringify([current, active, currentOptions, pending?.id, lastDossier]),
    control?.variants ? undefined : salary || law.id === JUDGE_GOAL ? current : control?.proposal ?? 1);
  const { value: edited, provisions: provisionEdits } = draft;
  const setEdited = (value: number | undefined) => change(previous => ({ ...previous, value }));
  const currentLabel = composite ? composite.length + ' disposiciones vigentes'
    : indexToAgents !== 1 ? (current * indexToAgents).toLocaleString('es-ES') + ' agentes de objetivo'
    : tax && !active ? civic.enacted[law.policyId] ? 'Suprimido' : 'Sin instaurar'
    : !control && current === 0 ? 'Sin medida promulgada' : valueLabel(law.id, current);
  const proposed = control?.variants ? edited ?? current : edited;
  const draftRate = repeal ? 0 : proposed ?? NaN;
  const text = useMemo((): BillText | undefined => {
    if (pending) return taxProposal(civic, pending);
    if (currentOptions) return { lawId: law.id, amended: false, provisions: { ...currentOptions, ...provisionEdits }, previousProvisions: currentOptions };
    return !control || validValue(law.id, draftRate) ? taxProposal(civic, { lawId: law.id, amended: false, value: draftRate }) : undefined;
  }, [pending, draftRate, civic, control, law.id, currentOptions, provisionEdits]);
  const rate = text ? billValue(text) : undefined;
  const removesTax = text?.taxAction === 'suprimir';
  const editable = !pending && !repeal;
  const unchanged = editable && !!text && (composite ? changedProvisions(text).length === 0 : rate !== undefined && Math.abs(rate - current) < .0001);
  const canEstimate = !!text && !unchanged && (!repeal || active || !!pending);
  const outlook = useMemo(() => canEstimate && text ? billOutlook({ civic, politics, constitution,
    ...(salary && { currentDate: state.currentDate, territorialEconomy: state.territorialEconomy }) }, text, pending?.pledges) : undefined,
    [canEstimate, text, civic, politics, constitution, pending, salary, salary ? state.currentDate : undefined,
      salary ? state.territorialEconomy : undefined]);
  // The market comparison uses the day's conditions, so clock ticks within a day leave this reference intact.
  const reference = useMemo(() => vat ? vatForecastReference(state) : undefined, [vat, state.currentDate, state.playerNationId, civic, politics, constitution,
    state.leader, state.nations, state.territorialEconomy, state.exchange, state.finance, state.construction, state.enterprises, state.transport]);
  const generic = useMemo(() => vat || salary ? undefined : lawForecastReference(state, lawId), [vat, salary, lawId, state.currentDate, state.playerNationId, civic, politics,
    constitution, state.leader, state.nations, state.territorialEconomy, state.exchange, state.finance, state.construction, state.enterprises, state.transport,
    state.interior, state.justice, state.regionControllers]);
  const originalValue = pending?.originalValue ?? current;
  const forecast = useMemo(() => reference && text && outlook ? evaluateVatConsequences(reference, text, outlook, originalValue) : undefined,
    [reference, text, outlook, originalValue]);
  const impactForecast = useMemo(() => generic && text && outlook ? evaluateLawForecast(generic, text, outlook, originalValue) : undefined,
    [generic, text, outlook, originalValue]);
  const impact = vat ? forecast?.annualRevenue : impactForecast?.spending ?? impactForecast?.revenue;
  const spending = impactForecast?.spending !== undefined;
  const conflict = text && constitutionalLawConflict(state, text);
  const execution = civic.policyExecution[law.policyId];
  const bindingVote = !!pending || ordinaryLawRoute(state, law.id) === 'parlamento';
  const canPropose = canExerciseExecutive(state);
  const advisoryVote = !law.administrative && !bindingVote && constitution.provisions['poder-legislativo'] === 'consultivo';
  const showParliament = bindingVote || advisoryVote;
  const reason = pending ? undefined : proposalUnavailable(state, law.id, composite ? undefined : draftRate, repeal, text?.provisions);
  const wait = pending || law.administrative || law.id === EMERGENCY_EXTENSION ? undefined : ordinaryLawWait(state, law.id);
  const canSubmit = !pending && !unchanged && !reason;
  const rejectionRisk = bindingVote && state.leader.popularity > 0 && !reason ? parliamentaryDefeatRisk('ley') : undefined;
  const organizationAuthority = law.id === 'regulacion-organizaciones' ? organizationRegulation(state).authority : undefined;
  const meet = (id: string) => { onClose(); onMeet(id); };
  const adjust = (direction: number) => {
    if (!control) return;
    const from = text ? draftRate : current;
    if (salary) { setEdited(clamp(from + direction * SALARY_EDITOR_STEP, control.min, control.max)); return; }
    const min = control.minimumActive;
    if (min !== undefined && direction > 0 && from === 0) { setEdited(min); return; }
    if (min !== undefined && direction < 0 && from === min) { setEdited(0); return; }
    setEdited(round3(clamp(from + direction * control.step, control.min, control.max)));
  };

  return <><LawDossierDialog title={law.title} label={law.administrative ? 'Actuación administrativa' : 'Proyecto de ley'} closeLabel={vat ? 'Cerrar ficha del IVA' : 'Cerrar ficha legislativa'} describedBy={summary} onClose={onClose} className={salary ? 'salary-dossier' : undefined}>
    <form className="law-dossier-form" noValidate onSubmit={event => {
      event.preventDefault();
      if (canSubmit) {
        clear();
        onPropose(law.id, composite ? undefined : draftRate, repeal, text?.provisions);
      }
    }}>
      <div className="law-dossier-body atlas-scroll">
        <p id={summary} className="law-summary">{law.summary}</p>
        {!canPropose && <p className="law-summary" role="status">Puede consultar el expediente y las alternativas disponibles, pero corresponde al Gobierno en ejercicio presentar la propuesta.</p>}
        <div className="law-current">
          <span>{salary ? 'Sueldo anual vigente' : tax ? 'Tipo vigente' : 'Situación vigente'}</span>
          <Explain title="Situación vigente" content={<span className="tooltip-copy">
            {civic.enacted[law.policyId]?.lawId === lawId ? 'Último texto aprobado en esta partida.' : 'Corresponde a la situación al comienzo de la campaña.'}
            {execution && ' La Administración todavía está poniendo en práctica la medida aprobada.'}
          </span>}><strong>{currentLabel}</strong></Explain>
        </div>

        <div className="law-briefing">
          <section className="law-proposal" aria-label="Propuesta">
            {composite ? <fieldset className="interior-provisions">
              <legend className="law-proposal-label">{pending ? 'Disposiciones en trámite' : 'Régimen por sustancia'}</legend>
              {composite.map(row => <label className="interior-provision" key={row.id}><span>{row.label}
                <small>Vigente · {row.options[currentOptions?.[row.id] ?? row.baseline]}</small></span>
                <select className="civic-select" aria-label={'Régimen de ' + row.label} disabled={!editable}
                  value={text?.provisions?.[row.id] ?? row.baseline}
                  onChange={event => {
                    const value = Number(event.currentTarget.value);
                    change(previous => ({ ...previous, provisions: { ...previous.provisions, [row.id]: value } }));
                  }}>
                  {row.options.map((option, index) => <option key={option} value={index}>{option}</option>)}
                </select>
              </label>)}
              {pending && <p className="law-plenary-date" role="status">Pleno del {formatCalendarDateShort(pending.voteDate)}</p>}
            </fieldset> : editable && control?.variants ? <fieldset className="law-option-controls">
              <legend className="law-proposal-label">Régimen propuesto</legend>
              {control.variants.map((variant, index) => <label key={variant} className="law-option">
                <input type="radio" name={inputId} value={index} checked={draftRate === index} onChange={() => setEdited(index)} />
                <span>{variant}</span>
                {current === index && <span className="law-option-current"><Check size={14} aria-hidden="true" />Vigente</span>}
              </label>)}
            </fieldset> : editable && control ? <>
              <label htmlFor={inputId} className="law-proposal-label">{salary ? 'Sueldo anual propuesto' : tax ? 'Tipo propuesto' : 'Valor propuesto'}</label>
              <div className="law-rate-controls">
                <button type="button" aria-label={vat ? 'Reducir el IVA' : 'Reducir el valor propuesto'} disabled={rate === control.min} onClick={() => adjust(-1)}><Minus size={17} aria-hidden="true" /></button>
                <div className="law-rate">
                  <input id={inputId} type="number" inputMode={salary ? 'numeric' : 'decimal'} min={control.min * indexToAgents} max={control.max * indexToAgents} step={control.step * indexToAgents}
                    value={edited === undefined ? '' : edited * indexToAgents} aria-invalid={!text || undefined} aria-describedby={readingId}
                    onChange={event => setEdited(event.currentTarget.value === '' ? undefined : event.currentTarget.valueAsNumber / indexToAgents)} />
                  <span aria-hidden="true">{controlUnit}</span>
                </div>
                <button type="button" aria-label={vat ? 'Aumentar el IVA' : 'Aumentar el valor propuesto'} disabled={rate === control.max} onClick={() => adjust(1)}><Plus size={17} aria-hidden="true" /></button>
              </div>
            </> : <>
              <span className="law-proposal-label">{pending ? 'Propuesta en trámite' : 'Propuesta'}</span>
              <strong className="law-rate-static">{removesTax ? vat ? 'Suprimir el IVA' : 'Suprimir el tributo' : rate === undefined ? '—' : valueLabel(law.id, rate)}</strong>
              {pending && <p className="law-plenary-date" role="status">Pleno del {formatCalendarDateShort(pending.voteDate)}{pending.amended && ' · Texto negociado'}</p>}
            </>}
            <div id={readingId} className="law-reading">
              {unchanged ? <div className="law-unchanged" role="status"><strong>Sin cambios</strong><span>{!tax || active ? 'Este es el valor actual' : vat ? 'El IVA sigue sin aplicarse' : 'El tributo sigue sin aplicarse'}</span></div>
                : composite && text ? <p>{changedProvisions(text).length} de {composite.length} disposiciones cambiarían si prospera esta propuesta.</p>
                : salary ? !text && <p>Indique un sueldo anual en USD, sin decimales y no inferior a cero.</p>
                : text ? <p>{rate !== current && <strong>{axisLabel(billAxis(text, civic))} · </strong>}{interpretation(text, current)}</p>
                : control && <p>Puede elegir {control.minimumActive ? `cero o una cantidad entre ${control.minimumActive}` : `una cantidad entre ${control.min * indexToAgents}`} y {control.max * indexToAgents} {controlUnit}, en incrementos de {control.step * indexToAgents}.</p>}
            </div>
            {salary ? <PresidentialPayDetails state={state} current={current} proposed={rate} /> : <div className="law-impact" aria-live="polite">
              <span className="law-impact-title"><Coins size={15} aria-hidden="true" /> {spending ? 'Cambio anual de gasto estimado' : tax || impact !== undefined ? 'Cambio anual de recaudación estimado' : 'Efecto sobre las cuentas públicas'}</span>
              <strong data-vote="mixed"
                aria-label={impact === undefined ? 'Sin estimación fiscal' : undefined}>
                {impact === undefined ? '—' : <>{amount.format(impact * 1000)} <span>millones USD</span></>}
              </strong>
              <Explain title="Base de la estimación fiscal" content={<span className="tooltip-copy">{vat
                ? (reference?.fiscalBasis?.opening ? 'Estimación a partir del consumo atendido y el turismo previstos para el primer mes de campaña.' : 'Consumo atendido y turismo del último mes con datos disponibles.')
                : impactForecast?.fiscalDetail ?? 'Podrá consultar el efecto estimado cuando haya una propuesta concreta y datos suficientes para compararla.'}</span>}>
                <span className="law-impact-note">{lawId === 'arancel' ? 'A capacidad económica actual'
                  : impact !== undefined || vat ? 'A actividad económica constante' : impactForecast?.fiscalDetail ? 'Consultar efecto directo' : 'Sin estimación'}</span>
              </Explain>
            </div>}
          </section>

          {vat ? <VatLawConsequences forecast={forecast} /> : !salary && <ForecastConsequences forecast={impactForecast} />}
        </div>

        {law.ministry === 'interior' && <InteriorCapacityNotes state={state} lawId={law.id} proposed={rate} />}
        {law.id === JUDGE_GOAL && <CourtStaffNotes state={state} proposed={rate} />}
        {organizationAuthority && <p className="law-summary">
          Competencia vigente · {organizationAuthority === 'judicial' ? 'Autoridad judicial'
            : organizationAuthority === 'ejecutiva-con-control-judicial' ? 'Iniciativa ejecutiva con control judicial' : 'Autoridad ejecutiva excepcional'}.
        </p>}
        {JUSTICE_FRAMEWORKS[law.id] && <p className="law-summary">{JUSTICE_FRAMEWORKS[law.id]}</p>}
        <section className="law-vote-section" aria-label="Votación parlamentaria">
          <h3>{advisoryVote ? 'Posición consultiva del Parlamento' : showParliament ? 'Estimación de voto en el Parlamento' : 'Trámite legislativo'}</h3>
          {!showParliament ? <p className="law-empty">{salary ? 'La Constitución vigente no contempla una votación para esta actuación.' : 'La Constitución permite la aprobación directa por el Ejecutivo.'}</p>
            : politics.totalSeats <= 0 ? <p className="law-empty">En este momento no hay parlamentarios que puedan votar la propuesta.</p>
            : <LawVoteForecast politics={politics} vote={outlook?.result} binding={bindingVote} rejectionRisk={rejectionRisk}
              representativeFor={partyId => civic.contacts.find(person => person.postId === `parlamentario-${partyId}`)?.id}
              explanations={outlook?.explanations} onMeet={meet} />}
        </section>

        <section className="law-society" aria-label="Reacciones sociales">
          <h3>Sociedad</h3>
          <p>Cómo podrían reaccionar los colectivos más afectados por la propuesta</p>
          <SocialReactions civic={civic} groups={outlook?.groups} lawId={lawId} onMeet={meet} />
        </section>
      </div>

      <footer className="law-dossier-footer">
        <button type="button" className="law-secondary" onClick={() => setHistoryOpen(true)}>Expediente e historial</button>
        {pending ? <>
          <button type="button" className="law-secondary" disabled={!canExerciseExecutive(state)} onClick={() => onWithdraw(pending.id)}>Retirar propuesta</button>
          <button type="button" className="law-primary" onClick={() => { onClose(); onAdvance(pending.id); }}>Ir al pleno <ArrowRight size={17} aria-hidden="true" /></button>
        </> : <>
          {canPropose && (wait ? <LegislativeWaitNotice wait={wait} /> : reason && text && !unchanged && <p className="law-blocker" role="status">{reason}</p>)}
          {conflict?.articles.map(id => <button type="button" className="law-secondary" key={id} disabled={!onArticle}
            onClick={() => { onClose(); onArticle?.(id); }}>{articleLabel(id)}</button>)}
          <button className="law-primary" type="submit" disabled={!canSubmit}>
            <Landmark size={17} aria-hidden="true" />
            {bindingVote || salary ? 'Presentar la propuesta al Parlamento' : law.administrative ? 'Confirmar actuación' : 'Aprobar por el Ejecutivo'}
          </button>
        </>}
      </footer>
    </form>
  </LawDossierDialog>
    {historyOpen && <LawHistoryWindow state={state} lawId={lawId} onClose={() => setHistoryOpen(false)} />}
  </>;
}
