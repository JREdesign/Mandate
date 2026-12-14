import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Building2, Coins, HardHat, Landmark, Minus, Plus, ScrollText, ShoppingBasket, Store, UsersRound, X, type LucideIcon } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { axisLabel, LAW_BY_ID, stanceLabel } from '../game/civicData';
import { ordinaryLawRoute } from '../game/constitution/ordinaryLaw';
import { canExerciseExecutive } from '../game/constitution/rules';
import { vatProjectionBasis } from '../game/finance/reports';
import { annualVatRevenueChange } from '../game/finance/taxes';
import { billOutlook, proposalUnavailable, type GroupReaction } from '../game/legislation';
import { organizationById } from '../game/organizations';
import { billAxis, billValue, clamp, currentValue, round3, taxActive, validValue, valueLabel } from '../game/policies';
import type { BillText, GameState } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import { LawVoteForecast } from './LawVoteForecast';
import { useDraggableWindow } from './useDraggableWindow';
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
  civic: GameState['civic']; groups: GroupReaction[]; onMeet: LegislationActions['onMeet'];
}) {
  const affected = Object.keys(law.groupEffects ?? {}).flatMap(id =>
    groups.find(group => group.contact.affiliationId === id) ?? []);
  if (!affected.length) return <p className="law-empty">Sin colectivos con una reacción estimada.</p>;
  return <ul className="law-social-list">
    {affected.map(({ contact, score }) => {
      const name = organizationById(civic, contact.affiliationId)?.name ?? contact.name;
      const Icon = groupIcons[contact.affiliationId] ?? UsersRound;
      const stance = stanceLabel(score);
      const { tone, label, Mark } = reactions[stance === 'A favor' || stance === 'En contra' ? stance : 'Sin decidir'];
      return <li key={contact.id}>
        <button className="law-social-group" type="button" onClick={() => onMeet(contact.id)} title={`Consultar a ${contact.name}`}>
          <span className="law-social-icon"><Icon size={21} aria-hidden="true" /></span>
          <span className="law-social-name">{name}</span>
          <span className="law-social-stance" data-vote={tone}><Mark size={12} aria-hidden="true" />{label}</span>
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
  const canEstimate = !!text && (!!pending || removesTax || !active || rate !== current);
  const outlook = useMemo(() => canEstimate && text ? billOutlook({ civic, politics, constitution }, text, pending?.pledges) : undefined,
    [canEstimate, text, civic, politics, constitution, pending]);
  const fiscalBasis = useMemo(() => vatProjectionBasis(state), [state]);
  const impact = rate === undefined || !fiscalBasis ? undefined : annualVatRevenueChange(fiscalBasis.consumption, current, rate);
  const bindingVote = !!pending || ordinaryLawRoute(state, law.id) === 'parlamento';
  const advisoryVote = !bindingVote && constitution.provisions['poder-legislativo'] === 'consultivo';
  const showParliament = bindingVote || advisoryVote;
  const reason = pending ? undefined : proposalUnavailable(state, law.id, draftRate, repeal);
  const editable = !pending && !repeal;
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
      if (!pending && !reason) onPropose(law.id, draftRate, repeal);
    }}>
      <div className="law-dossier-body atlas-scroll">
        <p id={summary} className="law-summary">{law.summary}</p>
        <div className="law-current">
          <span>Tipo vigente</span>
          <strong>{active ? valueLabel(law.id, current) : 'Sin instaurar'}</strong>
        </div>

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
          <p id={readingId} className="law-reading">
            {text ? <>{rate !== current && <strong>{axisLabel(billAxis(text, civic))} · </strong>}{interpretation(text, current)}</>
              : `Introduce un tipo entre ${control.min} y ${control.max} %, en incrementos de ${valueLabel(law.id, control.step)}.`}
          </p>
          <div className="law-impact" aria-live="polite">
            <span className="law-impact-title"><Coins size={15} aria-hidden="true" /> Impacto fiscal anual estimado</span>
            {impact !== undefined ? <>
              <strong data-vote={impact > 0 ? 'yes' : impact < 0 ? 'no' : 'mixed'}>{amount.format(impact * 1000)} <span>millones USD</span></strong>
              <span className="law-impact-note">{fiscalBasis?.opening ? 'Base estimada del mes de apertura' : 'Con el consumo y el turismo actuales'}</span>
            </> : <span className="law-impact-note">{text ? 'Faltan datos de consumo para estimar la recaudación.' : 'Introduce un tipo válido para ver la estimación.'}</span>}
          </div>
        </section>

        <section className="law-vote-section" aria-label="Votación parlamentaria">
          <h3>{advisoryVote ? 'Posición consultiva del Parlamento' : showParliament ? 'Estimación de voto en el Parlamento' : 'Trámite legislativo'}</h3>
          {!showParliament ? <p className="law-empty">La Constitución permite la aprobación directa por el Ejecutivo.</p>
            : politics.totalSeats <= 0 ? <p className="law-empty">El Parlamento carece de miembros.</p>
            : outlook ? <LawVoteForecast politics={politics} vote={outlook.result} binding={bindingVote}
              representativeFor={partyId => civic.contacts.find(person => person.postId === `parlamentario-${partyId}`)?.id}
              onMeet={onMeet} />
            : <p className="law-empty">Modifica el tipo para estimar la votación.</p>}
        </section>

        <section className="law-society" aria-label="Reacciones sociales">
          <h3>Sociedad</h3>
          <p>Reacción estimada de los colectivos más afectados</p>
          {outlook ? <SocialReactions civic={civic} groups={outlook.groups} onMeet={onMeet} />
            : <p className="law-empty">Modifica el tipo para estimar las reacciones.</p>}
        </section>
      </div>

      <footer className="law-dossier-footer">
        {pending ? <>
          <button type="button" className="law-secondary" disabled={!canExerciseExecutive(state)} onClick={() => onWithdraw(pending.id)}>Retirar propuesta</button>
          <button type="button" className="law-primary" onClick={() => { onClose(); onAdvance(pending.id); }}>Ir al pleno <ArrowRight size={17} aria-hidden="true" /></button>
        </> : <>
          {reason && text && <p className="law-blocker" role="status">{reason}</p>}
          <button className="law-primary" type="submit" disabled={!!reason}>
            <Landmark size={17} aria-hidden="true" />
            {bindingVote ? 'Presentar la propuesta al Parlamento' : 'Aprobar por el Ejecutivo'}
          </button>
        </>}
      </footer>
    </form>
  </dialog>, document.body);
}
