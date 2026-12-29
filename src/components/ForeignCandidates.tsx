import { useState } from 'react';
import { UsersRound } from 'lucide-react';
import { formatSpanishDateLong } from '../game/concepts';
import { foreignInterviewQuote, foreignSearchQuote, interviewForeignCandidate, requestForeignCandidates } from '../game/diplomacy/selection';
import { activeForeignEnvoys, authorizedEnvoys, foreignCandidateRoster, foreignRecruitmentProblem, recruitForeignEnvoy } from '../game/diplomacy/service';
import { knownPersonalityStats } from '../game/personality';
import { relationshipExplanation } from '../game/opinions';
import { professionalAssessmentDate } from '../game/professionalService';
import type { GameState, PoliticalContact } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';
import { RelationshipValue } from './RelationshipValue';
import { TreasuryDialog } from './TreasuryDialog';

const dollars = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' as unknown as boolean });
const usd = (value: number) => `${dollars.format(value)} USD`;

export function StaffRelationship({ state, person }: { state: GameState; person: PoliticalContact }) {
  return <div className="foreign-staff-relation">Relación personal <RelationshipValue title={`Relación personal con ${person.name}`}
    opinion={relationshipExplanation(state, person, { kind: 'person', id: person.id })} /></div>;
}

export function ProfessionalCompetence({ state, person }: { state: GameState; person: PoliticalContact }) {
  const known = knownPersonalityStats(state, person).competence;
  const date = professionalAssessmentDate(state, person.id);
  return <Explain title="Competencia profesional" content={known === null
    ? 'Todavía no conoces la preparación de esta persona. Al evaluar a una candidatura puedes pedir al ministerio una entrevista.'
    : `Preparación conocida, en una escala de 0 a 100. Influye en el ritmo de sus encargos.${date ? ` Consta desde la entrevista del ${formatSpanishDateLong(date)}.` : ''}`}>
    {known === null ? <span className="civic-muted">Competencia por conocer</span> : <strong>Competencia · {known}/100</strong>}
  </Explain>;
}

export function ForeignCandidateInterview({ state, person, update, showResult = true }: {
  state: GameState; person: PoliticalContact; update?: FinanceUpdate; showResult?: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  const quote = foreignInterviewQuote(state, person.id);
  return <div className="foreign-interview">
    {showResult && <ProfessionalCompetence state={state} person={person} />}
    {!quote.known && <>
      <p>El ministerio puede evaluar su competencia mediante una entrevista.</p>
      {quote.problem && <p className="civic-muted">{quote.problem}</p>}
      {confirm ? <div className="foreign-confirmation">
        <p>Hacienda abonará {usd(quote.costUSD)} por la entrevista a {person.name}.</p>
        <button type="button" className="treasury-action" onClick={() => setConfirm(false)}>Cancelar</button>
        <button type="button" className="treasury-action treasury-primary" disabled={!update || !!quote.problem} onClick={() => {
          update?.(current => interviewForeignCandidate(current, person.id));
          setConfirm(false);
        }}>Confirmar entrevista</button>
      </div> : <div className="foreign-links"><button type="button" className="treasury-action" disabled={!update || !!quote.problem}
        onClick={() => setConfirm(true)}>Hacer entrevista</button><small>{usd(quote.costUSD)}</small></div>}
    </>}
  </div>;
}

type SelectionAction = { kind: 'search' } | { kind: 'interview' | 'hire'; personId: string };

export function ForeignCandidates({ state, update, onMeet, onClose }: {
  state: GameState; update?: FinanceUpdate; onMeet: (id: string) => void; onClose: () => void;
}) {
  const [pending, setPending] = useState<SelectionAction>();
  const candidates = foreignCandidateRoster(state);
  const search = state.exterior?.search;
  const quote = foreignSearchQuote(state);
  const problem = foreignRecruitmentProblem(state);
  const person = pending && 'personId' in pending ? candidates.find(row => row.id === pending.personId) : undefined;
  const interview = person && foreignInterviewQuote(state, person.id);
  const confirmation = pending?.kind === 'search' && !search ? {
    text: `Hacienda abonará ${usd(quote.costUSD)}. La lista actual seguirá disponible hasta el ${formatSpanishDateLong(quote.readyOn)}.`,
    issue: quote.problem, label: 'Confirmar búsqueda', apply: requestForeignCandidates,
  } : pending?.kind === 'interview' && person && interview ? {
    text: `Hacienda abonará ${usd(interview.costUSD)} por la entrevista a ${person.name}.`,
    issue: interview.problem, label: 'Confirmar entrevista', apply: (current: GameState) => interviewForeignCandidate(current, person.id),
  } : pending?.kind === 'hire' && person ? {
    text: `${person.name} ocupará una plaza y podrá recibir encargos.`,
    issue: problem, label: 'Confirmar incorporación', apply: (current: GameState) => recruitForeignEnvoy(current, person.id),
  } : undefined;

  return <TreasuryDialog title="Candidatos del Servicio Exterior" icon={UsersRound} onClose={onClose} closeLabel="Cerrar candidaturas"
    className="foreign-context-window foreign-candidate-window" footer={confirmation && <div className="foreign-selection-confirmation" role="group" aria-label="Confirmación">
      <p>{confirmation.issue ?? confirmation.text}</p>
      <div className="foreign-links">
        <button type="button" className="treasury-action" onClick={() => setPending(undefined)}>Cancelar</button>
        <button type="button" className="treasury-action treasury-primary" disabled={!update || !!confirmation.issue} onClick={() => {
          update?.(confirmation.apply);
          setPending(undefined);
        }}>{confirmation.label}</button>
      </div>
    </div>}>
    <div className="foreign-candidates">
      <p><Explain title="Plazas para encargos individuales" content="La ley fija el número máximo de plazas. Las personas incorporadas forman parte de la plantilla del servicio exterior.">
        <strong>{activeForeignEnvoys(state).length} de {authorizedEnvoys(state)} plazas ocupadas</strong>
      </Explain></p>
      <p className="civic-muted">Las entrevistas revelan la competencia profesional y se pagan con fondos públicos.</p>
      {problem && <p role="status">{problem}</p>}
      {candidates.length ? <div className="foreign-staff-grid">{candidates.map(candidate => {
        const assessment = foreignInterviewQuote(state, candidate.id);
        return <article className="foreign-staff-card" key={candidate.id} aria-label={candidate.name}>
          <PersonalityPortraitButton className="foreign-staff-portrait" state={state} person={candidate} onOpen={onMeet} />
          <strong className="foreign-staff-name">{candidate.name}</strong>
          <StaffRelationship state={state} person={candidate} />
          <ProfessionalCompetence state={state} person={candidate} />
          <div className="foreign-staff-command foreign-candidate-actions">
            {!assessment.known && <Explain title="Hacer entrevista" focusable={!!assessment.problem}
              content={assessment.problem ?? 'Exteriores pagará la evaluación. Su resultado quedará disponible en la ficha personal.'}>
              <button type="button" className="treasury-action" disabled={!update || !!assessment.problem}
                onClick={() => setPending({ kind: 'interview', personId: candidate.id })}>Hacer entrevista <small>{usd(assessment.costUSD)}</small></button>
            </Explain>}
            <button type="button" className="treasury-action treasury-primary" disabled={!update || !!problem}
              onClick={() => setPending({ kind: 'hire', personId: candidate.id })}>Incorporar</button>
          </div>
        </article>;
      })}</div> : <p>No hay candidaturas disponibles ahora.</p>}
      <div className="foreign-selection">
        {search ? <p role="status">Recibirás la nueva selección el <strong>{formatSpanishDateLong(search.readyOn)}</strong>.</p> : <>
          <button type="button" className="treasury-action justify-self-start" disabled={!update || !!quote.problem}
            onClick={() => setPending({ kind: 'search' })}>Solicitar otros candidatos <small>{usd(quote.costUSD)}</small></button>
          {!problem && <p className="civic-muted">{quote.problem ?? `Si encargas la búsqueda hoy, recibirás el resultado el ${formatSpanishDateLong(quote.readyOn)}.`}</p>}
        </>}
      </div>
    </div>
  </TreasuryDialog>;
}
