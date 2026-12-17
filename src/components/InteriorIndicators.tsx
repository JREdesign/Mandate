import { useState } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import { interiorCut } from '../game/interior/model';
import { crimeCategories, CRIME_CATEGORIES } from '../game/interior/profile';
import { estimatedRate, interiorRegions, recordedRate, solvedShare } from '../game/interior/security';
import { regionControllersFor, type LoadedWorldAtlas } from '../game/regions';
import type { GameState, MapRegionMeta } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { Explain } from './Explain';
import { Lines, quantity } from './IndicatorCharts';
import './interior.css';

const recordedBasis = 'Hechos conocidos del periodo por 100.000 habitantes, anualizados. Dependen de la incidencia y de los cambios en denuncia y detección.';
const estimateBasis = 'Estimación del motor a partir del entorno socioeconómico, prevención, cobertura e incidencia por categorías. Está sujeta a incertidumbre.';
const coverageBasis = 'Índice de patrullaje y vigilancia efectivos en relación con la población. Intervienen agentes, equipamiento, financiación, instalaciones y capacidad de procesamiento.';
const safetyBasis = 'Índice de percepción estimado con la incidencia material, la confianza policial y la presión de los controles.';
const trustBasis = 'Índice de confianza derivado del servicio, la supervisión y la presión policial. Se ajusta gradualmente.';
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

export function InteriorIndicatorPanel({ state, kind, atlas, onOpenRegion }: {
  state: GameState; kind: 'seguridad-ciudadana' | 'inmigracion'; atlas?: LoadedWorldAtlas | null; onOpenRegion?: (id: string) => void;
}) {
  const [annual, setAnnual] = useState(false);
  const interior = state.interior;
  const cut = interiorCut(state);
  if (!interior || !cut) return <p className="civic-muted">El país no dispone de un perfil detallado de Interior.</p>;
  const security = kind === 'seguridad-ciudadana';
  const opening = !interior.monthly.length;
  const date = formatCalendarDateShort(cut.date);
  const rows = annual ? interior.annual : interior.monthly;
  const m = cut.migration, s = cut.security;
  const regions = interiorRegions(state);
  return <div className="interior-indicator-section space-y-3">
    <div className="interior-chart-controls">
      <span className="civic-muted">{opening ? 'Apertura de campaña' : 'Último cierre · ' + date}</span>
      <button type="button" className="civic-link" aria-pressed={!annual} onClick={() => setAnnual(false)}>Mensual</button>
      <button type="button" className="civic-link" aria-pressed={annual} onClick={() => setAnnual(true)}>Anual</button>
    </div>
    {security ? <>
      <section className="civic-panel">
        <h3>Situación de seguridad</h3>
        <dl className="construction-objective-totals interior-capacity">
          <ConstructionMetric label="Delitos registrados" explanation={recordedBasis}>{quantity(recordedRate(s), 0)} / 100.000 hab.</ConstructionMetric>
          <ConstructionMetric label="Seguridad percibida" explanation={safetyBasis}>{quantity(s.safety, 1)} / 100</ConstructionMetric>
          <ConstructionMetric label="Confianza policial" explanation={trustBasis}>{quantity(s.trust, 1)} / 100</ConstructionMetric>
        </dl>
        {rows.length ? <Lines title="Incidencia y delitos registrados" unit="por 100.000 hab. al año" rows={rows} annual={annual}
          series={[[ 'Registrados', row => recordedRate(row.security, row.months)], ['Incidencia estimada', row => estimatedRate(row.security, row.months)]]} />
          : <p className="civic-muted">La serie aparecerá al cerrar el primer periodo seleccionado.</p>}
      </section>
      <section className="civic-panel">
        <h3>Delitos y respuesta</h3>
        <ul className="transport-fixed-lines">{crimeCategories.map(id => <li key={id}><span>{CRIME_CATEGORIES[id]}</span>
          <Explain title={CRIME_CATEGORIES[id]} content={<span className="tooltip-copy">Hechos registrados en el corte mensual {opening ? 'de referencia' : date}. Cada hecho se imputa una sola vez.</span>}>{quantity(s.crimes[id].recorded, 0)}</Explain>
        </li>)}</ul>
        <dl className="construction-objective-totals interior-capacity">
          <ConstructionMetric label="Incidencia estimada" explanation={estimateBasis}>{quantity(estimatedRate(s), 0)} / 100.000 hab.</ConstructionMetric>
          <ConstructionMetric label="Esclarecimiento" explanation="Proporción de los hechos registrados que el motor asigna a casos esclarecidos en el corte.">{quantity(solvedShare(s), 1)} %</ConstructionMetric>
          <ConstructionMetric label="Agentes en servicio" explanation="Plantilla efectiva del corte, después de las entradas y bajas.">{quantity(s.officers, 0)}</ConstructionMetric>
          <ConstructionMetric label="Respuesta de emergencias" explanation={emergencyBasis}>{quantity(s.emergency, 1)} / 100</ConstructionMetric>
          <ConstructionMetric label="Consumo problemático estimado" explanation="Suma de estimaciones por sustancia. Una persona puede estar incluida en más de una. No equivale al número de personas afectadas ni a un diagnóstico.">
            {quantity(cut.problemUse, 0)} casos por sustancia
          </ConstructionMetric>
        </dl>
      </section>
      {atlas && onOpenRegion && <details className="treasury-detail"><summary>Consultar por región</summary>
        <ul className="transport-fixed-lines">{Object.keys(regions)
          .filter(id => atlas.regionsById[id] && regionControllersFor(atlas.regionsById[id], atlas, state).size === 1
            && regionControllersFor(atlas.regionsById[id], atlas, state).has(state.playerNationId))
          .sort((a, b) => atlas.regionsById[a].name.localeCompare(atlas.regionsById[b].name, 'es'))
          .map(id => <li key={id}><button type="button" className="civic-link" onClick={() => onOpenRegion(id)}>{atlas.regionsById[id].name}</button>
            <Explain title="Criminalidad registrada" content={<span className="tooltip-copy">{recordedBasis}</span>}>{quantity(recordedRate(regions[id]), 0)}</Explain>
          </li>)}</ul>
      </details>}
    </> : <>
      <section className="civic-panel">
        <h3>Movimientos con el exterior</h3>
        <dl className="construction-objective-totals interior-capacity">
          <ConstructionMetric label="Entradas" explanation="Llegadas con cambio de residencia en el cierre de demografía.">{opening ? '—' : quantity(m.entries, 0)}</ConstructionMetric>
          <ConstructionMetric label="Salidas" explanation="Salidas al exterior en el mismo cierre de demografía.">{opening ? '—' : quantity(m.exits, 0)}</ConstructionMetric>
          <ConstructionMetric label="Saldo migratorio" explanation="Entradas menos salidas del periodo. Excluye nacimientos, fallecimientos y cambios de estatus.">{opening ? '—' : quantity(m.entries - m.exits, 0)}</ConstructionMetric>
        </dl>
        {rows.length ? <Lines title="Flujos migratorios" unit="personas por periodo" rows={rows} annual={annual} flow
          series={[[ 'Entradas', row => row.migration.entries], ['Salidas', row => row.migration.exits], ['Saldo', row => row.migration.entries - row.migration.exits]]} />
          : <p className="civic-muted">La serie aparecerá al cerrar el primer periodo seleccionado.</p>}
      </section>
      <section className="civic-panel">
        <h3>Residencia y expedientes</h3>
        <dl className="construction-objective-totals interior-capacity">
          <ConstructionMetric label="Población extranjera" explanation="Parte de la población residente. El registro evoluciona con el saldo exterior, la demografía y las nacionalizaciones.">{quantity(m.foreignResidents, 0)}</ConstructionMetric>
          <ConstructionMetric label="Entradas regulares estimadas" explanation="Entradas del cierre demográfico menos las irregulares estimadas.">{opening ? '—' : quantity(m.entries - m.irregularEntries, 0)}</ConstructionMetric>
          <ConstructionMetric label="Entradas irregulares estimadas" explanation="Subconjunto del flujo exterior estimado según normas, frontera y circunstancias. Ya suma dentro de las entradas.">{opening ? '—' : quantity(m.irregularEntries, 0)}</ConstructionMetric>
        </dl>
        {rows.length > 0 && <Lines title="Evolución de la población extranjera" unit="residentes al cierre" rows={rows} annual={annual}
          series={[[ 'Población extranjera', row => row.migration.foreignResidents ]]} />}
        <details className="treasury-detail"><summary>Tramitación administrativa</summary>
          {opening ? <p className="civic-muted">Pendiente del primer cierre mensual.</p> : <dl className="construction-objective-totals interior-capacity">
            <ConstructionMetric label="Asilo solicitado" explanation="Nuevas solicitudes estimadas vinculadas a la inmigración del periodo.">{quantity(m.asylumApplications, 0)}</ConstructionMetric>
            <ConstructionMetric label="Asilo pendiente" explanation="Expedientes previos y solicitudes nuevas menos resoluciones, limitadas por la capacidad efectiva.">{quantity(m.asylumPending, 0)}</ConstructionMetric>
            <ConstructionMetric label="Asilo concedido" explanation="Resoluciones favorables del periodo según el régimen y la capacidad efectiva.">{quantity(m.asylumGranted, 0)}</ConstructionMetric>
            <ConstructionMetric label="Regularizaciones" explanation="Cambios de estatus de residentes del periodo según régimen y capacidad. No modifican la población.">{quantity(m.regularized, 0)}</ConstructionMetric>
            <ConstructionMetric label="Nacionalizaciones" explanation="Adquisiciones de ciudadanía. Se descuentan de la población extranjera, dentro de la misma población total.">{quantity(m.naturalized, 0)}</ConstructionMetric>
          </dl>}
        </details>
      </section>
    </>}
  </div>;
}
