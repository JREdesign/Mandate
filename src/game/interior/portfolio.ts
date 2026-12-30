import { consolidate } from '../finance/ledger';
import { commitments, ministryPlans, territorialExtraForecast } from '../finance/spending';
import { financeNews } from '../finance/news';
import { budgetChange, rememberBudgetChange } from '../finance/budgetRepercussions';
import type { Period } from '../finance/types';
import { type MinisterAdvice } from '../finance/treasuryAdvice';
import { INTERIOR_CONCEPTS, formatSpanishDateLong, formatSpanishInteger, formatSpanishNumber } from '../concepts';
import { ministryManagement } from '../policyExecution';
import { clamp, sum } from '../policies';
import { projectProblem } from '../constructionWork';
import type { GameState } from '../types';
import { budgetChangeAvailable, interiorLevel, officerTarget } from './budget';
import { interiorCut, migrationReceipts } from './model';
import { INTERIOR_BY_AREA, type InteriorArea } from './profile';
import { estimatedRate, interiorRegions, solvedShare } from './security';

export const INTERIOR_SCOPE: Record<InteriorArea, string> = {
  presidencia: 'Sostiene la escolta y la protección de quien ocupa la Presidencia.',
  publica: 'Financia las patrullas, la presencia policial en las calles y la gestión de las cámaras.',
  carretera: 'Sostiene la vigilancia del tráfico y la atención en carretera.',
  investigacion: 'Es la principal partida para investigar y esclarecer los delitos registrados.',
  ciberseguridad: 'Apoya la investigación de delitos digitales y el funcionamiento de las cámaras.',
  estupefacientes: 'Financia la vigilancia del mercado ilegal de drogas y el cumplimiento de la ley sobre estas sustancias.',
  'asuntos-internos': 'Permite supervisar las actuaciones policiales y prevenir abusos que dañen la confianza ciudadana.',
  local: 'Sostiene la presencia policial en los municipios, donde la población puede pedir ayuda o denunciar.',
  antivicio: 'Financia la inspección de actividades reguladas y la persecución de redes de explotación y trata.',
  institucional: 'Financia la protección de sedes y autoridades, dentro de las competencias y garantías que fija la Constitución.',
  migratoria: 'Es la partida que más influye en el ritmo al que se resuelven las solicitudes de asilo, regularización y nacionalidad.',
  fronteras: 'Financia la vigilancia de fronteras y costas. También aporta medios para tramitar solicitudes de inmigración.',
  financiera: 'Permite investigar delitos económicos y combatir el fraude que merma la recaudación del IRPF.',
  'violencia-sexual': 'Financia la atención especializada a víctimas y la investigación de los delitos sexuales denunciados.',
  menores: 'Sostiene la labor de prevención y de protección policial de menores.',
  bomberos: 'Sostiene al personal y los equipos de extinción y rescate, la principal línea de respuesta ante emergencias.',
  proteccion: 'Ayuda a coordinar las emergencias en el territorio y aporta una parte de los medios de tramitación migratoria.',
  '112': 'Financia la atención de las llamadas al 112 y la coordinación de los servicios de emergencia.',
};

export type InteriorDestination =
  | { tab: 'presupuestos'; area?: InteriorArea }
  | { tab: 'legislacion'; lawId: string }
  | { tab: 'construccion'; projectId?: string };

export function interiorAdvice(s: GameState) {
  const i = s.interior!;
  const current = interiorCut(s)!;
  const a = i.monthly.at(-4) ?? i.opening;
  const sec = current.security;
  const cut = current.migration;
  const advice: MinisterAdvice<InteriorDestination>[] = [];
  const add = (
    id: string,
    title: string,
    finding: string,
    consequence: string,
    target: InteriorDestination,
    recommendation: string,
    actionLabel: string,
    tone: MinisterAdvice<InteriorDestination>['tone'] = 'risk',
  ) => advice.push({ id, title, finding, consequence, recommendation, tone, action: { label: actionLabel, target } });
  const reports = ministryManagement(s.civic, 'interior').effectiveness;
  const arrears = sum((s.finance?.pending ?? []).filter(line => line.ministry === 'interior').map(line => line.amount));
  if (arrears > .002) add(
    'arrears',
    'Pagos pendientes del ministerio',
    `Hacienda tiene ${formatSpanishNumber(arrears * 1000)} M USD de Interior pendientes de pago.`,
    'Si se acumulan pagos pendientes, los servicios pueden disponer de menos medios de los previstos.',
    { tab: 'presupuestos' },
    'Antes de ampliar una partida, conviene comprobar cuánto hay que pagar y con qué recursos cuenta cada servicio.',
    'Revisar presupuestos de Interior',
    'problem',
  );
  if (sec.officers < officerTarget(s) * .975) add(
    'staff',
    'Agentes por debajo del objetivo legal',
    'Hay ' + formatSpanishInteger(sec.officers) + ' agentes en servicio frente a un objetivo legal de ' + formatSpanishInteger(officerTarget(s)) + '.',
    reports < 45 ? 'Con la capacidad actual del Ministerio, es posible que las nuevas promociones tarden más en incorporarse.' : 'Las plazas se cubren a medida que se gradúan nuevas promociones tras varios meses de academia.',
    { tab: 'legislacion', lawId: 'plantilla-policia' },
    'Si desea revisar la plantilla, puede comparar cuántos agentes se forman cada mes, cuántos causan baja y cuánto costarán los nuevos sueldos.',
    'Revisar objetivo de plantilla policial',
  );
  const crimeRate = estimatedRate(sec);
  const previousRate = estimatedRate(a.security);
  const resolved = solvedShare(sec);
  const crimeRising = crimeRate > previousRate * 1.035;
  const lowClearance = resolved < 33;
  const reference = a === i.opening ? 'al inicio de la campaña' : `en el parte del ${formatSpanishDateLong(a.date)}`;
  if (crimeRising || lowClearance) {
    const incidence = `La estimación ha subido a ${formatSpanishInteger(crimeRate)} delitos al año por cada 100.000 habitantes, frente a ${formatSpanishInteger(previousRate)} ${reference}.`;
    const clearance = `La policía esclareció el ${formatSpanishNumber(resolved, 2)} % de los delitos registrados en el periodo.`;
    add(
      'crime',
      crimeRising ? lowClearance ? 'Más delitos estimados y baja resolución' : 'Aumento de la delincuencia estimada' : 'Baja resolución de los delitos registrados',
      crimeRising ? lowClearance ? `${incidence} ${clearance}` : incidence : clearance,
      'Si aumentan las denuncias o mejora la detección policial, también pueden subir los delitos registrados. Conviene seguir ambas cifras.',
      { tab: 'presupuestos', area: 'investigacion' },
      'Puede revisar los medios de Investigación criminal y las partidas especializadas de Ciberseguridad y Policía financiera.',
      'Revisar financiación de Investigación criminal',
    );
  }
  const trustFalling = sec.trust < a.security.trust - 2;
  const highPressure = sec.pressure > .24;
  if (trustFalling || highPressure) {
    const trust = `La confianza en la policía ha pasado de ${formatSpanishNumber(a.security.trust)} sobre 100 ${reference} a ${formatSpanishNumber(sec.trust)}.`;
    const pressure = 'Las actuaciones y controles policiales ejercen una presión elevada sobre la población.';
    add(
      'trust',
      trustFalling ? highPressure ? 'Menor confianza y fuerte presión policial' : 'Menor confianza en la policía' : 'Fuerte presión policial',
      trustFalling ? highPressure ? `${trust} ${pressure}` : trust : pressure,
      'Una presión elevada puede erosionar la confianza. Cuando la confianza baja, es menos probable que la población denuncie.',
      { tab: 'presupuestos', area: 'asuntos-internos' },
      'Conviene revisar los medios de Asuntos internos y, en Legislación, las facultades de la policía para efectuar controles.',
      'Revisar financiación de Asuntos internos',
    );
  }
  if (current !== i.opening && cut.asylumPending > Math.max(1, cut.asylumApplications) * 14) add(
    'asylum',
    INTERIOR_CONCEPTS.asylumPending.label,
    `Quedan ${formatSpanishInteger(cut.asylumPending)} solicitudes de asilo por resolver.` + (cut.asylumApplications
      ? ` Con ${formatSpanishInteger(cut.asylumApplications)} nuevas peticiones en el último mes, la acumulación equivale a más de catorce meses de entradas a ese ritmo.`
      : ' Aunque el último mes no llegaron nuevas solicitudes, siguen abiertas las de meses anteriores.'),
    'Mientras se acumulen expedientes, quienes solicitan asilo podrían tener que esperar más por una respuesta.',
    { tab: 'presupuestos', area: 'migratoria' },
    'En Presupuestos puede estudiar un refuerzo de Policía migratoria. Derecho de asilo y Extranjería regulan los requisitos de las solicitudes.',
    'Revisar financiación de Policía migratoria',
  );
  if (current.problemUse > i.opening.problemUse * 1.04) add(
    'drugs',
    'Aumento del consumo problemático de sustancias',
    'Estimamos que el consumo problemático de drogas ha aumentado desde el inicio de la campaña.',
    'Cada sustancia reacciona de forma distinta según el régimen legal, el mercado ilícito y la prevención.',
    { tab: 'legislacion', lawId: 'estupefacientes' },
    'En Legislación puede comparar cómo se regula cada sustancia y qué consecuencias cabe esperar para la salud y la seguridad.',
    'Revisar Ley de estupefacientes',
  );
  const weak = Object.entries(interiorRegions(s)).sort(([, a], [, b]) => Math.min(a.coverage, a.emergency) - Math.min(b.coverage, b.emergency))[0];
  if (weak && Math.min(weak[1].coverage, weak[1].emergency) < 60) {
    const region = s.territorialEconomy?.regions[weak[0]]?.name ?? weak[0];
    const { coverage, emergency } = weak[1];
    const weakPolice = coverage < 60;
    const weakEmergency = emergency < 60;
    const policeScore = `${formatSpanishNumber(coverage, 2)} sobre 100`;
    const emergencyScore = `${formatSpanishNumber(emergency, 2)} sobre 100`;
    const finding = weakPolice && weakEmergency
      ? `Nos preocupan dos servicios en ${region}. La cobertura policial está en ${policeScore} y la respuesta ante emergencias, en ${emergencyScore}. Ambos quedan por debajo de un nivel adecuado.`
      : weakPolice
        ? `En ${region}, la cobertura policial se queda en ${policeScore}, por debajo del nivel que consideramos adecuado.`
        : `Nos preocupa la capacidad de respuesta ante emergencias en ${region}. Se sitúa en ${emergencyScore}, por debajo de un nivel adecuado.`;
    add(
      'coverage',
      weakPolice && weakEmergency ? 'Cobertura policial y emergencias insuficientes'
        : weakPolice ? 'Cobertura policial insuficiente' : 'Respuesta insuficiente ante emergencias',
      finding,
      weakPolice && weakEmergency ? 'Conviene examinar por separado la presencia policial y los medios de emergencia de la región.'
        : weakPolice ? 'Las patrullas y las cámaras en funcionamiento contribuyen a la cobertura.'
          : 'La respuesta depende de los servicios de emergencia y de las estaciones y centrales que tienen a su disposición.',
      { tab: 'construccion' },
      `Puede consultar las instalaciones de ${region} y estudiar una ampliación, o revisar qué refuerzos territoriales admite el servicio en Presupuestos.`,
      'Revisar construcción de instalaciones',
    );
  }
  const problem = s.construction?.projects.find(p => p.ministry === 'interior' && projectProblem(p, s.currentDate));
  if (problem) add(
    'works',
    'Obra de Interior con retrasos',
    `La obra «${problem.name}» ${problem.status === 'suspendido' ? 'sigue suspendida' : 'avanza con retraso'}.`,
    'La instalación no entra en servicio hasta que finalizan todos sus trabajos.',
    { tab: 'construccion', projectId: problem.id },
    'En el expediente puede consultar el avance y las dificultades que se han registrado.',
    'Abrir obra con retrasos',
  );
  return advice;
}

export const INTERIOR_INCOME = ['Tasas administrativas de Interior', 'Licencias de mercado regulado'] as const;
export function interiorPeriod(period: Period): Period {
  const income = period.ministryIncome?.interior ?? 0;
  const expense = period.ministries.interior ?? 0;
  const lines = Object.fromEntries(Object.entries(period.lines).filter(([id]) => id.startsWith('interior/'))
    .map(([id, value]) => [id.replace(/^interior\/(?:Interior · )?/, ''), value]));
  const sources = Object.fromEntries(INTERIOR_INCOME.filter(id => id in period.sources).map(id => [id, period.sources[id]]));
  return { ...period, income, expense, balance: income - expense, lines, sources, taxes: 0, interest: 0 };
}

export function interiorOverview(state: GameState) {
  const f = state.finance!;
  const plans = ministryPlans(state);
  const plan = plans.interior;
  const cut = interiorCut(state)!;
  const advice = interiorAdvice(state);
  const closed = f.monthly.filter(period => period.date.startsWith(state.currentDate.slice(0, 4)));
  const current = interiorPeriod(consolidate([...closed, f.current])!);
  const history = { monthly: f.monthly.map(interiorPeriod), annual: f.annual.map(interiorPeriod) };
  const upcoming = 12 - closed.length;
  const territorialExtra = territorialExtraForecast(state, upcoming, plans).interior ?? 0;
  const recent = history.monthly.slice(-3);
  const committed = commitments(state).interior ?? 0;
  const workRate = recent.length === 3 ? sum(recent.map(period => period.lines.Obras ?? 0)) / 3 : undefined;
  const receipts = migrationReceipts(state, Infinity);
  const plannedRows = { ...plan.fixed };
  for (const line of plan.interior?.lines ?? []) plannedRows[line.name] = line.planned;
  return { plan, cut, advice, current, history, committed, upcoming, plannedRows,
    assessment: advice[0]?.finding ?? (cut === state.interior!.opening
      ? 'En este informe puede consultar cómo se encuentran la seguridad ciudadana, la inmigración y los servicios de emergencia. El primer parte mensual permitirá ver qué ha cambiado.'
      : 'El último parte reúne la situación de la policía, la tramitación de solicitudes y los servicios de emergencia. Por ahora no tenemos una alerta que elevarle.'),
    forecast: upcoming > 0 ? { income: recent.length ? current.income + (receipts.reclassified + receipts.licensing) * upcoming : undefined,
      expense: current.expense + (plan.monthly - plan.service + sum(plan.interior?.lines.map(line => line.executable) ?? [])) * upcoming
        + Math.min(committed, (workRate ?? 0) * upcoming) + territorialExtra, workRate, territorialExtra } : undefined,
  };
}

export function quoteInteriorBudget(state: GameState, area: InteriorArea, level: number, previous?: number) {
  const before = ministryPlans(state, undefined, undefined, previous === undefined ? undefined : { [area]: previous }).interior.interior?.lines.find(line => line.id === area);
  const after = ministryPlans(state, undefined, undefined, { [area]: level }).interior.interior?.lines.find(line => line.id === area);
  if (!before || !after) return;
  return { before, after, scope: INTERIOR_SCOPE[area], difference: (after.planned - before.planned) * 12,
    capability: (after.executable - before.executable) / Math.max(1e-8, before.base) };
}

export function setInteriorBudget(state: GameState, area: InteriorArea, level: number): GameState {
  if (!state.interior || !budgetChangeAvailable(state, area, level)) return state;
  const reference = { kind: 'ministry-budget', id: 'interior/' + area } as const;
  const change = budgetChange(state, reference, interiorLevel(state, area));
  const quote = quoteInteriorBudget(state, area, level, change.pending ? change.baseline : undefined);
  if (!quote) return state;
  const next = { ...state, interior: { ...state.interior, levels: { ...state.interior.levels, [area]: level } } };
  const date = state.currentDate;
  const relevant = Math.abs(quote.capability) >= .14;
  if (!change.announced && (!relevant || state.interior.lastBudgetNotice?.slice(0, 7) === date.slice(0, 7))) return rememberBudgetChange(next, change);
  if (!change.announced) next.interior.lastBudgetNotice = date;
  const direction = clamp(quote.capability, -.65, .65);
  const verb = direction > 0 ? 'amplía' : 'reduce';
  const diffM = formatSpanishInteger(Math.abs(quote.difference * 1000));
  return financeNews(
    next,
    quote.after.name + ' · nueva asignación en Interior',
    `El Ministerio del Interior ${verb} en unos ${diffM} M USD anuales la financiación prevista para ${quote.after.name}. La capacidad real del servicio se irá ajustando mes a mes según los pagos efectivos, el personal y los medios disponibles.`,
    direction,
    'interior',
    state.civic.cabinet.interior,
    direction * Math.abs(INTERIOR_BY_AREA[area][2]) / 28,
    {
      references: [reference],
      budget: { change, name: quote.after.name.toLocaleLowerCase('es'), level, relevant },
      editorial: {
        headline: `Interior ${quote.difference > 0 ? 'amplía' : 'reduce'} la financiación prevista para ${quote.after.name.toLocaleLowerCase('es')}`,
        protagonistId: null,
      },
    },
  );
}

