import { TAX_BASES } from '../game/finance/catalog';
import { useId, useState } from 'react';
import { FileText } from 'lucide-react';
import { corruptionFactors, corruptionIndex } from '../game/integrity';
import { formatCalendarDateShort } from '../game/calendar';
import { playerCharacter, PLAYER_CHARACTER_NOTE } from '../game/characters';
import { axisLabel, LAW_BY_ID } from '../game/civicData';
import { billOutlook } from '../game/legislation';
import { MINISTRIES } from '../game/ministries';
import { ministryManagement } from '../game/policyExecution';
import { explainTotal, popularityExplanation } from '../game/opinions';
import { billValue, currentValue, lawTitle, policyChange, policyEffects, valueLabel } from '../game/policies';
import type { AppointmentTarget, BillText, Division, GameState, VoteResult } from '../game/types';
import { AffiliationLogo } from './AffiliationLogo';
import { CharacterPortrait } from './LeaderBadgeCard';
import { PersonalityPortraitButton } from './ContactPortrait';
import { ContactCard } from './ContactCard';
import { CommitmentsPanel } from './CommitmentsPanel';
import { PersonalBalance } from './PersonalAccount';
import { WellbeingReadings } from './PersonalWellbeing';
import { VacantPortrait } from './VacantPortrait';
import { Explain, ModifierRows } from './Explain';
import type { ArticleId } from '../game/constitution/catalog';
import { isTransportLaw } from '../game/transport/profiles';
import { canExerciseExecutive, currentGovernment, partyRecognized } from '../game/constitution/rules';
import { institutionalOfficeTitle } from '../game/constitution/transitions';
import { votingGroups } from '../game/parliament';
import { personalDoctor } from '../game/wellbeing/model';
import './civic.css';
import './presidency.css';

export interface LegislationActions {
  state: GameState;
  onPropose: (lawId: string, value?: number, repeal?: boolean, provisions?: Record<string, number>) => void;
  onWithdraw: (billId: string) => void;
  onMeet: (contactId: string) => void;
  onAdvance: (billId: string) => void;
  onArticle?: (id: ArticleId) => void;
}

interface Props extends Omit<LegislationActions, 'onPropose'> {
  view: 'presidencia' | 'legislacion';
  focusId?: string;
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
  if (Object.hasOwn(TAX_BASES, law.id) || isTransportLaw(law.id)) return <span className="tooltip-copy">
    {law.summary} {inForce ? 'Consulta el expediente de la ley para ver los efectos registrados.' : 'La ficha legislativa compara la propuesta con las condiciones de la partida.'}
  </span>;
  const effects = inForce ? policyEffects(text) : policyChange(text, state.civic.enacted[law.policyId]);
  return <><span className="tooltip-copy">{law.summary}<br />Vigente {valueLabel(law.id, currentValue(state.civic, law.id))}{!inForce && <><br />Propuesto {valueLabel(law.id, billValue(text))}</>}</span>
    <span className="tooltip-subtitle">{inForce ? 'Efecto vigente respecto al inicio de la partida' : 'Variación si se aprueba'}</span>
    <span className="tooltip-copy">Tesoro {money(effects.budget)} / mes<br />Crecimiento económico {number.format(effects.growth)} puntos porcentuales<br />Inflación {number.format(effects.inflation)} puntos porcentuales<br />Estabilidad {number.format(effects.stability)} · Tecnología {number.format(effects.technology)}</span></>;
}

function Presidency({ state, onMeet, onPickCandidate, onReference, focusId }: Pick<Props, 'state' | 'onMeet' | 'onPickCandidate' | 'onReference' | 'focusId'>) {
  const commitmentId = focusId?.startsWith('compromisos/') ? focusId.slice('compromisos/'.length) : undefined;
  const [view, setView] = useState(focusId === 'compromisos' || commitmentId ? 'compromisos' : 'general');
  const { leader, civic } = state;
  const player = playerCharacter(state);
  const person = player ?? leader;
  const title = (player && institutionalOfficeTitle(state, player)) ?? leader.title;
  const party = state.politics.parties.find(item => item.id === leader.partyId);
  const { president, cabinet, contacts } = civic;
  const headingId = useId();
  const approval = popularityExplanation(state);
  const doctor = personalDoctor(state);
  const circle = contacts.filter(contact => !contact.deceased && !contact.retiredOn && (contact.familyRole || contact.id === doctor?.id));
  const staff = contacts.filter(contact => !contact.deceased && !contact.retiredOn && contact.kind === 'asesor');
  const vacantStaff = Object.values(civic.vacantPosts).filter(post => post.kind === 'asesor');
  const contactsById = new Map(contacts.map(contact => [contact.id, contact]));
  const executive = canExerciseExecutive(state);
  const term = currentGovernment(state);
  const governmentHolder = term && term.personId !== state.constitution.playerPersonId ? contactsById.get(term.personId) : undefined;

  return (
    <div className="presidency">
      <nav className="audience-topics" aria-label="Secciones de Presidencia">
        <button type="button" aria-pressed={view === 'general'} onClick={() => setView('general')}>General</button>
        <button type="button" aria-pressed={view === 'compromisos'} onClick={() => setView('compromisos')}>Compromisos</button>
      </nav>
      {view === 'compromisos' ? <CommitmentsPanel state={state} onReference={onReference} focusId={commitmentId} /> : <>
      {governmentHolder && <section className="civic-panel"><h3>Jefatura del Gobierno</h3><ContactCard state={state} contact={governmentHolder} onMeet={onMeet} /></section>}
      <section className="president-overview" aria-labelledby={`${headingId}-president`}>
        <div className="president-profile">
          <span className="audience-portrait president-portrait">
            {player ? <PersonalityPortraitButton className="president-portrait-button" state={state} person={player} onOpen={onMeet} />
              : <><CharacterPortrait person={person} />
                <span className="portrait-affiliations"><AffiliationLogo {...party} name={leader.party} color={leader.partyColor} initials={leader.partyAcronym}
                  prohibited={!!party && !partyRecognized(state.constitution, party.id)} focusable /></span></>}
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
          <WellbeingReadings state={state} />
          <div><dt>Patrimonio personal</dt><dd><PersonalBalance state={state} open={player ? () => onMeet(player.id) : undefined} /></dd></div>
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
        {!executive && MINISTRIES.some(ministry => !contactsById.has(cabinet[ministry.id])) && <p className="civic-muted">El Gobierno en ejercicio puede cubrir las vacantes del Consejo de Ministros.</p>}
        <ul className="presidency-cabinet">
          {MINISTRIES.map(ministry => {
            const minister = contactsById.get(cabinet[ministry.id]);
            return (
              <li key={ministry.id}>
                {minister
                  ? <ContactCard state={state} contact={minister} onMeet={onMeet} note={`Rendimiento de la cartera ${ministryManagement(civic, ministry.id).effectiveness} %`} />
                  : <div className="contact-row">
                    <VacantPortrait className="contact-thumb" label={`Buscar titular · ${ministry.name}`}
                      onSelect={executive ? () => onPickCandidate({ portfolioId: ministry.id }) : undefined} />
                    <span className="contact-identity"><strong>{ministry.name}</strong><small>Sin titular · Rendimiento al {ministryManagement(civic, ministry.id).effectiveness} %</small></span>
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
        <h3 id={`${headingId}-family`}>Entorno cercano</h3>
        <ul className="directory-grid">
          {circle.map(contact => (
            <li key={contact.id}><ContactCard state={state} contact={contact} onMeet={onMeet} /></li>
          ))}
        </ul>
      </section>
      </>}
    </div>
  );
}

function Files({ state, onWithdraw, onAdvance, onMeet }: Props) {
  const { bills, history, enacted } = state.civic;
  const [withdrawal, setWithdrawal] = useState<string>();
  const canWithdraw = canExerciseExecutive(state);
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
          <h3>Proyectos en tramitación</h3>
          {!bills.length && <p className="civic-muted">Todavía no hay proyectos en tramitación.</p>}
          {bills.map(bill => (
            <div className="bill-file" key={bill.id}>
              <Explain title={LAW_BY_ID[bill.lawId].title} content={<PolicyTooltip state={state} text={bill} />}>
                <strong>{lawTitle(bill)}</strong>
              </Explain>
              <small>Pleno del {formatCalendarDateShort(bill.voteDate)} · {bill.pledges.length} {bill.pledges.length === 1 ? 'compromiso' : 'compromisos'}</small>
              <p className="civic-muted">Previsión de la votación</p>
              <VoteStrip vote={billOutlook(state, bill, bill.pledges).result} />
              {withdrawal === bill.id && canWithdraw && <p className="civic-muted" role="status">Si confirmas, el proyecto se retirará de la votación y quedará registrado en las actas.</p>}
              <div className="bill-submit">
                <button className="civic-primary" onClick={() => onAdvance(bill.id)}>Avanzar a la votación</button>
                {withdrawal === bill.id && canWithdraw ? <>
                  <button className="civic-action" onClick={() => { onWithdraw(bill.id); setWithdrawal(undefined); }}>Confirmar retirada</button>
                  <button className="civic-link" onClick={() => setWithdrawal(undefined)}>Volver</button>
                </> : canWithdraw ? <button className="civic-link" onClick={() => setWithdrawal(bill.id)}>Retirar proyecto</button>
                  : <Explain title="Retirar proyecto" content="El Gobierno en ejercicio puede retirar sus proyectos antes de la votación.">
                    <button className="civic-action" type="button" disabled>Retirar proyecto</button>
                  </Explain>}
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
