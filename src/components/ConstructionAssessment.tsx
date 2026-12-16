import { Box, ChartNoAxesCombined, CircleAlert, HardHat, Network, Wrench, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import type { evaluateConstruction } from '../game/construction';
import { projectRegionShares } from '../game/constructionWork';
import { RESOURCES } from '../game/resources/catalog';
import type { GameState } from '../game/types';
import { constructionMonth, money, quantity } from './ConstructionEstimate';
import { Explain } from './Explain';
import './constructionPresentation.css';

type Assessment = ReturnType<typeof evaluateConstruction>;
const materialIds = ['aridos', 'derivados', 'cobre'] as const;
const grades = ['Sin cualificación', 'Cualificación media', 'Cualificación alta'];
const months = (value: number) => value === 1 ? '1 mes' : quantity(value) + ' meses';
const percent = (value: number) => quantity(value * 100) + ' %';

export function ConstructionMetric({ label, explanation, children }: {
  label: string; explanation: ReactNode; children: ReactNode;
}) {
  return <div>
    <dt>{label}</dt>
    <dd><Explain title={label} content={<span className="tooltip-copy">{explanation}</span>}>{children}</Explain></dd>
  </div>;
}

export function ConstructionAssessment({ state, assessment, investmentBasis }: {
  state: GameState; assessment: Assessment; investmentBasis?: string;
}) {
  const { project, work, inputs, demand, upkeep, accessDelta } = assessment;
  if (!project || !work || !inputs) return null;

  const regions = projectRegionShares(project);
  const regionName = (id: string) => state.territorialEconomy?.regions[id]?.name ?? id;
  const recentBalance = work.supply
    ? `Balance indicativo del ${formatCalendarDateShort(work.supply.from)} al ${formatCalendarDateShort(work.supply.to)} (fecha final excluida).`
    : 'La evaluación carece de un balance físico para estimar la cobertura.';
  const limitingFactors = [
    work.labor < 1 && 'Faltan cuadrillas para cubrir las necesidades de algún frente.',
    work.supply && work.materialSupply < 1 && `Cobertura conjunta de insumos del ${percent(work.materialSupply)}. El recurso con menor disponibilidad limita el ritmo.`,
    work.funding < 1 && 'La tesorería limita el ritmo inicial.',
    work.fronts.some(front => front.blocked) && 'El control territorial impide avanzar en los frentes afectados.',
  ].filter(factor => typeof factor === 'string');
  const access = Object.entries(accessDelta ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 4);

  return <div className="construction-assessment">
    <section aria-label="Resumen de la inversión" className="construction-estimate-lead">
      <dl className="construction-finishes">
        <ConstructionMetric label="Inversión estimada" explanation={(investmentBasis ?? 'Coste de referencia que devuelve la evaluación para la actuación y dimensión propuestas.') +
          ' Los pagos se contabilizan conforme progresa la obra.'}>{money(project.cost)}</ConstructionMetric>
        <ConstructionMetric label="Duración estimada" explanation="El frente más lento determina el ritmo estimado. Influyen la gestión, los suministros, las cuadrillas y la financiación.">
          {work.months !== undefined && project.due ? months(work.months) : 'Sin plazo fiable'}
        </ConstructionMetric>
        <ConstructionMetric label="Finalización prevista" explanation="Mes y año calculados con el ritmo previsto y la fecha de campaña. Se actualizan cuando cambian las condiciones o el avance.">
          {project.due ? <time dateTime={project.due}>{constructionMonth(project.due)}</time> : 'Sin fecha fiable'}
        </ConstructionMetric>
      </dl>
      <p className="construction-reference">
        <Explain title="Duración de referencia" content={<span className="tooltip-copy">Plazo del expediente según su tipología y dimensión, antes de aplicar la disponibilidad y el ritmo estimados de la partida.</span>}>
          {months(project.months)} de referencia
        </Explain>
      </p>
    </section>

    <div className="construction-assessment-columns">
      <section>
        <h3><HardHat size={17} aria-hidden="true" /> Recursos humanos</h3>
        {project.workVolume !== undefined && <p className="construction-workload">
          <Explain title="Volumen total de trabajo" content={<span className="tooltip-copy">Personas-mes de trabajo previstas para el conjunto de la ejecución. Las cuadrillas de abajo se refieren a un mismo periodo de trabajo.</span>}>
            <strong>{quantity(project.workVolume)}</strong> personas-mes
          </Explain>
        </p>}
        <div className="construction-workforce">
          <span aria-hidden="true" className="construction-workforce-key">Cualificación</span>
          <span className="construction-workforce-key">Disponibles / necesarios</span>
          {project.workers.map((needed, grade) => {
            const available = work.workersAvailable[grade];
            return <div className="construction-workforce-row" data-limited={needed - available > 1e-6} key={grade}>
              <span>{grades[grade]}</span>
              <Explain title={grades[grade]} content={<span className="tooltip-copy">
                {quantity(available)} personas utilizables de {quantity(needed)} requeridas. La disponibilidad se calcula por frente
                y tiene en cuenta las reservas de obras anteriores. Un excedente en otro territorio o nivel no cubre automáticamente el déficit.
              </span>}>{quantity(available)} / {quantity(needed)}</Explain>
              {needed > 0 && <meter aria-hidden="true" value={available} max={needed} />}
            </div>;
          })}
        </div>
      </section>
      <section>
        <h3><Box size={17} aria-hidden="true" /> Materiales y energía</h3>
        <dl className="construction-detail-values">
          {materialIds.map(id => <ConstructionMetric key={id} label={id === 'derivados' ? 'Derivados del petróleo' : RESOURCES[id].name}
            explanation="Cantidad total de referencia para ejecutar la obra. El motor calcula el consumo físico según el avance y las entregas de cada frente.">
            {quantity(inputs.inputs[id])} {RESOURCES[id].unit}
          </ConstructionMetric>)}
          <ConstructionMetric label="Electricidad de obra" explanation="Energía necesaria para la ejecución completa. Se incorpora al balance conforme avanzan los frentes.">
            {quantity(inputs.electricity)} MWh
          </ConstructionMetric>
        </dl>
      </section>
    </div>

    <section className="construction-assessment-band">
      <h3><ChartNoAxesCombined size={17} aria-hidden="true" /> Capacidad de ejecución</h3>
      <dl className="construction-factor-values">
        <ConstructionMetric label="Gestión ministerial" explanation="Efectividad de gestión de la cartera multiplicada por su capacidad financiera de funcionamiento. Es un factor del ritmo de cada frente.">
          {percent(work.administration)}
        </ConstructionMetric>
        <ConstructionMetric label="Cobertura de materiales" explanation={'Disponibilidad indicativa del material más limitado para el ritmo previsto. ' + recentBalance}>
          {work.supply ? percent(work.supply.materials) : 'Sin dato'}
        </ConstructionMetric>
        <ConstructionMetric label="Cobertura eléctrica" explanation={'Energía disponible respecto a lo necesario al ritmo previsto. Es una previsión de abastecimiento. ' + recentBalance}>
          {work.supply ? percent(work.supply.electricity) : 'Sin dato'}
        </ConstructionMetric>
        <ConstructionMetric label="Cobertura de tesorería" explanation="Caja del país frente a la inversión y a los pagos aún pendientes de las demás obras activas. La previsión del ritmo inicial también tiene en cuenta los atrasos y el último balance.">
          {percent(work.fundingCoverage)}
        </ConstructionMetric>
      </dl>
      {(work.fundingCoverage < 1 || limitingFactors.length > 0) && <ul className="construction-cautions">
        {work.fundingCoverage < 1 && <li><CircleAlert size={14} aria-hidden="true" /> La caja actual no cubre toda la cartera activa y esta inversión.</li>}
        {limitingFactors.map(factor => <li key={factor}><CircleAlert size={14} aria-hidden="true" /> {factor}</li>)}
      </ul>}
    </section>

    {demand && <section className="construction-assessment-band">
      <h3><Network size={17} aria-hidden="true" /> Conexiones y demanda</h3>
      <dl className="construction-factor-values">
        <ConstructionMetric label="Viajes adicionales" explanation="Demanda equivalente anual estimada según los enlaces funcionales y la mejora de acceso y tiempos frente a la red vigente.">
          {quantity(demand.passenger)} viajes/año
        </ConstructionMetric>
        {demand.freight > 0 && <ConstructionMetric label="Mercancía adicional" explanation="Flujo de carga equivalente anual estimado según la conexión del corredor con la actividad productiva y la red existente.">
          {quantity(demand.freight)} t/año
        </ConstructionMetric>}
        {demand.improvedPairs > 0 && <ConstructionMetric label="Pares de destinos con mejora" explanation="Conexiones entre nodos cuyo acceso mejora al incorporar el trazado evaluado.">
          {quantity(demand.improvedPairs)}
        </ConstructionMetric>}
      </dl>
      {access.length > 0 && <details className="construction-disclosure">
        <summary>Cambios en el acceso estratégico</summary>
        <dl className="construction-detail-values">{access.map(([id, delta]) =>
          <ConstructionMetric key={id} label={regionName(id)} explanation="Diferencia en el índice regional de acceso estratégico con y sin el corredor. Se muestran hasta cuatro territorios de mayor mejora.">
            {delta > 0 ? '+' : ''}{quantity(delta * 100)} puntos
          </ConstructionMetric>)}</dl>
      </details>}
      {demand.passenger < 45_000 && demand.freight < 60_000 && <p className="construction-note" data-tone="risk">Demanda adicional reducida. Existe riesgo de infrautilización.</p>}
    </section>}

    {upkeep && <section className="construction-assessment-band">
      <h3><Wrench size={17} aria-hidden="true" /> Conservación y operación</h3>
      <dl className="construction-factor-values">
        <ConstructionMetric label="Conservación anual" explanation="Coste recurrente de conservación que devuelve la evaluación según el tipo de infraestructura y su inversión de referencia. Se aplica a partir del periodo siguiente a la entrega.">
          {money(upkeep.annualMaintenance)} / año
        </ConstructionMetric>
        <ConstructionMetric label="Operación anual" explanation="Componente recurrente de operación previsto por el motor para esta infraestructura. En las ampliaciones agregadas la evaluación solo imputa conservación.">
          {upkeep.annualOperation > 0 ? money(upkeep.annualOperation) + ' / año' : 'Sin partida propia'}
        </ConstructionMetric>
      </dl>
      <p className="construction-note"><Zap size={14} aria-hidden="true" /> Durante la obra, los insumos y las emisiones se contabilizan en el balance físico conforme avanzan los frentes.</p>
    </section>}

    {regions.length > 1 && <details className="construction-disclosure">
      <summary>Reparto territorial</summary>
      <dl className="construction-detail-values construction-territories">{regions.map(({ regionId, share }) =>
        <ConstructionMetric key={regionId} label={regionName(regionId)} explanation="Proporción de obra asignada al frente territorial por el motor. Determina su parte de las necesidades y del coste previsto.">
          {percent(share)}
        </ConstructionMetric>)}</dl>
    </details>}
  </div>;
}
