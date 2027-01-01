import { addMonths } from '../calendar';
import { foreignBudgetPlan, type ForeignBudgetPlan } from '../diplomacy/budget';
import type { ForeignArea } from '../diplomacy/types';
import { latestResources } from '../resources/history';
import { LAW_BY_ID } from '../civicData';
import { projectRegionShares } from '../constructionWork';
import { transportBudgetPlan, type TransportBudgetPlan } from '../transport/budget';
import { interiorBudgetPlan, type InteriorBudgetPlan } from '../interior/budget';
import { interiorProfile, type InteriorLevels } from '../interior/profile';
import { justiceBudgetPlan, type JusticeBudgetPlan } from '../justice/budget';
import { justiceProfile, type JusticeLevels } from '../justice/profile';
import type { TransportLevels } from '../transport/catalog';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { constitutionalLawConflict } from '../constitution/ordinaryLaw';
import { latestEconomy } from '../economy/accounts';
import { economicBudgetPlan, type EconomyLevels } from '../economy/economicServices';
import { getMinistryById, MINISTRIES, type MinistryId } from '../ministries';
import { MINISTRY_PROFILES } from '../ministrySections';
import { clamp, currentValue, policyEffects, sum } from '../policies';
import { ministryManagement } from '../policyExecution';
import { usdPerEuro } from '../exchange/profiles';
import { territorialBudget, territorialPostings, type RegionalBudget, type ServiceBudgetLine, type TerritorialBudgetLines } from '../territory/budget';
import { isTerritorialService, territorialServiceIds, territorialServices, type TerritorialService } from '../territory/orders';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { increment, total } from './ledger';
import { financeNews } from './news';
import { budgetChange } from './budgetRepercussions';
import { SPAIN as profile } from './spain';
import { householdAccounts } from './taxes';
import { PRESIDENTIAL_SALARY, usdToLedger } from './catalog';
import { presidentialSalaryBills } from './presidentialSalary';
import { openingPresidentialPay } from './remunerationLaw';
import type { Amounts, Posting } from './types';

export function commitments(s: GameState, region?: string) {
  const values: Amounts = {};
  for (const p of s.construction?.projects ?? []) {
    if (p.sponsorCompanyId || p.status === 'cancelado' || p.status === 'finalizado') continue;
    if (!region) increment(values,p.ministry,p.cost - p.spent);
    else for (const part of projectRegionShares(p)) if (part.regionId === region) {
      const progress = p.fronts?.find(f=>f.regionId===region)?.progress ?? p.progress;
      increment(values,p.ministry,p.cost * part.share * (1-progress));
    }
  }
  for (const m of s.enterprises?.measures ?? []) if (m.remaining > 0 && (!region || m.region === region))
    increment(values, m.ministry ?? 'industria', m.remaining);
  return values;
}

const social = 'asuntos-sociales';
const direct = ['jubilacion','pension-minima','prestacion-paro','salario-publico'];
const namedServices: Partial<Record<MinistryId,string>> = { interior:'Seguridad', sanidad:'Asistencia sanitaria',
  defensa:'Defensa', educacion:'Enseñanza', ciencia:'Investigación' };
const weight = (id: MinistryId) => id===social ? 2 : id==='hacienda' ? 1.6 : id==='trabajo' ? 4 : MINISTRY_PROFILES[id].spendingShare;
const divisor = sum(MINISTRIES.map(m=>weight(m.id)));

interface MinistryPlan {
  fixed: Amounts;
  funding: number;
  service: number;
  discretionary: number;
  executed: number;
  effectiveness: number;
  monthly: number;
  reference: number;
  /** Common administrative service lines. New detailed portfolios expose these once. */
  serviceLines?: readonly (ServiceBudgetLine & { id: string; planned: number })[];
  transport?: TransportBudgetPlan;
  interior?: InteriorBudgetPlan;
  justice?: JusticeBudgetPlan;
  exterior?: ForeignBudgetPlan;
  economy?: ReturnType<typeof economicBudgetPlan>;
}

/** Partidas de la dotación ordinaria mensual, antes de pagos y refuerzos territoriales. */
export function ministryPlannedLines(ministry: MinistryId, plan: MinistryPlan): Amounts {
  const lines = { ...plan.fixed };
  if (plan.serviceLines) {
    for (const line of plan.serviceLines) increment(lines, line.item, line.planned);
  } else increment(lines, namedServices[ministry] ?? 'Servicios', plan.service);
  return lines;
}

export function ministryPlans(s: GameState, transportDraft?: TransportLevels, closesOn?: string, interiorDraft?: InteriorLevels,
  justiceDraft?: JusticeLevels, foreignDraft?: Partial<Record<ForeignArea, number>>, economyDraft?: EconomyLevels): Record<string, MinistryPlan> {
  const e = s.territorialEconomy!;
  const n = latestEconomy(e).national;
  const prices = e.priceIndex;
  const { index } = householdAccounts(s);
  // Pay and replacement costs follow part of the change in real earnings per worker.
  const realPay = index / prices;
  const people = n.population / profile.population;
  const jobs = s.enterprises?.history.monthly.at(-1)?.publicEmployment ?? profile.publicJobs * people;
  const seniors = sum(Object.values(e.regions).map(r=>r.population.seniors));
  const children = sum(Object.values(e.regions).map(r=>r.population.children));
  const value = (id: string) => currentValue(s.civic,id);
  const pensions = seniors * profile.pensionCoverage * (profile.pension + .28*(value('pension-minima')-900))
    * (1+(67-value('jubilacion'))*.032) * usdPerEuro * prices * realPay ** .55 / 1e9;
  const unemployment = Math.max(0, sum(n.active)-sum(n.employed)) * profile.insured * profile.compensation
    * value('prestacion-paro') / 70 * usdPerEuro * index / 1e9;
  const payrollScale = (jobs / profile.publicJobs) * index * value('salario-publico') / 100;
  const personnel = profile.monthlyPayroll * payrollScale;
  const embeddedSalary = usdToLedger(openingPresidentialPay(s.playerNationId) / 12) * payrollScale;
  const salary = sum(presidentialSalaryBills(s, closesOn ?? addMonths(s.currentDate.slice(0, 7) + '-01', 1)).map(row => row.amount));
  const adjustment: Amounts = {};
  for (const text of Object.values(s.civic.enacted)) {
    const law = LAW_BY_ID[text.lawId];
    if (law && !law.affectsRevenue && !direct.includes(law.id) && !constitutionalLawConflict(s,text))
      increment(adjustment,law.ministry,-policyEffects(text).budget);
  }
  const physical = e.resources && latestResources(e.resources).materials.derivados;
  const supply = physical ? 1 - clamp(physical.deficit / Math.max(1,physical.demand),0,.6) : 1;
  const workforce = sum(n.employed) / Math.max(1,sum(n.employed) + sum(n.vacancies));
  const interest = sum((s.finance?.debts ?? []).map(d=>d.principal*d.rate/1200));
  return Object.fromEntries(MINISTRIES.map(({id}): [MinistryId, MinistryPlan] => {
    const fraction = weight(id) / divisor;
    const funding = s.finance?.funding[id] ?? 100;
    const need = id==='sanidad' ? .65*people+.35*seniors/10.6e6 : id==='educacion' ? .5*people+.5*children/6.7e6 : people;
    const services = profile.monthlyService * fraction * prices * need * realPay ** .78;
    const fixed: Amounts = { Personal: personnel*fraction, Administración: services*.13, Mantenimiento: services*.14 };
    if (id === 'hacienda') {
      // The reference public payroll already covers the office. Its specific payment replaces that share.
      fixed.Personal -= embeddedSalary;
      if (salary > 0) fixed[PRESIDENTIAL_SALARY] = salary;
    }
    if (id===social) { fixed.Pensiones=pensions; fixed.Prestaciones=profile.otherSupport*people*prices*realPay**.5; }
    if (id==='trabajo') fixed.Desempleo=unemployment;
    const discretionary = services*.35;
    const service = Math.max(0,services*.38 + (adjustment[id] ?? 0)) + discretionary*funding/100;
    const effectiveness = ministryManagement(s.civic,id).effectiveness / 100;
    const ceiling = services*.73 * (effectiveness+.32) * workforce * supply + Math.max(0,adjustment[id] ?? 0);
    if (id === 'economia' && s.enterprises) {
      const reference = services * .73;
      const economy = economicBudgetPlan(s, reference, ceiling, prices, economyDraft, closesOn);
      const adjustable = sum(economy.map(line => line.planned));
      return [id, { fixed, funding, discretionary, service: adjustable, executed: sum(economy.map(line => line.executable)),
        effectiveness, monthly: total(fixed) + adjustable, reference, serviceLines: economy, economy }];
    }
    if (id === 'exteriores' && s.exterior) {
      const exterior = foreignBudgetPlan(s, services * .55, prices, index * value('salario-publico') / 100, foreignDraft);
      const adjustable = exterior.lines.reduce((total, line) => total + line.planned, 0);
      const executed = exterior.lines.reduce((total, line) => total + line.executable, 0);
      return [id, { fixed: { Personal: exterior.payroll }, funding, discretionary, service: adjustable, executed,
        monthly: exterior.monthly, reference: exterior.lines.reduce((total, line) => total + line.baseline, 0), effectiveness,
        serviceLines: exterior.lines, exterior }];
    }
    if (id === 'transporte' && s.playerNationId === '724') {
      const transport = transportBudgetPlan(s, services, Math.max(0, services * .38 + (adjustment[id] ?? 0)), ceiling, prices, people, transportDraft, closesOn);
      delete fixed.Mantenimiento;
      Object.assign(fixed, transport.minimum);
      return [id, { fixed, funding, service: transport.adjustable, discretionary, executed: transport.execution + transport.minimum['Servicios regulados'],
        effectiveness, monthly: fixed.Personal + fixed.Administración + transport.planned, reference: transport.reference, serviceLines: transport.lines, transport }];
    }
    if (id === 'interior') {
      const interior = interiorBudgetPlan(s, { services, protectedServices: Math.max(0, services * .38 + (adjustment[id] ?? 0)),
        payroll: fixed.Personal, indexedPay: index * value('salario-publico') / 100, ceiling, prices }, interiorDraft, closesOn);
      if (interior) {
        Object.assign(fixed, interior.requirements);
        return [id, { fixed, funding, service: interior.adjustable, discretionary, executed: interior.execution,
          effectiveness, monthly: total(fixed) + interior.adjustable, reference: interior.reference, serviceLines: interior.lines, interior }];
      }
    }
    if (id === 'justicia') {
      const justice = justiceBudgetPlan(s, { services, protectedServices: Math.max(0, services * .38 + (adjustment[id] ?? 0)),
        payroll: fixed.Personal, indexedPay: index * value('salario-publico') / 100, ceiling, prices }, justiceDraft, closesOn);
      if (justice) {
        Object.assign(fixed, justice.requirements);
        return [id, { fixed, funding, service: justice.adjustable, discretionary, executed: justice.executed,
          effectiveness, monthly: total(fixed) + justice.adjustable, reference: justice.reference, serviceLines: justice.lines, justice }];
      }
    }
    const executed = Math.min(service,ceiling);
    const monthly = total(fixed) + service + (id==='hacienda' ? interest : 0);
    return [id,{ fixed, funding, service, discretionary, executed, effectiveness, monthly, reference: services*.73 }];
  }));
}

export function territorialBudgetLines(plans: ReturnType<typeof ministryPlans>): TerritorialBudgetLines {
  return Object.fromEntries(territorialServiceIds.flatMap(service => {
    const { ministry, area } = territorialServices[service];
    const plan = plans[ministry];
    const line = plan?.serviceLines?.find(row => row.id === area);
    return line ? [[service, line]] : [];
  }));
}

/**
 * Additional purchases at today's prices, capacity and regional needs, for each
 * remaining monthly close. No future cash or execution is guaranteed. Ordinary
 * expenditure (including redistributions) is already in the portfolio plan.
 */
export function territorialExtraForecast(s: GameState, months: number, plans = ministryPlans(s),
  geography?: TransportGeography): Amounts {
  const result: Amounts = {};
  const orders = s.territorialManagement?.reinforcements ?? [];
  if (months <= 0 || !orders.some(order => order.mode === 'adicional')) return result;
  const lines = territorialBudgetLines(plans);
  const first = s.currentDate.slice(0, 7) + '-01';
  const services = new Set(orders.filter(order => order.mode === 'adicional').map(order => order.service));
  for (let month = 1; month <= months; month++) {
    const date = addMonths(first, month);
    for (const service of services) {
      const line = lines[service];
      if (!line || !orders.some(order => order.service === service && order.mode === 'adicional'
        && order.startsOn <= date && (!order.expiresOn || date < order.expiresOn))) continue;
      const amount = sum(territorialBudget(s, service, line, date, geography).map(row => row.extra));
      if (amount > 0) increment(result, territorialServices[service].ministry, amount);
    }
  }
  return result;
}

export function spendingSchedule(s: GameState, geography?: TransportGeography) {
  const plans = ministryPlans(s, undefined, s.currentDate);
  const lines: Posting[] = [];
  const planned: Amounts = {};
  const territorialLines = territorialBudgetLines(plans);
  const distribution: Partial<Record<TerritorialService, RegionalBudget[]>> = {};
  const regions = Object.values(s.territorialEconomy!.regions);
  const salary = presidentialSalaryBills(s, s.currentDate);
  for (const { id: ministry } of MINISTRIES) {
    const plan = plans[ministry];
    planned[ministry] = plan.monthly;
    for (const [item, amount] of Object.entries(plan.fixed)) {
      if (item === PRESIDENTIAL_SALARY) lines.push(...salary);
      else lines.push({ ministry, item, amount, kind: 'gasto' });
    }
    const allocations = plan.serviceLines;
    if (allocations) {
      for (const line of allocations) {
        const service = `${ministry}/${line.id}`;
        if (isTerritorialService(service)) {
          const rows = territorialBudget(s, service, line, s.currentDate, geography);
          if (rows.length) {
            distribution[service] = rows;
            planned[ministry] += sum(rows.map(row => row.order?.mode === 'adicional' ? row.requested : 0));
            lines.push(...territorialPostings(service, line.item, rows));
            continue;
          }
        }
        lines.push({ ministry, item: line.item, amount: line.executable, kind: 'gasto' });
      }
      continue;
    }
    const item = namedServices[ministry] ?? 'Servicios';
    const amount = plan.executed;
    if (ministry === 'sanidad' || ministry === 'educacion') {
      const weights = regions.map(({population:p})=> ministry==='sanidad' ? p.adults+p.children+2*p.seniors : p.children + .1*p.adults);
      const base = sum(weights);
      regions.forEach((r,i)=>lines.push({ ministry, item, amount: amount*weights[i]/base, kind:'gasto', region:r.id }));
    } else lines.push({ ministry, item, amount, kind:'gasto' });
  }
  return { lines, planned, plans, territorialLines, distribution };
}

export function setFunding(s: GameState,id: MinistryId,value: number) {
  const f = s.finance;
  if (!f || !canTakeDirectExecutiveDecision(s) || id === 'transporte' && s.playerNationId === '724'
    || id === 'interior' && interiorProfile(s.playerNationId) || id === 'justicia' && justiceProfile(s.playerNationId) || id === 'exteriores' && s.exterior
    || id === 'economia' && s.enterprises
    || !MINISTRIES.some(m=>m.id===id) || !Number.isInteger(value)
    || value<60 || value>150 || value===(f.funding[id]??100)) return s;
  const reference = { kind: 'treasury-spending', id } as const;
  const decision = budgetChange(s, reference, f.funding[id] ?? 100);
  const change = value - decision.baseline;
  const ministry = getMinistryById(id).name;
  const next = { ...s, finance: { ...f, funding: { ...f.funding, [id]: value } } };
  return financeNews(next, 'Financiación de ' + ministry,
    'La financiación prevista pasa del ' + decision.baseline + ' al ' + value + ' % de la dotación de referencia. El gasto dependerá de los pagos, el personal y los suministros.',
    change / 25, id, undefined, 0, {
      budget: { change: decision, name: ministry, level: value, relevant: !!change },
      editorial: {
        headline: `El Gobierno ${change > 0 ? 'amplía' : 'recorta'} la asignación de ${ministry}`,
        lead: `La financiación prevista pasa del ${decision.baseline} al ${value} % de la dotación de referencia. El gasto efectivo dependerá de los pagos, el personal y los suministros.`,
        context: [reference], protagonistId: null,
      },
    });
}
