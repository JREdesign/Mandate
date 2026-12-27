import { addMonths } from '../game/calendar';
import { formatSpanishMonthLong } from '../game/concepts';
import { latestEconomy, unemploymentRate } from '../game/economy/accounts';
import { buildSectorSlices, comparableEconomyMonths, formatPct, NATION_DATA_GUIDE } from '../game/nationState';
import type { TerritorialEconomy } from '../game/economy/types';
import { Explain } from './Explain';
import './regionOverview.css';

export function RegionOverview({ economy, regionId }: { economy: TerritorialEconomy; regionId: string }) {
  const { date, regions, national } = latestEconomy(economy);
  const region = regions[regionId];
  if (!region) return null;

  const monthly = economy.history.monthly.length > 0;
  const period = monthly ? formatSpanishMonthLong(addMonths(date, -1)) : 'inicio de la campaña';
  const previous = comparableEconomyMonths(economy.history)?.previous;
  const previousRegion = previous?.regions[regionId];
  const localRate = formatPct(unemploymentRate(region), 2);
  const nationalRate = formatPct(unemploymentRate(national), 2);
  const leading = buildSectorSlices(region)[0];

  return <section className="region-overview" aria-label="Panorama regional">
    <div>
      <p className="region-overview-date">{monthly ? `Balance de ${period}` : 'Datos al inicio de la campaña'}</p>
      <h4>Actividad y empleo</h4>
      {leading && <p>El sector de {leading.label.toLocaleLowerCase('es')} es el que más aporta a la economía regional. Genera el{' '}
        <Explain title="Peso del sector en la economía regional" content={
          `Proporción del valor añadido de la región que genera este sector según los datos de ${period}. El valor añadido es lo que queda del valor de su producción tras descontar lo que utiliza para producir.`
        }><strong>{formatPct(leading.vabShare, 1)}</strong></Explain> de su valor añadido.</p>}
      {previous && previousRegion
        ? <p>En {formatSpanishMonthLong(addMonths(previous.date, -1))}, el desempleo regional era del {formatPct(unemploymentRate(previousRegion), 2)}.</p>
        : <p>A medida que avance la partida, podrá comparar la región con sus propios balances anteriores.</p>}
    </div>
    <dl aria-label="Comparación del desempleo">
      <div>
        <dt>Desempleo regional</dt>
        <dd><Explain title="Tasa de desempleo regional" content={`Datos de ${period}. ${NATION_DATA_GUIDE.unemployment} Aquí se utiliza la población activa de la región.`}>{localRate}</Explain></dd>
      </div>
      <div>
        <dt>Conjunto nacional</dt>
        <dd><Explain title="Tasa de desempleo nacional" content={`Datos de ${period}. ${NATION_DATA_GUIDE.unemployment} Aquí se utiliza la población activa de todo el país.`}>{nationalRate}</Explain></dd>
      </div>
    </dl>
  </section>;
}
