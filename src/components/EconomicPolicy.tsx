import { useMemo, useState } from 'react';
import { ArrowRight, BadgePercent, CircleDollarSign, Coins, Plus, SlidersHorizontal } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { formatSpanishDateLong } from '../game/concepts';
import { ACTIVITIES, ACTIVITY_BY_ID, SECTOR_LABELS } from '../game/economy/activities';
import { ECONOMY_LAWS } from '../game/economy/portfolioCatalog';
import { ECONOMIC_SECTORS } from '../game/economy/types';
import { companyTaxProjection } from '../game/enterprises/model';
import { enactEconomicProgram, MAX_PROGRAM_MONTHS, programActionAvailable, programForProjection, quoteEconomicProgram, stopEconomicProgram } from '../game/enterprises/programs';
import { AID_LEVELS, ECONOMIC_INSTRUMENTS, type EconomicInstrument, type EconomicProgram, type EconomicProgramRequest, type EconomicScope } from '../game/enterprises/programTypes';
import { economicPrograms, economicScopeName, nextProgramClose, policyForClose, programStatus, scopeObservation, standardCompanyTax } from '../game/enterprises/selectivePolicy';
import { controlsServiceRegion } from '../game/territory/orders';
import type { GameState } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';

const icons = { 'financiacion-selectiva': Coins, 'exencion-selectiva': BadgePercent, 'recargo-selectivo': CircleDollarSign } as const;
const instruments = Object.keys(ECONOMIC_INSTRUMENTS) as EconomicInstrument[];
const legalFramework = { 'financiacion-selectiva': ECONOMY_LAWS.aid, 'exencion-selectiva': ECONOMY_LAWS.relief, 'recargo-selectivo': ECONOMY_LAWS.surcharge };
const describeIntensity = (program: EconomicProgram) => program.instrument === 'financiacion-selectiva' ? AID_LEVELS[program.intensity - 1]
  : `${program.instrument === 'exencion-selectiva' ? 'Reducción' : 'Aumento'} de ${program.intensity} puntos`;

type Editor = { instrument: EconomicInstrument; scope: EconomicScope; program?: EconomicProgram };
export type EconomicPolicyFocus = { program?: string; scope?: EconomicScope; compose?: boolean };

export function EconomicPolicy({ state, update, focus, onLaw, suspended }: {
  state: GameState; update?: FinanceUpdate; focus?: EconomicPolicyFocus; onLaw: (id: string) => void; suspended?: boolean;
}) {
  const [detail, inspect] = useState(focus?.program);
  const [editor, edit] = useState<Editor | undefined>(focus?.compose && focus.scope ? { instrument: 'financiacion-selectiva', scope: focus.scope } : undefined);
  const [filter, setFilter] = useState<'actual' | 'historial'>('actual');
  const all = economicPrograms(state).filter(item => !focus?.scope || item.scope.sector === focus.scope.sector);
  const live = all.filter(item => !['Finalizado', 'Cancelado'].includes(programStatus(state, item)));
  const finished = all.filter(item => !live.includes(item));
  const programs = filter === 'actual' ? live : finished;
  const focused = economicPrograms(state).find(item => item.id === detail);
  const openNew = (instrument: EconomicInstrument) => edit({ instrument, scope: focus?.scope ?? { sector: 'tecnologia' } });
  const enabled = !!update && programActionAvailable(state);
  return <section className="transport-section economy-policy-section" aria-label="Política económica">
    {focus?.scope && <p className="economy-policy-scope">Programas de {SECTOR_LABELS[focus.scope.sector].toLocaleLowerCase('es')}</p>}
    <div className="economy-policy-actions">{instruments.map(instrument => {
      const Icon = icons[instrument];
      return <button type="button" className="treasury-action" key={instrument} aria-haspopup="dialog" onClick={() => openNew(instrument)}>
        <Icon size={20} aria-hidden="true" /><span>{ECONOMIC_INSTRUMENTS[instrument]}</span><Plus size={14} aria-hidden="true" />
      </button>;
    })}</div>
    <div className="treasury-section-head economy-program-heading"><h3>Programas económicos</h3>
      <nav className="economy-policy-switch" aria-label="Filtrar programas">
        <button type="button" className="treasury-action" aria-pressed={filter === 'actual'} onClick={() => setFilter('actual')}>En cartera</button>
        <button type="button" className="treasury-action" aria-pressed={filter === 'historial'} onClick={() => setFilter('historial')}>Historial</button>
      </nav>
    </div>
    {programs.length ? <ul className="economy-program-list">{[...programs].reverse().map(program => {
      const status = programStatus(state, program);
      const Icon = icons[program.instrument];
      return <li key={program.id}>
        <div className="economy-program-icon"><Icon size={20} aria-hidden="true" /></div>
        <div><h4>{program.label}</h4><small>{describeIntensity(program)} · {program.scope.regionId ? 'Regional' : 'Nacional'}</small></div>
        <div className="economy-program-status"><strong>{status}</strong><small>{program.expires ? `Hasta el ${formatCalendarDateShort(program.expires)}` : 'Sin fecha de término'}</small></div>
        <button type="button" className="treasury-link" aria-label={`Consultar ${program.label}`} aria-haspopup="dialog" onClick={() => inspect(program.id)}>Consultar <ArrowRight size={14} aria-hidden="true" /></button>
      </li>;
    })}</ul> : <p className="treasury-quiet">{filter === 'actual' ? 'Puedes preparar financiación o modificar el impuesto sobre los beneficios de un sector o actividad.'
      : 'Los programas terminados y cancelados aparecerán aquí.'}</p>}
    {focused && !editor && <ProgramDetail key={focused.id} state={state} program={focused} update={update} suspended={suspended}
      close={() => inspect(undefined)} onEdit={() => edit({ instrument: focused.instrument, scope: focused.scope, program: focused })} />}
    {editor && <ProgramEditor key={editor.program?.id ?? editor.instrument} state={state} options={editor} update={update} enabled={enabled}
      suspended={suspended} close={() => edit(undefined)} onLaw={onLaw} />}
  </section>;
}

function ProgramEditor({ state, options, enabled, update, close, suspended, onLaw }: {
  state: GameState; options: Editor; enabled: boolean; update?: FinanceUpdate; close: () => void; suspended?: boolean;
  onLaw: (id: string) => void;
}) {
  const { instrument, program } = options;
  const financing = instrument === 'financiacion-selectiva';
  const Icon = icons[instrument];
  const [scope, setScope] = useState(options.scope);
  const [specific, setSpecific] = useState(!!scope.activityId);
  const [intensity, setIntensity] = useState(program?.intensity ?? (financing ? 3 : 5));
  const [months, setMonths] = useState(program?.months ?? 12);
  const [indefinite, setIndefinite] = useState(program?.months === 0);
  const regions = Object.values(state.territorialEconomy!.regions).filter(row => controlsServiceRegion(state, row.id)).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const definitions = ACTIVITIES.filter(item => item.sector === scope.sector);
  const request = useMemo<EconomicProgramRequest>(() => ({ instrument, scope: { ...scope, activityId: specific ? scope.activityId : undefined }, intensity,
    months: indefinite ? 0 : months }), [instrument, scope, specific, intensity, indefinite, months]);
  const quote = quoteEconomicProgram(state, request, program?.id);
  const draft = useMemo(() => programForProjection(state, request, program?.id), [state, request, program?.id]);
  const revenue = useMemo(() => draft ? { current: companyTaxProjection(state), proposed: companyTaxProjection(state, draft) } : undefined, [state, draft]);
  const general = standardCompanyTax(state);
  const change = revenue?.proposed !== undefined && revenue.current !== undefined ? revenue.proposed - revenue.current : undefined;
  const empirical = state.finance?.monthly.at(-1);
  const sign = instrument === 'exencion-selectiva' ? -1 : 1;
  const projectedRate = Math.max(0, Math.min(85, general + sign * intensity));
  return <TreasuryDialog title={program ? `Revisar ${ECONOMIC_INSTRUMENTS[instrument].toLocaleLowerCase('es')}` : ECONOMIC_INSTRUMENTS[instrument]}
    subtitle="Política económica" icon={Icon} closeLabel="Cerrar borrador del programa" className="economy-policy-dialog" suspended={suspended} onClose={close}
    footer={<><button type="button" className="treasury-action" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!enabled || !!quote.error} onClick={() => {
        update?.(previous => enactEconomicProgram(previous, request, program?.id)); close();
      }}>{program?.suspended ? 'Reactivar programa' : program ? 'Aplicar cambios' : 'Aprobar programa'}</button></>}>
    <div className="economy-program-form">
      <fieldset disabled={!!program}><legend>Actividad económica</legend>
        <nav className="economy-policy-switch" aria-label="Detalle del ámbito económico">
          <button type="button" className="treasury-action" aria-pressed={!specific} onClick={() => setSpecific(false)}>Sector completo</button>
          <button type="button" className="treasury-action" aria-pressed={specific} onClick={() => { setSpecific(true); setScope({ ...scope, activityId: scope.activityId ?? definitions[0]?.id }); }}>Actividad concreta</button>
        </nav>
        <label>Sector<select value={scope.sector} onChange={event => {
          const sector = event.currentTarget.value as EconomicScope['sector'];
          setScope({ ...scope, sector, activityId: ACTIVITIES.find(item => item.sector === sector)?.id });
        }}>{ECONOMIC_SECTORS.map(sector => <option key={sector} value={sector}>{SECTOR_LABELS[sector]}</option>)}</select></label>
        {specific && <label>Actividad<select value={scope.activityId ?? ''} onChange={event => setScope({ ...scope, activityId: event.currentTarget.value })}>
          {definitions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>}
      </fieldset>
      <fieldset><legend>Territorio y duración</legend>
        <label>Ámbito territorial<select disabled={!!program} value={scope.regionId ?? ''} onChange={event => setScope({ ...scope, regionId: event.currentTarget.value || undefined })}>
          <option value="">Nacional</option>
          {regions.map(region => <option key={region.id} value={region.id}>{region.name}</option>)}
          {scope.regionId && !regions.some(region => region.id === scope.regionId) && <option value={scope.regionId}>Región sin control efectivo</option>}
        </select></label>
        {financing && <label className="economy-check"><input type="checkbox" checked={indefinite} onChange={event => setIndefinite(event.currentTarget.checked)} /> Sin fecha de término</label>}
        {!indefinite && <label>Meses de vigencia<input type="number" min="1" max={MAX_PROGRAM_MONTHS} value={Number.isFinite(months) ? months : ''}
          onChange={event => setMonths(event.currentTarget.valueAsNumber)} /></label>}
      </fieldset>
      <fieldset className="economy-policy-intensity"><legend>{financing ? 'Nivel de financiación' : 'Cambio respecto al impuesto general'}</legend>
        {financing ? <div className="economy-policy-switch economy-aid-levels" aria-label="Nivel de financiación">
          {AID_LEVELS.map((label, index) => <button key={label} type="button" className="treasury-action" aria-pressed={intensity === index + 1}
            data-exceeds={index + 1 > quote.maximum || undefined} onClick={() => setIntensity(index + 1)}>{label}</button>)}
        </div> : <div className="economy-tax-rate">
          <label>Puntos porcentuales <input type="number" min="1" max={instrument === 'exencion-selectiva' ? 50 : 60}
            value={Number.isFinite(intensity) ? intensity : ''} onChange={event => setIntensity(event.currentTarget.valueAsNumber)} /></label>
          {instrument === 'exencion-selectiva' && general > 0 && <button type="button" className="treasury-action" onClick={() => setIntensity(general)}>Exoneración total</button>}
        </div>}
        <div className="economy-policy-legal">
          <p>{financing ? quote.maximum ? `La ley permite financiar hasta el nivel «${AID_LEVELS[quote.maximum - 1]}».`
            : 'La ley vigente no permite conceder ayudas selectivas.'
            : quote.maximum ? `La ley permite variar el tipo hasta ${quote.maximum} puntos porcentuales.` : 'El marco vigente no autoriza esta medida.'}</p>
          <button type="button" className="treasury-link" onClick={() => onLaw(legalFramework[instrument])}>Consultar la ley <ArrowRight size={14} aria-hidden="true" /></button>
        </div>
      </fieldset>
    </div>
    <section className="economy-policy-assessment">
      <h3>Evaluación económica</h3>
      {financing ? <>
        <dl className="budget-costs">
          <ConstructionMetric label="Límite mensual" explanation="Se calcula a partir del tamaño de la actividad seleccionada y de su potencial en el territorio. El importe ejecutado depende de los recursos y de las oportunidades de inversión.">{money(quote.monthly)}</ConstructionMetric>
          <ConstructionMetric label="A ritmo anual" explanation="Doce meses al límite calculado. El coste real será el importe que se desembolse.">{money(quote.annual)}</ConstructionMetric>
          <ConstructionMetric label={indefinite ? 'Financiación periódica' : 'Fondos que se reservan'} explanation={indefinite
            ? 'Antes de cada liquidación se usa la caja disponible para financiar el mes y se devuelven los fondos sin usar.'
            : 'El Tesoro reserva el límite mensual por la duración acordada, antes de desembolsar fondos a los negocios.'}>{indefinite ? 'Mes a mes' : money(quote.reserve)}</ConstructionMetric>
          <ConstructionMetric label="Caja disponible" explanation="Dinero disponible en el Tesoro, más lo que se liberaría del programa anterior si se revisa. Las obligaciones vigentes se consultan en Hacienda.">{money(quote.cash)}</ConstructionMetric>
        </dl>
        <p>La ayuda financia ampliaciones y modernización cuando hay mano de obra, insumos y mercado. En actividades que dependen de instalaciones físicas, ayuda a cubrir su funcionamiento cuando están en servicio.</p>
      </> : <>
        <dl className="budget-costs">
          <ConstructionMetric label="Régimen general" explanation="Tipo vigente del impuesto de sociedades sobre el beneficio sujeto a gravamen.">{quantity(general)} %</ConstructionMetric>
          <ConstructionMetric label="Tipo propuesto" explanation="Tipo que se aplicaría donde esta disposición tenga prioridad. Una medida más específica puede sustituirla.">{Number.isFinite(projectedRate) ? `${quantity(projectedRate)} %` : '—'}</ConstructionMetric>
          <ConstructionMetric label="Recaudación observada" explanation={empirical ? `Impuesto de sociedades ingresado en todo el país en el mes liquidado el ${formatSpanishDateLong(empirical.date)}.`
            : 'La primera liquidación mensual mostrará la recaudación.'}>{empirical ? money(empirical.sources.sociedades ?? 0) : 'Sin liquidar'}</ConstructionMetric>
          <ConstructionMetric label="Cambio mensual estimado" explanation="Compara el impuesto de sociedades con y sin la medida a partir de las cuentas actuales. La actividad, el empleo y los beneficios se mantienen constantes en esta estimación.">
            {change === undefined ? '—' : `${change > 0 ? '+' : change < 0 ? '−' : ''}${money(Math.abs(change))}`}
          </ConstructionMetric>
        </dl>
        <p>{instrument === 'exencion-selectiva' ? 'Con beneficios, las empresas dispondrían de más fondos para reinvertir. Si la actividad da pérdidas, la exoneración no genera un abono.'
          : 'El Tesoro recaudaría más por cada dólar de beneficio. Si la actividad pierde rentabilidad y se contrae, la recaudación puede bajar con el tiempo.'}</p>
      </>}
      <p className="economy-policy-dates"><Explain title="Vigencia en las cuentas" content="La primera liquidación corresponde al mes en curso. La última indica cuándo se calcula por última vez la medida.">
        Primera liquidación el {formatSpanishDateLong(quote.starts)}{quote.expires ? ` · Última el ${formatSpanishDateLong(quote.expires)}` : ''}
      </Explain></p>
      {quote.error && <p className="construction-note" role="status" data-tone="risk">{quote.error}</p>}
    </section>
  </TreasuryDialog>;
}

function ProgramDetail({ state, program, update, onEdit, close, suspended }: {
  state: GameState; program: EconomicProgram; update?: FinanceUpdate; onEdit: () => void; close: () => void; suspended?: boolean;
}) {
  const [confirm, setConfirm] = useState<'suspend' | 'cancel'>();
  const status = programStatus(state, program);
  const canAct = !!update && programActionAvailable(state) && !['Cancelado', 'Finalizado'].includes(status);
  const financing = program.instrument === 'financiacion-selectiva';
  const result = program.outcome ?? scopeObservation(state, program.scope);
  const authority = standardCompanyTax(state);
  const policy = policyForClose(state, nextProgramClose(state.currentDate));
  const fiscalScope = !financing && ['Previsto', 'Vigente'].includes(status) && (!program.expires || program.expires >= nextProgramClose(state.currentDate));
  const effective = fiscalScope ? Object.values(state.territorialEconomy!.regions).flatMap(region => {
    if (program.region && region.id !== program.region || !controlsServiceRegion(state, region.id)) return [];
    return Object.keys(region.activities).filter(id => id !== 'administracion-publica' && ACTIVITY_BY_ID[id].sector === program.scope.sector
      && (!program.scope.activityId || program.scope.activityId === id)).map(activity => policy.fiscal(region.id, activity)?.id === program.id);
  }) : [];
  return <TreasuryDialog title={program.label} icon={SlidersHorizontal} subtitle={status} closeLabel="Cerrar ficha del programa" className="economy-policy-dialog"
    suspended={suspended} onClose={close} footer={canAct && <>
      {status !== 'Suspendido' && <button type="button" className="treasury-action" onClick={() => setConfirm('suspend')}>Suspender</button>}
      <button type="button" className="treasury-action" onClick={() => setConfirm('cancel')}>Cancelar programa</button>
      <button type="button" className="treasury-action treasury-primary" onClick={onEdit}>{status === 'Suspendido' ? 'Preparar reactivación' : 'Modificar o ampliar'}</button>
    </>}>
    <p>{economicScopeName(state, program.scope)} · {describeIntensity(program)}</p>
    <p className="transport-caption">Aprobado el {formatSpanishDateLong(program.date)}. Primera liquidación del programa actual el {formatSpanishDateLong(program.starts)}.
      {program.expires ? ` Última prevista el ${formatSpanishDateLong(program.expires)}.` : ' Sigue en vigor hasta que se retire o cambien sus condiciones.'}</p>
    {financing ? <dl className="budget-costs">
      <ConstructionMetric label="Límite mensual" explanation="Límite previsto en las condiciones actuales del programa. La ejecución depende del mercado y de los medios disponibles.">{money(program.monthlyLimit)}</ConstructionMetric>
      <ConstructionMetric label="Desembolsado" explanation="Ayuda que ya se ha ejecutado y que Hacienda ha contabilizado una sola vez.">{money(program.delivered ?? 0)}</ConstructionMetric>
      <ConstructionMetric label="Reserva sin ejecutar" explanation="Fondos que siguen comprometidos. Las reservas periódicas se liberan si no se utilizan durante el mes.">{money(program.remaining)}</ConstructionMetric>
      <ConstructionMetric label="Último desembolso mensual" explanation="Pago durante el último mes liquidado. Se calcula a partir de las inversiones ejecutadas y la ayuda a la operación.">{program.lastPayment === undefined ? 'Pendiente' : money(program.lastPayment)}</ConstructionMetric>
    </dl> : <p>{effective.some(Boolean)
      ? `Para el próximo mes liquidado, el programa aplica un tipo del ${quantity(authority - policy.points(program))} % donde tiene prioridad. ${effective.every(Boolean) ? 'Cubre todas las actividades en funcionamiento de su ámbito.' : 'Una medida más específica prevalece en parte de su ámbito.'}`
      : fiscalScope ? 'El programa no determina el tipo en ninguna actividad en funcionamiento del ámbito seleccionado en el próximo mes liquidado.'
      : 'El programa no fija tipos para la próxima liquidación.'}</p>}
    <section className="economy-policy-assessment">
      <h3>Evolución observada</h3>
      <p className="transport-caption">Entre el {formatCalendarDateShort(program.baseline.date)} y el {formatCalendarDateShort(result.date)}. Los cambios también recogen la evolución general de la actividad.</p>
      <dl className="budget-costs">
        <ConstructionMetric label="Valor añadido real" explanation="Valor añadido del ámbito en ambos balances, a ritmo anual y en USD a precios de referencia.">{money(program.baseline.valueAdded)} → {money(result.valueAdded)}</ConstructionMetric>
        <ConstructionMetric label="Personas ocupadas" explanation="Empleo total del ámbito, incluido el de las empresas destacadas, en el balance de cada fecha.">{quantity(program.baseline.employed, 0)} → {quantity(result.employed, 0)}</ConstructionMetric>
      </dl>
    </section>
    {confirm && <section className="economy-policy-confirm" role="status">
      <p>{confirm === 'suspend' ? 'Suspender deja de aplicar la medida y libera cualquier reserva pendiente. Puede prepararse una reactivación con las condiciones vigentes.'
        : 'Cancelar pone fin al programa y libera las reservas pendientes. Los pagos anteriores se conservan.'}</p>
      <button type="button" className="treasury-action" onClick={() => setConfirm(undefined)}>Mantener programa</button>{' '}
      <button type="button" className="treasury-action treasury-primary" onClick={() => {
        update?.(previous => stopEconomicProgram(previous, program.id, confirm === 'suspend')); setConfirm(undefined);
      }}>{confirm === 'suspend' ? 'Confirmar suspensión' : 'Confirmar cancelación'}</button>
    </section>}
  </TreasuryDialog>;
}
