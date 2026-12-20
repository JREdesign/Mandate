import { addDays, formatCalendarDateLong } from '../game/calendar';
import { activeJudicialCase } from '../game/justice/cases/queries';
import { advanceFastForwardTick } from '../game/simulation';
import { serializeCampaign } from '../utils/storage';
import { advanceDebugCalendar, calendarBlock, nextClosure } from './calendar';
import type { DebugContext, DebugControls } from './types';

interface DiagnosticRow {
  title: string;
  value: string | number;
  detail: string;
}

const bytes = (value: string) => new TextEncoder().encode(value).length;
const units = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const kib = (value: number) => units.format(value / 1024) + ' KiB';
const ms = (value: number) => units.format(value) + ' ms';

export function campaignDiagnostics({ state }: DebugContext): DiagnosticRow[] {
  const people = state.civic.contacts;
  const archived = people.filter(row => row.retiredOn || row.deceased).length;
  const cases = state.judicialCases ?? [];
  const exchangeEvents = state.exchange?.events.length;
  const history = state.territorialEconomy?.history;
  const serialized = serializeCampaign(state);
  const marker = serialized.indexOf(':');
  const compressed = serialized.startsWith('mandate-gzip-');
  return [
    { title: 'Fecha de campaña', value: formatCalendarDateLong(state.currentDate), detail: 'Fecha procesada por el calendario común.' },
    { title: 'Semilla de campaña', value: state.civic.seed, detail: 'Semilla del estado cívico que consultan los sorteos reproducibles de la campaña.' },
    { title: 'Personalidades activas', value: people.length - archived, detail: 'Contactos vivos y en actividad, incluidos los que se encuentran en custodia.' },
    { title: 'Personalidades archivadas', value: archived, detail: 'Identidades conservadas tras la retirada o el fallecimiento.' },
    { title: 'Organizaciones', value: Object.keys(state.civic.organizations).length, detail: 'Organizaciones registradas en la campaña.' },
    { title: 'Empresas destacadas', value: Object.values(state.enterprises?.companies ?? {})
      .filter(company => company.status === 'activa' || company.status === 'en dificultades').length, detail: 'Empresas activas o en dificultades.' },
    { title: 'Casos judiciales activos', value: cases.filter(activeJudicialCase).length, detail: 'Causas abiertas y resoluciones con custodia o ejecución pendiente.' },
    { title: 'Expedientes conservados', value: cases.length, detail: 'Expedientes con su detalle, incluidos los activos.' },
    { title: 'Antecedentes públicos', value: state.judicialMemory?.length ?? 0, detail: 'Referencias compactas conservadas en la memoria judicial.' },
    { title: 'Compromisos abiertos', value: state.civic.interlocution?.commitments.filter(row =>
      row.status === 'aceptado' || row.status === 'ofrecido').length ?? 0, detail: 'Ofertas o acuerdos pendientes del registro de interlocución.' },
    { title: 'Obras en curso', value: state.construction?.projects.filter(row => row.status === 'en construcción' || row.status === 'ralentizado').length ?? 0,
      detail: 'Obras en construcción o ralentizadas con actividad iniciada.' },
    { title: 'Noticias conservadas', value: state.newsFeed.length, detail: 'Entradas de la crónica, con su retención ordinaria.' },
    ...(exchangeEvents === undefined ? [] : [{ title: 'Sucesos económicos conservados', value: exchangeEvents, detail: 'Registro de acontecimientos del intercambio mundial.' }]),
    ...(history ? [{ title: 'Cierres económicos mensuales', value: history.monthly.length, detail: 'Cierres mensuales retenidos por las cuentas territoriales.' },
      { title: 'Ejercicios económicos cerrados', value: history.annual.length, detail: 'Ejercicios anuales conservados por las cuentas territoriales.' }] : []),
    { title: 'Estado JSON', value: kib(bytes(JSON.stringify(state))), detail: 'Tamaño del estado actual completo en JSON codificado en UTF-8.' },
    { title: 'Guardado serializado', value: kib(bytes(serialized)), detail: compressed
      ? 'Tamaño UTF-8 de la representación de guardado, con cabecera y base64.' : 'El serializador ordinario conserva esta partida como JSON.' },
    ...(compressed ? [{ title: 'Contenido comprimido', value: kib(atob(serialized.slice(marker + 1)).length),
      detail: 'Bytes del gzip de esta partida antes de codificarlo en base64.' }] : []),
  ];
}

export async function measureCalendar(context: DebugContext, controls: DebugControls = {}): Promise<DiagnosticRow[]> {
  const block = calendarBlock(context.state);
  if (block) return [{ title: 'Medición del calendario', value: 'Pendiente', detail: block }];
  const snapshot = structuredClone(context.state);
  const target = nextClosure(snapshot.currentDate);
  const measurement = (s: typeof snapshot, date: string) => {
    const start = performance.now();
    const step = advanceFastForwardTick(s, date, 'month', context.geography);
    return { step, duration: performance.now() - start };
  };
  const first = measurement(snapshot, addDays(snapshot.currentDate, 1));
  const rows: DiagnosticRow[] = [{
    title: snapshot.currentDate === addDays(target, -1) ? 'Paso diario con cierre' : 'Paso diario',
    value: ms(first.duration),
    detail: first.step.shouldPause ? 'La medición incluye una detención del calendario en la copia.'
      : 'Tiempo medido en un paso del calendario ordinario sobre una copia aislada.',
  }];
  const eve = addDays(target, -1);
  const before = snapshot.currentDate === eve ? snapshot
    : await advanceDebugCalendar({ ...context, state: snapshot }, eve, controls).then(result => result.status === 'done' ? result.state : undefined);
  if (controls.signal?.aborted) return rows;
  if (before?.currentDate !== eve || calendarBlock(before)) {
    rows.push({ title: 'Paso con cierre mensual', value: 'Pendiente', detail: 'La copia se detuvo antes de alcanzar el cierre.' });
    return rows;
  }
  const closing = snapshot === before ? first : measurement(before, target);
  const closed = closing.step.nextState.finance?.current.date === target
    || closing.step.nextState.territorialEconomy?.history.monthly.at(-1)?.date === target;
  if (snapshot !== before || !closed) rows.push({ title: 'Paso con cierre mensual', value: closed ? ms(closing.duration) : 'Pendiente',
    detail: closed ? 'Incluye el día de cambio de mes y los cierres de los sistemas que ejecutó ese día.'
      : 'El calendario se detuvo antes de consolidar el mes.' });
  return rows;
}
