import { useEffect, useMemo, useRef, useState } from 'react';
import { Anchor, Bike, Cable, Factory, HardHat, Plane, PlugZap, Route, TrainFront, TramFront } from 'lucide-react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { evaluateConstruction, proposeConstruction } from '../game/construction';
import { TRANSPORT_INVENTORIES, transportInventories, type TransportInventoryId } from '../game/transport/catalog';
import { aggregateConstructionQuote } from '../game/construction';
import { inventoryPosition, ordinaryInventory, strategicInventory } from '../game/transport/inventory';
import type { TransportKind } from '../game/transportInfrastructure';
import type { GameState } from '../game/types';
import { ConstructionEstimate, ConstructionProjects, money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { Explain } from './Explain';
import { TransportConstruction } from './TransportConstruction';
import { TreasuryDialog } from './TreasuryDialog';

export const ordinaryIcons = {
  'red-secundaria': Route, 'tren-convencional': TrainFront, metro: TrainFront, tranvia: TramFront,
  'carril-bici': Bike, 'terminal-logistica': Factory, recarga: PlugZap,
};
const strategic = [
  ['autovia', 'Autovía principal', Route], ['alta-velocidad', 'Alta velocidad', TrainFront],
  ['aeropuerto', 'Aeropuerto', Plane], ['puerto', 'Puerto comercial', Anchor], ['puerto-petrolero', 'Puerto petrolero', Cable],
] as const;

function AggregateDecision({ state, id, update, close }: {
  state: GameState; id: TransportInventoryId; update: ConstructionControls['update']; close: () => void;
}) {
  const definition = TRANSPORT_INVENTORIES[id];
  const position = inventoryPosition(state, id);
  const [target, setTarget] = useState(position.target);
  const draft = useMemo(() => evaluateConstruction(state, { aggregate: id, target }),
    [id, target, state.currentDate, state.construction, state.finance, state.territorialEconomy, state.regionControllers, state.civic.cabinet, state.nations]);
  const quantityToBuild = draft.project?.ministry === 'transporte'
    ? draft.project.aggregate?.allocations.reduce((sum, row) => sum + row.amount, 0) : undefined;
  const canSave = canExerciseExecutive(state) && !draft.error && (target !== position.target || !!draft.project);
  return <TreasuryDialog title={definition.name} subtitle="Construcción agregada" icon={ordinaryIcons[id]} closeLabel="Cerrar objetivo de construcción"
    onClose={close} className="transport-work-dialog" footer={<>
      <button type="button" className="treasury-action" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!canSave} onClick={() => {
        update(previous => proposeConstruction(previous, { aggregate: id, target }));
        close();
      }}>{draft.project ? 'Aprobar ampliación' : 'Guardar objetivo'}</button>
    </>}>
    <dl className="transport-budget-costs">
      <div><dt>En servicio</dt><dd><Explain title="Inventario vigente" content={<span className="tooltip-copy">Referencia de apertura más las ampliaciones públicas completamente entregadas.</span>}>{quantity(position.existing)} {definition.unit}</Explain></dd></div>
      <div><dt>En cartera</dt><dd><Explain title="Volumen comprometido" content={<span className="tooltip-copy">Volumen completo encargado en obras abiertas, incluidas las suspendidas. Se incorporará al inventario al terminar.</span>}>{quantity(position.committed)} {definition.unit}</Explain></dd></div>
      <div><dt>Ampliación nueva</dt><dd><Explain title="Volumen sin encargar" content={<span className="tooltip-copy">Del objetivo se resta lo que está en servicio y el volumen ya comprometido.</span>}>
        {quantityToBuild !== undefined ? `${quantity(quantityToBuild)} ${definition.unit}` : '—'}
      </Explain></dd></div>
    </dl>
    <label className="transport-objective-input">Objetivo nacional ({definition.unit}) <input type="number" step={1} min={position.existing}
      value={Number.isFinite(target) ? target : ''} onChange={event => setTarget(event.currentTarget.valueAsNumber)} /></label>
    {draft.error && <p role="status">{draft.error}</p>}
    {draft.project && <>
      <p><Explain title="Presupuesto de la ampliación nueva" content={<span className="tooltip-copy">
        {money(definition.cost / 1000)} por {definition.unit === 'km' ? 'kilómetro' : 'unidad'} de referencia, multiplicado por el volumen pendiente de encargar.
        Los pagos se contabilizan conforme progresa la obra.
      </span>}><b>{money(draft.project.cost)}</b> de inversión estimada</Explain></p>
      <ConstructionEstimate state={state} assessment={draft} />
    </>}
    {!draft.project && !draft.error && <p>La cartera de obras existente cubre el objetivo. Los expedientes aprobados conservan su calendario.</p>}
  </TreasuryDialog>;
}

export function TransportWorks({ state, controls, focus }: { state: GameState; controls: ConstructionControls; focus?: ConstructionFocus }) {
  const stock = useMemo(() => ordinaryInventory(state), [state.construction?.projects, state.territorialEconomy?.history.initial]);
  const strategicStock = useMemo(() => strategicInventory(state), [state.construction?.transport, state.territorialEconomy?.nationId]);
  const [selection, setSelection] = useState<{ start?: TransportKind; operations: boolean; seq: number } | undefined>(() =>
    focus?.tab === 'operaciones' || focus?.proposal ? { operations: focus.tab === 'operaciones', seq: 0 } : undefined);
  const [objective, setObjective] = useState<TransportInventoryId>();
  const sequence = useRef(0);
  const directory = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focus?.projectId) return;
    const row = Array.from(directory.current?.querySelectorAll<HTMLElement>('[data-project-id]') ?? [])
      .find(node => node.dataset.projectId === focus.projectId);
    row?.scrollIntoView({ block: 'center' });
  }, [focus?.projectId]);

  return <div className="transport-works">
    <section className="transport-section">
      <div className="treasury-section-head"><h3>Construcción estratégica</h3>
        <button type="button" className="treasury-action" aria-expanded={selection?.operations ?? false} onClick={() =>
          setSelection(current => current?.operations ? undefined : { operations: true, seq: ++sequence.current })}>Operaciones de infraestructuras</button>
      </div>
      <ul className="transport-strategic">
        {strategic.map(([kind, label, Icon]) => {
          const entry = strategicStock.find(row => row.kind === kind);
          const unit = kind === 'autovia' || kind === 'alta-velocidad' ? 'km' : 'unidades';
          return <li key={kind}>
            <button type="button" className="treasury-action" onClick={() => setSelection({ start: kind, operations: false, seq: ++sequence.current })}>
              <Icon size={18} aria-hidden="true" />{label}
            </button>
            {entry && <Explain title={label + ' · inventario'} content={<span className="tooltip-copy">La referencia nacional incluye infraestructura sin localizar. Cambia con las altas y bajas en la campaña. El mapa representa {quantity(entry.modelled)} {unit}.</span>}>
              {quantity(entry.national)} {unit}
            </Explain>}
          </li>;
        })}
      </ul>
      {selection && <div className="transport-strategic-editor">
        <div className="treasury-section-head"><h4>{selection.operations ? 'Operaciones' : 'Evaluación estratégica'}</h4>
          <button type="button" className="treasury-link" onClick={() => setSelection(undefined)}>Cerrar consulta</button></div>
        <TransportConstruction key={selection.seq} state={state} controls={controls} operations={selection.operations}
          focus={selection.seq === 0 ? focus : undefined} start={selection.start} showProjects={false} />
      </div>}
    </section>
    <section className="transport-section">
      <h3>Construcción agregada</h3>
      <table className="civic-table transport-goals">
        <thead><tr><th>Infraestructura</th><th>En servicio</th><th>Objetivo</th><th>En cartera</th><th>Por encargar</th><th><span className="sr-only">Actuación</span></th></tr></thead>
        <tbody>{transportInventories.map(id => {
          const { existing, committed, projects, target } = inventoryPosition(state, id, stock);
          const definition = TRANSPORT_INVENTORIES[id], Icon = ordinaryIcons[id];
          const estimate = target > existing + committed ? aggregateConstructionQuote(state, id, target).project?.cost : undefined;
          const weighted = projects.reduce((sum, project) => sum + project.progress * project.cost, 0);
          const value = projects.reduce((sum, project) => sum + project.cost, 0);
          return <tr key={id}>
            <th scope="row"><Icon size={17} aria-hidden="true" /> {definition.name}</th>
            <td><Explain title="Inventario en servicio" content={<span className="tooltip-copy">Cantidades iniciales y obras entregadas hasta {state.currentDate}. El inventario coincide con el de las fichas territoriales.</span>}>{quantity(existing)} {definition.unit}</Explain></td>
            <td><Explain title="Objetivo vigente" content={<span className="tooltip-copy">Último objetivo aprobado. Si el inventario supera el objetivo, se conserva lo ya entregado.</span>}>{quantity(target)} {definition.unit}</Explain></td>
            <td><Explain title="Ampliaciones encargadas" content={<span className="tooltip-copy">Suma de las cantidades correspondientes a obras abiertas. Avance medio ponderado por su coste.</span>}>
              {quantity(committed)}{value > 0 && <small>{quantity(100 * weighted / value)} % · {money(value)}</small>}
            </Explain></td>
            <td><Explain title="Pendiente de encargar" content={<span className="tooltip-copy">Diferencia entre objetivo, inventario y obras comprometidas. Coste calculado con el reparto y el catálogo de construcción.</span>}>
              {quantity(Math.max(0, target - existing - committed))}{estimate !== undefined && <small>{money(estimate)}</small>}
            </Explain></td>
            <td><button type="button" className="treasury-action" aria-label={'Fijar objetivo de ' + definition.name} aria-haspopup="dialog" onClick={() => setObjective(id)}>Fijar objetivo</button></td>
          </tr>;
        })}</tbody>
      </table>
    </section>
    <section className="transport-section" ref={directory}>
      <div className="treasury-section-head"><h3><HardHat size={17} aria-hidden="true" /> Obras de Transporte</h3></div>
      <ConstructionProjects state={state} update={controls.update} ministry="transporte" focusedId={focus?.projectId} />
    </section>
    {objective && <AggregateDecision key={objective} state={state} id={objective} update={controls.update} close={() => setObjective(undefined)} />}
  </div>;
}
