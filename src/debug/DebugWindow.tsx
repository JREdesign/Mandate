import { useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Activity, Bug, Search } from 'lucide-react';
import { Explain } from '../components/Explain';
import { TreasuryDialog } from '../components/TreasuryDialog';
import { formatCalendarDateCompact } from '../game/calendar';
import { knownJudicialCase } from '../game/justice/cases/queries';
import { normalizeSearchText } from '../game/regions';
import { campaignDiagnostics, measureCalendar } from './diagnostics';
import { debugActions, debugAvailability, debugFieldValue, runDebugAction } from './registry';
import { debugCategories, type DebugAction, type DebugBridge, type DebugContext, type DebugParams, type DebugProgress } from './types';
import './debug.css';

type Report = { status: 'done' | 'unavailable' | 'failed'; message: string; caseId?: string };

function ActionForm({ action, context, busy, onRun }: {
  action: DebugAction; context: DebugContext; busy: boolean; onRun: (id: string, values: DebugParams) => void;
}) {
  const [values, setValues] = useState<DebugParams>({});
  const blocked = debugAvailability(action, context);
  const fields = blocked ? [] : action.fields?.(context, values) ?? [];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onRun(action.id, values);
  }
  return <form className="mandate-debug-form" onSubmit={submit}>
    <div>
      <p className="mandate-debug-eyebrow">{action.mode}</p>
      <h3>{action.title}</h3>
      <p>{action.description}</p>
    </div>
    <fieldset disabled={busy || !!blocked}>
      {fields.map((field, index) => {
        const value = debugFieldValue(field, values);
        const change = (newValue: string) => setValues(previous => ({
          ...Object.fromEntries(fields.slice(0, index).filter(row => previous[row.id] !== undefined)
            .map(row => [row.id, previous[row.id]])),
          [field.id]: newValue,
        }));
        return <label key={field.id} className="mandate-debug-field" title={field.hint}>
          <span>{field.label}</span>
          {field.kind === 'select'
            ? <select required disabled={field.options.length === 0} value={value}
              onChange={event => change(event.currentTarget.value)}>
              <option value="" disabled>{field.options.length ? 'Seleccionar…' : 'Sin opciones disponibles'}</option>
              {field.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            : <input required type="number" step={field.integer ? 1 : 'any'} min={field.min} max={field.max} value={value}
              onChange={event => setValues(previous => ({ ...previous, [field.id]: event.target.value }))} />}
        </label>;
      })}
    </fieldset>
    {blocked && <p className="mandate-debug-restriction">{blocked}</p>}
    <button type="submit" className="mandate-debug-primary" disabled={busy || !!blocked || fields.some(field =>
      field.kind === 'select' && !field.options.length)}>Ejecutar</button>
  </form>;
}

export default function DebugWindow({ stateRef, geography, openCase, update, stopClock, close }: DebugBridge & { close: () => void }) {
  const [view, setView] = useState<'actions' | 'diagnosis'>('actions');
  const [category, setCategory] = useState('Todas');
  const [search, setSearch] = useState('');
  const [choice, setChoice] = useState('justice.open');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<DebugProgress>();
  const [report, setReport] = useState<Report>();
  const [diagnosis, setDiagnosis] = useState<ReturnType<typeof campaignDiagnostics>>([]);
  const [timings, setTimings] = useState<Awaited<ReturnType<typeof measureCalendar>>>([]);
  const working = useRef<AbortController>(null);
  useEffect(() => () => {
    working.current?.abort();
    working.current = null;
  }, []);

  const state = stateRef.current;
  const context = { state, geography };
  const filter = normalizeSearchText(search);
  const filtered = debugActions.filter(action => (category === 'Todas' || action.category === category)
    && normalizeSearchText(`${action.title} ${action.category} ${action.description}`).includes(filter));
  const selected = filtered.find(action => action.id === choice) ?? filtered[0];
  const caseId = report?.caseId && knownJudicialCase(state, report.caseId) ? report.caseId : undefined;

  function start() {
    if (working.current) return;
    const task = new AbortController();
    working.current = task;
    setBusy(true);
    setProgress(undefined);
    setReport(undefined);
    return task;
  }

  function finish(task: AbortController) {
    if (working.current !== task) return;
    working.current = null;
    setBusy(false);
    setProgress(undefined);
  }

  async function execute(id: string, values: DebugParams) {
    const task = start();
    if (!task) return;
    // The modal keeps the normal HUD inert. Flush cancellation of its clock
    // before acquiring a snapshot that will be held across animation frames.
    flushSync(stopClock);
    const base = stateRef.current;
    try {
      const result = await runDebugAction(id, { state: base, geography }, { ...values }, {
        signal: task.signal, progress: setProgress,
      });
      if (working.current !== task) return;
      if (result.status !== 'done') {
        setReport(result);
      } else if (stateRef.current !== base) {
        setReport({ status: 'unavailable', message: 'La campaña cambió durante la operación. Vuelve a intentarlo con el estado actual.' });
      } else {
        if (result.state !== base) {
          stateRef.current = result.state;
          update(result.state);
        }
        setReport({ status: 'done', message: result.message, caseId: result.caseId });
      }
    } finally {
      finish(task);
    }
  }

  async function measure() {
    const task = start();
    if (!task) return;
    setTimings([]);
    try {
      const values = await measureCalendar({ state: stateRef.current, geography }, { signal: task.signal, progress: setProgress });
      if (working.current === task) setTimings(values);
    } catch (error) {
      if (working.current === task) setReport({ status: 'failed', message: error instanceof Error ? error.message : 'Error de medición.' });
    } finally {
      finish(task);
    }
  }

  function consult() {
    try {
      setDiagnosis(campaignDiagnostics({ state: stateRef.current, geography }));
      setReport(undefined);
    } catch (error) {
      setReport({ status: 'failed', message: error instanceof Error ? error.message : 'Error de diagnóstico.' });
    }
  }

  return <TreasuryDialog title="Debug" subtitle="Herramientas internas de Mandate" icon={Bug} closeLabel="Cerrar Debug"
    className="mandate-debug-window" modal={busy} onClose={() => {
      if (working.current) working.current.abort();
      else close();
    }} footer={<div className="mandate-debug-footer">
      {busy && <div className="mandate-debug-progress">
        <div>
          <span role="status">{progress ? `${formatCalendarDateCompact(progress.date)} · día ${progress.elapsed} de ${progress.total}` : 'Procesando…'}</span>
          <progress aria-label="Progreso de la simulación" value={progress?.elapsed} max={progress?.total} />
        </div>
        <button type="button" className="map-control" onClick={() => working.current?.abort()}>Cancelar</button>
      </div>}
      {!busy && report && <div className="mandate-debug-result" data-status={report.status} role="status">
        <b>{report.status === 'done' ? 'Ejecutada' : report.status === 'unavailable' ? 'No disponible' : 'Error'}</b>
        <span>{report.message}</span>
        {caseId && <button type="button" className="map-control" onClick={() => {
          close();
          openCase(caseId);
        }}>Ver expediente</button>}
      </div>}
      {!busy && !report && <time dateTime={state.currentDate}>{formatCalendarDateCompact(state.currentDate)}</time>}
    </div>}>
    <nav className="mandate-debug-tabs" aria-label="Secciones de Debug">
      <button type="button" className="map-control" aria-pressed={view === 'actions'} disabled={busy} onClick={() => setView('actions')}>
        <Bug size={15} aria-hidden="true" /> Actuaciones
      </button>
      <button type="button" className="map-control" aria-pressed={view === 'diagnosis'} disabled={busy} onClick={() => setView('diagnosis')}>
        <Activity size={15} aria-hidden="true" /> Diagnóstico
      </button>
    </nav>
    {view === 'actions' ? <>
      <div className="mandate-debug-filters">
        <label><span>Categoría</span><select value={category} disabled={busy} onChange={event => setCategory(event.currentTarget.value)}>
          <option value="Todas">Todos los sistemas</option>
          {debugCategories.map(label => <option key={label} value={label}>{label}</option>)}
        </select></label>
        <label><span>Buscar herramienta</span><div className="mandate-debug-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={search} disabled={busy} onChange={event => setSearch(event.currentTarget.value)} />
        </div></label>
      </div>
      <div className="mandate-debug-workbench">
        <nav className="mandate-debug-actions atlas-scroll" aria-label="Herramientas disponibles">
          {debugCategories.map(label => {
            const actions = filtered.filter(row => row.category === label);
            return actions.length > 0 && <div key={label}><h3>{label}</h3>
              {actions.map(action => <button key={action.id} type="button" aria-pressed={selected?.id === action.id}
                disabled={busy} onClick={() => { setChoice(action.id); setReport(undefined); }}>{action.title}</button>)}
            </div>;
          })}
        </nav>
        {selected ? <ActionForm key={selected.id} action={selected} context={context} onRun={execute} busy={busy} />
          : <p className="mandate-debug-empty">No se encontraron herramientas.</p>}
      </div>
    </> : <section className="mandate-debug-diagnostics">
      <div className="mandate-debug-measure">
        <button type="button" className="map-control" disabled={busy} onClick={consult}>Actualizar diagnóstico</button>
        <button type="button" className="map-control" disabled={busy} onClick={measure}>Medir calendario en una copia</button>
      </div>
      {!!(diagnosis.length || timings.length) && <dl className="mandate-debug-readings">
        {[...diagnosis, ...timings].map(row => <div key={row.title}>
          <dt><Explain title={row.title} content={<span className="tooltip-copy">{row.detail}</span>}>{row.title}</Explain></dt>
          <dd>{row.value}</dd>
        </div>)}
      </dl>}
    </section>}
  </TreasuryDialog>;
}
