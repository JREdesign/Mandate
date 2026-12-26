import { consolidate } from '../finance/ledger';
import { commitments, ministryPlans, territorialExtraForecast } from '../finance/spending';
import { financeNews } from '../finance/news';
import type { Period } from '../finance/types';
import { type MinisterAdvice } from '../finance/treasuryAdvice';
import { INTERIOR_CONCEPTS, formatSpanishInteger } from '../concepts';
import { ministryManagement } from '../policyExecution';
import { clamp, sum } from '../policies';
import { projectProblem } from '../constructionWork';
import type { GameState } from '../types';
import { budgetChangeAvailable, officerTarget } from './budget';
import { interiorCut, migrationReceipts } from './model';
import { INTERIOR_BY_AREA, type InteriorArea } from './profile';
import { estimatedRate, interiorRegions, solvedShare } from './security';

export const INTERIOR_SCOPE: Record<InteriorArea, string> = {
  presidencia: 'Seguridad personal del titular de la Presidencia y disponibilidad del dispositivo de escolta.',
  publica: 'Patrullaje preventivo, presencia policial en la calle, cobertura territorial y gestión de cámaras.',
  carretera: 'Vigilancia del tráfico, prevención de accidentes y atención en carreteras.',
  investigacion: 'Investigación y resolución de delitos registrados; pilar principal de la capacidad investigadora.',
  ciberseguridad: 'Persecución de delitos digitales y soporte técnico para el funcionamiento de las cámaras.',
  estupefacientes: 'Actuación policial sobre mercados ilícitos de sustancias y cumplimiento del régimen vigente.',
  'asuntos-internos': 'Supervisión de actuaciones policiales, prevención de abusos y refuerzo de la confianza ciudadana.',
  local: 'Policía de proximidad, atención al ciudadano, denuncia cercana y apoyo a la cobertura municipal.',
  antivicio: 'Inspección de actividades reguladas y persecución de redes de explotación y trata.',
  institucional: 'Protección de sedes y autoridades dentro de las garantías y competencias constitucionales.',
  migratoria: 'Tramitación de solicitudes de asilo, regularizaciones y nacionalidad; principal motor del ritmo administrativo.',
  fronteras: 'Control de fronteras, guardacostas, entradas irregulares y apoyo a la tramitación migratoria.',
  financiera: 'Investigación de delitos económicos y apoyo contra el fraude en el cobro del IRPF.',
  'violencia-sexual': 'Atención especializada a víctimas, denuncia e investigación de delitos sexuales.',
  menores: 'Prevención, protección especializada de menores y respaldo a la confianza social.',
  bomberos: 'Personal y equipos de extinción y rescate; pilar principal de la respuesta ante emergencias.',
  proteccion: 'Coordinación territorial de emergencias y apoyo complementario a la tramitación migratoria.',
  '112': 'Recepción de avisos y coordinación rápida de los servicios de emergencia.',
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
    (arrears * 1000).toFixed(1) + ' M USD pendientes de pago en Hacienda.',
    'Mientras persistan atrasos, los servicios reciben menos capacidad real de la presupuestada.',
    { tab: 'presupuestos' },
    'Revisa las obligaciones fijas y la financiación realmente utilizable antes de ampliar partidas.',
    'Revisar presupuestos de Interior',
    'problem',
  );
  if (sec.officers < officerTarget(s) * .975) add(
    'staff',
    'Agentes por debajo del objetivo legal',
    'Hay ' + formatSpanishInteger(sec.officers) + ' agentes en servicio frente a un objetivo legal de ' + formatSpanishInteger(officerTarget(s)) + '.',
    reports < 45 ? 'Con la efectividad de gestión actual puede ralentizarse la incorporación de nuevas promociones.' : 'Las plazas nuevas se cubren de forma progresiva tras varios meses de academia.',
    { tab: 'legislacion', lawId: 'plantilla-policia' },
    'Comprueba la capacidad mensual de formación, las bajas y el coste salarial antes de modificar el objetivo.',
    'Revisar objetivo de plantilla policial',
  );
  if (estimatedRate(sec) > estimatedRate(a.security) * 1.035 || solvedShare(sec) < 33) add(
    'crime',
    'Repunte delictivo o baja resolución de delitos',
    'La tasa estimada de delitos ha subido (' + formatSpanishInteger(estimatedRate(sec)) + ' por 100.000 hab.) o los delitos resueltos han bajado del 33 % (' + Math.round(solvedShare(sec)) + ' %).',
    'Los delitos registrados también suben si aumentan las denuncias o la detección policial.',
    { tab: 'presupuestos', area: 'investigacion' },
    'Refuerza Investigación criminal y revisa si Ciberseguridad o Policía financiera necesitan más medios.',
    'Revisar financiación de Investigación criminal',
  );
  if (sec.trust < a.security.trust - 2 || sec.pressure > .24) add(
    'trust',
    'Descenso de la confianza policial',
    'La confianza ciudadana en la policía (' + Math.round(sec.trust) + '/100) se debilita por falta de supervisión o exceso de presión en controles.',
    'Una menor confianza reduce las denuncias y dificulta la colaboración ciudadana.',
    { tab: 'presupuestos', area: 'asuntos-internos' },
    'Refuerza Asuntos internos y revisa en Legislación el alcance de los controles de identidad y seguridad ciudadana.',
    'Revisar financiación de Asuntos internos',
  );
  if (current !== i.opening && cut.asylumPending > Math.max(1, cut.asylumApplications) * 14) add(
    'asylum',
    INTERIOR_CONCEPTS.asylumPending.label,
    'Hay ' + formatSpanishInteger(cut.asylumPending) + ' solicitudes de asilo pendientes, un volumen equivalente a más de 14 meses de nuevas peticiones (' + formatSpanishInteger(cut.asylumApplications) + ' al mes).',
    'Este atasco retrasa las resoluciones de asilo, regularización y nacionalidad.',
    { tab: 'presupuestos', area: 'migratoria' },
    'Refuerza Policía migratoria para acelerar la tramitación o revisa Derecho de asilo y Extranjería si quieres cambiar las normas legales.',
    'Revisar financiación de Policía migratoria',
  );
  if (current.problemUse > i.opening.problemUse * 1.04) add(
    'drugs',
    'Aumento del consumo problemático de sustancias',
    'El consumo problemático estimado supera en más de un 4 % el nivel de partida.',
    'Cada sustancia reacciona de forma distinta según el régimen legal, el mercado ilícito y la prevención.',
    { tab: 'legislacion', lawId: 'estupefacientes' },
    'Revisa en Legislación el régimen aplicable a cada sustancia y su impacto en salud y seguridad.',
    'Revisar Ley de estupefacientes',
  );
  const weak = Object.entries(interiorRegions(s)).sort(([, a], [, b]) => Math.min(a.coverage, a.emergency) - Math.min(b.coverage, b.emergency))[0];
  if (weak && Math.min(weak[1].coverage, weak[1].emergency) < 60) {
    const region = s.territorialEconomy?.regions[weak[0]]?.name ?? weak[0];
    add(
      'coverage',
      'Cobertura territorial insuficiente',
      region + ' está por debajo de 60/100 en cobertura policial o respuesta ante emergencias.',
      'El servicio depende de agentes, financiación y número de comisarías, estaciones de bomberos y centrales.',
      { tab: 'construccion' },
      'Valora encargar nuevas instalaciones en esa región o aprobar un refuerzo territorial desde Presupuestos.',
      'Revisar construcción de instalaciones',
    );
  }
  const problem = s.construction?.projects.find(p => p.ministry === 'interior' && projectProblem(p, s.currentDate));
  if (problem) add(
    'works',
    'Obra de Interior con retrasos',
    problem.name + ' · ' + (problem.delays.join(', ') || 'plazo aplazado') + '.',
    'La instalación no entra en servicio hasta que finalizan todos sus trabajos.',
    { tab: 'construccion', projectId: problem.id },
    'Abre la obra para revisar las causas del retraso y el ritmo de ejecución.',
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
      ? 'Al completarse el primer mes de datos podrás comparar seguridad, emergencias y migración con la referencia inicial.'
      : 'Los datos del último mes sitúan la seguridad ciudadana, la tramitación y las emergencias dentro de márgenes ordinarios.'),
    forecast: upcoming > 0 ? { income: recent.length ? current.income + (receipts.reclassified + receipts.licensing) * upcoming : undefined,
      expense: current.expense + (plan.monthly - plan.service + sum(plan.interior?.lines.map(line => line.executable) ?? [])) * upcoming
        + Math.min(committed, (workRate ?? 0) * upcoming) + territorialExtra, workRate, territorialExtra } : undefined,
  };
}

export function quoteInteriorBudget(state: GameState, area: InteriorArea, level: number) {
  const before = ministryPlans(state).interior.interior?.lines.find(line => line.id === area);
  const after = ministryPlans(state, undefined, undefined, { [area]: level }).interior.interior?.lines.find(line => line.id === area);
  if (!before || !after) return;
  return { before, after, scope: INTERIOR_SCOPE[area], difference: (after.planned - before.planned) * 12,
    capability: (after.executable - before.executable) / Math.max(1e-8, before.base) };
}

export function setInteriorBudget(state: GameState, area: InteriorArea, level: number): GameState {
  if (!state.interior || !budgetChangeAvailable(state, area, level)) return state;
  const quote = quoteInteriorBudget(state, area, level);
  if (!quote) return state;
  const next = { ...state, interior: { ...state.interior, levels: { ...state.interior.levels, [area]: level } } };
  const date = state.currentDate;
  if (Math.abs(quote.capability) < .14 || state.interior.lastBudgetNotice?.slice(0, 7) === date.slice(0, 7)) return next;
  next.interior.lastBudgetNotice = date;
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
      references: [{ kind: 'ministry-budget', id: 'interior/' + area }],
      editorial: {
        headline: `Interior ${quote.difference > 0 ? 'amplía' : 'reduce'} la financiación prevista para ${quote.after.name.toLocaleLowerCase('es')}`,
        protagonistId: null,
      },
    },
  );
}

