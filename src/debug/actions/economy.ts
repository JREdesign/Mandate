import { SECTOR_LABELS } from '../../game/economy/activities';
import { addDemandImpulse } from '../../game/economy/model';
import { applyIncident, type Incident } from '../../game/exchange/events';
import { addNews } from '../../game/news';
import { clamp } from '../../game/policies';
import { RESOURCES, type ResourceId } from '../../game/resources/catalog';
import { resolveResourceProfile } from '../../game/resources/model';
import type { Commodity } from '../../game/resources/types';
import type { EconomicSector } from '../../game/economy/types';
import { done, number, option, select, unavailable, type DebugAction } from '../types';
import { controlledRegions } from './shared';

const category = 'Economía y recursos';
const externalIncidents = {
  comprador: 'Caída de pedidos en un mercado comprador', expansion: 'Expansión de un mercado comprador',
  interrupcion: 'Interrupción de un proveedor', crisis: 'Crisis de un país inversor', restriccion: 'Restricción comercial',
  energia: 'Tensión en un mercado energético',
} as const satisfies Partial<Record<Incident, string>>;
const regionalIncidents = {
  sequia: 'Sequía regional', averia: 'Avería en una instalación', puerto: 'Restricción de un puerto',
  cosecha: 'Cosecha excepcional',
} as const satisfies Partial<Record<Incident, string>>;

export const economyActions: DebugAction[] = [
  {
    id: 'economy.demand', category, mode: 'Preparación', title: 'Prepara una recesión o expansión',
    description: 'Cambia la demanda que usan las cuentas territoriales. El próximo cierre recalcula producción, empleo y recaudación.',
    unavailable: ({ state }) => !state.territorialEconomy ? 'No hay cuentas territoriales en la campaña.' : undefined,
    fields: () => [select('sector', 'Alcance', [option('total', 'Economía nacional'),
      ...Object.entries(SECTOR_LABELS).map(([id, label]) => option(id, label))], 'total'),
    number('points', 'Impulso de demanda (puntos)', -7, 7, -5, false, 'Los valores negativos contraen la demanda y pueden presionar el empleo.')],
    run: ({ state }, { points, sector }) => {
      const economy = state.territorialEconomy!;
      const selected = sector === 'total' ? undefined : sector as EconomicSector;
      const prepared = addDemandImpulse(economy, Number(points), selected);
      const level = selected ? prepared.sectorImpulses[selected] : prepared.demandImpulse;
      return done({ ...state, territorialEconomy: prepared }, `Impulso de demanda preparado: ${level ?? 0} puntos. Se aplica en el próximo cierre.`);
    },
  },
  {
    id: 'economy.prices', category, mode: 'Preparación', title: 'Preparar presión inflacionaria',
    description: 'Modifica el impulso de precios del motor territorial. La inflación, el poder de compra y el consumo siguen la evolución ordinaria.',
    unavailable: ({ state }) => !state.territorialEconomy ? 'No hay cuentas territoriales en la campaña.' : undefined,
    fields: () => [number('pressure', 'Impulso de precios (puntos)', -10, 10, 5, false,
      'Es un impulso transitorio del cálculo territorial, no un porcentaje final de inflación.')],
    run: ({ state }, { pressure }) => done({ ...state, territorialEconomy: {
      ...state.territorialEconomy!, priceImpulse: clamp(Number(pressure), -10, 10),
    } }, 'Impulso de precios preparado para la siguiente evolución económica.'),
  },
  {
    id: 'economy.incident', category, mode: 'Acontecimiento', title: 'Provocar una perturbación comercial o productiva',
    description: 'Activa un acontecimiento de comercio y recursos con las referencias, plazos y consecuencias que ya simula Mandate.',
    unavailable: ({ state }) => !state.exchange ? 'La campaña no tiene relaciones económicas exteriores.' : undefined,
    fields: (context, { kind = 'interrupcion' }) => {
      const { state } = context;
      const flows = state.exchange?.products.flatMap(row => row.partners) ?? [];
      const partners = new Set(flows.filter(flow => kind === 'interrupcion' ? flow.imports > 0
        : kind === 'comprador' ? flow.exports > .05 : true).map(flow => flow.partner));
      const targets = Object.hasOwn(externalIncidents, kind)
        ? Object.keys(state.exchange?.abroad ?? {}).filter(id => state.nations[id] &&
          (kind !== 'interrupcion' && kind !== 'comprador' || partners.has(id))).map(id => option(id, state.nations[id].name))
        : controlledRegions(context);
      return [select('kind', 'Acontecimiento', Object.entries({ ...externalIncidents, ...regionalIncidents })
        .map(([id, label]) => option(id, label)), 'interrupcion'),
      select('target', 'Destino', [option('automatico', 'Elegir automáticamente'), ...targets], 'automatico')];
    },
    run: ({ state }, { kind, target }) => {
      const result = applyIncident(state, kind as Incident, target === 'automatico' ? undefined : target);
      return !result ? unavailable('El acontecimiento está en recuperación o no hay un destino apto para producirlo.')
        : done(addNews(result.state, [result.news]), result.news.headline);
    },
  },
  {
    id: 'economy.supply', category, mode: 'Preparación', title: 'Limitar abastecimiento físico',
    description: 'Reduce la capacidad de importación usada por el balance físico. El cierre determina qué demanda queda sin cubrir.',
    unavailable: ({ state }) => !state.territorialEconomy?.resources ? 'Esta campaña no liquida recursos físicos.' : undefined,
    fields: ({ state }) => {
      const resources = state.territorialEconomy?.resources;
      const profile = resources && resolveResourceProfile(resources);
      const commodities = Object.entries(profile?.market ?? {}).filter(([, reference]) => reference.annualImports > 0)
        .map(([id]) => option(id, id === 'electricidad' ? 'Electricidad' : RESOURCES[id as ResourceId].name));
      return [select('resource', 'Recurso importable', commodities),
        number('coverage', 'Capacidad de importación disponible (%)', 0, 100, 0, true,
          'Porcentaje de la oferta exterior de referencia. El 100 % restablece el supuesto ordinario.')];
    },
    run: ({ state }, { resource, coverage }) => {
      const economy = state.territorialEconomy!;
      const resources = economy.resources!;
      const imports = { ...resources.conditions.imports, [resource as Commodity]: Number(coverage) / 100 };
      return done({ ...state, territorialEconomy: { ...economy, resources: { ...resources, conditions: { ...resources.conditions, imports } } } },
        'Capacidad exterior preparada. Consulta el balance físico después del cierre.');
    },
  },
];
