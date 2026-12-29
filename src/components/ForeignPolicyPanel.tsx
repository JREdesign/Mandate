import { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, Banknote, CircleCheck, Globe2, GraduationCap, Info, Landmark, UsersRound } from 'lucide-react';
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
import { NationReference } from './NationReference';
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

export function ForeignMonthlyForecast({ state, country, plan }: { state: GameState; country: string; plan?: Plan }) {
  const forecast = plan?.countries.find(row => row.id === country);
  const points = forecast ? bilateralImpact(state, country, forecast.points) : 0;
  return <div className="foreign-indicator">
    <span className="foreign-indicator-label">Previsión mensual</span>
    <Explain title="Cambio previsto por el trabajo ordinario" content={<>
      <span className="tooltip-copy">{forecast ? 'Estima el cambio durante el próximo mes con los recursos y la directriz vigentes. La receptividad depende de la estabilidad del país y de las restricciones o interrupciones. La ganancia disminuye cuando la relación ya es alta.' : effortFactors(undefined)}</span>
      {forecast && <span className="tooltip-copy">{effortFactors(forecast)}</span>}
    </>}>
      <strong className={`foreign-indicator-value ${points > 0 ? 'foreign-positive' : points < 0 ? 'foreign-incidence' : ''}`}>
        {forecast ? `${signed.format(points)} ${Math.abs(points) === 1 ? 'punto' : 'puntos'}` : 'Sin trabajo previsto'}
      </strong>
    </Explain>
    {forecast && <span className="foreign-indicator-note">{shareText(forecast.share)} del esfuerzo ordinario</span>}
  </div>;
}

export function ForeignRelationReport({ state, country }: { state: GameState; country: string }) {
  const period = previousRelationMonth(state, country);
  const month = formatSpanishMonthLong(`${period.month}-01`);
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
  </div>;
}

function ForeignWorkforce({ state, onReference }: { state: GameState; onReference?: (reference: NewsReference) => void }) {
  const office = state.exterior!;
  const last = office.lastOrdinary;
  const staff = foreignWorkforceReading(state);
  const limit = authorizedForeignStaff(state);
  const enough = staff.representation.staffing >= 1;
  const StatusIcon = enough ? CircleCheck : Info;
  const payments = [
    { Icon: Banknote, label: 'Nóminas', value: office.paid.payroll, help: 'La parte de las nóminas que se ha pagado. Los sueldos pendientes reducen el trabajo diplomático, el apoyo a las misiones y la formación.' },
    { Icon: Globe2, label: 'Actividad', value: office.paid.service, help: 'Los recursos pagados en relación con las necesidades ordinarias. Refuerzan el trabajo que el ministerio reparte entre los países.' },
    { Icon: GraduationCap, label: 'Formación', value: office.paid.training, help: 'La parte de los medios de formación cubierta. Si faltan fondos, entran menos aspirantes y los cursos avanzan más despacio.' },
    { Icon: Landmark, label: 'Sedes', value: staff.representation.maintenance, help: 'La parte de los gastos de funcionamiento y conservación de las sedes cubierta con los pagos del mes.' },
  ];
  const budget = [ ['servicio', 'Financiación'], ['formacion', 'Formación'], ['representacion', 'Mantenimiento'] ] as const;
  return <section className="foreign-workforce" aria-label="Medios del Servicio Exterior">
    <h4><UsersRound size={18} aria-hidden="true" /> Medios del Servicio Exterior</h4>
    <div className="foreign-staffing-grid">
      <div className="foreign-staffing-count">
        <Explain title="Plantilla del servicio exterior" content={`Cuenta a los profesionales en servicio, incluidos los diplomáticos con encargos individuales. La ley autoriza ${quantity(limit, 0)} plazas. La financiación y la gestión ministerial determinan cuántos profesionales pueden formarse y cuánto trabajo ordinario puede sostener el servicio.`}>
          <strong>{quantity(staff.trained, 0)} <small>/ {quantity(limit, 0)}</small></strong>
        </Explain>
        <span>Profesionales en servicio</span>
        <meter aria-label="Plazas ocupadas de la plantilla autorizada" max={limit} value={staff.trained} />
        <Explain title="Dotación de referencia de la red" content={`La red actual necesita ${quantity(staff.representation.staffingNeed, 0)} profesionales para aprovechar toda su capacidad instalada. La necesidad aumenta si se amplían las embajadas o los consulados.`}>
          <span className={`foreign-staffing-status ${enough ? 'foreign-positive' : 'foreign-incidence'}`}><StatusIcon size={15} aria-hidden="true" />
            {enough ? 'Plantilla suficiente para las sedes' : 'Falta personal para atender las sedes'}</span>
        </Explain>
      </div>
      <div className="foreign-staffing-count">
        <Explain title="Profesionales en formación" content={`Cuenta las personas admitidas que aún no han terminado el curso. El itinerario vigente necesita ${staff.trainingTime} meses con financiación completa. La nómina y la asignación de formación condicionan el ritmo real.`}>
          <strong>{quantity(staff.training, 0)}</strong>
        </Explain>
        <span>En formación</span>
      </div>
    </div>
    <section className="foreign-workforce-group">
      <header><h5>Financiación efectiva</h5><small>{office.lastClose ? `Balance del ${formatCalendarDateShort(office.lastClose)}` : 'Referencia de apertura'}</small></header>
      <ul className="foreign-payment-grid">
        {payments.map(({ Icon, label, value, help }) => <li key={label}>
          <Explain title={label} content={help}><span><Icon size={16} aria-hidden="true" /> {label}</span><strong>{shareText(value)}</strong></Explain>
        </li>)}
      </ul>
    </section>
    <section className="foreign-workforce-group">
      <header><h5>Resultados del último mes</h5>{last && <small>Balance del {formatCalendarDateShort(last.date)}</small>}</header>
      {last ? <Explain title="Trabajo ordinario en el último balance"
        content={`Cuenta los países cuya relación cambió por el trabajo ordinario con la directriz «${foreignDirectives[last.directive].label.toLocaleLowerCase('es')}». Aplica los límites de la relación y deja aparte las misiones y las actuaciones puntuales.`}>
        <span className="foreign-result-grid">
          <span><strong className={last.improved ? 'foreign-positive' : undefined}><ArrowUp size={18} aria-hidden="true" />{quantity(last.improved, 0)}</strong>Relaciones mejoradas</span>
          <span><strong className={last.declined ? 'foreign-incidence' : undefined}><ArrowDown size={18} aria-hidden="true" />{quantity(last.declined, 0)}</strong>Relaciones deterioradas</span>
        </span>
      </Explain> : <p className="civic-muted">El primer balance de actividad ordinaria está pendiente.</p>}
    </section>
    {onReference && <nav className="foreign-links foreign-workforce-links" aria-label="Presupuestos del Servicio Exterior">
      {budget.map(([area, label]) => <button type="button" className="civic-link" key={area}
        onClick={() => onReference({ kind: 'ministry-budget', id: `exteriores/${area}` })}>{label}</button>)}
    </nav>}
  </section>;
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
        <NationReference nation={state.nations[row.id]} onReference={onReference} />
        <Explain title={`Trabajo previsto en ${state.nations[row.id].name}`} content={
          `${effortFactors(row)} ${isDraft ? `Con la directriz vigente recibe el ${shareText(prior.get(row.id) ?? 0)} del trabajo previsto.` : ''}`.trim()
        }><span>{shareText(row.share)}{isDraft && ` (${signed.format((row.share - (prior.get(row.id) ?? 0)) * 100)} pp)`}</span></Explain>
        <meter aria-label={`Parte del trabajo en ${state.nations[row.id].name}`} max={1} value={row.share} />
        <button type="button" className="civic-link" aria-label={`Ver diplomacia con ${state.nations[row.id].name}`} onClick={() => onCountry(row.id)}>
          <ArrowUpRight size={16} aria-hidden="true" />
        </button>
      </li>)}
      {plan.countries.length > most.length && <li><span>Otros {plan.countries.length - most.length} destinos</span><strong>{shareText(others)}</strong></li>}</ol>
        : <p>No hay destinos donde sostener trabajo ordinario con las circunstancias actuales.</p>}
      {isDraft && loss.length > 0 && <div className="foreign-links">
        <span>Recibirían menos atención</span>
        {loss.map(row => <NationReference key={row.id} nation={state.nations[row.id]} onReference={onReference} flag={false} />)}
      </div>}
    </div>
    <ForeignWorkforce state={state} onReference={onReference} />
  </section>;
}
