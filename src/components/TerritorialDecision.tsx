import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { HardHat, MapPin, Wallet } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { presentEconomicText } from '../game/concepts';
import { aggregateConstructionRegions, type AggregateInventoryId } from '../game/construction';
import { ECONOMY_INVENTORIES } from '../game/economy/portfolioCatalog';
import { INTERIOR_INFRASTRUCTURES } from '../game/interior/profile';
import { JUSTICE_FACILITIES } from '../game/justice/profile';
import { getMinistryTitle } from '../game/ministries';
import { authorizeReinforcement, quoteReinforcement, removeTerritorialReinforcement, setTerritorialPriority } from '../game/territory/decisions';
import { needWeight, territorialNeeds } from '../game/territory/needs';
import { durations, intensities, priorities, priorityFor, sameTerritorialTarget, territorialDecisionAvailable,
  territorialServiceIds, territorialServices, type ReinforcementDraft, type TerritorialMinistry, type TerritorialPriority,
  type TerritorialService } from '../game/territory/orders';
import { TRANSPORT_INVENTORIES } from '../game/transport/catalog';
import type { TransportGeography } from '../game/transportGeography';
import type { GameState } from '../game/types';
import { AggregateWorkDecision } from './AggregateWorkDecision';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import { TreasuryDialog } from './TreasuryDialog';
import './territorialDecision.css';

export interface TerritorialFocus {
  regionId?: string;
  service?: TerritorialService;
  ministry?: TerritorialMinistry;
}
export type OpenTerritorial = (focus: TerritorialFocus) => void;

function priorityLabel(priority: string) {
  return priority[0].toLocaleUpperCase('es') + priority.slice(1);
}
const dateLabel = formatCalendarDateShort;
const workNames: Record<AggregateInventoryId, { name: string }> = {
  ...INTERIOR_INFRASTRUCTURES, ...JUSTICE_FACILITIES, ...TRANSPORT_INVENTORIES, ...ECONOMY_INVENTORIES,
};
const modes = { adicional: 'Financiación adicional', redistribucion: 'Redistribución' } as const;

export function TerritorialDecision({ state, focus, geography, update, close }: {
  state: GameState; focus: TerritorialFocus; geography?: TransportGeography; update: Dispatch<SetStateAction<GameState>>;
  close: () => void;
}) {
  const nameOf = (id: string) => state.territorialEconomy?.regions[id]?.name ?? id;
  const [service, setService] = useState<TerritorialService>(() => focus.service ?? territorialServiceIds.find(id =>
    focus.ministry === territorialServices[id].ministry) ?? territorialServiceIds[0]);
  const available = useMemo(() => territorialNeeds(state, service, geography).sort((a, b) => nameOf(a.regionId).localeCompare(nameOf(b.regionId), 'es')),
    [state.territorialEconomy, state.regionControllers, state.nations, state.playerNationId, state.interior, state.justice, state.transport, state.construction, state.enterprises, geography, service]);
  const [selectedRegion, setRegion] = useState(focus.regionId ?? '');
  const regionId = selectedRegion || available[0]?.regionId || '';
  const row = available.find(item => item.regionId === regionId);
  const title = row ? nameOf(regionId) : 'Elegir región';
  const needFacts = row?.facts ?? [];
  const definition = territorialServices[service];
  const target = { service, regionId };
  const enabled = !!row && territorialDecisionAvailable(state, regionId, geography);
  const currentPriority = priorityFor(state, target);
  const active = state.territorialManagement?.reinforcements.find(order => sameTerritorialTarget(order, target));
  const workIds: readonly AggregateInventoryId[] = definition.works;
  const [priorityEdit, setPriorityEdit] = useState<{ key: string; value: TerritorialPriority }>();
  const [work, setWork] = useState<AggregateInventoryId>();
  const key = service + '@' + regionId;
  const priority = priorityEdit?.key === key ? priorityEdit.value : currentPriority;
  return <><TreasuryDialog title="Actuación territorial" subtitle={getMinistryTitle(definition.ministry)} icon={MapPin} suspended={!!work}
    onClose={close} closeLabel="Cerrar actuación territorial" className="territory-dialog" footer={
      <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cerrar</button>
    }>
    <div className="territory-fields">
      <label>Servicio<select aria-label="Servicio" value={service} onChange={event => setService(event.currentTarget.value as TerritorialService)}>
        {territorialServiceIds.map(id => <option key={id} value={id}>{territorialServices[id].name}</option>)}
      </select></label>
      <label>Región<select aria-label="Región" value={regionId} onChange={event => { setRegion(event.currentTarget.value); setPriorityEdit(undefined); }}>
        {regionId && !row && <option value={regionId}>{nameOf(regionId)} · no disponible en este servicio</option>}
        {!regionId && <option value="">Sin regiones disponibles</option>}
        {available.map(item => <option key={item.regionId} value={item.regionId}>{nameOf(item.regionId)}</option>)}
      </select></label>
    </div>
    {!row && <p className="construction-note" role="status">Este servicio no admite actuaciones en la región seleccionada.</p>}
    {row && <>
      <section className="territory-section" aria-label="Distribución territorial">
        <h3>{title}</h3>
        <p>El Ministerio seguirá repartiendo automáticamente los recursos ordinarios. Una prioridad mayor favorece a esta región en las próximas asignaciones, pero no supone trasladar de inmediato los recursos existentes.</p>
        <div className="territory-priority">
          <div className="territory-fields"><label>Prioridad de dotación
            <select aria-label="Prioridad de dotación" value={priority} disabled={!enabled} onChange={event => setPriorityEdit({ key, value: event.currentTarget.value as TerritorialPriority })}>
              {(Object.keys(priorities) as TerritorialPriority[]).map(id => <option value={id} key={id}>{priorityLabel(id)}</option>)}
            </select>
          </label>
          <button type="button" className="treasury-action" disabled={!enabled || priority === currentPriority}
            onClick={() => update(previous => setTerritorialPriority(previous, target, priority, geography))}>Guardar prioridad</button></div>
          <dl><ConstructionMetric label="Necesidad relativa en el reparto"
            explanation={<>{needFacts.map(fact => <span className="territory-tooltip-line" key={fact.label}>
              {presentEconomicText(fact.label)} · {quantity(fact.value, 2)} {fact.unit}
            </span>)}<span className="territory-tooltip-line">La necesidad parte de {quantity(row.basis, 2)} y se ajusta según la presión sobre el servicio ({quantity(row.pressure, 3)}).
              Al repartir nuevas dotaciones u obras también se tiene en cuenta la prioridad vigente, con un factor de {priorities[currentPriority]}.</span></>}>
            {quantity(100 * needWeight(row) / Math.max(1e-8, available.reduce((total, item) => total + needWeight(item), 0)), 2)} %
          </ConstructionMetric></dl>
        </div>
      </section>
      <ReinforcementDecision key={key} state={state} geography={geography} target={target} enabled={enabled} update={update} active={active} />
      {workIds.length > 0 && <details className="construction-disclosure territory-works">
        <summary><HardHat size={17} aria-hidden="true" /> Construcción en la región</summary>
        <p>La infraestructura se incorpora al servicio cuando terminan las obras.</p>
        {workIds.map(id => <button type="button" className="treasury-action" key={id}
          disabled={!enabled || !aggregateConstructionRegions(state, id, geography).some(region => region.id === regionId)}
          onClick={() => setWork(id)}>{workNames[id].name}</button>)}
      </details>}
      {!enabled && <p className="construction-note" role="status">Puede consultar la situación. Para aprobar cambios necesita formar parte del Gobierno en ejercicio y tener control efectivo de la región.</p>}
    </>}
  </TreasuryDialog>
    {work && <AggregateWorkDecision state={state} id={work} initialRegionId={regionId} controls={{ update, geography }}
      close={() => setWork(undefined)} />}
  </>;
}

function ReinforcementDecision({ state, geography, target, enabled, update, active }: {
  state: GameState; geography?: TransportGeography; target: Pick<ReinforcementDraft, 'service' | 'regionId'>; enabled: boolean;
  update: Dispatch<SetStateAction<GameState>>; active?: NonNullable<GameState['territorialManagement']>['reinforcements'][number];
}) {
  const [intensity, setIntensity] = useState<ReinforcementDraft['intensity']>(active?.intensity ?? 'media');
  const [months, setMonths] = useState<ReinforcementDraft['months']>(active?.months ?? 6);
  const [mode, setMode] = useState<ReinforcementDraft['mode']>(active?.mode ?? 'adicional');
  const [requested, setRequested] = useState(false);
  const { service, regionId } = target;
  const draft = { service, regionId, intensity, months, mode };
  const quote = useMemo(() => requested && quoteReinforcement(state, draft, geography) || undefined,
    [requested, service, regionId, intensity, months, mode, state.currentDate, state.finance, state.territorialEconomy,
      state.interior, state.justice, state.transport, state.construction, state.regionControllers, state.territorialManagement,
      state.civic.enacted, state.civic.contacts, state.civic.cabinet, state.nations, state.constitution, state.politics, geography]);
  return <section className="territory-section" aria-label="Refuerzo del servicio">
    <h3><Wallet size={16} aria-hidden="true" /> Refuerzo del servicio</h3>
    {active && <div className="territory-order" role="status">
      <span>{active.startsOn > state.currentDate ? 'Autorizado' : 'En vigor'} · {modes[active.mode]} · {active.intensity}
        {active.expiresOn ? ' · termina al cerrar las cuentas del ' + dateLabel(active.expiresOn) : ' · sin vencimiento'}</span>
      <button type="button" className="treasury-action treasury-action-quiet" disabled={!enabled} onClick={() => {
        update(previous => removeTerritorialReinforcement(previous, target, geography)); setRequested(false);
      }}>Retirar refuerzo</button>
    </div>}
    <div className="territory-fields territory-funding">
      <label>Intensidad<select aria-label="Intensidad" value={intensity} onChange={event => setIntensity(event.currentTarget.value as ReinforcementDraft['intensity'])}>
        {(Object.keys(intensities) as ReinforcementDraft['intensity'][]).map(id => <option key={id} value={id}>{priorityLabel(id)} · {quantity(intensities[id] * 100)} % de referencia</option>)}
      </select></label>
      <label>Duración<select aria-label="Duración" value={months} onChange={event => setMonths(Number(event.currentTarget.value) as ReinforcementDraft['months'])}>
        {durations.map(value => <option key={value} value={value}>{value ? value + ' meses' : 'Hasta su retirada'}</option>)}
      </select></label>
      <label>Financiación<select aria-label="Financiación" value={mode} onChange={event => setMode(event.currentTarget.value as ReinforcementDraft['mode'])}>
        <option value="adicional">Financiación adicional</option>
        <option value="redistribucion">Redistribución</option>
      </select></label>
    </div>
    {!requested ? <button type="button" className="treasury-action" onClick={() => setRequested(true)}>Evaluar refuerzo</button>
      : !quote ? <p className="construction-note" role="status">No hay una partida desde la que se pueda financiar y estimar este refuerzo.</p>
        : <div className="territory-quote">
          <h4>Previsión del {dateLabel(quote.date)}</h4>
          <dl className="territory-quote-metrics">
            <ConstructionMetric label="Refuerzo solicitado" explanation={'Asignación de referencia de esta región (' + money(quote.beneficiary.base) +
              ' al mes), multiplicada por la intensidad que ha elegido. El importe solicitado no garantiza que se pague por completo.'}>{money(quote.beneficiary.requested)} / mes</ConstructionMetric>
            <ConstructionMetric label={mode === 'adicional' ? 'Compra adicional estimada' : 'Traspaso estimado'}
              explanation={mode === 'adicional' ? 'Importe adicional que podría abonarse en el próximo pago mensual con el dinero que quede tras atender las obligaciones ordinarias y las vencidas.'
                : 'Importe que podría pagarse al trasladar parte de la asignación ordinaria desde otras regiones. No aumenta el gasto previsto.'}>{money(quote.paid)} / mes</ConstructionMetric>
            {quote.before && quote.after && <ConstructionMetric label={quote.after.label} explanation={
              'Compara cómo podría quedar el servicio tras el próximo pago mensual, con y sin el refuerzo, manteniendo las condiciones actuales. Los pagos repercuten en el servicio de forma gradual; ' +
              'la cifra no garantiza el resultado de meses posteriores.'
            }>{quantity(quote.before.value, 2)} → {quantity(quote.after.value, 2)} {quote.after.unit}</ConstructionMetric>}
          </dl>
          {mode === 'redistribucion' && (quote.donors.length ? <details className="construction-disclosure">
            <summary>Regiones que ceden parte de su asignación</summary>
            <p>Se estima que podrían trasladarse {money(quote.redistributed)} de las compras ordinarias. Se mantiene una asignación mínima por región y se respetan las obligaciones.</p>
            <ul>{quote.donors.map(donor => <li key={donor.regionId}>
              {state.territorialEconomy?.regions[donor.regionId]?.name ?? donor.regionId} · −{money(-donor.redistributed)} / mes
            </li>)}</ul>
          </details> : <p className="construction-note">No quedan fondos ordinarios que se puedan trasladar desde otras regiones.</p>)}
          <p>El importe pagado puede variar de un mes a otro. {mode === 'adicional' ? 'Tras atender las obligaciones, el dinero disponible y la capacidad del servicio limitan cuánto se puede comprar.' :
            'Los servicios de las regiones que ceden fondos pueden perder capacidad. El gasto ya comprometido se mantiene.'}</p>
          <button type="button" className="treasury-action treasury-primary" disabled={!enabled || !quote.canAssign} onClick={() => {
            update(previous => authorizeReinforcement(previous, draft, geography)); setRequested(false);
          }}>{active ? 'Actualizar refuerzo' : 'Autorizar refuerzo'}</button>
        </div>}
  </section>;
}
