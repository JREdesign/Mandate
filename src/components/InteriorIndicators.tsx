import { formatCalendarDateShort } from '../game/calendar';
import { interiorCut } from '../game/interior/model';
import { interiorRegions, recordedRate } from '../game/interior/security';
import { regionControllersFor, type LoadedWorldAtlas } from '../game/regions';
import type { MapRegionMeta } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import './interior.css';

const recordedBasis = 'Hechos conocidos del periodo por 100.000 habitantes, anualizados. Dependen de la incidencia y de los cambios en denuncia y detección.';
const coverageBasis = 'Índice de patrullaje y vigilancia efectivos en relación con la población. Intervienen agentes, equipamiento, financiación, instalaciones y capacidad de procesamiento.';
const emergencyBasis = 'Índice de capacidad que combina personal y recursos de bomberos, Protección Civil, coordinación y centrales.';

export function RegionalSecurity({ state, region, atlas, compact = false }: {
  state: Parameters<typeof interiorRegions>[0]; region: MapRegionMeta; atlas: LoadedWorldAtlas; compact?: boolean;
}) {
  const crime = interiorRegions(state)[region.id];
  if (!crime) return null;
  const controllers = regionControllersFor(region, atlas, state);
  if (controllers.size !== 1 || !controllers.has(state.playerNationId)) return <p className="transport-caption">
    Sin datos de seguridad para la jurisdicción actual de esta región.
  </p>;
  const date = interiorCut(state)?.date;
  const rows = [
    ['Criminalidad registrada', quantity(recordedRate(crime), 0) + ' / 100.000 hab.', recordedBasis],
    ['Cobertura policial efectiva', quantity(crime.coverage, 1) + ' / 100', coverageBasis + (crime.coverageDrivers
      ? ' Antes del límite del índice, el patrullaje aporta ' + quantity(crime.coverageDrivers.patrol, 1)
        + ' puntos y la vigilancia operativa aporta ' + quantity(crime.coverageDrivers.camera, 1) + '.' : '')],
    ['Respuesta de emergencias', quantity(crime.emergency, 1) + ' / 100', emergencyBasis],
  ];
  return <section className={compact ? 'interior-regional mt-3' : 'civic-panel interior-regional'} aria-label="Seguridad regional">
    <h3>Seguridad regional</h3>
    <dl className="grid gap-1">{rows.map(([label, amount, explanation]) => <div key={label} className="flex items-center justify-between gap-2">
      <dt className="text-mandate-muted">{label}</dt><dd><Explain title={label} content={<span className="tooltip-copy">
        {state.interior?.monthly.length ? (date ? formatCalendarDateShort(date) + '. ' : '') : 'Referencia de apertura. '}{explanation}
      </span>}>{amount}</Explain></dd>
    </div>)}</dl>
  </section>;
}
