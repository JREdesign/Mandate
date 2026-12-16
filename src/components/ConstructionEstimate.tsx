import { formatCalendarDateShort } from '../game/calendar';
import { setConstructionStatus, type ConstructionProject, type evaluateConstruction } from '../game/construction';
import { isOpenProject, projectInputs, projectRegionShares } from '../game/constructionWork';
import type { GameState } from '../game/types';
import type { ConstructionControls } from './ConstructionPanel';
import { Explain } from './Explain';

export const constructionButton = 'map-control border border-mandate-border px-2 py-1 text-xs disabled:opacity-50';
export const quantity = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });
export const money = (usd: number) => quantity(usd * 1000) + ' M USD';
const approximate=(date:string)=>new Date(date+'T12:00:00').toLocaleDateString('es-ES',{month:'long',year:'numeric'});
export function projectDeadline(project: ConstructionProject) {
  if (project.status === 'cancelado') return 'Cancelada el ' + formatCalendarDateShort(project.history.at(-1)?.date ?? project.approved);
  if (project.status === 'suspendido') return 'Suspendida';
  if (project.status === 'finalizado') return 'Finalizada el ' + formatCalendarDateShort(project.due ?? project.history.at(-1)?.date ?? project.approved);
  return project.due ? 'Fin estimado en ' + approximate(project.due) : 'Sin fecha de finalización fiable';
}
function materials({ electricity, inputs }: ReturnType<typeof projectInputs>) {
  return `${quantity(inputs.aridos)} t de áridos · ${quantity(inputs.derivados)} t de derivados · ${quantity(inputs.cobre)} t de cobre · ${quantity(electricity)} MWh`;
}

export function ConstructionEstimate({ state, assessment }: { state: GameState; assessment: ReturnType<typeof evaluateConstruction> }) {
  const { project, work, inputs, demand, upkeep, accessDelta } = assessment;
  if (!project || !work || !inputs) return null;
  const territories = projectRegionShares(project);
  const aggregate = project.ministry === 'transporte' && project.aggregate;
  const gradeLabels = ['sin cualificación', 'cualificación media', 'cualificación alta'];
  const workforce = project.workers.map((workers, grade) =>
    `${quantity(work.workersAvailable[grade])} / ${quantity(workers)} de ${gradeLabels[grade]}`).join(' · ');
  return <div className="space-y-2 border-t border-mandate-border pt-3 text-sm">
    <h3>{project.name}</h3>
    <p>{money(project.cost)} · {project.months} meses de referencia{project.workVolume ? ` · ${quantity(project.workVolume)} personas-mes de trabajo` : ''}</p>
    <p>{project.due && work.months
      ? `Estimación con las condiciones actuales: ${work.months} meses, hasta ${approximate(project.due)}.`
      : 'Sin fecha de finalización fiable con los recursos actuales.'}</p>
    {territories.length > 1 && <p>Reparto de obra: {territories.map(({ regionId, share }) =>
      `${state.territorialEconomy?.regions[regionId]?.name ?? regionId} (${quantity(share * 100)} %)`).join(' · ')}</p>}
    <p>Cuadrilla disponible / necesaria: {aggregate ? <Explain title="Personal por cualificación" content={<span className="tooltip-copy">Cuadrillas de construcción utilizables en los territorios de la obra tras las reservas para proyectos anteriores. La necesidad procede del volumen de trabajo estimado por frente.</span>}>{workforce}</Explain> : workforce}.</p>
    <p>Materiales y energía de la obra: {aggregate ? <Explain title="Insumos de la obra" content={<span className="tooltip-copy">Insumos de referencia calculados a partir del tamaño y coste. Los cierres limitan el avance a lo entregado en cada frente.</span>}>{materials(inputs)}</Explain> : materials(inputs)}.</p>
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

export function ConstructionProjects({ state, update, ministry, focusedId }: {
  state: GameState; update: ConstructionControls['update']; ministry: ConstructionProject['ministry']; focusedId?: string;
}) {
  const projects = (state.construction?.projects ?? []).filter(project => project.ministry === ministry);
  if (!projects.length) return null;
  return <ul className="portfolio-activity">
    {projects.map(project => <li key={project.id} data-project-id={project.id} className={focusedId === project.id ? 'outline outline-mandate-accent' : undefined}>
      <h4>{project.name} · {project.action}</h4>
      <p>{project.status} · {quantity(project.progress * 100)} % · {money(project.spent)} de {money(project.cost)}</p>
      <p>Aprobada el {formatCalendarDateShort(project.approved)} · {projectDeadline(project)}</p>
      {!!project.delays.length && <p>{project.delays.join(' · ')}</p>}
      {!!project.fronts?.length && <details>
        <summary>Avance por territorio · {project.fronts.length} {project.fronts.length===1?'frente':'frentes'}</summary>
        {project.fronts.map(f=><div key={f.regionId} className="exch-row">
          <div><strong>{state.territorialEconomy?.regions[f.regionId]?.name??f.regionId}</strong> · {quantity(f.progress*100)} %
            <small>{quantity(f.required*f.progress)} de {quantity(f.required)} personas-mes equivalentes · {money(f.spent)}</small></div>
          {f.progress<1 && <div>Personal {quantity(f.labor*100)} % · Insumos {f.rate>0?quantity(f.supply*100)+' %':'sin ejecución'}
            <small>{f.rate>0?'Quedan unos '+Math.ceil((1-f.progress)/f.rate)+' meses al ritmo reciente':'Sin plazo fiable'}</small>
            {f.delay && <small>{f.delay} · {f.delay==='Financiación'?'Revise la tesorería y los compromisos simultáneos.':
              f.delay==='Personal cualificado'?'Escalone las obras o refuerce la formación.':f.delay==='Abastecimiento'?'Revise suministros y energía.':
              f.delay==='Control territorial'?'Compruebe el trazado disponible.':'Revise la gestión del ministerio.'}</small>}</div>}
        </div>)}
      </details>}
      {project.settlement && <details open={focusedId === project.id || undefined}>
        <summary>Abastecimiento de la obra</summary>
        <p>Solicitado en el último cierre: {materials(project.settlement.reserved)}.</p>
        <p>Entregado y consumido: {materials(project.settlement.used)}.</p>
        <p>Pendiente para finalizar: {materials(projectInputs(project, 1 - project.progress))}.</p>
      </details>}
      {isOpenProject(project) && <>
        <button type="button" className={constructionButton} onClick={() => update(current => setConstructionStatus(current, project.id,
          project.status === 'suspendido' ? 'planificado' : 'suspendido'))}>{project.status === 'suspendido' ? 'Reanudar obra' : 'Suspender obra'}</button>
        <button type="button" className={constructionButton} onClick={() => update(current => setConstructionStatus(current, project.id, 'cancelado'))}>Cancelar obra</button>
      </>}
    </li>)}
  </ul>;
}
