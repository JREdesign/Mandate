import { characterFactory } from '../characters';
import { count, employment } from '../economy/labor';
import type { ActivityState } from '../economy/types';
import type { GameState } from '../types';
import { activityFigures, emptyHistory, openingBalance, openingFiscal, recordBusiness, seedBalance } from './accounts';
import { ENTERPRISE_PROFILES } from './profile';
import { businessTerritory, companyDirectorTitle, companyFigures, companyPost } from './queries';
import { initialPublicShare, isAdministration } from './rules';
import type { BusinessCell, Company, EnterpriseState } from './types';

export function emptyCell(id: string): BusinessCell {
  return { firms: 0, publicShare: initialPublicShare(id), balance: openingBalance(), publicLiquidity: 0, growthMonths: 0, births: 0, closures: 0 };
}

function initialCell(id: string, row: ActivityState, prices: number, share: number): BusinessCell {
  const cell = emptyCell(id);
  const balance = seedBalance(activityFigures(row, id, prices, 1 - share), prices);
  // Employers per branch are synthetic. Administration is a public service, outside the count of businesses.
  const meanStaff = (id === 'minorista' || id === 'alojamiento') ? 5 : row.workersPerUnit > 13_000 ? 7 : 19;
  const firms = isAdministration(id) ? 0 : Math.max(1, Math.round(count(employment(row)) * (1 - share) / meanStaff));
  return { ...cell, firms, balance, publicLiquidity: balance.cash * cell.publicShare };
}

export function makeCompanyDirector(make: ReturnType<typeof characterFactory>, company: Company, id = 'direccion-' + company.id) {
  const person = make(id, 'personalidad', company.id, companyDirectorTitle(company), 24, 0, '#9b6bd3');
  return { ...person, postId: companyPost(company.id), role: (person.gender === 'f' ? 'Directora general de ' : 'Director general de ') + company.name,
    publicProfile: { categories: ['directores-generales' as const], interests: ['empresas' as const, 'empleo' as const] } };
}

export function initializeEnterprises(state: GameState): GameState {
  const profile = ENTERPRISE_PROFILES[state.playerNationId];
  const economy = state.territorialEconomy;
  if (state.enterprises || !profile || !economy) return state;
  const companies: Record<string, Company> = Object.fromEntries(profile.map(item => [item.id, {
    ...item, shares: Object.fromEntries(Object.entries(item.shares).filter(([id]) => economy.regions[id]?.activities[item.activityId])),
    origin: 'referencia', status: 'activa', direction: 'rentabilidad', balance: openingBalance(),
    badMonths: 0, recoveryMonths: 0, history: emptyHistory(),
    events: [{ date: state.currentDate, label: 'Empresa destacada al inicio de la simulación' }],
  } satisfies Company]));
  const shares: Record<string, Record<string, number>> = {};
  let civic = state.civic;
  const make = characterFactory(civic.seed, new Set(civic.contacts.map(person => person.name)), state.playerNationId);
  for (const company of Object.values(companies)) {
    for (const [regionId, share] of Object.entries(company.shares)) {
      const row = shares[regionId] ??= {};
      row[company.activityId] = (row[company.activityId]??0)+share;
    }
    const figures = companyFigures(state, company);
    company.balance = seedBalance(figures, economy.priceIndex);
    company.history = recordBusiness(company.history, { ...figures, ...company.balance, date: state.currentDate, firms: 1,
      births: 0, closures: 0, publicEmployment: figures.employment * company.publicShare, fiscal: openingFiscal() }, true);
    if (!civic.contacts.some(person => person.id === 'direccion-' + company.id)) {
      civic = { ...civic, contacts: [...civic.contacts, makeCompanyDirector(make, company)] };
    }
  }
  const cells = Object.fromEntries(Object.entries(economy.regions).map(([regionId, region]) => [regionId,
    Object.fromEntries(Object.entries(region.activities).map(([id, row]) => [id, initialCell(id, row, economy.priceIndex, shares[regionId]?.[id] ?? 0)])),
  ]));
  const enterprises: EnterpriseState = { version: 1, nationId: state.playerNationId, closedOn: state.currentDate, cells, companies,
    measures: [], credits: [], directions: {}, unionSignals: {}, nextMeasure: 1, investment: {}, fiscal: openingFiscal(), history: emptyHistory() };
  const next = { ...state, civic, enterprises };
  enterprises.history = recordBusiness(enterprises.history, { ...businessTerritory(next), date: state.currentDate, fiscal: openingFiscal() }, true);
  return next;
}
