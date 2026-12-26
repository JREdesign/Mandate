import { formatCalendarDateShort } from '../game/calendar';
import { COMMUNICATION_CONCEPTS } from '../game/concepts';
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
  efficacy: 'Mide, sobre 100, la capacidad de la Justicia para atender los asuntos que recibe. Tiene en cuenta los casos resueltos, la independencia y las garantías judiciales, la asistencia jurídica y la atención a las víctimas. Una espera prolongada reduce la puntuación.',
  openingEfficacy: 'Estimación inicial de 0 a 100 basada en los tiempos de espera al comienzo de la campaña. Una vez en marcha, el indicador también tendrá en cuenta los asuntos resueltos, las garantías, la independencia y la atención que reciben quienes acuden a la Justicia.',
  days: COMMUNICATION_CONCEPTS.judicialDelay[2],
  prisoners: 'Personas que permanecen en prisión según el último recuento, que incorpora los ingresos y las salidas.',
  trust: 'La confianza de la población en la Justicia se mide de 0 a 100. Influyen cómo funcionan los tribunales, sus garantías e independencia, la atención a las víctimas, la espera y la ocupación de los centros penitenciarios.',
};

export const judicialDigits = (row: JusticeFigures, opening: boolean) => [
  { key: 'efficacy', title: 'Eficacia judicial', label: quantity(row.efficacy) + ' / 100', explanation: opening ? explanations.openingEfficacy : explanations.efficacy },
  { key: 'days', title: COMMUNICATION_CONCEPTS.judicialDelay[0], label: quantity(row.days, 0) + ' días', explanation: explanations.days },
  { key: 'prisoners', title: 'Población penitenciaria', label: quantity(row.prisoners, 0), explanation: explanations.prisoners
    + ` De las ${quantity(row.places, 0)} plazas físicas de los centros, ${quantity(row.effectivePlaces, 0)} se pueden utilizar con los medios actuales.` },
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
      <ConstructionMetric label="Jueces en servicio" explanation={`Plantilla en activo a ${formatCalendarDateShort(cut.date)}, una vez descontadas las bajas y sumadas las incorporaciones.`}>{quantity(cut.judges, 0)}</ConstructionMetric>
      <ConstructionMetric label="Objetivo vigente" explanation="Número de jueces que se ha fijado como meta. Para cubrir las plazas se necesitan profesionales disponibles, formación y recursos.">{quantity(target, 0)}</ConstructionMetric>
      <ConstructionMetric label="Plazas por cubrir" explanation="Jueces que faltan para alcanzar el objetivo seleccionado. Las bajas que se produzcan pueden retrasarlo.">{quantity(Math.max(0, planned - cut.judges), 0)}</ConstructionMetric>
      <ConstructionMetric label="Profesionales disponibles" explanation="Estimación de cuántas personas sin empleo y con cualificación alta podrían optar a la formación judicial.">{quantity(qualifiedForJustice(state), 0)}</ConstructionMetric>
      <ConstructionMetric label="En formación" explanation={`La formación dura ${profile.trainingMonths} meses. ${justice.monthly.length ? `En el último parte mensual había capacidad para incorporar a ${justice.staffing.capacity} personas al mes.` : 'Todavía no se ha contabilizado una incorporación mensual.'}`}>
        {quantity(trained, 0)}{next && <small className="block">Próxima promoción {formatCalendarDateShort(next)}</small>}
      </ConstructionMetric>
      <ConstructionMetric label="Nómina anual al alcanzar el objetivo" explanation="Suma doce meses del salario previsto para cada juez de la plantilla propuesta, a los precios actuales.">{budget ? money(planned * budget.judgePay * 12) : '—'}</ConstructionMetric>
      {planned > cut.judges && <ConstructionMetric label="Fecha estimada del objetivo"
        explanation="Estima cuándo se alcanzaría la plantilla si se mantuvieran la financiación y la disponibilidad de aspirantes. La estimación considera incorporaciones y bajas y abarca hasta diez años.">
        {expected ? formatCalendarDateShort(expected) : 'Sin previsión de fecha'}
      </ConstructionMetric>}
    </dl>
    <Lines title="Evolución mensual de la plantilla judicial" unit="jueces" rows={justice.monthly} annual={false} series={[[ 'En servicio', row => row.judges ]]} />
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
      {judicialDigits(row, !state.justice!.monthly.length).map(entry => <ConstructionMetric key={entry.key} label={entry.title} explanation={entry.explanation}>{entry.label}</ConstructionMetric>)}
      <ConstructionMetric label="Ocupación" explanation="Porcentaje que representan las personas recluidas sobre todas las plazas físicas de las prisiones de la región.">
        {occupancy === undefined ? '—' : quantity(occupancy) + ' %'}
      </ConstructionMetric>
      <ConstructionMetric label="Juzgados y centros penitenciarios" explanation="Instalaciones que ya existían al inicio de la campaña más las que se han puesto en servicio desde entonces.">
        {quantity(inventory?.juzgados ?? 0, 0)} / {quantity(inventory?.prisiones ?? 0, 0)}
      </ConstructionMetric>
    </dl>
  </details>;
}
