import { Fragment } from 'react';
import { linkEntityText } from '../game/news';
import { newsReferenceDestination } from '../game/navigation';
import type { GameState, NewsReference } from '../game/types';

export function EntityLinkedText({ state, value, references, onReference }: {
  state: GameState; value: string; references: NewsReference[]; onReference: (reference: NewsReference) => void;
}) {
  return <>{linkEntityText(state, value, references.filter(reference => newsReferenceDestination(state, reference))).map(({ text, reference }, index) =>
    reference ? <a key={index} href={`#${reference.kind}/${encodeURIComponent(reference.id)}`}
      className="entity-link" onClick={event => { event.preventDefault(); onReference(reference); }}>{text}</a>
      : <Fragment key={index}>{text}</Fragment>)}</>;
}
