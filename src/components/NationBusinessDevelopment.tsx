import { useMemo, useState } from 'react';
import { Building2, ChartNoAxesCombined, Factory, Landmark, MapPinned, TrendingUp } from 'lucide-react';
import { addMonths, formatCalendarDateShort } from '../game/calendar';
import { formatSpanishMonthLong } from '../game/concepts';
import { latestEconomy } from '../game/economy/accounts';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import type { ActivityFigures } from '../game/economy/queries';
import { ECONOMIC_SECTORS } from '../game/economy/types';
import { businessTerritory } from '../game/enterprises/queries';
import { formatInteger, formatPct, formatScore, SECTOR_PALETTE } from '../game/nationState';
import { yearAtClose } from '../game/statisticalHistory';
import type { GameState, NewsReference } from '../game/types';
import { developmentHelp } from './DevelopmentExplanation';
import { EconomyActions, EconomyDelta, EconomyDetail, EconomyOverview } from './EconomyReadings';
import { BusinessHistoryTable } from './EnterprisePanels';
import { quantity, usd } from './IndicatorCharts';
import { CompositionBar, HistoryChart, RankingBars } from './NationVisuals';
import { TradeFigure } from './TradeProduct';

type ReadingProps = { state: GameState; suspended?: boolean };
const changeInPoints = (delta: number) => `${delta > 0 ? '+' : ''}${quantity(delta)} puntos`;

export function NationBusinessReading({ state, suspended, openCompanies }: ReadingProps & { openCompanies?: () => void }) {
  const { enterprises, territorialEconomy } = state;
  const [detail, setDetail] = useState<'history' | 'public'>();
  const figures = useMemo(() => businessTerritory(state), [enterprises, territorialEconomy]);
  const sectors = useMemo(() => {
    const counts = Object.fromEntries(ECONOMIC_SECTORS.map(sector => [sector, 0]));
    for (const [region, cells] of Object.entries(enterprises?.cells ?? {})) {
      for (const [id, cell] of Object.entries(cells)) {
        const activity = ACTIVITY_BY_ID[id];
        if (activity && territorialEconomy?.regions[region]?.activities[id]) counts[activity.sector] += cell.firms;
      }
    }
    return ECONOMIC_SECTORS.map(id => ({
      id, label: SECTOR_PALETTE[id].label, color: SECTOR_PALETTE[id].color, count: counts[id],
    })).filter(row => row.count > 0).sort((a, b) => b.count - a.count);
  }, [enterprises?.cells, territorialEconomy?.regions]);
  if (!enterprises) return null;
  const openingDate = territorialEconomy?.history.initial.date;
  const monthly = enterprises.history.monthly.filter(row => row.date !== openingDate);
  const record = monthly.at(-1), previous = monthly.at(-2);
  const date = record && formatSpanishMonthLong(addMonths(record.date, -1));
  const base = date ? `Balance de ${date}` : 'Estimación de partida';
  const previousMonth = record && previous && addMonths(previous.date, 1) === record.date
    ? formatSpanishMonthLong(addMonths(previous.date, -1)) : undefined;
  const employment = record?.employment ?? figures.employment;
  const firms = record?.firms ?? figures.firms;
  const net = record ? record.births - record.closures : 0;
  const total = sectors.reduce((sum, row) => sum + row.count, 0);
  const fiscal = record?.fiscal;

  return <>
    <EconomyOverview title="Empresas" icon={Building2} period={base}>
      <dl className="trade-overview-numbers">
        <TradeFigure label="Empresas estimadas" value={formatInteger(firms)}
          help={`${base}. Recuento estimado por actividad y región. Las empresas destacadas forman parte del total.`}
          note={<EconomyDelta current={firms} previous={previous?.firms} period={previousMonth} />} />
        <TradeFigure label="Empleo empresarial" value={formatInteger(employment)}
          help={`${base}. Personas ocupadas en las actividades del tejido empresarial, incluidas las empresas públicas.`}
          note={<EconomyDelta current={employment} previous={previous?.employment} period={previousMonth} />} />
        <TradeFigure label="Empleo de titularidad pública" value={formatInteger(record?.publicEmployment ?? figures.publicEmployment)}
          help={`${base}. Empleo ponderado por la participación pública en cada empresa o actividad. Está incluido en el empleo empresarial.`} />
      </dl>
      <div className="trade-overview-columns">
        <section><h3>Movimiento empresarial</h3>
          {record ? <dl className="economy-secondary-readings economy-enterprise-movement">
            <TradeFigure label="Nuevas empresas" value={formatInteger(record.births, true)} tone="trade-positive"
              help={`Altas estimadas por actividad en ${date}. Incluyen empresas representadas dentro de su actividad.`} />
            <TradeFigure label="Cierres" value={formatInteger(-record.closures, true)} tone="economy-closure"
              help={`Empresas que cesaron su actividad en ${date}. Se muestran como bajas del total.`} />
            <TradeFigure label="Saldo del mes" value={formatInteger(net, true)} tone={net < 0 ? 'economy-closure' : net > 0 ? 'trade-positive' : undefined}
              help={`Diferencia entre las altas y las bajas estimadas en ${date}.`} />
          </dl> : <p className="civic-muted">El primer cierre mensual mostrará las altas y bajas de empresas.</p>}
        </section>
        <section><h3>Empresas por sector</h3>
          {total > 0 && <div className="economy-composition"><CompositionBar segments={sectors.map(row => ({
            ...row, share: 100 * row.count / total, exactLabel: `${formatInteger(row.count)} empresas estimadas. ${base}.`,
          }))} /></div>}
          <dl className="economy-secondary-readings">
            <TradeFigure label="Ventas a ritmo anual" value={usd(record?.annualSales ?? figures.annualSales)}
              help={`${base}. Ventas de las actividades a ritmo anual, en dólares corrientes.`} />
            {record && <TradeFigure label="Inversión del mes" value={usd(record.investment)}
              help={`Inversión registrada por las empresas en ${date}, en dólares corrientes.`} />}
          </dl>
        </section>
      </div>
      <EconomyActions actions={[
        ...(openCompanies ? [{ label: 'Consultar empresas', icon: Building2, open: openCompanies }] : []),
        { label: 'Evolución empresarial', icon: ChartNoAxesCombined, dialog: true, open: () => setDetail('history') },
        ...(fiscal ? [{ label: 'Cuentas públicas de las empresas', icon: Landmark, dialog: true, open: () => setDetail('public') }] : []),
      ]} />
    </EconomyOverview>
    {detail === 'history' && <EconomyDetail title="Evolución empresarial" icon={ChartNoAxesCombined} suspended={suspended} onClose={() => setDetail(undefined)}>
      <BusinessHistoryTable history={enterprises.history} openingDate={openingDate} />
    </EconomyDetail>}
    {detail === 'public' && fiscal && <EconomyDetail title="Cuentas públicas de las empresas" icon={Landmark}
      subtitle={base} suspended={suspended} onClose={() => setDetail(undefined)}>
      <dl className="trade-statistics">
        <TradeFigure label="Impuesto de sociedades" value={usd(fiscal.tax)} help={`Impuesto contabilizado para las empresas en ${date}.`} />
        <TradeFigure label="Recaudación no percibida por exenciones" value={usd(fiscal.relief)} help={`Impuestos que se dejaron de cobrar por las exenciones aplicadas en ${date}.`} />
        <TradeFigure label="Dividendos públicos" value={usd(fiscal.dividends)} help={`Dividendos que recibió el Estado por sus participaciones en ${date}.`} />
        <TradeFigure label="Principal de préstamos recuperado" value={usd(fiscal.loanPrincipal)} help={`Capital devuelto al Estado por préstamos empresariales en ${date}.`} />
        <TradeFigure label="Intereses cobrados" value={usd(fiscal.interest)} help={`Intereses de préstamos empresariales cobrados por Hacienda en ${date}.`} />
        <TradeFigure label="Ventas de participaciones" value={usd(fiscal.sales)} help={`Ingresos públicos por venta de participaciones empresariales en ${date}.`} />
        <TradeFigure label="Gasto y reservas netas" value={usd(fiscal.spending)}
          help={`Gasto, reservas y operaciones sobre activos empresariales en ${date}, deducidos los reintegros.`} />
      </dl>
    </EconomyDetail>}
  </>;
}

export function NationDevelopmentReading({ state, suspended, activities, openRegion, onReference }: ReadingProps & {
  activities: ActivityFigures[]; openRegion?: (id: string) => void; onReference?: (reference: NewsReference) => void;
}) {
  const [detail, setDetail] = useState<'regions' | 'history'>();
  const economy = state.territorialEconomy;
  const nation = state.nations[state.playerNationId];
  if (!economy) return null;
  const snapshot = latestEconomy(economy);
  const monthly = economy.history.monthly;
  const previous = monthly.at(-2);
  const period = monthly.length ? `Balance de ${formatSpanishMonthLong(addMonths(snapshot.date, -1))}` : 'Datos de partida';
  const previousPeriod = previous && addMonths(previous.date, 1) === snapshot.date ? formatSpanishMonthLong(addMonths(previous.date, -1)) : undefined;
  const { development } = snapshot.national;
  const output = activities.reduce((sum, row) => sum + row.valueAdded, 0);
  const capacity = activities.reduce((sum, row) => sum + row.capacity, 0);
  const regions = Object.entries(snapshot.regions).map(([id, row]) => ({
    id, label: economy.regions[id]?.name ?? 'Región sin ficha', value: row.development, displayValue: formatScore(row.development, 1),
    tooltip: `${period}. ${developmentHelp.regional}`,
    onSelect: openRegion ? () => openRegion(id) : undefined,
  })).sort((a, b) => b.value - a.value);
  const developmentHistory = monthly.map(row => ({ date: row.date, label: formatSpanishMonthLong(addMonths(row.date, -1)), values: { development: row.national.development } }));
  const annualHistory = economy.history.annual.map(row => ({ date: row.date, label: String(yearAtClose(row)), values: { development: row.national.development } }));

  return <>
    <EconomyOverview title="Desarrollo" icon={TrendingUp} period={period}>
      <dl className="trade-overview-numbers">
        <TradeFigure label="Desarrollo nacional" value={formatScore(development, 1)}
          help={`${period}. ${developmentHelp.national}`}
          note={<EconomyDelta current={development} previous={previous?.national.development} period={previousPeriod} format={changeInPoints} />} />
        <TradeFigure label="Tecnología nacional" value={formatScore(nation.technology, 1)}
          help={`Nivel tecnológico de ${nation.name} el ${formatCalendarDateShort(state.currentDate)}, en una escala de 0 a 100. Influye en el desarrollo regional y en las actividades que pueden establecerse.`} />
        {capacity > 0 && <TradeFigure label="Capacidad productiva en uso" value={formatPct(100 * output / capacity)}
          help={`${period}. Divide el VAB real efectivo de las actividades por su capacidad a la productividad actual. Intervienen la demanda, el personal disponible y los suministros.`} />}
      </dl>
      <div className="trade-overview-columns economy-regional">
        <section><h3>Regiones con mayor desarrollo</h3><RankingBars items={regions.slice(0, 4)} max={100} color="#9ab4c6" /></section>
        <section><h3>Principales actividades productivas</h3>
          <RankingBars items={activities.slice(0, 4).map(row => ({
            id: row.definition.id, label: row.definition.name, value: row.valueAdded, displayValue: usd(row.valueAdded),
            tooltip: `${period}. Valor añadido de la actividad a ritmo anual y a precios de referencia. La barra lo compara con el de la actividad principal.`,
            onSelect: onReference ? () => onReference({ kind: 'economic-activity', id: row.definition.id }) : undefined,
          }))} color="#b4a07b" />
        </section>
      </div>
      <EconomyActions actions={[
        ...(onReference ? [{ label: 'Ver factores del desarrollo', icon: TrendingUp, dialog: true,
          open: () => onReference({ kind: 'nation-subject', id: 'economia:factores-desarrollo' }) }] : []),
        { label: 'Comparar todas las regiones', icon: MapPinned, dialog: true, open: () => setDetail('regions') },
        { label: 'Evolución del desarrollo', icon: ChartNoAxesCombined, dialog: true, open: () => setDetail('history') },
      ]} />
    </EconomyOverview>
    {detail === 'regions' && <EconomyDetail title="Desarrollo por región" icon={MapPinned} subtitle={period}
      suspended={suspended} onClose={() => setDetail(undefined)}>
      <RankingBars items={regions} max={100} color="#9ab4c6" />
    </EconomyDetail>}
    {detail === 'history' && <EconomyDetail title="Evolución del desarrollo" icon={Factory} suspended={suspended} onClose={() => setDetail(undefined)}>
      <HistoryChart title="Desarrollo nacional" monthly={developmentHistory} annual={annualHistory} series={[
        { id: 'development', label: 'Desarrollo ponderado por población', color: '#9ab4c6', format: value => formatScore(value, 1) },
      ]} />
    </EconomyDetail>}
  </>;
}
