import { isAvailableInterlocutor } from '../../game/appointments';
import { addDays, daysBetween } from '../../game/calendar';
import { contactRole } from '../../game/characters';
import { canHoldPrototypeMobilization } from '../../game/constitution/rules';
import { applyIncident } from '../../game/exchange/events';
import { issueContactInitiative, topicsForContact } from '../../game/interlocution';
import { organizationReaction } from '../../game/legislation';
import { addNews } from '../../game/news';
import { groupExplanation, relationshipExplanation } from '../../game/opinions';
import { organizationsFor } from '../../game/organizations';
import { leaveOffice } from '../../game/personnel';
import { startPersonalFinances } from '../../game/personalFinances';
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
    id: 'society.relation', category, mode: 'Preparación', title: 'Modificar una relación personal',
    description: 'Añade un ajuste temporal y consultable a la valoración de un interlocutor.',
    fields: ({ state }) => [select('person', 'Personalidad', people(state).map(person => personOption(state, person))),
      number('change', 'Ajuste de relación (puntos)', -100, 100, -20, true),
      number('duration', 'Vigencia (días)', 1, 365, 60, true)],
    run: ({ state }, { person, change, duration }) => {
      const contact = people(state).find(row => row.id === person)!;
      const modifier = { id: 'ajuste-relacion-prueba', label: 'Ajuste de escenario', value: Number(change),
        expiresOn: addDays(state.currentDate, Number(duration)) };
      const revised = { ...contact, modifiers: [...contact.modifiers.filter(row => row.id !== modifier.id), modifier] };
      const next = { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(row => row === contact ? revised : row) } };
      return done(next, `Relación resultante con ${contact.name}: ${relationshipExplanation(next, revised).value}/100.`);
    },
  },
  {
    id: 'society.initiative', category, mode: 'Acontecimiento', title: 'Provocar una iniciativa de interlocución',
    description: 'Una personalidad competente se pronuncia, envía un mensaje o solicita una audiencia sobre un asunto real.',
    fields: ({ state }, { person }) => {
      const interlocutors = people(state).filter(row => topicsForContact(state, row).length);
      const selected = interlocutors.find(row => row.id === person);
      const topics = selected ? topicsForContact(state, selected) : [];
      return [select('person', 'Interlocutor', interlocutors.map(row => personOption(state, row))),
        select('topic', 'Asunto', topics.map(row => option(row.id, row.title)), topics[0]?.id),
        select('channel', 'Canal', [option('reunion', 'Petición de reunión'), option('mensaje', 'Comunicación privada'),
          option('declaracion', 'Declaración pública')], 'reunion')];
    },
    run: ({ state }, { person, topic, channel }) => {
      const contact = people(state).find(row => row.id === person)!;
      const topicRow = topicsForContact(state, contact).find(row => row.id === topic)!;
      const revised = issueContactInitiative(state, contact, topicRow, channel as 'reunion' | 'mensaje' | 'declaracion', channel !== 'declaracion');
      if (revised === state) return unavailable('El interlocutor no puede usar ese canal o ya se pronunció hoy.');
      if (channel === 'reunion' && !revised.civic.messages[0]?.invitation)
        return unavailable('No hay un turno libre o ya hay una cita con esta persona.');
      return done(revised, channel === 'declaracion' ? 'Declaración publicada en la crónica.' : 'La comunicación ya está disponible en Mensajes privados.');
    },
  },
  {
    id: 'society.commitment', category, mode: 'Preparación', title: 'Acercar la revisión de un compromiso',
    description: 'Acerca el vencimiento de un acuerdo aceptado. Su cumplimiento depende del expediente o de los pagos reales.',
    fields: ({ state }) => [select('commitment', 'Acuerdo aceptado', (state.civic.interlocution?.commitments ?? [])
      .filter(row => row.status === 'aceptado' && row.deadline > state.currentDate).map(row => option(row.id, row.topic.title))),
    select('deadline', 'Vencimiento de prueba', [option('manana', 'Mañana'), option('cierre', 'Tras el próximo cierre mensual')], 'cierre')],
    run: ({ state }, { commitment, deadline }) => {
      const ledger = state.civic.interlocution!;
      const next = deadline === 'manana' ? addDays(state.currentDate, 1) : addDays(nextClosure(state.currentDate), 1);
      const commitments = ledger.commitments.map(row => row.id === commitment ? { ...row, deadline: next } : row);
      return done({ ...state, civic: { ...state.civic, interlocution: { ...ledger, commitments } } },
        `Revisión prevista para el ${next}. El reloj comprobará la condición original.`);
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
