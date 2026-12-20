import { Explain, ModifierRows } from './Explain';
import type { Explanation } from '../game/opinionModifiers';
import type { NewsReference } from '../game/types';

export const relationshipPercent = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %';

export function RelationshipValue({ opinion, title, onReference, focusable }: {
  opinion: Explanation; title: string; onReference?: (reference: NewsReference) => void; focusable?: boolean;
}) {
  const tone = opinion.value >= 60 ? 'opinion-good' : opinion.value < 40 ? 'opinion-bad' : '';
  return <Explain title={title} focusable={focusable} content={<ModifierRows modifiers={opinion.modifiers} onReference={onReference} />}>
    <span className={`relation-value ${tone}`}>{relationshipPercent(opinion.value)}</span>
  </Explain>;
}
