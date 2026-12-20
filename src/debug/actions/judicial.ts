import { addDays } from '../../game/calendar';
import { contactRole } from '../../game/characters';
import { enactJudicialAction, makeClemencyPetition } from '../../game/justice/cases/actions';
import {
  assessJudicialVerdict, canIssueJudicialDetention, discloseJudicialCase, issueJudicialDetention,
  judicialEvidence, judicialWorkRequired, recordJudicialVerdict, registerJudicialLead,
} from '../../game/justice/cases/model';
import { availableForJudicialLead, judicialRegion, verifiedPlayerConduct } from '../../game/justice/cases/origins';
import { activeJudicialCase, currentCustody, judicialNoticePending, writeJudicialCase } from '../../game/justice/cases/queries';
import { judicialCategories, phaseLabels, type JudicialCase, type JudicialCategory } from '../../game/justice/cases/types';
import { newsOutlet } from '../../game/news';
import { randomDraw } from '../../game/random';
import { advanceFastForwardTick } from '../../game/simulation';
import { controlsServiceRegion } from '../../game/territory/orders';
import type { GameState } from '../../game/types';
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

function eligiblePeople({ state, geography }: DebugContext, target: string) {
  const ministers = Object.values(state.civic.cabinet);
  const player = state.constitution.playerPersonId;
  return state.civic.contacts.filter(person => (target === 'jugador' ? person.id === player : person.id !== player)
    && (target !== 'ministro' || ministers.includes(person.id)) && availableForJudicialLead(state, person)
    && !person.custodyCaseId && judicialRegion(state, person, geography));
}

const openCase: DebugAction = {
  id: 'justice.open', category, mode: 'Acontecimiento', title: 'Abrir expediente judicial',
  description: 'Registra una instrucción ordinaria. Una sospecha contra el jugador no acredita que el hecho ocurriera.',
  unavailable: ({ state }) => !state.justice ? 'La campaña no tiene un perfil judicial.' : undefined,
  fields: (context, values) => {
    const target = values.target ?? 'persona';
    const people = ['persona', 'ministro'].includes(target) ? eligiblePeople(context, target) : [];
    return [
      select('target', 'Investigado', [option('persona', 'Elegir personalidad'), option('automatico', 'Elegir automáticamente'),
        option('ministro', 'Elegir un ministro'), option('jugador', 'Jugador · sospecha infundada')], 'persona'),
      ...(['persona', 'ministro'].includes(target)
        ? [select('person', 'Personalidad', people.map(person => option(person.id, `${person.name} · ${contactRole(context.state.civic, person)}`)))] : []),
      ...(target !== 'jugador' ? [select('category', 'Materia', Object.entries(judicialCategories)
        .filter(([id]) => id !== 'terrorismo').map(([id, label]) => option(id, label)), 'integridad-publica')] : []),
      select('public', 'Publicidad inicial', [option('publico', 'Público'), option('reservado', 'Reservado')], 'publico'),
      number('severity', 'Gravedad (%)', 1, 100, 34, true, 'Gravedad interna del hecho. Condiciona las diligencias y la pena aplicable.'),
      number('trace', 'Rastro probatorio (%)', 0, 100, 96, true, 'Rastro disponible para la investigación. Una sospecha conserva su techo de prueba.'),
    ];
  },
  run: (context, values) => {
    const { state, geography } = context;
    const pool = eligiblePeople(context, values.target);
    const person = values.person ? pool.find(row => row.id === values.person) : values.target === 'jugador' ? pool[0]
      : pool[randomDraw(state.civic.seed, 'expediente-de-prueba/' + state.currentDate + '/' + cases(state).length, pool.length || 1)];
    const regionId = person && judicialRegion(state, person, geography);
    if (!person || !regionId) return unavailable('No hay una personalidad elegible en un territorio bajo control.');
    const prefix = `prueba-${state.currentDate}-${person.id}`;
    let order = 1;
    while (cases(state).some(row => row.id === `caso-${prefix}-${order}`)) order++;
    const id = `${prefix}-${order}`;
    const suspicion = person.id === state.constitution.playerPersonId;
    const next = registerJudicialLead(state, {
      id, personId: person.id, regionId, category: (values.category ?? 'integridad-publica') as JudicialCategory,
      severity: Number(values.severity) / 100, trace: Number(values.trace) / 100, occurred: !suspicion, source: 'denuncia',
      reason: suspicion ? 'Se presentan alegaciones sobre la gestión. La Fiscalía debe comprobar si tienen fundamento.'
        : 'Una denuncia documenta indicios que deben examinarse en instrucción.',
    }, geography);
    if (next === state) return unavailable('La Fiscalía no admite una nueva instrucción en estas circunstancias.');
    const row = cases(next).find(item => item.id === `caso-${id}`)!;
    const published = values.public === 'publico'
      ? discloseJudicialCase(next, row, newsOutlet(state.civic, row.id + '/redaccion', group => Math.abs(group.interests.justicia ?? 0)))
      : next;
    const notice = judicialNoticePending(published) ? ' Hay un aviso judicial pendiente.' : '';
    return done(published, `Instrucción abierta sobre ${person.name}.${notice}`, row.id);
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

const sentence: DebugAction = {
  id: 'justice.sentence', category, mode: 'Escenario', title: 'Resolver la investigación',
  description: 'Completa la prueba disponible y registra la sentencia conforme al marco vigente. Una condena no se puede repetir.',
  unavailable: ({ state }) => judicialNoticePending(state) ? 'Atiende el aviso judicial pendiente antes de continuar.' : undefined,
  fields: ({ state }, { verdict = 'ordinario' }) => [
    caseField(state, row => row.phase === 'investigacion'),
    select('verdict', 'Resolución', [option('ordinario', 'Resultado ordinario'), option('libertad', 'Libertad'), option('multa', 'Multa'),
      option('prision', 'Prisión'), option('pena de muerte', 'Pena de muerte')], 'ordinario',
    'La gravedad, la prueba y las leyes determinan las penas admisibles.'),
    ...(verdict === 'multa' ? [number('amount', 'Importe (USD completos)', 0, 100_000, 0, true, 'Cero conserva la cuantía calculada por el motor.')] : []),
    ...(verdict === 'prision' ? [number('months', 'Duración (meses)', 0, 180, 0, true, 'Cero conserva la duración ordinaria. Las penas indefinidas conservan su régimen.')] : []),
  ],
  run: (context, { case: id, verdict, amount, months }) => {
    const { state } = context;
    const row = cases(state).find(item => item.id === id)!;
    if (!controllableCase(context, row)) return unavailable('La autoridad no puede resolver el expediente en ese territorio.');
    if (row.lead.occurred && row.lead.personId === state.constitution.playerPersonId && !verifiedPlayerConduct(state, row.lead))
      return unavailable('La condena del jugador requiere una actuación registrada y verificable.');
    const work = judicialWorkRequired(row);
    const evidence = judicialEvidence(state, row, 1);
    const completed = { ...row, work, evidence, accusationOn: row.accusationOn ?? (evidence >= .63 ? state.currentDate : undefined) };
    const resolution = assessJudicialVerdict(state, completed, verdict === 'pena de muerte' ? 0 : verdict === 'prision' ? 1 : undefined);
    if (verdict !== 'ordinario' && resolution.kind !== verdict)
      return unavailable(`La gravedad, la prueba o la ley permiten esta resolución: ${resolution.kind}.`);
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
    return done(next, `Sentencia registrada sobre ${row.personName} · ${resolution.kind}.`, row.id);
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
      const staged = { ...row, work: progress * judicialWorkRequired(row), evidence, accusationOn: row.accusationOn ?? state.currentDate };
      if (!row.lead.occurred || !canIssueJudicialDetention(staged, progress))
        return unavailable('La orden requiere una investigación grave con prueba suficiente y sin detención previa.');
      return done(writeJudicialCase(state, issueJudicialDetention(staged, state.currentDate)), 'Orden judicial registrada en el expediente de Interior.', id);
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

export const judicialActions = [openCase, investigate, sentence, custody];
