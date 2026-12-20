import { fadingModifierValue } from '../../opinions';
import { clamp, round1 } from '../../policies';
import type { GameState } from '../../types';
import { judicialPublicContext } from './memory';
import type { JudicialCase } from './types';

export type JudicialPoliticalStage = 'apertura' | 'indicios' | 'sentencia';
type Scale = { days: number; president: readonly [number, number]; minister: readonly [number, number] };

const impacts = {
  apertura: { days: 90, president: [3, 5], minister: [1, 3] },
  indicios: { days: 180, president: [3, 5], minister: [1, 3] },
  archivo: { days: 90, president: [2, 4], minister: [1, 2] },
  exoneracion: { days: 180, president: [6, 12], minister: [3, 6] },
  multaLeve: { days: 180, president: [5, 8], minister: [2, 4] },
  multaModerada: { days: 365, president: [9, 14], minister: [4, 8] },
  multaGrave: { days: 730, president: [15, 20], minister: [8, 12] },
  prisionGrave: { days: 730, president: [20, 25], minister: [10, 15] },
} as const satisfies Record<string, Scale>;

const MODERATE = .40;
const SERIOUS = .75;
const within = (value: number, lower: number, upper: number) => clamp((value - lower) / (upper - lower), 0, 1);

function grade(severity: number) {
  if (severity >= SERIOUS) return { scale: impacts.multaGrave, position: within(severity, SERIOUS, 1) };
  if (severity >= MODERATE) return { scale: impacts.multaModerada, position: within(severity, MODERATE, SERIOUS) };
  return { scale: impacts.multaLeve, position: within(severity, 0, MODERATE) };
}

export function judicialPoliticalImpact(state: GameState, row: JudicialCase, stage: JudicialPoliticalStage) {
  if (!row.publicOn || !row.accountableGovernment || state.politics.playerRole !== 'gobierno') return;
  const { currentDate: date } = state;
  const position = row.lead.personId === state.constitution.playerPersonId ? 'president' : 'minister';
  const severity = row.lead.severity;
  const { attention, press } = judicialPublicContext(state);
  const exposure = .85 + .15 * attention / 100;
  const magnitude = (scale: Scale, progress: number) => {
    const [min, max] = scale[position];
    return round1((min + (max - min) * clamp(progress * exposure, 0, 1)) * press);
  };
  const reference = { kind: 'judicial-case', id: row.id } as const;
  if (stage !== 'sentencia') {
    if (severity < MODERATE) return;
    const scale = impacts[stage];
    return { points: -magnitude(scale, within(severity, MODERATE, 1)), days: scale.days, reference };
  }

  const { verdict } = row;
  if (!verdict || verdict.kind === 'libertad' && verdict.reason === 'fallecimiento') return;
  const timed = state.civic.president.modifiers.filter(item => item.fadesFrom && item.reference?.kind === 'judicial-case');
  const replace = timed.filter(item => item.reference?.id === row.id);
  const damage = Math.max(0, -round1(replace.reduce((sum, item) => sum + round1(fadingModifierValue(item, date)), 0)));
  if (verdict.kind === 'libertad') {
    if (!damage) return;
    if (verdict.reason === 'insuficiencia') return { points: Math.min(damage, magnitude(impacts.archivo, severity)),
      days: impacts.archivo.days, reference, replace };
    const cap = position === 'president' ? 4 : 2;
    const cases = new Set(state.judicialCases?.filter(item => item.lead.personId === row.lead.personId).map(item => item.id));
    const activeBonus = timed.reduce((sum, item) => cases.has(item.reference!.id) && item.value > 0
      ? sum + fadingModifierValue(item, date) : sum, 0);
    const bonus = severity >= .60 && damage >= 2 ? Math.max(0, cap * press - activeBonus) : 0;
    const points = round1(clamp(magnitude(impacts.exoneracion, severity), damage, damage + bonus));
    return { points, days: impacts.exoneracion.days, reference, replace, clearPenalty: true };
  }
  const conviction = grade(severity);
  const scale = verdict.kind !== 'multa' && severity >= SERIOUS ? impacts.prisionGrave : conviction.scale;
  return { points: -magnitude(scale, conviction.position), days: scale.days, reference, replace };
}
