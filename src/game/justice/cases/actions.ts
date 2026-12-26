import { addDays, addMonths } from '../../calendar';
import { applicableJudicialLaw, capitalSentenceAllowed, canOrderExecutiveDetention, executiveClemencyAuthority, provisionalDays } from '../../constitution/individualJustice';
import { canTakeDirectExecutiveDecision } from '../../constitution/rules';
import { controlsServiceRegion } from '../../territory/orders';
import type { TransportGeography } from '../../transportGeography';
import type { GameState } from '../../types';
import { initialSentenceEntry, releaseJudicialCustody, startJudicialCustody } from './custody';
import { notifyJudicial, publicClemencyAdvocate, reportJudicialStage } from './publicity';
import { currentCustody, knownJudicialCase, writeJudicialCase } from './queries';
import type { ClemencyDecision, JudicialAction, JudicialCase } from './types';

export function detentionLawful(state: GameState, row: JudicialCase) {
  return row.detention?.authority === 'judicial' || row.detention?.authority === 'ejecutiva'
    && state.constitution.provisions['garantias-judiciales'] === 'suspendidas'
    && state.constitution.provisions['independencia-judicial'] !== 'independiente'
    && applicableJudicialLaw(state, 'seguridad-ciudadana', 0) >= 2;
}

export function enforceDetention(state: GameState, row: JudicialCase) {
  if (!row.detention || row.detention.endedOn || row.detention.effectiveOn || row.verdict || !detentionLawful(state, row)) return state;
  const date = state.currentDate;
  const disclosed = { ...row, ...(row.detention.authority === 'ejecutiva' ? { informedOn: row.informedOn ?? date } : {}) };
  const next = startJudicialCustody(state, disclosed, 'provisional', addDays(date, provisionalDays(state, row.detention.authority === 'ejecutiva')));
  return reportJudicialStage(next, disclosed, 'detencion', `${row.personName} queda en detención provisional`,
    `${row.detention.authority === 'judicial' ? 'Interior ejecuta una orden judicial.' : 'Interior ejecuta una orden del Gobierno.'} La causa permanece en investigación.`,
    { governmentDelta: row.detention.authority === 'ejecutiva' ? -1.35 : undefined });
}

export function makeClemencyPetition(state: GameState, row: JudicialCase, autonomous: boolean): GameState {
  if (row.petition || row.verdict?.kind !== 'pena de muerte' || !row.executionDue || row.executedOn) return state;
  const date = state.currentDate;
  const advocate = publicClemencyAdvocate(state);
  const reviewOn = addDays(date, autonomous ? 10 : 8);
  const minimumExecution = addDays(reviewOn, 2);
  const record = { ...row, informedOn: row.informedOn ?? date, executionDue: row.executionDue > minimumExecution ? row.executionDue : minimumExecution,
    petition: { date, reviewOn } };
  const title = `Petición de conmutación para ${row.personName}`;
  const summary = autonomous ? 'La defensa solicita conmutar la pena antes de la fecha de ejecución.'
    : 'La solicitud se registra para revisión por la autoridad competente.';
  const next = notifyJudicial(writeJudicialCase(state, record), record, 'peticion-clemencia', title, summary, autonomous, advocate.senderId);
  return advocate.canPublish && autonomous ? reportJudicialStage(next, record, 'peticion', title, summary) : next;
}

export function applyClemency(state: GameState, row: JudicialCase, action: ClemencyDecision['action'], authority: ClemencyDecision['authority']) {
  const date = state.currentDate;
  const custody = currentCustody(row);
  const record: JudicialCase = { ...row, clemency: { date, action, authority },
    entryDue: undefined, executionDue: undefined,
    ...(row.petition ? { petition: { ...row.petition, decidedOn: date } } : {}) };
  let next = writeJudicialCase(state, record);
  if (action === 'conmutar') {
    const months = commutedMonths(row);
    next = custody ? startJudicialCustody(next, record, 'prision', addMonths(date, months))
      : writeJudicialCase(next, { ...record, entryDue: initialSentenceEntry(date) });
  } else if (custody) next = releaseJudicialCustody(next, record);
  else if (row.detention && !row.detention.endedOn) next = writeJudicialCase(next, { ...record, detention: { ...row.detention, endedOn: date } });
  const headline = `${row.personName} ${action === 'conmutar' ? 'recibe una conmutación de pena' : action === 'indultar' ? 'recibe un indulto' : 'recupera la libertad provisional'}`;
  return reportJudicialStage(next, record, `clemencia-${date}`, headline,
    `${authority === 'revision' ? 'La autoridad competente revisa la ejecución de la resolución.' : 'La decisión emana de la potestad de clemencia vigente.'} El expediente conserva la resolución original.`,
    { governmentDelta: authority === 'revision' ? undefined : -.7 - row.lead.severity * .6 });
}

export const commutedMonths = (row: JudicialCase) => Math.round(54 + row.lead.severity * 120);

export function judicialActionUnavailable(state: GameState, row: JudicialCase, action: JudicialAction, geography?: TransportGeography): string | undefined {
  if (state.campaignEnd || !knownJudicialCase(state, row.id)) return 'El expediente no está disponible.';
  const self = row.lead.personId === state.constitution.playerPersonId;
  const custody = currentCustody(row);
  if (action === 'pedir-clemencia') {
    if (row.verdict?.kind !== 'pena de muerte' || !row.executionDue || row.petition) return 'Ya existe una petición o no hay una pena capital pendiente.';
    if (!self && !canTakeDirectExecutiveDecision(state)) return 'Solo quien tenga autoridad ejecutiva puede presentar una solicitud en nombre de las instituciones.';
    return;
  }
  if (self || !canTakeDirectExecutiveDecision(state) || !controlsServiceRegion(state, row.lead.regionId, geography))
    return 'No puede intervenir sin la autoridad ejecutiva necesaria sobre este expediente y su territorio. Tampoco puede intervenir en su propio expediente.';
  if (action === 'detener') {
    if (row.phase !== 'investigacion' || row.verdict || custody || row.detention?.endedOn) return 'La persona solo puede ser detenida si la investigación sigue abierta y no existe una detención anterior.';
    if (row.detention?.authority === 'judicial' || row.detention && detentionLawful(state, row)) return;
    if (canOrderExecutiveDetention(state) && row.accusationOn && row.lead.severity >= .64) return;
    return 'Hace falta una orden judicial o que concurran las condiciones excepcionales de detención por el Gobierno que permiten las garantías judiciales vigentes.';
  }
  if (action === 'liberar') {
    if (custody?.kind !== 'provisional' || row.detention?.authority !== 'ejecutiva') return 'La liberación de una detención judicial corresponde al tribunal.';
    return;
  }
  const pendingSentence = custody?.kind === 'prision' || custody?.kind === 'capital' || !!row.entryDue;
  if (!row.verdict || !pendingSentence || row.clemency?.action === 'indultar') return 'No hay una condena pendiente a la que pueda aplicarse esta medida.';
  if (!executiveClemencyAuthority(state)) return 'Según la normativa vigente, solo la autoridad encargada de revisar las penas puede adoptar esa decisión.';
  if (action === 'conmutar' && row.verdict.kind !== 'pena de muerte' && !(row.verdict.kind === 'prision' && row.verdict.months === undefined))
    return 'La conmutación de este expediente requiere una pena capital o indefinida.';
  if (action === 'conmutar' && row.clemency?.action === 'conmutar') return 'La pena ya fue conmutada.';
}

export function enactJudicialAction(state: GameState, caseId: string, action: JudicialAction, geography?: TransportGeography): GameState {
  const row = knownJudicialCase(state, caseId);
  if (!row || judicialActionUnavailable(state, row, action, geography)) return state;
  if (action === 'pedir-clemencia') return makeClemencyPetition(state, row, false);
  if (action === 'detener') {
    if (row.detention) return enforceDetention(state, row);
    const record = { ...row, detention: { authority: 'ejecutiva' as const, date: state.currentDate, due: addDays(state.currentDate, 1) } };
    return writeJudicialCase(state, record);
  }
  return applyClemency(state, row, action, action === 'liberar' ? 'gobierno' : executiveClemencyAuthority(state)!);
}

export function invalidatedCapitalSentence(state: GameState, row: JudicialCase) {
  return row.verdict?.kind === 'pena de muerte' && !!row.executionDue && !capitalSentenceAllowed(state, row.lead.category, row.lead.severity);
}
