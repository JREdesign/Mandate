import { consolidate } from '../finance/ledger';
import { commitments, ministryPlans, territorialExtraForecast } from '../finance/spending';
import { financeNews } from '../finance/news';
import type { Period } from '../finance/types';
import { type MinisterAdvice } from '../finance/treasuryAdvice';
import { ministryManagement } from '../policyExecution';
import { clamp, sum } from '../policies';
import { projectProblem } from '../constructionWork';
import type { GameState } from '../types';
import { budgetChangeAvailable, officerTarget } from './budget';
import { interiorCut, migrationReceipts } from './model';
import { INTERIOR_BY_AREA, type InteriorArea } from './profile';
import { estimatedRate, interiorRegions, solvedShare } from './security';

export const INTERIOR_SCOPE: Record<InteriorArea, string> = {
  presidencia: 'Protección agregada del titular y disponibilidad del servicio presidencial.',
  publica: 'Patrullaje, prevención, cobertura territorial y gestión de cámaras.',
  carretera: 'Supervisión de la circulación y respuesta ante siniestros.',
  investigacion: 'Recursos para tramitar y esclarecer los delitos registrados.',
  ciberseguridad: 'Investigación de ciberdelitos y capacidad técnica de procesamiento.',
  estupefacientes: 'Actuación sobre mercados ilícitos y carga policial de la regulación.',
  'asuntos-internos': 'Supervisión, control de abusos y confianza institucional.',
  local: 'Proximidad, capacidad de denuncia y cobertura en los municipios.',
  antivicio: 'Inspección de actividades reguladas y detección de explotación.',
  institucional: 'Protección institucional dentro de las garantías y competencias vigentes.',
  migratoria: 'Tramitación de expedientes de residencia, asilo y nacionalidad.',
  fronteras: 'Capacidad administrativa y supervisión de entradas y salidas.',
  financiera: 'Investigación económica, esclarecimiento y cobro del IRPF devengado.',
  'violencia-sexual': 'Atención, denuncia e investigación de delitos sexuales.',
  menores: 'Prevención y protección especializada de menores.',
  bomberos: 'Disponibilidad de personal y equipos de respuesta.',
  proteccion: 'Coordinación territorial de los servicios de emergencia.',
  '112': 'Recepción, clasificación y coordinación del aviso de emergencia.',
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
  const add = (id: string, title: string, finding: string, consequence: string, target: InteriorDestination, recommendation: string,
    tone: MinisterAdvice<InteriorDestination>['tone'] = 'risk') =>
    advice.push({ id, title, finding, consequence, recommendation, tone, action: { label: 'Consultar actuación', target } });
  const reports = ministryManagement(s.civic, 'interior').effectiveness;
  const arrears = sum((s.finance?.pending ?? []).filter(line => line.ministry === 'interior').map(line => line.amount));
  if (arrears > .002) add('arrears', 'Pagos pendientes', (arrears * 1000).toFixed(1) + ' M USD pendientes en el libro de Hacienda.',
    'La falta de pago reduce lo que pueden sostener los servicios.', { tab: 'presupuestos' }, 'Revisa primero las obligaciones y las asignaciones ejecutables.', 'problem');
  if (sec.officers < officerTarget(s) * .975) add('staff', 'Dotación por debajo del objetivo',
    'Están en servicio ' + sec.officers.toLocaleString('es-ES') + ' agentes frente a un objetivo de ' + officerTarget(s).toLocaleString('es-ES') + '.',
    reports < 45 ? 'Con la capacidad de gestión actual puede retrasarse el relevo de personal.' : 'Las plazas tardan varios cierres en cubrirse.',
    { tab: 'legislacion', lawId: 'plantilla-policia' }, 'Comprueba la formación, las bajas y el coste del objetivo antes de volver a ampliarlo.');
  if (estimatedRate(sec) > estimatedRate(a.security) * 1.035 || solvedShare(sec) < 33)
    add('crime', 'Presión sobre la investigación', 'La incidencia estimada ha aumentado o la proporción de casos esclarecidos ha bajado del 33 %.',
      'El registro depende también de la denuncia y de la detección.', { tab: 'presupuestos', area: 'investigacion' }, 'Compara la financiación y la cobertura real de investigación.');
  if (sec.trust < a.security.trust - 2 || sec.pressure > .24)
    add('trust', 'Confianza en retroceso', 'La supervisión o el alcance de las actuaciones están debilitando la cooperación ciudadana.',
      'La denuncia puede caer aunque aumente la incidencia.', { tab: 'presupuestos', area: 'asuntos-internos' }, 'Revisa supervisión y proporcionalidad en los controles.');
  if (current !== i.opening && cut.asylumPending > Math.max(1, cut.asylumApplications) * 14)
    add('asylum', 'Presión sobre asilo y residencia', 'El volumen pendiente supera catorce meses de nuevas solicitudes al último ritmo.',
      'Los expedientes pendientes limitan los cambios de estatus.', { tab: 'presupuestos', area: 'migratoria' }, 'Compara los recursos de tramitación con las condiciones vigentes.');
  if (current.problemUse > i.opening.problemUse * 1.04)
    add('drugs', 'Aumenta la presión asistencial por drogas', 'La estimación de consumo problemático supera la referencia de apertura más de un 4 %.',
      'La composición por sustancia y el mercado ilegal pueden reaccionar de forma diferente.',
      { tab: 'legislacion', lawId: 'estupefacientes' }, 'Consulta las disposiciones por sustancia y los efectos sobre los servicios sanitarios.');
  const weak = Object.entries(interiorRegions(s)).sort(([, a], [, b]) => Math.min(a.coverage, a.emergency) - Math.min(b.coverage, b.emergency))[0];
  if (weak && Math.min(weak[1].coverage, weak[1].emergency) < 60) {
    const region = s.territorialEconomy?.regions[weak[0]]?.name ?? weak[0];
    add('coverage', 'Cobertura territorial insuficiente', region + ' queda por debajo de 60/100 en cobertura policial o de emergencias.',
      'El servicio depende del personal, los equipos y la disponibilidad de instalaciones.', { tab: 'construccion' },
      'Consulta la oferta de instalaciones y la capacidad de servicio de la región antes de ampliar.');
  }
  const problem = s.construction?.projects.find(p => p.ministry === 'interior' && projectProblem(p, s.currentDate));
  if (problem) add('works', 'Obra con limitaciones', problem.name + ' · ' + (problem.delays.join(', ') || 'plazo aplazado') + '.',
    'La obra sigue fuera del inventario operativo.', { tab: 'construccion', projectId: problem.id }, 'Consulta los frentes y las causas del retraso.');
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
      ? 'El primer cierre de seguridad permitirá comparar los servicios con la referencia que recibe el Gobierno.'
      : 'Los últimos cierres sitúan la seguridad y la capacidad de respuesta dentro de los márgenes de seguimiento.'),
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
  return financeNews(next, quote.after.name + ' · nueva asignación',
    'Interior actualiza la financiación prevista. La capacidad de servicio evolucionará según pagos, personal y equipamiento.',
    direction, 'interior', state.civic.cabinet.interior, direction * Math.abs(INTERIOR_BY_AREA[area][2]) / 28);
}

