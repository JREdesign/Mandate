import { acceptCounterOffer, appointmentAvailableOn, firstMeetingSlot, isAvailableInterlocutor, requestAppointment } from '../../game/appointments';
import { MAX_LEVEL } from '../../game/budgetLevels';
import { addDays, daysBetween } from '../../game/calendar';
import { contactRole } from '../../game/characters';
import { canHoldPrototypeMobilization } from '../../game/constitution/rules';
import { applyIncident } from '../../game/exchange/events';
import { canOfferCommitment, createCommitment, interlocutionLedger } from '../../game/commitments';
import { issueContactInitiative, ordinaryInitiativeUnavailable, topicsForContact } from '../../game/interlocution';
import { registerInteriorIncident } from '../../game/interior/emergency';
import { registerJudicialLead } from '../../game/justice/cases/model';
import { judicialRegion } from '../../game/justice/cases/origins';
import { organizationReaction } from '../../game/legislation';
import { addNews } from '../../game/news';
import { groupExplanation, relationshipExplanation } from '../../game/opinions';
import { organizationsFor } from '../../game/organizations';
import { leaveOffice } from '../../game/personnel';
import { startPersonalFinances } from '../../game/personalFinances';
import { relationshipOwner, setRelationshipModifier } from '../../game/relationships';
import type { GameState } from '../../game/types';
import { nextClosure } from '../calendar';
import { controlledRegions } from './shared';
import { done, number, option, select, unavailable, type DebugAction } from '../types';

const category = 'Sociedad';
const people = (state: GameState) => state.civic.contacts.filter(person => isAvailableInterlocutor(state, person));
const personOption = (state: GameState, person: GameState['civic']['contacts'][number]) =>
  option(person.id, `${person.name} · ${contactRole(state.civic, person)}`);
const eligibleMobilizations = (state: GameState) => organizationsFor(state.civic).filter(group => {
  const record = state.civic.organizations[group.id];
  return group.category !== 'medio' && group.category !== 'secta' && record?.mobilization === 'calma'
    && (!record.lastActionDate || daysBetween(record.lastActionDate, state.currentDate) >= 14)
    && canHoldPrototypeMobilization(state.constitution.provisions, group.category);
});

export const societyActions: DebugAction[] = [
  {
    id: 'society.person', category, mode: 'Acontecimiento', title: 'Incorporar una personalidad',
    description: 'Provoca el acontecimiento de llegada. El sistema ordinario genera la identidad, el nombre y la ficha pública.',
    fields: context => [select('region', 'Región de llegada', controlledRegions(context))],
    run: ({ state }, { region }) => {
      const event = applyIncident(state, 'llegada', region);
      if (!event) return unavailable('La llegada está en recuperación o la región no puede acoger el acontecimiento.');
      return done(startPersonalFinances(addNews(event.state, [event.news])), event.news.headline);
    },
  },
  {
    id: 'society.relation', category, mode: 'Preparación', title: 'Modificar una relación',
    description: 'Añade un ajuste temporal a la valoración de la persona o de la entidad que representa.',
    fields: ({ state }) => [select('person', 'Personalidad', people(state).map(person => personOption(state, person))),
      number('change', 'Ajuste de relación (puntos)', -100, 100, -20, true),
      number('duration', 'Vigencia (días)', 1, 365, 60, true)],
    run: ({ state }, { person, change, duration }) => {
      const contact = people(state).find(row => row.id === person)!;
      const modifier = { id: 'ajuste-relacion-prueba', label: 'Ajuste de escenario', value: Number(change),
        expiresOn: addDays(state.currentDate, Number(duration)) };
      const owner = relationshipOwner(state.civic, contact);
      const next = setRelationshipModifier(state, owner, modifier.id, modifier);
      const current = next.civic.contacts.find(row => row.id === contact.id)!;
      return done(next, `Valoración a través de ${contact.name}: ${relationshipExplanation(next, current).value} %.`);
    },
  },
  {
    id: 'society.initiative', category, mode: 'Acontecimiento', title: 'Provocar una iniciativa de interlocución',
    description: 'Una personalidad competente se pronuncia, envía un mensaje o solicita una audiencia sobre un asunto real.',
    fields: ({ state }, { person }) => {
      const eligible = (row: GameState['civic']['contacts'][number]) => topicsForContact(state, row).filter(topic => !ordinaryInitiativeUnavailable(state, row, topic));
      const interlocutors = people(state).filter(row => eligible(row).length);
      const selected = interlocutors.find(row => row.id === person);
      const topics = selected ? eligible(selected) : [];
      return [select('person', 'Interlocutor', interlocutors.map(row => personOption(state, row))),
        select('topic', 'Asunto', topics.map(row => option(row.id, row.title)), topics[0]?.id),
        select('channel', 'Canal', [option('reunion', 'Petición de reunión'), option('mensaje', 'Comunicación privada'),
          option('declaracion', 'Declaración pública')], 'reunion'),
        select('offer', 'Propuesta verificable', [option('no', 'Sin propuesta'), option('si', 'Intentar incluir una propuesta')], 'no')];
    },
    run: ({ state }, { person, topic, channel, offer }) => {
      const contact = people(state).find(row => row.id === person)!;
      const topicRow = topicsForContact(state, contact).find(row => row.id === topic)!;
      const reason = ordinaryInitiativeUnavailable(state, contact, topicRow);
      if (reason) return unavailable(reason);
      const revised = issueContactInitiative(state, contact, topicRow, channel as 'reunion' | 'mensaje' | 'declaracion', offer === 'si');
      if (revised === state) return unavailable('El interlocutor no puede usar ese canal ahora.');
      if (channel === 'reunion' && !revised.civic.messages[0]?.invitation)
        return unavailable('No hay un turno libre o ya hay una cita con esta persona.');
      return done(revised, channel === 'declaracion' ? 'Declaración publicada en la crónica.' : 'La comunicación ya está disponible en Mensajes privados.');
    },
  },
  {
    id: 'society.appointment', category, mode: 'Preparación', title: 'Reservar un turno disponible',
    description: 'Solicita una reunión mediante la agenda común. Durante la cita se pueden comprobar las respuestas y la disponibilidad posterior.',
    fields: ({ state }) => [select('person', 'Personalidad', people(state).map(person => personOption(state, person)))],
    run: ({ state }, { person }) => {
      const contact = people(state).find(row => row.id === person)!;
      const turn = firstMeetingSlot(state, state.currentDate, undefined, contact);
      if (!turn) return unavailable('No hay un turno disponible para esta cita.');
      const response = requestAppointment(state, person, { ...turn, visibility: 'discreta' });
      if (!response.event) return unavailable(response.reply);
      const next = response.status === 'counter' ? acceptCounterOffer(response.state, response.event.id) : response.state;
      return done(next, `Disponibilidad desde ${appointmentAvailableOn(state, contact)}. Cita del ${response.event.date} en Agenda.`);
    },
  },
  {
    id: 'society.offer', category, mode: 'Preparación', title: 'Preparar una propuesta presupuestaria',
    description: 'Registra una propuesta sobre una necesidad vigente. La reunión permite aceptarla y los cierres comprueban el resultado.',
    fields: ({ state }, { person }) => {
      const interlocutors = people(state).filter(row => topicsForContact(state, row).some(topic => topic.demand?.kind === 'allocation'));
      const contact = interlocutors.find(row => row.id === person);
      const topics = contact ? topicsForContact(state, contact).filter(topic => topic.demand?.kind === 'allocation') : [];
      return [select('person', 'Contraparte', interlocutors.map(row => personOption(state, row))),
        select('topic', 'Necesidad', topics.map(row => option(row.id, row.title))),
        select('levels', 'Refuerzo', [option('5', 'Menor · 5 niveles'), option('10', 'Importante · 10 niveles'),
          option('15', 'Estratégico · 15 niveles')], '5')];
    },
    run: ({ state }, { person, topic, levels }) => {
      const contact = people(state).find(row => row.id === person)!;
      const subject = topicsForContact(state, contact).find(row => row.id === topic);
      if (subject?.demand?.kind !== 'allocation') return unavailable('El asunto ya no admite un compromiso presupuestario.');
      const baseline = subject.demand.baseline ?? subject.demand.threshold - 5;
      const threshold = baseline + Number(levels);
      if (threshold > MAX_LEVEL) return unavailable('El refuerzo supera el máximo de la partida.');
      const condition = { ...subject.demand, baseline, threshold };
      if (!canOfferCommitment(state, relationshipOwner(state.civic, contact), condition)) return unavailable('Ya existe un acuerdo equivalente o la condición está satisfecha.');
      const ledger = interlocutionLedger(state);
      const offer = createCommitment(state, contact, { ...subject, demand: condition }, 'discreta', 'ofrecido');
      return done({ ...state, civic: { ...state.civic, interlocution: { ...ledger, commitments: [offer, ...ledger.commitments] } } },
        'Propuesta disponible en Compromisos. Acuerda su aceptación en una reunión.');
    },
  },
  {
    id: 'society.commitment', category, mode: 'Preparación', title: 'Acercar la revisión de un compromiso',
    description: 'Acerca el vencimiento de un acuerdo aceptado. Su cumplimiento depende del expediente o de los pagos reales.',
    fields: ({ state }) => [select('commitment', 'Acuerdo aceptado', (state.civic.interlocution?.commitments ?? [])
      .filter(row => row.status === 'aceptado' && row.deadline > state.currentDate).map(row => option(row.id, row.topic.title))),
    select('deadline', 'Vencimiento de prueba', [option('manana', 'Mañana'), option('recordatorio', 'En ocho días'),
      option('cierre', 'Tras el próximo cierre mensual')], 'cierre')],
    run: ({ state }, { commitment, deadline }) => {
      const ledger = state.civic.interlocution!;
      const next = deadline === 'manana' ? addDays(state.currentDate, 1) : deadline === 'recordatorio'
        ? addDays(state.currentDate, 8) : addDays(nextClosure(state.currentDate), 1);
      const commitments = ledger.commitments.map(row => row.id === commitment ? { ...row, deadline: next } : row);
      return done({ ...state, civic: { ...state.civic, interlocution: { ...ledger, commitments } } },
        `Revisión prevista para el ${next}. El reloj comprobará la condición original.`);
    },
  },
  {
    id: 'society.critical', category, mode: 'Escenario', title: 'Preparar dos avisos críticos simultáneos',
    description: 'Registra un temporal grave y la apertura conocida de una causa basada en una denuncia infundada contra el personaje del jugador.',
    fields: context => [select('region', 'Región del temporal', controlledRegions(context))],
    run: ({ state, geography }, { region }) => {
      const player = state.civic.contacts.find(person => person.id === state.constitution.playerPersonId);
      const venue = player && judicialRegion(state, player, geography);
      if (!player || !venue) return unavailable('La Fiscalía no tiene competencia sobre el personaje actual.');
      const incident = registerInteriorIncident(state, region, 'temporal', .97, geography);
      if (incident === state) return unavailable('Protección Civil ya atiende un incidente o la región no está disponible.');
      const next = registerJudicialLead(incident, { id: `prueba-avisos-${state.currentDate}`, personId: player.id, regionId: venue,
        category: 'integridad-publica', trace: .2, occurred: false, severity: .4, source: 'denuncia',
        reason: 'Una denuncia queda pendiente de comprobar en instrucción.' }, geography);
      if (next === incident) return unavailable('La Fiscalía no puede abrir la instrucción en este escenario.');
      return done(next, 'El temporal y la apertura conocida de la causa quedan en la cola de avisos críticos.');
    },
  },
  {
    id: 'society.mobilization', category, mode: 'Acontecimiento', title: 'Provocar una movilización social',
    description: 'Convoca una protesta o huelga bajo las condiciones legales actuales y publica la reacción de la organización.',
    fields: ({ state }) => [select('group', 'Organización', eligibleMobilizations(state).map(group => option(group.id, group.name)))],
    run: ({ state }, { group }) => {
      const organization = eligibleMobilizations(state).find(row => row.id === group)!;
      const result = organizationReaction(state, state.civic, organization, groupExplanation(state, group).value);
      return done(addNews({ ...state, civic: result.civic }, [result.news]), result.news.headline);
    },
  },
  {
    id: 'society.succession', category, mode: 'Escenario', title: 'Relevar a un representante',
    description: 'Hace que un representante deje el cargo y aplica la sucesión ordinaria de su organización.',
    fields: ({ state }) => [select('person', 'Representante', people(state).filter(row => row.kind === 'social' && row.postId)
      .map(row => personOption(state, row)))],
    run: ({ state }, { person }) => {
      const prior = state.civic.contacts.find(row => row.id === person)!;
      const civic = leaveOffice(state.civic, state.politics, person);
      const next = startPersonalFinances({ ...state, civic });
      const successor = civic.contacts.find(row => row.postId === prior.postId);
      return done(next, successor ? `${successor.name} ha asumido la representación.` : 'El cargo ha quedado vacante.');
    },
  },
];
