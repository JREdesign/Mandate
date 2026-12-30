import { addMonths } from '../game/calendar';
import { ECONOMY_CONCEPTS, economyBalancePeriod, formatSpanishMonthLong, formatSpanishNumber } from '../game/concepts';
import { latestEconomy, unemploymentRate } from '../game/economy/accounts';
import { buildSectorSlices, comparableEconomyMonths, formatPct } from '../game/nationState';
import type { EconomyFigures, TerritorialEconomy } from '../game/economy/types';
import { Explain } from './Explain';
import './regionOverview.css';

export function regionalUnemployment(region: EconomyFigures, national: EconomyFigures, period: string) {
  const local = unemploymentRate(region);
  const country = unemploymentRate(national);
  const gap = local - country;
  const comparison = Math.abs(gap) < .005 ? 'Las dos tasas son prácticamente iguales.'
    : `La tasa regional está ${formatSpanishNumber(Math.abs(gap), 2)} puntos porcentuales por ${gap > 0 ? 'encima' : 'debajo'} de la tasa nacional.`;
  return { local, country, help: `${period}. ${ECONOMY_CONCEPTS.unemployment} En la región es del ${formatPct(local, 2)} y en el conjunto nacional, del ${formatPct(country, 2)}. ${comparison}` };
}

export function RegionOverview({ economy, regionId, output }: {
  economy: TerritorialEconomy; regionId: string; output: { label: string; value: string; help?: string };
}) {
  const { regions, national } = latestEconomy(economy);
  const region = regions[regionId];
  if (!region) return null;

  const last = economy.history.monthly.at(-1);
  const period = economyBalancePeriod(last?.date);
  const previous = comparableEconomyMonths(economy.history)?.previous;
  const previousRegion = previous?.regions[regionId];
  const { local, country, help } = regionalUnemployment(region, national, period);
  const ceiling = Math.max(5, Math.ceil(Math.max(local, country) / 5) * 5);
  const leading = buildSectorSlices(region)[0];

  return <section className="region-overview" aria-label="Panorama regional">
    <div>
      <p className="region-overview-date">{period}</p>
      <p className="region-overview-output-label">{output.label}</p>
      <h4 className="region-overview-output"><Explain title={output.label} content={`${period}. ${output.help ?? ''} Se expresa en dólares corrientes al ritmo de un año.`}>{output.value}</Explain></h4>
      {leading && <p>El sector de {leading.label.toLocaleLowerCase('es')} es el que más aporta a la economía regional. Genera el{' '}
        <Explain title="Peso del sector en la economía regional" content={
          `${period}. Es la parte del valor añadido de la región que genera este sector. El valor añadido es lo que queda del valor de la producción tras descontar lo que se utiliza para producir.`
        }><strong>{formatPct(leading.vabShare, 1)}</strong></Explain> de su valor añadido.</p>}
    </div>
    <div className="region-overview-compare">
      <h4>Desempleo</h4>
      <dl aria-label={`Comparación del desempleo, escala de 0 a ${ceiling} %`}>
        {([{ label: 'Región', value: local, scope: 'local' }, { label: 'Conjunto nacional', value: country, scope: 'national' }]).map(({ label, value, scope }) => <div key={scope}>
          <dt>{label}</dt>
          <dd><Explain title={`Tasa de desempleo ${scope === 'local' ? 'regional' : 'nacional'}`} content={help}>{formatPct(value, 2)}</Explain>
            <span className="region-overview-track" aria-hidden="true"><i style={{ width: value / ceiling * 100 + '%' }} /></span>
          </dd>
        </div>)}
      </dl>
      {previous && previousRegion
        ? <p>En {formatSpanishMonthLong(addMonths(previous.date, -1))}, la tasa regional era del {formatPct(unemploymentRate(previousRegion), 2)}.</p>
        : <p>El próximo cierre permitirá comparar la tasa regional con el mes anterior.</p>}
    </div>
  </section>;
}
