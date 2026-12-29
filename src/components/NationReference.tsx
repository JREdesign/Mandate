import type { ReactNode } from 'react';
import type { Nation, NewsReference } from '../game/types';
import { NationFlag, type FlagSize } from './NationFlag';

export function NationReference({ nation, onReference, size = 'sm', flag = true, note, className = '' }: {
  nation: Nation; onReference?: (reference: NewsReference) => void; size?: FlagSize;
  flag?: boolean; note?: ReactNode; className?: string;
}) {
  const content = <>
    {flag && <span aria-hidden="true"><NationFlag nation={nation} size={size} showInfo={false} /></span>}
    <span className="nation-reference-name"><span>{nation.name}</span>{note}</span>
  </>;
  return onReference ? <button type="button" className={`civic-link nation-reference ${className}`}
    aria-label={`Abrir ficha de ${nation.name}`} onClick={() => onReference({ kind: 'nation', id: nation.id })}>{content}</button>
    : <span className={`nation-reference ${className}`}>{content}</span>;
}
