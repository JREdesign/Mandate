import { addMonths, daysBetween } from '../calendar';
import { currentGovernment, governmentTermEnd } from '../constitution/rules';
import { startPersonalFinances } from '../personalFinances';
import { clamp } from '../policies';
import type { GameState } from '../types';
import { MOBILE_RESIDUAL_SHARE, PROPERTY_CATEGORIES, propertyType } from './catalog';
import { annualEconomicContext, annualPersonalSavingUSD } from './economics';
import { marketQuarter, revisePropertyMarket } from './offers';
import type { PersonalProperty } from './types';

function revalue(property: PersonalProperty, date: string, annual: ReturnType<typeof annualEconomicContext>): PersonalProperty {
  const yearStart = addMonths(date, -12);
  const from = property.acquiredOn > yearStart ? property.acquiredOn : yearStart;
  const fractionOfYear = daysBetween(from, date) / daysBetween(yearStart, date);
  if (fractionOfYear <= 0) return property;
  const category = propertyType(property.typeId).category;
  const realEstate = category === 'inmuebles';
  const rate = realEstate ? clamp(.60 * annual.inflation + .40 * annual.realGrowth, -.15, .15)
    : -PROPERTY_CATEGORIES[category].depreciation;
  const residualUSD = realEstate ? undefined : Math.round(property.acquisitionPriceUSD * MOBILE_RESIDUAL_SHARE);
  const valueUSD = Math.min(Number.MAX_SAFE_INTEGER, Math.max(residualUSD ?? 0, Math.round(property.valueUSD * (1 + rate * fractionOfYear))));
  return { ...property, valueUSD,
    lastValuation: { date, previousUSD: property.valueUSD, rate, fractionOfYear,
      ...(realEstate ? annual : { residualUSD }) } };
}

export function closePersonalEstateYear(state: GameState): GameState {
  const date = state.currentDate;
  if (!date.endsWith('-01-01') || (state.personalFinances?.lastAnnualClose ?? '') >= date
    || date <= (state.territorialEconomy?.history.initial.date ?? date)) return state;
  const next = startPersonalFinances(state);
  const finances = next.personalFinances!;
  const balancesUSD = { ...finances.balancesUSD };
  const illiquidUSD = { ...finances.illiquidUSD };
  const annual = annualEconomicContext(next);
  const listedAssets = new Map<string, number>();
  for (const property of finances.properties) listedAssets.set(property.ownerId, (listedAssets.get(property.ownerId) ?? 0) + property.valueUSD);
  const yearStart = addMonths(date, -12);
  const incumbent = currentGovernment(next);
  const expiry = governmentTermEnd(next);
  const presidency = new Set(next.constitution.governmentTerms
    .filter(term => term.since < date && (term.endedOn ?? (term === incumbent ? expiry : null) ?? date) > yearStart)
    .map(term => term.personId));
  for (const person of next.civic.contacts) {
    if (person.id === next.constitution.playerPersonId || presidency.has(person.id)) continue;
    const balance = balancesUSD[person.id];
    const change = annualPersonalSavingUSD(next, person, balance + (listedAssets.get(person.id) ?? 0), annual.realGrowth);
    balancesUSD[person.id] = clamp(balance + change, 0, Number.MAX_SAFE_INTEGER);
    if (Object.hasOwn(illiquidUSD, person.id)) illiquidUSD[person.id] = Math.min(illiquidUSD[person.id], balancesUSD[person.id]);
  }
  const properties = finances.properties.map(property => revalue(property, date, annual));
  return { ...next, personalFinances: { ...finances, properties, balancesUSD, ...(finances.illiquidUSD && { illiquidUSD }), lastAnnualClose: date } };
}

export function closePersonalEstatePeriod(state: GameState): GameState {
  if (marketQuarter(state.currentDate) !== state.currentDate || !state.personalFinances) return state;
  const next = closePersonalEstateYear(state);
  const finances = next.personalFinances!;
  const market = revisePropertyMarket(next);
  return market === finances.market ? next : { ...next, personalFinances: { ...finances, market } };
}
