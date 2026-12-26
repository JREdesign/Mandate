import { LAW_BY_ID, lawIssueWeights } from './civicData';
import { companyTaxProjection, RELIEF_LAW } from './enterprises/model';
import { TAX_BASES } from './finance/catalog';
import { projectMarketHouseholds, projectMarketState } from './finance/reports';
import { ministryPlans } from './finance/spending';
import { fiscalSignals, householdAccounts, ordinaryReceipts } from './finance/taxes';
import { governmentOpinionStep, projectOrdinaryApproval, type GroupReaction } from './legislation';
import { billValue, policyEffects, sum } from './policies';
import { transportReceipts } from './transport/fiscal';
import { isTransportLaw } from './transport/profiles';
import { nationalTransportCondition, projectedRegulation, transportServices, transportState } from './transport/services';
import { migrationPolicy, nextRegulation } from './interior/migration';
import { combineSecurity, estimatedRate, observeSecurity, regulationExposure, substanceOutcomes } from './interior/security';
import { EMERGENCY_EXTENSION } from './interior/laws';
import { constitutionalLawConflict } from './constitution/ordinaryLaw';
import { compareJusticeOutlook } from './justice/forecast';
import { JUDGE_GOAL, JUSTICE_FRAMEWORKS } from './justice/laws';
import type { BillText, GameState } from './types';

type ImpactId = 'purchase' | 'prices' | 'employmentCost' | 'growth' | 'stability' | 'technology' | 'opinion'
  | 'safety' | 'coverage' | 'freight' | 'road' | 'fuel' | 'automation' | 'fleet'
  | 'incidence' | 'trust' | 'problemUse' | 'illegalMarket' | 'arrivals' | 'exploitation' | 'digitalAccess'
  | 'courtDelay' | 'prisonOccupancy' | 'justiceTrust' | 'rehabilitation';
export interface ForecastSignal {
  id: ImpactId;
  change: number;
  detail: string;
  activities?: string[];
}

export function lawForecastReference(state: GameState, lawId: string) {
  const detailed = !!state.territorialEconomy;
  const estimateConsumption = ['tabaco', 'alcohol'].includes(lawId) && !state.exchange?.products.some(p => p.goods);
  const market = detailed && estimateConsumption ? projectMarketHouseholds(state) : undefined;
  return { state, market };
}

export function evaluateLawForecast(reference: ReturnType<typeof lawForecastReference>, text: BillText,
  outlook: { publicSupport: number; groups: GroupReaction[] }, original: number) {
  const { state, market } = reference;
  const id = text.lawId;
  const law = LAW_BY_ID[id];
  const proposed = projectOrdinaryApproval(state, text, original, outlook.publicSupport);
  const judicial = law.ministry === 'justicia' && !constitutionalLawConflict(state, text);
  const tax = Object.hasOwn(TAX_BASES, id);
  let revenue: number | undefined;
  let spending: number | undefined;
  let fiscalDetail: string | undefined;
  if (state.territorialEconomy) {
    if (id === JUDGE_GOAL) {
      const salary = ministryPlans(state).justicia.justice?.judgePay;
      if (salary !== undefined) spending = (billValue(text) - original) * salary * 12;
      fiscalDetail = 'Diferencia de gasto anual entre las dos plantillas propuestas una vez completadas las incorporaciones o las bajas, con el salario actual por juez.';
    } else if (id === 'sociedades' || id === RELIEF_LAW) {
      const before = companyTaxProjection(state);
      const after = companyTaxProjection(proposed);
      if (before !== undefined && after !== undefined) revenue = (after - before) * 12;
      fiscalDetail = 'Compara los beneficios y las exenciones al estimar un mes con la actividad económica actual. Tiene en cuenta las exenciones ya concedidas, dentro del límite establecido.';
    } else if (id === 'arancel') {
      const receipts = (snapshot: GameState) => projectMarketState(snapshot)?.exchange?.products.reduce((sum, product) => sum + product.tariff, 0);
      const before = receipts(state), after = receipts(proposed);
      if (before !== undefined && after !== undefined) revenue = (after - before) * 12;
      fiscalDetail = 'Estimación de aranceles con la capacidad comercial actual. Los socios comerciales, las exenciones y el volumen de importaciones pueden cambiar.';
    } else if (tax) {
      const receive = (snapshot: GameState) => ordinaryReceipts(snapshot, { ...householdAccounts(snapshot), ...market }).find(line => line.item === id);
      const before = receive(state), after = receive(proposed);
      if (before && after) revenue = (after.amount - before.amount) * 12;
      fiscalDetail = TAX_BASES[id];
      const physical = transportReceipts(state);
      if (physical && Object.hasOwn(physical.bases, id)) {
        const base = physical.bases[id as keyof typeof physical.bases];
        const unit = id === 'peajes' ? 'vehículo-kilómetros al mes sujetos al tributo' : id === 'matriculacion' ? 'EUR de base imponible mensual' : 'vehículos que deben pagar la cuota anual';
        fiscalDetail += ' Base aproximada de ' + new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(base) + ' ' + unit + '.';
      }
    } else if (law.ministry !== 'justicia' && (law.budget || law.parliamentaryReservation || id === 'salario-publico' || id === 'camaras-publicas')) {
      const read = (snapshot: GameState) => sum(Object.values(ministryPlans(snapshot)).map(plan => plan.monthly));
      spending = (read(proposed) - read(state)) * 12;
      fiscalDetail = isTransportLaw(id)
        ? 'Compara el gasto obligatorio que resultaría según los planes mensuales de Hacienda, manteniendo iguales los precios, la población y las asignaciones presupuestarias ajustables.'
        : 'Compara los planes de gasto de Hacienda manteniendo los precios y la plantilla actuales.';
    } else if (isTransportLaw(id)) {
      fiscalDetail = 'La propuesta afectaría a los servicios y a los desplazamientos, pero no establece una nueva obligación directa de gasto ni una cuota pública.';
    }
  }
  const effects: ForecastSignal[] = [];
  function signal(signalId: ImpactId, change: number, detail: string, threshold = .001, activities?: string[]) {
    if (Math.abs(change) >= threshold) effects.push({ id: signalId, change, detail, activities });
  }
  const before = fiscalSignals(state), after = fiscalSignals(proposed);
  signal('purchase', after.purchasing - before.purchasing, 'Cambio estimado en la capacidad de compra de los hogares si la actividad económica se mantiene igual.');
  signal('prices', after.prices - before.prices, 'Compara la presión que los impuestos ejercen sobre los precios con y sin la medida. No es una previsión anual de inflación.', .05);

  if (judicial && !Object.hasOwn(JUSTICE_FRAMEWORKS, id)) {
    const result = compareJusticeOutlook(state, proposed);
    if (result) {
      const detail = `Previsión después de ${result.months} meses, manteniendo iguales la actividad, la financiación, las instalaciones y la criminalidad.`;
      signal('courtDelay', result.delay, detail + ' La espera se estima según la cantidad de asuntos pendientes y la capacidad de resolverlos.', 1);
      signal('prisonOccupancy', result.occupancy, detail + ' La población reclusa evoluciona con las entradas y salidas.', .1);
      signal('justiceTrust', result.trust, detail + ' La confianza depende, entre otros factores, de los asuntos resueltos, las garantías, la independencia y la ocupación de los centros penitenciarios.', .1);
      signal('rehabilitation', result.rehabilitation, detail + ' La estimación tiene en cuenta la capacidad real de los programas de reinserción y la presión sobre las plazas de prisión.', .1);
      if (Math.abs(result.annualCustody) >= .00001 && spending === undefined) {
        spending = result.annualCustody;
        fiscalDetail = detail + ' Diferencia estimada de los gastos de custodia de un mes, multiplicada por doce.';
      }
    }
  }

  if (state.interior && law.ministry === 'interior' && id !== EMERGENCY_EXTENSION) {
    const current = state.interior;
    const population = state.territorialEconomy?.history.monthly.at(-1)?.national.population ?? current.opening.security.population;
    const project = (snapshot: GameState) => {
      const regulations = nextRegulation(snapshot, current, ministryPlans(snapshot).interior.interior?.delivery ?? 1);
      const substances = substanceOutcomes(snapshot, current, population);
      const interior = { ...current, substances, regulations };
      return { security: combineSecurity(Object.values(observeSecurity(snapshot, interior))), substances,
        migration: migrationPolicy({ ...snapshot, interior }), regulation: regulationExposure(regulations, current.delivered.antivicio ?? 1, 1) };
    };
    const a = project(state), b = project(proposed);
    signal('incidence', estimatedRate(b.security) - estimatedRate(a.security),
      'Compara la delincuencia estimada después de un mes con y sin la medida, manteniendo la población, la actividad, la financiación y la plantilla. Los delitos registrados podrían evolucionar en sentido contrario.', .3);
    signal('trust', b.security.trust - a.security.trust, 'Compara la confianza prevista en la policía según los controles, la supervisión y los medios de los que dispone el servicio.', .015);
    signal('problemUse', sum(Object.values(b.substances).map(row => row.problem)) - sum(Object.values(a.substances).map(row => row.problem)),
      'Compara los casos de consumo problemático estimados por sustancia, con los mismos servicios sanitarios. Una persona puede contabilizarse en varias sustancias.', 5);
    signal('illegalMarket', sum(Object.values(b.substances).map(row => row.illegal)) - sum(Object.values(a.substances).map(row => row.illegal)),
      'Demanda prevista en el mercado no regulado según las normas aplicables a cada sustancia y la capacidad de inspección.', 100);
    signal('arrivals', b.migration.entries - a.migration.entries, 'Cambio estimado en las entradas migratorias debido a las normas administrativas de acceso. El empleo y la situación internacional también pueden modificar el resultado.', .002);
    signal('exploitation', b.regulation.exploitationRisk - a.regulation.exploitationRisk, 'Distingue el ejercicio voluntario visible del riesgo de explotación. En este último influyen la inspección y la cooperación.', .002);
    signal('digitalAccess', b.regulation.digitalAccess - a.regulation.digitalAccess, 'Acceso a Internet que cabe esperar según las restricciones legales y el ritmo al que se aplique la medida.', .001);
  }

  if (id === 'cotizacion-patronal') signal('employmentCost', billValue(text) - original, 'Cambio en la cotización empresarial sobre el conjunto de salarios sujetos a ella.');
  if (isTransportLaw(id)) {
    const snapshot = { ...transportState(state), condition: nationalTransportCondition(state) };
    const a = transportServices(state, snapshot, projectedRegulation(state));
    const b = transportServices(proposed, snapshot, projectedRegulation(proposed));
    signal('safety', b.safety - a.safety, 'Seguridad vial que cabe esperar con las nuevas normas y los medios de supervisión actuales.');
    signal('coverage', b.access - a.access, 'Compara la frecuencia del transporte público, su accesibilidad y su cobertura rural suponiendo que la financiación no cambia.');
    signal('road', b.modes.carretera - a.modes.carretera, 'Capacidad estimada de la red de carreteras según los límites establecidos, su conservación y los servicios disponibles.', .001, ['transporte-carretera']);
    signal('freight', b.freight - a.freight, 'Facilidad prevista para transportar mercancías con la capacidad y los nuevos requisitos de circulación.', .001, ['transporte-carretera', 'logistica']);
    signal('fuel', b.fuel - a.fuel, 'Cambio estimado en la demanda de combustible para el transporte por carretera y los desplazamientos de los hogares. Las emisiones dependerán del consumo real.', .001, ['transporte-carretera']);
    signal('automation', b.automation - a.automation, 'Grado estimado de aplicación de la medida según el desarrollo tecnológico y los medios para modernizar el transporte.', .001, ['transporte-carretera', 'logistica']);
    if (id === 'matriculacion' || id === 'circulacion') signal('fleet', original - billValue(text), 'La medida puede modificar el coste que supone un vehículo para sus propietarios y afectar a la demanda del sector de la automoción.', .001, ['automocion']);
  } else if (!tax) {
    const a = policyEffects({ lawId: id, value: original, amended: false });
    const b = policyEffects(text);
    signal('growth', b.growth - a.growth, 'Efecto previsto sobre la actividad económica, a medida que se aplique la medida.');
    signal('stability', b.stability - a.stability, 'Efecto previsto sobre la estabilidad una vez completada su aplicación.');
    signal('technology', b.technology - a.technology, 'Efecto previsto sobre el desarrollo tecnológico una vez completada su aplicación.');
  }
  const popularity = governmentOpinionStep(proposed).target - governmentOpinionStep(state).target;
  signal('opinion', popularity, 'Compara hacia dónde tendería la popularidad después de la reacción social inicial. La popularidad real cambiará de forma gradual con el paso de los días.', .3);
  return { revenue, spending, fiscalDetail, effects: effects.slice(0, 4), issues: lawIssueWeights(law).map(([issue]) => issue) };
}
