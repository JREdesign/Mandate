import { CONSTRUCTION_CATALOG, evaluateConstruction, type ConstructionProposal } from './construction';
import { formatSpanishNumber } from './concepts';
import type { InitiativeAction, InitiativeObservation, InitiativeObjective } from './initiativeTypes';
import { RESOURCES, type ResourceId } from './resources/catalog';
import { latestResources } from './resources/history';
import { foreignShare } from './resources/market';
import { energyDependency, resolveResourceProfile } from './resources/model';
import { facilityParameters, GENERATORS, technologyReadiness } from './resources/technologies';
import type { MaterialBalance, ResourceEconomy, ResourceProfile, ResourceRecord } from './resources/types';
import { observeProjects } from './transportInitiatives';
import { groundPoint, type TransportGeography } from './transportGeography';
import type { GameState, NewsReference } from './types';

const pc = (share: number) => Math.round(share * 1000) / 10;
export const uncovered = (flow: MaterialBalance | undefined) => flow?.demand ? flow.deficit / flow.demand : 0;
const materials = ['gas', 'derivados', 'hierro', 'cobre', 'litio', 'uranio', 'potasa', 'aridos', 'caliza'] as const;
export function powerMetric(record: ResourceRecord, measure: Extract<InitiativeObjective, { kind: 'power' }>['measure']) {
  if (measure === 'deficit') return uncovered(record.power);
  if (measure === 'dependence') return energyDependency(record);
  return Math.max(0, 1 - record.power.potential / Math.max(1, record.power.demand));
}

export function reserveYears(resources: ResourceEconomy, profile: ResourceProfile, id: string) {
  const remaining = resources.reserves[id];
  if (remaining === undefined) return;
  const production = Object.values(profile.facilities).reduce((sum, site) => sum + (site.kind === 'extraction'
    && site.depositId === id && !site.coproductOf ? resources.current.facilities[site.id]?.output ?? 0 : 0), 0);
  return production > 0 ? remaining / (production * 12) : undefined;
}

function powerAlternatives(state: GameState, resources: ResourceEconomy, profile: ResourceProfile, geography?: TransportGeography) {
  const record = latestResources(resources);
  const pending = state.construction?.projects.some(project => project.ministry === 'industria' && project.site.kind === 'power'
    && ['ampliar', 'construir'].includes(project.action) && !['finalizado', 'cancelado', 'suspendido'].includes(project.status));
  if (pending) return { text: ' Hay capacidad adicional en obras. Conviene volver a medir la cobertura al entrar en servicio.' };
  const possibilities = Object.values(profile.facilities).flatMap(site => {
    if (site.kind !== 'power' || !site.location || resources.facilities[site.id]?.status !== 'operativa') return [];
    const technology = GENERATORS[site.technology];
    const data = resources.current.facilities[site.id];
    const emissions = data?.output ? (data.co2 - data.biogenicCo2) / data.output : .6;
    const fuel = technology.fuel && record.materials[technology.fuel];
    const exposure = fuel ? foreignShare(fuel) : 0;
    const contribution = (data?.potential ?? 0) * .30 * (1 - .63 * exposure) / (1 + Math.max(0, emissions));
    if (contribution < 1_000) return [];
    return [{ site, contribution }];
  }).sort((a, b) => b.contribution - a.contribution).slice(0, 8);
  let best: { score: number; text: string; action: InitiativeAction; reference: NewsReference } | undefined;
  for (const { site, contribution } of possibilities) {
    const proposal = { action: 'ampliar', targetId: site.id } as const;
    const { project, work } = evaluateConstruction(state, proposal);
    if (!project || !work || work.rate <= 0) continue;
    const score = contribution * work.materialSupply * work.labor / (.05 + project.cost);
    if (!best || score > best.score) best = { score, action: { kind: 'evaluate', proposal }, reference: { kind: 'facility', id: site.id },
      text: ` Entre las ampliaciones que hemos podido evaluar, propongo estudiar primero ${site.name}.` };
  }
  if (geography) {
    for (const technology of ['eolica', 'fotovoltaica', 'hidraulica', 'ciclo'] as const) {
      const generator = GENERATORS[technology];
      const natural = generator.natural;
      const ranked = Object.entries(profile.territories).sort((a, b) => {
        const score = ([id, territory]: typeof a) => (natural ? territory.potentials[natural] : 1)
          * (1 - Math.min(.60, (resources.current.regions[id]?.environment.pressure ?? 0) / 160));
        return score(b) - score(a);
      }).slice(0, 3);
      for (const [regionId, territory] of ranked) {
        const city = geography.cities.find(city => city.regionId === regionId);
        const position = city && groundPoint(state, geography, [city.lon, city.lat]);
        if (!position || position.regionId !== regionId) continue;
        const capacity = CONSTRUCTION_CATALOG[technology].sizes[0];
        const { project, work } = evaluateConstruction(state, { kind: technology, capacity, regionId, location: position });
        if (!project || !work || !work.rate) continue;
        const fuel = generator.fuel && record.materials[generator.fuel];
        if (fuel && uncovered(fuel) > .05) continue;
        const contribution = capacity * generator.availability * 720 * (natural ? territory.potentials[natural] : .65) *
          (fuel ? (1 - .62 * foreignShare(fuel)) : 1);
        const score = contribution * work.materialSupply * work.labor / ((.05 + project.cost) * (1 + generator.pressure));
        if (best && score <= best.score) continue;
        best = {
          score, action: { kind: 'site-planning', technology, regionId, capacity }, reference: { kind: 'region', id: regionId },
          text: ` La evaluación preliminar favorece estudiar ${CONSTRUCTION_CATALOG[technology].name.toLowerCase()} en ${state.territorialEconomy!.regions[regionId].name}. Hace falta elegir y evaluar el emplazamiento concreto.`,
        };
      }
    }
  }
  return best ?? { text: ' Con los recursos actuales, aún no puedo recomendar una obra concreta. Conviene seguir el balance de suministro.' };
}

function observePower(state: GameState, resources: ResourceEconomy, profile: ResourceProfile, geography?: TransportGeography): InitiativeObservation[] {
  const record = latestResources(resources);
  const deficit = powerMetric(record, 'deficit');
  const dependence = powerMetric(record, 'dependence');
  const margin = powerMetric(record, 'margin');
  const yearEarlier = resources.history.monthly.find(month => Number(month.from.slice(0, 4)) + 1 === Number(record.from.slice(0, 4))
    && month.from.slice(5, 7) === record.from.slice(5, 7));
  const growth = yearEarlier ? record.power.demand / Math.max(1, yearEarlier.power.demand) - 1 : 0;
  const baseDependence = energyDependency(resources.history.initial);
  const measure = deficit >= .018 ? 'deficit' : dependence >= Math.max(.69, baseDependence + .045) ? 'dependence'
    : margin >= .045 && growth >= .035 ? 'margin' : undefined;
  if (!measure) return [];
  const choice = powerAlternatives(state, resources, profile, geography);
  const limit = measure === 'deficit' ? .007 : measure === 'dependence' ? Math.max(.66, baseDependence + .02) : .018;
  return [{
    situationId: 'power:national', objective: { kind: 'power', measure, limit },
    kind: deficit >= .055 ? 'advertencia' : 'recomendación', persistence: deficit >= .065 ? 1 : 2,
    title: measure === 'deficit' ? 'Riesgo en el suministro eléctrico' : measure === 'dependence' ? 'Dependencia energética exterior' : 'Margen de generación eléctrica',
    summary: (measure === 'deficit' ? `En el último mes quedó sin cubrir el ${formatSpanishNumber(pc(deficit))} % de la demanda eléctrica, incluso contando las compras al exterior.`
      : measure === 'dependence' ? 'El último balance muestra que dependemos más de la energía del exterior que al principio de la campaña.'
        : `La demanda eléctrica creció un ${formatSpanishNumber(pc(growth))} % respecto al mismo mes del año anterior. La generación nacional potencial queda por debajo de lo que necesitamos.`) + choice.text,
    priority: measure === 'deficit' ? 71 + Math.min(20, deficit * 95) : 61 + Math.min(10, Math.max(margin, dependence - baseDependence) * 55),
    facts: [{ label: 'Demanda eléctrica mensual', value: record.power.demand, unit: 'MWh', explanation: 'Electricidad solicitada en el balance físico del mes.' },
      { label: 'Potencial eléctrico mensual', value: record.power.potential, unit: 'MWh', explanation: 'Potencial de producción eléctrica de las instalaciones nacionales durante ese mismo mes.' },
      { label: 'Déficit eléctrico', value: pc(deficit), unit: '%', explanation: 'Parte de la demanda mensual que quedó sin servir tras la generación y los intercambios.' },
      { label: 'Dependencia energética', value: pc(dependence), unit: '%', explanation: 'Energía de origen exterior dividida por la energía total de origen nacional y exterior, medida en MWh en el mismo balance.' }],
    references: [{ kind: 'issue', id: measure === 'dependence' ? 'independencia-energetica' : 'energia' }, ...('reference' in choice ? [choice.reference] : [])],
    action: 'action' in choice ? choice.action : { kind: 'power-balance' },
  }];
}

function materialOption(state: GameState, resources: ResourceEconomy, profile: ResourceProfile, resource: ResourceId) {
  const active = Object.values(profile.facilities).filter(site => site.kind === 'extraction' && site.resource === resource && site.location
    && resources.facilities[site.id]?.status === 'operativa' && (reserveYears(resources, profile, site.depositId) ?? 0) > 4)
    .sort((a, b) => b.capacity - a.capacity);
  const proposals: { proposal: ConstructionProposal; name: string; reference: NewsReference }[] = active.map(site => ({
    proposal: { action: 'ampliar', targetId: site.id }, name: 'ampliar ' + site.name, reference: { kind: 'facility', id: site.id },
  }));
  for (const deposit of Object.values(profile.deposits)) if (deposit.resource === resource && deposit.location && resources.reserves[deposit.id] > 0) {
    const kind = RESOURCES[resource].category === 'noMetalico' ? 'cantera' : 'mina';
    proposals.push({ proposal: { kind, capacity: CONSTRUCTION_CATALOG[kind].sizes[0], location: deposit.location, regionId: deposit.regionId, depositId: deposit.id },
      name: `estudiar la explotación de ${deposit.name}`, reference: { kind: 'deposit', id: deposit.id } });
  }
  return proposals.find(({ proposal }) => {
    const assessment = evaluateConstruction(state, proposal);
    return !!assessment.project && !!assessment.work?.rate;
  });
}

function observeMaterials(state: GameState, resources: ResourceEconomy, profile: ResourceProfile): InitiativeObservation[] {
  const record = latestResources(resources);
  const observations: InitiativeObservation[] = [];
  for (const id of materials) {
    const flow = record.materials[id];
    if (!flow?.demand) continue;
    const deficit = uncovered(flow);
    const foreign = foreignShare(flow);
    if (deficit < .075 && foreign < .75) continue;
    const option = materialOption(state, resources, profile, id);
    if (deficit < .075 && !option) continue;
    const reference = { kind: 'resource', id } as const;
    const measure = deficit >= .075 ? 'deficit' : 'dependence';
    observations.push({
      situationId: `material:${id}`, objective: { kind: 'material', resource: id, measure, limit: measure === 'deficit' ? .035 : .60 },
      kind: deficit > .075 ? 'advertencia' : 'oportunidad', persistence: deficit >= .26 ? 1 : 3,
      title: `Abastecimiento de ${RESOURCES[id].name.toLowerCase()}`,
      summary: (measure === 'deficit'
        ? `En el último mes faltó producto para cubrir el ${formatSpanishNumber(pc(deficit))} % de la demanda.`
        : 'El último mes dependimos en gran medida de las compras a otros países para abastecer a la industria.')
        + ` Las importaciones aportaron el ${formatSpanishNumber(pc(foreign))} % de lo que sí se suministró.`
        + (option ? ` Propongo ${option.name}.` : ' Las ampliaciones locales evaluadas no ofrecen de momento una solución viable. Conviene revisar el abastecimiento.'),
      priority: measure === 'deficit' ? 55 + Math.min(22, deficit * 40) : 54 + foreign * 5,
      facts: [{ label: 'Demanda mensual', value: flow.demand, unit: RESOURCES[id].unit, explanation: 'Cantidad solicitada en el balance físico del último mes.' },
        { label: 'Importaciones', value: flow.imports, unit: RESOURCES[id].unit, explanation: 'Cantidad comprada al exterior y registrada en el mismo balance mensual.' }],
      references: [reference, ...(option ? [option.reference] : []), { kind: 'issue', id: 'industria' }],
      action: option ? { kind: 'evaluate', proposal: option.proposal } : { kind: 'reference', reference },
    });
  }
  for (const deposit of Object.values(profile.deposits)) {
    if (!deposit.location) continue;
    const life = reserveYears(resources, profile, deposit.id);
    if (life === undefined || life > 2.5) continue;
    const reference = { kind: 'deposit', id: deposit.id } as const;
    observations.push({
      situationId: `reserve:${deposit.id}`, objective: { kind: 'reserve', id: deposit.id }, kind: 'advertencia', persistence: 2,
      title: `Reserva en descenso en ${deposit.name}`,
      summary: `Si mantenemos el ritmo del último mes, la reserva de ${deposit.name} alcanzaría para unos ${formatSpanishNumber(life)} años. Conviene revisar con qué otros suministros podríamos contar.`,
      priority: 64 + (2.5 - life) * 5, facts: [{ label: 'Reserva explotable', value: resources.reserves[deposit.id], unit: RESOURCES[deposit.resource].unit,
        explanation: 'Existencias explotables registradas en el yacimiento. Los años se estiman con la extracción registrada en el último mes, proyectada a un año.' }],
      references: [reference, { kind: 'resource', id: deposit.resource }, { kind: 'region', id: deposit.regionId }], action: { kind: 'reference', reference },
    });
  }
  return observations;
}

function observeFacilities(state: GameState, resources: ResourceEconomy, profile: ResourceProfile): InitiativeObservation[] {
  return Object.values(profile.facilities).flatMap(site => {
    const live = resources.facilities[site.id];
    const month = resources.current.facilities[site.id];
    if (!site.location || !live || !month?.output || !['operativa', 'parcial'].includes(live.status)) return [];
    const canModernize = live.level <= 2 && technologyReadiness(state.nations[state.playerNationId].technology, 3) >= .9;
    const measure = live.condition < .64 ? 'condition' : canModernize ? 'level' : undefined;
    if (!measure) return [];
    const proposal = { action: measure === 'condition' ? 'rehabilitar' : 'modernizar', targetId: site.id } as const;
    const { project, work } = evaluateConstruction(state, proposal);
    const reference = { kind: 'facility', id: site.id } as const;
    const current = facilityParameters(site, live.level);
    const upgraded = facilityParameters(site, Math.min(5, live.level + 1) as typeof live.level);
    const opportunity = measure === 'condition'
      ? 'El deterioro de la instalación limita su funcionamiento. Propongo estudiar cuánto servicio recuperaría una rehabilitación.'
      : `Si se moderniza la instalación, la eficiencia técnica de referencia podría mejorar un ${formatSpanishNumber(pc(upgraded.efficiency / current.efficiency - 1))} %. Conviene valorar el coste y el suministro disponible.`;
    const observation: InitiativeObservation = {
      situationId: `facility:${site.id}:${measure}`, kind: project && work?.rate ? 'recomendación' : 'advertencia',
      objective: { kind: 'facility', id: site.id, measure, limit: measure === 'condition' ? .82 : 3 },
      title: `${measure === 'condition' ? 'Rehabilitación' : 'Modernización'} de ${site.name}`, persistence: 2,
      summary: opportunity + (project && work?.rate ? '' : ' La ficha permite comprobar qué actuación está en marcha o qué impide iniciar otra.'),
      priority: (measure === 'condition' ? 57 + (1 - live.condition) * 19 : 54 + (3 - live.level) * 5) + Math.min(4, month.utilization * 4),
      facts: [{ label: 'Conservación', value: pc(live.condition), unit: '%', explanation: 'Estado registrado en la ficha de la instalación respecto a su plena conservación.' },
        { label: 'Nivel operativo', value: live.level, unit: '/5', explanation: 'Nivel de equipamiento de la instalación. Cada tecnología tiene su propia eficiencia técnica.' }],
      references: [reference, { kind: 'region', id: site.regionId }, { kind: 'issue', id: 'industria' }],
      action: project && work?.rate ? { kind: 'evaluate', proposal } : { kind: 'reference', reference },
    };
    return [observation];
  });
}

export function industryInitiatives(state: GameState, geography?: TransportGeography) {
  const resources = state.territorialEconomy?.resources;
  const profile = resources && resolveResourceProfile(resources);
  return resources && profile ? [
    ...observePower(state, resources, profile, geography), ...observeMaterials(state, resources, profile),
    ...observeFacilities(state, resources, profile), ...observeProjects(state, 'industria'),
  ] : [];
}
