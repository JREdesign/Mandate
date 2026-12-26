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
    ? `La estimación usa los suministros registrados desde el ${formatCalendarDateShort(work.supply.from)} hasta el día anterior al ${formatCalendarDateShort(work.supply.to)}.`
    : 'Todavía no hay datos de abastecimiento con los que estimar la disponibilidad.';
  const limitingFactors = [
    work.labor < 1 && 'No contamos con suficientes trabajadores para alguna de las zonas de obra.',
    work.supply && work.materialSupply < 1 && `Los suministros cubren en conjunto el ${percent(work.materialSupply)} de las necesidades. La escasez del recurso más difícil de conseguir frena la obra.`,
    work.funding < 1 && 'El dinero disponible en caja limita el ritmo de los primeros trabajos.',
    work.fronts.some(front => front.blocked) && 'No podemos avanzar en las zonas donde el Gobierno no tiene control efectivo.',
  ].filter(factor => typeof factor === 'string');
  const access = Object.entries(accessDelta ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 4);

  return <div className="construction-assessment">
    <section aria-label="Resumen de la inversión" className="construction-estimate-lead">
      <dl className="construction-finishes">
        <ConstructionMetric label="Inversión estimada" explanation={(investmentBasis ?? 'Coste estimado para realizar la obra con las dimensiones propuestas.') +
          ' Los pagos se contabilizan conforme progresa la obra.'}>{money(project.cost)}</ConstructionMetric>
        <ConstructionMetric label="Duración estimada" explanation="La duración depende de la gestión, los suministros, el personal y el dinero disponible. La obra no podrá terminar hasta que se complete la zona de trabajo más lenta.">
          {work.months !== undefined && project.due ? months(work.months) : 'Sin plazo fiable'}
        </ConstructionMetric>
        <ConstructionMetric label="Finalización prevista" explanation="Fecha orientativa de entrega según el ritmo de los trabajos. Puede cambiar si cambian los recursos disponibles o el avance de las obras.">
          {project.due ? <time dateTime={project.due}>{constructionMonth(project.due)}</time> : 'Sin fecha fiable'}
        </ConstructionMetric>
      </dl>
      <p className="construction-reference">
        <Explain title="Duración de referencia" content={<span className="tooltip-copy">Tiempo previsto para una obra de este tipo y tamaño antes de tener en cuenta los trabajadores, suministros y fondos disponibles.</span>}>
          {months(project.months)} de referencia
        </Explain>
      </p>
    </section>

    <div className="construction-assessment-columns">
      <section>
        <h3><HardHat size={17} aria-hidden="true" /> Recursos humanos</h3>
        {project.workVolume !== undefined && <p className="construction-workload">
          <Explain title="Volumen total de trabajo" content={<span className="tooltip-copy">Trabajo necesario para completar toda la obra. Una persona-mes equivale al trabajo de una persona durante un mes. Las cifras de personal que aparecen debajo corresponden a un mismo periodo.</span>}>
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
            explanation="Cantidad total de material prevista para la obra. Se irá consumiendo a medida que se completen los trabajos de cada zona.">
            {quantity(inputs.inputs[id])} {RESOURCES[id].unit}
          </ConstructionMetric>)}
          <ConstructionMetric label="Electricidad de obra" explanation="Electricidad necesaria para terminar la obra. Su consumo se contabiliza conforme avanzan los trabajos.">
            {quantity(inputs.electricity)} MWh
          </ConstructionMetric>
        </dl>
      </section>
    </div>

    <section className="construction-assessment-band">
      <h3><ChartNoAxesCombined size={17} aria-hidden="true" /> Capacidad de ejecución</h3>
      <dl className="construction-factor-values">
        <ConstructionMetric label="Gestión ministerial" explanation="Combina la capacidad del Ministerio para dirigir la obra con los recursos financieros de los que dispone. Una menor capacidad de gestión o de financiación puede ralentizar el trabajo.">
          {percent(work.administration)}
        </ConstructionMetric>
        <ConstructionMetric label="Cobertura de materiales" explanation={'Proporción de las necesidades que puede cubrir el material más escaso al ritmo previsto. ' + recentBalance}>
          {work.supply ? percent(work.supply.materials) : 'Sin dato'}
        </ConstructionMetric>
        <ConstructionMetric label="Cobertura eléctrica" explanation={'Estimación de cuánta electricidad puede abastecerse frente a la que necesitaría la obra al ritmo previsto. ' + recentBalance}>
          {work.supply ? percent(work.supply.electricity) : 'Sin dato'}
        </ConstructionMetric>
        <ConstructionMetric label="Cobertura de tesorería" explanation="Compara el dinero en caja con el coste de esta obra y los pagos que aún quedan de las demás obras en curso. Los atrasos y las últimas cuentas también influyen en la estimación del ritmo inicial.">
          {percent(work.fundingCoverage)}
        </ConstructionMetric>
      </dl>
      {(work.fundingCoverage < 1 || limitingFactors.length > 0) && <ul className="construction-cautions">
        {work.fundingCoverage < 1 && <li><CircleAlert size={14} aria-hidden="true" /> El dinero disponible no basta para cubrir esta inversión y todos los pagos pendientes de las obras en curso.</li>}
        {limitingFactors.map(factor => <li key={factor}><CircleAlert size={14} aria-hidden="true" /> {factor}</li>)}
      </ul>}
    </section>

    {demand && <section className="construction-assessment-band">
      <h3><Network size={17} aria-hidden="true" /> Conexiones y demanda</h3>
      <dl className="construction-factor-values">
        <ConstructionMetric label="Viajes adicionales" explanation="Estimación anual de viajes adicionales según las conexiones que ofrecería esta obra y las mejoras de acceso y tiempo respecto a la red actual.">
          {quantity(demand.passenger)} viajes/año
        </ConstructionMetric>
        {demand.freight > 0 && <ConstructionMetric label="Mercancía adicional" explanation="Toneladas adicionales que podrían transportarse al año según cómo conectaría este corredor las actividades productivas con la red actual.">
          {quantity(demand.freight)} t/año
        </ConstructionMetric>}
        {demand.improvedPairs > 0 && <ConstructionMetric label="Pares de destinos con mejora" explanation="Número de pares de destinos entre los que resultaría más fácil viajar gracias al nuevo trazado.">
          {quantity(demand.improvedPairs)}
        </ConstructionMetric>}
      </dl>
      {access.length > 0 && <details className="construction-disclosure">
        <summary>Cambios en el acceso estratégico</summary>
        <dl className="construction-detail-values">{access.map(([id, delta]) =>
          <ConstructionMetric key={id} label={regionName(id)} explanation="Cambio estimado en la facilidad de acceso de cada región gracias al nuevo corredor. Se muestran hasta cuatro de las regiones más beneficiadas.">
            {delta > 0 ? '+' : ''}{quantity(delta * 100)} puntos
          </ConstructionMetric>)}</dl>
      </details>}
      {demand.passenger < 45_000 && demand.freight < 60_000 && <p className="construction-note" data-tone="risk">La demanda adicional prevista es baja. Existe el riesgo de que se utilice poco la nueva infraestructura.</p>}
    </section>}

    {upkeep && <section className="construction-assessment-band">
      <h3><Wrench size={17} aria-hidden="true" /> Conservación y operación</h3>
      <dl className="construction-factor-values">
        <ConstructionMetric label="Conservación anual" explanation="Gasto anual estimado para mantener la infraestructura, según su tipo y coste de referencia. Se empieza a contabilizar el periodo siguiente a la entrega.">
          {money(upkeep.annualMaintenance)} / año
        </ConstructionMetric>
        <ConstructionMetric label="Operación anual" explanation="Gasto anual previsto para prestar el servicio con esta infraestructura. En las ampliaciones colectivas de instalaciones, la estimación de la obra solo incluye el mantenimiento.">
          {upkeep.annualOperation > 0 ? money(upkeep.annualOperation) + ' / año' : 'Sin partida propia'}
        </ConstructionMetric>
      </dl>
      <p className="construction-note"><Zap size={14} aria-hidden="true" /> Los materiales, la energía y las emisiones se contabilizan a medida que avanzan los trabajos.</p>
    </section>}

    {regions.length > 1 && <details className="construction-disclosure">
      <summary>Reparto territorial</summary>
      <dl className="construction-detail-values construction-territories">{regions.map(({ regionId, share }) =>
        <ConstructionMetric key={regionId} label={regionName(regionId)} explanation="Parte de la obra prevista para esta región. Determina qué proporción del coste y de los recursos le corresponde.">
          {percent(share)}
        </ConstructionMetric>)}</dl>
    </details>}
  </div>;
}
