import { addDays } from '../../game/calendar';
import { answerProposal, editProposal, negotiationFor, newProposal, proposalChoices, proposalContext, replacementFor } from '../../game/proposals';
import { isSubstantive, proposalCard } from '../../game/proposals/catalog';
import type { ProposalSide, ProposalTerms } from '../../game/proposals/model';
import { relationshipOwner, setRelationshipModifier } from '../../game/relationships';
import type { GameState } from '../../game/types';
import { done, number, option, select, unavailable, type DebugAction } from '../types';

const active = (state: GameState) => state.agenda.flatMap(event => {
  if (event.status !== 'active' || !event.meeting) return [];
  const context = proposalContext(state, event.meeting.personId);
  return context ? [context] : [];
})[0];

function prepare(state: GameState, family: string, outcome: string) {
  const context = active(state);
  if (!context) return undefined;
  const row = negotiationFor(context);
  for (const side of ['offered', 'requested'] as const satisfies readonly ProposalSide[]) {
    for (const element of proposalChoices(context, row, side)) {
      if (!isSubstantive(element) || family !== 'cualquiera' && element.kind !== family) continue;
      const terms: ProposalTerms = { offered: [], requested: [], [side]: [element] };
      const draft = editProposal(state, context.person.id, terms);
      const draftContext = active(draft)!;
      const next = answerProposal(draft, context.person.id, 'send', replacementFor(negotiationFor(draftContext)) ?? undefined);
      const response = negotiationFor(active(next)!).response;
      if (next !== draft && response && (response.status === outcome || outcome === 'cualquiera')) {
        return { draft, next, title: proposalCard(context, element).title };
      }
    }
  }
}

export const proposalActions: DebugAction[] = [{
  id: 'society.proposal-rehearsal', category: 'Sociedad', mode: 'Preparación', title: 'Preparar una prueba de Propuestas',
  description: 'En una audiencia ordinaria activa, busca condiciones que produzcan la respuesta elegida con el motor habitual. Vuelve a abrir la reunión para probar el envío.',
  unavailable: ({ state }) => !active(state) ? 'Inicia una reunión ordinaria y cierra su ventana para preparar la prueba.' : undefined,
  fields: () => [
    select('family', 'Actuación', [option('cualquiera', 'Cualquiera'), option('appointment', 'Nombramiento'),
      option('commitment', 'Compromiso verificable'), option('parliament', 'Respaldo legislativo')], 'cualquiera'),
    select('outcome', 'Situación', [option('aceptada', 'Aceptación'), option('rechazada', 'Rechazo'),
      option('contraoferta', 'Contraoferta'), option('ultima', 'Poco margen restante')], 'contraoferta'),
    number('relation', 'Ajuste temporal de relación', -55, 55, 0, true),
  ],
  run: ({ state }, { family, outcome, relation }) => {
    const context = active(state)!;
    const previous = negotiationFor(context);
    if (previous.counter || previous.round > 0) return unavailable('Usa una reunión que todavía no haya evaluado propuestas.');
    const amount = Number(relation);
    const owner = relationshipOwner(state.civic, context.person);
    const id = 'ajuste-relacion-propuestas';
    let prepared = amount ? setRelationshipModifier(state, owner, id,
      { id, label: 'Prueba de negociación', value: amount, expiresOn: addDays(state.currentDate, 60) }) : state;
    if (outcome === 'ultima') {
      // Only count genuine rejected attempts. Never apply simulated agreements while preparing the scenario.
      for (let i = 0; i < 6; i++) {
        const draft = prepare(prepared, 'cualquiera', 'rechazada');
        if (!draft) break;
        const after = negotiationFor(active(draft.next)!);
        const reset = newProposal(draft.next, context.person.id);
        if (reset === draft.next) break;
        prepared = reset;
        if (after.disposition <= 34 || after.roundLimit - after.round === 1) {
          const next = prepare(prepared, family, 'cualquiera');
          return done(next?.draft ?? prepared, 'Queda poco margen tras varios rechazos ordinarios. Continúa la reunión.');
        }
      }
      return unavailable('Los asuntos de esta reunión no permiten reproducir esa secuencia. Prueba otro interlocutor o ajusta la relación.');
    }
    const trial = prepare(prepared, family, outcome);
    return trial ? done(trial.draft, `Se ha preparado «${trial.title}». Continúa la reunión y presenta el borrador.`)
      : unavailable('Las condiciones válidas de esta reunión producen otro resultado. Prueba otro interlocutor o ajusta la relación.');
  },
}];
