import { formatCalendarDateShort } from '../game/calendar';
import { judgeStaffingOutlook, judgeTarget, qualifiedForJustice } from '../game/justice/budget';
import { justiceCut, prisonOccupancy } from '../game/justice/model';
import { justiceProfile } from '../game/justice/profile';
import { justiceInventory } from '../game/justice/inventory';
import type { JusticeFigures } from '../game/justice/types';
import { regionControllersFor, type LoadedWorldAtlas } from '../game/regions';
import type { GameState, MapRegionMeta } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import { Lines } from './IndicatorCharts';
import { ministryPlans } from '../game/finance/spending';

const explanations = {
  efficacy: 'Índice de resolución, acceso y garantías. El atasco judicial resta eficacia al servicio.',
  days: 'Estimación de espera en días. Asuntos pendientes equivalentes a treinta días por cada volumen de asuntos resueltos en el corte mensual.',
  prisoners: 'Población reclusa al cierre. Procede de la población del corte anterior más las entradas y menos las salidas.',
  trust: 'Índice de confianza en la Justicia. Recoge eficacia, garantías, independencia, asistencia a víctimas, espera y presión penitenciaria.',
};

export const judicialDigits = (row: JusticeFigures) => [
  { key: 'efficacy', title: 'Eficacia judicial', label: quantity(row.efficacy) + ' / 100', explanation: explanations.efficacy },
  { key: 'days', title: 'Tiempo de resolución', label: quantity(row.days, 0) + ' días', explanation: explanations.days },
  { key: 'prisoners', title: 'Población penitenciaria', label: quantity(row.prisoners, 0), explanation: explanations.prisoners
    + ` ${quantity(row.places, 0)} plazas físicas y ${quantity(row.effectivePlaces, 0)} operativas según pagos, operación y conservación.` },
  { key: 'trust', title: 'Confianza en la Justicia', label: quantity(row.trust) + ' / 100', explanation: explanations.trust },
] as const;

export function CourtStaffNotes({ state, proposed }: { state: GameState; proposed?: number }) {
  const cut = justiceCut(state);
  const justice = state.justice;
  const profile = justiceProfile(state.playerNationId);
  if (!cut || !justice || !profile) return null;
  const target = judgeTarget(state);
  const planned = proposed ?? target;
  const budget = state.finance && state.territorialEconomy ? ministryPlans(state).justicia.justice : undefined;
  const trained = justice.training.reduce((total, cohort) => total + cohort.people, 0);
  const next = justice.training[0]?.graduatesOn;
  const expected = budget && judgeStaffingOutlook(state, planned, budget);
  return <section className="law-consequences px-2" aria-label="Dotación de Justicia">
    <h3>Dotación judicial</h3>
    <dl className="construction-objective-totals">
      <ConstructionMetric label="Jueces en servicio" explanation={'Último corte ' + formatCalendarDateShort(cut.date) + '. Altas efectivas y bajas del calendario judicial.'}>{quantity(cut.judges, 0)}</ConstructionMetric>
      <ConstructionMetric label="Objetivo vigente" explanation="Dotación administrativa aprobada. Las incorporaciones requieren formación, financiación y profesionales disponibles.">{quantity(target, 0)}</ConstructionMetric>
      <ConstructionMetric label="Incorporación necesaria" explanation="Diferencia entre el objetivo seleccionado y la dotación en servicio. Las bajas futuras afectan al plazo.">{quantity(Math.max(0, planned - cut.judges), 0)}</ConstructionMetric>
      <ConstructionMetric label="Disponibilidad cualificada" explanation="Población activa de cualificación alta sin empleo en el corte territorial. El cupo judicial selecciona una parte de esta reserva.">{quantity(qualifiedForJustice(state), 0)}</ConstructionMetric>
      <ConstructionMetric label="En formación" explanation={`${profile.trainingMonths} meses de formación. ${justice.staffing.capacity} plazas mensuales de incorporación en el último cierre.`}>
        {quantity(trained, 0)}{next && <small className="block">Próxima promoción {formatCalendarDateShort(next)}</small>}
      </ConstructionMetric>
      <ConstructionMetric label="Nómina anual al alcanzar el objetivo" explanation="Objetivo por coste salarial mensual unitario de Hacienda, anualizado a precios de campaña.">{budget ? money(planned * budget.judgePay * 12) : '—'}</ConstructionMetric>
      {planned > cut.judges && <ConstructionMetric label="Fecha estimada del objetivo"
        explanation="Proyección de las promociones y bajas con los últimos pagos y la disponibilidad constantes, hasta un horizonte de diez años.">
        {expected ? formatCalendarDateShort(expected) : 'Sin fecha estimable'}
      </ConstructionMetric>}
    </dl>
    <Lines title="Jueces en servicio por corte" unit="jueces" rows={justice.monthly} annual={false} series={[[ 'En servicio', row => row.judges ]]} />
  </section>;
}

export function RegionalJustice({ state, region, atlas }: { state: GameState; region: MapRegionMeta; atlas: LoadedWorldAtlas }) {
  const controllers = regionControllersFor(region, atlas, state);
  const row = state.justice?.regions[region.id];
  if (!row || controllers.size !== 1 || !controllers.has(state.playerNationId)) return null;
  const inventory = justiceInventory(state)[region.id];
  const occupancy = prisonOccupancy(row);
  return <details className="civic-panel">
    <summary>Justicia</summary>
    <dl className="construction-objective-totals">
      {judicialDigits(row).map(entry => <ConstructionMetric key={entry.key} label={entry.title} explanation={entry.explanation}>{entry.label}</ConstructionMetric>)}
      <ConstructionMetric label="Ocupación" explanation="Población reclusa del último corte dividida por las plazas físicas de la región.">
        {occupancy === undefined ? '—' : quantity(occupancy) + ' %'}
      </ConstructionMetric>
      <ConstructionMetric label="Juzgados y centros penitenciarios" explanation="Inventario de apertura más unidades entregadas por el motor de obras.">
        {quantity(inventory?.juzgados ?? 0, 0)} / {quantity(inventory?.prisiones ?? 0, 0)}
      </ConstructionMetric>
    </dl>
  </details>;
}
