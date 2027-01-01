import { financeNews } from '../finance/news';
import { post } from '../finance/ledger';
import { addMonths } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { ordinaryLawRoute } from '../constitution/ordinaryLaw';
import { constructionControl } from '../constructionWork';
import { ACTIVITY_BY_ID, activityPotential } from '../economy/activities';
import type { MinistryId } from '../ministries';
import { ministryManagement } from '../policyExecution';
import { clamp, currentValue } from '../policies';
import { SITE_ACTIVITIES } from '../resources/technologies';
import type { GameState } from '../types';
import { activityFigures, companyValue } from './accounts';
import { emptyCell } from './initialize';
import { activeMeasure } from './investment';
import { RELIEF_LAW } from './model';
import { isEconomicProgram } from './selectivePolicy';
import { announceBusinessMeasure, targetReferences } from './publicity';
import { formatUsdExact } from '../nationState';
import { companyFigures, underPublicControl } from './queries';
import { BUSINESS_RULES as RULES, isAdministration, privateFramework, recoveryDiscount, targetKey } from './rules';
import { BUSINESS_DIRECTIONS, type BusinessCell, type BusinessInstrument, type BusinessMeasure, type BusinessRequest, type EnterpriseState } from './types';

export const INSTRUMENT_LABELS = {
  subsidio: 'Subvención temporal', incentivo: 'Incentivo a la inversión privada', exencion: 'Exención fiscal temporal',
  capacidad: 'Crear capacidad productiva pública', modernizacion: 'Financiar modernización', aportacion: 'Aportación de capital',
  comprar: 'Comprar participación', vender: 'Vender participación', nacionalizar: 'Nacionalizar', privatizar: 'Privatizar',
  prestamo: 'Préstamo público', rescate: 'Rescate con capital y préstamo', orientacion: 'Cambiar directriz estratégica',
} satisfies Record<BusinessInstrument, string>;

const TIMED = new Set<BusinessInstrument>(['subsidio', 'incentivo', 'exencion', 'capacidad', 'modernizacion']);
const EQUITY = new Set<BusinessInstrument>(['comprar', 'vender', 'nacionalizar', 'privatizar']);
const COMPANY_ONLY = new Set<BusinessInstrument>(['aportacion', 'prestamo', 'rescate']);
const TERRITORY_ONLY = new Set<BusinessInstrument>(['incentivo', 'exencion', 'capacidad']);
const PHYSICAL_INVESTMENT = new Set<BusinessInstrument>(['capacidad', 'modernizacion', 'incentivo']);

function editingCopy(state: GameState) {
  const previous = state.enterprises!;
  return { ...previous, companies: { ...previous.companies }, cells: { ...previous.cells }, directions: { ...previous.directions }, fiscal: { ...previous.fiscal },
    credits: [...previous.credits], measures: [...previous.measures] } satisfies EnterpriseState;
}

function updateCell(enterprises: EnterpriseState, regionId: string, activityId: string, update: (cell: BusinessCell) => BusinessCell) {
  const rows = enterprises.cells[regionId] ?? {};
  enterprises.cells[regionId] = { ...rows, [activityId]: update(rows[activityId] ?? emptyCell(activityId)) };
}

function privateMarket(state: GameState, activityId: string, exclude?: string) {
  const sector = ACTIVITY_BY_ID[activityId]?.sector;
  return Object.entries(state.enterprises?.cells ?? {}).flatMap(([regionId, rows]) =>
    Object.entries(rows).flatMap(([id, cell]) => {
      if (regionId + '/' + id === exclude || ACTIVITY_BY_ID[id].sector !== sector || isAdministration(id)) return [];
      const liquid = Math.max(0, cell.balance.cash - cell.publicLiquidity - cell.balance.revenue * .65);
      return liquid > .0001 && privateFramework(state, id).lawful ? [{ regionId, id, funds: liquid * .16 }] : [];
    }));
}

export function evaluateBusinessIntervention(state: GameState, request: BusinessRequest, fromMinistry?: MinistryId) {
  const { target, instrument, direction } = request;
  const e = state.enterprises;
  const nation = state.nations[state.playerNationId];
  const company = 'companyId' in target ? e?.companies[target.companyId] : undefined;
  const activityId = company?.activityId ?? ('activityId' in target ? target.activityId : '');
  const definition = ACTIVITY_BY_ID[activityId];
  const regionId = 'regionId' in target ? target.regionId : company?.headquarters.regionId;
  const region = regionId ? state.territorialEconomy?.regions[regionId] : undefined;
  const row = region?.activities[activityId];
  const cell = regionId ? e?.cells[regionId]?.[activityId] : undefined;
  const ministry = instrument === 'exencion' ? 'hacienda' : definition?.ministry;
  const lawRoute = instrument === 'exencion' ? ordinaryLawRoute(state, RELIEF_LAW) : undefined;
  const quote = { cost: 0, proceeds: 0, share: 0, valuation: 0, employment: 0, amount: request.amount ?? 0, months: request.months ?? 1,
    ministry, lawRoute, error: undefined as string | undefined, forecast: undefined as string | undefined };
  const fail = (error: string) => ({ ...quote, error });
  if (!e || !region || !definition || !nation || !Object.hasOwn(INSTRUMENT_LABELS, instrument) || ('companyId' in target && (!company || company.status === 'cerrada')))
    return fail('La actividad o empresa indicada no está disponible.');
  if (!canTakeDirectExecutiveDecision(state)) return fail('La intervención requiere un Gobierno en ejercicio con competencias ejecutivas.');
  if (fromMinistry && ministry !== fromMinistry) return fail('Esta actuación corresponde a la cartera competente.');
  if (!constructionControl(state, { regionId: region.id })) return fail('El Gobierno carece de control efectivo sobre el territorio.');
  if (isAdministration(activityId)) return fail('La administración pública se financia por su presupuesto ordinario.');
  if ((company && TERRITORY_ONLY.has(instrument)) || (!company && COMPANY_ONLY.has(instrument))) return fail('El instrumento requiere otro ámbito de actuación.');
  if ((!row || !cell) && !company && instrument !== 'capacidad') return fail('La actividad todavía no opera en esta región.');
  if (direction && !Object.hasOwn(BUSINESS_DIRECTIONS, direction)) return fail('La directriz seleccionada es inválida.');
  const framework = privateFramework(state, activityId);
  if(company?.establishment?.stage==='salida' && ['prestamo','rescate'].includes(instrument)) return fail('La empresa ya ha anunciado la salida.');
  if(company?.establishment && !company.establishment.opened &&
    (instrument!=='subsidio'||!framework.lawful||quote.amount+e.measures.reduce((s,m)=>s+(m.instrument==='subsidio'&&'companyId' in m.target&&m.target.companyId===company.id?
      (m.delivered??0)+m.remaining:0),0)>company.establishment.budget*.2))
    return fail('Antes de la apertura solo se admite una subvención de hasta el 20 % del proyecto con inversión privada permitida.');
  const figures = company ? companyFigures(state, company) : activityFigures(row, activityId, state.territorialEconomy!.priceIndex);
  const balance = company?.balance ?? cell?.balance;
  const previousShare = company?.publicShare ?? cell?.publicShare ?? 0;
  const amount = quote.amount;
  const shareSale = instrument === 'vender' || instrument === 'privatizar';
  quote.employment = figures.employment;
  quote.share = previousShare;
  quote.valuation = balance ? companyValue(balance, figures.annualSales) : 0;
  if (instrument === 'orientacion') {
    if (!direction || (company ? !underPublicControl(company) : previousShare <= 0)) return fail('La directriz requiere capacidad pública o control mayoritario de la empresa.');
    quote.forecast = 'La gestión aplicará la nueva prioridad con el balance y los recursos de la actividad.';
    return quote;
  }
  if (instrument === 'exencion') {
    const ceiling = currentValue(state.civic, RELIEF_LAW);
    if (ceiling <= 0) return fail(lawRoute === 'parlamento' ? 'El Parlamento debe aprobar antes el marco de exenciones empresariales.' : 'El Ejecutivo debe aprobar antes el marco legislativo de exenciones empresariales.');
    if (state.civic.policyExecution[RELIEF_LAW]) return fail('Hacienda todavía está aplicando el marco de exenciones aprobado.');
    if (!Number.isFinite(amount) || amount <= 0 || amount > ceiling) return fail('La reducción supera el límite fiscal vigente de ' + ceiling + ' puntos porcentuales.');
    quote.forecast = 'El coste efectivo dependerá del beneficio gravable durante la vigencia del programa.';
  } else if (EQUITY.has(instrument)) {
    const fraction = instrument === 'nacionalizar' ? 1 - previousShare : instrument === 'privatizar' ? previousShare : amount / 100;
    const limit = shareSale ? previousShare : 1 - previousShare;
    if (!Number.isFinite(fraction) || fraction <= .00001 || fraction > limit + 1e-8) return fail('El porcentaje supera la participación disponible.');
    if (shareSale && !framework.lawful) return fail('El marco constitucional vigente impide ampliar la propiedad privada en esta actividad.');
    if (quote.valuation <= .0001) return fail('La actividad carece de una valoración operativa para esta transacción.');
    const compensation = quote.valuation * fraction;
    if (shareSale) {
      const buyers = privateMarket(state, activityId, company ? undefined : targetKey(target));
      const confidence = clamp(framework.confidence * (nation.stability / 75), 0, 1.25);
      quote.proceeds = compensation * recoveryDiscount(confidence, balance?.cash ?? 0, quote.valuation);
      if (buyers.reduce((sum, buyer) => sum + buyer.funds, 0) * clamp(confidence, 0, 1) < quote.proceeds) return fail('La demanda privada financiable no cubre el lote. Prueba con una participación menor.');
      quote.forecast = 'La participación se venderá con un descuento condicionado por la demanda y la liquidez privada.';
    } else {
      quote.cost = compensation;
      quote.forecast = 'La compensación transfiere la participación sin alterar la capacidad, el empleo ni la deuda de la empresa.';
    }
    quote.share = clamp(previousShare + (shareSale ? -fraction : fraction), 0, 1);
  } else {
    if (PHYSICAL_INVESTMENT.has(instrument) && SITE_ACTIVITIES.has(activityId)) return fail('La capacidad y la modernización de esta actividad se tramitan mediante sus instalaciones y obras.');
    if (instrument === 'modernizacion' && (company ? !underPublicControl(company) : previousShare <= 0)) return fail('La modernización pública directa requiere capacidad pública o control mayoritario.');
    if (instrument === 'incentivo' && !framework.lawful) return fail('El marco constitucional impide financiar nueva inversión privada en esta actividad.');
    if (instrument === 'capacidad' && (definition.minTechnology > nation.technology || activityPotential(definition, region.potentials) < .35))
      return fail('La capacidad tecnológica o el potencial del territorio son insuficientes para esta actividad.');
    if (!Number.isFinite(amount) || amount < .001 || amount > RULES.maxMeasure) return fail('El importe debe estar entre 1 y 20 000 millones de USD.');
    if (instrument === 'rescate' && company && company.status !== 'en dificultades' && company.balance.profit >= 0) return fail('Un rescate exige pérdidas o dificultades empresariales acreditadas.');
    if (instrument === 'prestamo' && balance && amount + balance.debt > (balance.assets + balance.cash) * 1.3) return fail('El riesgo de impago excede el respaldo de los activos y la liquidez.');
    if (instrument === 'prestamo' || instrument === 'rescate') {
      if (!Number.isInteger(quote.months) || quote.months < 6 || quote.months > 60) return fail('El crédito debe amortizarse en 6 a 60 meses.');
    }
    const contribution = instrument === 'aportacion' ? amount : instrument === 'rescate' ? amount / 2 : 0;
    if (contribution) quote.share = (previousShare * quote.valuation + contribution) / (quote.valuation + contribution);
    quote.cost = amount;
    quote.forecast = TIMED.has(instrument) ? 'La financiación se reserva en el Tesoro. Los desembolsos se liquidan en los próximos cierres.'
      : 'La financiación aumenta la liquidez. Su devolución o rendimiento depende de la actividad posterior.';
  }
  if (TIMED.has(instrument) && (!Number.isInteger(quote.months) || quote.months < 1 || quote.months > RULES.maxAidMonths)) return fail('La duración debe ser de 1 a 36 meses.');
  if (quote.cost > nation.treasury + 1e-9) return fail('El Tesoro no cubre el coste de la intervención.');
  if (PHYSICAL_INVESTMENT.has(instrument) && ministry && quote.forecast) quote.forecast += ' Gestión ministerial ' + ministryManagement(state.civic, ministry).effectiveness + ' %. Se requieren trabajo e insumos.';
  return quote;
}

export function enactBusinessIntervention(state: GameState, request: BusinessRequest, fromMinistry?: MinistryId): GameState {
  const quote = evaluateBusinessIntervention(state, request, fromMinistry);
  if (quote.error || !state.enterprises) return state;
  const { target, instrument, direction } = request;
  const enterprises = editingCopy(state);
  const date = state.currentDate;
  const id = 'intervencion-' + enterprises.nextMeasure++;
  const company = 'companyId' in target ? enterprises.companies[target.companyId] : undefined;
  const name = company?.name ?? ('activityId' in target ? ACTIVITY_BY_ID[target.activityId].name : '');
  const label = INSTRUMENT_LABELS[instrument] + ' · ' + name;
  const firstClose = addMonths(date.slice(0, 7) + '-01', 1);
  const measure: BusinessMeasure = { ...request, id, date, label, ministry: quote.ministry,
    region: 'regionId' in target ? target.regionId : company?.headquarters.regionId, paid: quote.cost, remaining: TIMED.has(instrument) ? quote.cost : 0,
    expires: TIMED.has(instrument) ? addMonths(firstClose, quote.months - 1) : undefined };
  enterprises.measures.push(measure);
  enterprises.fiscal.spending += quote.cost;
  enterprises.fiscal.sales += quote.proceeds;

  if (quote.proceeds > 0) {
    const activityId = company?.activityId ?? ('activityId' in target ? target.activityId : '');
    const buyers = privateMarket(state, activityId, company ? undefined : targetKey(target));
    const funds = buyers.reduce((sum, buyer) => sum + buyer.funds, 0);
    for (const buyer of buyers) updateCell(enterprises, buyer.regionId, buyer.id, cell => ({ ...cell,
      balance: { ...cell.balance, cash: cell.balance.cash - quote.proceeds * buyer.funds / funds } }));
  }
  if (company) {
    const credit = instrument === 'prestamo' ? quote.cost : instrument === 'rescate' ? quote.cost / 2 : 0;
    if (credit > 0) enterprises.credits.push({ id, companyId: company.id, balance: credit, monthsLeft: quote.months, nextPayment: firstClose });
    const funded = ['prestamo', 'aportacion', 'rescate'].includes(instrument) ? quote.cost : 0;
    enterprises.companies[company.id] = { ...company, publicShare: quote.share, direction: instrument === 'orientacion' && direction ? direction : company.direction,
      balance: { ...company.balance, cash: company.balance.cash + funded, debt: company.balance.debt + credit }, events: [...company.events, { date, label }] };
  } else if ('regionId' in target) {
    if (instrument === 'orientacion' && direction) enterprises.directions[targetKey(target)] = direction;
    if (EQUITY.has(instrument)) updateCell(enterprises, target.regionId, target.activityId, cell => ({ ...cell, publicShare: quote.share,
      publicLiquidity: cell.balance.cash * quote.share }));
    if (instrument === 'capacidad') {
      if (!enterprises.cells[target.regionId]?.[target.activityId]) updateCell(enterprises, target.regionId, target.activityId, cell => cell);
      if (direction) enterprises.directions[targetKey(target)] = direction;
    }
  }
  const meta = { ministry: measure.ministry, region: measure.region, entity: company?.id, ref: id, milestone: true };
  const credit = instrument === 'prestamo' ? quote.cost : instrument === 'rescate' ? quote.cost / 2 : 0;
  const next = post({ ...state, enterprises }, [
    { ...meta, kind: TIMED.has(instrument) ? 'reserva' : 'adquisición', item: INSTRUMENT_LABELS[instrument], amount: quote.cost - credit },
    { ...meta, kind: 'adquisición', item: 'Préstamo público', amount: credit },
    { ...meta, kind: 'recuperación', item: INSTRUMENT_LABELS[instrument], amount: quote.proceeds },
  ]);
  return announceBusinessMeasure(next, measure, quote.employment, company);
}

export function cancelBusinessMeasure(state: GameState, id: string): GameState {
  if (!canTakeDirectExecutiveDecision(state) || !state.enterprises) return state;
  const program = state.enterprises.measures.find(item => item.id === id);
  if (!program || isEconomicProgram(program) || !TIMED.has(program.instrument) || !activeMeasure(program, state.currentDate)) return state;
  const enterprises = editingCopy(state);
  enterprises.measures = enterprises.measures.map(item => item === program ? { ...item, remaining: 0, cancelled: state.currentDate } : item);
  enterprises.fiscal.spending -= program.remaining;
  const next = post({ ...state, enterprises }, [{ kind: 'reintegro', item: program.label, ref: id, milestone: true,
    ministry: program.ministry, region: program.region, amount: program.remaining }]);
  return financeNews(next,'Cancelación · '+program.label,'Se liberan '+(program.remaining*1000).toFixed(2)+' M USD de fondos sin ejecutar.',-.5,program.ministry,undefined,0,{
    editorial: {
      headline: `El Gobierno cancela «${program.label.replace(' · ', ' para ')}»`,
      lead: `El Tesoro recupera ${formatUsdExact(program.remaining)} que estaban reservados y seguían pendientes de desembolso.`,
      context: targetReferences(next, program.target), protagonistId: null,
    },
  });
}
