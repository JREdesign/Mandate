import { Flag } from 'lucide-react';
import type { GameState } from '../game/types';
import type { BusinessNavigation } from './EnterprisePanels';
import { Agreements } from './TradePanel';
import { TreasuryDialog } from './TreasuryDialog';

export function TradeSanctionsDialog({ state, navigation, country, onClose, suspended }: {
  state: GameState; navigation: BusinessNavigation; country?: string; onClose: () => void; suspended?: boolean;
}) {
  return <TreasuryDialog title="Sanciones" icon={Flag} className="foreign-context-window" onClose={onClose}
    closeLabel="Cerrar sanciones" suspended={suspended} footer={<button type="button" className="treasury-action" onClick={onClose}>Volver</button>}>
    <Agreements state={state} navigation={navigation} focusCountry={country} sanctions />
  </TreasuryDialog>;
}
