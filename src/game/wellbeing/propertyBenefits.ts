import { playerCharacter } from '../characters';
import { propertyType, type PropertyCategory } from '../estate/catalog';
import type { PersonalProperty, PropertyOffer } from '../estate/types';
import { clamp } from '../policies';
import type { GameState } from '../types';
import { applyWellbeing, playerWellbeing, startPersonalWellbeing } from './model';
import { evaluateUse, simulatedMinute } from './saturation';

const COMFORT: Record<PropertyCategory, number> = { inmuebles: .9, automoviles: .22, embarcaciones: .28, aeronaves: .15 };
const ACQUISITIONS: Record<PropertyCategory, number> = { inmuebles: 1, automoviles: .66, embarcaciones: .82, aeronaves: .92 };

export function estateComfort(state: GameState) {
  const ownerId = state.constitution.playerPersonId;
  const score = (state.personalFinances?.properties ?? []).reduce((sum, property) =>
    property.ownerId === ownerId ? sum + COMFORT[propertyType(property.typeId).category] : sum, 0);
  return 1 - Math.exp(-score);
}

export function initializeWellbeing(state: GameState) {
  return startPersonalWellbeing(state, estateComfort(state));
}

export function updateEstateComfort(state: GameState) {
  const current = playerWellbeing(state);
  return current ? applyWellbeing(state, current.health, current.stress, { homeComfort: estateComfort(state) }) : state;
}

export function acquisitionBenefit(state: GameState, item: PersonalProperty | PropertyOffer, grossUSD: number) {
  const person = playerCharacter(state);
  const wellbeing = person?.wellbeing;
  if (!wellbeing || !person) return;
  const price = 'priceUSD' in item ? item.priceUSD : item.acquisitionPriceUSD;
  const share = clamp(price / Math.max(100_000, grossUSD), 0, 1);
  const material = .15 + .85 * Math.sqrt(share);
  const category = ACQUISITIONS[propertyType(item.typeId).category];
  const personality = .65 + person.ambition * .006 + wellbeing.greed * .0035;
  const minute = simulatedMinute(state.currentDate, state.minutesOfDay);
  const use = evaluateUse(wellbeing.saturations, 'adquisiciones', minute, minute, 1);
  const magnitude = material * category * personality * use.benefit;
  return { share, category, personality, available: use.available, saturation: use.next,
    health: Math.min(100 - wellbeing.health, 3 * magnitude), stress: Math.min(wellbeing.stress, 8 * magnitude) };
}

export function rewardAcquisition(state: GameState, item: PersonalProperty, previousGrossUSD: number) {
  const current = playerWellbeing(state);
  const benefit = acquisitionBenefit(state, item, previousGrossUSD);
  if (!current || !benefit) return state;
  return applyWellbeing(state, current.health + benefit.health, current.stress - benefit.stress,
    { homeComfort: estateComfort(state), saturations: { ...current.saturations, adquisiciones: benefit.saturation } });
}
