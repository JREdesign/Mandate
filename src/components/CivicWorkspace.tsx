import { useId, useMemo, useState } from 'react';
import { ArrowRight, FileText, Landmark } from 'lucide-react';
import { corruptionFactors, corruptionIndex } from '../game/integrity';
import { formatCalendarDateShort } from '../game/calendar';
import { axisLabel, CIVIC_ISSUES, GROUP_BY_ID, ISSUES, LAW_BY_ID, SOCIAL_GROUPS, stanceLabel } from '../game/civicData';
import { billOutlook, hasSimpleMajority, monthlyPolicyBalance, proposalUnavailable } from '../game/legislation';
import { MINISTRIES } from '../game/ministries';
import { concernExplanation, explainTotal, organizationOpinions, popularityExplanation } from '../game/opinions';
import { billAxis, billValue, currentValue, lawTitle, policyChange, policyEffects, round3, valueLabel } from '../game/policies';
import type { BillText, CivicIssue, Division, GameState, VoteResult } from '../game/types';
import { CharacterPortrait } from './LeaderBadgeCard';
import { ContactCard } from './ContactCard';
import { Explain, ModifierRows } from './Explain';
import './civic.css';

export interface LegislationActions {
  state: GameState;
  onPropose: (lawId: string, value?: number) => void;
  onWithdraw: (billId: string) => void;
  onMeet: (contactId: string) => void;
  onAdvance: (billId: string) => void;
}

interface Props extends Omit<LegislationActions, 'onPropose'> {
  view: 'presidencia' | 'legislacion';
}
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });
const money = (n: number) => `${n > 0 ? '+' : ''}${number.format(n * 1000)} M$`;

export function VoteStrip({ vote }: { vote: Division }) {
  const total = vote.yes + vote.no + vote.abstain;
  return <div className="division">
    <div className="division-track" aria-hidden="true">{[['vote-yes', vote.yes], ['vote-no', vote.no], ['vote-abstain', vote.abstain]].map(([tone, n]) =>
      <i key={tone} className={String(tone)} style={{ width: `${Number(n) / total * 100}%` }} />)}</div>
    <div className="division-legend"><span><i className="vote-yes" /><b>{vote.yes}</b> sí</span><span><i className="vote-no" /><b>{vote.no}</b> no</span><span><i className="vote-abstain" /><b>{vote.abstain}</b> abst.</span></div>
  </div>;
}

function PartyDivision({ state, result, explanations, onMeet }: { state: GameState; result: VoteResult; explanations?: ReturnType<typeof billOutlook>['explanations']; onMeet?: Props['onMeet'] }) {
  return <table className="civic-table"><thead><tr><th>Grupo</th><th>Sí</th><th>No</th><th>Abst.</th>{onMeet && <th><span className="sr-only">Audiencia</span></th>}</tr></thead>
    <tbody>{[...state.politics.parties].filter(p => result.byParty[p.id]).sort((a, b) => b.seats - a.seats).map(p => {
      const v = result.byParty[p.id];
      return <tr key={p.id}><th><i style={{ background: p.color }} />{explanations ? <Explain title={`Por qué vota ${p.acronym}`} content={<><span className="tooltip-copy">Factores que determinan el porcentaje de apoyo dentro del grupo.</span><ModifierRows modifiers={explanations[p.id]} /></>}>{p.acronym}</Explain> : p.acronym}</th>
        <td>{v.yes}</td><td>{v.no}</td><td>{v.abstain}</td>{onMeet && <td><button className="civic-link" onClick={() => {
          const spokesperson = state.civic.contacts.find(c => c.postId === `parlamentario-${p.id}`);
          if (spokesperson) onMeet(spokesperson.id);
        }} aria-label={`Hablar con el portavoz de ${p.acronym}`}>Hablar</button></td>}</tr>;
    })}</tbody>
  </table>;
}

function PolicyTooltip({ state, text, inForce = false }: { state: GameState; text: BillText; inForce?: boolean }) {
  const law = LAW_BY_ID[text.lawId];
  const effects = inForce ? policyEffects(text) : policyChange(text, state.civic.enacted[law.policyId]);
  return <><span className="tooltip-copy">{law.summary}<br />Vigente {valueLabel(law.id, currentValue(state.civic, law.id))}{!inForce && <><br />Propuesto {valueLabel(law.id, billValue(text))}</>}</span>
    <span className="tooltip-subtitle">{inForce ? 'Efecto vigente respecto al inicio de la partida' : 'Variación si se aprueba'}</span>
    <span className="tooltip-copy">Tesoro {money(effects.budget)} / mes<br />PIB {number.format(effects.growth)} pp · Inflación {number.format(effects.inflation)} pp<br />Estabilidad {number.format(effects.stability)} · Tecnología {number.format(effects.technology)}</span></>;
}

export function MeasureEditor({ state, lawId, onPropose, onWithdraw, onAdvance, onMeet }: LegislationActions & { lawId: string }) {
  const law = LAW_BY_ID[lawId];
  const original = currentValue(state.civic, lawId);
  const control = law.control;
  const [edited, setEdited] = useState(control?.proposal ?? 1);
  const pending = state.civic.bills.find(b => LAW_BY_ID[b.lawId].policyId === law.policyId);
  const text: BillText = pending ?? { lawId, amended: false, value: Number.isFinite(edited) ? edited : original };
  const outlook = useMemo(() => billOutlook(state, text, pending?.pledges), [state.civic, state.politics, lawId, edited, pending]);
  const effects = policyChange(text, state.civic.enacted[law.policyId]);
  const reason = proposalUnavailable(state, lawId, edited);
  const sorted = [...outlook.groups].sort((a, b) => b.score - a.score);
  const adjust = (step: number) => setEdited(round3(Math.min(control!.max, Math.max(control!.min, (Number.isFinite(edited) ? edited : original) + step))));
  return <div className="measure-detail">
    <p className="bill-summary">{law.summary}</p>
    <div className="law-baseline">Vigente <strong>{valueLabel(lawId, original)}</strong><span>{axisLabel(billAxis(text, state.civic))}</span></div>
    {pending ? <div className="pending-measure" role="status"><Landmark size={16} /><span><strong>{valueLabel(lawId, billValue(pending))}</strong><small>Pleno del {formatCalendarDateShort(pending.voteDate)}{pending.amended && ' · Texto negociado'}</small></span></div>
      : control?.variants ? <label className="measure-field">Nueva regulación<select className="civic-select" aria-label={`Nuevo valor de ${law.title}`} value={edited} onChange={e => setEdited(Number(e.target.value))}>
        {control.variants.map((variant, i) => <option key={variant} value={i}>{variant}</option>)}</select></label>
        : control ? <div className="measure-field"><label htmlFor="policy-amount">Cantidad propuesta</label>
          <div className="amount-input"><button type="button" onClick={() => adjust(-control.step)} aria-label={`Reducir ${law.title}`}>−</button>
            <input id="policy-amount" aria-label={`Nuevo valor de ${law.title}`} type="number" min={control.min} max={control.max} step={control.step} value={Number.isNaN(edited) ? '' : edited} onChange={e => setEdited(e.target.value === '' ? NaN : Number(e.target.value))} />
            <span>{control.unit}</span><button type="button" onClick={() => adjust(control.step)} aria-label={`Aumentar ${law.title}`}>+</button></div>
          <input aria-label={`Ajustar ${law.title}`} type="range" min={control.min} max={control.max} step={control.step} value={Number.isFinite(edited) ? edited : original} onChange={e => setEdited(Number(e.target.value))} /></div> : null}
    <div className="policy-cost"><Explain title="Consecuencias presupuestarias" content={<PolicyTooltip state={state} text={text} />}><span>Tesoro <b>{money(effects.budget)} / mes</b><small>{money(effects.budget * 12)} en doce meses</small></span></Explain></div>
    <div className="vote-forecast"><div className="civic-line"><h4>Previsión del Congreso</h4><span className={hasSimpleMajority(outlook.result) ? 'opinion-good' : 'opinion-bad'}>{hasSimpleMajority(outlook.result) ? 'Se aprobaría' : 'Se rechazaría'}</span></div>
      <VoteStrip vote={outlook.result} /><p className="civic-muted">Mayoría simple · un empate rechaza el proyecto.</p></div>
    <div className="bill-submit">{pending ? <><button className="civic-primary" onClick={() => onAdvance(pending.id)}>Ir al pleno <ArrowRight size={14} /></button>
      <button className="civic-link" onClick={() => onWithdraw(pending.id)}>Retirar</button></> : <><button className="civic-primary" disabled={!!reason} onClick={() => onPropose(lawId, edited)}>Proponer al Congreso <ArrowRight size={14} /></button>{reason && <small>{reason}</small>}</>}</div>
    <details className="civic-details">
      <summary>Apoyo social estimado · {outlook.publicSupport} %</summary>
      <table className="civic-table">
        <thead><tr><th>Organización</th><th>Postura</th></tr></thead>
        <tbody>
          {sorted.map(group => {
            const name = GROUP_BY_ID[group.contact.affiliationId].name;
            return (
              <tr key={group.contact.id}>
                <th scope="row"><button className="civic-link" onClick={() => onMeet(group.contact.id)}>{name}</button></th>
                <td>
                  <Explain title={`Posición de ${name}`} content={<>
                    <span className="tooltip-copy">{group.reason}</span>
                    <ModifierRows modifiers={group.modifiers} />
                  </>}>{stanceLabel(group.score)}</Explain>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
    <details className="civic-details">
      <summary>Votos por partido</summary>
      <PartyDivision state={state} result={outlook.result} explanations={outlook.explanations} onMeet={onMeet} />
    </details>
  </div>;
}

export function PublicOpinion({ state, onMeet }: Pick<LegislationActions, 'state' | 'onMeet'>) {
  const [issue, setIssue] = useState<CivicIssue>('vivienda');
  const opinions = useMemo(() => organizationOpinions(state), [state.civic, state.currentDate]);
  const priorities = [...CIVIC_ISSUES].sort((a, b) => state.civic.attention[b] - state.civic.attention[a]);
  const groups = SOCIAL_GROUPS.filter(g => Math.abs(g.interests[issue] ?? 0) > .2).sort((a, b) => b.reach - a.reach);
  return <div className="gps-opinion"><section className="civic-panel"><h3>Intereses de la sociedad</h3><p className="civic-muted">Qué asuntos concentran la atención pública.</p>
    {priorities.map(topic => <Explain key={topic} title={ISSUES[topic]} content={<ModifierRows modifiers={concernExplanation(state, topic, opinions).modifiers} />}>
      <button className="issue-row" aria-pressed={issue === topic} onClick={() => setIssue(topic)}><span>{ISSUES[topic]}<b>{Math.round(state.civic.attention[topic])}</b></span><i><i style={{ width: `${state.civic.attention[topic]}%` }} /></i></button>
    </Explain>)}</section>
    <section className="civic-panel"><h3>{ISSUES[issue]}</h3>{groups.map(g => {
      const c = state.civic.contacts.find(p => p.kind === 'social' && p.affiliationId === g.id)!;
      const mobilization = state.civic.organizations[g.id].mobilization;
      return <ContactCard key={g.id} state={state} contact={c} note={mobilization === 'calma' ? undefined : mobilization === 'huelga' ? 'Huelga activa' : 'Protesta activa'} onMeet={onMeet} />;
    })}</section></div>;
}

function Presidency({ state, onMeet }: Pick<LegislationActions, 'state' | 'onMeet'>) {
  const { leader, civic } = state;
  const { president, cabinet, contacts } = civic;
  const headingId = useId();
  const approval = popularityExplanation(state);
  const family = contacts.filter(contact => contact.familyRole || contact.kind === 'asesor');
  const contactsById = new Map(contacts.map(contact => [contact.id, contact]));

  return (
    <div className="presidency">
      <section className="president-overview" aria-labelledby={`${headingId}-president`}>
        <div className="president-profile">
          <span className="audience-portrait president-portrait"><CharacterPortrait person={leader} /></span>
          <div>
            <p className="president-office">{leader.gender === 'f' ? 'Presidenta del Gobierno' : 'Presidente del Gobierno'}</p>
            <h3 id={`${headingId}-president`}>{leader.name}</h3>
            <p>{leader.partyAcronym} · {axisLabel(president.axis)}</p>
          </div>
        </div>
        <dl className="president-stats">
          <div>
            <dt>Popularidad</dt>
            <dd><Explain title="Popularidad" content={<>
              <ModifierRows modifiers={approval.modifiers} />
              <span className="tooltip-copy">Objetivo actual {approval.value} %. La valoración pública se acerca a este objetivo cada día.</span>
            </>}>{number.format(leader.popularity)} %</Explain></dd>
          </div>
          <div><dt>Carisma</dt><dd>{Math.round(president.charisma)}/100</dd></div>
          <div><dt>Salud</dt><dd>{Math.round(president.health)}/100</dd></div>
          <div>
            <dt>Estrés</dt>
            <dd><Explain title="Estrés" content={
              <span className="tooltip-copy">La actividad de Gobierno acumula estrés. Dedicar tiempo a tus allegados reduce este valor y mejora tu salud.</span>
            }>{Math.round(president.stress)}/100</Explain></dd>
          </div>
          <div><dt>Patrimonio personal</dt><dd>{number.format(president.wealth)} M$</dd></div>
          <div>
            <dt>Corrupción percibida</dt>
            <dd><Explain title="Corrupción percibida del Gobierno" content={<>
              <ModifierRows modifiers={explainTotal(corruptionFactors(civic)).modifiers} />
              <span className="tooltip-copy">Los nombramientos del círculo personal y las denuncias aumentan la desconfianza. Un índice alto reduce la popularidad y la intención de voto.</span>
            </>}>{corruptionIndex(civic)}/100</Explain></dd>
          </div>
        </dl>
      </section>

      <section className="civic-panel presidency-roster" aria-labelledby={`${headingId}-cabinet`}>
        <h3 id={`${headingId}-cabinet`}>Consejo de Ministros</h3>
        <ul className="presidency-cabinet">
          {MINISTRIES.map(ministry => {
            const minister = contactsById.get(cabinet[ministry.id]);
            return (
              <li key={ministry.id}>
                {minister
                  ? <ContactCard state={state} contact={minister} onMeet={onMeet} />
                  : <p className="civic-muted">{ministry.name} · Cartera vacante</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="civic-panel presidency-roster" aria-labelledby={`${headingId}-family`}>
        <h3 id={`${headingId}-family`}>Familia y círculo cercano</h3>
        <ul className="directory-grid">
          {family.map(contact => (
            <li key={contact.id}><ContactCard state={state} contact={contact} onMeet={onMeet} /></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Files({ state, onWithdraw, onAdvance, onMeet }: Props) {
  const { bills, history, enacted } = state.civic;
  return (
    <div className="gps-opinion">
      <section className="civic-panel">
        <h3>Actas del Congreso</h3>
        {!history.length && <p className="civic-muted">Todavía no hay actas legislativas.</p>}
        {history.map(record => (
          <details className="civic-details" key={record.id}>
            <summary><span>
              <small>{formatCalendarDateShort(record.date)} · {record.status}</small>
              {lawTitle(record)}
            </span></summary>
            {record.result && <>
              <VoteStrip vote={record.result} />
              <PartyDivision state={state} result={record.result} onMeet={onMeet} />
            </>}
          </details>
        ))}
      </section>
      <div className="space-y-5">
        <section className="civic-panel">
          <h3>En tramitación</h3>
          {!bills.length && <p className="civic-muted">Todavía no hay proyectos en tramitación.</p>}
          {bills.map(bill => (
            <div className="bill-file" key={bill.id}>
              <Explain title={LAW_BY_ID[bill.lawId].title} content={<PolicyTooltip state={state} text={bill} />}>
                <strong>{lawTitle(bill)}</strong>
              </Explain>
              <small>Pleno del {formatCalendarDateShort(bill.voteDate)} · {bill.pledges.length} {bill.pledges.length === 1 ? 'compromiso' : 'compromisos'}</small>
              <VoteStrip vote={billOutlook(state, bill, bill.pledges).result} />
              <div className="bill-submit">
                <button className="civic-primary" onClick={() => onAdvance(bill.id)}>Ir al pleno</button>
                <button className="civic-link" onClick={() => onWithdraw(bill.id)}>Retirar</button>
              </div>
            </div>
          ))}
        </section>
        <section className="civic-panel">
          <h3>Normas modificadas en esta partida</h3>
          <p className="civic-muted">Saldo para el Tesoro {money(monthlyPolicyBalance(state.civic))} / mes.</p>
          {Object.values(enacted).map(text => (
            <p key={text.lawId} className="enacted-law">
              <FileText size={14} />
              <Explain title={LAW_BY_ID[text.lawId].title} content={<PolicyTooltip state={state} text={text} inForce />}>{lawTitle(text)}</Explain>
            </p>
          ))}
        </section>
      </div>
    </div>
  );
}

export function CivicWorkspace(props: Props) {
  return (
    <div className="civic" data-testid="civic-workspace">
      {props.view === 'presidencia' ? <Presidency {...props} /> : <Files {...props} />}
    </div>
  );
}
