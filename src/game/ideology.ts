import { recordMonth } from './statisticalHistory';
import { getWeekdayIndex } from './calendar';
import { LAW_BY_ID, SOCIAL_GROUPS } from './civicData';
import { billValue, clamp, policyIntensity, sum } from './policies';
import type { ElectorateIdeology, GameState, PoliticalSystemState } from './types';

export const IDEOLOGY_BANDS = [-80, -40, 0, 40, 80] as const;
export const IDEOLOGY_AXES = ['economic', 'social'] as const;

export function ideologyMean(distribution: number[]): number {
  return distribution.reduce((total, share, i) => total + share * IDEOLOGY_BANDS[i] / 100, 0);
}

function distributionAt(center: number): number[] {
  const weights = IDEOLOGY_BANDS.map(value => Math.exp(-((value - center) ** 2) / (2 * 34 ** 2)));
  const total = sum(weights);
  return weights.map(weight => 100 * weight / total);
}

export function initialIdeology(politics: PoliticalSystemState, date: string): ElectorateIdeology {
  const shares = politics.parties;
  const center = sum(shares.map(party => party.axis * party.pollingShare)) / Math.max(1, sum(shares.map(party => party.pollingShare)));
  const economic = distributionAt(center);
  const social = distributionAt(center * 1.15);
  return { economic, social, history: [{ date, economic: ideologyMean(economic), social: ideologyMean(social) }] };
}

function shift(distribution: number[], direction: number): number[] {
  const moved = [...distribution];
  const rate = Math.abs(direction) * .007;
  distribution.forEach((share, i) => {
    const neighbor = i + Math.sign(direction);
    if (neighbor < 0 || neighbor >= distribution.length) return;
    moved[i] -= share * rate;
    moved[neighbor] += share * rate;
  });
  return moved;
}

export function evolveElectorateIdeology(state: GameState): ElectorateIdeology {
  const { civic, currentDate } = state;
  const previous = civic.ideology;
  let economic = previous.economic;
  let social = previous.social;
  if (getWeekdayIndex(currentDate) === 1) {
    const party = state.politics.parties.find(item => item.id === state.politics.rulingPartyId);
    const govAxis = party?.axis ?? 0;
    const { inflation, gdpGrowth, stability, debtRatio } = civic.performance;
    const performance = clamp((gdpGrowth - 2) * .16 + (3 - inflation) * .11 + (stability - 68) * .018 - Math.max(0, debtRatio - 90) * .003, -1, 1);
    const media = SOCIAL_GROUPS.filter(group => group.category === 'medio');
    const mediaReach = Math.max(1, sum(media.map(group => group.reach)));
    const mediaInfluence = (axis: typeof IDEOLOGY_AXES[number]) =>
      sum(media.map(group => group.reach * (axis === 'social' ? group.socialAxis : group.axis))) / mediaReach;
    const laws = Object.values(civic.enacted);
    const pressure = (axis: typeof IDEOLOGY_AXES[number], mean: number) => {
      const activeLaws = laws.filter(text => LAW_BY_ID[text.lawId].dimension === (axis === 'economic' ? 'economica' : 'social'));
      const enacted = sum(activeLaws.map(text => {
        const law = LAW_BY_ID[text.lawId];
        const issueWeight = ['educacion', 'cultura', 'medios', 'libertades'].includes(law.issue) ? 1 : .45;
        const deployment = civic.policyExecution[law.policyId]?.progress ?? 1;
        const direction = Math.sign(billValue(text) - (law.control?.baseline ?? 0));
        return direction * law.axis * policyIntensity(text) * issueWeight * deployment;
      })) / Math.max(1, Math.sqrt(activeLaws.length));
      const messaging = sum(civic.ideologyModifiers.filter(modifier =>
        modifier.axis === axis && (!modifier.expiresOn || modifier.expiresOn > currentDate)).map(modifier => modifier.value));
      const issue = axis === 'social' ? 'libertades' : 'empleo';
      const external = Math.min(20, Math.max(0, civic.attention.exteriores - 55));
      const context = clamp((civic.satisfaction[issue] - 50) / 35 - civic.attentionTrend[issue] / 15 - external / 70, -1, 1);
      return clamp(((govAxis - mean) * (performance * .55 + context * .2)
        + (mediaInfluence(axis) - mean) * .18 + enacted * .35 + messaging - mean * .1) / 60, -1, 1);
    };
    economic = shift(economic, pressure('economic', ideologyMean(economic)));
    social = shift(social, pressure('social', ideologyMean(social)));
  }
  const history = currentDate.endsWith('-01') && previous.history.at(-1)?.date !== currentDate
    ? [previous.history[0], ...recordMonth(previous.history.slice(1), {
      date: currentDate, economic: ideologyMean(economic), social: ideologyMean(social),
    })]
    : previous.history;
  return { economic, social, history };
}
