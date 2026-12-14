import { MeasureEditor, type LegislationActions } from './CivicWorkspace';
import { VatLawWindow } from './VatLawWindow';

type Props = LegislationActions & { lawId: string; repeal?: boolean; onClose: () => void };

/** Use the same editor for a law regardless of the catalogue that opened it. */
export function LawDossier({ lawId, repeal = false, onClose, ...actions }: Props) {
  if (lawId === 'iva') return <VatLawWindow {...actions} repeal={repeal} onClose={onClose} />;
  return <MeasureEditor {...actions} lawId={lawId} repeal={repeal} />;
}
