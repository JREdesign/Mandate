import { applyPersonalMovements, estateTotals, personalBalanceUSD } from '../personalFinances';
import type { GameState } from '../types';
import { propertyUnavailable } from '../wellbeing/activities';
import { livingPlayer } from '../wellbeing/model';
import { rewardAcquisition, updateEstateComfort } from '../wellbeing/propertyBenefits';
import { IMMEDIATE_SALE_SHARE, propertyType } from './catalog';
import type { PersonalProperty, PersonalPropertyMarker, PropertyOffer } from './types';

type Quote = { ok: false; reason: string } | { ok: true; amountUSD: number; cashUSD: number; afterUSD: number };
type Transaction = { ok: false; reason: string } | { ok: true; state: GameState };
const reject = (reason: string): { ok: false; reason: string } => ({ ok: false, reason });

export const offerCategory = (offer: PropertyOffer) => propertyType(offer.typeId).category;
export const immediateSaleUSD = (property: PersonalProperty) => Math.round(property.valueUSD * IMMEDIATE_SALE_SHARE);

function quote(state: GameState, ownerId: string, delta: number): Quote {
  const cashUSD = personalBalanceUSD(state, ownerId);
  if (state.phase !== 'playing' || state.campaignEnd || cashUSD === undefined || ownerId !== state.constitution.playerPersonId)
    return reject('La cuenta personal no puede efectuar esta operación.');
  if (!livingPlayer(state)) return reject('Tu personaje no puede efectuar esta operación en su situación actual.');
  const afterUSD = cashUSD + delta;
  if (afterUSD < 0) return reject('La liquidez disponible es insuficiente.');
  if (!Number.isSafeInteger(afterUSD)) return reject('El saldo resultante excede la precisión de la cuenta.');
  return { ok: true, amountUSD: Math.abs(delta), cashUSD, afterUSD };
}

export function propertyPurchaseQuote(state: GameState, ownerId: string, offerId: string): Quote {
  const offer = state.personalFinances?.market.offers.find(row => row.id === offerId);
  if (!offer || state.personalFinances?.properties.some(row => row.id === offerId)) return reject('Esta oferta ya no está disponible.');
  return quote(state, ownerId, -offer.priceUSD);
}

export function propertySaleQuote(state: GameState, ownerId: string, propertyId: string): Quote {
  const property = state.personalFinances?.properties.find(row => row.id === propertyId && row.ownerId === ownerId);
  if (!property) return reject('El bien ya no está en tu inventario.');
  return quote(state, ownerId, immediateSaleUSD(property));
}

export function buyProperty(state: GameState, ownerId: string, offerId: string): Transaction {
  const result = propertyPurchaseQuote(state, ownerId, offerId);
  if (!result.ok) return result;
  const finances = state.personalFinances!;
  const offer = finances.market.offers.find(row => row.id === offerId)!;
  const { slot: _slot, pricing: _pricing, priceUSD, ...description } = offer;
  const ref = 'compra/' + offer.id;
  const property: PersonalProperty = { ...description, ownerId, valueUSD: priceUSD, acquisitionPriceUSD: priceUSD,
    acquiredOn: state.currentDate, acquisitionRef: ref };
  const paid = applyPersonalMovements(state, [{ id: ref, ref: property.id, personId: ownerId, date: state.currentDate,
    kind: 'compra-propiedad', amountUSD: -priceUSD, description: property.name }]);
  const acquired = { ...paid, personalFinances: { ...paid.personalFinances!,
    market: { ...finances.market, offers: finances.market.offers.filter(row => row.id !== offerId) },
    properties: [...finances.properties, property],
  } };
  return { ok: true, state: rewardAcquisition(acquired, property, estateTotals(state, ownerId).grossUSD) };
}

export function sellProperty(state: GameState, ownerId: string, propertyId: string, expectedUSD?: number): Transaction {
  const result = propertySaleQuote(state, ownerId, propertyId);
  if (!result.ok) return result;
  if (expectedUSD !== undefined && result.amountUSD !== expectedUSD) return reject('La valoración cambió. Revisa el nuevo importe de venta.');
  const property = state.personalFinances!.properties.find(row => row.id === propertyId)!;
  const paid = applyPersonalMovements(propertyUnavailable(state, propertyId), [{ id: 'venta/' + property.id, ref: property.id, personId: ownerId,
    date: state.currentDate, kind: 'venta-propiedad', amountUSD: result.amountUSD, description: property.name }]);
  return { ok: true, state: updateEstateComfort({ ...paid, personalFinances: { ...paid.personalFinances!,
    properties: paid.personalFinances!.properties.filter(row => row.id !== propertyId),
  } }) };
}

export function personalPropertyMarkers(state: GameState): PersonalPropertyMarker[] {
  return (state.personalFinances?.properties ?? []).filter(property => property.ownerId === state.constitution.playerPersonId)
    .map(property => ({ id: property.id, name: property.name, category: propertyType(property.typeId).category,
      lon: property.location.lon, lat: property.location.lat }));
}
