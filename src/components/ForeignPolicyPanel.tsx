import { useState } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import { formatSpanishMonthLong } from '../game/concepts';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { foreignWorkforceReading, ordinaryDiplomacyPlan } from '../game/diplomacy/planning';
import { bilateralImpact, previousRelationMonth, type RelationCause } from '../game/diplomacy/relations';
import { authorizedForeignStaff, foreignDirectives, setForeignDirective } from '../game/diplomacy/service';
import type { ForeignDirective } from '../game/diplomacy/types';
import type { GameState, NewsReference } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { NationFlag } from './NationFlag';
import type { FinanceUpdate } from './PublicFinance';

type Plan = NonNullable<ReturnType<typeof ordinaryDiplomacyPlan>>;
const shareText = (value: number) => `${quantity(value * 100, 1)} %`;
const signed = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const causeNames: Record<RelationCause, string> = {
  ordinaria: 'Actividad ordinaria',
  mision: 'Misiones de los diplomáticos',
  actuacion: 'Actuaciones del Gobierno',
  acuerdo: 'Acuerdos internacionales',
  entrega: 'Entregas cumplidas',
  incumplimiento: 'Entregas incompletas',
  incidencia: 'Acontecimientos y otras incidencias',
};

function effortFactors(row: Plan['countries'][number] | undefined) {
  if (!row) return 'Este país no reúne ahora las condiciones para recibir trabajo ordinario. Las misiones individuales permiten atender otros destinos.';
  const links = [row.proximity >= .9 && 'la cercanía', row.link > 0 && 'el comercio', row.presence > 0 && 'nuestra representación',
    row.ally && 'la alianza', row.cooperation && 'la cooperación vigente'].filter(Boolean);
  return links.length ? `El ministerio tiene en cuenta ${new Intl.ListFormat('es').format(links as string[])}. La directriz cambia su peso relativo.`
    : 'La directriz pondera las circunstancias del país frente a las del resto de destinos.';
}

export function ForeignRelationReport({ state, country, plan }: { state: GameState; country: string; plan?: Plan }) {
  const period = previousRelationMonth(state, country);
  const month = formatSpanishMonthLong(`${period.month}-01`);
  const forecast = plan?.countries.find(row => row.id === country);
  const recent = state.exchange?.relationChanges?.[country]?.slice(-6).reverse() ?? [];
  return <div className="foreign-relation-report">
    <div>
      <h4>Cómo ha cambiado la relación</h4>
      {period.complete || period.contributions.length ? <Explain title="Variación registrada" content="Suma los cambios aplicados durante el mes indicado, con el redondeo y los límites que usa la relación bilateral.">
        <strong className={period.total < 0 ? 'foreign-incidence' : 'foreign-positive'}>{signed.format(period.total)} puntos</strong>
        {' '}{period.complete ? `durante ${month}` : `en el registro parcial de ${month}`}
      </Explain> : <p>Aún no hay un registro completo para {month}.</p>}
      {!!period.contributions.length && <ul className="foreign-relation-sources">
        {period.contributions.map(row => <li key={row.cause}><span>{causeNames[row.cause]}</span> <b>{signed.format(row.points)} puntos</b></li>)}
      </ul>}
      {recent.length > 0 && <details className="foreign-recent"><summary>Consultar hechos recientes</summary>
        <ul>{recent.map((row, index) => <li key={`${row.date}/${index}`}>{row.reason} ({signed.format(row.points)} puntos) ·
          {' '}{row.since ? `${formatCalendarDateShort(row.since)} a ` : ''}{formatCalendarDateShort(row.date)}</li>)}</ul>
      </details>}
    </div>
    {plan && <div>
      <h4>Trabajo ordinario con la directriz vigente</h4>
      {forecast ? <p><Explain title="Parte del esfuerzo mensual" content={effortFactors(forecast)}>
        <b>{shareText(forecast.share)}</b> del trabajo previsto
      </Explain>. La previsión con las condiciones actuales es de {signed.format(bilateralImpact(state, country, forecast.points))} puntos el próximo mes.</p>
        : <p>{effortFactors(undefined)}</p>}
      {forecast && <p className="civic-muted">La representación, la confianza entre ambos gobiernos y la estabilidad del país influyen en el resultado. Una restricción o una interrupción puede reducirlo.</p>}
    </div>}
  </div>;
}

export function ForeignPolicyPanel({ state, update, current, onCountry, onReference }: {
  state: GameState; update?: FinanceUpdate; current?: Plan; onCountry: (id: string) => void; onReference?: (reference: NewsReference) => void;
}) {
  const office = state.exterior!;
  const [draft, setDraft] = useState<ForeignDirective>();
  if (!current) return null;
  const selected = draft ?? office.directive;
  const isDraft = selected !== office.directive;
  const plan = isDraft ? ordinaryDiplomacyPlan(state, selected)! : current;
  const editable = !!update && canTakeDirectExecutiveDecision(state);
  const most = [...plan.countries].sort((a, b) => b.share - a.share).slice(0, 5);
  const others = plan.countries.reduce((sum, row) => sum + row.share, 0) - most.reduce((sum, row) => sum + row.share, 0);
  const prior = new Map(current.countries.map(row => [row.id, row.share]));
  const loss = [...plan.countries].map(row => ({ id: row.id, delta: row.share - (prior.get(row.id) ?? 0) }))
    .filter(row => row.delta < -.0005).sort((a, b) => a.delta - b.delta).slice(0, 3);
  const last = office.lastOrdinary;
  const staff = foreignWorkforceReading(state);
  const message = (area: 'servicio' | 'formacion' | 'representacion') => onReference?.({ kind: 'ministry-budget', id: `exteriores/${area}` });
  return <section className="transport-section foreign-section" aria-label="Política exterior ordinaria">
    <h3>Política exterior ordinaria</h3>
    <p><b>Directriz vigente</b> · {foreignDirectives[office.directive].label}</p>
    <div className="foreign-fields">
      <label className="foreign-field">Comparar directrices<select value={selected}
        onChange={event => setDraft(event.currentTarget.value as ForeignDirective)}>
        {(Object.keys(foreignDirectives) as ForeignDirective[]).map(id => <option key={id} value={id}>{foreignDirectives[id].label}</option>)}
      </select></label>
      <button type="button" className="treasury-action treasury-primary" disabled={!editable || !isDraft}
        onClick={() => { update?.(currentState => setForeignDirective(currentState, selected)); setDraft(undefined); }}>Aplicar directriz</button>
    </div>
    <p>{foreignDirectives[selected].detail}</p>
    <div className="foreign-effort">
      <h4>{isDraft ? 'Reparto previsto con la alternativa' : 'Reparto del trabajo con la directriz vigente'}</h4>
      <p className="civic-muted">Es la parte del esfuerzo mensual que recibiría cada destino con los recursos y las relaciones de hoy.</p>
      {most.length ? <ol>{most.map(row => <li key={row.id}>
        <button type="button" className="civic-link" onClick={() => onCountry(row.id)}>
          <NationFlag nation={state.nations[row.id]} showInfo={false} />{state.nations[row.id].name}
        </button>
        <Explain title={`Trabajo previsto en ${state.nations[row.id].name}`} content={
          `${effortFactors(row)} ${isDraft ? `Con la directriz vigente recibe el ${shareText(prior.get(row.id) ?? 0)} del trabajo previsto.` : ''}`.trim()
        }><span>{shareText(row.share)}{isDraft && ` (${signed.format((row.share - (prior.get(row.id) ?? 0)) * 100)} pp)`}</span></Explain>
        <meter aria-label={`Parte del trabajo en ${state.nations[row.id].name}`} max={1} value={row.share} />
      </li>)}
      {plan.countries.length > most.length && <li><span>Otros {plan.countries.length - most.length} destinos</span><strong>{shareText(others)}</strong></li>}</ol>
        : <p>No hay destinos donde sostener trabajo ordinario con las circunstancias actuales.</p>}
      {isDraft && loss.length > 0 && <p>Recibirían menos atención {new Intl.ListFormat('es').format(loss.map(row => state.nations[row.id].name))}.</p>}
    </div>
    {last ? <p><Explain title="Resultado del último ciclo mensual" content="Cuenta los países cuya relación cambió por el trabajo ordinario, después de aplicar sus límites. Las misiones y las actuaciones del Gobierno se registran aparte.">
      Con la directriz «{foreignDirectives[last.directive].label.toLocaleLowerCase('es')}», la actividad ordinaria mejoró {quantity(last.improved, 0)} relaciones y empeoró {quantity(last.declined, 0)} en el balance del {formatCalendarDateShort(last.date)}.
    </Explain></p> : <p>Aún no se ha completado el primer mes de actividad ordinaria.</p>}
    <div className="foreign-workforce">
      <h4>Medios del servicio exterior</h4>
      <p><Explain title="Plantilla del servicio exterior"
        content={`Cuenta a los profesionales que ya trabajan, incluidos los diplomáticos con encargos individuales. Las nuevas promociones necesitan ${staff.trainingTime} meses de formación con financiación completa, y ocupan plazas disponibles.`}>
        <strong>{quantity(staff.trained, 0)} profesionales en servicio</strong> de {quantity(authorizedForeignStaff(state), 0)} plazas autorizadas
      </Explain> · <Explain title="Personas en formación" content="Personal admitido en una promoción que todavía no ha completado el periodo de formación financiado.">
        {quantity(staff.training, 0)} en formación
      </Explain></p>
      <p><Explain title="Dotación necesaria para la red"
        content="Referencia de personal con la que el servicio exterior estima cuánto puede aprovechar sus embajadas y consulados. Una ampliación de la red eleva esta necesidad.">
        Dotación de referencia de la red de sedes: <b>{quantity(staff.representation.staffingNeed, 0)} profesionales</b>
      </Explain>. {staff.representation.staffing < 1 ? 'La plantilla disponible limita el funcionamiento de la red.' : 'La plantilla puede cubrir las necesidades de la red actual.'}</p>
      <p>{office.lastClose ? `Pagos comprobados en el balance del ${formatCalendarDateShort(office.lastClose)}` : 'Financiación de referencia al comenzar la partida'}.</p>
      <ul className="foreign-paid">
        {([
          ['Nómina', office.paid.payroll, 'Si queda sueldo sin pagar, el ministerio puede sostener menos trabajo ordinario, misiones y formación.'],
          ['Servicio exterior', office.paid.service, 'Recursos pagados en relación con las necesidades ordinarias. Refuerzan el trabajo que el ministerio reparte entre los países.'],
          ['Formación', office.paid.training, 'Parte de las necesidades de formación pagada. Si la nómina o la formación se queda corta, entran menos aspirantes y los cursos avanzan más despacio.'],
          ['Mantenimiento', staff.representation.maintenance, 'Parte de los gastos de funcionamiento y conservación de las sedes cubierta con los pagos del mes.'],
        ] as const).map(([label, percent, help]) => <li key={label}>
          <Explain title={label} content={help}>{label} <strong>{shareText(percent)}</strong></Explain>
        </li>)}
      </ul>
      <p>Más personal cualificado permite sostener más actividad ordinaria, con rendimientos decrecientes. La gestión del ministro condiciona la formación y el uso de los recursos. La Dirección de Diplomacia coordina específicamente el trabajo con otros gobiernos.</p>
      {onReference && <div className="foreign-links">
        <button type="button" className="civic-link" onClick={() => message('servicio')}>Financiación del servicio exterior</button>
        <button type="button" className="civic-link" onClick={() => message('formacion')}>Contratación y formación</button>
        <button type="button" className="civic-link" onClick={() => message('representacion')}>Mantenimiento de las sedes</button>
      </div>}
    </div>
  </section>;
}
