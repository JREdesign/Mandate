import { ArrowRight, MessageCircle } from 'lucide-react';
import type { ForeignAdvice } from '../game/diplomacy/advice';
import type { GameState, NewsReference, PoliticalContact } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { NationReference } from './NationReference';
import './productionTrade.css';

const actionLabels = {
  product: 'Consultar oportunidad comercial', agreement: 'Consultar el acuerdo', relations: 'Consultar relaciones bilaterales', maintenance: 'Consultar fondos de las sedes',
};

export function ForeignMinisterAdvice({ state, minister, advice, onProfile, onReference, onAction }: {
  state: GameState; minister: PoliticalContact; advice: ForeignAdvice[]; onProfile: (id: string) => void;
  onReference?: (reference: NewsReference) => void; onAction: (item: ForeignAdvice) => void;
}) {
  return <section className="foreign-minister-advice" aria-label="El ministro aconseja">
    <header>
      <PersonalityPortraitButton className="foreign-advice-portrait" state={state} person={minister} onOpen={onProfile} />
      <div><h3>El ministro aconseja</h3><small>{minister.name}</small></div>
    </header>
    {advice.length > 0 ? <ul className="foreign-advice-items">{advice.map(item => {
      const country = item.country && state.nations[item.country];
      return <li key={item.title}>
        {country ? <NationReference nation={country} size="md" onReference={onReference} /> : <MessageCircle size={20} aria-hidden="true" />}
        <div><strong>{item.title}</strong><p>{item.text}</p>
          <button type="button" className="trade-link" onClick={() => onAction(item)}>{actionLabels[item.action.kind]} <ArrowRight size={14} aria-hidden="true" /></button>
        </div>
      </li>;
    })}</ul> : <p className="civic-muted">{state.exchange?.history.monthly.length ? 'Por ahora no hay una actuación que requiera tu atención.'
      : 'Con el primer balance comercial podremos valorar qué suministros y relaciones merecen atención.'}</p>}
  </section>;
}
