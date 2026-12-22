import { createContext, useContext, useMemo, useState, type Dispatch, type SetStateAction } from 'react';

type Draft = { basis: string; value: number | undefined; provisions: Record<string, number> };
export type LegislativeDraftCache = Record<string, Draft>;
export const LegislativeDrafts = createContext<[LegislativeDraftCache, Dispatch<SetStateAction<LegislativeDraftCache>>] | null>(null);

export function useLegislativeDraft(lawId: string, basis: string, defaultValue: number | undefined) {
  const [local, setLocal] = useState<LegislativeDraftCache>({});
  const [drafts, setDrafts] = useContext(LegislativeDrafts) ?? [local, setLocal];
  const initial: Draft = useMemo(() => ({ basis, value: defaultValue, provisions: {} }), [basis, defaultValue]);
  const saved = drafts[lawId];
  const draft = saved?.basis === basis ? saved : initial;

  function change(update: (previous: Draft) => Draft) {
    setDrafts(current => ({ ...current, [lawId]: update(current[lawId]?.basis === basis ? current[lawId] : initial) }));
  }

  function clear() {
    setDrafts(current => {
      if (!current[lawId]) return current;
      const { [lawId]: _, ...rest } = current;
      return rest;
    });
  }

  return { draft, change, clear };
}
