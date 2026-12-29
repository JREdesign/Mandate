import { ArrowRight } from 'lucide-react';
import { addMonths } from '../game/calendar';
import { formatSpanishMonthLong } from '../game/concepts';
import { tradeValue } from '../game/exchange/trade';
import { tradeProductReading } from '../game/exchange/tradeReadings';
import type { Period } from '../game/exchange/types';
import { formatUsdAbbrev } from '../game/nationState';
import { EconomyDelta } from './EconomyReadings';
import { Explain } from './Explain';
import { percent, quantity, usd } from './IndicatorCharts';
import { NationReference } from './NationReference';
import { CompositionBar, RankingBars } from './NationVisuals';
import type { View } from './TradePanel';
import { ProductIcon, TradeFigure } from './TradeProduct';

type SummaryProps = View & { period: Period; previous?: Period };
const imports = (p: Period) => p.goodsIn + p.servicesIn;
const exports = (p: Period) => p.goodsOut + p.servicesOut;
const balance = (p: Period) => exports(p) - imports(p);
const investment = (p: Period) => p.public + p.private + p.foreign;
const occupancy = (p: Period) => p.bedNights > 0 ? 100 * p.nights / p.bedNights : undefined;
const exactPeople = (count: number) => quantity(count, 0);
const signedMoney = (value: number) => formatUsdAbbrev(value, { currency: true, signed: true });

export function marketMonth(close: string) { return formatSpanishMonthLong(addMonths(close, -1)); }

function comparison(period: Period, previous: Period | undefined, read: (row: Period) => number | undefined, format?: (delta: number) => string) {
  const current = read(period);
  if (current === undefined || !previous || addMonths(previous.date, 1) !== period.date) return;
  return <EconomyDelta current={current} previous={read(previous)} period={marketMonth(previous.date)} format={format} />;
}

function CountryValues({ state, navigation, values, format, help }: View & {
  values: Record<string, number>; format: (value: number) => string; help: string;
}) {
  const rows = Object.entries(values).filter(([id, value]) => value > 0 && state.nations[id])
    .sort((a, b) => b[1] - a[1]);
  const sum = rows.reduce((total, [, value]) => total + value, 0);
  if (!sum) return <p className="civic-muted">El balance del mes aún no recoge flujos por país.</p>;
  return <ul className="economy-market-list">{rows.slice(0, 5).map(([id, value]) => <li key={id}>
    <NationReference nation={state.nations[id]} onReference={navigation.reference} />
    <Explain title={state.nations[id].name} content={`${help} ${percent(value / sum)} del total con origen identificado.`}>
      <strong>{format(value)}</strong><small> · {percent(value / sum)}</small>
    </Explain>
    <span className="economy-meter" aria-hidden="true"><span style={{ width: `${100 * value / sum}%` }} /></span>
  </li>)}</ul>;
}

export function TradeSummary({ state, navigation, period, previous, onProduct }: SummaryProps & { onProduct: (id: string) => void }) {
  const observed = marketMonth(period.date);
  const partners = new Map<string, { imports: number; exports: number }>();
  const products = state.exchange?.products ?? [];
  for (const product of products) for (const flow of product.partners) {
    if (!state.nations[flow.partner]) continue;
    const row = partners.get(flow.partner) ?? { imports: 0, exports: 0 };
    row.imports += flow.imports;
    row.exports += flow.exports;
    partners.set(flow.partner, row);
  }
  const flows = [...partners.entries()].sort((a, b) => (b[1].imports + b[1].exports) - (a[1].imports + a[1].exports)).slice(0, 4);
  const greatestFlow = flows[0] ? flows[0][1].imports + flows[0][1].exports : 0;
  const leading = products.map(product => ({ id: product.id, bought: tradeValue(product, 'imports'), sold: tradeValue(product, 'exports') }))
    .filter(row => row.bought + row.sold > 0).sort((a, b) => b.bought + b.sold - a.bought - a.sold).slice(0, 4);
  return <>
    <dl className="trade-overview-numbers">
      <TradeFigure label="Saldo comercial" value={signedMoney(balance(period))} tone={balance(period) < 0 ? 'trade-alert' : 'trade-positive'}
        help={`Exportaciones menos importaciones de bienes y servicios en ${observed}, a precios del mes.`}
        note={comparison(period, previous, balance, signedMoney)} />
      <TradeFigure label="Exportaciones" value={usd(exports(period))}
        help={`Ventas al exterior en ${observed}. Bienes por ${usd(period.goodsOut)} y servicios por ${usd(period.servicesOut)}, a precios del mes.`}
        note={comparison(period, previous, exports)} />
      <TradeFigure label="Importaciones" value={usd(imports(period))}
        help={`Compras al exterior en ${observed}. Bienes por ${usd(period.goodsIn)} y servicios por ${usd(period.servicesIn)}, a precios del mes.`}
        note={comparison(period, previous, imports)} />
    </dl>
    <div className="trade-overview-columns economy-trade-grid">
      <section><h3>Principales socios comerciales</h3>
        <div className="economy-flow-legend"><span><i />Importaciones</span><span><i />Exportaciones</span></div>
        {greatestFlow ? <ul className="economy-market-list">{flows.map(([id, flow]) => <li key={id}>
          <NationReference nation={state.nations[id]} onReference={navigation.reference} />
          <Explain title={`Comercio con ${state.nations[id].name}`} content={`En ${observed} compramos por ${usd(flow.imports)} y vendimos por ${usd(flow.exports)}. La barra compara el intercambio con el del primer socio.`}>
            <strong>{usd(flow.imports + flow.exports)}</strong>
          </Explain>
          <span className="economy-flow-meter economy-meter" aria-hidden="true">
            <span style={{ width: `${100 * flow.imports / greatestFlow}%` }} /><span style={{ width: `${100 * flow.exports / greatestFlow}%` }} />
          </span>
        </li>)}</ul> : <p className="civic-muted">El balance aún no recoge intercambios con socios.</p>}
      </section>
      <section><h3>Productos con mayor intercambio</h3>
        <ul className="economy-product-list">{leading.map(({ id, bought, sold }) => {
          const product = tradeProductReading(state, id);
          if (!product) return null;
          return <li key={id}><button type="button" className="trade-overview-row" onClick={() => onProduct(id)}>
            <ProductIcon product={product} size={19} /><span><strong>{product.name}</strong>
              <small>Compras {usd(bought)} · Ventas {usd(sold)}</small></span><ArrowRight size={14} aria-hidden="true" />
          </button></li>;
        })}</ul>
      </section>
    </div>
  </>;
}

export function TourismSummary({ state, navigation, period, previous }: SummaryProps) {
  const observed = marketMonth(period.date);
  const visitors = period.domestic + period.international;
  const lodging = occupancy(period);
  return <>
    <dl className="trade-overview-numbers">
      <TradeFigure label="Llegadas internacionales" value={exactPeople(period.international)}
        help={`Viajes de visitantes del exterior al país en ${observed}. Una persona puede realizar varios viajes.`}
        note={comparison(period, previous, row => row.international)} />
      <TradeFigure label="Ingresos de visitantes extranjeros" value={usd(period.foreignSpend)}
        help={`Gasto de los visitantes del exterior dentro del país en ${observed}, valorado en dólares corrientes.`}
        note={comparison(period, previous, row => row.foreignSpend)} />
      <TradeFigure label="Ocupación de plazas" value={lodging === undefined ? 'Sin plazas registradas' : `${quantity(lodging)} %`}
        help={`Pernoctaciones de ${observed} divididas por las plazas disponibles a lo largo del mismo mes. Incluye estancias de residentes y visitantes extranjeros.`}
        note={comparison(period, previous, occupancy, value => `${value > 0 ? '+' : ''}${quantity(value)} pp`)} />
    </dl>
    <div className="trade-overview-columns">
      <section><h3>Principales mercados turísticos</h3>
        <CountryValues state={state} navigation={navigation} values={state.exchange?.tourism?.sources ?? {}}
          format={exactPeople} help={`Llegadas registradas desde este país en ${observed}.`} />
      </section>
      <section><h3>Estancias en el país</h3>
        {visitors > 0 && <div className="economy-composition"><CompositionBar segments={[
          { id: 'residents', label: 'Viajes de residentes', color: '#789cb4', share: 100 * period.domestic / visitors, exactLabel: `${exactPeople(period.domestic)} llegadas en ${observed}` },
          { id: 'international', label: 'Llegadas del exterior', color: '#b7a074', share: 100 * period.international / visitors, exactLabel: `${exactPeople(period.international)} llegadas en ${observed}` },
        ]} /></div>}
        <dl className="economy-secondary-readings">
          <TradeFigure label="Pernoctaciones" value={exactPeople(period.nights)} help={`Noches de viajeros en alojamientos del país en ${observed}.`} />
          {visitors > 0 && <TradeFigure label="Estancia media" value={`${quantity(period.nights / visitors)} noches`}
            help={`Pernoctaciones divididas por las llegadas de residentes y visitantes extranjeros en ${observed}.`} />}
          <TradeFigure label="Gasto turístico en el país" value={usd(period.spending)}
            help={`Gasto de residentes y visitantes extranjeros durante sus estancias en el país en ${observed}.`} />
          <TradeFigure label="Gasto de residentes en el exterior" value={usd(period.outgoing)}
            help={`Gasto de los residentes en sus viajes al extranjero durante ${observed}. Se contabiliza como importación de servicios.`} />
        </dl>
      </section>
    </div>
  </>;
}

export function InvestmentSummary({ state, navigation, period, previous }: SummaryProps) {
  const observed = marketMonth(period.date);
  const capital = state.exchange?.investment;
  const executed = investment(period);
  const regions = Object.entries(capital?.regions ?? {}).filter(([id, value]) => value > 0 && state.territorialEconomy?.regions[id])
    .sort((a, b) => b[1] - a[1]);
  const funding = [
    { id: 'publica', label: 'Pública', color: '#779bb1', value: period.public },
    { id: 'privada', label: 'Privada nacional', color: '#b8a47a', value: period.private },
    { id: 'exterior', label: 'Extranjera', color: '#a3bf90', value: period.foreign },
  ];
  return <>
    <dl className="trade-overview-numbers">
      <TradeFigure label="Inversión ejecutada" value={usd(executed)} help={`Capital público, privado nacional y extranjero aplicado a inversiones en ${observed}.`}
        note={comparison(period, previous, investment)} />
      <TradeFigure label="Financiación nacional" value={usd(period.public + period.private)}
        help={`Formaron parte del balance de ${observed} ${usd(period.public)} de inversión pública y ${usd(period.private)} de inversión privada nacional.`}
        note={comparison(period, previous, row => row.public + row.private)} />
      <TradeFigure label="Aporte exterior" value={usd(period.foreign)}
        help={`Capital extranjero que se aplicó a inversiones en el país en ${observed}. Los compromisos pendientes se consultan en Implantaciones.`}
        note={comparison(period, previous, row => row.foreign)} />
    </dl>
    <div className="trade-overview-columns">
      <section>
        {executed > 0 && <><h3>Cómo se financia la inversión</h3><div className="economy-composition">
          <CompositionBar segments={funding.map(row => ({ ...row, share: 100 * row.value / executed, exactLabel: `${usd(row.value)} en ${observed}` }))} />
        </div></>}
        <h3>Origen del capital extranjero</h3>
        <CountryValues state={state} navigation={navigation} values={capital?.origins ?? {}} format={usd}
          help={`Inversión financiada desde este país y aplicada en ${observed}.`} />
      </section>
      <section><h3>Principales destinos territoriales</h3>
        {regions.length ? <RankingBars items={regions.slice(0, 5).map(([id, value]) => ({
          id, label: state.territorialEconomy!.regions[id].name, value, displayValue: usd(value),
          tooltip: `Inversión ejecutada en la región en ${observed}. La barra compara su importe con el del primer destino.`,
          onSelect: () => navigation.reference({ kind: 'region', id }),
        }))} /> : <p className="civic-muted">El balance aún no recoge inversión con destino territorial.</p>}
        <dl className="economy-secondary-readings">
          <TradeFigure label="Capital repatriado" value={usd(period.returned)}
            help={`Dividendos y retiradas de capital que salieron del país en ${observed}.`} />
        </dl>
      </section>
    </div>
  </>;
}
