import { daysBetween } from '../calendar';
import { playerCharacter } from '../characters';
import { activeJudicialCase, knowsJudicialCase } from '../justice/cases/queries';
import { clamp } from '../policies';
import type { GameState, PoliticalContact } from '../types';
import { applyWellbeing, type PersonalWellbeing } from './model';

export function wellbeingOutlook(state: GameState, person: PoliticalContact, wellbeing: PersonalWellbeing) {
  const { performance } = state.civic;
  const { health, stress, homeComfort } = wellbeing;
  const publicSupport = clamp((45 - state.leader.popularity) * .98, 0, 32);
  const economy = clamp(Math.max(-performance.gdpGrowth * 4.5, ((performance.unemployment ?? 10) - 13) * 1.65,
    (performance.inflation - 6) * 1.7, (state.finance?.distress ?? 0) * 2.4), 0, 25);
  const organizationPressure = Object.values(state.civic.organizations).reduce((sum, org) =>
    sum + (org.mobilization === 'huelga' ? 2.5 : org.mobilization === 'protesta' ? 1.6 : 0), 0);
  const conflict = clamp(Math.max((48 - performance.stability) * .58, organizationPressure, state.politics.censure ? 6 : 0), 0, 23);
  const proceedings = state.judicialCases?.some(row => row.lead.personId === person.id && activeJudicialCase(row)
    && knowsJudicialCase(state, row)) ? 13 : 0;
  const stressTarget = 25 + publicSupport + economy + conflict + proceedings - 5 * homeComfort;
  const stressChange = clamp((stressTarget - stress) * .041, -2.05, 2.05);

  const healthyReference = clamp(88 - Math.max(0, person.age - 52) * 1.25, 28, 88);
  const naturalRecovery = clamp((healthyReference - health) * .007, -.30, .30);
  const ageing = Math.max(0, person.age - 77) * .017;
  const strain = Math.max(0, stress - 58) * .014;
  const comfort = .085 * homeComfort * (1 - health / 100);
  return { publicSupport, economy, conflict, proceedings, stressTarget, stressChange, naturalRecovery, ageing, strain, comfort,
    housingPressure: -5 * homeComfort, healthChange: naturalRecovery - ageing - strain + comfort };
}

export function advancePersonalWellbeing(state: GameState) {
  const person = playerCharacter(state);
  const wellbeing = person?.wellbeing;
  if (!person || !wellbeing || state.campaignEnd) return state;
  const { healthChange, stressChange } = wellbeingOutlook(state, person, wellbeing);
  let integrity = person.integrity;
  if (wellbeing.lastConductOn && integrity < wellbeing.openingIntegrity && state.currentDate.endsWith('-01')
    && daysBetween(wellbeing.lastConductOn, state.currentDate) >= 180) {
    integrity = Math.min(wellbeing.openingIntegrity, Number((integrity + .35).toFixed(3)));
  }
  return applyWellbeing(state, wellbeing.health + healthChange, wellbeing.stress + stressChange, undefined, integrity);
}
