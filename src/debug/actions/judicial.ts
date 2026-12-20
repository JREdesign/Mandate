import { addDays } from '../../game/calendar';
import { contactRole } from '../../game/characters';
import { constitutionalLawConflict } from '../../game/constitution/ordinaryLaw';
import { applyInstitutionalTransition } from '../../game/constitution/transitions';
import { evaluateConstitutionDraft } from '../../game/constitution/validation';
import { enactJudicialAction, makeClemencyPetition } from '../../game/justice/cases/actions';
import {
  canIssueJudicialDetention, discloseJudicialCase, documentJudicialEvidence, issueJudicialDetention,
  judicialEvidence, judicialWorkRequired, recordJudicialVerdict, registerJudicialLead,
} from '../../game/justice/cases/model';
import { availableForJudicialLead, judicialRegion, verifiedPlayerConduct } from '../../game/justice/cases/origins';
import { activeJudicialCase, currentCustody, judicialNoticePending, writeJudicialCase } from '../../game/justice/cases/queries';
import { judicialCategories, phaseLabels, type JudicialCase, type JudicialCategory } from '../../game/justice/cases/types';
import { assessJudicialVerdicts } from '../../game/justice/cases/verdicts';
import { newsOutlet } from '../../game/news';
import { randomDraw } from '../../game/random';
import { advanceFastForwardTick } from '../../game/simulation';
import { controlsServiceRegion } from '../../game/territory/orders';
import type { GameState, ScheduledEvent } from '../../game/types';
import { advanceDebugCalendar, calendarBlock } from '../calendar';
import { done, number, option, select, unavailable, type DebugAction, type DebugContext } from '../types';

const category = 'Justicia';
const cases = (state: GameState) => state.judicialCases ?? [];
const caseField = (state: GameState, matches: (row: JudicialCase) => boolean, rows = cases(state).filter(matches)) =>
  select('case', 'Expediente', rows.map(row => option(row.id, `${row.personName} · ${row.verdict?.kind ?? phaseLabels[row.phase]} · ${row.openedOn}`)),
    rows.length === 1 ? rows[0].id : undefined);
const phaseOpen = (row: JudicialCase) => !row.verdict;
const controllableCase = ({ state, geography }: DebugContext, row: JudicialCase) =>
  controlsServiceRegion(state, row.lead.regionId, geography) && state.civic.contacts.some(person => person.id === row.lead.personId && !person.deceased);

function eligiblePeople({ state, geography }: DebugContext, target: string, actual: boolean) {
  const ministers = Object.values(state.civic.cabinet);
  const player = state.constitution.playerPersonId;
  return state.civic.contacts.filter(person => (target !== 'jugador' || person.id === player)
    && (target !== 'automatico' || person.id !== player) && (target !== 'ministro' || ministers.includes(person.id))
    && availableForJudicialLead(state, person, actual && person.id === player)
    && !person.custodyCaseId && judicialRegion(state, person, geography));
}

const openCase: DebugAction = {
  id: 'justice.open', category, mode: 'Acontecimiento', title: 'Abrir expediente judicial',
  description: 'Abre una instrucción. Elegir un hecho realmente cometido registra la actuación del jugador como parte del escenario de prueba.',
  unavailable: ({ state }) => !state.justice ? 'La campaña no tiene un perfil judicial.' : undefined,
  fields: (context, values) => {
    const target = values.target ?? 'persona';
    const self = target === 'jugador' || values.person === context.state.constitution.playerPersonId;
    const nature = values.nature ?? (self ? 'infundada' : 'real');
    const people = ['persona', 'ministro'].includes(target) ? eligiblePeople(context, target, nature === 'real') : [];
    const minister = target === 'ministro' || Object.values(context.state.civic.cabinet).includes(values.person ?? '');
    return [
      select('target', 'Investigado', [option('persona', 'Elegir personalidad'), option('automatico', 'Elegir automáticamente'),
        option('ministro', 'Elegir un ministro'), option('jugador', 'Personaje del jugador')], 'persona'),
      select('nature', 'Naturaleza del hecho', [option('real', 'Hecho realmente cometido — escenario de prueba'),
        option('infundada', 'Acusación o sospecha infundada')], self ? 'infundada' : 'real'),
      ...(['persona', 'ministro'].includes(target)
        ? [select('person', 'Personalidad', people.map(person => option(person.id, `${person.name} · ${contactRole(context.state.civic, person)}`)))] : []),
      select('category', 'Materia', Object.entries(judicialCategories).map(([id, label]) => option(id, label)), 'integridad-publica'),
      ...(minister ? [select('connection', 'Vínculo con el Gobierno', [option('cargo', 'Relacionado con el ejercicio del cargo'),
        option('personal', 'Hecho personal o anterior al cargo')], 'cargo')] : []),
      select('public', 'Publicidad inicial', [option('publico', 'Público'), option('reservado', 'Reservado')], 'publico'),
      select('dating', 'Datación que consta en la denuncia', [option('desconocida', 'Desconocida'), option('exacta', 'Fecha del escenario'),
        option('aproximada', 'Mes aproximado del escenario')], 'desconocida', 'Determina la fecha que podrá citar la prensa si se divulga el expediente.'),
      number('severity', 'Gravedad (%)', 1, 100, 34, true, 'Gravedad interna del hecho. Condiciona las diligencias y la pena aplicable.'),
      number('trace', 'Rastro probatorio (%)', 0, 100, 96, true, 'Rastro disponible para la investigación. Una sospecha conserva su techo de prueba.'),
    ];
  },
  run: (context, values) => {
    const { state, geography } = context;
    const occurred = values.nature === 'real';
    const pool = eligiblePeople(context, values.target, occurred);
    const person = values.person ? pool.find(row => row.id === values.person) : values.target === 'jugador' ? pool[0]
      : pool[randomDraw(state.civic.seed, 'expediente-de-prueba/' + state.currentDate + '/' + cases(state).length, pool.length || 1)];
    const regionId = person && judicialRegion(state, person, geography);
    if (!person || !regionId) return unavailable('No hay una personalidad elegible en un territorio bajo control.');
    const prefix = `prueba-${state.currentDate}-${person.id}`;
    let order = 1;
    while (cases(state).some(row => row.id === `caso-${prefix}-${order}`)) order++;
    const id = `${prefix}-${order}`;
    const category = values.category as JudicialCategory;
    const date = state.currentDate;
    const eventId = `actuacion-${id}`;
    const entry: ScheduledEvent | undefined = occurred && person.id === state.constitution.playerPersonId ? {
      id: eventId, date, kind: 'evento', title: 'Actuación registrada · ' + judicialCategories[category], status: 'completed',
      pauseOnReach: false, closedOn: date, recordedConduct: { personId: person.id, regionId, category },
    } : undefined;
    const base = entry ? { ...state, agenda: [...state.agenda, entry] } : state;
    const reportedPeriod = values.dating === 'exacta' ? { from: date }
      : values.dating === 'aproximada' ? { from: date.slice(0, 7), approximate: true as const } : undefined;
    const next = registerJudicialLead(base, {
      id, personId: person.id, regionId, category, reportedPeriod,
      severity: Number(values.severity) / 100, trace: Number(values.trace) / 100, occurred, source: 'denuncia',
      conduct: entry ? { kind: 'actuacion', eventId, date } : undefined,
      officeRelated: values.connection ? values.connection === 'cargo' : undefined,
      reason: 'Una denuncia recoge alegaciones que deberán contrastarse durante el procedimiento.',
    }, geography);
    if (next === base) return unavailable('La Fiscalía no admite una nueva instrucción en estas circunstancias.');
    const row = cases(next).find(item => item.id === `caso-${id}`)!;
    const published = values.public === 'publico'
      ? discloseJudicialCase(next, row, newsOutlet(state.civic, row.id + '/redaccion', group => Math.abs(group.interests.justicia ?? 0)))
      : next;
    const notice = judicialNoticePending(published) ? ' Hay un aviso judicial pendiente.' : '';
    return done(published, `Instrucción abierta sobre ${person.name}.${notice}`, row.id);
  },
};

const disclose: DebugAction = {
  id: 'justice.disclose', category, mode: 'Acontecimiento', title: 'Divulgar una investigación reservada',
  description: 'Hace pública una instrucción o investigación por el mismo cauce de la prensa. La crónica recoge la datación que figura en la denuncia.',
  fields: ({ state }) => [caseField(state, row => !row.publicOn && !row.verdict)],
  run: (context, { case: id }) => {
    const { state } = context;
    const row = cases(state).find(item => item.id === id)!;
    if (!controllableCase(context, row)) return unavailable('La investigación no está disponible en este territorio.');
    const next = discloseJudicialCase(state, row, newsOutlet(state.civic, row.id + '/redaccion', group => Math.abs(group.interests.justicia ?? 0)));
    return next === state ? unavailable('La investigación ya es pública.') : done(next, 'La redacción ha publicado la investigación.', id);
  },
};

const evidence: DebugAction = {
  id: 'justice.evidence', category, mode: 'Acontecimiento', title: 'Incorporar nuevos indicios',
  description: 'Completa diligencias para que la Fiscalía pueda formalizar la acusación con las pruebas que admite el expediente.',
  fields: ({ state }) => [caseField(state, row => row.phase === 'investigacion' && !row.accusationOn)],
  run: (context, { case: id }) => {
    const { state } = context;
    const row = cases(state).find(item => item.id === id)!;
    if (!controllableCase(context, row)) return unavailable('La Fiscalía no controla la investigación de este expediente.');
    const progress = .75;
    if (judicialEvidence(state, row, progress) < .63)
      return unavailable('El rastro disponible no permite reunir la prueba necesaria para formalizar una acusación.');
    const next = documentJudicialEvidence(state, row, Math.max(row.work, judicialWorkRequired(row) * progress));
    return done(next, 'La Fiscalía ha formalizado la acusación.', id);
  },
};

const investigate: DebugAction = {
  id: 'justice.investigate', category, mode: 'Escenario', title: 'Pasar a investigación',
  description: 'Prepara las diligencias de una instrucción y ejecuta el paso diario que la convierte en investigación.',
  unavailable: ({ state }) => calendarBlock(state),
  fields: ({ state }) => [caseField(state, row => row.phase === 'instruccion')],
  run: (context, { case: id }) => {
    const { state, geography } = context;
    const row = cases(state).find(item => item.id === id)!;
    if (!controllableCase(context, row)) return unavailable('La autoridad no puede continuar el expediente en ese territorio.');
    const prepared = writeJudicialCase(state, { ...row, work: judicialWorkRequired(row) });
    const tick = advanceFastForwardTick(prepared, addDays(state.currentDate, 1), 'month', geography);
    if (cases(tick.nextState).find(item => item.id === id)?.phase !== 'investigacion')
      return unavailable('No se pudo completar la instrucción. Atiende primero la agenda y el calendario.');
    return done(tick.nextState, 'El expediente ha pasado a Investigación.', id);
  },
};

function completedInvestigation(state: GameState, row: JudicialCase) {
  const evidence = judicialEvidence(state, row, 1);
  return { ...row, work: judicialWorkRequired(row), evidence, accusationOn: row.accusationOn ?? (evidence >= .63 ? state.currentDate : undefined) };
}

const sentence: DebugAction = {
  id: 'justice.sentence', category, mode: 'Escenario', title: 'Resolver la investigación',
  description: 'Completa la prueba disponible y registra la sentencia conforme al marco vigente. Una condena no se puede repetir.',
  unavailable: ({ state }) => judicialNoticePending(state) ? 'Atiende el aviso judicial pendiente antes de continuar.' : undefined,
  fields: ({ state }, { verdict = 'ordinario', case: id }) => {
    const available = cases(state).filter(row => row.phase === 'investigacion');
    const row = available.find(item => item.id === id) ?? (available.length === 1 ? available[0] : undefined);
    const assessment = row && assessJudicialVerdicts(state, completedInvestigation(state, row));
    const allowed = assessment?.admissible.map(item => item.kind === 'libertad' ? item.reason === 'exoneracion' ? 'absolución' : 'archivo' : item.kind);
    return [
    caseField(state, row => row.phase === 'investigacion'),
    select('verdict', 'Resolución', [option('ordinario', 'Resultado ordinario'), option('libertad', 'Archivo o absolución según las pruebas'), option('multa', 'Multa'),
      option('prision', 'Prisión'), option('pena de muerte', 'Pena de muerte')], 'ordinario',
    allowed ? 'Resoluciones admisibles al completar las diligencias: ' + allowed.join(', ') + '.' : 'Selecciona un expediente para consultar las resoluciones admisibles.'),
    ...(verdict === 'multa' && !assessment?.exceptionalFine ? [number('amount', 'Importe (USD completos)', 0, 100_000, 0, true, 'Cero conserva la cuantía calculada por el motor. La multa económica excepcional conserva su cuantía proporcional.')] : []),
    ...(verdict === 'prision' ? [number('months', 'Duración (meses)', 0, 180, 0, true, 'Cero conserva la duración ordinaria. Las penas indefinidas conservan su régimen.')] : []),
    ];
  },
  run: (context, { case: id, verdict, amount, months }) => {
    const { state } = context;
    const row = cases(state).find(item => item.id === id)!;
    if (!controllableCase(context, row)) return unavailable('La autoridad no puede resolver el expediente en ese territorio.');
    if (row.lead.occurred && row.lead.personId === state.constitution.playerPersonId && !verifiedPlayerConduct(state, row.lead))
      return unavailable('La condena del jugador requiere una actuación registrada y verificable.');
    const completed = completedInvestigation(state, row);
    const assessed = assessJudicialVerdicts(state, completed);
    const valid = verdict === 'ordinario' ? assessed.ordinary : assessed.admissible.find(item => item.kind === verdict);
    if (!valid) {
      if (completed.evidence < assessed.standard && verdict !== 'libertad')
        return unavailable(`La prueba reunida (${Math.round(completed.evidence * 100)} %) no alcanza el umbral vigente (${Math.round(assessed.standard * 100)} %).`);
      if (verdict === 'pena de muerte') return unavailable('La pena capital exige habilitación constitucional y penal, categoría y gravedad elegibles y al menos un 92 % de prueba.');
      if (verdict === 'multa') return unavailable('La gravedad supera el umbral general de multa. La categoría o la severidad de la regulación vigente impiden la excepción económica.');
      return unavailable(`El evaluador judicial admite ${assessed.admissible.map(item => item.kind).join(' o ')} para esta combinación de gravedad, prueba y ley.`);
    }
    const resolution = { ...valid };
    if (resolution.kind === 'multa' && Number(amount) > 0) {
      resolution.amountUSD = Number(amount);
      resolution.outstandingUSD = resolution.amountUSD;
    }
    if (resolution.kind === 'prision' && Number(months) > 0) {
      if (resolution.months === undefined || Number(months) < 3)
        return unavailable('Conserva el régimen indefinido o indica una duración de al menos tres meses.');
      resolution.months = Number(months);
    }
    const next = recordJudicialVerdict(state, completed, resolution);
    return next === state ? unavailable('La sentencia no supera la comprobación del expediente y de su origen.')
      : done(next, `Sentencia registrada sobre ${row.personName} · ${resolution.kind}.`, row.id);
  },
};

const custody: DebugAction = {
  id: 'justice.custody', category, mode: 'Escenario', title: 'Orden, custodia y clemencia',
  description: 'Prepara una orden, solicita clemencia o avanza hasta el siguiente hito de custodia del expediente.',
  fields: ({ state }, { action = 'orden' }) => [
    select('action', 'Actuación', [option('orden', 'Emitir orden judicial de detención'), option('detener', 'Ejecutar orden desde Interior'),
      option('hito', 'Avanzar a ingreso, salida o revisión'), option('clemencia', 'Solicitar revisión de la pena capital')], 'orden'),
    caseField(state, row => action === 'orden' ? row.phase === 'investigacion' && !row.detention
      : action === 'detener' ? phaseOpen(row) && !!row.detention && !row.detention.effectiveOn && !row.detention.endedOn
        : action === 'clemencia' ? !!row.executionDue && !row.petition : activeJudicialCase(row)),
  ],
  run: (context, { case: id, action }, controls) => {
    const { state, geography } = context;
    const row = cases(state).find(item => item.id === id)!;
    if (!controllableCase(context, row)) return unavailable('La autoridad no puede actuar sobre ese expediente en este territorio.');
    if (action === 'orden') {
      const progress = Math.max(.84, row.work / judicialWorkRequired(row));
      const evidence = judicialEvidence(state, row, progress);
      if (!row.lead.occurred || !canIssueJudicialDetention({ ...row, evidence }, progress))
        return unavailable('La orden requiere una investigación grave con prueba suficiente y sin detención previa.');
      const next = documentJudicialEvidence(state, row, progress * judicialWorkRequired(row));
      const staged = cases(next).find(item => item.id === id)!;
      return done(writeJudicialCase(next, issueJudicialDetention(staged, state.currentDate)), 'Orden judicial registrada en el expediente de Interior.', id);
    }
    if (action === 'clemencia') {
      const next = makeClemencyPetition(state, row, true);
      return next === state ? unavailable('El expediente no admite una nueva petición.') : done(next, 'La defensa ha solicitado la revisión.', id);
    }
    if (action === 'detener') {
      const next = enactJudicialAction(state, id, 'detener', geography);
      return next === state ? unavailable('Interior no puede ejecutar hoy esa orden.') : done(next, 'Interior ha ejecutado la orden de detención.', id);
    }
    const dates = [row.entryDue, currentCustody(row)?.expectedEnd,
      row.detention && !row.detention.effectiveOn && !row.detention.endedOn ? row.detention.due : undefined,
      row.petition && !row.petition.decidedOn ? row.petition.reviewOn : row.executionDue,
    ].filter((date): date is string => !!date).sort();
    if (!dates[0]) return unavailable('El expediente no tiene un hito de custodia con fecha prevista.');
    return advanceDebugCalendar(context, dates[0] > state.currentDate ? dates[0] : addDays(state.currentDate, 1), controls);
  },
};

const penalFramework: DebugAction = {
  id: 'justice.framework', category, mode: 'Preparación', title: 'Preparar el marco penal de prueba',
  description: 'Prepara disposiciones compatibles para ensayar una condena económica o una resolución capital en el motor ordinario.',
  fields: () => [select('framework', 'Marco de prueba', [option('economico', 'Penas moderadas · admite multa económica excepcional'),
    option('capital', 'Habilitación excepcional de la pena capital')], 'economico')],
  run: ({ state }, { framework }) => {
    const capital = framework === 'capital';
    const draft = evaluateConstitutionDraft(state.constitution, { alternatives: capital ? { 'pena-muerte': 'excepcional' } : {} }, state.politics);
    if (draft.errors.length) return unavailable('La combinación constitucional no es válida para este escenario.');
    const base = capital ? applyInstitutionalTransition(state, draft.setup) : state;
    const laws = [{ lawId: 'severidad-penal', value: capital ? 3 : 2, amended: false },
      ...(capital ? [{ lawId: 'pena-capital', value: 1, amended: false }] : [])];
    if (laws.some(law => constitutionalLawConflict(base, law))) return unavailable('El marco constitucional impide estas disposiciones.');
    const enacted = { ...base.civic.enacted };
    for (const law of laws) enacted[law.lawId] = law;
    return done({ ...base, civic: { ...base.civic, enacted } }, 'Marco preparado. Cada sentencia se comprueba según las pruebas y la ley vigente.');
  },
};

export const judicialActions = [openCase, investigate, disclose, evidence, sentence, custody, penalFramework];
