import { addMonths } from '../calendar';
import type { SituationObservation } from '../management/persistence';
import { clamp, sum } from '../policies';
import type { GameState } from '../types';
import { judgeTarget, justiceLevel } from './budget';
import { justiceCut, justiceService, prisonOccupancy } from './model';
import { JUSTICE_BY_AREA, type JusticeArea } from './profile';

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
  const concerns: { id: string; title: string; summary: string; priority: number; area: JusticeArea; threshold?: number }[] = [];
  const growth = cut.pending / Math.max(1, (state.justice.monthly.at(-4) ?? state.justice.opening).pending);
  const occupancy = prisonOccupancy(cut) ?? 0;
  const add = (id: string, title: string, summary: string, priority: number, area: JusticeArea) => {
    const current = justiceLevel(state, area);
    concerns.push({ id, title, summary, priority: Math.min(95, priority), area, threshold: current < 50 ? Math.min(50, current + 5) : undefined });
  };
  if (growth > 1.04 || cut.days > 225) add('justicia-carga', 'Carga de los tribunales',
    `${cut.pending.toLocaleString('es-ES')} asuntos pendientes y ${cut.days} días estimados de resolución.`, 55 + (growth - 1) * 90, 'tribunales');
  if (cut.judges < judgeTarget(state) * .98) add('justicia-dotacion', 'Dotación judicial',
    `${cut.judges.toLocaleString('es-ES')} jueces en servicio para un objetivo de ${judgeTarget(state).toLocaleString('es-ES')}.`, 61, 'administracion');
  if (occupancy >= 97) add('justicia-ocupacion', 'Ocupación penitenciaria',
    `${cut.prisoners.toLocaleString('es-ES')} personas para ${cut.places.toLocaleString('es-ES')} plazas físicas.`, 60 + (occupancy - 97) * .7, 'prisiones');
  if (cut.trust < state.justice.opening.trust - 5) add('justicia-garantias', 'Confianza y garantías efectivas',
    `La confianza se sitúa en ${cut.trust.toLocaleString('es-ES')} puntos sobre 100.`, 63, 'victimas');
  if (justiceService(state, 'asistencia') < .86) add('justicia-acceso', 'Acceso a la asistencia jurídica',
    `La prestación efectiva se sitúa en el ${Math.round(100 * justiceService(state, 'asistencia'))} % de su referencia.`, 65, 'asistencia');
  if (cut.rehabilitation < 50) add('justicia-reinsercion', 'Capacidad de reinserción',
    `La capacidad estimada de reinserción es de ${cut.rehabilitation.toLocaleString('es-ES')} puntos sobre 100.`, 60, 'reinsercion');
  for (const [area, level] of Object.entries(state.justice.paidLevels ?? {})) {
    const id = area as JusticeArea;
    const paid = state.justice.paidAreas?.[id] ?? 0;
    if (level >= 25 && paid < .65 && !concerns.some(item => item.area === id)) add('justicia-ejecucion-' + id,
      'Pagos pendientes de ' + JUSTICE_BY_AREA[id][1].toLocaleLowerCase('es'),
      `El último cierre pagó el ${Math.round(paid * 100)} % de la financiación ordinaria de la partida.`, 64, id);
  }
  return concerns.sort((a, b) => b.priority - a.priority);
}
