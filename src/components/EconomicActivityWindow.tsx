import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Building2, ChartNoAxesCombined, Factory, Globe2, MapPinned, type LucideIcon } from 'lucide-react';
import { ECONOMY_CONCEPTS, economyBalancePeriod } from '../game/concepts';
import { economicActivityReading } from '../game/economy/activityReadings';
import { SECTOR_LABELS } from '../game/economy/activities';
import { productName } from '../game/exchange/catalog';
import { policyMarketReference } from '../game/exchange/policy';
import { businessTerritory } from '../game/enterprises/queries';
import { formatPct } from '../game/nationState';
import type { GameState } from '../game/types';
import { ActivityIcon } from './EconomicActivityIcons';
import { EconomicFactor, EconomyDetail } from './EconomyReadings';
import { CompanyDirectory, type BusinessNavigation } from './EnterprisePanels';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { CompositionBar, RankingBars } from './NationVisuals';
import { TradeFigure, tradePercent } from './TradeProduct';
import './economicActivities.css';

type Reading = NonNullable<ReturnType<typeof economicActivityReading>>;
type View = 'profile' | 'companies' | 'products' | 'territory' | 'history';
const names = { companies: 'Empresas', products: 'Producción y comercio', territory: 'Regiones productoras', history: 'Evolución económica' } as const;
const regionColors = ['#8bb2c9', '#acc790', '#c4a878', '#b69abc', '#789b9c'];
const usd = (billions: number) => `${quantity(billions * 1_000, 1)} M USD`;
const headcount = (people: number) => quantity(people, 0);

function ActivityTerritory({ reading, regionalFocus, openRegion, openAll }: {
  reading: Reading; regionalFocus?: string; openRegion: (id: string) => void; openAll?: (button: HTMLElement) => void;
}) {
  const value = reading.figures?.valueAdded ?? 0;
  const total = value > 0 ? value : reading.employed ?? 0;
  const label = value > 0 ? 'Parte del valor añadido nacional de esta actividad' : 'Parte del empleo nacional de esta actividad';
  const rows = reading.rows.map((row, i) => ({ ...row, color: regionColors[i % regionColors.length],
    share: (value > 0 ? row.valueAdded : row.employed) / total })).filter(row => row.share > 0);
  if (!total || !rows.length) return null;
  const focused = rows.find(row => row.regionId === regionalFocus);
  const shown = !openAll || rows.length <= 5 ? rows : focused && rows.indexOf(focused) >= 4 ? [...rows.slice(0, 3), focused] : rows.slice(0, 4);
  const remainder = Math.max(0, 1 - shown.reduce((sum, row) => sum + row.share, 0));
  const otherName = `Otras ${rows.length - shown.length} regiones`;
  return <section className="activity-section">
    <h3>Distribución territorial</h3>
    <p>{label}</p>
    {openAll && <CompositionBar large={false} showLegend={false} segments={[
      ...shown.map(row => ({ id: row.regionId, label: row.name, share: row.share * 100, color: row.color })),
      ...(remainder > .000001 ? [{ id: 'otras', label: otherName, share: remainder * 100, color: '#596c77' }] : []),
    ]} />}
    <ul className="activity-region-list">{shown.map(row => <li key={row.regionId} data-highlight={row.regionId === regionalFocus || undefined}>
      <button className="trade-link" type="button" onClick={() => openRegion(row.regionId)}>
        <i style={{ backgroundColor: row.color }} aria-hidden="true" /> {row.name}
      </button>
      <Explain title={label} content={value > 0 ? `${usd(row.valueAdded)} a precios de referencia y a ritmo anual, divididos por el valor añadido nacional de la actividad.`
        : `${headcount(row.employed)} ocupados, divididos por el empleo nacional de la actividad.`}>
        <strong>{tradePercent(row.share)}</strong>
      </Explain>
    </li>)}
    {!!openAll && remainder > .000001 && <li><button className="trade-link" type="button" data-activity-view="regions" onClick={event => openAll(event.currentTarget)}>
      <i style={{ backgroundColor: '#596c77' }} aria-hidden="true" /> {otherName}
    </button><strong>{tradePercent(remainder)}</strong></li>}</ul>
  </section>;
}

export function EconomicActivityWindow({ state, activityId, regionalFocus, navigation, suspended, onClose }: {
  state: GameState; activityId: string; regionalFocus?: string; navigation: BusinessNavigation; suspended?: boolean; onClose: () => void;
}) {
  const [view, setView] = useState<View>('profile');
  const content = useRef<HTMLDivElement>(null);
  const origin = useRef<string>(undefined);
  const scrollBefore = useRef(0);
  useLayoutEffect(() => {
    const body = content.current?.closest('.treasury-dialog-body');
    if (body) body.scrollTop = view === 'profile' ? scrollBefore.current : 0;
    if (view === 'profile' && origin.current) {
      const control = content.current?.querySelector<HTMLElement>(`[data-activity-view="${CSS.escape(origin.current)}"]`);
      control?.focus({ preventScroll: true });
    }
  }, [view]);
  const reading = useMemo(() => economicActivityReading(state, activityId), [state.territorialEconomy, state.exchange?.products, activityId]);
  if (!reading) return null;
  const { definition, figures, presence, output, markets, inputs, period, utilisation } = reading;
  const name = definition.name;
  const balance = economyBalancePeriod(period);
  const nation = state.nations[state.playerNationId];
  const openRegion = (id: string) => navigation.reference({ kind: 'region', id });
  const openProduct = (id: string) => navigation.openProductionTrade ? navigation.openProductionTrade(id) : navigation.reference(policyMarketReference(id));
  const openView = (next: View, button: HTMLElement) => {
    origin.current = button.dataset.activityView;
    scrollBefore.current = content.current?.closest('.treasury-dialog-body')?.scrollTop ?? 0;
    setView(next);
  };
  const available: { key: Exclude<View, 'profile'>; icon: LucideIcon; subtitle: string }[] = [
    ...(state.enterprises ? [{ key: 'companies' as const, icon: Building2, subtitle: 'Tejido empresarial y empresas destacadas' }] : []),
    ...(markets.length ? [{ key: 'products' as const, icon: Globe2, subtitle: 'Productos y mercados vinculados' }] : []),
    ...(presence ? [{ key: 'territory' as const, icon: MapPinned, subtitle: 'Distribución entre las regiones' }] : []),
    ...(presence && period ? [{ key: 'history' as const, icon: ChartNoAxesCombined, subtitle: 'Variación mensual del valor añadido' }] : []),
  ];
  const companyTotal = view === 'companies' ? businessTerritory(state, { activityId }) : undefined;
  return <EconomyDetail title={view === 'profile' ? 'Actividad económica' : names[view]} subtitle={view === 'profile' ? undefined : name}
    icon={Factory} onClose={onClose} suspended={suspended}>
    <div ref={content} className="activity-profile">
      {view !== 'profile' && <button className="trade-link trade-return" type="button" onClick={() => setView('profile')}>
        <ArrowLeft size={15} aria-hidden="true" /> Volver a la ficha de actividad
      </button>}
      {view === 'profile' && <>
        <header className="trade-heading activity-profile-heading">
          <div className="activity-emblem"><ActivityIcon definition={definition} size={34} /></div>
          <div><small><Explain title="Actividad económica" content={ECONOMY_CONCEPTS.activity}>{SECTOR_LABELS[definition.sector]}</Explain></small>
            <h2>{name}</h2><p>{nation.name} · {balance}</p></div>
        </header>
        {presence ? <dl className="trade-overview-numbers activity-numbers">
          <TradeFigure label="Valor añadido a ritmo anual" value={usd(figures!.valueAdded)}
            help={`${balance}. ${ECONOMY_CONCEPTS.valueAdded} Se expresa a precios de referencia y a ritmo anual.`} />
          <TradeFigure label="Personas ocupadas" value={headcount(reading.employed!)}
            help={`${balance}. Personas que trabajan en esta actividad en todo el país. Incluye el empleo del tejido agregado y de las empresas destacadas.`} />
          {period && <TradeFigure label="Variación mensual del valor añadido" value={formatPct(figures!.growth, 2, true)}
            tone={figures!.growth < -.005 ? 'trade-alert' : figures!.growth > .005 ? 'trade-positive' : undefined}
            help={`${balance}. Media de las variaciones de las regiones, ponderadas por el valor añadido de la actividad en cada una. Las actividades sin referencia anterior no aportan variación.`} />}
        </dl> : <p className="trade-opening-note">El balance nacional no registra producción ni empleo en esta actividad.
          {nation.technology < definition.minTechnology && ` Para desarrollarla hace falta alcanzar un nivel tecnológico de ${definition.minTechnology} sobre 100.`}
          {markets.length > 0 && ' Puedes consultar los intercambios que sí registra el mercado.'}</p>}
        {presence && (utilisation !== undefined || !!reading.posts || reading.supply !== undefined) && <section className="activity-section">
          <h3>Situación productiva</h3>
          <dl>
            {utilisation !== undefined && <EconomicFactor label="Capacidad en uso" displayValue={tradePercent(utilisation)} ratio={utilisation}
              help={`${balance}. Divide el valor añadido efectivo por el que podría generar la capacidad de la actividad a su productividad actual. Resume los efectos de la demanda, el personal y los suministros.`} />}
            {!!reading.posts && <EconomicFactor label="Puestos cubiertos" displayValue={tradePercent(reading.employed! / reading.posts)} ratio={reading.employed! / reading.posts}
              help={`${balance}. ${headcount(reading.employed!)} ocupados de ${headcount(reading.posts)} puestos declarados. Los puestos restantes son vacantes.`} />}
            {reading.supply !== undefined && <EconomicFactor label="Producción que permiten los suministros" displayValue={tradePercent(reading.supply)} ratio={reading.supply}
              help={`${balance}. Compara el valor añadido que permiten los suministros con el que admitirían la demanda, la capacidad y el personal si se cubrieran esos suministros.`} />}
          </dl>
        </section>}
        {presence && <ActivityTerritory reading={reading} regionalFocus={regionalFocus} openRegion={openRegion} openAll={button => openView('territory', button)} />}
        {(output.length > 0 || inputs.length > 0) && <section className="activity-section">
          <h3>De los suministros a la producción</h3>
          <div className="activity-flow">
            {!!inputs.length && <><div><h4>Suministros que tiene en cuenta el modelo</h4>
              <ul>{inputs.map(({ product, canOpen }) => <li key={product}>{canOpen ? <button className="trade-link" type="button" onClick={() => openProduct(product)}>
                {productName(product)}</button> : productName(product)}</li>)}</ul></div><ArrowRight size={21} aria-hidden="true" /></>}
            <div className="activity-flow-main"><h4>Actividad económica</h4><strong>{name}</strong></div>
            {!!output.length && <><ArrowRight size={21} aria-hidden="true" /><div><h4>Producción representada</h4>
              <ul>{output.map(product => <li key={product}>{markets.includes(product) ? <button className="trade-link" type="button" onClick={() => openProduct(product)}>
                {productName(product)}</button> : productName(product)}</li>)}</ul>
              <small>{output.some(product => product.startsWith('act/')) ? 'El balance reúne los bienes o servicios de esta actividad en un solo grupo.'
                : 'El balance físico reúne la producción del país para cada recurso.'}</small>
            </div></>}
          </div>
        </section>}
        {!!available.length && <section className="activity-section">
          <h3>Explorar actividad</h3>
          <nav className="trade-overview-nav activity-navigation" aria-label="Explorar actividad">{available.map(({ key, icon: Icon, subtitle }) =>
            <button type="button" key={key} data-activity-view={key} onClick={event => key === 'products' && markets.length === 1
              ? openProduct(markets[0]) : openView(key, event.currentTarget)}>
              <Icon size={20} aria-hidden="true" /><span><strong>{names[key]}</strong><small>{subtitle}</small></span><ArrowRight size={14} aria-hidden="true" />
            </button>)}</nav>
        </section>}
      </>}
      {view === 'companies' && <>
        <p className="activity-company-context"><Explain title="Tejido empresarial" content={`${balance}. ${ECONOMY_CONCEPTS.businessFabric}`}>
          <strong>{headcount(companyTotal?.firms ?? 0)}</strong> empresas registradas en esta actividad
        </Explain></p>
        <CompanyDirectory state={state} navigation={navigation} initialActivityId={activityId}
          onActivity={id => id === activityId ? setView('profile') : navigation.reference({ kind: 'economic-activity', id })} />
      </>}
      {view === 'products' && <ul className="activity-market-list">{markets.map(product => <li key={product}>
        <button className="trade-link" type="button" onClick={() => openProduct(product)}>{productName(product)} <ArrowRight size={15} aria-hidden="true" /></button>
        {product === 'viajes' && reading.travel && <p>La demanda de los visitantes incluye servicios de esta actividad. El balance reúne el gasto de todo el viaje.</p>}
      </li>)}</ul>}
      {view === 'territory' && <ActivityTerritory reading={reading} regionalFocus={regionalFocus} openRegion={openRegion} />}
      {view === 'history' && <section className="activity-section">
        <h3>{balance}</h3>
        <p>El balance conserva la última variación mensual por región de esta actividad. La evolución de los sectores completos puede consultarse en Estado de la nación.</p>
        <RankingBars items={reading.rows.filter(row => row.valueAdded > 0).map(row => ({
          id: row.regionId, label: row.name, value: Math.abs(row.activity.growth), displayValue: formatPct(row.activity.growth, 2, true),
          tooltip: 'Variación regional del valor añadido real respecto al balance anterior, cuando el motor dispone de una base de comparación.',
          onSelect: () => openRegion(row.regionId),
        }))} color="#89a9bb" />
      </section>}
    </div>
  </EconomyDetail>;
}
