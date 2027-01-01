import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Factory, Globe2, Layers3, Search, Tags, Zap } from 'lucide-react';
import { formatSpanishMonthLong } from '../game/concepts';
import { catalogueFocusSector } from '../game/nationState';
import { SECTOR_LABELS } from '../game/economy/activities';
import { orderProduction, tradeMonth, tradeProductIds, tradeProductReading, type ProductionOrder, type TradeProductReading } from '../game/exchange/tradeReadings';
import { normalizeSearchText } from '../game/regions';
import type { GameState, NewsReference } from '../game/types';
import { ActivityCatalogue } from './ActivityCatalogue';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { MarketPriceIndex } from './MarketPriceIndex';
import { NationFlag } from './NationFlag';
import { ProductIcon, TradeFigure, TradeProductSheet, tradePercent, tradeProductAmount, type NegotiateTrade } from './TradeProduct';

type Catalogue = 'resources' | 'production' | 'prices';
const catalogueTitles = { resources: 'Recursos, bienes y servicios', production: 'Producción nacional', prices: 'Precios y suministros' } as const;
const filters = [['all', 'Todos'], ['resource', 'Recursos'], ['goods', 'Bienes'], ['service', 'Servicios']] as const;
type ProductFilter = typeof filters[number][0];

export function ProductionTrade({ state, focus, onReference, onNegotiate, onMarkets }: {
  state: GameState; focus?: string; onReference?: (reference: NewsReference) => void; onNegotiate?: NegotiateTrade; onMarkets: () => void;
}) {
  const [initialProduct, preferredPartner, initialDirection] = focus?.split(':') ?? [];
  const initialSector = catalogueFocusSector(initialProduct);
  const preferredDirection = initialDirection === 'importacion' || initialDirection === 'exportacion' ? initialDirection : undefined;
  const [selected, select] = useState<string | undefined>(initialSector ? undefined : initialProduct);
  const [catalogue, setCatalogue] = useState<Catalogue>();
  const [query, search] = useState('');
  const [filter, setFilter] = useState<ProductFilter>('all');
  const [productionOrder, setProductionOrder] = useState<ProductionOrder>('higher');
  const [activitiesOpen, showActivities] = useState(!!initialSector);
  const [sector, setSector] = useState(initialSector);
  const root = useRef<HTMLDivElement>(null);
  const positions = useRef<Record<string, number>>({});
  const returnTo = useRef<string>(undefined);
  const products = useMemo(() => tradeProductIds(state).flatMap(id => tradeProductReading(state, id) ?? []), [state]);
  const product = products.find(item => item.id === selected);
  const route = product?.id ?? (activitiesOpen ? 'activities' : catalogue ?? 'overview');
  useLayoutEffect(() => {
    const pane = root.current?.closest('.ns-content');
    if (pane instanceof HTMLDivElement) pane.scrollTop = positions.current[route] ?? 0;
    if (!product && returnTo.current) root.current?.querySelector<HTMLElement>(`[data-product-link="${CSS.escape(returnTo.current)}"]`)?.focus({ preventScroll: true });
  }, [route, product?.id]);

  const remember = () => {
    const pane = root.current?.closest('.ns-content');
    positions.current[route] = pane?.scrollTop ?? 0;
  };
  const openProduct = (id: string, control: HTMLElement) => {
    remember();
    returnTo.current = control.dataset.productLink;
    positions.current[id] = 0;
    select(id);
  };
  const openCatalogue = (mode: Catalogue) => {
    remember();
    search('');
    setFilter('all');
    positions.current[mode] = 0;
    setCatalogue(mode);
  };
  const home = state.nations[state.playerNationId];
  const month = tradeMonth(state);
  const exposure = (row: TradeProductReading) => (row.dependency ?? 0) * (row.importsValue ?? 1);
  const dependencies = products.filter(row => (row.dependency ?? 0) >= .5 && (row.imports ?? 0) > 0)
    .sort((a, b) => exposure(b) - exposure(a)).slice(0, 3);
  const exporters = products.filter(row => (row.exportsValue ?? 0) > 0).sort((a, b) => b.exportsValue! - a.exportsValue!).slice(0, 3);
  const producers = products.filter(row => row.group !== 'resource' && (row.production ?? 0) > 0)
    .sort((a, b) => b.production! - a.production!).slice(0, 2);

  const catalogueLine = (row: TradeProductReading) => {
    if (catalogue === 'prices') return row.referenceUSD !== undefined && row.unit
      ? <Explain title="Precio de referencia" content={`${row.period ?? 'Estimación de partida'}. Referencia para comprar este recurso antes de portes y aranceles.`} focusable={false}>
        {quantity(row.referenceUSD, 3)} USD/{row.unit}
      </Explain> : row.priceIndex !== undefined ? <MarketPriceIndex index={row.priceIndex} baseYear={row.priceBaseYear} period={row.period} focusable={false} /> : undefined;
    if (catalogue === 'production') return row.production === undefined ? undefined : tradeProductAmount(row, row.production);
    return row.dependency === undefined ? undefined : `${tradePercent(row.dependency)} de dependencia`;
  };
  const catalogueProducts = catalogue === 'production' ? products.filter(row => row.production !== undefined)
    : catalogue === 'prices' ? products.filter(row => row.referenceUSD !== undefined || row.priceIndex !== undefined) : products;
  const matches = catalogue ? catalogueProducts.filter(row => (filter === 'all' || filter === row.group)
    && normalizeSearchText(`${row.name} ${row.classification ?? ''}`).includes(normalizeSearchText(query.trim())))
    .sort((a, b) => a.name.localeCompare(b.name, 'es')) : [];
  const groupLabels = { resource: 'Recurso o energía', goods: 'Bienes', service: 'Servicios' };
  const groupTitles = { resource: 'Recursos y energía', goods: 'Bienes', service: 'Servicios' };
  return <div ref={root} className="production-trade" data-nation-subfocus="produccion-comercio">
    {product ? <>
      <button type="button" className="trade-link trade-return" onClick={() => select(undefined)}><ArrowLeft size={16} aria-hidden="true" />
        {catalogue ? `Volver a ${catalogueTitles[catalogue].toLocaleLowerCase('es')}` : 'Volver a Producción y comercio'}</button>
      <TradeProductSheet key={product.id} state={state} product={product} preferredPartner={product.id === initialProduct ? preferredPartner : undefined}
        preferredDirection={product.id === initialProduct ? preferredDirection : undefined}
        onReference={onReference} onNegotiate={onNegotiate} />
    </> : activitiesOpen && onReference ? <>
      {sector && <header className="trade-heading"><Factory size={27} aria-hidden="true" /><div>
        <h2>{SECTOR_LABELS[sector]}</h2><p>Actividades económicas del sector</p>
      </div></header>}
      <ActivityCatalogue state={state} initialSector={sector} onReference={onReference} onBack={() => { showActivities(false); setSector(undefined); }} />
    </>
    : catalogue ? <section className="trade-catalogue" aria-label={catalogueTitles[catalogue]}>
      <button type="button" className="trade-link trade-return" onClick={() => setCatalogue(undefined)}><ArrowLeft size={16} aria-hidden="true" /> Volver a Producción y comercio</button>
      <header className="trade-heading"><Layers3 size={27} aria-hidden="true" /><div><h2>{catalogueTitles[catalogue]}</h2>
        <p>{month ? `Balance de ${formatSpanishMonthLong(month.date)}` : 'Datos de partida disponibles'}</p></div></header>
      <div className="trade-catalogue-tools">
        <label><Search size={16} aria-hidden="true" /> Buscar en el catálogo<input type="search" value={query} className="civic-select" placeholder="Nombre o actividad"
          onChange={event => search(event.currentTarget.value)} /></label>
        <div className="trade-segment" role="group" aria-label="Tipo de producto">{filters.filter(([id]) => id === 'all' || catalogueProducts.some(row => row.group === id)).map(([id, label]) =>
          <button key={id} type="button" aria-pressed={id === filter} onClick={() => setFilter(id)}>{label}</button>)}</div>
        {catalogue === 'production' && <label>Orden de producción<select className="civic-select" value={productionOrder}
          onChange={event => setProductionOrder(event.currentTarget.value as ProductionOrder)}>
          <option value="higher">Mayor producción</option><option value="lower">Menor producción</option><option value="name">Orden alfabético</option>
        </select></label>}
      </div>
      {catalogue === 'production' && productionOrder !== 'name' && <p className="production-order-help">
        Dentro de cada grupo, el orden usa el valor producido en USD a precios de referencia. Los recursos sin una valoración comparable se ordenan dentro de su unidad física.
      </p>}
      {matches.length ? (['resource', 'goods', 'service'] as const).map(group => {
        const rows = matches.filter(row => row.group === group);
        if (!rows.length) return null;
        const measures = catalogue === 'production' ? orderProduction(rows, productionOrder) : [{ measure: undefined, rows }];
        return <section className="trade-catalogue-group" key={group} aria-label={groupTitles[group]}>
          <h3>{groupTitles[group]}</h3>
          {measures.map(({ measure, rows }) => <div key={measure ?? 'alphabetical'}>
            {measure && (measures.length > 1 || measure !== 'value') && <h4 className="production-measure-name">
              {measure === 'value' ? 'Por valor de producción' : measure === 'unknown' ? 'Sin magnitud comparable' : `Cantidad producida en ${measure}`}
            </h4>}
            <ul className="trade-catalogue-list">{rows.map(row => {
              const reading = catalogueLine(row);
              const activityId = catalogue === 'production' && row.id.startsWith('act/') ? row.id.slice(4) : undefined;
              return <li key={row.id} className={activityId && onReference ? 'production-entry-with-activity' : undefined}>
                <button type="button" data-product-link={`catalogue/${row.id}`} onClick={event => openProduct(row.id, event.currentTarget)}>
                  <ProductIcon product={row} /><span><strong>{row.name}</strong><small>{row.classification ?? groupLabels[row.group]}</small></span>
                  {reading && <span className="trade-catalogue-value">{reading}
                    {measure === 'value' && row.unit && row.productionReferenceValue !== undefined && <small>
                      <Explain title="Valor de producción a precios de referencia" focusable={false}
                        content={`${row.period}. Multiplica la cantidad producida por el precio de partida del recurso, expresado en dólares. Permite comparar recursos sin mezclar unidades físicas ni usar el precio actual de importación.`}>
                        {quantity(row.productionReferenceValue, 2)} M USD de referencia
                      </Explain>
                    </small>}
                  </span>}<ArrowRight size={16} aria-hidden="true" />
                </button>
                {activityId && onReference && <button className="production-activity-link" type="button" aria-haspopup="dialog"
                  aria-label={`Consultar actividad de ${row.name}`} onClick={() => onReference({ kind: 'economic-activity', id: activityId })}>
                  <BriefcaseBusiness size={19} aria-hidden="true" />
                </button>}
              </li>;
            })}</ul>
          </div>)}
        </section>;
      }) : <p role="status">{catalogueProducts.length ? 'No hay resultados con esta búsqueda.' : 'El catálogo se completará al registrar el primer balance mensual.'}</p>}
    </section> : <section className="trade-overview" aria-label="Producción y comercio">
      <header className="trade-heading"><NationFlag nation={home} size="lg" showInfo={false} /><div>
        <h2>Producción y comercio</h2><p>{home.name} · {month ? `Balance de ${formatSpanishMonthLong(month.date)}` : 'Datos de partida disponibles'}</p>
      </div></header>
      {month ? <dl className="trade-overview-numbers">
        <TradeFigure label="Exportaciones" value={`${quantity(month.exports, 1)} M USD`} tone="trade-positive" help="Valor de los bienes y servicios vendidos al exterior durante el mes indicado, según el balance de comercio." />
        <TradeFigure label="Importaciones" value={`${quantity(month.imports, 1)} M USD`} help="Valor de los bienes y servicios comprados al exterior durante el mes indicado, según el balance de comercio." />
        <TradeFigure label="Saldo comercial" value={`${quantity(month.balance, 1)} M USD`} tone={month.balance < 0 ? 'trade-alert' : 'trade-positive'}
          help="Diferencia entre las exportaciones y las importaciones de bienes y servicios durante el mes. La cifra es positiva cuando se vende más de lo que se compra." />
      </dl> : <p className="trade-opening-note">El primer cierre mensual mostrará el valor de las compras y ventas al exterior. Ya puedes consultar los balances físicos de partida.</p>}
      <div className="trade-overview-columns">
        <section><h3><Explain title="Dependencias exteriores" content="La selección reúne productos para los que las importaciones cubren al menos la mitad de la demanda atendida. El orden tiene en cuenta esa proporción y el valor importado cuando ya hay un balance comercial.">Dependencias exteriores</Explain></h3>
          {dependencies.length ? <ul>{dependencies.map(row => <li key={row.id}>
            <button type="button" className="trade-overview-row" data-product-link={`dependency/${row.id}`} onClick={event => openProduct(row.id, event.currentTarget)}><ProductIcon product={row} />
              <span><strong>{row.name}</strong><meter aria-hidden="true" max={1} value={row.dependency} /></span>
              <b className="trade-alert">{tradePercent(row.dependency!)}</b><ArrowRight size={14} aria-hidden="true" />
            </button>
          </li>)}</ul> : <p className="civic-muted">Todavía no hay importaciones con las que calcular esta cuota.</p>}
          <button type="button" className="trade-link" onClick={() => openCatalogue('resources')}>Consultar recursos y productos <ArrowRight size={15} aria-hidden="true" /></button>
        </section>
        <section><h3><Explain title="Fortalezas exportadoras" content="Productos y actividades ordenados por el valor de sus ventas al exterior durante el último balance comercial.">Fortalezas exportadoras</Explain></h3>
          {exporters.length ? <ul>{exporters.map(row => <li key={row.id}>
            <button type="button" className="trade-overview-row" data-product-link={`export/${row.id}`} onClick={event => openProduct(row.id, event.currentTarget)}><ProductIcon product={row} />
              <strong>{row.name}</strong><b className="trade-positive">{quantity(row.exportsValue!, 1)} M USD</b><ArrowRight size={14} aria-hidden="true" />
            </button>
          </li>)}</ul> : <p className="civic-muted">A la espera del primer balance de exportaciones.</p>}
          {producers.length > 0 && <div className="trade-leading-industries"><span>Mayor producción comercializable</span>
            {producers.map(row => <button key={row.id} type="button" className="trade-link" data-product-link={`production/${row.id}`} onClick={event => openProduct(row.id, event.currentTarget)}>{row.name}</button>)}
          </div>}
        </section>
      </div>
      <nav className="trade-overview-nav" aria-label="Consultas de producción y comercio">
        <button type="button" onClick={() => openCatalogue('resources')}><Zap size={21} aria-hidden="true" /> Recursos, bienes y servicios</button>
        <button type="button" onClick={() => openCatalogue('production')}><Factory size={21} aria-hidden="true" /> Producción nacional</button>
        <button type="button" onClick={onMarkets}><Globe2 size={21} aria-hidden="true" /> Mercados internacionales</button>
        <button type="button" onClick={() => openCatalogue('prices')}><Tags size={21} aria-hidden="true" /> Precios y suministros</button>
      </nav>
      {state.territorialEconomy && onReference && <button className="activity-entrance" type="button" onClick={() => {
        remember();
        showActivities(true);
      }}><BriefcaseBusiness size={24} aria-hidden="true" /><span><strong>Actividades económicas</strong>
        <small>Qué producen nuestras actividades, dónde trabajan y a qué mercados llegan</small>
      </span><ArrowRight size={16} aria-hidden="true" /></button>}
    </section>}
  </div>;
}
