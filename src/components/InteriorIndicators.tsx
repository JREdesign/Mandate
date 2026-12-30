import { Shield } from 'lucide-react';
import { INTERIOR_CONCEPTS, formatDataPeriod } from '../game/concepts';
import { interiorCut } from '../game/interior/model';
import { estimatedRate, interiorRegions, recordedRate } from '../game/interior/security';
import { regionControllersFor, type LoadedWorldAtlas } from '../game/regions';
import type { MapRegionMeta } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import './interior.css';

export function RegionalSecurity({ state, region, atlas, compact = false }: {
  state: Parameters<typeof interiorRegions>[0]; region: MapRegionMeta; atlas: LoadedWorldAtlas; compact?: boolean;
}) {
  const crime = interiorRegions(state)[region.id];
  if (!crime) return null;
  const controllers = regionControllersFor(region, atlas, state);
  if (controllers.size !== 1 || !controllers.has(state.playerNationId)) return <p className="transport-caption">
    Sin datos de seguridad para la jurisdicción actual de esta región.
  </p>;
  const cut = interiorCut(state);
  const periodPrefix = cut ? formatDataPeriod(cut.date, state.interior?.monthly.length === 0) + '. ' : '';
  const rows = [
    [
      INTERIOR_CONCEPTS.recordedCrimeRate.label,
      quantity(recordedRate(crime), 0) + ' / 100.000 hab.',
      `${INTERIOR_CONCEPTS.recordedCrimeRate.definition} ${INTERIOR_CONCEPTS.recordedCrimeRate.distinction}`,
    ],
    [
      INTERIOR_CONCEPTS.estimatedCrimeRate.label,
      quantity(estimatedRate(crime), 0) + ' / 100.000 hab.',
      `${INTERIOR_CONCEPTS.estimatedCrimeRate.definition} ${INTERIOR_CONCEPTS.estimatedCrimeRate.distinction}`,
    ],
    [
      INTERIOR_CONCEPTS.policeCoverage.label,
      quantity(crime.coverage, 1) + ' / 100',
      INTERIOR_CONCEPTS.policeCoverage.definition + (crime.coverageDrivers
        ? ' En el cálculo regional, el patrullaje aporta ' + quantity(crime.coverageDrivers.patrol, 1)
          + ' puntos y las cámaras operativas aportan ' + quantity(crime.coverageDrivers.camera, 1) + '.' : ''),
    ],
    [
      INTERIOR_CONCEPTS.emergencyResponse.label,
      quantity(crime.emergency, 1) + ' / 100',
      `${INTERIOR_CONCEPTS.emergencyResponse.definition} ${INTERIOR_CONCEPTS.emergencyResponse.factors.join(' ')}`,
    ],
  ];
  return <section className={compact ? 'interior-regional mt-3' : 'civic-panel interior-regional'} aria-label="Seguridad regional">
    <h3>{compact && <Shield size={15} aria-hidden="true" />}Seguridad regional</h3>
    <dl className="grid gap-1">{rows.map(([label, amount, explanation]) => <div key={label} className="flex items-center justify-between gap-2">
      <dt className="text-mandate-muted">{label}</dt><dd><Explain title={label} content={<span className="tooltip-copy">
        {periodPrefix}{explanation}
      </span>}>{amount}</Explain></dd>
    </div>)}</dl>
  </section>;
}
