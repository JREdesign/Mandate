import { useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, Handshake, Landmark, LockKeyhole,
  Scale, ShieldCheck, Sparkles, Target, UserRound, Users, Wallet } from 'lucide-react';
import { activeAppointment, appointmentAvailabilityMessage, canRequestAppointmentWith,
  counterOfferUnavailable, MEETING_SLOTS, nextAppointment } from '../game/appointments';
import { meetingDuration } from '../game/meetingSession';
import { formatCalendarDateShort } from '../game/calendar';
import { TRAITS } from '../game/civicData';
import { contactCommitments, presidentialCommitments } from '../game/commitments';
import { representedCountries } from '../game/diplomacy/agreements';
import { foreignCandidateRoster } from '../game/diplomacy/service';
import { realCorruptionIndex } from '../game/integrity';
import { knownCustody } from '../game/justice/cases/queries';
import { ministryResponsibility } from '../game/ministryResponsibilities';
import { canDismiss } from '../game/personnel';
import { knownPersonalityStats, personalityCareer, personalityLinks } from '../game/personality';
import type { GameState, NewsReference, PoliticalContact, ScheduledEvent } from '../game/types';
import type { PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { personalDoctor } from '../game/wellbeing/model';
import { CompactCommitments } from './CommitmentsPanel';
import { Explain } from './Explain';
import { ForeignCandidateInterview } from './ForeignCandidates';
import { InternationalAgreement } from './InternationalAgreement';
import { MinistryResponsibilityReading } from './MinistryResponsibilityReading';
import { PersonalAccount, PersonalOverview } from './PersonalAccount';
import { PersonalPropertyList } from './PersonalPropertyList';
import { MedicalAppointments, personalPoints, WellbeingReadings } from './PersonalWellbeing';
import { PersonalityFrame, PersonalityTabs } from './PersonalityFrame';
import { PersonalityIdentity } from './PersonalityIdentity';
import { PersonalityJudicialCases } from './PersonalityJudicialCases';
import { PersonalitySecrets } from './PersonalitySecrets';
import type { FinanceUpdate } from './PublicFinance';

const publicTabs = [
  ['summary', 'Resumen', UserRound], ['relationships', 'Relaciones', Users], ['career', 'Trayectoria', BriefcaseBusiness],
  ['commitments', 'Compromisos', Handshake], ['justice', 'Casos judiciales', Scale], ['secrets', 'Secretos', LockKeyhole],
] as const;
const ownTabs = [publicTabs[0], ['finance', 'Mi dinero', Wallet], ['properties', 'Propiedades', Landmark], ...publicTabs.slice(1)] as const;
const statDefinitions = [
  ['charisma', 'Carisma', Sparkles, 'Facilidad para persuadir y transmitir un mensaje.'],
  ['influence', 'Influencia', Users, 'Alcance personal para hacerse oír y movilizar a otros actores.'],
  ['competence', 'Competencia', BriefcaseBusiness, 'Preparación que interviene en la gestión y el desempeño profesional.'],
  ['integrity', 'Integridad', ShieldCheck, 'Resistencia personal ante la corrupción.'],
  ['ambition', 'Ambición', Target, 'Predisposición a buscar responsabilidades y logros personales.'],
  ['greed', 'Codicia', Wallet, 'Rasgo propio que influye en la satisfacción por las adquisiciones.'],
] as const;
type ProfileTab = typeof ownTabs[number][0];
const hiddenHelp = 'La información que tiene sobre esta persona aún no permite conocer este rasgo.';

export function PersonalityProfile({ state, person, update, meetingVisible, suspended, onClose, onReference, onProperty, onPersonalActivity, onSchedule,
  onMeeting, onAccept, onCancelMeeting, onDismiss }: {
  state: GameState; person: PoliticalContact; update: FinanceUpdate; meetingVisible: boolean; suspended?: boolean; onClose: () => void; onReference: (reference: NewsReference) => void;
  onProperty: (id: string) => void; onPersonalActivity: (subject: PersonalActivitySubject) => void;
  onSchedule: (appointment?: ScheduledEvent) => void; onMeeting: (event: ScheduledEvent, begin?: boolean) => void;
  onAccept: (id: string) => void; onCancelMeeting: (id: string) => void; onDismiss: () => void;
}) {
  const [tab, select] = useState<ProfileTab>('summary');
  const [confirmDismissal, confirm] = useState(false);
  const own = person.id === state.constitution.playerPersonId;
  const doctor = personalDoctor(state);
  const candidate = state.exterior?.candidates.includes(person.id) && foreignCandidateRoster(state).some(row => row.id === person.id);
  const responsibility = ministryResponsibility(state, person.postId);
  const hasActions = !own && (canRequestAppointmentWith(state, person) || canDismiss(state, person));
  const countries = tab === 'commitments' ? representedCountries(state, person) : [];
  const agreements = tab === 'commitments' ? state.exchange?.agreements.filter(deal => deal.signedBy?.foreign === person.id
    || countries.includes(deal.partner) && deal.accepted && !deal.cancelled && deal.end > state.currentDate) ?? [] : [];
  return <PersonalityFrame title={own ? 'Mi ficha personal' : 'Ficha personal'}
    icon={UserRound} onClose={onClose} section={tab} overMeeting={meetingVisible} suspended={suspended} identity={<PersonalityIdentity state={state} person={person} />}
    tabs={<PersonalityTabs<ProfileTab> label="Secciones de la ficha" tabs={own ? ownTabs : publicTabs} active={tab} onChange={select} />}
    footer={hasActions && <ProfileActions state={state} person={person} meetingVisible={meetingVisible} confirming={confirmDismissal} confirm={confirm}
      onSchedule={onSchedule} onMeeting={onMeeting} onAccept={onAccept} onCancelMeeting={onCancelMeeting} onDismiss={onDismiss} />}>
    {tab === 'summary' && <>
      {own && <PersonalOverview state={state} person={person} />}
      {own && <dl className="personality-wellbeing" aria-label="Bienestar personal"><WellbeingReadings state={state} /></dl>}
      {own && <p className="personality-integrity"><Explain title="Corrupción real" content="Puntos sobre 100 por los actos de corrupción cometidos por tu personaje. El índice baja con el tiempo si dejas de cometerlos. La opinión pública responde a las sospechas y a los hechos conocidos.">
        Corrupción real <b>{realCorruptionIndex(state.civic, person.id).toLocaleString('es-ES')}/100</b>
      </Explain></p>}
      <ProfileStats state={state} person={person} />
      {candidate && <section className="personality-records">
        <h4>Selección del Servicio Exterior</h4>
        <ForeignCandidateInterview state={state} person={person} update={update} showResult={false} />
      </section>}
      {responsibility?.person?.id === person.id && <section className="personality-records">
        <h4>Responsabilidad en Asuntos Exteriores</h4>
        {responsibility.status === 'no-disponible' && <p>No puede ejercer el cargo en la situación actual.</p>}
        <MinistryResponsibilityReading state={state} postId={person.postId!} />
      </section>}
      {state.civic.cabinet.exteriores === person.id && <section className="personality-records">
        <h4>Dirección del Ministerio</h4>
        <p>Coordina la política exterior, la formación, las obras y los medios que sostienen los encargos diplomáticos.</p>
        <button type="button" className="civic-link" onClick={() => onReference({ kind: 'ministry', id: 'exteriores' })}>
          Consultar Asuntos Exteriores
        </button>
      </section>}
      {doctor?.id === person.id && <MedicalAppointments state={state} doctor={doctor} onSchedule={onPersonalActivity} />}
    </>}
    {tab === 'relationships' && <ProfileRelationships state={state} person={person} onReference={onReference} />}
    {tab === 'career' && <ProfileCareer state={state} person={person} />}
    {tab === 'commitments' && <>
      <CompactCommitments state={state} rows={own ? presidentialCommitments(state) : contactCommitments(state, person.id)} />
      {agreements.map(deal => <InternationalAgreement key={deal.id} state={state} deal={deal} onReference={onReference} onSchedule={() => onSchedule()} />)}
    </>}
    {tab === 'justice' && <PersonalityJudicialCases state={state} person={person} onOpen={id => onReference({ kind: 'judicial-case', id })} />}
    {tab === 'secrets' && <PersonalitySecrets state={state} personId={person.id} update={update} onReference={onReference} />}
    {tab === 'finance' && own && <PersonalAccount state={state} onReference={onReference} onProperty={onProperty} />}
    {tab === 'properties' && own && <PersonalPropertyList state={state} onOpen={onProperty} />}
  </PersonalityFrame>;
}

function ProfileStats({ state, person }: { state: GameState; person: PoliticalContact }) {
  const known = knownPersonalityStats(state, person);
  const own = state.constitution.playerPersonId === person.id;
  return <section aria-label="Rasgos personales">
    <header className="personality-section-heading"><h4>Rasgos personales</h4>
      {!person.foreignOffice && <span>{TRAITS[person.trait]}</span>}</header>
    <ul className="personality-stats">{statDefinitions.filter(([key]) => key !== 'greed' || own).map(([key, label, icon, description]) =>
      <StatRow key={key} icon={icon} label={label} value={known[key]}
        description={key === 'integrity' && own && person.wellbeing
          ? `${description} El valor de partida es ${personalPoints(person.wellbeing.openingIntegrity)}/100. Una conducta íntegra sostenida permite recuperarlo.`
          : description} />)}</ul>
  </section>;
}

function StatRow({ icon: Icon, label, value, description }: {
  icon: typeof Sparkles; label: string; value: number | null; description: string;
}) {
  return <li className="personality-stat" data-visibility={value === null ? 'hidden' : 'known'}>
    <Icon size={17} aria-hidden="true" /><strong>{label}</strong>
    <span className="personality-meter" aria-hidden="true">{value !== null && <span style={{ inlineSize: `${value}%` }} />}</span>
    <Explain title={label} content={value === null ? hiddenHelp : description}>
      {value === null ? <span className="personality-hidden"><LockKeyhole size={13} aria-hidden="true" />Reservado</span>
        : <span className="personality-stat-value">{personalPoints(value)}<small>/100</small></span>}
    </Explain>
  </li>;
}

function ProfileRelationships({ state, person, onReference }: {
  state: GameState; person: PoliticalContact; onReference: (reference: NewsReference) => void;
}) {
  const links = personalityLinks(state, person);
  const icons = { party: Landmark, organization: Users, company: BriefcaseBusiness, personal: Handshake, institution: Landmark };
  if (!links.length) return <div className="personality-empty"><Users size={24} aria-hidden="true" />Por ahora no consta ningún vínculo público de esta persona.</div>;
  return <ul className="personality-records">{links.map(({ id, kind, name, role, reference }) => {
    const Icon = icons[kind];
    return <li className="personality-link" key={kind + '/' + id}>
      <Icon aria-hidden="true" size={18} /><div><strong>{name}</strong><small>{role}</small></div>
      {reference && <button className="civic-action" type="button" onClick={() => onReference(reference)} aria-label={`Abrir ${name}`}>
        Ver ficha <ArrowUpRight size={14} aria-hidden="true" />
      </button>}
    </li>;
  })}</ul>;
}

function ProfileCareer({ state, person }: { state: GameState; person: PoliticalContact }) {
  const rows = personalityCareer(state, person);
  if (!rows.length) return <div className="personality-empty"><BriefcaseBusiness size={24} aria-hidden="true" />Todavía no constan cargos o mandatos en esta ficha.</div>;
  return <ol className="personality-career">{rows.map(row => <li key={row.id}><BriefcaseBusiness size={17} aria-hidden="true" />
    <div><strong>{row.label}</strong>{row.context && <small>{row.context}</small>}</div>
    {(row.start || row.end || row.current) && <Explain title="Periodo registrado" content="Fechas conocidas de los cargos y mandatos. Si falta una fecha, solo se muestra el dato conservado.">
      <span>{[row.start && formatCalendarDateShort(row.start), row.end ? formatCalendarDateShort(row.end) : row.current && 'En ejercicio'].filter(Boolean).join(' — ')}</span>
    </Explain>}
  </li>)}</ol>;
}

function ProfileActions({ state, person, meetingVisible, confirming, confirm, onSchedule, onMeeting, onAccept, onCancelMeeting, onDismiss }: {
  state: GameState; person: PoliticalContact; meetingVisible: boolean; confirming: boolean; confirm: (flag: boolean) => void;
  onSchedule: (appointment?: ScheduledEvent) => void; onMeeting: (event: ScheduledEvent, begin?: boolean) => void;
  onAccept: (id: string) => void; onCancelMeeting: (id: string) => void; onDismiss: () => void;
}) {
  if (confirming && canDismiss(state, person)) return <>
    <span className="personality-footer-context">Si confirmas, {person.name} dejará su cargo.</span>
    <button className="civic-action" type="button" onClick={() => confirm(false)}>Cancelar</button>
    <button className="civic-primary" type="button" onClick={() => { onDismiss(); confirm(false); }}>Confirmar destitución</button>
  </>;
  const active = activeAppointment(state, person.id);
  if (active) return <><span className="personality-footer-context"><CalendarDays size={16} aria-hidden="true" /> Reunión en curso</span>
    {!meetingVisible && <button className="civic-primary" type="button" onClick={() => onMeeting(active)}>Continuar reunión</button>}</>;
  if (!canRequestAppointmentWith(state, person) && !canDismiss(state, person)) return null;
  const pending = state.agenda.find(event => event.meeting?.personId === person.id && event.status === 'pending');
  const due = !!pending && nextAppointment(state)?.id === pending.id;
  const alternative = state.agenda.find(event => event.meeting?.personId === person.id && event.status === 'proposed'
    && (!pending || event.meeting.replacesId === pending.id));
  const alternativeProblem = alternative && counterOfferUnavailable(state, alternative);
  const availability = appointmentAvailabilityMessage(state, person);
  const date = alternative ?? pending;
  return <>
    {canDismiss(state, person) && <button className="civic-action" type="button" onClick={() => confirm(true)}>Destituir</button>}
    {date?.meeting && <span className="personality-footer-context"><CalendarDays size={15} aria-hidden="true" />
      {alternative ? 'Te propone otra cita' : 'Cita confirmada'} · {formatCalendarDateShort(date.date)} · {MEETING_SLOTS[date.meeting.slot].label} · {meetingDuration(date.meeting)} min
    </span>}
    {alternative ? <>
      <button className="civic-action" type="button" onClick={() => onCancelMeeting(alternative.id)}>Rechazar alternativa</button>
      <button className="civic-primary" type="button" disabled={!!alternativeProblem} title={alternativeProblem} onClick={() => onAccept(alternative.id)}>Aceptar alternativa</button>
    </> : pending ? <>
      <button className="civic-action" type="button" onClick={() => onCancelMeeting(pending.id)}>Cancelar cita</button>
      {due ? <button className="civic-primary" type="button" disabled={!!(state.civic.plenary.queue.length || state.civic.plenary.result)}
        onClick={() => onMeeting(pending, true)}>Iniciar reunión</button>
        : !pending.meeting?.extraordinary && <button className="civic-primary" type="button" onClick={() => onSchedule(pending)}>Reprogramar</button>}
    </> : <button className="civic-primary" title={availability} type="button" onClick={() => onSchedule()}>
      <CalendarDays size={16} aria-hidden="true" />{knownCustody(state, person) ? 'Solicitar visita' : 'Solicitar reunión'}
    </button>}
  </>;
}
