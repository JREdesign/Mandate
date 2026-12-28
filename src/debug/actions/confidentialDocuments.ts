import { learnConfidentialFact, knowsConfidentialFact, writeConfidentialFact } from '../../game/confidentialFacts';
import { publishKnownFact } from '../../game/proposals/conduct';
import { done, option, select, unavailable, type DebugAction } from '../types';

const testPrefix = 'prueba-documento/';

export const secretActions: DebugAction[] = [{
  id: 'society.secret-create', category: 'Sociedad', mode: 'Preparación', title: 'Preparar un documento reservado',
  description: 'Registra un hecho de prueba sobre una personalidad. Elige si tu personaje lo conoce antes de abrir su ficha o negociar.',
  fields: ({ state }) => [
    select('person', 'Personalidad', state.civic.contacts.filter(person => !person.deceased).map(person => option(person.id, person.name))),
    select('knowledge', 'Conocimiento del jugador', [option('hidden', 'Desconocido'), option('known', 'Conocido')], 'hidden'),
  ],
  run: ({ state }, { person, knowledge }) => {
    const subject = state.civic.contacts.find(row => row.id === person)!;
    const viewer = state.constitution.playerPersonId;
    const id = `${testPrefix}${subject.id}/${state.currentDate}`;
    if (state.confidentialFacts?.[id]) return unavailable('Ya existe un documento de prueba de hoy para esta persona. Puedes cambiar su conocimiento.');
    const next = writeConfidentialFact(state, {
      id, kind: 'reservado', subjectId: person, date: state.currentDate, title: 'Correspondencia privada del escenario de prueba',
      account: `El escenario de prueba registra que ${subject.name} mantuvo en reserva una reunión que contradice su postura pública. La correspondencia confirma la fecha y su participación.`,
      sensitivity: .86, knownBy: { [person]: { date: state.currentDate } },
    });
    // The subject normally knows their own conduct. This preparation can also simulate ignorance by a player subject.
    const prepared = knowledge === 'known' ? learnConfidentialFact(next, id, viewer, person) : person === viewer
      ? writeConfidentialFact(next, { ...next.confidentialFacts![id], knownBy: {} }) : next;
    return done(prepared, 'El documento consta en el registro real. Puedes abrir la ficha y comprobar quién puede consultarlo.');
  },
}, {
  id: 'society.secret-review', category: 'Sociedad', mode: 'Escenario', title: 'Comprobar el conocimiento de un secreto',
  description: 'Consulta el registro interno, permite saber u olvidar un documento de prueba o comprueba su publicación por el cauce habitual.',
  fields: ({ state }) => [
    select('fact', 'Documento', Object.values(state.confidentialFacts ?? {}).map(fact => option(fact.id, `${fact.title} · ${state.civic.contacts.find(person => person.id === fact.subjectId)?.name ?? fact.subjectId}`))),
    select('action', 'Actuación', [option('inspect', 'Consultar registro'), option('learn', 'Transmitir al jugador'), option('forget', 'Retirar el conocimiento de prueba'), option('publish', 'Probar la publicación')], 'inspect'),
  ],
  run: ({ state }, { fact: id, action }) => {
    const fact = state.confidentialFacts?.[id];
    if (!fact) return unavailable('El documento ya no consta en el registro.');
    const viewer = state.constitution.playerPersonId;
    if (action === 'inspect') return done(state, `Conocido por el jugador: ${knowsConfidentialFact(fact, viewer) ? 'sí' : 'no'}. Publicación: ${fact.publicOn ?? 'ninguna'}. Personas que lo conocen en privado: ${Object.keys(fact.knownBy).length}.`);
    if (!id.startsWith(testPrefix) || fact.publicOn) return unavailable('Solo se puede alterar o publicar un documento reservado de prueba desde aquí.');
    if (action === 'forget') {
      const { [viewer]: _knowledge, ...knownBy } = fact.knownBy;
      return done(writeConfidentialFact(state, { ...fact, knownBy }), 'El documento permanece registrado y el jugador deja de conocerlo.');
    }
    const known = learnConfidentialFact(state, id, viewer, Object.hasOwn(fact.knownBy, fact.subjectId) ? fact.subjectId : undefined);
    if (action === 'learn') return done(known, 'El personaje conoce el documento. Compruébalo en la ficha y en Propuestas.');
    const publicState = publishKnownFact(known, id);
    return publicState === known ? unavailable('Las circunstancias impiden publicar el documento.') : done(publicState, 'El documento se ha hecho público por el cauce habitual.');
  },
}];
