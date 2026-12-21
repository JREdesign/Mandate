import { parseIsoDate } from '../calendar';
import { latestEconomy } from '../economy/accounts';
import { clamp } from '../policies';
import { randomDraw } from '../random';
import { SPAIN_PROVINCIAL_CAPITALS } from '../spainCities';
import { isPort, transportNetwork } from '../transportInfrastructure';
import type { GameState } from '../types';
import { MARKET_REPLACEMENTS, PROPERTY_CATEGORIES, PROPERTY_CATEGORY_IDS, PROPERTY_TYPE_IDS, propertyType, type PropertyCategory } from './catalog';
import type { PropertyLocation, PropertyMarket, PropertyOffer } from './types';

const SPAIN = '724';
const SLOTS = PROPERTY_CATEGORY_IDS.flatMap(category =>
  Array.from({ length: PROPERTY_CATEGORIES[category].slots }, (_, index) => ({ id: category + '/' + index, category, index })));
type Slot = typeof SLOTS[number];
type Place = { location: PropertyLocation; weight?: number };

function locations(state: GameState) {
  const cities: Place[] = SPAIN_PROVINCIAL_CAPITALS.map(([, id, name, population, lon, lat]) => ({
    location: { id, name, lon, lat, nationId: SPAIN, kind: 'city' },
    weight: clamp(Math.log2(population / 40_000) / 6.5, 0, 1),
  }));
  const network = transportNetwork(state.construction?.transport);
  const terminals = (category: 'embarcaciones' | 'aeronaves'): Place[] => {
    const compatible = (category === 'aeronaves' ? network.filter(asset => asset.kind === 'aeropuerto')
      : network.filter(asset => asset.kind === 'puerto')).filter(asset => asset.status === 'operativa'
        && (state.regionControllers[asset.points[0]?.provinceId ?? ''] ?? state.regionControllers[asset.points[0]?.regionId ?? ''] ?? SPAIN) === SPAIN);
    if (compatible.length) return compatible.flatMap(({ id, name, points: [point] }) => point
      ? [{ location: { id, name, lon: point.lon, lat: point.lat, nationId: SPAIN, kind: 'terminal' } }] : []);
    // Historical atlas anchors still identify a suitable locality without adding operating capacity.
    const baseline = transportNetwork().find(asset => category === 'aeronaves' ? asset.kind === 'aeropuerto' : isPort(asset.kind));
    const point = baseline?.points[0];
    return point ? cities.filter(({ location }) => Math.hypot(location.lon - point.lon, location.lat - point.lat) < .20) : [];
  };
  return { inmuebles: cities, automoviles: cities, embarcaciones: terminals('embarcaciones'), aeronaves: terminals('aeronaves') };
}

function marketConditions(state: GameState, date: string) {
  const economy = state.territorialEconomy;
  if (!economy || date <= economy.history.initial.date) return 1;
  const initial = economy.history.initial.national;
  const recent = latestEconomy(economy).national;
  const output = recent.realGdp / Math.max(1, recent.population);
  const reference = initial.realGdp / Math.max(1, initial.population);
  return economy.priceIndex * clamp(reference > 0 ? (output / reference) ** .25 : 1, .6, 1.65);
}

function generateOffer(state: GameState, date: string, slot: Slot, places: Place[], economyFactor: number): PropertyOffer | undefined {
  const key = `${state.scenarioId}/propiedad/${date}/${slot.id}`;
  const draw = (label: string, max: number) => randomDraw(state.civic.seed, key + '/' + label, max);
  const types = PROPERTY_TYPE_IDS.filter(id => propertyType(id).category === slot.category);
  if (!types.length || !places.length) return;
  const rotation = date <= (state.territorialEconomy?.history.initial.date ?? date)
    ? 0 : randomDraw(state.civic.seed, `tipos/${date}/${slot.category}`, types.length);
  const typeId = types[slot.index < types.length ? (slot.index + rotation) % types.length : draw('tipo', types.length)];
  const type = propertyType(typeId);
  const { location, weight } = places[draw('ubicación', places.length)];
  const quality = type.quality[draw('calidad', type.quality.length)];
  const { year } = parseIsoDate(date);
  const age = type.age[0] + draw('antigüedad', type.age[1] - type.age[0] + 1);
  const newness = (type.age[1] - age) / Math.max(1, type.age[1] - type.age[0]);
  const areaM2 = type.area ? type.area[0] + draw('superficie', type.area[1] - type.area[0] + 1) : undefined;
  const areaWeight = areaM2 !== undefined && type.area ? (areaM2 - type.area[0]) / (type.area[1] - type.area[0]) : 0;
  const variation = draw('variación', 1001) / 1000;
  const rank = slot.category === 'inmuebles'
    ? .30 * quality / 2 + .25 * areaWeight + .20 * (weight ?? 0) + .10 * newness + .15 * variation
    : .35 * quality / 2 + .30 * newness + .35 * variation;
  const baseUSD = Math.round(type.price[0] + (type.price[1] - type.price[0]) * rank);
  const priceUSD = Math.min(Number.MAX_SAFE_INTEGER, Math.max(1, Math.round(baseUSD * economyFactor)));
  const descriptor = areaM2 !== undefined ? `${areaM2} m²` : String(year - age);
  return { id: 'bien/' + state.civic.seed + '/' + date + '/' + slot.id, typeId, slot: slot.id,
    name: `${type.name} · ${descriptor}`, location, quality, builtYear: year - age, ...(areaM2 !== undefined && { areaM2 }), priceUSD,
    pricing: { baseUSD, economyFactor, ...(slot.category === 'inmuebles' && { locationWeight: weight }) } };
}

export function marketQuarter(date: string) {
  const { year, month } = parseIsoDate(date);
  const first = 1 + 3 * Math.floor((month - 1) / 3);
  return `${year}-${String(first).padStart(2, '0')}-01`;
}

/** Used on campaign opening or migration, and by the quarterly close. Slots set the stock, not ownership. */
export function revisePropertyMarket(state: GameState, previous = state.personalFinances?.market): PropertyMarket {
  const date = marketQuarter(state.currentDate);
  if (previous && previous.revisedOn >= date) return previous;
  if (state.playerNationId !== SPAIN) return { revisedOn: date, offers: [] };
  const places = locations(state);
  const marketFactor = marketConditions(state, date);
  const draw = (id: string) => randomDraw(state.civic.seed, `mercado/${date}/${id}`, 1_000_003);
  const surviving = [...(previous?.offers ?? [])].sort((a, b) => draw(a.id) - draw(b.id) || a.id.localeCompare(b.id))
    .slice(MARKET_REPLACEMENTS);
  const bySlot = new Map(surviving.map(offer => [offer.slot, offer]));
  const offers = SLOTS.flatMap(slot => {
    const offer = bySlot.get(slot.id) ?? generateOffer(state, date, slot, places[slot.category], marketFactor);
    return offer ? [offer] : [];
  });
  return { revisedOn: date, offers };
}
