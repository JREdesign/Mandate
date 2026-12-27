import { useMemo, useState } from 'react';
import { Newspaper, Search } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import type { ConstructionProject } from '../game/construction';
import { isOpenProject } from '../game/constructionWork';
import { publicWorkRegions } from '../game/infrastructureQueries';
import { getMinistryTitle } from '../game/ministries';
import { normalizeSearchText } from '../game/regions';
import type { TransportGeography } from '../game/transportGeography';
import type { GameState } from '../game/types';
import { money, projectDeadline, quantity } from './ConstructionEstimate';
import { MetricGrid } from './EconomyPanels';
import { ResourceTable } from './ResourcePanels';
import { Explain } from './Explain';

export interface InfrastructureNavigation {
  geography?: TransportGeography;
  openTransport: (id: string) => void;
  openProject: (id: string) => void;
  openNews: (id: string) => void;
}

const EMPTY_PROJECTS: readonly ConstructionProject[] = [];

export function PublicWorksPanel({ state, navigation }: { state: GameState; navigation: InfrastructureNavigation }) {
  const [query, setQuery] = useState('');
  const [ministry, setMinistry] = useState('');
  const [status, setStatus] = useState('');
  const projects = useMemo(() => (state.construction?.projects ?? EMPTY_PROJECTS).filter(project => !project.sponsorCompanyId), [state.construction?.projects]);
  const regionalNames = state.territorialEconomy?.regions;
  const rows = useMemo(() => projects.map(project => ({
    project,
    region: publicWorkRegions(project, navigation.geography).map(id => regionalNames?.[id]?.name ?? id).join(' · '),
    office: getMinistryTitle(project.ministry).replace(/^Ministerio (de |del )?/u, ''),
  })).sort((a, b) => b.project.approved.localeCompare(a.project.approved) || b.project.id.localeCompare(a.project.id, 'es', { numeric: true })),
  [projects, regionalNames, navigation.geography]);
  const bulletins = useMemo(() => {
    const articles = new Map<string, string>();
    for (const article of state.newsFeed) {
      if (!article.id.startsWith('news-obra-')) continue;
      const projectId = article.references?.find(reference => reference.kind === 'project')?.id;
      if (projectId && !articles.has(projectId)) articles.set(projectId, article.id);
    }
    return articles;
  }, [state.newsFeed]);
  const term = normalizeSearchText(query);
  const filtered = rows.filter(({ project, region, office }) =>
    (!ministry || project.ministry === ministry) && (!status || (status === 'abiertas' ? isOpenProject(project) : project.status === status))
    && normalizeSearchText([project.id, project.name, project.action, region, office].join(' ')).includes(term));

  if (!projects.length) return <p className="civic-muted">Todavía no se ha aprobado ninguna obra pública en esta partida.</p>;
  return <div className="space-y-4">
    <p className="civic-muted">Siga el avance de las obras desde su aprobación. Puede buscar un proyecto por su nombre, por la región en la que se ejecuta o por el ministerio responsable.</p>
    <MetricGrid values={[
      { label: 'Obras pendientes de terminar', value: quantity(projects.filter(isOpenProject).length), help: 'Incluye las que siguen en marcha y las que están suspendidas. Las canceladas y las ya entregadas quedan en el registro.' },
      { label: 'Finalizadas', value: quantity(projects.filter(project => project.status === 'finalizado').length) },
      { label: 'Pagos acumulados', value: money(projects.reduce((sum, project) => sum + project.spent, 0)), help: 'Suma de los pagos que constan en las obras del registro, desde que se aprobaron hasta el día de hoy.' },
    ]} />
    <div className="directory-filters">
      <label className="directory-search">
        <Search size={15} aria-hidden="true" />
        <input type="search" value={query} onChange={event => setQuery(event.target.value)}
          aria-label="Buscar obra pública" placeholder="Nombre, región o ministerio" />
      </label>
      <select className="civic-select" aria-label="Ministerio de la obra" value={ministry} onChange={event => setMinistry(event.target.value)}>
        <option value="">Todas las carteras</option>
        {[...new Map(rows.map(row => [row.project.ministry, row.office])).entries()].map(([id, label]) =>
          <option key={id} value={id}>{label}</option>)}
      </select>
      <select className="civic-select" aria-label="Estado de la obra" value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">Todos los estados</option>
        <option value="abiertas">Abiertas</option>
        <option value="ralentizado">Ralentizadas</option>
        <option value="suspendido">Suspendidas</option>
        <option value="finalizado">Finalizadas</option>
        <option value="cancelado">Canceladas</option>
      </select>
    </div>
    {filtered.length ? <ResourceTable columns={['Obra y territorio', 'Estado', 'Pagado / aprobado', 'Calendario']}>
      {filtered.map(({ project, region, office }) => {
        const news = bulletins.get(project.id);
        return <tr key={project.id}>
          <th scope="row" className="min-w-[13rem]">
            <button type="button" className="civic-link text-left" onClick={() => navigation.openProject(project.id)}>{project.name}</button>
            <p className="mt-1 font-normal text-mandate-muted">{office} · {project.action}{region && ' · ' + region}</p>
            {news && <button type="button" className="civic-link mt-0.5" onClick={() => navigation.openNews(news)}
              aria-label={`Ver noticias sobre ${project.name}`}><Newspaper size={13} aria-hidden="true" /> Crónica</button>}
          </th>
          <td className="min-w-[7rem]"><span className="capitalize">{project.status}</span>
            <div className="font-mono-num text-mandate-muted"><Explain title="Avance de la obra" content={<span className="tooltip-copy">Porcentaje del trabajo previsto que ya se ha ejecutado. En proyectos con varios frentes, la entrega requiere acabar en todos ellos.</span>}>
              {quantity(project.progress * 100)} %
            </Explain></div></td>
          <td className="font-mono-num"><Explain title="Coste de la obra" content={<span className="tooltip-copy">Pagos efectuados hasta hoy frente al coste aprobado en el expediente del proyecto.</span>}>
            {money(project.spent)} <span className="text-mandate-muted">/ {money(project.cost)}</span>
          </Explain></td>
          <td>Aprobada el {formatCalendarDateShort(project.approved)}<p className="text-mandate-muted">{projectDeadline(project)}</p></td>
        </tr>;
      })}
    </ResourceTable> : <p className="civic-muted">Ninguna obra coincide con los filtros.</p>}
  </div>;
}
