import { canRequestAppointmentWith, firstMeetingSlot, isAvailablePerson, requestAppointment } from '../../game/appointments';
import { eligibleElectionParties } from '../../game/constitution/rules';
import { changeGovernmentPact, dissolveParliament } from '../../game/governance';
import { billOutlook, hasSimpleMajority, plenaryOpen } from '../../game/legislation';
import { meetingActionOffered } from '../../game/meetings';
import { MINISTRIES } from '../../game/ministries';
import { appointmentIncompatibility, dismissContact, leaveOffice } from '../../game/personnel';
import { startPersonalFinances } from '../../game/personalFinances';
import { normalizePartyShares, resolveGeneralElection } from '../../game/politics';
import { lawTitle } from '../../game/policies';
import type { GameState } from '../../game/types';
import { done, number, option, select, unavailable, type DebugAction } from '../types';

const category = 'Política';
const electionParties = (state: GameState) => {
  const eligible = eligibleElectionParties(state);
  return state.politics.parties.filter(party => eligible.includes(party.id));
};

function pollingScenario(state: GameState, id: string, share: number): GameState {
  const others = state.politics.parties.filter(party => party.id !== id);
  const remaining = others.reduce((sum, party) => sum + Math.max(.1, party.pollingShare), 0);
  const parties = normalizePartyShares(state.politics.parties.map(party => ({ ...party,
    pollingShare: party.id === id ? share : (100 - share) * Math.max(.1, party.pollingShare) / remaining,
  })));
  return { ...state, politics: { ...state.politics, parties } };
}

export const politicalActions: DebugAction[] = [
  {
    id: 'politics.popularity', category, mode: 'Preparación', title: 'Cambiar la popularidad presidencial',
    description: 'Ajusta el valor de partida del indicador. La opinión pública vuelve a evolucionar de acuerdo con sus factores ordinarios.',
    fields: ({ state }) => [number('value', 'Popularidad (0–100)', 0, 100, state.leader.popularity, false,
      'Valor actual del personaje en el ejercicio del poder. La evolución posterior sigue su tendencia normal.')],
    run: ({ state }, { value }) => done({ ...state, leader: { ...state.leader, popularity: Number(value) } },
      `Popularidad preparada en ${value}/100.`),
  },
  {
    id: 'politics.election', category, mode: 'Escenario', title: 'Preparar apoyo electoral o convocar elecciones',
    description: 'Registra la convocatoria vigente o prepara la intención de voto. El escrutinio y los relevos se producen en la fecha electoral.',
    fields: ({ state }, { action = 'convocatoria' }) => [
      select('action', 'Escenario', [option('convocatoria', 'Convocar elecciones anticipadas'), option('apoyo', 'Fijar intención de voto'),
        option('victoria', 'Preparar victoria del partido del jugador'), option('derrota', 'Preparar derrota del partido del jugador')], 'convocatoria'),
      ...(action === 'apoyo' ? [select('party', 'Partido elegible', electionParties(state).map(party => option(party.id, party.acronym)),
        state.politics.playerPartyId), number('share', 'Intención de voto (%)', .1, 98, 45, false,
        'Cuota objetivo antes de la normalización de todas las candidaturas. No altera los escaños vigentes.')] : []),
    ],
    run: ({ state }, { action, party, share }) => {
      if (action === 'convocatoria') {
        const next = dissolveParliament(state);
        return next === state ? unavailable('La Constitución o el estado de la legislatura impiden esta convocatoria.')
          : done(next, `Elecciones anticipadas convocadas para el ${next.politics.calledElectionDate}.`);
      }
      const id = party ?? state.politics.playerPartyId;
      const eligible = electionParties(state);
      if (!eligible.some(row => row.id === id) || eligible.length < 2)
        return unavailable('La simulación electoral requiere varias candidaturas elegibles, incluida la elegida.');
      const next = pollingScenario(state, id, action === 'victoria' ? 85 : action === 'derrota' ? .1 : Number(share));
      const scheduled = state.politics.calledElectionDate ?? state.politics.nextScheduledElectionDate;
      if (action !== 'apoyo') {
        if (!scheduled) return unavailable('No hay fecha electoral en el marco institucional vigente.');
        const forecast = resolveGeneralElection(next.politics, scheduled, !!state.politics.calledElectionDate, eligible.map(row => row.id));
        if ((forecast.lastElection.winningPartyId === id) !== (action === 'victoria'))
          return unavailable('La composición de candidaturas no permite preparar ese resultado con esta distribución.');
      }
      return done(next, scheduled ? `Intención de voto preparada. Las urnas siguen previstas para el ${scheduled}.`
        : 'Intención de voto preparada.');
    },
  },
  {
    id: 'politics.office', category, mode: 'Escenario', title: 'Preparar un relevo ministerial',
    description: 'Prueba el cese, la salida con sucesión o la audiencia ordinaria de nombramiento de un titular.',
    fields: ({ state }, { action = 'cese' }) => [
      select('action', 'Actuación', [option('cese', 'Cesar al titular y dejar vacante'), option('salida', 'Salida del titular con sucesión'),
        option('nombrar', 'Agendar un nombramiento')], 'cese'),
      select('portfolio', 'Cartera', MINISTRIES.filter(row => action === 'nombrar' || state.civic.cabinet[row.id])
        .map(row => option(row.id, row.name))),
      ...(action === 'nombrar' ? [select('person', 'Candidato', state.civic.contacts.filter(person => canRequestAppointmentWith(state, person)
        && meetingActionOffered(state, person, 'nombrar') && !appointmentIncompatibility(state, person))
        .map(person => option(person.id, person.name)))] : []),
    ],
    run: ({ state }, { action, portfolio, person }) => {
      const id = state.civic.cabinet[portfolio];
      if (action === 'cese') {
        const next = dismissContact(state, id);
        return next === state ? unavailable('El Gobierno no puede cesar a la persona titular.') : done(next, 'La cartera queda vacante.');
      }
      if (action === 'salida') {
        const incumbent = state.civic.contacts.find(row => row.id === id);
        if (!isAvailablePerson(incumbent)) return unavailable('No hay un ministro en activo que pueda dejar el cargo.');
        const civic = leaveOffice(state.civic, state.politics, id);
        return done(startPersonalFinances({ ...state, civic }), 'Se ha aplicado la sucesión ordinaria de la cartera.');
      }
      if (id === person) return unavailable('La persona ya ocupa la cartera.');
      const slot = firstMeetingSlot(state);
      if (!slot) return unavailable('No hay un turno disponible en la agenda.');
      const result = requestAppointment(state, person, { ...slot, visibility: 'discreta', target: { portfolioId: portfolio } });
      if (result.status === 'declined') return unavailable(result.reply);
      return done(result.state, result.status === 'counter' ? result.reply : 'Nombramiento en agenda. La aceptación se decide en la audiencia.');
    },
  },
  {
    id: 'politics.vote', category, mode: 'Escenario', title: 'Preparar una votación favorable o desfavorable',
    description: 'Ajusta compromisos parlamentarios o utiliza las rupturas de pacto existentes. La votación se celebra en el pleno ordinario.',
    unavailable: ({ state }) => plenaryOpen(state) ? 'Prepara la votación antes de que se abra el pleno.' : undefined,
    fields: ({ state }) => [select('bill', 'Proyecto de ley en trámite',
      state.civic.bills.map(row => option(row.id, lawTitle(row))), state.civic.bills.length === 1 ? state.civic.bills[0].id : undefined),
    select('result', 'Resultado que se quiere probar', [option('si', 'Mayoría favorable'), option('no', 'Rechazo')], 'si')],
    run: ({ state }, { bill, result }) => {
      const target = state.civic.bills.find(row => row.id === bill)!;
      const actors = state.civic.contacts.filter(person => isAvailablePerson(person) && person.kind === 'parlamentario'
        && !state.politics.brokenPactIds.includes(person.affiliationId)
        && state.politics.parties.some(party => party.id === person.affiliationId && party.seats > 0));
      let next = { ...state, civic: { ...state.civic, bills: state.civic.bills.map(row => row.id !== bill ? row : {
        ...row, pledges: result === 'si' ? [...new Set([...row.pledges, ...actors.map(person => person.id)])] : [],
      }) } };
      const count = () => {
        const proposal = next.civic.bills.find(row => row.id === bill)!;
        return billOutlook(next, proposal, proposal.pledges).result;
      };
      if (result === 'no' && hasSimpleMajority(count())) for (const id of state.politics.coalitionPartyIds) {
        if (id === state.politics.rulingPartyId) continue;
        next = changeGovernmentPact(next, id);
        if (!hasSimpleMajority(count())) break;
      }
      const { yes, no } = count();
      if (hasSimpleMajority({ yes, no }) !== (result === 'si'))
        return unavailable('La cámara, los pactos y los compromisos de este expediente no permiten preparar ese resultado.');
      return done(next, `Previsión actual del pleno: ${yes} a favor, ${no} en contra. Votación prevista para el ${target.voteDate}.`);
    },
  },
];
