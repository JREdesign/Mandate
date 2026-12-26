import { CalendarClock, CircleCheck, CircleX, Gauge, Pause, Play, Trash2, TriangleAlert, type LucideIcon } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { setConstructionStatus, type ConstructionProject } from '../game/construction';
import { canExerciseExecutive } from '../game/constitution/rules';
import type { MinistryId } from '../game/ministries';
import { isOpenProject, projectInputs } from '../game/constructionWork';
import type { GameState } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { constructionButton, constructionMonth, materials, money, projectDeadline, quantity } from './ConstructionEstimate';
import type { ConstructionControls } from './ConstructionPanel';
import { Explain } from './Explain';
import { interiorWorkIcons, justiceWorkIcons, ordinaryIcons, strategicIcons } from './transportWorksIcons';

type Props = {
  state: GameState;
  update: ConstructionControls['update'];
  ministry: MinistryId;
  focusedId?: string;
};

const states: Record<ConstructionProject['status'], { label: string; tone: string; Icon: LucideIcon; detail: string }> = {
  planificado: { label: 'Planificada', tone: 'planned', Icon: CalendarClock, detail: 'Obra aprobada y pendiente de ejecución en el cierre mensual.' },
  'en construcción': { label: 'En construcción', tone: 'active', Icon: Gauge, detail: 'El último cierre registra una obra activa sin limitaciones de avance anotadas.' },
  ralentizado: { label: 'Ralentizada', tone: 'delayed', Icon: TriangleAlert, detail: 'El último cierre registra una limitación en uno o más frentes.' },
  suspendido: { label: 'Suspendida', tone: 'paused', Icon: Pause, detail: 'La obra conserva el avance previo mientras permanece suspendida.' },
  finalizado: { label: 'Finalizada', tone: 'completed', Icon: CircleCheck, detail: 'Se han completado todos los frentes y se ha entregado la actuación.' },
  cancelado: { label: 'Cancelada', tone: 'cancelled', Icon: CircleX, detail: 'La obra se ha cancelado. El expediente conserva el trabajo y el gasto ya ejecutados.' },
};

const actions: Record<ConstructionProject['action'], string> = {
  construir: 'Nueva infraestructura', ampliar: 'Ampliación', modernizar: 'Modernización',
  rehabilitar: 'Rehabilitación', desmantelar: 'Desmantelamiento',
};

const delayAdvice: Record<string, string> = {
  Financiación: 'Revise la tesorería y los compromisos simultáneos.',
  'Personal cualificado': 'Escalone las obras o refuerce la formación.',
  Abastecimiento: 'Revise suministros y energía.',
  'Control territorial': 'Compruebe el trazado disponible.',
};

function ProjectDetails({ project, state, focused }: { project: ConstructionProject; state: GameState; focused: boolean }) {
  const transport = project.ministry !== 'industria';
  return <>
    {!!project.delays.length && (transport
      ? <p className="construction-project-delays"><TriangleAlert size={14} aria-hidden="true" />
        <Explain title="Limitaciones registradas" content={<span className="tooltip-copy">Causas de retraso que constan en el último cierre de obra o en el cambio a suspensión territorial.</span>}>
          {project.delays.join(' · ')}
        </Explain>
      </p>
      : <p>{project.delays.join(' · ')}</p>)}
    {!!project.fronts?.length && <details className={transport ? 'construction-disclosure' : undefined}>
      <summary>Avance por territorio · {project.fronts.length} {project.fronts.length === 1 ? 'frente' : 'frentes'}</summary>
      {project.fronts.map(front => {
        const progress = <>{quantity(front.progress * 100)} %</>;
        return <div key={front.regionId} className="exch-row">
          <div><strong>{state.territorialEconomy?.regions[front.regionId]?.name ?? front.regionId}</strong> · {transport
            ? <Explain title="Progreso del frente" content={<span className="tooltip-copy">Avance acumulado en este frente al último cierre. El detalle muestra el trabajo equivalente ejecutado y su gasto imputado.</span>}>{progress}</Explain>
            : progress}
            <small>{quantity(front.required * front.progress)} de {quantity(front.required)} personas-mes equivalentes · {money(front.spent)}</small>
          </div>
          {front.progress < 1 && <div>
            Personal {quantity(front.labor * 100)} % · Insumos {front.rate > 0 ? quantity(front.supply * 100) + ' %' : 'sin ejecución'}
            <small>{front.rate > 0 ? 'Quedan unos ' + Math.ceil((1 - front.progress) / front.rate) + ' meses al ritmo reciente' : 'Sin plazo fiable'}</small>
            {front.delay && <small>{front.delay} · {delayAdvice[front.delay] ?? 'Revise la gestión del ministerio.'}</small>}
          </div>}
        </div>;
      })}
    </details>}
    {project.settlement && <details className={transport ? 'construction-disclosure' : undefined} open={focused || undefined}>
      <summary>Abastecimiento de la obra</summary>
      <p>Solicitado en el último cierre · {materials(project.settlement.reserved)}.</p>
      <p>Entregado y consumido · {materials(project.settlement.used)}.</p>
      <p>Pendiente para finalizar · {materials(projectInputs(project, 1 - project.progress))}.</p>
    </details>}
  </>;
}

function ProjectActions({ project, state, update }: { project: ConstructionProject; state: GameState; update: Props['update'] }) {
  if (!isOpenProject(project)) return null;
  if (!canExerciseExecutive(state)) return <p className="construction-note">Solo el Gobierno en ejercicio puede cambiar el estado de la obra.</p>;
  const styled = project.ministry !== 'industria';
  const paused = project.status === 'suspendido';
  const Icon = paused ? Play : Pause;
  const setStatus = (status: 'planificado' | 'suspendido' | 'cancelado') =>
    update(current => setConstructionStatus(current, project.id, status));
  const buttons = <>
    <button type="button" className={styled ? `treasury-action ${paused ? '' : 'construction-action-caution'}` : constructionButton}
      onClick={() => setStatus(paused ? 'planificado' : 'suspendido')}>
      {styled && <Icon size={14} aria-hidden="true" />}{paused ? 'Reanudar obra' : 'Suspender obra'}
    </button>
    <button type="button" className={styled ? 'treasury-action construction-action-danger' : constructionButton} onClick={() => setStatus('cancelado')}>
      {styled && <Trash2 size={14} aria-hidden="true" />}Cancelar obra
    </button>
  </>;
  return styled ? <div className="construction-project-actions">{buttons}</div> : buttons;
}

function PublicProject({ project, state, update, focused }: {
  project: Exclude<ConstructionProject, { ministry: 'industria' }>; state: GameState; update: Props['update']; focused: boolean;
}) {
  const Icon = project.ministry === 'interior' ? interiorWorkIcons[project.aggregate.id]
    : project.ministry === 'justicia' ? justiceWorkIcons[project.aggregate.id]
    : project.aggregate ? ordinaryIcons[project.aggregate.id] : strategicIcons[project.asset.kind];
  const status = states[project.status];
  const latestStatus = project.history.at(-1)?.date ?? project.approved;
  const deadlineLabel = project.status === 'finalizado' ? 'Entrega' : project.status === 'cancelado' ? 'Cancelación' : 'Finalización prevista';
  const deadlineDetail = project.status === 'finalizado' || project.status === 'cancelado' ? status.detail
    : 'Estimación del expediente según el ritmo de los frentes. Si el avance se detiene o falta una previsión fiable, se retira la fecha.';
  const deadline = project.status === 'finalizado' ? formatCalendarDateShort(project.due ?? latestStatus)
    : project.status === 'cancelado' ? formatCalendarDateShort(latestStatus)
    : project.status !== 'suspendido' && project.due ? constructionMonth(project.due) : 'Sin previsión';
  return <li className="construction-project" data-project-id={project.id} data-work-state={status.tone} data-focused={focused || undefined}>
    <header className="construction-project-heading">
      <Icon aria-hidden="true" size={20} />
      <div>
        <h4>{project.name}</h4>
        <p>{project.aggregate ? 'Ampliación de la red de instalaciones' : actions[project.action]}</p>
      </div>
      <span className="construction-project-state">
        <Explain title={status.label} content={<span className="tooltip-copy">{status.detail} En este estado desde el {formatCalendarDateShort(latestStatus)}.</span>}>
          <status.Icon size={15} aria-hidden="true" /> {status.label}
        </Explain>
      </span>
    </header>
    <div className="construction-project-progress">
      <progress aria-hidden="true" max={1} value={project.progress} />
      <Explain title="Ejecución física" content={<span className="tooltip-copy">Proporción acumulada de trabajo ejecutado, ponderada por el peso de cada frente. La entrega requiere completar todos los frentes.</span>}>
        {quantity(project.progress * 100)} % ejecutado
      </Explain>
    </div>
    <dl className="construction-project-values">
      <ConstructionMetric label="Coste aprobado" explanation="Presupuesto total del expediente registrado al aprobar la actuación.">
        {money(project.cost)}
      </ConstructionMetric>
      <ConstructionMetric label="Gasto ejecutado" explanation="Pagos efectivamente registrados en los cierres de obra hasta la fecha de campaña.">
        {money(project.spent)}
      </ConstructionMetric>
      <ConstructionMetric label="Aprobación" explanation="Fecha en que la actuación entró en la cartera de obras.">
        <time dateTime={project.approved}>{formatCalendarDateShort(project.approved)}</time>
      </ConstructionMetric>
      <ConstructionMetric label={deadlineLabel} explanation={deadlineDetail}>{deadline}</ConstructionMetric>
    </dl>
    <ProjectDetails project={project} state={state} focused={focused} />
    <ProjectActions project={project} state={state} update={update} />
  </li>;
}

export function ConstructionProjects({ state, update, ministry, focusedId }: Props) {
  const projects = (state.construction?.projects ?? []).filter(project => project.ministry === ministry);
  if (!projects.length) return ministry !== 'industria'
    ? <p className="construction-note">Todavía no hay obras aprobadas para esta cartera.</p> : null;
  return <ul className={ministry !== 'industria' ? 'construction-projects' : 'portfolio-activity'}>
    {projects.map(project => {
      const focused = focusedId === project.id;
      return project.ministry !== 'industria'
        ? <PublicProject key={project.id} project={project} state={state} update={update} focused={focused} />
        : <li key={project.id} data-project-id={project.id} className={focused ? 'outline outline-mandate-accent' : undefined}>
          <h4>{project.name} · {project.action}</h4>
          <p>{project.status} · {quantity(project.progress * 100)} % · {money(project.spent)} de {money(project.cost)}</p>
          <p>Aprobada el {formatCalendarDateShort(project.approved)} · {projectDeadline(project)}</p>
          <ProjectDetails project={project} state={state} focused={focused} />
          <ProjectActions project={project} state={state} update={update} />
        </li>;
    })}
  </ul>;
}
