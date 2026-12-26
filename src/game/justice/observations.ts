import { addMonths } from '../calendar';
import { communicationFact, formatSpanishInteger } from '../concepts';
import type { InitiativeFact } from '../initiativeTypes';
import type { SituationObservation } from '../management/persistence';
import { clamp, sum } from '../policies';
import type { GameState } from '../types';
import { judgeTarget, justiceLevel } from './budget';
import { justiceCut, justiceService, prisonOccupancy } from './model';
import { JUSTICE_BY_AREA, type JusticeArea } from './profile';

const CONCERN_AREAS = {
  'justicia-carga': 'tribunales',
  'justicia-dotacion': 'administracion',
  'justicia-ocupacion': 'prisiones',
  'justicia-garantias': 'victimas',
  'justicia-acceso': 'asistencia',
  'justicia-reinsercion': 'reinsercion',
} as const satisfies Record<string, JusticeArea>;

export function justiceConcernBudgetArea(id: string): JusticeArea | undefined {
  if (Object.hasOwn(CONCERN_AREAS, id)) return CONCERN_AREAS[id as keyof typeof CONCERN_AREAS];
  const area = id.startsWith('justicia-ejecucion-') && id.slice('justicia-ejecucion-'.length);
  return area && Object.hasOwn(JUSTICE_BY_AREA, area) ? area as JusticeArea : undefined;
}

export function justiceObservation(state: GameState, closedOn?: string): SituationObservation | undefined {
  const rows = state.justice?.monthly.slice(-3) ?? [];
  if (rows.length !== 3 || (closedOn && rows[2].date !== closedOn) || rows[0].date !== addMonths(rows[2].date, -2)) return;
  const opening = state.justice!.opening;
  const average = (select: (row: typeof opening) => number) => sum(rows.map(select)) / rows.length;
  const days = average(row => row.days);
  const efficacy = average(row => row.efficacy);
  const trust = average(row => row.trust);
  const occupancy = average(row => prisonOccupancy(row) ?? 0);
  const pressure = Math.max((days - opening.days - 18) / 170, (opening.efficacy - efficacy - 3) / 27,
    (opening.trust - trust - 3) / 28, (occupancy - Math.max(98, prisonOccupancy(opening) ?? 0)) / 65);
  const management = clamp(1.14 - .30 * (justiceService(state, 'tribunales') + justiceService(state, 'prisiones') - 1.5), .55, 1);
  const adverse = clamp(pressure * management, 0, 1);
  const favorable = clamp(Math.max((opening.days - days - 20) / 160, (efficacy - opening.efficacy - 2) / 22)
    * clamp(1 - (opening.trust - trust) / 20, 0, 1), 0, .78);
  return { severity: adverse, adverse, favorable, adverseLabel: 'Presión sostenida en los servicios de Justicia',
    favorableLabel: 'Mejora sostenida de la capacidad judicial',
    detail: `Tres cierres comparables. Espera estimada de ${Math.round(days)} días y ocupación penitenciaria del ${Math.round(occupancy)} %.` };
}

export function justiceConcerns(state: GameState) {
  const cut = justiceCut(state);
  if (!cut || !state.justice) return [];
  const concerns: { id: string; title: string; summary: string; facts: InitiativeFact[]; priority: number; area: JusticeArea; threshold?: number }[] = [];
  const growth = cut.pending / Math.max(1, (state.justice.monthly.at(-4) ?? state.justice.opening).pending);
  const occupancy = prisonOccupancy(cut) ?? 0;
  const add = (id: string, title: string, summary: string, priority: number, facts: InitiativeFact[]) => {
    const area = justiceConcernBudgetArea(id)!;
    const current = justiceLevel(state, area);
    concerns.push({ id, title, summary, facts, priority: Math.min(95, priority), area, threshold: current < 50 ? Math.min(50, current + 5) : undefined });
  };
  if (growth > 1.04 || cut.days > 225) add('justicia-carga', 'Carga de los tribunales',
    `Quedan ${formatSpanishInteger(cut.pending)} asuntos pendientes. Conviene revisar los medios de los tribunales y seguir el plazo estimado de resolución en los próximos balances.`,
    55 + (growth - 1) * 90, [
      { label: 'Asuntos pendientes', value: cut.pending, unit: 'asuntos', explanation: 'Asuntos que permanecen abiertos al terminar el periodo en el balance de Justicia.' },
      communicationFact('judicialDelay', cut.days),
    ]);
  if (cut.judges < judgeTarget(state) * .98) add('justicia-dotacion', 'Dotación judicial',
    'La plantilla en servicio queda por debajo del objetivo legal. Revisemos la dotación antes de esperar que los tribunales asuman más asuntos.', 61, [
      { label: 'Jueces en servicio', value: cut.judges, unit: 'jueces', explanation: 'Plantilla activa registrada en el balance de Justicia.' },
      { label: 'Objetivo de plantilla', value: judgeTarget(state), unit: 'jueces', explanation: 'Objetivo que establece la norma vigente. Alcanzarlo requiere nombramientos y financiación efectiva.' },
    ]);
  if (occupancy >= 97) add('justicia-ocupacion', 'Ocupación penitenciaria',
    `Las prisiones alojan a ${formatSpanishInteger(cut.prisoners)} personas y disponen de ${formatSpanishInteger(cut.places)} plazas. Conviene comprobar dónde se concentra la presión antes de estudiar una ampliación.`,
    60 + (occupancy - 97) * .7, [communicationFact('prisonOccupancy', occupancy)]);
  if (cut.trust < state.justice.opening.trust - 5) add('justicia-garantias', 'Confianza y garantías efectivas',
    'La confianza en la Justicia ha bajado frente al inicio de la campaña. Propongo revisar la atención a víctimas y seguir el indicador en los próximos meses.', 63,
    [{ label: 'Confianza judicial', value: cut.trust, unit: '/100', explanation: 'Índice de confianza del balance judicial. El aviso compara el dato actual con la referencia inicial de la campaña.' }]);
  if (justiceService(state, 'asistencia') < .86) add('justicia-acceso', 'Acceso a la asistencia jurídica',
    'Se está prestando menos asistencia jurídica que en condiciones ordinarias. Conviene revisar la partida y comprobar qué parte se paga al cierre.', 65,
    [{ label: 'Asistencia jurídica prestada', value: 100 * justiceService(state, 'asistencia'), unit: '%',
      explanation: 'Nivel efectivo del servicio según Justicia. El 100 % corresponde a la prestación ordinaria de referencia.' }]);
  if (cut.rehabilitation < 50) add('justicia-reinsercion', 'Capacidad de reinserción',
    'Los programas de reinserción muestran una capacidad reducida. Revisemos si se están sosteniendo los recursos previstos antes de evaluar su evolución.', 60,
    [{ label: 'Capacidad de reinserción', value: cut.rehabilitation, unit: '/100', explanation: 'Capacidad estimada en el balance penitenciario a partir de los servicios y recursos efectivos.' }]);
  for (const [area, level] of Object.entries(state.justice.paidLevels ?? {})) {
    const id = area as JusticeArea;
    const paid = state.justice.paidAreas?.[id] ?? 0;
    if (level >= 25 && paid < .65 && !concerns.some(item => item.area === id)) add('justicia-ejecucion-' + id,
      'Pagos pendientes de ' + JUSTICE_BY_AREA[id][1].toLocaleLowerCase('es'),
      'El último cierre dejó parte de esta partida sin pagar. Revise la ejecución antes de contar con un refuerzo del servicio.', 64,
      [{ label: 'Financiación ordinaria pagada', value: paid * 100, unit: '%', explanation: 'Pago efectivo registrado por Hacienda en relación con la financiación ordinaria de esta partida.' }]);
  }
  return concerns.sort((a, b) => b.priority - a.priority);
}
