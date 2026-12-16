import type { LegislationActions } from './CivicWorkspace';
import { LegislativeWindow } from './LegislativeWindow';

type Props = LegislationActions & { lawId: string; repeal?: boolean; onClose: () => void };

/** Use the same editor for a law regardless of the catalogue that opened it. */
export function LawDossier({ lawId, repeal = false, onClose, ...actions }: Props) {
  return <LegislativeWindow key={lawId + '/' + repeal} {...actions} lawId={lawId} repeal={repeal} onClose={onClose} />;
}
