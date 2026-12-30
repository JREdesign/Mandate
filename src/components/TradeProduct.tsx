import { useState, type ReactNode } from 'react';
import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, Factory, Flame, Fuel, Gem, Handshake, Microchip, Package, Plane, Wheat, Zap } from 'lucide-react';
import { canRequestAppointmentWith } from '../game/appointments';
import { internationalProblem, referenceContractVolume, suggestedSupplyTerm } from '../game/diplomacy/agreements';
import { ECONOMY_CONCEPTS } from '../game/concepts';
import { tradeProductActivities } from '../game/economy/activityReadings';
import { foreignExecutive } from '../game/foreignLeaders';
import { productMarkets, tradeProductReading, type TradeProductReading } from '../game/exchange/tradeReadings';
import type { DeliveryTerms, TradeIntent } from '../game/exchange/types';
import type { GameState, NewsReference } from '../game/types';
import { CountryChoice } from './CountryChoice';
import { DiplomaticRelation } from './DiplomaticRelation';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { MarketPriceIndex } from './MarketPriceIndex';
import { NationReference } from './NationReference';
import { commodityAmount } from './ResourcePanels';
import './productionTrade.css';
import './economicActivities.css';

export type NegotiateTrade = (partner: string, intent: TradeIntent) => void;

export function ProductIcon({ product, size = 22 }: { product: TradeProductReading; size?: number }) {
  const Icon = product.id === 'gas' ? Flame : product.id === 'electricidad' ? Zap
    : product.resourceCategory === 'energetico' ? Fuel : product.group === 'resource' ? Gem
      : product.id === 'viajes' ? Plane : product.sector === 'agricultura' ? Wheat : product.sector === 'tecnologia' ? Microchip
        : product.group === 'goods' ? Factory : Package;
  return <Icon size={size} aria-hidden="true" />;
}

export function tradeProductAmount(product: TradeProductReading, amount: number) {
  return product.unit ? commodityAmount(amount, product.unit) : `${quantity(amount, 2)} M USD de referencia`;
}

export function tradePercent(ratio: number) { return `${quantity(ratio * 100, 1)} %`; }

export function TradeFigure({ label, value, help, tone, note }: { label: string; value: ReactNode; help: string; tone?: string; note?: ReactNode }) {
  return <div className="trade-figure"><dt>{label}</dt><dd className={tone}>
    <Explain title={label} content={<span className="tooltip-copy">{help}</span>}>{value}</Explain>{note}
  </dd></div>;
}

function UnitPrice({ value, unit }: { value: number; unit: string }) {
  return <>{quantity(value, 3)} USD/{unit}</>;
}

export function ProductStatistics({ product, compact = false }: { product: TradeProductReading; compact?: boolean }) {
  const period = product.period ? `${product.period}. ` : '';
  const metric = (label: string, amount: number | undefined, help: string, tone?: string) => amount === undefined ? null
    : <TradeFigure label={label} value={tradeProductAmount(product, amount)} help={period + help} tone={tone} />;
  const unitExplanation = product.unit ? '' : ' Se valoran a los precios de referencia de la campaña.';
  return <dl className="trade-statistics">
    {metric(product.unit ? 'Producción mensual' : 'Producción comercializable', product.production,
      product.unit ? 'Cantidad producida dentro del país en el periodo.' : 'Producción de la actividad disponible para la venta en el balance de bienes y servicios.' + unitExplanation)}
    {metric('Demanda mensual', product.demand, 'Necesidades del país durante el mes. Incluye la demanda que quedó sin cubrir.' + unitExplanation)}
    {metric('Importaciones', product.imports, 'Compras al exterior registradas durante el mes.' + unitExplanation)}
    {metric('Exportaciones', product.exports, 'Ventas al exterior registradas durante el mes.' + unitExplanation)}
    {product.imports === undefined && product.importsValue !== undefined && <TradeFigure label="Importaciones" value={`${quantity(product.importsValue, 2)} M USD`}
      help={`${period}Valor del gasto nacional en este servicio en el extranjero.`} />}
    {product.exports === undefined && product.exportsValue !== undefined && <TradeFigure label="Exportaciones" value={`${quantity(product.exportsValue, 2)} M USD`}
      help={`${period}Valor de las compras de este servicio realizadas desde el extranjero.`} />}
    {product.referenceUSD !== undefined && product.unit && <TradeFigure label="Precio de referencia" value={<UnitPrice value={product.referenceUSD} unit={product.unit} />}
      help={`${period}Precio que usa el contrato de importación como referencia. Se expresa en dólares por unidad antes de los portes y aranceles.`} />}
    {product.priceIndex !== undefined && <div className="trade-figure"><dt>Precio de mercado</dt><dd>
      <MarketPriceIndex index={product.priceIndex} baseYear={product.priceBaseYear} period={product.period} />
    </dd></div>}
    {!compact && product.landedUSD !== undefined && product.unit && <TradeFigure label="Coste medio de importación" value={<UnitPrice value={product.landedUSD} unit={product.unit} />}
      help={`${period}Coste total de la importación dividido por las unidades compradas. Incluye los portes y los aranceles aplicados.`} />}
    {!compact && !!product.landedRatio && <TradeFigure label="Coste medio de importación" value={`${quantity(product.landedRatio, 3)} USD por dólar de referencia`}
      help={`${period}Valor pagado por las importaciones dividido por su volumen a precios de referencia. Recoge los precios, los portes y los aranceles aplicados.`} />}
  </dl>;
}

export function TradeDependency({ product }: { product: TradeProductReading }) {
  if (product.dependency === undefined) return null;
  return <div className="trade-dependency">
    <Explain title="Dependencia exterior" content={<span className="tooltip-copy">
      {product.period && `${product.period}. `}Parte de la demanda atendida con importaciones. Una cuota alta indica cuánto depende el abastecimiento del exterior.
    </span>}><span>Dependencia exterior</span> <strong>{tradePercent(product.dependency)}</strong></Explain>
    <meter min={0} max={1} value={product.dependency} aria-label="Cuota importada del consumo atendido" />
  </div>;
}

export function ProductNegotiationContext({ state, productId, partner, direction, onProduct }: {
  state: GameState; productId: string; partner: string; direction: DeliveryTerms['direction']; onProduct?: () => void;
}) {
  const product = tradeProductReading(state, productId);
  const unit = product?.unit;
  const volume = referenceContractVolume(state, partner, productId, direction);
  const period = state.nations[state.playerNationId].name;
  return <aside className="trade-product-context" aria-label="Información económica del producto">
    <header><h3>{product?.name ?? 'Suministro'}</h3><span>{period}{product?.period && ` · ${product.period}`}</span></header>
    {product && <><ProductStatistics product={product} compact /><TradeDependency product={product} /></>}
    {volume > 0 && <dl className="trade-route-reference"><TradeFigure label={`Referencia de la ruta con ${state.nations[partner].name}`}
      value={unit ? commodityAmount(volume, unit) : `${quantity(volume, 2)} M USD de referencia`}
      help="Volumen mensual orientativo que usa la negociación. Parte de los intercambios registrados o de las capacidades que estima el mercado. La entrega efectiva depende de la oferta, la demanda y las restricciones del mes." />
      </dl>}
    {onProduct && product && <button className="trade-link" type="button" onClick={onProduct}>Consultar ficha del producto <ArrowRight size={15} aria-hidden="true" /></button>}
  </aside>;
}

function dealProblem(state: GameState, partner: string, intent: TradeIntent) {
  const actor = foreignExecutive(state.civic, partner)?.person;
  if (!canRequestAppointmentWith(state, actor)) return 'El gobernante de este país no está disponible para concertar una cita.';
  const term = suggestedSupplyTerm(state, partner, intent.product, intent.direction);
  return term ? internationalProblem(state, actor, term) : 'Por ahora el mercado no acredita capacidad para este intercambio.';
}

export function TradeProductSheet({ state, product, preferredPartner, preferredDirection, onReference, onNegotiate }: {
  state: GameState; product: TradeProductReading; preferredPartner?: string; preferredDirection?: DeliveryTerms['direction'];
  onReference?: (reference: NewsReference) => void; onNegotiate?: NegotiateTrade;
}) {
  const [direction, setDirection] = useState<DeliveryTerms['direction']>(() => preferredDirection
    ?? (productMarkets(product, 'importacion').length || !productMarkets(product, 'exportacion').length ? 'importacion' : 'exportacion'));
  const [search, setSearch] = useState(false);
  const [allMarkets, showAllMarkets] = useState(false);
  const [partner, choosePartner] = useState(preferredPartner ?? '');
  const incoming = direction === 'importacion';
  const markets = productMarkets(product, direction);
  const selectedMarket = markets.find(row => row.partner === preferredPartner);
  const visible = allMarkets ? markets : selectedMarket && markets.indexOf(selectedMarket) >= 5
    ? [...markets.slice(0, 4), selectedMarket] : markets.slice(0, 5);
  const intent = { product: product.id, direction };
  const candidates = search ? Object.values(state.nations).filter(nation => nation.id !== state.playerNationId && !dealProblem(state, nation.id, intent)) : [];
  const selected = candidates.find(row => row.id === partner);
  const activities = onReference ? tradeProductActivities(state, product.id) : [];
  const begin = (id: string) => onNegotiate?.(id, intent);
  return <article className="trade-product-sheet" aria-label={`Ficha de ${product.name}`}>
    <header className="trade-heading"><ProductIcon product={product} size={34} /><div>
      <h2>{product.name}</h2><p>{[product.classification, product.period].filter(Boolean).join(' · ')}</p>
    </div></header>
    <section className="trade-sheet-reading" aria-label="Situación nacional">
      <div><h3>Situación nacional</h3><ProductStatistics product={product} /></div>
      <div className="trade-supply">
        <h3>Abastecimiento y capacidad</h3><TradeDependency product={product} />
        <dl className="trade-statistics">
          {product.deficit !== undefined && <TradeFigure label="Demanda sin cubrir" value={tradeProductAmount(product, product.deficit)} tone={product.deficit > 0 ? 'trade-alert' : undefined}
            help={`${product.period}. Parte de la demanda que quedó sin atender tras contabilizar la producción y las importaciones.`} />}
          {product.unused !== undefined && <TradeFigure label={product.unit ? 'Oferta sin utilizar' : 'Producción sin vender'} value={tradeProductAmount(product, product.unused)}
            help={`${product.period}. Oferta que quedó sin colocar tras cubrir las ventas nacionales y las exportaciones. La posibilidad de exportarla depende de la demanda y del acceso a otros mercados.`} />}
          {product.availableMW !== undefined && <TradeFigure label="Potencia disponible" value={`${quantity(product.availableMW, 0)} MW`}
            help={`${product.period}. Potencia de generación disponible según el estado de las centrales y las condiciones operativas. Se mide en megavatios.`} />}
        </dl>
        {product.deficit === undefined && product.dependency === undefined && <p className="civic-muted">El balance registra el valor del intercambio de este servicio.</p>}
      </div>
    </section>
    {!!activities.length && <section className="trade-product-activities" aria-label="Actividades económicas relacionadas">
      <h3><Explain title="Producto y actividad" content={`${ECONOMY_CONCEPTS.product} ${ECONOMY_CONCEPTS.activity}`}>Actividades relacionadas</Explain></h3>
      {product.id === 'viajes' && <p className="civic-muted">El gasto de los visitantes se reparte entre estas actividades.</p>}
      <ul>{activities.map(({ activity }) => <li key={activity.id}><button className="trade-link" type="button" aria-haspopup="dialog"
        onClick={() => onReference?.({ kind: 'economic-activity', id: activity.id })}>{activity.name} <ArrowRight size={14} aria-hidden="true" /></button></li>)}</ul>
    </section>}
    <section className="trade-markets" aria-label="Mercados internacionales">
      <header><h3>Mercados internacionales</h3><div className="trade-segment" role="group" aria-label="Sentido del intercambio">
        <button type="button" aria-pressed={incoming} onClick={() => { setDirection('importacion'); showAllMarkets(false); }}><ArrowDownToLine size={15} aria-hidden="true" /> Proveedores</button>
        <button type="button" aria-pressed={!incoming} onClick={() => { setDirection('exportacion'); showAllMarkets(false); }}><ArrowUpFromLine size={15} aria-hidden="true" /> Compradores</button>
      </div></header>
      {visible.length ? <ul className="trade-markets-list">{visible.map(row => {
        const nation = state.nations[row.partner];
        if (!nation) return null;
        const problem = onNegotiate && dealProblem(state, row.partner, intent);
        const amount = product.unit ? commodityAmount(row.volume, product.unit) : `${quantity(row.volume, 2)} M USD`;
        return <li key={row.partner} data-selected={preferredPartner === row.partner || undefined}>
          <div className="trade-partner-identity"><NationReference nation={nation} onReference={onReference} /><DiplomaticRelation state={state} nationId={row.partner} showAlliance={false} /></div>
          <div className="trade-partner-flow"><Explain title={`Intercambio con ${nation.name}`} content={`${product.period}. La barra representa la cuota de este país en el total ${incoming ? 'importado' : 'exportado'} de este producto.`}>
            <strong>{amount}</strong> <span>{tradePercent(row.share)}</span>
            <meter min={0} max={1} value={row.share} aria-label={`Cuota de ${nation.name}`} />
          </Explain>{row.unitCost !== undefined && product.unit && <Explain title={incoming ? 'Coste medio registrado' : 'Ingreso medio registrado'}
            content={`${product.period}. Divide el valor atribuido a este intercambio por las unidades registradas. ${incoming ? 'El coste incluye los portes y aranceles aplicados.' : 'Es el ingreso medio de las ventas registradas.'}`}>
            <span className="trade-unit-price"><UnitPrice value={row.unitCost} unit={product.unit} /></span>
          </Explain>}</div>
          {onNegotiate && (!problem ? <button type="button" className="treasury-action" aria-label={`Negociar con ${nation.name}`} onClick={() => begin(row.partner)}>
            <Handshake size={16} aria-hidden="true" /> Negociar</button> : <Explain title={`Negociación con ${nation.name}`} content={problem}><span className="trade-unavailable">Por ahora, no disponible</span></Explain>)}
        </li>;
      })}</ul> : <p className="civic-muted">{incoming ? 'Aún no constan compras a proveedores extranjeros en el último balance.' : 'Aún no constan ventas a compradores extranjeros en el último balance.'}</p>}
      {markets.length > 5 && <button className="trade-link" type="button" aria-expanded={allMarkets} onClick={() => showAllMarkets(value => !value)}>
        {allMarkets ? 'Mostrar los principales mercados' : `Ver los ${markets.length} ${incoming ? 'proveedores' : 'compradores'} del balance`}
      </button>}
      {onNegotiate && product.id !== 'viajes' && <div className="trade-other-market">
        <button type="button" className="trade-link" aria-expanded={search} onClick={() => setSearch(!search)}>{visible.length ? 'Buscar otro socio comercial' : 'Buscar un socio comercial'} <ArrowRight size={15} aria-hidden="true" /></button>
        {search && (candidates.length ? <div className="trade-market-search"><CountryChoice label="País con el que negociar" countries={candidates} value={selected?.id ?? ''} onChange={choosePartner} />
          <button type="button" className="treasury-action treasury-primary" disabled={!selected} onClick={() => selected && begin(selected.id)}>Solicitar reunión</button></div>
          : <p className="civic-muted">Ahora mismo no hay un país disponible con el que negociar esta operación.</p>)}
      </div>}
    </section>
  </article>;
}
