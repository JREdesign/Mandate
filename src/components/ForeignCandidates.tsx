import { useState } from 'react';
import { formatCalendarDateLong } from '../game/calendar';
import { foreignInterviewQuote, foreignSearchQuote, interviewForeignCandidate, requestForeignCandidates } from '../game/diplomacy/selection';
import { activeForeignEnvoys, authorizedEnvoys, foreignCandidateRoster, foreignRecruitmentProblem, recruitForeignEnvoy } from '../game/diplomacy/service';
import { knownPersonalityStats } from '../game/personality';
import { professionalAssessmentDate } from '../game/professionalService';
import type { GameState, PoliticalContact } from '../game/types';
import { ContactCard } from './ContactCard';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';

const dollars = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' as unknown as boolean });
const usd = (value: number) => `${dollars.format(value)} USD`;

export function ProfessionalCompetence({ state, person }: { state: GameState; person: PoliticalContact }) {
  const known = knownPersonalityStats(state, person).competence;
  const date = professionalAssessmentDate(state, person.id);
  return <Explain title="Competencia profesional" content={known === null
    ? 'Todavía no conoces la preparación de esta persona. Al evaluar a una candidatura puedes pedir al ministerio una entrevista.'
    : `Preparación conocida, en una escala de 0 a 100. Influye en el ritmo de sus encargos.${date ? ` Consta desde la entrevista del ${formatCalendarDateLong(date)}.` : ''}`}>
    {known === null ? <span className="civic-muted">Competencia por conocer</span> : <strong>Competencia profesional · {known}/100</strong>}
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
      <p>La entrevista permite conocer su competencia. Exteriores pagará <b>{usd(quote.costUSD)}</b> con fondos públicos.</p>
      {quote.problem && <p className="civic-muted">{quote.problem}</p>}
      {confirm ? <div className="foreign-confirmation">
        <p>Encargarás una evaluación profesional de {person.name}. Puedes seguir usando tu agenda mientras el ministerio realiza la evaluación.</p>
        <button type="button" className="treasury-action" onClick={() => setConfirm(false)}>Cancelar</button>
        <button type="button" className="treasury-action treasury-primary" disabled={!update || !!quote.problem} onClick={() => {
          update?.(current => interviewForeignCandidate(current, person.id));
          setConfirm(false);
        }}>Confirmar entrevista</button>
      </div> : <button type="button" className="treasury-action justify-self-start" disabled={!update || !!quote.problem}
        onClick={() => setConfirm(true)}>Hacer entrevista</button>}
    </>}
  </div>;
}

export function ForeignCandidates({ state, update, onMeet }: {
  state: GameState; update?: FinanceUpdate; onMeet: (id: string) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [hire, setHire] = useState<string>();
  const candidates = foreignCandidateRoster(state);
  const search = state.exterior?.search;
  const quote = foreignSearchQuote(state);
  const problem = foreignRecruitmentProblem(state);
  return <section className="foreign-candidates" aria-label="Candidaturas del Servicio Exterior">
    <h4>Candidaturas del Servicio Exterior</h4>
    <p><Explain title="Plazas para encargos individuales"
      content="Cada persona incorporada puede dirigir un encargo a la vez. Forma parte de la plantilla del servicio exterior. La ley establece el máximo de plazas.">
      {activeForeignEnvoys(state).length} de {authorizedEnvoys(state)} plazas ocupadas
    </Explain></p>
    {problem && <p className="civic-muted">{problem}</p>}
    {candidates.length ? <div className="foreign-envoys">{candidates.map(person => <article key={person.id} aria-label={person.name}>
      <ContactCard state={state} contact={person} onMeet={onMeet} />
      <ForeignCandidateInterview state={state} person={person} update={update} />
      {hire === person.id ? <div className="foreign-confirmation">
        <p>{person.name} ocupará una plaza y podrá recibir encargos individuales.</p>
        <button type="button" className="treasury-action" onClick={() => setHire(undefined)}>Cancelar</button>
        <button type="button" className="treasury-action treasury-primary" disabled={!update || !!problem} onClick={() => {
          update?.(current => recruitForeignEnvoy(current, person.id));
          setHire(undefined);
        }}>Confirmar incorporación</button>
      </div> : <button type="button" className="treasury-action justify-self-start" disabled={!update || !!problem}
        onClick={() => setHire(person.id)}>Incorporar al equipo</button>}
    </article>)}</div> : <p>No hay candidaturas disponibles ahora.</p>}
    <section className="foreign-selection">
      <h5>Búsqueda de profesionales</h5>
      {search ? <p role="status">Exteriores está preparando otra lista. La selección estará disponible el <strong>{formatCalendarDateLong(search.readyOn)}</strong>.</p>
        : <>
          <p>Una búsqueda extraordinaria cuesta <strong>{usd(quote.costUSD)}</strong>. Si la encargas hoy, recibirás el resultado el {formatCalendarDateLong(quote.readyOn)}.</p>
          {quote.problem && <p className="civic-muted">{quote.problem}</p>}
          {confirm ? <div className="foreign-confirmation">
            <p>Hacienda abonará el coste al encargar la búsqueda. La lista actual seguirá disponible hasta que llegue el resultado.</p>
            <button type="button" className="treasury-action" onClick={() => setConfirm(false)}>Cancelar</button>
            <button type="button" className="treasury-action treasury-primary" disabled={!update || !!quote.problem}
              onClick={() => { update?.(requestForeignCandidates); setConfirm(false); }}>Confirmar búsqueda</button>
          </div> : <button type="button" className="treasury-action justify-self-start" disabled={!update || !!quote.problem}
            onClick={() => setConfirm(true)}>Solicitar otros candidatos</button>}
        </>}
    </section>
  </section>;
}
