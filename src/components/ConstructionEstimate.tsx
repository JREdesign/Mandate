import { formatCalendarDateShort } from '../game/calendar';
import type { ConstructionProject, evaluateConstruction } from '../game/construction';
import { projectRegionShares, type projectInputs } from '../game/constructionWork';
import type { GameState } from '../game/types';

export const constructionButton = 'map-control border border-mandate-border px-2 py-1 text-xs disabled:opacity-50';
export const quantity = (value: number, maximumFractionDigits = 1) =>
  value.toLocaleString('es-ES', { maximumFractionDigits, useGrouping: 'always' as unknown as boolean });
const smallCost = new Intl.NumberFormat('es-ES', { maximumSignificantDigits: 4 });
export function money(billions: number) {
  const millions = billions * 1000;
  return millions !== 0 && Math.abs(millions) < .1
    ? smallCost.format(billions * 1e9) + ' USD'
    : quantity(millions) + ' M USD';
}
export const constructionMonth = (date: string) => new Date(date + 'T12:00:00')
  .toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
export function projectDeadline(project: ConstructionProject) {
  if (project.status === 'cancelado') return 'Cancelada el ' + formatCalendarDateShort(project.history.at(-1)?.date ?? project.approved);
  if (project.status === 'suspendido') return 'Suspendida';
  if (project.status === 'finalizado') return 'Finalizada el ' + formatCalendarDateShort(project.due ?? project.history.at(-1)?.date ?? project.approved);
  return project.due ? 'Fin estimado en ' + constructionMonth(project.due) : 'Sin fecha de finalización fiable';
}
export function materials({ electricity, inputs }: ReturnType<typeof projectInputs>) {
  return `${quantity(inputs.aridos)} t de áridos · ${quantity(inputs.derivados)} t de derivados · ${quantity(inputs.cobre)} t de cobre · ${quantity(electricity)} MWh`;
}

export function ConstructionEstimate({ state, assessment }: { state: GameState; assessment: ReturnType<typeof evaluateConstruction> }) {
  const { project, work, inputs, demand, upkeep, accessDelta } = assessment;
  if (!project || !work || !inputs) return null;
  const territories = projectRegionShares(project);
  const gradeLabels = ['sin cualificación', 'cualificación media', 'cualificación alta'];
  const workforce = project.workers.map((workers, grade) =>
    `${quantity(work.workersAvailable[grade])} / ${quantity(workers)} de ${gradeLabels[grade]}`).join(' · ');
  return <div className="space-y-2 border-t border-mandate-border pt-3 text-sm">
    <h3>{project.name}</h3>
    <p>{money(project.cost)} · {project.months} meses de referencia{project.workVolume ? ` · ${quantity(project.workVolume)} personas-mes de trabajo` : ''}</p>
    <p>{project.due && work.months
      ? `Estimación con las condiciones actuales: ${work.months} meses, hasta ${constructionMonth(project.due)}.`
      : 'Sin fecha de finalización fiable con los recursos actuales.'}</p>
    {territories.length > 1 && <p>Reparto de obra: {territories.map(({ regionId, share }) =>
      `${state.territorialEconomy?.regions[regionId]?.name ?? regionId} (${quantity(share * 100)} %)`).join(' · ')}</p>}
    <p>Cuadrilla disponible / necesaria: {workforce}.</p>
    <p>Materiales y energía de la obra: {materials(inputs)}.</p>
    <p>Gestión ministerial al {quantity(work.administration * 100)} %.
      {work.materialSupply < .95 && ` Cobertura indicativa de materiales y electricidad: ${quantity(work.materialSupply * 100)} %.`}
      {work.funding < .95 && ' La tesorería limita el ritmo inicial.'}
      {work.fundingCoverage < 1 && ` La tesorería actual cubre el ${quantity(work.fundingCoverage * 100)} % de esta obra y de los pagos pendientes de las demás obras activas.`}</p>
    {demand && <>
      <p>Demanda anual equivalente adicional estimada: {quantity(demand.passenger)} viajes{demand.freight > 0 && ` · ${quantity(demand.freight)} t de mercancías`}.
        {demand.improvedPairs > 0 && ` Mejoran ${demand.improvedPairs} pares de destinos.`}</p>
      {accessDelta && Object.keys(accessDelta).length > 0 && <p>Mejora indicativa del acceso estratégico: {Object.entries(accessDelta)
        .sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, delta]) =>
          `${state.territorialEconomy?.regions[id]?.name ?? id} (${delta >= 0 ? '+' : ''}${quantity(delta * 100)} puntos)`).join(' · ')}.</p>}
      {demand.passenger < 45_000 && demand.freight < 60_000 && <p>Demanda adicional reducida. Existe riesgo de infrautilización.</p>}
    </>}
    {upkeep && <p>Conservación y operación estimadas: {money(upkeep.annualMaintenance + upkeep.annualOperation)} al año. La obra requiere materiales y produce emisiones durante su ejecución.</p>}
  </div>;
}
