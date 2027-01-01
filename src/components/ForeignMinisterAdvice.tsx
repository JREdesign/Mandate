import { ArrowRight, Handshake, MessageCircle } from 'lucide-react';
import type { ForeignAdvice } from '../game/diplomacy/advice';
import { foreignActions } from '../game/diplomacy/actions';
import { contactRole } from '../game/characters';
import { formatMagnitude } from '../game/initiativeEditorial';
import type { GameState, NewsReference, PoliticalContact } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { DiplomaticRelation } from './DiplomaticRelation';
import type { BusinessNavigation } from './EnterprisePanels';
import { NationReference } from './NationReference';
import { TradeFigure } from './TradeProduct';
import './productionTrade.css';

const actionLabels = {
  product: 'Consultar el producto', agreement: 'Consultar el contrato', relations: 'Consultar la relación', maintenance: 'Consultar fondos de las sedes',
  alliance: 'Preparar negociación',
};
const toneLabels = { opportunity: 'Oportunidad', risk: 'Conviene revisar', problem: 'Requiere atención' };

export function foreignAdviceActionLabel({ action }: ForeignAdvice) {
  return action.kind === 'relations' && action.order ? foreignActions[action.order] : actionLabels[action.kind];
}

export function ForeignMinisterAdvice({ state, minister, advice, onProfile, onReference, onAction, onNegotiate }: {
  state: GameState; minister?: PoliticalContact; advice: ForeignAdvice[]; onProfile: (id: string) => void;
  onReference?: (reference: NewsReference) => void; onAction: (item: ForeignAdvice) => void;
  onNegotiate?: BusinessNavigation['negotiateTrade'];
}) {
  return <section className="foreign-minister-advice" aria-label="El ministro aconseja">
    <header>
      {minister ? <PersonalityPortraitButton className="foreign-advice-portrait" state={state} person={minister} onOpen={onProfile} />
        : <MessageCircle size={25} aria-hidden="true" />}
      <div><h3>{minister?.gender === 'f' ? 'La ministra aconseja' : minister ? 'El ministro aconseja' : 'Asesoramiento de Exteriores'}</h3>
        <small>{minister ? `${minister.name} · ${contactRole(state.civic, minister)}` : 'Servicio Exterior'}</small></div>
    </header>
    {advice.length > 0 ? <ul className="foreign-advice-items">{advice.map(item => {
      const country = item.country && state.nations[item.country];
      const { action } = item;
      return <li key={item.id}>
        <header><h4>{item.title}</h4><small className={item.tone === 'opportunity' ? undefined : 'trade-alert'}>{toneLabels[item.tone]}</small></header>
        <p className="foreign-advice-quote">{item.text}</p>
        {country && <div className="foreign-advice-country">
          <NationReference nation={country} size="md" onReference={onReference} /><DiplomaticRelation state={state} nationId={country.id} showAlliance={false} />
        </div>}
        {!!item.facts?.length && <dl className="trade-statistics foreign-advice-facts">{item.facts.map(fact => {
          const value = formatMagnitude(fact.value, fact.unit);
          return <TradeFigure key={fact.label} label={fact.label} value={`${value.main} ${value.unitLabel}`.trim()}
            help={fact.explanation ?? 'Cifra del último balance disponible.'} />;
        })}</dl>}
        <div className="foreign-advice-actions">
          <button type="button" className="trade-link" onClick={() => onAction(item)}>
            {foreignAdviceActionLabel(item)} <ArrowRight size={14} aria-hidden="true" />
          </button>
          {onNegotiate && country && action.kind === 'product' && <button type="button" className="treasury-action"
            onClick={() => onNegotiate(country.id, { product: action.id, direction: action.direction })}>
            <Handshake size={16} aria-hidden="true" /> Preparar negociación
          </button>}
        </div>
      </li>;
    })}</ul> : <p className="civic-muted">{state.exchange?.history.monthly.length ? 'Por ahora no hay una actuación que requiera tu atención.'
      : 'Con el primer balance comercial podremos valorar qué suministros y relaciones merecen atención.'}</p>}
  </section>;
}
