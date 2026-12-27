import { useState } from 'react';
import { CalendarDays, Clock3, FileText, FolderOpen, Gavel, HeartPulse, LockKeyhole, Scale, TriangleAlert } from 'lucide-react';
import { addDays, formatCalendarDateLong, formatCalendarDateShort, formatClockTime } from '../game/calendar';
import { canRequestAppointmentWith } from '../game/appointments';
import { enactJudicialAction, judicialActionUnavailable } from '../game/justice/cases/actions';
import { archivedJudicialCase } from '../game/justice/cases/memory';
import { activeJudicialCase, currentCustody, knownJudicialCase, knowsJudicialCase } from '../game/justice/cases/queries';
import { judicialCategories, judicialPublicOutcomes, judicialVerdictLabel, phaseLabels, type JudicialAction, type JudicialCase, type JudicialPublicRecord } from '../game/justice/cases/types';
import type { TransportGeography } from '../game/transportGeography';
import type { GameState, ScheduledEvent } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { Explain } from './Explain';
import { wholeUSD } from './personalMoney';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';
import './judicialCases.css';

export interface JudicialNavigation {
  open: (id: string) => void;
  person: (id: string) => void;
  schedule: (id: string) => void;
  update: FinanceUpdate;
  geography?: TransportGeography;
}

const custodyNames = { provisional: 'Detención provisional', prision: 'En cumplimiento de condena', capital: 'En custodia por condena capital' } as const;
const actions: Record<JudicialAction, string> = {
  detener: 'Tramitar detención', liberar: 'Levantar detención', indultar: 'Conceder indulto', conmutar: 'Conmutar la pena', 'pedir-clemencia': 'Solicitar clemencia',
};
function JudicialPortrait({ state, personId, onOpen }: { state: GameState; personId: string; onOpen: (id: string) => void }) {
  const person = state.civic.contacts.find(item => item.id === personId);
  return person ? <PersonalityPortraitButton className="judicial-portrait" person={person} state={state} onOpen={onOpen} />
    : <span className="judicial-portrait"><FileText size={23} aria-hidden="true" /></span>;
}

function RecordRow({ state, row, navigation, current }: { state: GameState; row: JudicialCase; navigation: JudicialNavigation; current?: boolean }) {
  const custody = currentCustody(row);
  const status = current && custody ? custodyNames[custody.kind] : row.verdict ? judicialVerdictLabel(row.verdict) : phaseLabels[row.phase];
  const date = current && custody?.expectedEnd ? `Salida prevista · ${formatCalendarDateShort(custody.expectedEnd)}` : formatCalendarDateShort(row.openedOn);
  return <div className="judicial-record">
    <JudicialPortrait state={state} personId={row.lead.personId} onOpen={navigation.person} />
    <span className="judicial-record-person"><strong>{row.personName}</strong><small>{row.roleAtOpening}</small><span>{judicialCategories[row.lead.category]}</span></span>
    <span className="judicial-record-status"><strong>{status}</strong><small>{date}</small></span>
    <button className="treasury-action" type="button" aria-label={`Abrir expediente de ${row.personName}`} onClick={() => navigation.open(row.id)}>
      <FolderOpen aria-hidden="true" size={15} /> Ver expediente
    </button>
  </div>;
}

export function JudicialDirectory({ state, mode, navigation }: {
  state: GameState; mode: 'casos' | 'encarceladas' | 'detenciones'; navigation: JudicialNavigation;
}) {
  const rows = [...(state.judicialCases ?? [])].filter(row => knowsJudicialCase(state, row)).sort((a, b) => b.openedOn.localeCompare(a.openedOn));
  const selected = rows.filter(row => mode === 'encarceladas' ? !!currentCustody(row) : mode === 'detenciones' ? row.phase === 'investigacion' && !row.verdict : activeJudicialCase(row));
  const previous = mode === 'casos' ? rows.filter(row => !activeJudicialCase(row)) : [];
  const heading = mode === 'encarceladas' ? 'Personalidades bajo custodia' : mode === 'detenciones' ? 'Actuaciones de detención' : 'Expedientes en curso';
  const empty = mode === 'encarceladas' ? 'En los expedientes que puede consultar no consta ninguna personalidad bajo custodia.'
    : mode === 'detenciones' ? 'En este momento no hay investigaciones de las que pueda consultar una orden de detención.' : 'No tiene constancia de expedientes en curso.';
  return <section className="transport-section judicial-directory">
    <h3>{heading}</h3>
    {selected.length ? <div className="judicial-register">{selected.map(row => <RecordRow key={row.id} state={state} row={row} current={mode === 'encarceladas'} navigation={navigation} />)}</div>
      : <p className="treasury-caption">{empty}</p>}
    {!!previous.length && <details className="treasury-detail"><summary>Expedientes resueltos</summary>
      <div className="judicial-register">{previous.map(row => <RecordRow key={row.id} state={state} row={row} navigation={navigation} />)}</div>
    </details>}
  </section>;
}

function caseInformation(row: JudicialCase) {
  if (row.executedOn) return 'La autoridad judicial ha confirmado que se ha cumplido la sentencia capital.';
  if (row.verdict?.kind === 'libertad') return row.verdict.reason === 'fallecimiento' ? 'El expediente se archiva por fallecimiento.'
    : row.verdict.reason === 'exoneracion' ? 'El tribunal exonera a la persona investigada.' : 'La causa se cierra por falta de prueba suficiente.';
  if (row.verdict) return row.clemency ? 'En el expediente puede consultar la sentencia original y la decisión posterior sobre el cumplimiento de la pena.' : 'La autoridad judicial ha comunicado la resolución.';
  if (row.detention?.endedOn) return 'La detención ha terminado, pero el procedimiento judicial continúa.';
  if (row.accusationOn) return 'El tribunal todavía debe resolver la causa.';
  return row.phase === 'instruccion' ? 'El tribunal comprueba los indicios por los que se abrió esta causa.' : 'La investigación sigue abierta y se está comprobando la información disponible.';
}

function ArchivedJudicialWindow({ state, record, close, navigation }: {
  state: GameState; record: JudicialPublicRecord; close: () => void; navigation: JudicialNavigation;
}) {
  const person = state.civic.contacts.find(item => item.id === record.personId);
  return <TreasuryDialog title="Antecedente judicial público" subtitle={judicialCategories[record.category]} icon={Scale}
    closeLabel="Cerrar antecedente judicial" onClose={close} className="judicial-dialog">
    {person && <div className="judicial-subject"><JudicialPortrait state={state} personId={person.id} onOpen={navigation.person} />
      <h3>{person.name}</h3>
    </div>}
    <section className="judicial-section judicial-outcome">
      <h3>{judicialPublicOutcomes[record.outcome]}</h3>
      <small><Explain title="Publicación del antecedente" content="Fecha en que se hizo público este hecho judicial. La repercusión política del antecedente pierde fuerza desde esa fecha.">
        {formatCalendarDateLong(record.date)}
      </Explain></small>
      {record.clemency && <p>{record.clemency.action === 'indultar' ? 'Indulto' : 'Conmutación'} · {formatCalendarDateShort(record.clemency.date)}</p>}
    </section>
  </TreasuryDialog>;
}

export function JudicialCaseWindow({ state, id, close, navigation }: { state: GameState; id: string; close: () => void; navigation: JudicialNavigation }) {
  const [pendingAction, setPendingAction] = useState<JudicialAction>();
  const row = knownJudicialCase(state, id);
  if (!row) {
    const record = archivedJudicialCase(state, id);
    return record ? <ArchivedJudicialWindow state={state} record={record} close={close} navigation={navigation} /> : null;
  }
  const contact = state.civic.contacts.find(person => person.id === row.lead.personId);
  const custody = currentCustody(row);
  const verdict = row.verdict;
  const region = state.territorialEconomy?.regions[row.lead.regionId]?.name;
  const pendingCapital = !!row.executionDue && verdict?.kind === 'pena de muerte';
  const prisonSentence = verdict?.kind === 'prision';
  const custodyVisit = !!custody && canRequestAppointmentWith(state, contact);
  const choices: JudicialAction[] = [];
  if (!verdict && row.phase === 'investigacion' && !custody && !row.detention?.endedOn) choices.push('detener');
  if (custody?.kind === 'provisional' && row.detention?.authority === 'ejecutiva') choices.push('liberar');
  if (pendingCapital && !row.petition) choices.push('pedir-clemencia');
  if (custody?.kind === 'prision' || custody?.kind === 'capital' || row.entryDue) choices.push('indultar');
  if (pendingCapital || prisonSentence && verdict.months === undefined && custody?.kind === 'prision' && row.clemency?.action !== 'conmutar') choices.push('conmutar');
  const confirmation = pendingAction && choices.includes(pendingAction) ? pendingAction : undefined;
  const restriction = confirmation && judicialActionUnavailable(state, row, confirmation, navigation.geography);
  const consequences: Record<JudicialAction, string> = {
    detener: row.detention ? 'La persona pasará a custodia provisional si se ejecuta la orden vigente.'
      : `Se registrará una orden de detención con fecha prevista para el ${formatCalendarDateShort(addDays(state.currentDate, 1))}.`,
    liberar: 'Se levantará la detención provisional. La investigación judicial seguirá su curso.',
    indultar: 'Se concederá el indulto y quedará constancia en el expediente junto con la sentencia original.',
    conmutar: 'La pena vigente se sustituirá según las reglas aplicables. El expediente conservará la sentencia original.',
    'pedir-clemencia': 'Se enviará la solicitud de clemencia a la autoridad competente para resolverla.',
  };
  return <TreasuryDialog title="Expediente judicial" subtitle={judicialCategories[row.lead.category]} icon={Scale}
    closeLabel="Cerrar expediente judicial" onClose={close} className="judicial-dialog"
    footer={custodyVisit && <button className="treasury-action treasury-primary" type="button" onClick={() => navigation.schedule(row.lead.personId)}><CalendarDays size={16} aria-hidden="true" /> Solicitar visita</button>}>
    <div className="judicial-subject"><JudicialPortrait state={state} personId={row.lead.personId} onOpen={navigation.person} /><div>
      <h3>{row.personName}</h3>
      <p>{row.roleAtOpening}</p><small>{region && region + ' · '}Apertura {formatCalendarDateShort(row.openedOn)}</small>
    </div></div>
    <ol className="judicial-phases" aria-label="Fases del expediente">
      {Object.entries(phaseLabels).map(([key, label]) => <li key={key} aria-current={row.phase === key ? 'step' : undefined}>{label}</li>)}
    </ol>
    <section className="judicial-section"><h3>Motivo de la causa</h3><p>{row.lead.reason}</p><p className="treasury-caption">{caseInformation(row)}</p>
      {row.accusationOn && <small>Acusación formal del {formatCalendarDateShort(row.accusationOn)}</small>}
    </section>
    {(verdict || row.detention) && <section className="judicial-section judicial-outcome">
      <h3>{verdict ? judicialVerdictLabel(verdict) : custody?.kind === 'provisional' ? custodyNames.provisional : 'Orden de detención'}</h3>
      {verdict && <small>Resolución del {formatCalendarDateShort(verdict.date)}</small>}
      {row.detention && !row.detention.endedOn && <p>
        {row.detention.effectiveOn ? `Detención efectiva desde el ${formatCalendarDateShort(row.detention.effectiveOn)}.`
          : `Orden ${row.detention.authority === 'judicial' ? 'judicial' : 'ejecutiva'} pendiente desde el ${formatCalendarDateShort(row.detention.date)}.`}
      </p>}
      {row.detention?.endedOn && !verdict && <p>La persona ya no está sujeta a la detención provisional ni a la orden que la autorizaba.</p>}
      {row.entryDue && <p>Ingreso previsto · {formatCalendarDateLong(row.entryDue)}</p>}
      {custody?.expectedEnd && <p><Explain title="Fecha prevista de salida" content="Fecha estimada según la resolución y el día en que comenzó la custodia. Una revisión posterior podría cambiarla.">
        Salida prevista · {formatCalendarDateLong(custody.expectedEnd)}
      </Explain></p>}
      {prisonSentence && <p><Explain title="Duración de la pena" content="La sentencia original considera la gravedad acreditada y las reglas penales vigentes al resolver.">
        {verdict.months === undefined ? verdict.eligibleForReview ? 'Pena indefinida revisable' : 'Pena indefinida sin revisión ordinaria' : `${verdict.months} meses de pena`}
      </Explain></p>}
      {row.executionDue && <p>Fecha prevista de ejecución · {formatCalendarDateLong(row.executionDue)}</p>}
      {row.petition && <p>{row.petition.decidedOn ? 'Petición revisada' : 'Petición de clemencia en revisión'} · {formatCalendarDateShort(row.petition.date)}</p>}
      {row.clemency && <p>Actuación posterior · {row.clemency.action === 'conmutar' ? 'Conmutación' : row.clemency.action === 'indultar' ? 'Indulto' : 'Liberación'} el {formatCalendarDateShort(row.clemency.date)}</p>}
      {verdict?.kind === 'multa' && <dl className="personal-amounts" aria-label="Liquidación de la multa">
        <div><dt>Impuesta</dt><dd><Explain title="Importe impuesto" content="Importe total de la multa que impuso el tribunal, en dólares estadounidenses.">
          {wholeUSD(verdict.amountUSD)}
        </Explain></dd></div>
        <div><dt>Cobrada</dt><dd><Explain title="Importe cobrado" content="Parte de la multa ya cobrada de la cuenta personal e ingresada en las arcas públicas.">
          {wholeUSD(verdict.amountUSD - verdict.outstandingUSD)}
        </Explain></dd></div>
        <div><dt>Pendiente</dt><dd><Explain title="Saldo pendiente de la multa" content="Parte de la multa que todavía falta por cobrar.">
          {wholeUSD(verdict.outstandingUSD)}
        </Explain></dd></div>
      </dl>}
    </section>}
    {!!choices.length && !state.campaignEnd && <section className="judicial-section"><h3>Actuaciones</h3><div className="judicial-actions">{choices.map(action => {
      const restriction = judicialActionUnavailable(state, row, action, navigation.geography);
      const label = action === 'detener' && row.detention ? 'Ejecutar orden de detención' : actions[action];
      return restriction ? <Explain key={action} title={label} content={restriction}><button type="button" className="treasury-action" disabled>{label}</button></Explain>
        : <button key={action} type="button" className="treasury-action" onClick={() => setPendingAction(action)}>{label}</button>;
    })}</div>
      {confirmation && <div className="appointment-form mt-2" role="group" aria-label="Confirmación de la actuación judicial">
        <p>{consequences[confirmation]}</p>
        {restriction && <p className="treasury-caption">{restriction}</p>}
        <div className="judicial-actions">
          <button type="button" className="treasury-action treasury-primary" disabled={!!restriction} onClick={() => {
            navigation.update(previous => enactJudicialAction(previous, id, confirmation, navigation.geography));
            setPendingAction(undefined);
          }}>Confirmar actuación</button>
          <button type="button" className="treasury-action" onClick={() => setPendingAction(undefined)}>Volver al expediente</button>
        </div>
      </div>}
    </section>}
  </TreasuryDialog>;
}

export function CriticalPauseNotice({ event, acknowledge, open }: { event: ScheduledEvent; acknowledge: () => void; open?: () => void }) {
  const department = event.judicialCaseId ? 'Justicia' : 'Acontecimiento crítico';
  return <TreasuryDialog title={event.title} subtitle={`Partida pausada · ${department}`} icon={event.judicialCaseId ? Gavel : TriangleAlert}
    closeLabel={event.judicialCaseId ? 'Reconocer aviso judicial' : 'Reconocer aviso crítico'} onClose={acknowledge}
    className="judicial-dialog" footer={<>
      <button className="treasury-action" type="button" onClick={acknowledge}>Cerrar aviso</button>
      {open && <button className="treasury-action treasury-primary" type="button" onClick={open}>{event.judicialCaseId ? 'Ver expediente' : 'Ver contexto'}</button>}
    </>}>
      <p className="text-xs text-mandate-muted">{formatCalendarDateLong(event.date)}{event.critical && ` · ${formatClockTime(event.critical.minute)}`}</p>
      <p className="judicial-notice-copy">{event.notes}</p>
    </TreasuryDialog>;
}

const endReasons = {
  'prision-judicial': 'Ingreso efectivo en prisión',
  'ejecucion-judicial': 'Ejecución de la sentencia judicial',
  'agotamiento-fisico': 'Fallecimiento por deterioro de la salud',
  'crisis-de-estres': 'Fallecimiento durante una crisis de estrés',
} as const;

export function CampaignEndDialog({ state, onTitle, onCase, suspended }: { state: GameState; onTitle: () => void; onCase: (caseId: string) => void; suspended: boolean }) {
  const end = state.campaignEnd!;
  const caseRow = end.caseId && knownJudicialCase(state, end.caseId);
  const person = state.civic.contacts.find(row => row.id === end.personId);
  const mandates = state.constitution.governmentTerms.filter(term => term.personId === end.personId);
  const party = state.politics.parties.find(item => item.id === state.politics.playerPartyId);
  return <TreasuryDialog title="Fin de partida" subtitle={formatCalendarDateLong(end.date)} icon={end.caseId ? LockKeyhole : HeartPulse} closeLabel="Volver al menú principal"
    onClose={onTitle} suspended={suspended} className="judicial-dialog" footer={<>
      {caseRow && <button className="treasury-action" type="button" onClick={() => onCase(caseRow.id)}>Ver sentencia</button>}
      <button className="treasury-action treasury-primary" type="button" onClick={onTitle}>Menú principal</button>
    </>}>
    <h3 className="judicial-end-reason">{endReasons[end.cause]}</h3>
    <p>{(caseRow || undefined)?.personName ?? person?.name ?? state.leader.name} · {state.nations[state.playerNationId]?.name}{party && ' · ' + party.acronym}</p>
    <p className="judicial-end-trail"><Clock3 size={16} aria-hidden="true" /> {state.dayCount.toLocaleString('es-ES')} {state.dayCount === 1 ? 'día' : 'días'} de campaña{mandates.length > 0 && ` · ${mandates.length} ${mandates.length === 1 ? 'mandato' : 'mandatos'} del Gobierno`}</p>
  </TreasuryDialog>;
}
