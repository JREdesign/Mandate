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
import { projectedRegulation, transportServices, transportState } from './transport/services';
import type { BillText, GameState } from './types';

type ImpactId = 'purchase' | 'prices' | 'employmentCost' | 'growth' | 'stability' | 'technology' | 'opinion'
  | 'safety' | 'coverage' | 'freight' | 'road' | 'fuel' | 'automation' | 'fleet';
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
  const tax = Object.hasOwn(TAX_BASES, id);
  let revenue: number | undefined;
  let spending: number | undefined;
  let fiscalDetail: string | undefined;
  if (state.territorialEconomy) {
    if (id === 'sociedades' || id === RELIEF_LAW) {
      const before = companyTaxProjection(state);
      const after = companyTaxProjection(proposed);
      if (before !== undefined && after !== undefined) revenue = (after - before) * 12;
      fiscalDetail = 'Beneficios y exenciones de un cierre simulado a actividad actual. Se aplican las exenciones concedidas dentro del límite.';
    } else if (id === 'arancel') {
      const receipts = (snapshot: GameState) => projectMarketState(snapshot)?.exchange?.products.reduce((sum, product) => sum + product.tariff, 0);
      const before = receipts(state), after = receipts(proposed);
      if (before !== undefined && after !== undefined) revenue = (after - before) * 12;
      fiscalDetail = 'Liquidación comercial a capacidad actual. Los socios, las exenciones y el volumen de importaciones pueden reaccionar.';
    } else if (tax) {
      const receive = (snapshot: GameState) => ordinaryReceipts(snapshot, { ...householdAccounts(snapshot), ...market }).find(line => line.item === id);
      const before = receive(state), after = receive(proposed);
      if (before && after) revenue = (after.amount - before.amount) * 12;
      fiscalDetail = TAX_BASES[id];
      const physical = transportReceipts(state);
      if (physical && Object.hasOwn(physical.bases, id)) {
        const base = physical.bases[id as keyof typeof physical.bases];
        const unit = id === 'peajes' ? 'vehículo-km mensuales sujetos' : id === 'matriculacion' ? 'EUR de base mensual' : 'vehículos sujetos, cuota anual';
        fiscalDetail += ' Base aproximada de ' + new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(base) + ' ' + unit + '.';
      }
    } else if (law.budget || law.parliamentaryReservation || id === 'salario-publico') {
      const read = (snapshot: GameState) => sum(Object.values(ministryPlans(snapshot)).map(plan => plan.monthly));
      spending = (read(proposed) - read(state)) * 12;
      fiscalDetail = isTransportLaw(id)
        ? 'Compara la obligación legal en los planes mensuales de Hacienda. Mismos precios, población y fondos ajustables.'
        : 'Compara los planes ministeriales de Hacienda con los mismos precios y plantilla.';
    } else if (isTransportLaw(id)) {
      fiscalDetail = 'La medida actúa sobre los servicios y la movilidad. El texto carece de una nueva obligación directa de gasto o de una cuota pública.';
    }
  }
  const effects: ForecastSignal[] = [];
  function signal(signalId: ImpactId, change: number, detail: string, threshold = .001, activities?: string[]) {
    if (Math.abs(change) >= threshold) effects.push({ id: signalId, change, detail, activities });
  }
  const before = fiscalSignals(state), after = fiscalSignals(proposed);
  signal('purchase', after.purchasing - before.purchasing, 'Diferencia entre las señales de poder adquisitivo del motor, con la misma actividad.');
  signal('prices', after.prices - before.prices, 'Diferencia de presión fiscal en el canal de precios. No equivale a una previsión anual de inflación.', .05);

  if (id === 'cotizacion-patronal') signal('employmentCost', billValue(text) - original, 'Variación de la cotización aplicada a la masa salarial cubierta.');
  if (isTransportLaw(id)) {
    const snapshot = transportState(state);
    const a = transportServices(state, snapshot, projectedRegulation(state));
    const b = transportServices(proposed, snapshot, projectedRegulation(proposed));
    signal('safety', b.safety - a.safety, 'Índice de seguridad vial con las normas propuestas y la capacidad actual de supervisión.');
    signal('coverage', b.access - a.access, 'Combina frecuencia, accesibilidad y cobertura rural con financiación constante.');
    signal('road', b.modes.carretera - a.modes.carretera, 'Oferta viaria ponderada por los límites, la conservación y la capacidad de servicio.', .001, ['transporte-carretera']);
    signal('freight', b.freight - a.freight, 'Acceso de carga, con la capacidad actual y los requisitos de circulación propuestos.', .001, ['transporte-carretera', 'logistica']);
    signal('fuel', b.fuel - a.fuel, 'Factor de demanda de derivados para carretera y movilidad de hogares. Las emisiones siguen los consumos físicos.', .001, ['transporte-carretera']);
    signal('automation', b.automation - a.automation, 'Intensidad de aplicación ajustada por desarrollo tecnológico y capacidad de modernización.', .001, ['transporte-carretera', 'logistica']);
    if (id === 'matriculacion' || id === 'circulacion') signal('fleet', original - billValue(text), 'El motor traslada parte de la carga del vehículo a la demanda de la actividad de automoción.', .001, ['automocion']);
  } else if (!tax) {
    const a = policyEffects({ lawId: id, value: original, amended: false });
    const b = policyEffects(text);
    signal('growth', b.growth - a.growth, 'Impulso económico aplicado gradualmente con la medida.');
    signal('stability', b.stability - a.stability, 'Variación del efecto de estabilidad al completar la aplicación.');
    signal('technology', b.technology - a.technology, 'Variación efectiva de la señal tecnológica al completar la aplicación.');
  }
  const popularity = governmentOpinionStep(proposed).target - governmentOpinionStep(state).target;
  signal('opinion', popularity, 'Diferencia entre los objetivos diarios de popularidad tras la primera reacción social. La popularidad evoluciona con el calendario.', .3);
  return { revenue, spending, fiscalDetail, effects: effects.slice(0, 4), issues: lawIssueWeights(law).map(([issue]) => issue) };
}
