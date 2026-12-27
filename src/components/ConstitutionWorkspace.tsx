import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, History, Plus, Scale } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import {
  ARTICLE_IDS, ARTICLES, CONSTITUTION_TITLES, ECONOMIC_MODEL_TEXT,
  alternativeLabel, articleLabel, isArticle, type ArticleId,
} from '../game/constitution/catalog';
import { requiredReformVotes, type ReformDraft } from '../game/constitution/model';
import { CONSTITUTION_PROFILES } from '../game/constitution/profiles';
import { reformUnavailable } from '../game/constitution/reforms';
import { currentGovernment, governmentFormLabel, governmentTermEnd, institutionalRules, mandateLimitApplies } from '../game/constitution/rules';
import { institutionalOfficeTitle, interimGovernmentCandidates, interimStateCandidates } from '../game/constitution/transitions';
import { affectedArticles, evaluateConstitutionDraft, hasOfficialReligion, hasRecognizedPartyList } from '../game/constitution/validation';
import { constitutionalWait } from '../game/legislativeStability';
import { GROUP_BY_ID, SOCIAL_GROUPS } from '../game/organizations';
import { parliamentaryDefeatRisk } from '../game/parliamentaryDefeats';
import type { GameState } from '../game/types';
import { ArchivedReform, ConstitutionalChanges, PendingReformFile, ReformEstimate, ReformSocialEstimate, type ReformFileActions } from './ConstitutionReforms';
import { LegislativeWaitNotice } from './LegislativeWaitNotice';
import './constitution.css';

type View = 'texto' | 'borrador' | 'expedientes';
interface ConstitutionProps extends ReformFileActions {
  state: GameState;
  focusId?: string;
  onSubmit: (draft: ReformDraft) => boolean;
  onInterimState: (id: string) => void;
  onInterimGovernment: (id: string) => void;
}

const STAGES = { jurídico: 'Efecto jurídico', transición: 'Transición institucional', pendiente: 'Desarrollo pendiente' } as const;
const emptyDraft = (): ReformDraft => ({ alternatives: {} });

function ConstitutionalSummary({ state, onMeet, onInterimState, onInterimGovernment }: Pick<ConstitutionProps, 'state' | 'onMeet' | 'onInterimState' | 'onInterimGovernment'>) {
  const { constitution, politics } = state;
  const p = constitution.provisions;
  const headId = constitution.headOfState?.personId;
  const governmentId = currentGovernment(state)?.personId;
  const expiry = governmentTermEnd(state);
  const stateCandidates = interimStateCandidates(state);
  const governmentCandidates = interimGovernmentCandidates(state);
  const [stateChoice, setStateChoice] = useState('');
  const [governmentChoice, setGovernmentChoice] = useState('');
  const holder = (id: string | undefined, empty: string) => {
    const person = state.civic.contacts.find(contact => contact.id === id);
    return person ? <><button type="button" className="civic-link" onClick={() => onMeet(person.id)}>{person.name}</button><small>{institutionalOfficeTitle(state, person)}</small></> : empty;
  };
  const format = (date: string | null) => date ? formatCalendarDateShort(date) : 'Sin convocatoria programada';
  return <>
    <div className="constitution-heading">
      <div><h3>{CONSTITUTION_PROFILES[state.playerNationId]?.name ?? 'Constitución nacional'}</h3>
        <p>{state.nations[state.playerNationId].name} · Vigente desde el {formatCalendarDateShort(constitution.changedOn)}</p></div>
      <Scale size={23} aria-hidden />
    </div>
    <dl className="constitution-facts">
      <div><dt>Organización del Estado</dt><dd>{governmentFormLabel(p)}</dd></div>
      <div><dt>Jefatura del Estado</dt><dd>{holder(headId, 'Vacante · designación pendiente')}</dd></div>
      <div><dt>Jefatura del Gobierno</dt><dd>{holder(governmentId, 'Vacante')}{expiry && <small>Fin del mandato · {format(expiry)}</small>}</dd></div>
      <div><dt>Marco económico</dt><dd>{alternativeLabel('modelo-economico', p['modelo-economico'])}</dd></div>
      <div><dt>Pluralidad política</dt><dd>{alternativeLabel('pluralidad-politica', p['pluralidad-politica'])}</dd></div>
      <div><dt>Legislatura</dt><dd>{alternativeLabel('duracion-legislatura', p['duracion-legislatura'])}<small>{format(politics.calledElectionDate ?? politics.nextScheduledElectionDate)}</small></dd></div>
      <div><dt>Quién aprueba las leyes</dt><dd>{alternativeLabel('poder-legislativo', p['poder-legislativo'])}</dd></div>
      <div><dt>Procedimiento de reforma</dt><dd>{alternativeLabel('reforma', p.reforma)}</dd></div>
    </dl>
    {!!stateCandidates.length && <div className="constitution-transition">
      <div><strong>Jefatura del Estado interina</strong><p className="civic-muted">La designación definitiva seguirá el procedimiento constitucional cuando esté disponible.</p></div>
      <label className="measure-field">Personalidad<select className="civic-select" value={stateChoice} onChange={event => setStateChoice(event.target.value)}><option value="">Elegir titular interino</option>
        {stateCandidates.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
      <button type="button" className="civic-primary" disabled={!stateChoice} onClick={() => onInterimState(stateChoice)}>Confirmar interinidad</button>
    </div>}
    {!!governmentCandidates.length && <div className="constitution-transition">
      <div><strong>Presidencia interina del Gobierno</strong><p className="civic-muted">Si eliges a otra persona, asumirá la Presidencia de forma interina. Tú continuarás con tu personaje en la posición que te corresponda tras el relevo.</p></div>
      <label className="measure-field">Titular<select className="civic-select" value={governmentChoice} onChange={event => setGovernmentChoice(event.target.value)}><option value="">Elegir titular</option>
        {governmentCandidates.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
      <button type="button" className="civic-primary" disabled={!governmentChoice} onClick={() => onInterimGovernment(governmentChoice)}>Confirmar transición</button>
    </div>}
  </>;
}

export function ConstitutionWorkspace({ state, focusId, onSubmit, onInterimState, onInterimGovernment, ...actions }: ConstitutionProps) {
  const [view, setView] = useState<View>(focusId?.startsWith('reforma-') ? 'expedientes' : 'texto');
  const [focus, setFocus] = useState(focusId);
  const [draft, setDraft] = useState<ReformDraft>(emptyDraft);
  const [editorArticle, setEditorArticle] = useState<ArticleId | ''>('');
  const [editorFocus, setEditorFocus] = useState<ArticleId>();
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const { constitution } = state;
  const p = constitution.provisions;
  const review = evaluateConstitutionDraft(constitution, draft, state.politics);
  const changedArticles = affectedArticles(review);
  const selectedArticles = ARTICLE_IDS.filter(id => id in draft.alternatives);
  const required = p.reforma === 'ejecutiva' ? undefined : requiredReformVotes(p.reforma, state.politics.totalSeats);
  const unavailable = reformUnavailable(state);
  const blocked = reformUnavailable(state, changedArticles);
  const wait = constitutionalWait(state, changedArticles);

  useEffect(() => {
    if (!focus || view === 'borrador') return;
    const element = panel.current?.querySelector<HTMLElement>(`[id="constitucion-${focus}"], [id="${focus}"]`);
    if (!element) return;
    const details = element.closest('details');
    if (details) details.open = true;
    element.scrollIntoView?.({ block: 'center' });
  }, [focus, view]);

  useEffect(() => {
    if (!editorFocus || view !== 'borrador') return;
    const select = panel.current?.querySelector<HTMLSelectElement>(`[id="borrador-constitucion-${editorFocus}"] select`);
    select?.scrollIntoView?.({ block: 'center' });
    select?.focus({ preventScroll: true });
    setEditorFocus(undefined);
  }, [editorFocus, view]);

  const openArticle = (id: ArticleId) => { setFocus(id); setView('texto'); };
  const selectArticle = (id: ArticleId) => {
    setConfirm(false);
    setDraft(old => ({ ...old, alternatives: { ...old.alternatives, [id]: old.alternatives[id] ?? p[id] } }));
  };
  const removeArticle = (id: ArticleId) => {
    setConfirm(false);
    setDraft(old => {
      const alternatives = { ...old.alternatives };
      delete alternatives[id];
      return { alternatives, officialReligionId: id === 'estado-religion' ? undefined : old.officialReligionId,
        recognizedPartyIds: id === 'pluralidad-politica' ? undefined : old.recognizedPartyIds };
    });
  };
  const submit = () => {
    if (required === undefined && !confirm) { setConfirm(true); return; }
    if (onSubmit(draft)) {
      setFocus(`reforma-${constitution.nextNumber}`);
      setView('expedientes');
      setDraft(emptyDraft());
      setNotice('');
    } else setNotice('El marco vigente ha cambiado. Revisa las condiciones antes de presentar la propuesta.');
    setConfirm(false);
  };
  const rules = institutionalRules(review.setup.provisions);

  return <div ref={panel} className="civic constitution-workspace">
    <ConstitutionalSummary state={state} onMeet={actions.onMeet} onInterimState={onInterimState} onInterimGovernment={onInterimGovernment} />
    <nav className="constitution-tabs" aria-label="Consulta constitucional">
      {([{ id: 'texto', label: 'Texto vigente', icon: BookOpen }, { id: 'borrador', label: 'Preparar reforma', icon: Plus }, { id: 'expedientes', label: 'Tramitación e historial', icon: History }] as const)
        .map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={view === id}
          onClick={() => { setFocus(undefined); setView(id); setConfirm(false); }}><Icon size={15} aria-hidden />{label}</button>)}
    </nav>
    {view === 'texto' && CONSTITUTION_TITLES.map((title, index) => <details className="constitution-title" key={title.id} open={index === 0 || undefined}>
      <summary><ChevronDown size={16} aria-hidden /> <strong>{title.id}. {title.name}</strong></summary>
      {ARTICLE_IDS.filter(id => ARTICLES[id].title === title.id).map(id => <article key={id} id={`constitucion-${id}`} className={focus === id ? 'constitution-article is-focused' : 'constitution-article'}>
        <div className="civic-line"><h4>{articleLabel(id)}</h4><small>{id === 'limite-mandatos' && !mandateLimitApplies(p) ? 'No aplicable al mandato actual' : STAGES[ARTICLES[id].stage]}</small></div>
        <strong className="constitution-provision">{alternativeLabel(id, p[id])}</strong>
        {id === 'estado-religion' && constitution.officialReligionId && <p>{GROUP_BY_ID[constitution.officialReligionId]?.name}</p>}
        {id === 'pluralidad-politica' && !!constitution.recognizedPartyIds?.length && <p>{politicsNames(state, constitution.recognizedPartyIds)}</p>}
        {id === 'modelo-economico' && <p>{ECONOMIC_MODEL_TEXT[p[id]]}</p>}
        <p>{ARTICLES[id].explanation}</p>
        {!unavailable && <button className="civic-link" type="button" onClick={() => { selectArticle(id); setEditorFocus(id); setView('borrador'); }}>Preparar cambio</button>}
      </article>)}
    </details>)}
    {view === 'borrador' && <section aria-label="Borrador de reforma" className="constitution-editor">
      <div className="constitution-pick">
        <label className="measure-field">Artículo<select className="civic-select" value={editorArticle} onChange={event => setEditorArticle(isArticle(event.target.value) ? event.target.value : '')}>
          <option value="">Seleccionar artículo</option>{CONSTITUTION_TITLES.map(title => <optgroup key={title.id} label={title.name}>
            {ARTICLE_IDS.filter(id => ARTICLES[id].title === title.id).map(id => <option value={id} key={id}>{articleLabel(id)}</option>)}
          </optgroup>)}</select></label>
        <button type="button" className="civic-primary" disabled={!editorArticle} onClick={() => { if (editorArticle) selectArticle(editorArticle); setEditorArticle(''); }}>Añadir artículo</button>
      </div>
      {selectedArticles.map(id => <article className="constitution-file" id={`borrador-constitucion-${id}`} key={id}>
        <div className="civic-line"><h4>{articleLabel(id)}</h4><button type="button" className="civic-link" aria-label={`Quitar ${ARTICLES[id].name} del borrador`} onClick={() => removeArticle(id)}>Quitar</button></div>
        <p className="civic-muted">Vigente · <strong>{alternativeLabel(id, p[id])}</strong></p>
        <label className="measure-field">Disposición propuesta<select aria-label={`Disposición propuesta · ${ARTICLES[id].name}`} className="civic-select"
          value={review.setup.provisions[id]} onChange={event => { setConfirm(false); const value = event.target.value; setDraft(old => ({ ...old, alternatives: { ...old.alternatives, [id]: value } })); }}>
          {Object.entries(ARTICLES[id].options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        {id === 'modelo-economico' && <p className="civic-muted">{ECONOMIC_MODEL_TEXT[review.setup.provisions[id]]}</p>}
        {id === 'estado-religion' && hasOfficialReligion(review.setup.provisions) && <label className="measure-field">Confesión oficial
          <select className="civic-select" value={review.setup.officialReligionId ?? ''} onChange={event => { setConfirm(false); const value = event.target.value; setDraft(old => ({ ...old, officialReligionId: value })); }}>
            <option value="">Seleccionar confesión</option>{SOCIAL_GROUPS.filter(group => group.category === 'religion').map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
          </select></label>}
        {id === 'pluralidad-politica' && hasRecognizedPartyList(review.setup.provisions) && <fieldset className="constitution-parties"><legend>Partidos reconocidos</legend>
          {state.politics.parties.map(party => <label key={party.id}><input type={review.setup.provisions[id] === 'unico' ? 'radio' : 'checkbox'} name="constitution-parties"
            checked={!!review.setup.recognizedPartyIds?.includes(party.id)} onChange={event => {
              const ids = review.setup.recognizedPartyIds ?? [];
              const recognizedPartyIds = review.setup.provisions[id] === 'unico' ? [party.id]
                : event.target.checked ? [...ids, party.id] : ids.filter(other => other !== party.id);
              setConfirm(false);
              setDraft(old => ({ ...old, recognizedPartyIds }));
            }} />{party.acronym}</label>)}
        </fieldset>}
      </article>)}
      {review.errors.length > 0 && <div className="constitution-conflicts" role="status"><h4>Incompatibilidades del borrador</h4>
        {review.errors.map(error => <div key={error.message}><p>{error.message}</p><div className="private-references">
          {error.articles.map(id => <button className="civic-link" type="button" key={id} onClick={() => {
            selectArticle(id);
            setEditorFocus(id);
          }}>{articleLabel(id)}</button>)}</div></div>)}
      </div>}
      {!!changedArticles.length && <section className="constitution-file" aria-label="Evaluación previa">
        <h4>Qué cambiaría</h4>
        <ConstitutionalChanges state={state} reform={review} />
        <ul className="constitution-impacts">{changedArticles.map(id => <li key={id}><b>{STAGES[ARTICLES[id].stage]}</b> · {ARTICLES[id].explanation}</li>)}</ul>
        {changedArticles.includes('duracion-legislatura') && <p className="civic-muted">La legislatura {rules.legislatureYears ? `tendrá una duración de ${rules.legislatureYears} años desde su inicio real` : 'pasará a tener duración indefinida'}.</p>}
        {changedArticles.includes('reforma') && <p className="civic-muted">Las reformas posteriores usarán la disposición propuesta una vez que entre en vigor.</p>}
        <ReformSocialEstimate state={state} reform={review} />
        <p><strong>Cómo se aprueba esta reforma</strong> · {alternativeLabel('reforma', p.reforma)}{required !== undefined && ` · Requiere ${required} votos a favor de ${state.politics.totalSeats} escaños`}</p>
        {required !== undefined && <><ReformEstimate state={state} reform={review} required={required} />
          <p className="parliament-risk">{parliamentaryDefeatRisk('reforma')}</p></>}
      </section>}
      {confirm && <p className="constitution-confirmation" role="status">La confirmación aplica todos los artículos de inmediato y registra la reforma.</p>}
      {wait && <LegislativeWaitNotice wait={wait} />}
      <div className="bill-submit">
        <button type="button" className="civic-primary" disabled={!!blocked || !!review.errors.length || !changedArticles.length} onClick={submit}>
          {required === undefined ? confirm ? 'Confirmar reforma directa' : 'Revisar aprobación directa' : 'Presentar al Parlamento'}
        </button>
        <button type="button" className="civic-link" onClick={() => { setDraft(emptyDraft()); setConfirm(false); setView('texto'); }}>Cancelar borrador</button>
      </div>
      {!wait && (blocked || notice) && <p className="civic-muted" role="status">{blocked ?? notice}</p>}
    </section>}
    {view === 'expedientes' && <section aria-label="Tramitación e historial constitucional">
      <h4>En tramitación</h4>
      {constitution.pending.length ? constitution.pending.map(reform => <div key={reform.id} id={reform.id}><PendingReformFile state={state} reform={reform} {...actions} onArticle={openArticle} /></div>)
        : <p className="civic-muted">No hay reformas en trámite.</p>}
      <h4 className="constitution-history-heading">Historial constitucional</h4>
      {constitution.history.length ? constitution.history.map(entry => <ArchivedReform key={entry.id} state={state} entry={entry} onArticle={openArticle} onMeet={actions.onMeet} />)
        : <p className="civic-muted">Aún no se han registrado reformas.</p>}
    </section>}
  </div>;
}

function politicsNames(state: GameState, ids: string[]) {
  return state.politics.parties.filter(party => ids.includes(party.id)).map(party => party.name).join(' · ');
}
