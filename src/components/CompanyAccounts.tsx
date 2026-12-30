import { addMonths } from '../game/calendar';
import { economyBalancePeriod, formatSpanishMonthLong, formatSpanishNumber } from '../game/concepts';
import type { BusinessFigures, Company } from '../game/enterprises/types';
import { latestCompanyStatement, type companyFigures } from '../game/enterprises/queries';
import { privateFramework } from '../game/enterprises/rules';
import type { GameState } from '../game/types';
import { EconomicFactor, ReadingRows } from './EconomyReadings';
import { Explain } from './Explain';
import './companyAccounts.css';

const millions = (amount: number) => `${formatSpanishNumber(amount * 1000, 2)} M USD`;
const people = (amount: number) => formatSpanishNumber(amount, 0);
const percent = (ratio: number) => `${formatSpanishNumber(ratio * 100, 2)} %`;

export function CompanyAccounts({ state, company, figures }: { state: GameState; company: Company; figures: ReturnType<typeof companyFigures> }) {
  const statement = latestCompanyStatement(company);
  const period = statement && `Balance de ${formatSpanishMonthLong(addMonths(statement.date, -1))}`;
  const closed = company.status === 'cerrada';
  const accountNotice = closed ? 'La empresa ha cesado su actividad. Se muestra su último balance conservado.' : undefined;
  const absentStatement = closed
    ? 'La empresa ha cesado su actividad y no se conserva ningún balance mensual.'
    : 'Las ventas, el resultado y la inversión del mes se conocerán al cerrar las primeras cuentas de la empresa.';
  const activityPeriod = economyBalancePeriod(state.territorialEconomy?.history.monthly.at(-1)?.date);
  const costs = statement && statement.revenue - statement.profit;
  const scale = statement && Math.max(statement.revenue, costs ?? 0);
  const resultTone = statement && (statement.profit < 0 ? 'loss' : statement.profit > 0 ? 'profit' : 'neutral');
  const profitHelp = statement && `${period}. Resultado tras descontar los costes de producción, el funcionamiento, el coste del crédito, la depreciación y los impuestos del periodo. Las ventas fueron ${millions(statement.revenue)}${costs !== undefined && costs >= 0 ? ` y la diferencia entre las ventas y el resultado fue ${millions(costs)}` : ''}.`;

  return <section className="company-accounts" aria-label="Cuentas de la empresa">
    <div className="company-results">
      <header><h4>Resultados</h4><small>{period ?? (closed ? 'Sin balance mensual' : 'Estimación inicial de la empresa')}</small></header>
      {statement ? <>
        {accountNotice && <p className="civic-muted">{accountNotice}</p>}
        <dl className="company-lead-values">
          <div><dt>Ventas del mes</dt><dd><Explain title="Ventas del mes" content={`${period}. Valor nominal atribuido a los bienes o servicios vendidos ese mes. El balance ya tiene en cuenta lo que la empresa no logró vender.`}>{millions(statement.revenue)}</Explain></dd></div>
          <div><dt>{statement.profit < 0 ? 'Pérdida del mes' : statement.profit > 0 ? 'Beneficio del mes' : 'Resultado del mes'}</dt>
            <dd data-result={resultTone}><Explain title="Resultado del mes" content={profitHelp}>{millions(statement.profit)}</Explain></dd></div>
        </dl>
        {scale && costs !== undefined && costs >= 0 ? <dl className="company-cost-comparison" aria-label="Ventas y costes del mes en la misma escala">
          <EconomicFactor label="Ventas" displayValue={millions(statement.revenue)} ratio={statement.revenue / scale}
            help={`${period}. Ingresos por ventas expresados en dólares corrientes. Las dos barras usan la misma escala.`} />
          <EconomicFactor label="Costes y cargos implícitos" displayValue={millions(costs)} ratio={costs / scale}
            help={`${period}. Es la diferencia entre las ventas y el resultado del mes. Reúne los conceptos que reducen el beneficio en una sola cifra.`} />
        </dl> : null}
      </> : <p className="civic-muted">{absentStatement}</p>}
      <ReadingRows values={[
        { label: 'Ventas a ritmo anual', value: millions(figures.annualSales), help: `${activityPeriod}. Valor nominal al ritmo anual de la actividad actual, descontando la parte de la producción que queda sin vender.` },
        { label: 'Inversión del último cierre', value: statement ? millions(statement.investment) : '—',
          help: statement ? `${period}. Inversión nominal registrada en las cuentas de la empresa durante ese mes.` : 'No hay un balance mensual del que extraer la inversión.' },
      ]} />
    </div>
    <div className="company-accounts-pair">
      <section><h4>Empleo y producción</h4>
        <dl className="company-lead-values">
          <div><dt>Plantilla estimada</dt><dd><Explain title="Plantilla estimada" content={`${activityPeriod}. Empleo que corresponde a la participación de la empresa en cada región donde produce.`}>{people(figures.employment)}</Explain></dd></div>
          <div><dt>VAB real a ritmo anual</dt><dd><Explain title="Valor añadido real" content={`${activityPeriod}. Valor que aporta la empresa después de descontar los bienes y servicios utilizados para producir. Se expresa al ritmo de un año y a precios de referencia de la campaña.`}>{millions(figures.valueAdded)}</Explain></dd></div>
        </dl>
        <ReadingRows values={[{ label: 'Instalaciones catalogadas activas', value: people(figures.facilities),
          help: 'Instalaciones que figuran en el registro físico de la empresa y cuya ficha sigue abierta.' }]} />
      </section>
      <section><h4>Situación financiera</h4>
        <ReadingRows values={[
          { label: 'Valoración orientativa', value: millions(figures.valuation), help: 'Estimación que combina activos y liquidez, resta la deuda y ajusta el resultado por el beneficio puesto en relación con las ventas. No es un precio de compraventa.' },
          { label: 'Activos productivos', value: millions(figures.assets), help: 'Valor nominal en las cuentas actuales de los medios de producción de la empresa, tras los ajustes y la depreciación ya contabilizados.' },
          { label: 'Liquidez', value: millions(figures.cash), help: 'Fondos disponibles en las cuentas actuales de la empresa, en dólares corrientes.' },
          { label: 'Deuda empresarial', value: millions(figures.debt), help: 'Importe que queda por devolver de la financiación de la empresa, en dólares corrientes.' },
          { label: 'Participación del Estado', value: percent(company.publicShare), help: 'Proporción del capital que pertenece al Estado. El control público exige superar la mitad del capital.' },
        ]} />
      </section>
    </div>
  </section>;
}

export function CompanyOperatingConditions({ state, company, figures }: { state: GameState; company: Company; figures: BusinessFigures }) {
  const period = economyBalancePeriod(state.territorialEconomy?.history.monthly.at(-1)?.date);
  const use = figures.capacity > 0;
  const missing = 'La empresa carece de capacidad productiva registrada para este indicador.';
  return <section className="company-reading-section"><h4>Condiciones de producción</h4>
    <ReadingRows values={[
      { label: 'Cobertura de puestos', value: use ? percent(figures.staffing) : '—',
        help: use ? `${period}. Proporción de los puestos que están cubiertos. Cada actividad regional cuenta según su capacidad en la empresa.` : missing },
      { label: 'Suministro de insumos', value: use ? percent(figures.availableInputs) : '—',
        help: use ? `${period}. Proporción de producción que permiten los suministros. Se pondera por la capacidad de cada actividad regional de la empresa.` : missing },
      { label: 'Productividad de la actividad', value: use ? formatSpanishNumber(figures.productivity, 2) : '—',
        help: use ? `${period}. Productividad de las actividades regionales en las que opera. El 1 corresponde a la referencia de la actividad.` : missing },
      { label: 'Confianza de inversión privada', value: percent(privateFramework(state, company.activityId).confidence),
        help: 'Grado de confianza de la inversión privada en esta actividad. Su cálculo considera las disposiciones vigentes y la situación institucional.' },
    ]} />
  </section>;
}
