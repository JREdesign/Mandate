import { Handshake, ShoppingBasket, TrendingUp, UserRound, Vote, Wallet } from 'lucide-react';
import type { VatConsequences } from '../game/finance/vatConsequences';
import { LawConsequences, type LawConsequence } from './LawConsequences';

function direction(change: number | undefined, threshold: number) {
  if (change === undefined || !Number.isFinite(change) || Math.abs(change) < threshold) return;
  return change > 0 ? 'up' : 'down';
}

export function VatLawConsequences({ forecast }: { forecast?: VatConsequences }) {
  if (!forecast) return <LawConsequences />;

  const items: LawConsequence[] = [];
  const purchasing = direction(forecast.purchasing, .001);
  const consumption = direction(forecast.consumption, .05);
  const prices = direction(forecast.pricePressure, .1);
  if (purchasing) items.push({
    id: 'purchasing', title: 'Poder adquisitivo', Icon: Wallet, direction: purchasing,
    tone: purchasing === 'up' ? 'favorable' : 'unfavorable',
    detail: purchasing === 'up'
      ? consumption === 'up' ? 'Podría facilitar las compras y favorecer el consumo.' : 'Podría aliviar el gasto de los hogares.'
      : consumption === 'down' ? 'Podría reducir la capacidad de compra y el consumo.' : 'Podría reducir la capacidad de compra de los hogares.',
  });
  if (prices) items.push({
    id: 'prices', title: 'Inflación', Icon: TrendingUp, direction: prices,
    tone: prices === 'down' ? 'favorable' : 'unfavorable',
    detail: prices === 'down' ? 'Podría aliviar la presión fiscal sobre los precios.' : 'Podría aumentar la presión fiscal sobre los precios.',
  });

  const popularity = direction(forecast.popularity, .3);
  const polling = direction(forecast.polling, .02);
  if (polling) {
    const mixed = !!popularity && popularity !== polling;
    items.push({
      id: 'opinion', title: popularity ? 'Popularidad y voto' : 'Intención de voto', Icon: Vote,
      direction: mixed ? 'mixed' : polling, tone: 'risk',
      detail: mixed ? 'La popularidad y la intención de voto podrían evolucionar en sentidos distintos.'
        : polling === 'up' ? 'La reacción social podría favorecer al Gobierno en los sondeos.'
        : 'La reacción social podría castigar al Gobierno en los sondeos.',
    });
  } else if (popularity) items.push({
    id: 'opinion', title: 'Popularidad', Icon: UserRound, direction: popularity,
    tone: popularity === 'up' ? 'favorable' : 'unfavorable',
    detail: popularity === 'up' ? 'La reacción social podría favorecer a la Presidencia.' : 'La reacción social podría perjudicar a la Presidencia.',
  });

  const affected = [...forecast.relationshipChanges, ...forecast.groupChanges];
  const improves = affected.some(change => change >= 1);
  const worsens = affected.some(change => change <= -1);
  if (improves || worsens) items.push({
    id: 'relations', title: 'Relaciones', Icon: Handshake,
    direction: improves && worsens ? 'mixed' : improves ? 'up' : 'down',
    tone: improves && worsens ? 'risk' : improves ? 'favorable' : 'unfavorable',
    detail: improves && worsens ? 'Algunos actores podrían acercarse al Gobierno y otros distanciarse.'
      : improves ? 'Podría mejorar la valoración del Gobierno entre algunos afectados.'
      : 'Podría empeorar la valoración del Gobierno entre algunos afectados.',
  });

  if (consumption && consumption !== purchasing && items.length < 4) items.push({
    id: 'consumption', title: 'Consumo', Icon: ShoppingBasket, direction: consumption,
    tone: purchasing ? 'risk' : consumption === 'up' ? 'favorable' : 'unfavorable',
    detail: consumption === 'up' ? 'Con la oferta actual, los hogares podrían consumir más.' : 'Con la oferta actual, los hogares podrían consumir menos.',
  });
  return <LawConsequences items={items} />;
}
