import { useState } from 'react';
import { FolderOpen, Gavel, Scale } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { archivedJudicialCasesFor } from '../game/justice/cases/memory';
import { knownCustody, knownJudicialCasesFor } from '../game/justice/cases/queries';
import { judicialCategories, judicialPublicOutcomes, judicialVerdictLabel, phaseLabels, type JudicialCase } from '../game/justice/cases/types';
import type { GameState, PoliticalContact } from '../game/types';
import { Explain } from './Explain';
import { wholeUSD } from './personalMoney';

const filters = [['all', 'Todos'], ['open', 'Abiertos'], ['resolved', 'Resueltos']] as const;
const phases = Object.entries(phaseLabels);

function custodialOutcome(row: JudicialCase) {
  if (row.clemency) return { indultar: 'Indulto', conmutar: 'Conmutación', liberar: 'Liberación' }[row.clemency.action];
  if (row.entryDue) return `Ingreso previsto · ${formatCalendarDateShort(row.entryDue)}`;
  if (row.executionDue) return `Resolución pendiente de ejecución · ${formatCalendarDateShort(row.executionDue)}`;
  if (row.executedOn) return 'Sentencia cumplida';
  const custody = row.custody.at(-1);
  if (!custody) return;
  if (custody.end) return 'Custodia finalizada';
  return custody.expectedEnd ? `Salida prevista · ${formatCalendarDateShort(custody.expectedEnd)}` : 'Bajo custodia';
}

function CaseResult({ row }: { row: JudicialCase }) {
  const result = row.verdict!;
  if (result.kind === 'libertad') return <strong>{judicialVerdictLabel(result)}</strong>;
  if (result.kind === 'multa') return <Explain title="Liquidación de la multa" content="Cuantía original impuesta y saldo pendiente de cobro según el expediente.">
    <strong>{judicialVerdictLabel(result)} · {wholeUSD(result.amountUSD)}</strong>
    <small>{result.outstandingUSD > 0 ? `Quedan por pagar ${wholeUSD(result.outstandingUSD)}` : 'Multa pagada'}</small>
  </Explain>;
  return <><strong>{judicialVerdictLabel(result)}</strong>
    <small>{custodialOutcome(row)}</small></>;
}

export function PersonalityJudicialCases({ state, person, onOpen }: {
  state: GameState; person: PoliticalContact; onOpen: (id: string) => void;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number][0]>('all');
  const known = knownJudicialCasesFor(state, person.id);
  const opened = known.filter(row => !row.verdict).sort((a, b) => b.openedOn.localeCompare(a.openedOn));
  const resolved = known.filter(row => row.verdict).sort((a, b) => b.verdict!.date.localeCompare(a.verdict!.date));
  const archive = archivedJudicialCasesFor(state, person.id).filter(row => !known.some(entry => entry.id === row.id))
    .sort((a, b) => b.date.localeCompare(a.date));
  const ended = resolved.length + archive.filter(row => row.outcome !== 'investigacion').length;
  const custody = knownCustody(state, person);
  const situation = custody?.kind === 'provisional' ? 'Detención provisional' : custody?.kind === 'prision' ? 'En prisión'
    : custody?.kind === 'capital' ? 'En custodia judicial' : person.deceased ? 'Fallecimiento registrado' : 'Sin custodia conocida';
  const canFilter = opened.length > 0 && ended > 0;
  const view = canFilter ? filter : 'all';
  return <section aria-label="Casos judiciales conocidos">
    <dl className="personality-case-overview">
      <div><dt>Situación actual</dt><dd><Explain title="Situación judicial" content="Custodia vigente en expedientes conocidos de la personalidad.">{situation}</Explain></dd></div>
      <div><dt>Casos abiertos</dt><dd><Explain title="Casos abiertos conocidos" content="Expedientes disponibles sin resolución judicial.">{opened.length}</Explain></dd></div>
      <div><dt>Casos resueltos</dt><dd><Explain title="Resoluciones conocidas y conservadas" content="Expedientes resueltos y resoluciones públicas que todavía se conservan.">
        {ended}
      </Explain></dd></div>
    </dl>
    {canFilter && <div className="personality-filters" aria-label="Filtrar casos judiciales">{filters.map(([id, label]) =>
      <button type="button" className="civic-action" key={id} aria-pressed={view === id} onClick={() => setFilter(id)}>{label}</button>)}</div>}
    {!known.length && !archive.length ? <div className="personality-empty"><Scale size={23} aria-hidden="true" />Sin casos judiciales conocidos</div>
      : <ul className="personality-records">
        {(view === 'resolved' ? [] : opened).map(row => {
          const current = phases.findIndex(([id]) => id === row.phase);
          return <li key={row.id} className="personality-case">
            <Gavel size={19} aria-hidden="true" /><div>
              <strong>{judicialCategories[row.lead.category]}</strong><small>Expediente abierto el {formatCalendarDateShort(row.openedOn)}</small>
              {row.accusationOn && <small>La Fiscalía presentó la acusación el {formatCalendarDateShort(row.accusationOn)}.</small>}
              <ol className="personality-case-phases" aria-label="Fases del expediente">{phases.map(([id, label], index) =>
                <li key={id} aria-current={index === current ? 'step' : undefined} data-step={index < current ? 'complete' : index === current ? 'current' : 'pending'}>
                  {label}
                </li>)}</ol>
            </div>
            <button type="button" className="civic-action" onClick={() => onOpen(row.id)}><FolderOpen size={15} aria-hidden="true" /> Ver expediente</button>
          </li>;
        })}
        {(view === 'open' ? [] : resolved).map(row => <li key={row.id} className="personality-case">
          <Scale size={19} aria-hidden="true" /><div><strong>{judicialCategories[row.lead.category]}</strong><small>{formatCalendarDateShort(row.verdict!.date)}</small></div>
          <div className="personality-case-result"><CaseResult row={row} /></div>
          <button type="button" className="civic-action" onClick={() => onOpen(row.id)}><FolderOpen size={15} aria-hidden="true" /> Ver expediente</button>
        </li>)}
        {(view === 'open' ? [] : archive.filter(row => view === 'all' || row.outcome !== 'investigacion')).map(row =>
          <li key={row.id} className="personality-case">
            <Scale size={19} aria-hidden="true" /><div><strong>{judicialCategories[row.category]}</strong><small>{formatCalendarDateShort(row.date)} · Archivo público</small></div>
            <div className="personality-case-result"><strong>{judicialPublicOutcomes[row.outcome]}</strong>
              {row.clemency && <small>{row.clemency.action === 'indultar' ? 'Indulto' : 'Conmutación'}</small>}</div>
            <button type="button" className="civic-action" onClick={() => onOpen(row.id)}><FolderOpen size={15} aria-hidden="true" /> Ver antecedente</button>
          </li>)}
      </ul>}
  </section>;
}
