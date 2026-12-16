import { TAX_BASES } from '../game/finance/catalog';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, FileText, Landmark, Minus, Search } from 'lucide-react';
import { corruptionFactors, corruptionIndex } from '../game/integrity';
import { formatCalendarDateShort } from '../game/calendar';
import { playerCharacter, PLAYER_CHARACTER_NOTE } from '../game/characters';
import { axisLabel, CIVIC_ISSUES, ISSUES, LAW_BY_ID, stanceLabel } from '../game/civicData';
import { organizationById, organizationsWithVoice } from '../game/organizations';
import { billOutlook, hasSimpleMajority, proposalUnavailable } from '../game/legislation';
import { ordinaryLawWait } from '../game/legislativeStability';
import { MINISTRIES } from '../game/ministries';
import { IDEOLOGY_BANDS, ideologyMean } from '../game/ideology';
import { ministryManagement } from '../game/policyExecution';
import { concernExplanation, explainTotal, popularityExplanation, satisfactionExplanation } from '../game/opinions';
import { billAxis, billValue, currentValue, lawTitle, policyChange, policyEffects, round3, taxActive, taxProposal, valueLabel } from '../game/policies';
import { normalizeSearchText } from '../game/regions';
import type { AppointmentTarget, BillText, CivicIssue, Division, GameState, VoteResult } from '../game/types';
import { AffiliationLogo } from './AffiliationLogo';
import { CharacterPortrait } from './LeaderBadgeCard';
import { ContactCard } from './ContactCard';
import { VacantPortrait } from './VacantPortrait';
import { Explain, ModifierRows } from './Explain';
import { articleLabel, type ArticleId } from '../game/constitution/catalog';
import { constitutionalLawConflict, ordinaryLawRoute } from '../game/constitution/ordinaryLaw';
import { canExerciseExecutive, currentGovernment, partyRecognized } from '../game/constitution/rules';
import { institutionalOfficeTitle } from '../game/constitution/transitions';
import { votingGroups } from '../game/parliament';
import { parliamentaryDefeatRisk } from '../game/parliamentaryDefeats';
import { LegislativeWaitNotice } from './LegislativeWaitNotice';
import './civic.css';
import './presidency.css';

export interface LegislationActions {
  state: GameState;
  onPropose: (lawId: string, value?: number, repeal?: boolean) => void;
  onWithdraw: (billId: string) => void;
  onMeet: (contactId: string) => void;
  onAdvance: (billId: string) => void;
  onArticle?: (id: ArticleId) => void;
}

interface Props extends Omit<LegislationActions, 'onPropose'> {
  view: 'presidencia' | 'legislacion';
  onPickCandidate: (target: AppointmentTarget) => void;
  onReference?: (reference: import('../game/types').NewsReference) => void;
}
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });
const money = (n: number) => `${n > 0 ? '+' : ''}${number.format(n * 1000)} M$`;

export function VoteStrip({ vote }: { vote: Division }) {
  const total = vote.yes + vote.no + vote.abstain;
  return <div className="division">
    <div className="division-track" aria-hidden="true">{[['vote-yes', vote.yes], ['vote-no', vote.no], ['vote-abstain', vote.abstain]].map(([tone, n]) =>
      <i key={tone} className={String(tone)} style={{ width: `${total ? Number(n) / total * 100 : 0}%` }} />)}</div>
    <div className="division-legend"><span><i className="vote-yes" /><b>{vote.yes}</b> sí</span><span><i className="vote-no" /><b>{vote.no}</b> no</span><span><i className="vote-abstain" /><b>{vote.abstain}</b> abst.</span></div>
  </div>;
}

export function PartyDivision({ state, result, explanations, onMeet }: { state: GameState; result: VoteResult; explanations?: ReturnType<typeof billOutlook>['explanations']; onMeet?: Props['onMeet'] }) {
  return <table className="civic-table"><thead><tr><th>Grupo</th><th>Sí</th><th>No</th><th>Abst.</th>{onMeet && <th><span className="sr-only">Audiencia</span></th>}</tr></thead>
    <tbody>{votingGroups(state.politics.parties, result).sort((a, b) => b.seats - a.seats).map(p => {
      const v = result.byParty[p.id];
      return <tr key={p.id}><th><i style={{ background: p.color }} />{explanations ? <Explain title={`Por qué vota ${p.acronym}`} content={<><span className="tooltip-copy">Factores que determinan el porcentaje de apoyo dentro del grupo.</span><ModifierRows modifiers={explanations[p.id]} /></>}>{p.acronym}</Explain> : p.acronym}</th>
        <td>{v.yes}</td><td>{v.no}</td><td>{v.abstain}</td>{onMeet && <td><button className="civic-link" onClick={() => {
          const spokesperson = state.civic.contacts.find(c => c.postId === `parlamentario-${p.id}`);
          if (spokesperson) onMeet(spokesperson.id);
        }} aria-label={`Hablar con el portavoz de ${p.acronym}`}>Hablar</button></td>}</tr>;
    })}</tbody>
  </table>;
}

function PolicyTooltip({ state, text, inForce = false }: { state: GameState; text: BillText; inForce?: boolean }) {
  const law = LAW_BY_ID[text.lawId];
  const effects = inForce ? policyEffects(text) : policyChange(text, state.civic.enacted[law.policyId]);
  return <><span className="tooltip-copy">{law.summary}<br />Vigente {valueLabel(law.id, currentValue(state.civic, law.id))}{!inForce && <><br />Propuesto {valueLabel(law.id, billValue(text))}</>}</span>
    <span className="tooltip-subtitle">{inForce ? 'Efecto vigente respecto al inicio de la partida' : 'Variación si se aprueba'}</span>
    <span className="tooltip-copy">Tesoro {money(effects.budget)} / mes<br />PIB {number.format(effects.growth)} pp · Inflación {number.format(effects.inflation)} pp<br />Estabilidad {number.format(effects.stability)} · Tecnología {number.format(effects.technology)}</span></>;
}

export function MeasureEditor({ state, lawId, onPropose, onWithdraw, onAdvance, onMeet, onArticle, repeal = false }: LegislationActions & { lawId: string; repeal?: boolean }) {
  const law = LAW_BY_ID[lawId];
  const original = currentValue(state.civic, lawId);
  const control = law.control;
  const execution = state.civic.enacted[law.policyId]?.lawId === lawId ? state.civic.policyExecution[law.policyId] : undefined;
  const [edited, setEdited] = useState(repeal ? 0 : control?.proposal ?? 1);
  const pending = state.civic.bills.find(b => LAW_BY_ID[b.lawId].policyId === law.policyId);
  const text: BillText = taxProposal(state.civic, pending ?? { lawId, amended: false, value: Number.isFinite(edited) ? edited : original });
  const outlook = useMemo(() => billOutlook(state, text, pending?.pledges), [state.civic, state.politics, lawId, edited, pending]);
  const effects = policyChange(text, state.civic.enacted[law.policyId]);
  const reason = proposalUnavailable(state, lawId, edited, repeal);
  const wait = pending ? undefined : ordinaryLawWait(state, lawId);
  const conflict = constitutionalLawConflict(state, text);
  const direct = ordinaryLawRoute(state, lawId) === 'ejecutiva';
  const sorted = [...outlook.groups].sort((a, b) => b.score - a.score);
  const adjust = (step: number) => setEdited(round3(Math.min(control!.max, Math.max(control!.min, (Number.isFinite(edited) ? edited : original) + step))));
  return <div className="measure-detail">
    <p className="bill-summary">{law.summary}</p>
    <div className="law-baseline">Vigente <strong>{TAX_BASES[lawId] && !taxActive(state.civic, lawId) ? 'Sin instaurar' : valueLabel(lawId, original)}</strong><span>{axisLabel(billAxis(text, state.civic))}</span></div>
    {execution && <p className="civic-muted">Aplicación en curso · {Math.round(execution.progress * 100)} %</p>}
    {pending ? <div className="pending-measure" role="status"><Landmark size={16} /><span><strong>{text.taxAction === 'suprimir' ? 'Supresión' : valueLabel(lawId, billValue(pending))}</strong><small>Pleno del {formatCalendarDateShort(pending.voteDate)}{pending.amended && ' · Texto negociado'}</small></span></div>
      : repeal ? <p className="civic-muted">El impuesto dejará de cobrarse si se aprueba la propuesta.</p>
      : control?.variants ? <label className="measure-field">Nueva regulación<select className="civic-select" aria-label={`Nuevo valor de ${law.title}`} value={edited} onChange={e => setEdited(Number(e.target.value))}>
        {control.variants.map((variant, i) => <option key={variant} value={i}>{variant}</option>)}</select></label>
        : control ? <div className="measure-field"><label htmlFor="policy-amount">Cantidad propuesta</label>
          <div className="amount-input"><button type="button" onClick={() => adjust(-control.step)} aria-label={`Reducir ${law.title}`}>−</button>
            <input id="policy-amount" aria-label={`Nuevo valor de ${law.title}`} type="number" min={control.min} max={control.max} step={control.step} value={Number.isNaN(edited) ? '' : edited} onChange={e => setEdited(e.target.value === '' ? NaN : Number(e.target.value))} />
            <span>{control.unit}</span><button type="button" onClick={() => adjust(control.step)} aria-label={`Aumentar ${law.title}`}>+</button></div>
          <input aria-label={`Ajustar ${law.title}`} type="range" min={control.min} max={control.max} step={control.step} value={Number.isFinite(edited) ? edited : original} onChange={e => setEdited(Number(e.target.value))} /></div> : null}
    {Object.hasOwn(TAX_BASES, lawId) ? <p className="civic-muted">{TAX_BASES[lawId]} {text.taxAction === 'suprimir' && !pending && !repeal && original > 0
      ? 'El tipo cero suprime el impuesto si se aprueba.' : 'La recaudación dependerá de la actividad económica.'}</p> :
    <div className="policy-cost"><Explain title="Consecuencias presupuestarias" content={<PolicyTooltip state={state} text={text} />}><span>Tesoro <b>{money(effects.budget)} / mes</b><small>{money(effects.budget * 12)} en doce meses</small></span></Explain></div>}
    {!direct ? <div className="vote-forecast"><div className="civic-line"><h4>Previsión del Parlamento</h4><span className={hasSimpleMajority(outlook.result) ? 'opinion-good' : 'opinion-bad'}>{hasSimpleMajority(outlook.result) ? 'Se aprobaría' : 'Se rechazaría'}</span></div>
      <VoteStrip vote={outlook.result} /><p className="civic-muted">Mayoría simple · un empate rechaza el proyecto.</p>
      <p className="parliament-risk">{parliamentaryDefeatRisk('ley')}</p></div>
      : <p className="civic-muted">Aprobación directa por el Ejecutivo · Art. 7.</p>}
    {wait && <LegislativeWaitNotice wait={wait} />}
    <div className="bill-submit">{pending ? <><button className="civic-primary" onClick={() => onAdvance(pending.id)}>Ir al pleno <ArrowRight size={14} /></button>
      <button className="civic-link" onClick={() => onWithdraw(pending.id)}>Retirar</button></> : <><button className="civic-primary" disabled={!!reason} onClick={() => onPropose(lawId, edited, repeal)}>{direct ? 'Aprobar por el Ejecutivo' : 'Proponer al Parlamento'} <ArrowRight size={14} /></button>{reason && !wait && <small>{reason}</small>}</>}</div>
    {conflict && <div className="private-references">{conflict.articles.map(id => onArticle
      ? <button className="civic-link" key={id} type="button" onClick={() => onArticle(id)}>{articleLabel(id)}</button>
      : <small key={id}>{articleLabel(id)}</small>)}</div>}
    <details className="civic-details">
      <summary>Apoyo social estimado · {outlook.publicSupport} %</summary>
      <table className="civic-table">
        <thead><tr><th>Organización</th><th>Postura</th></tr></thead>
        <tbody>
          {sorted.map(group => {
            const name = organizationById(state.civic, group.contact.affiliationId)?.name ?? group.contact.name;
            return (
              <tr key={group.contact.id}>
                <th scope="row"><button className="civic-link" onClick={() => onMeet(group.contact.id)}>{name}</button></th>
                <td>
                  <Explain title={`Posición de ${name}`} content={<>
                    <span className="tooltip-copy">{group.reason}</span>
                    <ModifierRows modifiers={group.modifiers} />
                  </>}>{stanceLabel(group.score)}</Explain>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
    {(!direct || state.constitution.provisions['poder-legislativo'] === 'consultivo') && <details className="civic-details">
      <summary>{direct ? 'Posiciones consultivas por grupo' : 'Votos por partido'}</summary>
      <PartyDivision state={state} result={outlook.result} explanations={outlook.explanations} onMeet={onMeet} />
    </details>}
  </div>;
}

const indexFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

function ElectoratePanel({ state }: { state: GameState }) {
  const { ideology } = state.civic;
  const government = state.politics.parties.find(party => party.id === state.politics.rulingPartyId);
  return <section className="civic-panel electorate-panel">
    <h3>Ideología de la población</h3>
    <div className="electorate-axes">
      {([
        ['Económico', ideology.economic, 'Izquierda', 'Derecha'],
        ['Social', ideology.social, 'Progresista', 'Conservador'],
      ] as const).map(([label, distribution, left, right]) => <div key={label}>
        <h4>{label} · media {indexFormat.format(ideologyMean(distribution))}</h4>
        <ul className="ideology-bars" aria-label={'Distribución en el eje ' + label.toLocaleLowerCase('es')}>
          {distribution.map((share, index) => <li key={IDEOLOGY_BANDS[index]}>
            <span>{indexFormat.format(share)} %</span>
            <i aria-hidden="true" style={{ height: Math.min(100, share * 1.65) + '%' }} />
            <small>{IDEOLOGY_BANDS[index]}</small>
          </li>)}
        </ul>
        <div className="axis-labels"><span>{left}</span><span>{right}</span></div>
      </div>)}
    </div>
    <p className="civic-muted">Popularidad presidencial {indexFormat.format(state.leader.popularity)} % · Intención de voto de {government?.acronym} {indexFormat.format(government?.pollingShare ?? 0)} %</p>
    <details className="ideology-history"><summary>Evolución mensual</summary>
      <table className="civic-table"><thead><tr><th>Fecha</th><th>Media económica</th><th>Media social</th></tr></thead>
        <tbody>{[...ideology.history].reverse().map(point => <tr key={point.date}><th scope="row">{formatCalendarDateShort(point.date)}</th>
          <td>{indexFormat.format(point.economic)}</td><td>{indexFormat.format(point.social)}</td></tr>)}</tbody>
      </table>
    </details>
  </section>;
}

export function PublicOpinion({ state, onMeet, focusId }: Pick<LegislationActions, 'state' | 'onMeet'> & { focusId?: string }) {
  const [selected, setSelected] = useState<CivicIssue | undefined>(() => CIVIC_ISSUES.find(issue => issue === focusId));
  const [query, setQuery] = useState('');
  const activeRow = useRef<HTMLButtonElement>(null);
  const { attention, satisfaction, attentionTrend } = state.civic;
  const term = normalizeSearchText(query);
  const priorities = useMemo(() => CIVIC_ISSUES.filter(issue => normalizeSearchText(ISSUES[issue]).includes(term))
    .sort((a, b) => attention[b] - attention[a]), [attention, term]);
  const issue = selected && priorities.includes(selected) ? selected : priorities[0];
  const explanation = useMemo(() => issue && {
    attention: concernExplanation(state, issue),
    satisfaction: satisfactionExplanation(state, issue),
  }, [state.civic, state.politics, state.constitution, state.currentDate, issue]);
  useEffect(() => {
    if (focusId) activeRow.current?.scrollIntoView?.({ block: 'nearest' });
  }, [focusId]);
  const groups = issue ? organizationsWithVoice(state.civic, state.constitution.provisions).filter(g => Math.abs(g.interests[issue] ?? 0) > .2).sort((a, b) => b.reach - a.reach) : [];
  return <div className="gps-opinion">
    <ElectoratePanel state={state} />
    <section className="civic-panel">
      <h3>Inquietudes sociales</h3>
      <label className="directory-search">
        <Search size={14} aria-hidden="true" />
        <input type="search" aria-label="Buscar inquietud social" placeholder="Buscar inquietud social" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className="issue-stats-heading" aria-hidden="true"><span>Asunto</span><span>Preocupación</span><span>Satisfacción</span></div>
      <ul className="issue-list atlas-scroll" aria-label="Inquietudes ordenadas por preocupación">
        {priorities.map(topic => {
          const direction = attentionTrend[topic];
          const Trend = direction > 0 ? ArrowUp : direction < 0 ? ArrowDown : Minus;
          const trend = direction > 0 ? 'Ascendente' : direction < 0 ? 'Descendente' : 'Estable';
          return <li key={topic}>
            <button type="button" className="issue-row" aria-pressed={issue === topic}
              ref={issue === topic ? activeRow : undefined} onClick={() => setSelected(topic)}
              aria-label={`${ISSUES[topic]}. Preocupación ${indexFormat.format(attention[topic])}, tendencia ${trend.toLocaleLowerCase('es')}. Satisfacción ${indexFormat.format(satisfaction[topic])}.`}>
              <span className="issue-stats">
                <span>{ISSUES[topic]}</span>
                <b><Trend size={13} aria-label={trend} />{indexFormat.format(attention[topic])}</b>
                <strong>{indexFormat.format(satisfaction[topic])}</strong>
              </span>
              <i aria-hidden="true"><i style={{ width: `${attention[topic]}%` }} /></i>
            </button>
          </li>;
        })}
      </ul>
      {!priorities.length && <p className="civic-muted">Ninguna inquietud coincide con la búsqueda.</p>}
    </section>
    {issue && explanation && <section className="civic-panel">
      <h3>{ISSUES[issue]}</h3>
      <div className="opinion-issue-factors">
        <div><h4>Preocupación · {indexFormat.format(attention[issue])}/100</h4>
          <ModifierRows modifiers={explanation.attention.modifiers} /></div>
        <div><h4>Satisfacción con la gestión · {indexFormat.format(satisfaction[issue])}/100</h4>
          <ModifierRows modifiers={explanation.satisfaction.modifiers} /></div>
      </div>
      {!!groups.length && <h4>Organizaciones interesadas</h4>}
      {groups.map(g => {
        const contact = state.civic.contacts.find(person => person.kind === 'social' && person.affiliationId === g.id);
        const mobilization = state.civic.organizations[g.id].mobilization;
        return contact && <ContactCard key={g.id} state={state} contact={contact}
          note={mobilization === 'calma' ? undefined : mobilization === 'huelga' ? 'Huelga activa' : 'Protesta activa'} onMeet={onMeet} organizationFirst />;
      })}
    </section>}
  </div>;
}

function Presidency({ state, onMeet, onPickCandidate, onReference }: Pick<Props, 'state' | 'onMeet' | 'onPickCandidate' | 'onReference'>) {
  const { leader, civic } = state;
  const player = playerCharacter(state);
  const person = player ?? leader;
  const title = (player && institutionalOfficeTitle(state, player)) ?? leader.title;
  const party = state.politics.parties.find(item => item.id === leader.partyId);
  const { president, cabinet, contacts } = civic;
  const headingId = useId();
  const approval = popularityExplanation(state);
  const family = contacts.filter(contact => !contact.deceased && !contact.retiredOn && contact.familyRole);
  const staff = contacts.filter(contact => !contact.deceased && !contact.retiredOn && contact.kind === 'asesor');
  const vacantStaff = Object.values(civic.vacantPosts).filter(post => post.kind === 'asesor');
  const contactsById = new Map(contacts.map(contact => [contact.id, contact]));
  const executive = canExerciseExecutive(state);
  const term = currentGovernment(state);
  const governmentHolder = term && term.personId !== state.constitution.playerPersonId ? contactsById.get(term.personId) : undefined;

  return (
    <div className="presidency">
      {governmentHolder && <section className="civic-panel"><h3>Jefatura del Gobierno</h3><ContactCard state={state} contact={governmentHolder} onMeet={onMeet} /></section>}
      <section className="president-overview" aria-labelledby={`${headingId}-president`}>
        <div className="president-profile">
          <span className="audience-portrait president-portrait"><CharacterPortrait person={person} />
            <span className="portrait-affiliations"><AffiliationLogo {...party} name={leader.party} color={leader.partyColor} initials={leader.partyAcronym}
              prohibited={!!party && !partyRecognized(state.constitution, party.id)} focusable /></span>
          </span>
          <div>
            <p className="president-office">{title}</p>
            <h3 id={`${headingId}-president`}>{person.name}</h3>
            <p>{leader.partyAcronym}{!partyRecognized(state.constitution, leader.partyId) ? ' · Afiliación histórica' : ''} · {axisLabel(president.axis)}</p>
            <p className="civic-muted">{PLAYER_CHARACTER_NOTE}</p>
          </div>
        </div>
        <dl className="president-stats">
          <div>
            <dt>Popularidad</dt>
            <dd><Explain title="Popularidad" content={<>
              <span className="tooltip-subtitle">Aportaciones al objetivo, en puntos porcentuales</span>
              <ModifierRows modifiers={approval.modifiers} onReference={onReference} />
              <span className="tooltip-copy">Objetivo actual {approval.value} %. La valoración pública se acerca a este objetivo cada día.</span>
            </>}>{number.format(leader.popularity)} %</Explain></dd>
          </div>
          <div><dt>Carisma</dt><dd>{Math.round(president.charisma)}/100</dd></div>
          <div><dt>Salud</dt><dd>{Math.round(president.health)}/100</dd></div>
          <div>
            <dt>Estrés</dt>
            <dd><Explain title="Estrés" content={
              <span className="tooltip-copy">La actividad de Gobierno acumula estrés. Dedicar tiempo a tus allegados reduce este valor y mejora tu salud.</span>
            }>{Math.round(president.stress)}/100</Explain></dd>
          </div>
          <div><dt>Patrimonio personal</dt><dd>{number.format(president.wealth)} M$</dd></div>
          <div>
            <dt>Corrupción percibida</dt>
            <dd><Explain title="Corrupción percibida del Gobierno" content={<>
              <ModifierRows modifiers={explainTotal(corruptionFactors(civic)).modifiers} />
              <span className="tooltip-copy">Los nombramientos del círculo personal y las denuncias aumentan la desconfianza. Un índice alto reduce la popularidad y la intención de voto.</span>
            </>}>{corruptionIndex(civic)}/100</Explain></dd>
          </div>
        </dl>
      </section>

      <section className="civic-panel presidency-roster" aria-labelledby={`${headingId}-cabinet`}>
        <h3 id={`${headingId}-cabinet`}>Consejo de Ministros</h3>
        <ul className="presidency-cabinet">
          {MINISTRIES.map(ministry => {
            const minister = contactsById.get(cabinet[ministry.id]);
            return (
              <li key={ministry.id}>
                {minister
                  ? <ContactCard state={state} contact={minister} onMeet={onMeet} note={`Efectividad de gestión ${ministryManagement(civic, ministry.id).effectiveness} %`} />
                  : <div className="contact-row">
                    <VacantPortrait className="contact-thumb" label={`Buscar titular · ${ministry.name}`}
                      onSelect={executive ? () => onPickCandidate({ portfolioId: ministry.id }) : undefined} />
                    <span className="contact-identity"><strong>{ministry.name}</strong><small>Vacante · Gestión al 50 %</small></span>
                  </div>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="civic-panel presidency-roster">
        <h3>Personal de Presidencia</h3>
        <ul className="directory-grid">
          {staff.map(contact => <li key={contact.id}><ContactCard state={state} contact={contact} onMeet={onMeet} /></li>)}
          {vacantStaff.map(post => <li className="contact-row" key={post.postId}>
            <VacantPortrait className="contact-thumb" label={`Buscar candidato · ${post.role}`}
              onSelect={executive ? () => onPickCandidate({ postId: post.postId }) : undefined} />
            <span className="contact-identity"><strong>{post.role}</strong><small>Vacante</small></span>
          </li>)}
        </ul>
      </section>

      <section className="civic-panel presidency-roster" aria-labelledby={`${headingId}-family`}>
        <h3 id={`${headingId}-family`}>Familia y círculo cercano</h3>
        <ul className="directory-grid">
          {family.map(contact => (
            <li key={contact.id}><ContactCard state={state} contact={contact} onMeet={onMeet} /></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Files({ state, onWithdraw, onAdvance, onMeet }: Props) {
  const { bills, history, enacted } = state.civic;
  return (
    <div className="gps-opinion">
      <section className="civic-panel">
        <h3>Actas del Congreso</h3>
        {!history.length && <p className="civic-muted">Todavía no hay actas legislativas.</p>}
        {history.map(record => (
          <details className="civic-details" key={record.id}>
            <summary><span>
              <small>{formatCalendarDateShort(record.date)} · {record.status}</small>
              {lawTitle(record)}
            </span></summary>
            {record.popularityChange !== undefined && <p className="parliament-risk">Popularidad presidencial · {number.format(record.popularityChange)} pp</p>}
            {record.result && <>
              <VoteStrip vote={record.result} />
              <PartyDivision state={state} result={record.result} onMeet={onMeet} />
            </>}
          </details>
        ))}
      </section>
      <div className="space-y-5">
        <section className="civic-panel">
          <h3>En tramitación</h3>
          {!bills.length && <p className="civic-muted">Todavía no hay proyectos en tramitación.</p>}
          {bills.map(bill => (
            <div className="bill-file" key={bill.id}>
              <Explain title={LAW_BY_ID[bill.lawId].title} content={<PolicyTooltip state={state} text={bill} />}>
                <strong>{lawTitle(bill)}</strong>
              </Explain>
              <small>Pleno del {formatCalendarDateShort(bill.voteDate)} · {bill.pledges.length} {bill.pledges.length === 1 ? 'compromiso' : 'compromisos'}</small>
              <VoteStrip vote={billOutlook(state, bill, bill.pledges).result} />
              <div className="bill-submit">
                <button className="civic-primary" onClick={() => onAdvance(bill.id)}>Ir al pleno</button>
                <button className="civic-link" onClick={() => onWithdraw(bill.id)}>Retirar</button>
              </div>
            </div>
          ))}
        </section>
        <section className="civic-panel">
          <h3>Normas modificadas en esta partida</h3>
          <p className="civic-muted">Consulta ingresos, gasto y saldo efectivo en Hacienda.</p>
          {Object.values(enacted).map(text => (
            <p key={text.lawId} className="enacted-law">
              <FileText size={14} />
              <Explain title={LAW_BY_ID[text.lawId].title} content={<PolicyTooltip state={state} text={text} inForce />}>{lawTitle(text)}</Explain>
            </p>
          ))}
        </section>
      </div>
    </div>
  );
}

export function CivicWorkspace(props: Props) {
  return (
    <div className="civic" data-testid="civic-workspace">
      {props.view === 'presidencia' ? <Presidency {...props} /> : <Files {...props} />}
    </div>
  );
}
