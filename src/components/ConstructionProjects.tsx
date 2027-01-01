import { CalendarClock, CircleCheck, CircleX, Gauge, Landmark, Pause, Play, Trash2, TriangleAlert, type LucideIcon } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { economicServiceLevel } from '../game/economy/economicServices';
import { SECTOR_LABELS } from '../game/economy/activities';
import { economicWorkIcons, economySectorMarks } from './economicIcons';
import { setConstructionStatus, type ConstructionProject } from '../game/construction';
import { canExerciseExecutive } from '../game/constitution/rules';
import type { MinistryId } from '../game/ministries';
import { isOpenProject, projectInputs } from '../game/constructionWork';
import type { GameState, NewsReference } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { constructionButton, constructionMonth, materials, money, projectDeadline, quantity } from './ConstructionEstimate';
import type { ConstructionControls } from './ConstructionPanel';
import { EntityLinkedText } from './EntityLinkedText';
import { Explain } from './Explain';
import { NationReference } from './NationReference';
import { interiorWorkIcons, justiceWorkIcons, ordinaryIcons, strategicIcons } from './transportWorksIcons';

type Props = {
  state: GameState;
  update: ConstructionControls['update'];
  ministry: MinistryId;
  focusedId?: string;
  onReference?: (reference: NewsReference) => void;
};

const states: Record<ConstructionProject['status'], { label: string; tone: string; Icon: LucideIcon; detail: string }> = {
  planificado: { label: 'Planificada', tone: 'planned', Icon: CalendarClock, detail: 'La obra está aprobada, pero todavía no se ha registrado avance en el informe mensual.' },
  'en construcción': { label: 'En construcción', tone: 'active', Icon: Gauge, detail: 'El último informe mensual indica que los trabajos están en marcha y no recoge obstáculos.' },
  ralentizado: { label: 'Ralentizada', tone: 'delayed', Icon: TriangleAlert, detail: 'El último informe mensual señala obstáculos que han ralentizado el trabajo en alguna de las zonas de obra.' },
  suspendido: { label: 'Suspendida', tone: 'paused', Icon: Pause, detail: 'Los trabajos están detenidos. Se conserva el avance realizado hasta la suspensión.' },
  finalizado: { label: 'Finalizada', tone: 'completed', Icon: CircleCheck, detail: 'Se han terminado los trabajos en todas las zonas y la infraestructura se ha entregado.' },
  cancelado: { label: 'Cancelada', tone: 'cancelled', Icon: CircleX, detail: 'La obra se ha cancelado. El expediente conserva cuánto se había construido y pagado hasta entonces.' },
};

export const constructionStatusLabel = (status: ConstructionProject['status']) => states[status].label;

const actions: Record<ConstructionProject['action'], string> = {
  construir: 'Nueva infraestructura', ampliar: 'Ampliación', modernizar: 'Modernización',
  rehabilitar: 'Rehabilitación', desmantelar: 'Desmantelamiento',
};

const delayAdvice: Record<string, string> = {
  Financiación: 'Conviene revisar el dinero en caja y los pagos pendientes de las demás obras.',
  'Personal cualificado': 'Puede escalonar las obras o reforzar la formación para contar con más trabajadores cualificados.',
  Abastecimiento: 'Conviene comprobar qué materiales y energía están llegando a la obra.',
  'Control territorial': 'Revise qué zonas de obra están bajo el control efectivo del Gobierno.',
};

function ProjectDetails({ project, state, focused, onReference }: {
  project: ConstructionProject; state: GameState; focused: boolean; onReference?: Props['onReference'];
}) {
  const transport = project.ministry !== 'industria';
  const country = project.ministry === 'exteriores' ? state.nations[project.foreignWork.country] : undefined;
  return <>
    {!!project.delays.length && (transport
      ? <p className="construction-project-delays"><TriangleAlert size={14} aria-hidden="true" />
        <Explain title="Limitaciones registradas" content={<span className="tooltip-copy">Obstáculos anotados en el último informe de avance o al suspender los trabajos por falta de control territorial.</span>}>
          {project.delays.join(' · ')}
        </Explain>
      </p>
      : <p>{project.delays.join(' · ')}</p>)}
    {!!project.fronts?.length && <details className={transport ? 'construction-disclosure' : undefined}>
      <summary>Avance por territorio · {project.fronts.length} {project.fronts.length === 1 ? 'frente' : 'frentes'}</summary>
      {project.fronts.map(front => {
        const progress = <>{quantity(front.progress * 100)} %</>;
        return <div key={front.regionId} className="exch-row">
          <div><strong>{country ? <NationReference nation={country} onReference={onReference} /> : state.territorialEconomy?.regions[front.regionId]?.name}</strong> · {transport
            ? <Explain title="Progreso del frente" content={<span className="tooltip-copy">Porcentaje de obra terminado en esta región según el último informe. El detalle indica el trabajo realizado y cuánto gasto se le ha atribuido.</span>}>{progress}</Explain>
            : progress}
            <small>{quantity(front.required * front.progress)} de {quantity(front.required)} personas-mes equivalentes · {money(front.spent)}</small>
          </div>
          {front.progress < 1 && <div>
            Personal {quantity(front.labor * 100)} % · Suministros {front.rate > 0 ? quantity(front.supply * 100) + ' %' : 'sin avance'}
            <small>{front.rate > 0 ? 'Quedan unos ' + Math.ceil((1 - front.progress) / front.rate) + ' meses al ritmo reciente' : 'Sin plazo fiable'}</small>
            {front.delay && <small>{front.delay} · {delayAdvice[front.delay] ?? 'Revise la gestión del ministerio.'}</small>}
          </div>}
        </div>;
      })}
    </details>}
    {project.settlement && project.ministry !== 'exteriores' && <details className={transport ? 'construction-disclosure' : undefined} open={focused || undefined}>
      <summary>Abastecimiento de la obra</summary>
      <p>Suministros solicitados en el último mes: {materials(project.settlement.reserved)}.</p>
      <p>Suministros entregados y consumidos: {materials(project.settlement.used)}.</p>
      <p>Suministros que faltan para terminar: {materials(projectInputs(project, 1 - project.progress))}.</p>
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

function PublicProject({ project, state, update, focused, onReference }: {
  project: Exclude<ConstructionProject, { ministry: 'industria' }>; state: GameState; update: Props['update']; focused: boolean;
  onReference?: Props['onReference'];
}) {
  const Icon = project.ministry === 'exteriores' ? Landmark : project.ministry === 'interior' ? interiorWorkIcons[project.aggregate.id]
    : project.ministry === 'justicia' ? justiceWorkIcons[project.aggregate.id]
    : project.ministry === 'economia' ? project.aggregate ? economicWorkIcons[project.aggregate.id] : economySectorMarks[project.economySite].Icon
    : project.aggregate ? ordinaryIcons[project.aggregate.id] : strategicIcons[project.asset.kind];
  const status = states[project.status];
  const latestStatus = project.history.at(-1)?.date ?? project.approved;
  const deadlineLabel = project.status === 'finalizado' ? 'Entrega' : project.status === 'cancelado' ? 'Cancelación' : 'Finalización prevista';
  const deadlineDetail = project.status === 'finalizado' || project.status === 'cancelado' ? status.detail
    : 'Entrega estimada según el avance de las zonas de obra. No habrá fecha prevista si se detienen los trabajos o no hay datos que permitan estimarla con fiabilidad.';
  const deadline = project.status === 'finalizado' ? formatCalendarDateShort(project.due ?? latestStatus)
    : project.status === 'cancelado' ? formatCalendarDateShort(latestStatus)
    : project.status !== 'suspendido' && project.due ? constructionMonth(project.due) : 'Sin previsión';
  return <li className="construction-project" data-project-id={project.id} data-work-state={status.tone} data-focused={focused || undefined}>
    <header className="construction-project-heading">
      <Icon aria-hidden="true" size={20} />
      <div>
        <h4>{project.ministry === 'exteriores' && onReference ? <EntityLinkedText state={state} value={project.name}
          references={[{ kind: 'nation', id: project.foreignWork.country }]} onReference={onReference} /> : project.name}</h4>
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
      <Explain title="Ejecución física" content={<span className="tooltip-copy">Porcentaje de la obra terminada, teniendo en cuenta el tamaño de los trabajos de cada región. Para entregarla han de terminarse todas las zonas.</span>}>
        {quantity(project.progress * 100)} % ejecutado
      </Explain>
    </div>
    <dl className="construction-project-values">
      <ConstructionMetric label="Coste aprobado" explanation="Importe total de la obra que se aprobó al autorizarla.">
        {money(project.cost)}
      </ConstructionMetric>
      <ConstructionMetric label="Gasto ejecutado" explanation="Cantidad que se ha pagado realmente en las cuentas de la obra hasta la fecha actual.">
        {money(project.spent)}
      </ConstructionMetric>
      <ConstructionMetric label="Aprobación" explanation="Fecha en que se aprobó y se incorporó al plan de obras.">
        <time dateTime={project.approved}>{formatCalendarDateShort(project.approved)}</time>
      </ConstructionMetric>
      <ConstructionMetric label={deadlineLabel} explanation={deadlineDetail}>{deadline}</ConstructionMetric>
      {project.ministry === 'economia' && project.economySite && project.status === 'finalizado' && <ConstructionMetric label="Funcionamiento"
        explanation={`Los pagos de mantenimiento determinan cuánto se aprovecha el complejo. Facilita las inversiones de ${SECTOR_LABELS[project.economySite].toLocaleLowerCase('es')} en su región y comparte parte de ese apoyo con el resto del país.`}>
        {quantity(Math.min(1, economicServiceLevel(state, 'mantenimiento', project.regionId)) * 100)} % de su capacidad de apoyo
      </ConstructionMetric>}
    </dl>
    <ProjectDetails project={project} state={state} focused={focused} onReference={onReference} />
    <ProjectActions project={project} state={state} update={update} />
  </li>;
}

export function ConstructionProjects({ state, update, ministry, focusedId, onReference }: Props) {
  const projects = (state.construction?.projects ?? []).filter(project => project.ministry === ministry);
  if (!projects.length) return ministry !== 'industria'
    ? <p className="construction-note">Por el momento, el Ministerio no tiene obras aprobadas.</p> : null;
  return <ul className={ministry !== 'industria' ? 'construction-projects' : 'portfolio-activity'}>
    {projects.map(project => {
      const focused = focusedId === project.id;
      return project.ministry !== 'industria'
        ? <PublicProject key={project.id} project={project} state={state} update={update} focused={focused} onReference={onReference} />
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
