import { post } from '../finance/ledger';
import type { Posting } from '../finance/types';
import { commission, settleEntry } from './foreign';
import { expand } from './shares';
import { addMonths } from '../calendar';
import { economicConditions } from '../economy/economicServices';
import { ECONOMY_LAWS } from '../economy/portfolioCatalog';
import { count, employment } from '../economy/labor';
import { clamp, currentValue } from '../policies';
import { activityForSite, SITE_ACTIVITIES } from '../resources/technologies';
import { figureForInstalledActivity } from '../resources/workforce';
import type { GameState } from '../types';
import { activityFigures, addFigures, earn, emptyFigures, emptyHistory, openingFiscal, recordBusiness, retainInactiveBusinessHistory } from './accounts';
import { emptyCell } from './initialize';
import { activeMeasure, planBusinessMonth, settleBusinessInvestment } from './investment';
import { developSectorUnions, promoteBusinesses, replenishPrivateDirectors, returnCompanyBalance, updateCompanyStatus } from './lifecycle';
import { announceCompanyChange } from './publicity';
import { businessTerritory, companyDirector, companyFigures, companyPresence, underPublicControl } from './queries';
import { BUSINESS_RULES as RULES, complianceCost, DIRECTION_WEIGHTS, isAdministration, privateFramework } from './rules';
import { estimatedOwnAccount, evolveOwnAccount, OPENING_SELF_CONTRIBUTION } from './selfEmployment';
import type { BusinessCell, EnterpriseState } from './types';
import { closeEconomicPrograms } from './programs';
import { isEconomicProgram, policyForClose, standardCompanyTax } from './selectivePolicy';

export const RELIEF_LAW = ECONOMY_LAWS.relief;

type LocalTax = (region: string, activity: string) => { rate: number; programId?: string };

function businessCells(state: GameState, before: GameState, enterprises: EnterpriseState, wages: number, taxRate: number,
  localTax: LocalTax, taxation: Set<string>) {
  const economy = state.territorialEconomy!;
  const workers: Record<string,number> = {};
  const slices: Record<string, Record<string, number>> = {};
  const support = economicConditions(state);
  const overhead = complianceCost(state);
  const contribution = (currentValue(state.civic, ECONOMY_LAWS.contribution) - OPENING_SELF_CONTRIBUTION) / 100;
  const enterprise = currentValue(state.civic, ECONOMY_LAWS.entrepreneurship) - 2;
  for (const company of Object.values(enterprises.companies)) {
    if (company.status === 'cerrada' || company.establishment && !company.establishment.opened) continue;
    for (const [regionId, share] of Object.entries(company.shares)) {
      const row = slices[regionId] ??= {};
      row[company.activityId] = (row[company.activityId]??0)+share;
      const activity = economy.regions[regionId]?.activities[company.activityId];
      const key = regionId+'/'+company.activityId;
      if(activity) workers[key] = (workers[key]??0)+Math.floor(count(employment(activity))*share);
    }
  }
  const fiscal = enterprises.fiscal;
  for (const [regionId, region] of Object.entries(economy.regions)) {
    const cells = enterprises.cells[regionId] ??= {};
    for (const [id, row] of Object.entries(region.activities)) {
      const cell = cells[id] ??= emptyCell(id);
      const direction = enterprises.directions[regionId + '/' + id] ?? 'rentabilidad';
      const share = slices[regionId]?.[id] ?? 0;
      const figures = activityFigures(row, id, economy.priceIndex, 1 - share);
      figures.employment = count(employment(row))-(workers[regionId+'/'+id]??0);
      const own = estimatedOwnAccount(cell, id, figures.employment);
      const { rate: relief, programId } = localTax(regionId, id);
      const weights = DIRECTION_WEIGHTS[direction];
      const ownBurden = 1 + contribution * own / Math.max(1, figures.employment);
      const result = earn(cell.balance, figures, economy.priceIndex, wages * ownBurden, isAdministration(id) ? 0 : taxRate, relief, cell.balance.debt, {
        payroll: 1 + (weights.payroll - 1) * cell.publicShare,
        service: (1 + (weights.service - 1) * cell.publicShare) * (isAdministration(id) ? 1 : overhead),
      }, state.nations[state.playerNationId].stability);
      const delta = result.balance.cash - cell.balance.cash;
      cell.publicLiquidity = clamp(cell.publicLiquidity + delta * cell.publicShare, 0, result.balance.cash);
      cell.balance = result.balance;
      fiscal.tax += result.tax;
      fiscal.relief += result.relief;
      if (programId && result.taxable > 0) taxation.add(programId);
      const previous = before.territorialEconomy?.regions[regionId]?.activities[id];
      const growing = row.growth > .006 && result.balance.profit > 0 && figures.staffing > .70 && figures.availableInputs > .52;
      cell.growthMonths = growing ? cell.growthMonths + 1 : Math.max(0, cell.growthMonths - 1);
      const legal = privateFramework(state, id);
      const laborChange = previous ? figures.employment - count(employment(previous)) * (1 - share) : figures.employment;
      const entryCost = .00008;
      const setupFunds = Math.max(0, cell.balance.cash - cell.publicLiquidity - figures.annualSales * .025);
      const creditRoom = cell.balance.debt < cell.balance.assets * .7;
      const entry = .55 * support.service('autoempleo', regionId) + .45 * support.service('autonomos', regionId)
        + .20 * support.facility('centros-emprendimiento', regionId) + .19 * support.facility('centros-apoyo-autonomos', regionId);
      const retention = support.service('continuidad', regionId) + .22 * support.facility('viveros-empresas', regionId);
      const entrySupport = clamp(1 + .21 * (entry - 1) + enterprise * .14, .45, 1.65);
      const entrants = !isAdministration(id) && legal.lawful && growing && creditRoom && laborChange > 5
        ? Math.floor(Math.min(laborChange / 8, setupFunds / entryCost, (Math.max(1, cell.firms) * .025 * legal.confidence + 1) * entrySupport)) : 0;
      const distress = cell.balance.profit < 0 && (delta < 0 || cell.balance.debt > cell.balance.assets * .9);
      const canContinue = !result.balance.uncovered && cell.balance.cash >= figures.annualSales * .019 && cell.balance.debt < cell.balance.assets * .8;
      const protectedShare = own / Math.max(1, cell.firms);
      const protection = canContinue ? clamp((retention - 1) * .18 + (currentValue(state.civic, ECONOMY_LAWS.protection) - 2) * retention * .075, -.35, .50) : 0;
      const exiting = distress || laborChange < -25 ? Math.min(cell.firms, Math.max(1,
        Math.floor((cell.firms * .012 + Math.max(0, -laborChange) / 22) * (1 - protection * protectedShare)))) : 0;
      const hasNewPublicCapacity = cell.publicShare > .5 && !cell.firms && row.capacity > .002 && figures.employment > 4;
      cell.births = !isAdministration(id) && hasNewPublicCapacity ? 1 + entrants : entrants;
      cell.closures = exiting;
      cell.firms += cell.births - exiting;
      cell.selfEmployed = evolveOwnAccount(state, cell, own, figures.employment, { entry, retention }, canContinue);
      cell.balance.cash -= entrants * entryCost;
      cell.balance.assets += entrants * entryCost;
      if (distress) continue;
      const dividend = Math.min(cell.publicLiquidity, Math.max(0, cell.balance.profit) * cell.publicShare * .19);
      cell.balance.cash -= dividend;
      cell.publicLiquidity -= dividend;
      fiscal.dividends += dividend;
    }
    for (const [id, cell] of Object.entries(cells)) {
      if (region.activities[id]) continue;
      cell.growthMonths = 0;
      cell.closures = cell.firms;
      cell.firms = 0;
      cell.selfEmployed = 0;
      cell.births = 0;
      cell.balance.revenue = 0;
      cell.balance.profit = 0;
      cell.balance.investment = 0;
    }
  }
}

function startMeasures(state: GameState, enterprises: EnterpriseState) {
  let refunds = 0;
  for (const measure of enterprises.measures) {
    if (measure.cancelled || isEconomicProgram(measure)) continue;
    if (measure.expires && measure.expires < state.currentDate && measure.remaining > 0) {
      refunds += measure.remaining;
      measure.remaining = 0;
    }
    if (!activeMeasure(measure, state.currentDate) || measure.date >= state.currentDate) continue;
    const { target } = measure;
    const company = 'companyId' in target ? enterprises.companies[target.companyId] : undefined;
    const cell = 'regionId' in target ? enterprises.cells[target.regionId]?.[target.activityId] : undefined;
    if (measure.instrument !== 'subsidio' || measure.remaining <= 0 || company?.status === 'cerrada') continue;
    const balance = company?.balance ?? cell?.balance;
    if (!balance) continue;
    const payment = Math.min(measure.remaining, (measure.amount ?? 0) / Math.max(1, measure.months ?? 1));
    balance.cash += payment;
    if (cell) cell.publicLiquidity += payment * cell.publicShare;
    measure.remaining -= payment;
    measure.delivered = (measure.delivered ?? 0) + payment;
  }
  enterprises.fiscal.spending -= refunds;
}

function closeCompanyAccounts(state: GameState, enterprises: EnterpriseState, wages: number, taxRate: number,
  localTax: LocalTax, lines: Posting[], taxation: Set<string>) {
  const fiscal = enterprises.fiscal;
  const companyTax: Record<string, { tax: number; relief: number; dividends: number }> = {};
  const overhead = complianceCost(state);
  for (const company of Object.values(enterprises.companies)) {
    if (company.status === 'cerrada' || company.establishment && !company.establishment.opened) continue;
    const presence = companyPresence(state, company);
    const figures = presence.reduce(addFigures, emptyFigures(company.balance));
    const credits = enterprises.credits.filter(credit => credit.companyId === company.id && credit.balance > 0 && !credit.defaultedOn);
    const outstanding = credits.reduce((sum, credit) => sum + credit.balance, 0);
    const exposure = presence.map(row => ({ ...localTax(row.regionId, company.activityId), weight: row.valueAdded / Math.max(.0000001, figures.valueAdded) }));
    const relief = exposure.reduce((sum, part) => sum + part.rate * part.weight, 0);
    const weights = DIRECTION_WEIGHTS[underPublicControl(company) ? company.direction : 'rentabilidad'];
    const competence = companyDirector(state, company)?.competence ?? 50;
    const result = earn(company.balance, figures, state.territorialEconomy!.priceIndex, wages, taxRate, relief, Math.max(0, company.balance.debt - outstanding),
      { payroll: weights.payroll, service: overhead * weights.service * (1 + (55 - competence) * .0015) }, state.nations[state.playerNationId].stability);
    const reliefGranted = result.taxable * exposure.reduce((sum, part) => sum + clamp(part.rate, 0, taxRate) * part.weight, 0);
    if (result.taxable > 0) for (const part of exposure) if (part.programId && part.weight > 0) taxation.add(part.programId);
    const saved = Math.max(0, result.taxable * taxRate - result.tax);
    const { retainedTax: _relief, ...balance } = result.balance;
    company.balance = saved > 0 ? { ...balance, retainedTax: saved } : balance;
    for (const credit of credits) {
      if (credit.nextPayment > state.currentDate) continue;
      const interest = Math.min(company.balance.cash, credit.balance * RULES.loanRate / 12);
      const payment = Math.min(Math.max(0, company.balance.cash - interest) * .5, credit.balance / Math.max(1, credit.monthsLeft));
      company.balance.cash -= payment + interest;
      company.balance.debt = Math.max(0, company.balance.debt - payment);
      company.balance.profit -= interest;
      credit.balance = Math.max(0, credit.balance - payment);
      credit.monthsLeft = Math.max(1, credit.monthsLeft - 1);
      credit.nextPayment = addMonths(state.currentDate, 1);
      lines.push({ kind: 'recuperación', item: 'Préstamos públicos', amount: payment, ref: credit.id, entity: company.id },
        { kind: 'ingreso', item: 'Intereses cobrados', amount: interest, ref: credit.id, entity: company.id });
      fiscal.loanPrincipal += payment;
      fiscal.interest += interest;
    }
    const dividend = Math.min(Math.max(0, company.balance.cash - figures.annualSales * .045), Math.max(0, company.balance.profit) * weights.reserve * company.publicShare);
    company.balance.cash -= dividend;
    fiscal.tax += result.tax;
    fiscal.relief += reliefGranted;
    fiscal.dividends += dividend;
    companyTax[company.id] = { tax: result.tax, relief: reliefGranted, dividends: dividend };
  }
  return companyTax;
}

function cloneBooks(previous: EnterpriseState): EnterpriseState {
  return { ...previous, fiscal: { ...previous.fiscal }, unionSignals: { ...previous.unionSignals },
    cells: Object.fromEntries(Object.entries(previous.cells).map(([regionId, rows]) => [regionId,
      Object.fromEntries(Object.entries(rows).map(([id, cell]) => [id, { ...cell, balance: { ...cell.balance } } satisfies BusinessCell]))])),
    companies: Object.fromEntries(Object.entries(previous.companies).map(([id, company]) => [id, { ...company, establishment:company.establishment && {...company.establishment}, balance: { ...company.balance } }])),
    measures: previous.measures.map(measure => ({ ...measure })), credits: previous.credits.map(credit => ({ ...credit })) };
}

function businessTaxAccounts(state: GameState, before: GameState, enterprises: EnterpriseState, lines: Posting[]) {
  startMeasures(state, enterprises);
  const payroll = 1 + clamp((currentValue(state.civic, 'smi') - 1100) / 3600 + (currentValue(state.civic, 'cotizacion-patronal') - 30) / 155, -.18, .35);
  const taxRate = standardCompanyTax(state) / 100;
  const taxation = new Set<string>();
  const policy = policyForClose(state, state.currentDate);
  const localTax: LocalTax = (region, activity) => {
    const { program, points } = policy.fiscalRule(region, activity);
    return { rate: points / 100, programId: program?.id };
  };
  businessCells(state, before, enterprises, payroll, taxRate, localTax, taxation);
  return { companyTax: closeCompanyAccounts(state, enterprises, payroll, taxRate, localTax, lines, taxation), taxation };
}

/** Reprice today's activity under the active tax and relief schedules using disposable books. */
export function companyTaxProjection(state: GameState, draft?: import('./programTypes').EconomicProgram) {
  if (!state.territorialEconomy || !state.enterprises) return;
  const books = cloneBooks(state.enterprises);
  books.fiscal = openingFiscal();
  if (draft) books.measures = [...books.measures.filter(measure => measure.id !== draft.id), draft];
  const snapshot = { ...state, enterprises: books, currentDate: addMonths(state.currentDate.slice(0, 7) + '-01', 1) };
  businessTaxAccounts(snapshot, state, books, []);
  return books.fiscal.tax;
}

function accountForIndustrialWorks(state: GameState, before: GameState, enterprises: EnterpriseState) {
  const prior = new Map((before.construction?.projects ?? []).map(project => [project.id, project]));
  for (const project of state.construction?.projects ?? []) {
    if (project.ministry !== 'industria') continue;
    const previous = prior.get(project.id);
    const spent = Math.max(0, project.spent - (previous?.spent ?? 0));
    if (spent <= 0) continue;
    const activityId = activityForSite(project.site);
    const company = project.beneficiaryCompanyId ? enterprises.companies[project.beneficiaryCompanyId] : undefined;
    const regionId = project.regionId;
    const rows = enterprises.cells[regionId] ??= {};
    const cell = rows[activityId] ??= emptyCell(activityId);
    const books = company?.balance ?? cell.balance;
    books.assets += spent;
    books.investment += spent;
    if (!project.sponsorCompanyId) enterprises.fiscal.spending += spent;
    if (project.status !== 'finalizado' || previous?.status === 'finalizado') continue;
    if (company) {
      if (project.action === 'construir') company.facilityIds = [...new Set([...company.facilityIds, project.site.id])];
      if (project.action === 'desmantelar') company.facilityIds = company.facilityIds.filter(id => id !== project.site.id);
      company.events = [...company.events, { date: state.currentDate, label: 'Obra finalizada · ' + project.site.name }];
    }
    if (project.action === 'construir' || project.action === 'ampliar') {
      const current = state.territorialEconomy?.regions[regionId]?.activities[activityId]?.capacity ?? 0;
      const capacity = figureForInstalledActivity(project.site) * (project.action === 'ampliar' ? .3 : 1);
      expand(enterprises,regionId,activityId,current,capacity,company,1);
    }
  }
}

/** Close only after the territorial and physical accounts have settled the same date. */
export function closeBusinessMonth(state: GameState, before: GameState, plan: ReturnType<typeof planBusinessMonth>): GameState {
  const previous = state.enterprises;
  if (!previous || !state.territorialEconomy || previous.closedOn >= state.currentDate) return state;
  const enterprises = cloneBooks(previous);
  // A failed company leaves the residual pool. Keep the physical share of surviving owners intact.
  for(const [region,changes] of Object.entries(previous.investment)) for(const [activity,change] of Object.entries(changes)) {
    const total=before.territorialEconomy?.regions[region]?.activities[activity]?.capacity;
    if(!change.retired || !total || total<=change.retired) continue;
    for(const c of Object.values(enterprises.companies)) {
      if(c.status!=='cerrada' && c.activityId===activity && c.shares[region])
        c.shares={...c.shares,[region]:c.shares[region]*total/(total-change.retired)};
    }
  }
  state = commission({...state,enterprises});
  const lines: Posting[] = [];
  const { companyTax, taxation } = businessTaxAccounts(state, before, enterprises, lines);
  let next: GameState = { ...state, enterprises };
  const programPayments = settleBusinessInvestment(next, enterprises, plan);
  for (const regional of programPayments.values()) for (const amount of regional.values()) enterprises.fiscal.spending += amount;
  accountForIndustrialWorks(next, before, enterprises);
  next = {...settleEntry(next,before,plan.obstacles),enterprises};
  for (const company of Object.values(enterprises.companies)) {
    if(company.establishment && !company.establishment.opened) continue;
    const change = updateCompanyStatus(next, company);
    if (change) {
      const lead = {
        activa: 'La empresa mejora su situación tras varios meses de recuperación y recupera su relevancia en la actividad.',
        'en dificultades': company.balance.profit < 0
          ? 'La empresa registra pérdidas en el último balance y atraviesa un periodo de dificultades.'
          : 'La empresa atraviesa dificultades tras varios meses de debilidad en su actividad, empleo o financiación.',
        agregada: 'La empresa pierde peso dentro de su rama y mantiene la actividad.',
        cerrada: 'La empresa cesa su actividad. Sus activos y obligaciones pendientes siguen el proceso de cierre.',
      }[company.status];
      next = { ...announceCompanyChange(next, company, company.name + ' · ' + change,
        'La evolución de su empleo, actividad y financiación durante varios cierres ha cambiado su situación empresarial.', false, undefined,
        { headline: company.name + ' ' + change[0].toLocaleLowerCase('es') + change.slice(1), lead, protagonistId: null }), enterprises };
    }
    if (change && company.status === 'cerrada') {
      for (const credit of enterprises.credits.filter(entry => entry.companyId === company.id && entry.balance > 0 && !entry.defaultedOn)) {
        const recovery = Math.min(company.balance.cash, credit.balance);
        company.balance.cash -= recovery;
        company.balance.debt -= Math.min(company.balance.debt, credit.balance);
        credit.balance -= recovery;
        if (credit.balance > 0) credit.defaultedOn = state.currentDate;
        lines.push({ kind: 'recuperación', item: 'Préstamos públicos', amount: recovery, ref: credit.id, entity: company.id });
        enterprises.fiscal.loanPrincipal += recovery;
      }
      // Only a definitive failure retires productive capital, at the next production cut.
      if(!SITE_ACTIVITIES.has(company.activityId) && !company.facilityIds.length) {
        const impaired=company.fundingFailures ? .62 : .38;
        for(const [region,share] of Object.entries(company.shares)) {
          const capacity=state.territorialEconomy!.regions[region]?.activities[company.activityId]?.capacity??0;
          const investments=enterprises.investment[region]??={};
          const change=investments[company.activityId]??={capacity:0,productivity:0,demand:0,employment:0};
          change.retired=(change.retired??0)+capacity*share*impaired;
        }
        company.balance.assets*=1-impaired;
      }
      next = { ...returnCompanyBalance(next, company), enterprises };
    }
  }
  next = { ...replenishPrivateDirectors(promoteBusinesses(next)), enterprises };
  for (const company of Object.values(enterprises.companies)) {
    if(company.establishment && !company.establishment.opened) continue;
    if (company.status === 'cerrada' && (company.history.monthly.length || company.history.lastStatement)
        && company.events.at(-1)?.date !== state.currentDate) {
      company.history = retainInactiveBusinessHistory(company.history, state.currentDate);
      continue;
    }
    const figures = companyFigures(next, company);
    company.history = recordBusiness(company.history, { ...figures, date: state.currentDate, firms: company.status === 'cerrada' ? 0 : 1,
      publicEmployment: figures.employment * company.publicShare, births: company.history.monthly.length || company.history.lastStatement ? 0 : 1, closures: company.status === 'cerrada' ? 1 : 0,
      fiscal: { ...openingFiscal(), ...companyTax[company.id] } });
  }
  enterprises.history = recordBusiness(enterprises.history, { ...businessTerritory(next), date: state.currentDate, fiscal: enterprises.fiscal });
  enterprises.regionalHistory = Object.fromEntries(Object.keys(state.territorialEconomy!.regions).map(regionId => [
    regionId, recordBusiness(enterprises.regionalHistory?.[regionId] ?? emptyHistory(),
      { ...businessTerritory(next, { regionId }), date: state.currentDate, fiscal: openingFiscal() }),
  ]));
  const { tax, dividends, relief } = enterprises.fiscal;
  lines.push({ kind: 'ingreso', item: 'sociedades', amount: tax },
    { kind: 'ingreso', item: 'Dividendos', amount: dividends },
    { kind: 'exención', item: 'sociedades', amount: relief });
  for (const [i, m] of enterprises.measures.entries()) {
    const old = previous.measures[i];
    if (!old || isEconomicProgram(m) || old.remaining === m.remaining) continue;
    const meta = { item: m.instrument, ref: m.id, ministry: m.ministry, region: m.region,
      entity: 'companyId' in m.target ? m.target.companyId : undefined };
    const used = (m.delivered ?? 0) - (old.delivered ?? 0);
    lines.push({ ...meta, kind: 'ejecución', amount: used },
      { ...meta, kind: 'reintegro', amount: old.remaining - m.remaining - used, milestone: true });
  }
  next = closeEconomicPrograms(next, lines, programPayments, taxation);
  enterprises.fiscal = openingFiscal();
  enterprises.closedOn = state.currentDate;
  return developSectorUnions(post(next, lines), before);
}
