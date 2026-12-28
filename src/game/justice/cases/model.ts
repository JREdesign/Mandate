import { addDays, addMonths, daysBetween } from '../../calendar';
import { contactRole } from '../../characters';
import { applicableJudicialLaw, provisionalDays } from '../../constitution/individualJustice';
import { currentGovernment } from '../../constitution/rules';
import { clamp } from '../../policies';
import { controlsServiceRegion } from '../../territory/orders';
import type { TransportGeography } from '../../transportGeography';
import type { GameState } from '../../types';
import { justiceCut, justiceService } from '../model';
import { applyClemency, commutedMonths, detentionLawful, enforceDetention, invalidatedCapitalSentence, makeClemencyPetition } from './actions';
import { closeCaseOnDeath, initialSentenceEntry, judicialExecution, pruneJudicialReserve, releaseJudicialCustody, startJudicialCustody } from './custody';
import { availableForJudicialLead, dossierJudicialLeads, judicialConductId, judicialDraw, ordinaryJudicialLead, verifiedPlayerConduct } from './origins';
import { notifyJudicial, pressDiscoversCase, reportJudicialStage } from './publicity';
import { activeJudicialCase, currentCustody, historicalJudicialCase, knowsJudicialCase, writeJudicialCase } from './queries';
import { judicialCategories, type JudicialCase, type JudicialLead, type JudicialVerdict } from './types';
import { assessJudicialVerdicts } from './verdicts';

export function registerJudicialLead(state: GameState, lead: JudicialLead, geography?: TransportGeography): GameState {
  if (!state.justice || state.phase !== 'playing' || state.campaignEnd || !Object.hasOwn(judicialCategories, lead.category)
    || !Number.isFinite(lead.severity) || !Number.isFinite(lead.trace) || !controlsServiceRegion(state, lead.regionId, geography)) return state;
  const person = state.civic.contacts.find(item => item.id === lead.personId);
  const id = `caso-${lead.id}`;
  const player = lead.personId === state.constitution.playerPersonId;
  const conduct = lead.conduct;
  const verified = lead.occurred && verifiedPlayerConduct(state, lead);
  if ((conduct || (player && lead.occurred)) && !verified) return state;
  if (!person || !availableForJudicialLead(state, person, verified) || state.judicialCases?.some(row => row.id === id
    || (conduct && row.lead.conduct && judicialConductId(row.lead.conduct) === judicialConductId(conduct)))) return state;
  const government = person.id === currentGovernment(state)?.personId || Object.values(state.civic.cabinet).includes(person.id);
  const accountableGovernment = government && (player || (lead.officeRelated ?? lead.category === 'integridad-publica'));
  const record: JudicialCase = { id, lead: { ...lead, severity: clamp(lead.severity, 0, 1), trace: clamp(lead.trace, 0, 1) },
    personName: person.name, roleAtOpening: player && government ? state.leader.title : contactRole(state.civic, person),
    accountableGovernment, openedOn: state.currentDate, phase: 'instruccion', phaseSince: state.currentDate,
    work: 0, evidence: 0, custody: [],
    informedOn: player || lead.source === 'dossier' || conduct?.kind === 'negociacion' && verified
      || accountableGovernment && lead.severity >= .75 ? state.currentDate : undefined };
  const next = writeJudicialCase(state, record);
  return record.informedOn ? notifyJudicial(next, record, 'apertura', `Se abre una instrucción sobre ${person.name}`, lead.reason, player) : next;
}

function judicialEfficiency(state: GameState, row: JudicialCase) {
  const local = state.justice?.regions[row.lead.regionId] ?? justiceCut(state);
  const capacity = local ? local.capacity / Math.max(1, local.civil + local.penal) : .6;
  const service = justiceService(state, 'tribunales') + (state.justice?.localDelivery?.['justicia/tribunales']?.[row.lead.regionId] ?? 0);
  const independence = { independiente: 1, parcial: .86, subordinado: .70 }[state.constitution.provisions['independencia-judicial']];
  return clamp((.34 * capacity + .36 * service + .30 * justiceService(state, 'fiscalia')) * independence, .24, 1.36);
}

export function recordJudicialVerdict(state: GameState, row: JudicialCase, verdict: JudicialVerdict) {
  const date = state.currentDate;
  const saved = state.judicialCases?.find(item => item.id === row.id);
  if (saved?.phase !== 'investigacion' || saved.verdict || row.lead !== saved.lead) return state;
  if (verdict.kind !== 'libertad' && (!row.lead.occurred || row.lead.conduct && !verifiedPlayerConduct(state, row.lead))) return state;
  if (!assessJudicialVerdicts(state, row).admissible.some(item => item.kind === verdict.kind
    && (item.kind !== 'libertad' || verdict.kind === 'libertad' && item.reason === verdict.reason))) return state;
  const custodial = verdict.kind === 'prision' || verdict.kind === 'pena de muerte';
  const publicVerdict = custodial || row.lead.severity >= .57 || !!row.publicOn;
  const record: JudicialCase = { ...row, phase: 'sentencia', phaseSince: date, verdict,
    publicOn: row.publicOn ?? (publicVerdict ? date : undefined),
    entryDue: custodial ? initialSentenceEntry(date) : undefined,
    executionDue: verdict.kind === 'pena de muerte' ? addDays(date, 42) : undefined,
    detention: row.detention && !row.detention.effectiveOn ? { ...row.detention, endedOn: date } : row.detention };
  const summary = verdict.kind === 'libertad' ? verdict.reason === 'exoneracion' ? 'El tribunal exonera a la persona investigada tras revisar los indicios.'
    : 'El tribunal cierra la causa por falta de prueba suficiente.'
    : verdict.kind === 'multa' ? 'El tribunal impone una multa. La obligación queda pendiente de liquidación.'
    : verdict.kind === 'prision' ? 'El tribunal impone prisión. Se notificará el ingreso efectivo.'
    : 'El tribunal dicta pena de muerte y fija un plazo previo a su ejecución en el que pueden presentarse peticiones de clemencia.';
  const headline = verdict.kind === 'libertad' ? verdict.reason === 'exoneracion' ? `El tribunal absuelve a ${row.personName}`
    : `La causa contra ${row.personName} se archiva por falta de pruebas` : `${row.personName} recibe una condena ${verdict.kind === 'multa' ? 'económica' : 'a ' + verdict.kind}`;
  let next = writeJudicialCase(state, record);
  if (!custodial && currentCustody(row)) next = releaseJudicialCustody(next, record);
  const player = row.lead.personId === state.constitution.playerPersonId;
  const severePublicSentence = !!record.publicOn && row.accountableGovernment && row.lead.severity >= .75 && verdict.kind !== 'libertad';
  if (knowsJudicialCase(next, record) && (player || row.accountableGovernment))
    next = notifyJudicial(next, record, 'sentencia', headline, summary, player || severePublicSentence);
  return reportJudicialStage(next, record, 'sentencia', headline, summary,
    { historical: historicalJudicialCase(record, state.constitution.playerPersonId), critical: player || verdict.kind === 'pena de muerte' || row.accountableGovernment && row.lead.severity >= .75,
      politicalStage: 'sentencia', revelation: !row.publicOn && record.publicOn && record.publicOn > row.openedOn ? { date, period: row.lead.reportedPeriod } : undefined });
}

export function discloseJudicialCase(state: GameState, row: JudicialCase, press: string | undefined) {
  const saved = state.judicialCases?.find(item => item.id === row.id);
  if (!saved || saved.publicOn || saved.verdict) return state;
  const record = { ...row, publicOn: state.currentDate, pressSourceId: press };
  const late = record.publicOn > row.openedOn;
  const headline = late ? `Sale a la luz la investigación sobre ${row.personName}` : `La Fiscalía abre diligencias sobre ${row.personName}`;
  const significant = record.accountableGovernment && record.lead.severity >= .75;
  const player = row.lead.personId === state.constitution.playerPersonId;
  const next = reportJudicialStage(writeJudicialCase(state, record), record, 'apertura', headline,
    `La información conocida confirma la apertura de diligencias. ${row.lead.reason}`, {
      outlet: press, critical: significant, politicalStage: 'apertura', revelation: late ? { date: record.publicOn, period: row.lead.reportedPeriod } : undefined,
    });
  return significant && !player
    ? notifyJudicial(next, record, 'prensa', headline, 'La cobertura vincula la investigación con el ejercicio del cargo.', true) : next;
}

export function judicialWorkRequired(row: JudicialCase) {
  return row.phase === 'instruccion' ? 7 + row.lead.severity * 9 : 25 + row.lead.severity * 60 + (1 - row.lead.trace) * 22;
}

export function judicialEvidence(state: GameState, row: JudicialCase, investigation: number) {
  const ceiling = row.lead.occurred ? .60 + .40 * row.lead.trace : .14 + .26 * row.lead.trace;
  const independent = state.constitution.provisions['independencia-judicial'] === 'independiente';
  return Math.max(row.evidence, ceiling * investigation ** .72 * (independent ? 1 : .97));
}

export function documentJudicialEvidence(state: GameState, row: JudicialCase, work: number) {
  const progress = clamp(work / judicialWorkRequired(row), 0, 1);
  const evidence = judicialEvidence(state, row, progress);
  const formal = evidence >= .63 && !row.accusationOn;
  const record = { ...row, work, evidence, accusationOn: formal ? state.currentDate : row.accusationOn };
  const next = writeJudicialCase(state, record);
  if (!formal) return next;
  return reportJudicialStage(next, record, 'indicios', `Nuevos indicios en la causa de ${row.personName}`,
    'La Fiscalía formaliza la acusación tras incorporar pruebas a la investigación. El tribunal aún no ha dictado sentencia.',
    { politicalStage: 'indicios', critical: row.accountableGovernment && row.lead.severity >= .75 });
}

export function canIssueJudicialDetention(row: JudicialCase, investigation: number) {
  return !row.detention && row.lead.severity >= .79 && row.evidence >= .72 && investigation < .86;
}

export function issueJudicialDetention(row: JudicialCase, date: string): JudicialCase {
  return { ...row, detention: { authority: 'judicial', date, due: addDays(date, 2) },
    informedOn: row.informedOn ?? (row.accountableGovernment ? date : undefined) };
}

function nextInvestigation(state: GameState, row: JudicialCase) {
  const date = state.currentDate;
  const capacity = judicialEfficiency(state, row);
  const advance = row.work + capacity;
  const press = pressDiscoversCase(state, row);
  let record = { ...row, work: advance, ...(press ? { publicOn: date, pressSourceId: press } : {}) };
  const next = press ? discloseJudicialCase(state, { ...row, work: advance }, press) : state;
  const required = judicialWorkRequired(record);
  if (record.phase === 'instruccion') {
    if (advance >= required) record = { ...record, phase: 'investigacion', phaseSince: date, work: 0 };
    return writeJudicialCase(next, record);
  }
  const investigation = clamp(advance / required, 0, 1);
  if (advance >= required) {
    record.evidence = judicialEvidence(state, record, 1);
    if (record.evidence >= .63 && !record.accusationOn) record.accusationOn = date;
    return recordJudicialVerdict(next, record, assessJudicialVerdicts(next, record).ordinary);
  }
  const documented = documentJudicialEvidence(next, record, advance);
  record = documented.judicialCases!.find(item => item.id === row.id)!;
  if (canIssueJudicialDetention(record, investigation) && judicialDraw(state, row.id + '/medida-cautelar') < .70)
    return writeJudicialCase(documented, issueJudicialDetention(record, date));
  return documented;
}

function advanceSentence(state: GameState, row: JudicialCase) {
  const date = state.currentDate;
  const { verdict } = row;
  if (!verdict) return state;
  if (invalidatedCapitalSentence(state, row)) return applyClemency(state, row, 'conmutar', 'revision');
  if (row.entryDue && date >= row.entryDue) {
    if (verdict.kind === 'pena de muerte' && row.executionDue) {
      const next = startJudicialCustody(state, row, 'capital');
      return next === state ? state : reportJudicialStage(next, row, 'ingreso', `${row.personName} ingresa bajo custodia`,
        'La autoridad confirma el ingreso tras la condena capital. Sigue abierto el procedimiento de clemencia.', { critical: true });
    }
    const months = row.clemency?.action === 'conmutar' ? commutedMonths(row) : verdict.kind === 'prision' ? verdict.months : undefined;
    const next = startJudicialCustody(state, row, 'prision', months ? addMonths(date, months) : undefined);
    if (next === state) return next;
    const former = state.civic.contacts.find(person => person.id === row.lead.personId);
    const role = former?.postId && next.civic.contacts.find(person => person.postId === former.postId && person.id !== former.id);
    const summary = role ? `${role.name} asume la representación tras el ingreso efectivo.`
      : former?.postId ? 'El ingreso efectivo pone fin al ejercicio del cargo incompatible.' : 'La autoridad confirma el comienzo del cumplimiento de la condena.';
    return reportJudicialStage(next, row, 'ingreso', `${row.personName} ingresa en prisión`, summary, { critical: row.accountableGovernment });
  }
  if (row.executionDue && !row.petition && date >= addDays(verdict.date, 5)) return makeClemencyPetition(state, row, true);
  if (row.petition && !row.petition.decidedOn && date >= row.petition.reviewOn) {
    const regime = applicableJudicialLaw(state, 'regimen-indultos', 0);
    const reviewed = { ...row, petition: { ...row.petition, decidedOn: date } };
    const discretion = regime === 0 ? 0 : (regime === 1 ? .14 : .27) + (1 - row.evidence) * .28;
    if (judicialDraw(state, row.id + '/decision-clemencia') < discretion) return applyClemency(state, reviewed, 'conmutar', 'revision');
    return notifyJudicial(writeJudicialCase(state, reviewed), reviewed, 'clemencia-revisada', 'La autoridad resuelve la petición de clemencia',
      'La revisión mantiene la condena y el calendario de ejecución.', false);
  }
  if (row.executionDue && date >= row.executionDue && row.petition?.decidedOn) {
    const next = judicialExecution(state, row);
    return reportJudicialStage(next, row, 'ejecucion', `Se cumple la sentencia de ${row.personName}`, 'La autoridad judicial confirma la ejecución de la condena.',
      { historical: true, critical: true });
  }
  const custody = currentCustody(row);
  if (custody?.expectedEnd && date >= custody.expectedEnd) return reportJudicialStage(releaseJudicialCustody(state, row), row, 'libertad',
    `${row.personName} sale de prisión`, 'La autoridad confirma el cumplimiento del plazo de la condena.');
  if (custody?.kind === 'prision' && verdict.kind === 'prision' && verdict.eligibleForReview && !custody.expectedEnd
    && date === addMonths(custody.start, 180) && applicableJudicialLaw(state, 'libertad-condicional', 0) > 0
    && judicialDraw(state, row.id + '/revision-libertad') < .45) return reportJudicialStage(releaseJudicialCustody(state, row), row, 'libertad',
      `Una revisión judicial concede la libertad a ${row.personName}`, 'La autoridad judicial revisa el régimen de cumplimiento y autoriza la salida. Se conserva la sentencia.');
  return state;
}

function advanceCase(state: GameState, row: JudicialCase, geography?: TransportGeography): GameState {
  const person = state.civic.contacts.find(item => item.id === row.lead.personId);
  if (!person || person.deceased) return closeCaseOnDeath(state, row);
  const date = state.currentDate;
  const custody = currentCustody(row);
  if (custody?.kind === 'provisional' && (!detentionLawful(state, row) || custody.expectedEnd && date >= custody.expectedEnd
    || daysBetween(custody.start, date) >= provisionalDays(state, row.detention?.authority === 'ejecutiva'))) {
    return reportJudicialStage(releaseJudicialCustody(state, row), row, 'fin-provisional', `${row.personName} queda en libertad provisional`,
      'La custodia provisional termina. La investigación continúa su curso.');
  }
  if (!controlsServiceRegion(state, row.lead.regionId, geography)) return state;
  if (row.verdict) return advanceSentence(state, row);
  if (row.detention && !row.detention.endedOn && !row.detention.effectiveOn && row.detention.due <= date) {
    if (detentionLawful(state, row)) return enforceDetention(state, row);
    return writeJudicialCase(state, { ...row, detention: { ...row.detention, endedOn: date } });
  }
  return date > row.openedOn ? nextInvestigation(state, row) : state;
}

export function advanceJudicialCases(state: GameState, geography?: TransportGeography): GameState {
  if (state.campaignEnd || state.judicialReviewOn === state.currentDate || state.phase !== 'playing' || !state.justice) return state;
  const ordinary = ordinaryJudicialLead(state, geography);
  const leads = dossierJudicialLeads(state, geography);
  if (ordinary) leads.push(ordinary);
  let next = leads.reduce((draft, lead) => registerJudicialLead(draft, lead, geography), state);
  const active = next.judicialCases?.filter(activeJudicialCase) ?? [];
  for (const row of active) {
    next = advanceCase(next, row, geography);
    if (next.campaignEnd) break;
  }
  if (next === state && !active.length && !state.currentDate.endsWith('-01')) return state;
  return pruneJudicialReserve({ ...next, judicialReviewOn: state.currentDate });
}
