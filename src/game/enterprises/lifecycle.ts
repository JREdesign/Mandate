import { addMonths } from '../calendar';
import { randomDraw } from '../random';
import { capacityForCompanies, remainingShare } from './shares';
import { canActPublicly } from '../constitution/rules';
import { characterFactory } from '../characters';
import { generateCompanyName } from '../naming/companies';
import { nameRegistry } from '../naming/validation';
import { organizationsFor } from '../organizations';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { realValueAdded } from '../economy/production';
import { count, employment } from '../economy/labor';
import { clamp } from '../policies';
import type { GameState } from '../types';
import { emptyHistory, openingBalance } from './accounts';
import { makeCompanyDirector } from './initialize';
import { businessSeat, ENTERPRISE_PROFILES } from './profile';
import { announceCompanyChange } from './publicity';
import { companyDirector, companyFigures, underPublicControl } from './queries';
import { BUSINESS_RULES as RULES, isAdministration, isStrategicActivity, privateFramework } from './rules';
import type { BusinessStatus, Company } from './types';

export function updateCompanyStatus(state: GameState, company: Company) {
  if (company.status === 'cerrada') return;
  const figures = companyFigures(state, company);
  company.fundingFailures=company.balance.uncovered ? (company.fundingFailures??0)+1 : 0;
  const weakened = !!company.balance.uncovered || figures.employment < (company.origin === 'referencia' ? 100 : RULES.emergence.minimumEmployment / 2)
    || !figures.capacity || (company.balance.profit < 0 && company.balance.cash < .018 * figures.annualSales)
    || company.balance.debt > (company.balance.assets + company.balance.cash) * 1.15;
  company.badMonths = weakened ? company.badMonths + 1 : Math.max(0, company.badMonths - 2);
  company.recoveryMonths = weakened ? 0 : company.recoveryMonths + 1;
  let status: BusinessStatus = company.status;
  if (company.badMonths >= RULES.downturn.closure && (company.fundingFailures>=RULES.downturn.difficulties || company.balance.debt > company.balance.assets * 1.2 || !figures.capacity)) status = 'cerrada';
  else if (company.badMonths >= RULES.downturn.demotion) status = 'agregada';
  else if (company.status === 'activa' && company.badMonths >= RULES.downturn.difficulties) status = 'en dificultades';
  else if (company.recoveryMonths >= RULES.downturn.recovery && (company.status !== 'agregada' ||
    (figures.employment >= RULES.emergence.minimumEmployment && figures.valuation >= RULES.emergence.minimumAssets))) status = 'activa';
  if (company.status === status) return;
  company.status = status;
  const labels = { activa: 'Recupera su relevancia sectorial', 'en dificultades': 'Entra en dificultades', agregada: 'Pierde relevancia y sigue operando', cerrada: 'Cierra su actividad' };
  company.events = [...company.events, { date: state.currentDate, label: labels[status] }];
  return labels[status];
}

export function returnCompanyBalance(state: GameState, company: Company) {
  const enterprises = state.enterprises!;
  const regions = Object.entries(company.shares).filter(([id]) => enterprises.cells[id]?.[company.activityId]);
  const sum = regions.reduce((total, [, share]) => total + share, 0);
  for (const [regionId, share] of regions) {
    const cell = enterprises.cells[regionId][company.activityId];
    const portion = share / sum;
    for (const key of ['assets','cash','debt','profit','revenue','investment'] as const) cell.balance[key] += company.balance[key] * portion;
    cell.publicLiquidity += company.balance.cash * portion * company.publicShare;
    const total = remainingShare(enterprises,regionId,company.activityId,company);
    cell.publicShare += (company.publicShare-cell.publicShare)*share/Math.max(share,total);
    cell.closures += regionId === company.headquarters.regionId ? 1 : 0;
  }
  company.shares = {};
  company.balance = openingBalance();
  const director = companyDirector(state, company);
  if (!director) return state;
  return { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === director.id
    ? { ...person, postId: null, role: 'Antigua dirección general de ' + company.name } : person) } };
}

export function reservedNames(state:GameState) {
  const enterprises = state.enterprises!;
  const reserved = nameRegistry([
    ...Object.values(enterprises.companies).flatMap(company => [company.name, company.legalName ?? company.name]),
    ...(ENTERPRISE_PROFILES[enterprises.nationId] ?? []).map(company => company.name),
    ...state.civic.contacts.map(person => person.name),
    ...organizationsFor(state.civic).map(group => group.name),
    ...state.politics.parties.flatMap(party => [party.name, party.acronym, party.leaderName]),
  ]);
  return reserved;
}

export function promoteBusinesses(state: GameState) {
  const economy = state.territorialEconomy!;
  const enterprises = state.enterprises!;
  if(Object.values(enterprises.companies).some(c=>c.status!=='cerrada' && !c.establishment && c.origin==='simulacion' &&
    c.events[0] && addMonths(c.events[0].date,RULES.promotionInterval)>state.currentDate)) return state;
  const {values:national,admits,freeShare} = capacityForCompanies(state);
  // Near saturation an ordinary firm can keep growing in the regional aggregate.
  // Don't fill every newly available place on the very first eligible review.
  const reviewChance=Math.min(1,freeShare*RULES.promotionInterval);
  if(randomDraw(state.civic.seed,'promoción/'+state.currentDate,10000)>=reviewChance*10000) return state;
  const opportunities: { activityId: string; regionId: string; share: number; score: number }[] = [];
  for (const region of Object.values(economy.regions)) {
    for (const [id, cell] of Object.entries(enterprises.cells[region.id])) {
      const row = region.activities[id];
      if (!row || cell.growthMonths < RULES.emergence.months || !admits(id) || !cell.firms || isAdministration(id)) continue;
      if (!privateFramework(state, id).lawful && cell.publicShare <= .5) continue;
      const residual = remainingShare(enterprises,region.id,id);
      const share = residual*clamp(.09 + cell.growthMonths * .007 + (cell.publicShare > .5 ? .045 : 0), .12, .29);
      const shareOfMarket = realValueAdded(row) * share / Math.max(.001, national[id]);
      const jobs = count(employment(row)) * share;
      const returnRate = cell.balance.profit * 12 / Math.max(.001, cell.balance.assets);
      const funding = cell.balance.cash * share;
      const sector = ACTIVITY_BY_ID[id].sector;
      const specialist = sector === 'tecnologia' || isStrategicActivity(id);
      if (jobs < RULES.emergence.minimumEmployment * (specialist ? .45 : sector === 'servicios' ? 2 : 1)
        || shareOfMarket < RULES.emergence.minimumNationalShare * (specialist ? 1 : 2)
        || funding < Math.max(.004, cell.balance.assets * share * .035)
        || cell.balance.assets * share < RULES.emergence.minimumAssets * (specialist ? .55 : 1) || returnRate < .048
        || cell.balance.investment <= Math.max(.00002, cell.balance.assets * .00012)) continue;
      opportunities.push({ activityId: id, regionId: region.id, share,
        score: shareOfMarket * 120 + Math.log10(jobs) + returnRate * 12 + cell.growthMonths * .08 + (isStrategicActivity(id) ? .45 : 0) });
    }
  }
  const strongest = opportunities.sort((a, b) => b.score - a.score).find(item => businessSeat(state.playerNationId, item.regionId));
  if (!strongest) return state;
  const { activityId, regionId, share } = strongest;
  const headquarters = businessSeat(state.playerNationId, regionId)!;
  const cell = enterprises.cells[regionId][activityId];
  const baseId = 'empresa-' + activityId + '-' + regionId.toLowerCase();
  let id = baseId;
  let number = 1;
  while (Object.hasOwn(enterprises.companies, id)) id = baseId + '-' + ++number;
  const reserved = reservedNames(state);
  const identity = generateCompanyName({ id, seed: state.civic.seed, originId: enterprises.nationId, activityId,
    locality: headquarters.locality, stateControlled: underPublicControl(cell) }, reserved);
  if (!identity) return state;
  const fraction = share/remainingShare(enterprises,regionId,activityId);
  const balance = openingBalance();
  for (const key of ['assets','cash','debt','profit','revenue','investment'] as const) {
    balance[key] = cell.balance[key]*fraction;
    cell.balance[key] -= balance[key];
  }
  cell.publicLiquidity *= 1 - fraction;
  cell.growthMonths = 0;
  cell.firms = Math.max(0, cell.firms - 1);
  if (cell.selfEmployed !== undefined) cell.selfEmployed = Math.min(cell.selfEmployed, cell.firms);
  const company: Company = { id, name: identity.name, mark: identity.mark, originNationId: identity.originId,
    legalName: identity.legalName, headquarters, activityId, shares: { [regionId]: share }, facilityIds: [], sources: [],
    origin: 'simulacion', publicShare: cell.publicShare, status: 'activa', direction: 'rentabilidad', balance, badMonths: 0, recoveryMonths: 0,
    history: emptyHistory(), events: [{ date: state.currentDate, label: 'Empieza a destacar en su sector' }] };
  enterprises.companies[id] = company;
  const make = characterFactory(state.civic.seed, new Set([...state.civic.contacts.map(person => person.name), company.name]), state.playerNationId);
  const director = makeCompanyDirector(make, company);
  const next = { ...state, civic: { ...state.civic, contacts: [...state.civic.contacts, director] } };
  return announceCompanyChange(next, company, company.name + ' empieza a destacar en su sector',
    'La empresa se consolida tras varios cierres de crecimiento, con financiación y empleo suficientes para ganar relevancia en su actividad.', true, undefined,
    { lead: 'La empresa gana peso en su rama tras varios meses de crecimiento y consolidación del empleo.', protagonistId: null });
}

export function replenishPrivateDirectors(state: GameState) {
  let civic = state.civic;
  let make: ReturnType<typeof characterFactory> | undefined;
  for (const company of Object.values(state.enterprises!.companies)) {
    if (company.status === 'cerrada' || underPublicControl(company) || companyDirector({ ...state, civic }, company)) continue;
    make ??= characterFactory(civic.seed, new Set(civic.contacts.map(person => person.name)), state.playerNationId);
    const director = makeCompanyDirector(make, company, 'relevo-empresa-' + civic.nextPersonNumber);
    civic = { ...civic, nextPersonNumber: civic.nextPersonNumber + 1, contacts: [...civic.contacts, director] };
    company.events = [...company.events, { date: state.currentDate, label: director.name + ' asume la dirección general' }];
  }
  return civic === state.civic ? state : { ...state, civic };
}

export function developSectorUnions(state: GameState, comparison: GameState) {
  const economy = state.territorialEconomy!;
  const enterprises = state.enterprises!;
  const observed: Record<string, { workers: number; previous: number; unfilled: number }> = {};
  for (const [regionId, region] of Object.entries(economy.regions)) {
    for (const [id, row] of Object.entries(region.activities)) {
      const figures = observed[id] ??= { workers: 0, previous: 0, unfilled: 0 };
      const workers = count(employment(row));
      figures.workers += workers;
      figures.unfilled += Math.max(0, count(row.jobs) - workers);
      const before = comparison.territorialEconomy?.regions[regionId]?.activities[id];
      figures.previous += before ? count(employment(before)) : workers;
    }
  }
  const lawful = canActPublicly(state.constitution.provisions, 'sindicato');
  const unions = { ...state.civic.sectorUnions };
  let contacts = state.civic.contacts;
  let organizations = state.civic.organizations;
  const membershipBehavior = state.constitution.provisions.sindical === 'garantizada' ? 1 : .55;
  let created = false;
  for (const [activityId, { workers, previous, unfilled }] of Object.entries(observed)) {
    const id = 'sindicato-sector-' + activityId;
    const pressure = 100 - state.civic.satisfaction.empleo + clamp(unfilled / Math.max(1, workers) * 20, 0, 16);
    const members = workers * clamp(.035 + pressure / 1000, .03, .14) * membershipBehavior / 1_000_000;
    if (unions[id]) {
      if (lawful) unions[id] = { ...unions[id], members, reach: clamp(18 + members * 900, 12, 72) };
      continue;
    }
    if (isAdministration(activityId)) continue;
    const qualifies = lawful && workers > RULES.union.employment && pressure >= RULES.union.discontent
      && (workers > previous * 1.0005 || unfilled > workers * .035 || pressure > 55);
    const months = enterprises.unionSignals[activityId] ?? 0;
    enterprises.unionSignals[activityId] = qualifies ? months + 1 : Math.max(0, months - 1);
    if (created || enterprises.unionSignals[activityId] < RULES.union.months) continue;
    const name = 'Sindicato de ' + ACTIVITY_BY_ID[activityId].name;
    unions[id] = { id, name, activityId, createdOn: state.currentDate, category: 'sindicato', kind: 'Sindicato sectorial', color: '#c97473',
      history: [{ date: state.currentDate, label: 'Constitución del sindicato sectorial' }],
      description: 'Organización constituida durante la campaña para defender el empleo y las condiciones de la actividad.',
      axis: -32, socialAxis: -14, members, reach: clamp(18 + members * 900, 12, 72), interests: { empleo: -.95, 'poder-adquisitivo': -.65, empresas: -.28 } };
    const make = characterFactory(state.civic.seed, new Set(contacts.map(person => person.name)), state.playerNationId);
    const representative = make('representante-' + id, 'social', id, 'Representación de ' + name, -32, -14, '#c97473');
    contacts = [...contacts, representative];
    organizations = { ...organizations, [id]: { mobilization: 'calma' } };
    created = true;
  }
  return { ...state, civic: { ...state.civic, sectorUnions: unions, contacts, organizations } };
}
