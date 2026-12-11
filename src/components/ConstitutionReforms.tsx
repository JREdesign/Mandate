import { formatCalendarDateShort } from '../game/calendar';
import { alternativeLabel, articleLabel, type ArticleId } from '../game/constitution/catalog';
import { reformTitle, requiredReformVotes, type PendingReform, type ReformChanges, type ReformRecord } from '../game/constitution/model';
import { reformOutlook, reformReactions } from '../game/constitution/reformOpinions';
import { pendingReformUnavailable } from '../game/constitution/reforms';
import { canExerciseExecutive } from '../game/constitution/rules';
import { GROUP_BY_ID } from '../game/organizations';
import { PartyDivision, VoteStrip } from './CivicWorkspace';
import type { GameState } from '../game/types';

function partyNames(state: GameState, ids: string[]) {
  return ids.map(id => state.politics.parties.find(party => party.id === id)?.acronym ?? id).join(', ') || 'Sin lista específica';
}

export function ConstitutionalChanges({ state, reform, onArticle }: { state: GameState; reform: ReformChanges; onArticle?: (id: ArticleId) => void }) {
  return <ul className="constitution-changes">
    {reform.changes.map(({ articleId, before, after }) => <li key={articleId}>
      {onArticle ? <button className="civic-link" type="button" onClick={() => onArticle(articleId)}>{articleLabel(articleId)}</button>
        : <strong>{articleLabel(articleId)}</strong>}
      <span>{alternativeLabel(articleId, before)} <span aria-label="pasa a">→</span> <b>{alternativeLabel(articleId, after)}</b></span>
    </li>)}
    {reform.religion && <li><strong>Confesión oficial</strong><span>{GROUP_BY_ID[reform.religion.before ?? '']?.name ?? 'Sin confesión oficial'} → <b>{GROUP_BY_ID[reform.religion.after ?? '']?.name ?? 'Sin confesión oficial'}</b></span></li>}
    {reform.parties && <li><strong>Partidos reconocidos</strong><span>{partyNames(state, reform.parties.before)} → <b>{partyNames(state, reform.parties.after)}</b></span></li>}
  </ul>;
}

export function ReformEstimate({ state, reform, required, onMeet }: {
  state: GameState; reform: ReformChanges & { pledges?: string[] }; required: number; onMeet?: (id: string) => void;
}) {
  const { result, explanations } = reformOutlook(state, reform);
  return <div className="vote-forecast">
    <div className="civic-line"><strong>Previsión del pleno</strong><span className={result.yes >= required ? 'opinion-good' : 'opinion-bad'}>{result.yes} estimados de {required} necesarios</span></div>
    <VoteStrip vote={result} />
    <details className="civic-details"><summary>Posición y votos estimados por grupo</summary>
      <PartyDivision state={state} result={result} explanations={explanations} onMeet={onMeet} />
    </details>
  </div>;
}

export function ReformSocialEstimate({ state, reform }: { state: GameState; reform: ReformChanges }) {
  const { entries } = reformReactions(state, reform);
  if (!entries.length) return <p className="civic-muted">Repercusión estimada · Los colectivos consultados mantienen posturas poco definidas.</p>;
  return <details className="civic-details"><summary>Posibles reacciones de los colectivos</summary>
    <ul className="constitution-changes">{entries.map(entry =>
      <li key={entry.organizationId}><strong>{GROUP_BY_ID[entry.organizationId].name}</strong><span>{entry.value > 0 ? 'Favorable' : 'Crítica'} · {entry.reason}</span></li>)}</ul>
  </details>;
}

export interface ReformFileActions {
  onMeet: (id: string) => void;
  onAdvance: (id: string) => void;
  onWithdraw: (id: string) => void;
  onArticle?: (id: ArticleId) => void;
}

export function PendingReformFile({ state, reform, onMeet, onAdvance, onWithdraw, onArticle }: ReformFileActions & {
  state: GameState; reform: PendingReform;
}) {
  const required = requiredReformVotes(reform.procedure, state.politics.totalSeats);
  const unavailable = pendingReformUnavailable(state, reform);
  const canAct = canExerciseExecutive(state);
  return <article className="constitution-file">
    <div className="civic-line"><h4>{reformTitle(reform)}</h4><span className="civic-muted">En tramitación · {formatCalendarDateShort(reform.voteDate)}</span></div>
    <ConstitutionalChanges state={state} reform={reform} onArticle={onArticle} />
    <p className="civic-muted">{alternativeLabel('reforma', reform.procedure)} · {required} de {state.politics.totalSeats} · {reform.pledges.length} compromisos personales</p>
    <ReformEstimate state={state} reform={reform} required={required} onMeet={canAct && !unavailable ? onMeet : undefined} />
    {unavailable && <p className="opinion-bad" role="status">{unavailable}</p>}
    <div className="bill-submit">
      <button type="button" className="civic-primary" disabled={!!unavailable} onClick={() => onAdvance(reform.id)}>Ir al pleno</button>
      {canAct && <button type="button" className="civic-link" onClick={() => onWithdraw(reform.id)}>Retirar propuesta</button>}
    </div>
  </article>;
}

export function ArchivedReform({ state, entry, onArticle, onMeet }: {
  state: GameState; entry: ReformRecord; onArticle?: (id: ArticleId) => void; onMeet: (id: string) => void;
}) {
  const person = state.civic.contacts.find(contact => contact.id === entry.authorId);
  return <details className="constitution-file" id={entry.id}>
    <summary>{reformTitle(entry)} <span className="civic-muted">{formatCalendarDateShort(entry.date)} · {entry.status}</span></summary>
    <div className="constitution-archive-body">
      <p className="civic-muted">Legislatura {entry.legislature}.ª · Presentada el {formatCalendarDateShort(entry.introduced)}{entry.inForceOn && ` · En vigor desde el ${formatCalendarDateShort(entry.inForceOn)}`}</p>
      {person && <button className="civic-link" type="button" onClick={() => onMeet(person.id)}>{person.name} · Autoría</button>}
      <p>{alternativeLabel('reforma', entry.procedure)}{entry.requiredVotes !== undefined && ` · ${entry.requiredVotes} votos favorables exigidos`}</p>
      <ConstitutionalChanges state={state} reform={entry} onArticle={onArticle} />
      {entry.reason && <p className="civic-muted">{entry.reason}</p>}
      {entry.popularityChange !== undefined && <p className="parliament-risk">Popularidad presidencial · {entry.popularityChange.toLocaleString('es-ES')} pp</p>}
      {entry.result && <><VoteStrip vote={entry.result} /><PartyDivision state={state} result={entry.result} /></>}
    </div>
  </details>;
}
