import { latestEconomy } from '../economy/accounts';
import { usdPerEuro } from '../exchange/profiles';
import { clamp, currentValue, sum } from '../policies';
import { latestResources } from '../resources/history';
import type { GameState } from '../types';
import { SPAIN as profile } from './spain';
import type { Posting } from './types';
import { transportPurchasingSignal, transportReceipts } from '../transport/fiscal';
import { migrationReceipts } from '../interior/model';
import { ownAccountEmployment } from '../enterprises/selfEmployment';
import { ECONOMY_LAWS } from '../economy/portfolioCatalog';

export function fiscalSignals(s: GameState) {
  const change = (id: string, initial: number) => currentValue(s.civic, id) - initial;
  const labor = change('cotizacion-trabajador', 6.5) + change('irpf',45) * .085;
  const energy = change('carburantes',300) * .003 + change('impuesto-carbono',30) * .009;
  const prices = change('iva',21) * .42 + energy + currentValue(s.civic,'alcohol') * profile.drinkShare
    + currentValue(s.civic,'tabaco') * profile.tobaccoShare;
  const stress = Math.min(.25, (s.finance?.current.arrears ?? 0) / Math.max(1, s.finance?.current.nominal ?? 1));
  const consumption = (s.territorialEconomy ? latestEconomy(s.territorialEconomy).national.nominalGdp : 0) * .045;
  const mobility = transportPurchasingSignal(s, consumption);
  return { prices, energy, labor, purchasing: clamp(1 - prices * .007 - labor * .008 - stress - mobility, .55, 1.4) };
}

function payroll(e: NonNullable<GameState['territorialEconomy']>) {
  const n = latestEconomy(e).national;
  const base = e.history.initial.national;
  const productivity = (n.realGdp / Math.max(1,sum(n.employed))) / (base.realGdp / sum(base.employed));
  const index = e.priceIndex * Math.pow(productivity, .78);
  const gross = n.employed.map((v,i) => v * profile.wages[i] * index / 1e9);
  return { employed: n.employed, index, gross };
}

export function averageAnnualGrossPayUSD(e?: GameState['territorialEconomy']) {
  if (!e) return;
  const { employed, gross } = payroll(e);
  const workers = sum(employed);
  const annualUSD = workers > 0 ? 12e9 * sum(gross) / workers : 0;
  return Number.isFinite(annualUSD) && annualUSD > 0 ? annualUSD : undefined;
}

export function householdAccounts(s: GameState) {
  const e = s.territorialEconomy!;
  const { employed, index, gross } = payroll(e);
  const covered = sum(gross.map((v,i) => Math.min(v, employed[i] * profile.wageCeiling * e.priceIndex / 1e9))) * profile.eligiblePayroll;
  const ownCovered = covered * clamp(ownAccountEmployment(s) / Math.max(1, sum(employed)), 0, 1);
  const top = currentValue(s.civic,'irpf') / 100;
  const incomeTax = sum(gross.map((v,i) => v * Math.min(top, profile.withholding[i] + (i === 2 ? (top - .45) * profile.upperShare : 0))));
  const households = sum((s.exchange?.products ?? []).map(p => (p.goods?.consumption ?? 0) * clamp(1-p.shortage,0,1))) * e.priceIndex;
  const travel = sum(Object.values(s.exchange?.tourism?.regions ?? {}).map(r => r.domesticSpend + r.foreignSpend));
  return { households, travel, incomeTax, gross: sum(gross), covered, ownCovered, index };
}

const vatReceipts = (consumption: number, rate: number) => consumption * profile.vatShare * rate / 100;

/** Cambio anual de ingresos por IVA, en miles de millones USD, a actividad mensual constante. */
export function annualVatRevenueChange(consumption: number, currentRate: number, proposedRate: number) {
  return 12 * (vatReceipts(consumption, proposedRate) - vatReceipts(consumption, currentRate));
}

/** Customs and business taxation are posted by the markets and the company close respectively. */
export function ordinaryReceipts(s: GameState, accounts = householdAccounts(s)): Posting[] {
  const e = s.territorialEconomy!;
  const { households, travel, incomeTax, covered, ownCovered } = accounts;
  const rate = (id: string) => currentValue(s.civic,id);
  const physical = e.resources && latestResources(e.resources);
  const businesses = s.enterprises;
  const mobility = transportReceipts(s);
  const wealth = businesses ? sum([...Object.values(businesses.companies).filter(c=>c.status!=='cerrada'),
    ...Object.values(businesses.cells).flatMap(rows=>Object.values(rows))].map(b =>
      (1-b.publicShare) * Math.max(0,b.balance.assets - b.balance.debt))) : 0;
  const generalFees = Math.max(0, (households + travel) * profile.serviceIncome - sum(Object.values(mobility?.inherited ?? {})));
  const interior = migrationReceipts(s, generalFees);
  const antifraud = s.interior ? clamp(((s.interior.delivered.financiera ?? 1) - 1) * .0035, -.0015, .0015) : 0;
  const bases: Record<string,number> = {
    iva: vatReceipts(households + travel, rate('iva')),
    irpf: incomeTax * (1 + antifraud),
    'cotizacion-trabajador': (covered - ownCovered) * rate('cotizacion-trabajador') / 100,
    'cotizacion-patronal': (covered - ownCovered) * rate('cotizacion-patronal') / 100,
    [ECONOMY_LAWS.contribution]: ownCovered * rate(ECONOMY_LAWS.contribution) / 100,
    patrimonio: wealth * profile.wealthyShare * rate('patrimonio') / 1200,
    alcohol: households * profile.drinkShare * rate('alcohol') / 100,
    tabaco: households * profile.tobaccoShare * rate('tabaco') / 100,
    'impuesto-carbono': (physical?.environment.co2 ?? 0) * profile.taxableCarbon * usdPerEuro * rate('impuesto-carbono') / 1e9,
    carburantes: (physical?.materials.derivados?.finalUse ?? 0) * usdPerEuro * rate('carburantes') / 1e9,
    'Tasas, rentas y otros ingresos': generalFees - interior.reclassified,
  };
  const ordinary: Posting[] = Object.entries(bases).map(([item,amount]) => ({ item, amount, kind:'ingreso',
    ministry: item === 'impuesto-carbono' ? 'medio-ambiente' : 'hacienda' }));
  return [...ordinary, ...Object.entries(mobility?.amount ?? {}).map(([item, amount]): Posting => ({ item, amount, ministry: 'transporte', kind: 'ingreso' })),
    { item: 'Tasas administrativas de Interior', amount: interior.reclassified, kind: 'ingreso', ministry: 'interior' },
    { item: 'Licencias de mercado regulado', amount: interior.licensing, kind: 'ingreso', ministry: 'interior' }];
}
