import { getMinistryTitle, MINISTRIES } from './ministries';
import { clamp, policyMagnitude } from './policies';
import { addDemandImpulse, applyMaterialPolicy, hasMaterialPolicy } from './economy/model';
import type { CivicState, GameState, PolicyImpact } from './types';
import { constitutionalLawConflict } from './constitution/ordinaryLaw';

const IMPACT_METRICS = ['inflation', 'gdpGrowth', 'stability', 'technology'] as const;
const LIMITS = { inflation: [.2, 24], gdpGrowth: [-6, 10], stability: [15, 98], technology: [20, 99] } as const;

export function ministryManagement(civic: CivicState, ministryId: string) {
  const minister = civic.contacts.find(person => person.id === civic.cabinet[ministryId] && !person.deceased && !person.retiredOn && !person.custodyCaseId);
  if (!minister) return { effectiveness: 50, factors: [{ label: 'Titular vacante', value: 50 }] };
  const factors = [
    { label: 'Capacidad de gestión de base', value: 35 },
    { label: 'Competencia', value: minister.competence * .47 },
    { label: 'Integridad', value: minister.integrity * .16 },
    { label: 'Capacidad de interlocución', value: minister.charisma * .09 },
  ];
  return { effectiveness: Math.round(clamp(factors.reduce((total, factor) => total + factor.value, 0), 50, 100)), factors };
}

export function queuePolicyExecution(civic: CivicState, policyId: string, ministryId: string, impact: PolicyImpact): CivicState {
  const prior = civic.policyExecution[policyId]?.remaining;
  const remaining = { ...impact };
  for (const metric of IMPACT_METRICS) remaining[metric] += prior?.[metric] ?? 0;
  return { ...civic, policyExecution: { ...civic.policyExecution, [policyId]: { ministryId, remaining, progress: 0 } } };
}

export function advancePolicyExecution(state: GameState) {
  const nation = { ...state.nations[state.playerNationId] };
  let economy = state.territorialEconomy;
  const policyExecution = { ...state.civic.policyExecution };
  const completed: { policyId: string; ministryId: string; label: string; effectiveness: number }[] = [];
  const impacts: PolicyImpact = { inflation: 0, gdpGrowth: 0, stability: 0, technology: 0 };
  for (const [id, program] of Object.entries(policyExecution)) {
    const text = state.civic.enacted[id];
    if (text && constitutionalLawConflict(state, text)) continue;
    const increment = ministryManagement(state.civic, program.ministryId).effectiveness / 100 / 28;
    const progress = Math.min(1, program.progress + increment + 1e-12);
    const remaining = { ...program.remaining };
    const ratio = (progress - program.progress) / (1 - program.progress);
    const material = economy && text && hasMaterialPolicy(id);
    if (economy && text && material) economy = applyMaterialPolicy(economy, id, policyMagnitude(text), ratio);
    for (const metric of IMPACT_METRICS) {
      const amount = remaining[metric] * ratio;
      if (metric !== 'gdpGrowth' || !material) impacts[metric] += amount;
      remaining[metric] -= amount;
    }
    if (progress === 1) {
      delete policyExecution[id];
      const ministry = MINISTRIES.find(item => item.id === program.ministryId);
      if (ministry) completed.push({ policyId: id, ministryId: ministry.id, label: getMinistryTitle(ministry.id),
        effectiveness: ministryManagement(state.civic, ministry.id).effectiveness });
    } else {
      policyExecution[id] = { ...program, remaining, progress };
    }
  }
  if (economy) {
    economy = addDemandImpulse(economy, impacts.gdpGrowth);
    impacts.gdpGrowth = 0;
  }
  for (const metric of IMPACT_METRICS) {
    if (impacts[metric]) nation[metric] = clamp(nation[metric] + impacts[metric], ...LIMITS[metric]);
  }
  return {
    state: { ...state, civic: { ...state.civic, policyExecution }, territorialEconomy: economy,
      nations: { ...state.nations, [nation.id]: nation } },
    completed,
  };
}
