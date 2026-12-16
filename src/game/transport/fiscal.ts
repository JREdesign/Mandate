import { latestEconomy } from '../economy/accounts';
import { usdPerEuro } from '../exchange/profiles';
import { clamp, currentValue } from '../policies';
import type { GameState } from '../types';
import { strategicInventory } from './inventory';
import { SPAIN_TRANSPORT_BASES as base, transportOpening } from './profiles';

export const TRANSPORT_REVENUES = ['peajes', 'matriculacion', 'circulacion'] as const;
export type TransportRevenue = typeof TRANSPORT_REVENUES[number];

export function transportReceipts(state: GameState) {
  const economy = state.territorialEconomy;
  if (!economy || state.playerNationId !== '724') return;
  const figures = latestEconomy(economy).national;
  const initial = economy.history.initial.national;
  const population = figures.population / initial.population;
  const realIncome = (figures.realGdp / initial.realGdp) / population;
  const road = strategicInventory(state).find(row => row.kind === 'autovia');
  const roadCapacity = (road?.national ?? 0) / Math.max(1, road?.reference ?? 0);
  const registered = base.registrations * population * clamp(realIncome, .55, 1.65);
  const rate = (id: TransportRevenue) => currentValue(state.civic, id);
  const fleet = base.roadVehicles * population;
  const eligibleKm = base.publicTollVehicleKm * population * roadCapacity / 12;
  const registrationValue = base.vehicleValueEUR * economy.priceIndex;
  const money = usdPerEuro / 1e9;
  const totals = (peaje: number, entry: number, annual: number): Record<TransportRevenue, number> => ({
    peajes: eligibleKm * peaje * money,
    matriculacion: registered / 12 * registrationValue * entry / 100 * money,
    circulacion: fleet / 12 * annual * money,
  });
  return {
    amount: totals(rate('peajes'), rate('matriculacion'), rate('circulacion')),
    inherited: totals(transportOpening(state.playerNationId, 'peajes'), transportOpening(state.playerNationId, 'matriculacion'),
      transportOpening(state.playerNationId, 'circulacion')),
    bases: { peajes: eligibleKm, matriculacion: registered / 12 * registrationValue, circulacion: fleet },
  };
}

export function transportObligations(state: GameState, prices: number, population: number, opening = false) {
  if (state.playerNationId !== '724') return { radar: 0, fares: 0 };
  const radars = opening ? transportOpening(state.playerNationId, 'radares') : currentValue(state.civic, 'radares');
  const tariff = opening ? transportOpening(state.playerNationId, 'tarifa-transporte') : currentValue(state.civic, 'tarifa-transporte');
  const conversion = usdPerEuro * prices / 12e9;
  return { radar: radars * base.radarAnnualEUR * conversion, fares: ([1, .35, 0][tariff] ?? 0) * base.publicFareGapEUR * population * conversion };
}

/** Difference per household relative to the opening distribution of public charges, indexed to current activity. */
export function transportPurchasingSignal(state: GameState, monthlyConsumption: number) {
  const receipts = transportReceipts(state);
  if (!receipts || monthlyConsumption <= 0) return 0;
  const households = .72 * (receipts.amount.peajes - receipts.inherited.peajes)
    + .77 * (receipts.amount.matriculacion - receipts.inherited.matriculacion)
    + .82 * (receipts.amount.circulacion - receipts.inherited.circulacion);
  const tariff = currentValue(state.civic, 'tarifa-transporte') - transportOpening(state.playerNationId, 'tarifa-transporte');
  const fares = tariff * base.publicFareGapEUR * usdPerEuro * (state.territorialEconomy?.priceIndex ?? 1) / 12e9 * .5;
  return clamp((households + fares) / monthlyConsumption, -.025, .04);
}
