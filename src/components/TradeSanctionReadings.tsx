import { ArrowRight, TriangleAlert } from 'lucide-react';
import { formatSpanishDateLong, formatSpanishMonthLong } from '../game/concepts';
import { relationPresentation } from '../game/diplomacy/relations';
import { activeAgreement, blocked, evaluatePolicy, policyExposure, policyLabels, policyMarketReference, productName,
  sanctionRelationImpact, tradePolicyDate, tradePolicyDates, tradePolicyReason } from '../game/exchange/policy';
import { productMarkets, tradeMonth, tradeProductReading } from '../game/exchange/tradeReadings';
import type { Agreement, Proposal } from '../game/exchange/types';
import { organizationById } from '../game/organizations';
import type { GameState } from '../game/types';
import type { BusinessNavigation } from './EnterprisePanels';
import { quantity } from './IndicatorCharts';
import { NationFlag } from './NationFlag';
import { TradeFigure, tradePercent } from './TradeProduct';
import './productionTrade.css';

const valueUSD = (billions: number) => `${quantity(billions * 1_000, 2)} M USD`;
const relationPoints = (points: number) => `${points > 0 ? '+' : ''}${quantity(points, 2)} puntos`;

type SanctionNavigation = Pick<BusinessNavigation, 'reference' | 'openProductionTrade'> & { openNews?: BusinessNavigation['openNews'] };

function ProductMarketsLink({ product, navigation }: { product: string; navigation: SanctionNavigation }) {
  const all = product === '*';
  return <button className="trade-link" type="button" onClick={() => navigation.openProductionTrade
    ? navigation.openProductionTrade(all ? undefined : product, undefined, 'importacion')
    : navigation.reference(policyMarketReference(product))}>
    {all ? 'Consultar Producción y comercio' : 'Consultar el producto y sus proveedores'} <ArrowRight size={14} aria-hidden="true" />
  </button>;
}

export function TradeSanctionPreview({ state, proposal, evaluation, navigation }: {
  state: GameState; proposal: Proposal; evaluation: ReturnType<typeof evaluatePolicy>; navigation: BusinessNavigation;
}) {
  const country = state.nations[proposal.partner];
  if (!country) return null;
  const exposure = policyExposure(state, proposal);
  const month = tradeMonth(state);
  const reading = tradeProductReading(state, proposal.product);
  const providers = reading ? productMarkets(reading, 'importacion') : [];
  const share = providers.find(row => row.partner === proposal.partner)?.share;
  const alternatives = providers.filter(row => row.partner !== proposal.partner && !blocked(state, row.partner, proposal.product));
  const relation = relationPresentation(state, proposal.partner);
  const embargo = proposal.kind === 'embargo';
  const effective = tradePolicyDates(state, evaluation.joint).effective;
  const impact = evaluation.error ? undefined : sanctionRelationImpact(state, proposal, evaluation.accepted);
  const period = month ? `Balance de ${formatSpanishMonthLong(month.date)}. ` : '';
  return <section className="trade-sanction-reading" aria-label="Consecuencias de la medida">
    <header className="trade-heading"><NationFlag nation={country} size="lg" showInfo={false} />
      <div><h2>{policyLabels[proposal.kind]}</h2><p>{country.name} · {productName(proposal.product)}
        {month && ` · Balance de ${formatSpanishMonthLong(month.date)}`}</p></div>
    </header>
    {month ? <dl className="trade-overview-numbers">
      <TradeFigure label="Compras expuestas" value={valueUSD(exposure.imports)}
        help={period + 'Valor de las importaciones procedentes de ese país en el ámbito de la medida. Es el comercio observado, antes de aplicar la nueva medida.'} />
      <TradeFigure label="Ventas expuestas" value={valueUSD(exposure.exports)}
        help={period + (embargo ? 'Valor de las exportaciones al país que abarca el embargo.' : 'Valor de las exportaciones al país para este producto. El arancel grava las compras, pero el modelo también recoge la posible pérdida de acceso para las ventas.')} />
      {exposure.partnerShare !== undefined && <TradeFigure label="Peso del socio" value={tradePercent(exposure.partnerShare)}
        help={period + 'Cuota del país en el valor total de las importaciones y exportaciones nacionales, considerando todos los productos y servicios.'} />}
    </dl> : <p className="trade-opening-note">El primer balance mostrará el valor de las compras y ventas con este país.</p>}
    <dl className="trade-statistics sanction-statistics">
      {reading?.dependency !== undefined && <TradeFigure label="Dependencia exterior" value={tradePercent(reading.dependency)}
        help={`${reading.period}. Parte de la demanda atendida de este producto que cubren las importaciones de todos los países.`} />}
      {share !== undefined && <TradeFigure label="Cuota del proveedor" value={tradePercent(share)}
        help={period + 'Parte de las importaciones de este producto procedente del país seleccionado. Se mide en unidades físicas cuando existen y en valor en los demás casos.'} />}
      {relation && <TradeFigure label="Relación diplomática" value={`${relation.value} / 100`}
        help="Relación actual entre los dos Estados, en la misma escala que el mapa diplomático." />}
      {impact !== undefined && <TradeFigure label={evaluation.accepted ? 'Efecto diplomático al aprobar' : 'Efecto diplomático si se rechaza'}
        value={relationPoints(impact)} tone={impact < 0 ? 'trade-alert' : undefined}
        help="Cambio inmediato que aplicaría el motor con la relación y la exposición comercial actuales. Los efectos posteriores siguen su curso por separado." />}
    </dl>
    {!!month && exposure.imports > 0 && <aside className="sanction-supply">
      <TriangleAlert size={18} aria-hidden="true" />
      <div><strong>Abastecimiento</strong><p>{embargo
        ? 'Se cerraría esta ruta comercial. Sustituirla depende de la oferta y la capacidad de otras rutas.'
        : 'El nuevo tipo puede cambiar el coste y el reparto de las compras. El balance reflejará cómo se ajustan las rutas.'}
        {share !== undefined && (alternatives.length ? ` El último balance registra compras a ${alternatives.length === 1 ? 'otro proveedor' : `otros ${alternatives.length} proveedores`} sin embargo vigente.`
          : ' El último balance no registra compras a otros proveedores sin embargo vigente.')}</p></div>
    </aside>}
    <div className="sanction-requirements">
      <strong>{evaluation.error ? 'Medida no disponible' : evaluation.accepted ? 'Cumple los requisitos vigentes' : 'La medida sería rechazada'}</strong>
      <p>{evaluation.error ?? evaluation.reason}</p>
      {!evaluation.error && evaluation.accepted && <p>La fecha prevista de entrada en vigor es el {formatSpanishDateLong(effective)}.
        {' '}El balance de {formatSpanishMonthLong(effective)} será el primero en aplicar la medida.</p>}
    </div>
    <ProductMarketsLink navigation={navigation} product={proposal.product} />
  </section>;
}

export function TradeSanctionOutcome({ state, agreement, navigation }: {
  state: GameState; agreement: Agreement; navigation?: SanctionNavigation;
}) {
  const withdrawn = !!agreement.cancelled;
  const expired = agreement.accepted && state.currentDate >= agreement.end && !withdrawn;
  const points = withdrawn ? agreement.withdrawalRelationChange : agreement.policyRelationChange;
  const id = agreement.id + (withdrawn ? '-fin' : '');
  const reaction = state.newsFeed.find(item => item.id === id)?.reaction;
  const pending = state.civic.pendingRepercussions.some(item => item.id === id);
  const involvement = reaction?.organizationReactions?.map(item => organizationById(state.civic, item.organizationId)?.name).filter(Boolean);
  const month = tradeMonth(state);
  const observed = month && activeAgreement(agreement, tradePolicyDate(month.closesOn))
    ? policyExposure(state, agreement) : undefined;
  return <div className="sanction-result">
    {!withdrawn && <p>{tradePolicyReason(agreement)}</p>}
    {agreement.accepted && <p>{withdrawn
      ? `Retirada el ${formatSpanishDateLong(agreement.cancelled!)}.`
      : `${agreement.effective > state.currentDate ? 'Entrará en vigor' : 'Entró en vigor'} el ${formatSpanishDateLong(agreement.effective)}. ${expired
        ? 'Venció' : 'Vence'} el ${formatSpanishDateLong(agreement.end)}.`}</p>}
    {points !== undefined && <p>Cambio inmediato de la relación bilateral{withdrawn ? ' al retirar la medida' : ''}: <strong>{relationPoints(points)}</strong>.</p>}
    {reaction ? <p>Repercusión pública registrada: <strong>{relationPoints(reaction.popularityChange)} de popularidad</strong>
      {involvement?.length ? `. Hubo reacciones de ${involvement.join(' y ')}.` : '.'}</p>
      : pending ? <p>La reacción pública se conocerá una vez transcurrido su plazo.</p> : null}
    {observed && month && <p>En {formatSpanishMonthLong(month.date)}, con la medida en vigor, el balance registró
      <strong> {valueUSD(observed.imports)}</strong> en compras y <strong>{valueUSD(observed.exports)}</strong> en ventas para ese intercambio.</p>}
    {navigation && <div className="sanction-links">
      <ProductMarketsLink product={agreement.product} navigation={navigation} />
      {navigation.openNews && state.newsFeed.some(item => item.id === id) && <button className="trade-link" type="button" onClick={() => navigation.openNews?.(id)}>
        Leer la noticia <ArrowRight size={14} aria-hidden="true" />
      </button>}
    </div>}
  </div>;
}
