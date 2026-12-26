import { useState } from 'react';
import { TAX_BASES } from '../game/finance/catalog';
import { treasuryLaws } from '../game/finance/treasury';
import { taxActive } from '../game/policies';
import type { LegislationActions } from './CivicWorkspace';
import type { BusinessNavigation } from './EnterprisePanels';
import { MinistryMarket } from './ExchangePanels';
import { LawCatalogue } from './LawCatalogue';
import { PRESIDENTIAL_REMUNERATION } from '../game/finance/remunerationLaw';

export function FinanceLegislation({ focusLawId, businessNavigation, onHistory, ...actions }: LegislationActions & {
  focusLawId?: string; businessNavigation?: BusinessNavigation; onHistory: (lawId: string) => void;
}) {
  const { state } = actions;
  const [marketOpen, setMarketOpen] = useState(false);
  const taxLaws = treasuryLaws.filter(law => Object.hasOwn(TAX_BASES, law.id));
  const groups = [
    { label: 'Tributos vigentes', laws: taxLaws.filter(law => taxActive(state.civic, law.id)) },
    { label: 'Tributos que se pueden establecer', laws: taxLaws.filter(law => !taxActive(state.civic, law.id)) },
    { label: 'Retribuciones públicas', laws: treasuryLaws.filter(law => law.id === PRESIDENTIAL_REMUNERATION) },
    { label: 'Otras leyes de Hacienda', laws: treasuryLaws.filter(law => !Object.hasOwn(TAX_BASES, law.id) && law.id !== PRESIDENTIAL_REMUNERATION) },
  ];
  return <LawCatalogue {...actions} ministry="hacienda" groups={groups} focusLawId={focusLawId} onHistory={onHistory}>
    {businessNavigation && state.exchange && <details className="treasury-detail" onToggle={event => setMarketOpen(event.currentTarget.open)}>
      <summary>Mercados y acuerdos arancelarios</summary>
      {marketOpen && <div>
        <p>Consulte qué arancel se aplica a cada producto y con qué país puede negociarlo.</p>
        <MinistryMarket state={state} ministry="hacienda" navigation={businessNavigation} />
      </div>}
    </details>}
  </LawCatalogue>;
}
