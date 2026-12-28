import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { shock } from '../exchange/world';
import { clamp } from '../policies';
import type { GameState } from '../types';
import { activeAgreement, bilateralRelation } from './relations';
import type { ForeignFacility } from './types';

export interface ForeignWork {
  country: string;
  facility: ForeignFacility;
  units: number;
  newSites: number;
}

export type ForeignWorkProposal = { foreignCountry: string; facility: ForeignFacility; action: 'construir' | 'ampliar'; units: number };

export const FOREIGN_WORK_RELATION = 48;

export function foreignRepresentationPermit(state: GameState, country: string) {
  return state.exchange?.agreements.find(deal => deal.partner === country && deal.kind === 'representacion' && activeAgreement(deal, state.currentDate));
}

export function foreignWorkInProgress(state: GameState, country: string) {
  return state.construction?.projects.filter(project => project.ministry === 'exteriores' && project.foreignWork.country === country
    && !['finalizado', 'cancelado'].includes(project.status)) ?? [];
}

export function foreignWorkPermission(state: GameState, country: string) {
  const score = bilateralRelation(state, country);
  if (score === undefined || !state.exterior || !state.finance) return 'El destino no está disponible para el servicio exterior.';
  if (score < FOREIGN_WORK_RELATION) return `La relación debe alcanzar al menos ${FOREIGN_WORK_RELATION} puntos para ejecutar obras en ese país.`;
  if (!foreignRepresentationPermit(state, country))
    return 'Hace falta una autorización vigente del país receptor. Puedes negociarla con su gobernante.';
}

export function foreignWorkDraft(state: GameState, proposal: ForeignWorkProposal) {
  const { foreignCountry: country, facility, action, units } = proposal;
  const fail = (error: string) => ({ draft: undefined, error });
  if (bilateralRelation(state, country) === undefined || !state.exterior || !state.finance)
    return fail('El destino no está disponible para el servicio exterior.');
  if (!['embajada', 'consulado'].includes(facility) || !['construir', 'ampliar'].includes(action) || ![1, 2, 3].includes(units))
    return fail('Elige el tipo de representación y una de las tres dimensiones disponibles.');
  const post = state.exterior.posts[country];
  const exists = facility === 'embajada' ? post?.embassy : post?.consulates;
  if (action === 'ampliar' && !exists) return fail('Primero hace falta una representación de este tipo.');
  if (action === 'construir' && facility === 'embajada' && exists) return fail('Ya hay una embajada. Puedes ampliar su capacidad.');
  const error = !canTakeDirectExecutiveDecision(state) ? 'La obra requiere autoridad ejecutiva.'
    : foreignWorkInProgress(state, country).some(project => project.ministry === 'exteriores' && project.foreignWork.facility === facility)
      ? 'Ya hay una obra de este tipo en curso en ese país.' : foreignWorkPermission(state, country);
  const nation = state.nations[country];
  const level = Math.min(1.6, .72 + Math.sqrt(nation.gdp / Math.max(1, nation.population) / 42) * .38);
  const newSites = action === 'construir' && facility === 'consulado' ? units : 0;
  const base = (facility === 'embajada' ? 0.036 : 0.012) * (action === 'ampliar' ? .64 : 1);
  return { error, draft: { country, facility, action, units, newSites, months: (facility === 'embajada' ? 9 : 6) + (units - 1) * 2,
    name: `${action === 'ampliar' ? 'Ampliación de' : 'Obra de'} ${facility === 'embajada' ? 'embajada' : 'representación consular'} en ${nation.name}`,
    cost: base * units * level * (state.territorialEconomy?.priceIndex ?? 1) } };
}

export function foreignContractor(state: GameState, country: string) {
  const market = state.exchange;
  const local = market?.abroad[country];
  if (!market || !local) return { workers: 0, supply: 0 };
  const stability = state.nations[country]?.stability ?? 0;
  return { workers: Math.floor(local.employed * 1_000_000 * local.capacity.construccion / 100 * .00020),
    supply: clamp((.57 + local.logistics * .004 + local.resources * .001) * stability / 74
      * (1 - shock(market, 'interrupcion', country) * .8) * (1 - shock(market, 'crisis', country) * .62), .1, 1) };
}
