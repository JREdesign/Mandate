import { MapPin } from 'lucide-react';
import { isTerritorialService, type TerritorialMinistry } from '../game/territory/orders';
import type { OpenTerritorial } from './TerritorialDecision';

export function TerritorialBudgetLink({ ministry, area, open }: { ministry: TerritorialMinistry; area?: string; open?: OpenTerritorial }) {
  if (!open) return null;
  const scoped = `${ministry}/${area ?? ''}`;
  return <button type="button" className="treasury-action" aria-haspopup="dialog"
    onClick={() => open({ ministry, service: isTerritorialService(scoped) ? scoped : undefined })}>
    <MapPin size={16} aria-hidden="true" />Actuación territorial
  </button>;
}
