import { setConstructionStatus } from '../../game/construction';
import { addMonths } from '../../game/calendar';
import { isOpenProject } from '../../game/constructionWork';
import type { Counts } from '../../game/economy/types';
import { communicateObservedInitiative, ministryInitiativeIssuers } from '../../game/initiatives';
import { declareEmergency, registerInteriorIncident } from '../../game/interior/emergency';
import { crimeCategories } from '../../game/interior/profile';
import { interiorRegions } from '../../game/interior/security';
import type { InteriorIncident } from '../../game/interior/types';
import { authorizeReinforcement, setTerritorialPriority } from '../../game/territory/decisions';
import { territorialObservations } from '../../game/territory/initiatives';
import { territorialNeeds } from '../../game/territory/needs';
import { durations, intensities, priorities, territorialServiceIds, territorialServices,
  type ReinforcementDraft, type TerritorialPriority, type TerritorialTarget } from '../../game/territory/orders';
import { effectiveNetwork } from '../../game/transport/services';
import { transportNetwork } from '../../game/transportInfrastructure';
import { advanceDebugCalendar, calendarBlock, nextClosure } from '../calendar';
import { done, number, option, select, unavailable, type DebugAction, type DebugContext } from '../types';
import { controlledRegions } from './shared';

const incidentTypes = { incendio: 'Incendio', siniestro: 'Siniestro', temporal: 'Temporal' } as const;
const priorityOptions = Object.keys(priorities).map(id => option(id));
const scope: TerritorialTarget['service'] = 'interior/publica';
const serviceMinistries = ['interior', 'justicia', 'transporte'] as const;
const observedTerritorialNeeds = ({ state, geography }: DebugContext) =>
  serviceMinistries.flatMap(ministry => {
    const issuer = ministryInitiativeIssuers(state, ministry)[0];
    return issuer ? territorialObservations(state, ministry, geography).map(observation => ({ observation, issuer })) : [];
  });

export const territorialActions: DebugAction[] = [
  {
    id: 'interior.emergency', category: 'Interior', mode: 'Acontecimiento', title: 'Provocar una emergencia territorial',
    description: 'El servicio ordinario calcula la respuesta, la interrupción de actividad y la noticia. Puede ensayarse la declaración de emergencia.',
    unavailable: ({ state }) => !state.interior ? 'No hay un perfil de Interior en la campaña.' : undefined,
    fields: (context, { action = 'incidente' }) => [
      select('action', 'Actuación', [option('incidente', 'Provocar incidente'), option('declarar', 'Declarar la emergencia vigente')], 'incidente'),
      ...(action === 'incidente' ? [select('region', 'Región', controlledRegions(context)),
        select('kind', 'Incidente', Object.entries(incidentTypes).map(([id, label]) => option(id, label)), 'temporal'),
        number('severity', 'Gravedad (%)', 1, 100, 82, true)] : []),
    ],
    run: ({ state, geography }, { action, region, kind, severity }) => {
      const next = action === 'declarar' ? declareEmergency(state)
        : registerInteriorIncident(state, region, kind as InteriorIncident['kind'], Number(severity) / 100, geography);
      return next === state ? unavailable('Existe un incidente activo, o no se cumplen las condiciones territoriales y legales de la actuación.')
        : done(next, action === 'declarar' ? 'Coordinación extraordinaria activada.' : 'Incidente registrado. El siguiente cierre aplicará el impacto territorial.');
    },
  },
  {
    id: 'interior.pressure', category: 'Interior', mode: 'Preparación', title: 'Preparar presión delictiva o migratoria',
    description: 'Prepara la base del balance regional de seguridad o la tasa de llegada del modelo demográfico para el próximo cierre.',
    unavailable: ({ state }) => !state.interior ? 'No hay un perfil de Interior en la campaña.' : undefined,
    fields: (context) => [
      select('region', 'Región', controlledRegions(context)),
      select('kind', 'Presión', [option('crime', 'Incidencia delictiva'), option('migration', 'Llegadas migratorias')], 'crime'),
      number('scale', 'Multiplicador (%)', 0, 500, 175, true, 'El 100 % conserva la base actual. La evolución posterior depende del motor.'),
    ],
    run: (context, { region, kind, scale }) => {
      const { state } = context;
      const factor = Number(scale) / 100;
      if (kind === 'migration') {
        const economy = state.territorialEconomy!;
        const old = economy.regions[region];
        const revised = { ...old, immigrationRate: Math.min(1, old.immigrationRate * factor) };
        return done({ ...state, territorialEconomy: { ...economy, regions: { ...economy.regions, [region]: revised } } },
          'Tasa de entrada regional preparada. El cierre calculará población y flujos efectivos.');
      }
      const regions = interiorRegions(state);
      const old = regions[region];
      if (!old) return unavailable('No hay una base de seguridad para esa región.');
      const crimes = { ...old.crimes };
      for (const id of crimeCategories) {
        const row = crimes[id];
        crimes[id] = { estimated: Math.round(row.estimated * factor), recorded: Math.round(row.recorded * factor),
          solved: Math.round(row.solved * factor) };
      }
      return done({ ...state, interior: { ...state.interior!, regions: { ...regions, [region]: { ...old, crimes } } } },
        'Base regional preparada. Interior y las capas temáticas consultan los mismos recuentos.');
    },
  },
  {
    id: 'territory.service', category: 'Territorio', mode: 'Escenario', title: 'Preparar prioridad o refuerzo territorial',
    description: 'Usa la asignación de servicios común. El cierre imputa la compra o reasigna capacidad entre regiones donantes y receptoras.',
    fields: ({ state, geography }, { service = scope, action = 'redistribucion' }) => [
      select('service', 'Servicio', territorialServiceIds.map(id => option(id, territorialServices[id].name)), scope),
      select('region', 'Región receptora', Object.hasOwn(territorialServices, service)
        ? territorialNeeds(state, service as TerritorialTarget['service'], geography)
          .map(row => option(row.regionId, state.territorialEconomy?.regions[row.regionId]?.name ?? row.regionId)) : []),
      select('action', 'Actuación', [option('prioridad', 'Prioridad regional'), option('adicional', 'Financiación adicional'),
        option('redistribucion', 'Redistribución entre regiones')], 'redistribucion'),
      ...(action === 'prioridad' ? [select('priority', 'Prioridad', priorityOptions, 'muy prioritaria')]
        : [select('intensity', 'Intensidad', Object.keys(intensities).map(id => option(id)), 'media'),
          select('months', 'Vigencia', durations.map(months => option(String(months), months ? months + ' meses' : 'Indefinida')), '3')]),
    ],
    run: ({ state, geography }, { service, region, action, priority, intensity, months }) => {
      const target = { service: service as TerritorialTarget['service'], regionId: region };
      const next = action === 'prioridad' ? setTerritorialPriority(state, target, priority as TerritorialPriority, geography)
        : authorizeReinforcement(state, { ...target, mode: action as ReinforcementDraft['mode'],
          intensity: intensity as ReinforcementDraft['intensity'], months: Number(months) as ReinforcementDraft['months'] }, geography);
      return next === state ? unavailable('El servicio no admite esa orden en la región o no puede financiarla.')
        : done(next, 'Orden registrada. El cierre comprobará la cobertura y las aportaciones territoriales.');
    },
  },
  {
    id: 'territory.request', category: 'Territorio', mode: 'Acontecimiento', title: 'Comunicar una solicitud de refuerzo',
    description: 'El titular comunica una necesidad territorial ya detectada. La orden y los pagos siguen los procedimientos de la cartera.',
    fields: context => [select('observation', 'Necesidad observada', observedTerritorialNeeds(context)
      .map(row => option(row.observation.situationId, row.observation.title)))],
    run: (context, { observation }) => {
      const observed = observedTerritorialNeeds(context).find(row => row.observation.situationId === observation)!;
      const next = communicateObservedInitiative(context.state, observed.observation, observed.issuer);
      return next === context.state ? unavailable('La cartera ya comunicó esa necesidad o su canal está en recuperación.')
        : done(next, 'La solicitud se ha registrado con su remitente, región y servicio.');
    },
  },
  {
    id: 'works.project', category: 'Transporte y obras', mode: 'Escenario', title: 'Preparar la entrega, demora o reanudación de una obra',
    description: 'Concentra las cuadrillas durante un máximo de seis cierres. Cada cierre liquida el trabajo y entrega la obra si terminan todos los frentes.',
    fields: ({ state }, { action = 'entrega' }) => [
      select('action', 'Actuación', [option('entrega', 'Avanzar hasta la entrega'),
        option('pausa', 'Suspender la obra'), option('reanudar', 'Reanudar la obra')], 'entrega'),
      select('project', 'Obra', (state.construction?.projects ?? []).filter(project => isOpenProject(project)
        && (action === 'reanudar' ? project.status === 'suspendido' : project.status !== 'suspendido'))
        .map(row => option(row.id, `${row.name} · ${row.status}`))),
    ],
    run: async (context, { project: id, action }, controls) => {
      const { state } = context;
      const construction = state.construction!;
      const project = construction.projects.find(row => row.id === id)!;
      if (action !== 'entrega') {
        const next = setConstructionStatus(state, id, action === 'pausa' ? 'suspendido' : 'planificado');
        return next === state ? unavailable('El proyecto no admite esa actuación ahora.') : done(next, 'Estado de la obra actualizado.');
      }
      const block = calendarBlock(state);
      if (block) return unavailable(block);
      if (!Number.isFinite(project.months) || project.months <= 0 || !project.workers.every(workers => Number.isSafeInteger(workers) && workers >= 0))
        return unavailable('La duración o la dotación original de la obra no es válida.');
      // Concentrate the same nominal person-months into fewer months. The ordinary plan
      // still assigns regional crews, funding and material orders, and may fall short.
      const months = Math.min(1, project.months);
      const scale = project.months / months;
      const workers = project.workers.map(workers => Math.ceil(workers * scale)) as Counts;
      const accelerated = { ...project, months, workers,
        workVolume: project.workVolume ?? project.workers.reduce((sum, workers) => sum + workers, 0) * project.months };
      const prepared = { ...state, construction: { ...construction,
        projects: construction.projects.map(row => row === project ? accelerated : row) } };
      const closing = addMonths(nextClosure(state.currentDate), 5);
      const result = await advanceDebugCalendar({ ...context, state: prepared }, closing, controls, {
        until: state => !state.construction?.projects.some(row => row.id === id && isOpenProject(row) && row.status !== 'suspendido'),
      });
      if (result.status !== 'done') return result;
      const updated = result.state.construction!.projects.find(row => row.id === id)!;
      const summary = updated.status === 'finalizado' ? 'Infraestructura entregada por el motor de construcción.'
        : updated.delays.length ? `La entrega sigue pendiente · ${updated.delays.join(', ')}.` : 'La obra sigue pendiente de entrega.';
      // The accelerated plan is only used during this run. Preserve the contract and
      // estimate inputs for later months, even if the remaining work could not be completed.
      const settled = { ...result.state, construction: { ...result.state.construction!,
        projects: result.state.construction!.projects.map(row => row.id === id ? {
          ...row, workers: project.workers, months: project.months, workVolume: project.workVolume,
        } : row) } };
      return done(result.state === prepared ? state : settled, `${result.message} ${summary}`);
    },
  },
  {
    id: 'transport.condition', category: 'Transporte y obras', mode: 'Preparación', title: 'Deteriorar una infraestructura estratégica',
    description: 'Modifica el estado físico que consultan el inventario, el mapa y la red de transporte.',
    fields: ({ state }) => [select('asset', 'Infraestructura', effectiveNetwork(state).filter(row => row.status !== 'cerrada')
      .map(row => option(row.id, row.name))),
    number('condition', 'Estado físico (%)', 0, 100, 40, true, 'Condición material de la infraestructura, antes del efecto del mantenimiento de la red.')],
    run: ({ state }, { asset, condition }) => {
      const construction = state.construction;
      const original = transportNetwork(construction?.transport).find(row => row.id === asset);
      if (!construction || !original) return unavailable('La infraestructura ya no pertenece al inventario disponible.');
      return done({ ...state, construction: { ...construction,
        transport: { ...construction.transport, [asset]: { ...original, condition: Number(condition) / 100 } } } },
        `Estado físico preparado para ${original.name}.`);
    },
  },
];
