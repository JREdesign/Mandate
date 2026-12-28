import { latestEconomy, perCapita, unemploymentRate } from '../economy/accounts';
import { SPAIN as FINANCE_SPAIN } from '../finance/spain';
import { clamp } from '../policies';
import { randomDraw } from '../random';
import type { GameState, PoliticalContact } from '../types';

export const ECONOMIC_POSITIONS = ['Muy baja', 'Baja', 'Media', 'Alta', 'Muy alta'] as const;
export const ECONOMIC_POSITION_THRESHOLDS = [25_000, 100_000, 500_000, 2_000_000] as const;
export const PLAYER_OPENING_USD = 100_000;

const SPAIN = {
  positions: ECONOMIC_POSITION_THRESHOLDS,
  profiles: {
    trabajo: { wealth: [5_000, 120_000], wageBand: 0, incomeScale: 1 },
    profesional: { wealth: [40_000, 400_000], wageBand: 1, incomeScale: 1 },
    institucional: { wealth: [50_000, 500_000], wageBand: 1, incomeScale: 1.15 },
    responsabilidad: { wealth: [150_000, 1_500_000], wageBand: 2, incomeScale: 1.65 },
    empresario: { wealth: [100_000, 5_000_000], wageBand: 2, incomeScale: 2.4 },
    granEmpresario: { wealth: [1_000_000, 30_000_000], wageBand: 2, incomeScale: 6 },
  },
} as const;

type Profile = keyof typeof SPAIN.profiles;
interface EstateCountryProfile {
  positions: readonly [number, number, number, number];
  profiles: Record<Profile, { wealth: readonly [number, number]; wageBand: 0 | 1 | 2; incomeScale: number }>;
}
const countryProfiles: Readonly<Record<string, EstateCountryProfile>> = { '724': SPAIN };
const profileFor = (id: string) => countryProfiles[id] ?? SPAIN;

export function economicPositionFor(nationId: string, netUSD: number) {
  const index = profileFor(nationId).positions.filter(threshold => netUSD >= threshold).length;
  return ECONOMIC_POSITIONS[index];
}

export function economicPositionExampleUSD(nationId: string, index: number) {
  const limits = profileFor(nationId).positions;
  const lower = limits[index - 1] ?? 0;
  return Math.round((lower + (limits[index] ?? lower * 2)) / 2);
}

function economicProfile(person: PoliticalContact): Profile {
  const profession = (person.profession ?? person.role).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const categories = person.publicProfile?.categories ?? [];
  if (categories.includes('multimillonarios') && /fundacion|empresari/.test(profession)) return 'granEmpresario';
  if (/empresari[oa]|fundador|fundadora|fundacion de un grupo/.test(profession)) return 'empresario';
  if (person.kind === 'ministro' || person.formerMinister || person.foreignOffice || categories.includes('directores-generales')
    || /direccion general|presidencia del tribunal|jefatura del estado|catedra|futbol profesional|figura del tenis/.test(profession)) return 'responsabilidad';
  if (person.kind === 'director' || person.previousPost?.kind === 'director' || person.kind === 'parlamentario'
    || /jue[cz]|magistr|fiscal|policia|institucional|militar|funcionari/.test(profession))
    return 'institucional';
  if (person.kind === 'asesor' || person.formerAdvisor || /medic|ingenier|profesor|escrit|composicion|cinematograf|abogad/.test(profession)) return 'profesional';
  return 'trabajo';
}

function nationalContext(state: GameState, person: PoliticalContact) {
  const nationId = person.nationId ?? state.playerNationId;
  const country = state.nations[nationId] ?? state.nations[state.playerNationId];
  const economy = state.territorialEconomy;
  const initial = economy?.history.initial.national;
  const reference = initial ? perCapita(initial.realGdp, initial.population) : 35_000;
  const ratio = country && reference > 0 ? perCapita(country.gdp, country.population) / reference : 1;
  return { national: country, nationId, scale: clamp(ratio ** .45, .35, 2.5), economy: nationId === economy?.nationId ? economy : undefined };
}

export function openingPersonalBalanceUSD(state: GameState, person: PoliticalContact) {
  const { nationId, scale } = nationalContext(state, person);
  const data = profileFor(nationId).profiles[economicProfile(person)];
  const draw = (label: string) => randomDraw(state.civic.seed, `${state.scenarioId}/patrimonio/${person.id}/${label}`, 10_001) / 10_000;
  const exposure = clamp((person.age - 23) / 48, 0, 1);
  const [low, high] = data.wealth;
  const cohort = low + (high - low) * draw('ahorro') ** 2.2 * (.4 + .6 * exposure);
  // Some unusually wealthy or struggling profiles cross the indicative bands.
  const exception = draw('variación');
  const variation = exception < .08 ? .2 + exception * 5 : exception > .93 ? 1 + (exception - .93) * 11 : 1;
  const youth = person.age < 18 ? .12 + person.age / 150 : 1;
  return Math.round(cohort * variation * youth * scale);
}

/** Part of the existing aggregate represents unitemized assets, not spending money. */
export function openingIlliquidUSD(person: PoliticalContact, balance: number) {
  const liquidShare: Record<Profile, number> = {
    trabajo: .38, profesional: .34, institucional: .31, responsabilidad: .28, empresario: .20, granEmpresario: .14,
  };
  return Math.round(balance * (1 - liquidShare[economicProfile(person)]));
}

export function annualEconomicContext(state: GameState) {
  const economy = state.territorialEconomy;
  const series = economy?.history.annual;
  const after = series?.at(-1)?.date === state.currentDate ? series.at(-1)?.national : undefined;
  const before = series?.at(-2)?.national ?? economy?.history.initial.national;
  const n = state.nations[state.playerNationId];
  const price = (figures: NonNullable<typeof before>) => figures.nominalGdp / Math.max(.001, figures.realGdp);
  const inflation = after && before ? price(after) / price(before) - 1 : (n?.inflation ?? 0) / 100;
  const realGrowth = after && before && before.realGdp > 0 ? after.realGdp / before.realGdp - 1 : (n?.gdpGrowth ?? 0) / 100;
  return { inflation, realGrowth };
}

/** Net annual household saving. No separate salary, inventory or balance sheet is created for NPCs. */
export function annualPersonalSavingUSD(state: GameState, person: PoliticalContact, balance: number, realGrowth: number) {
  if (person.deceased || person.age < 18 || person.custodyCaseId) return 0;
  const { national, scale, economy, nationId } = nationalContext(state, person);
  const profile = profileFor(nationId).profiles[economicProfile(person)];
  const closed = economy && latestEconomy(economy).national;
  const unemployment = closed ? unemploymentRate(closed) / 100 : .08;
  const growth = economy ? realGrowth : (national?.gdpGrowth ?? 0) / 100;
  const index = economy ? economy.priceIndex : scale;
  const volatility = randomDraw(state.civic.seed, `ahorro/${state.currentDate}/${person.id}`, 1001) / 1000;
  const retired = !!person.retiredOn || person.age >= 67;
  const estimatedIncome = 12 * FINANCE_SPAIN.wages[profile.wageBand] * profile.incomeScale * index * (retired ? .55 : 1);
  const position = economicPositionFor(nationId, balance);
  const propensity = .05 + .15 * clamp(.72 * volatility + .28 * ECONOMIC_POSITIONS.indexOf(position) / 4, 0, 1);
  const stress = Math.max(0, -growth) * 3 + Math.max(0, unemployment - .10) * .85;
  return Math.round(estimatedIncome * (propensity - stress * (1.15 - .5 * volatility)));
}
