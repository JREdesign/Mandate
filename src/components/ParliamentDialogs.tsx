import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Landmark } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { computeHemicycleLayout, getGovernmentMajorityStatus } from '../game/politics';
import { lawTitle } from '../game/policies';
import type { GameState, PoliticalParty, VoteResult } from '../game/types';
import { useDraggableWindow } from './useDraggableWindow';

function ParliamentaryDialog({ children, heading, labelledBy, cancel }: {
  children: ReactNode; heading: ReactNode; labelledBy: string; cancel?: () => void;
}) {
  const { windowRef: ref, dragHandle } = useDraggableWindow<HTMLDialogElement>();
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, [ref]);
  return <dialog ref={ref} className="civic parliament-dialog" aria-labelledby={labelledBy}
    onCancel={e => { e.preventDefault(); cancel?.(); }}>
    <header className="session-header" {...dragHandle}><Landmark size={19} /> {heading}</header>
    {children}
  </dialog>;
}

export function PactWarning({ state, party, onCancel, onConfirm }: { state: GameState; party: PoliticalParty; onCancel: () => void; onConfirm: () => void }) {
  const before = getGovernmentMajorityStatus(state.politics).coalitionSeats;
  const seats = before - party.seats;
  const minority = seats < state.politics.absoluteMajority;
  return <ParliamentaryDialog labelledBy="pact-warning-title" heading="Gobierno e investidura" cancel={onCancel}>
    <div className="session-body"><h2 id="pact-warning-title">Romper el pacto con {party.acronym}</h2>
      <p>El bloque de Gobierno pasará de <strong>{before} a {seats} escaños</strong>. La mayoría absoluta está en {state.politics.absoluteMajority}.</p>
      <p>{party.acronym} votará en contra de tus leyes durante el resto de esta legislatura.</p>
      <p>{minority ? 'El Gobierno quedará en minoría. La oposición bloqueará sus proyectos mientras no reúnas otra mayoría y tus antiguos socios podrán presentar una moción de censura para convocar elecciones.' : 'Conservarás la mayoría parlamentaria con tus apoyos actuales.'}</p>
      <footer><button className="civic-link" autoFocus onClick={onCancel}>Mantener el pacto</button><button className="civic-primary" onClick={onConfirm}>Confirmar ruptura</button></footer>
    </div>
  </ParliamentaryDialog>;
}

const colors = { yes: '#68bc90', no: '#e17979', abstain: '#d8ba78', waiting: '#344859' };
function ChamberCount({ state, vote, onContinue }: { state: GameState; vote?: VoteResult; onContinue: () => void }) {
  const seats = useMemo(() => {
    const counted: Record<string, number> = {};
    return computeHemicycleLayout(state.politics.parties, state.politics.totalSeats).map(point => {
      const byParty = vote?.byParty[point.partyId];
      const i = counted[point.partyId] ?? 0;
      counted[point.partyId] = i + 1;
      const choice = !byParty ? 'waiting' : i < byParty.yes ? 'yes' : i < byParty.yes + byParty.no ? 'no' : 'abstain';
      return { ...point, choice } as const;
    });
  }, [state.politics.parties, state.politics.totalSeats, vote]);
  const [revealed, setRevealed] = useState(0);
  useEffect(() => {
    if (!vote) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setRevealed(seats.length); return; }
    const start = performance.now();
    const timer = window.setInterval(() => {
      const count = Math.min(seats.length, Math.ceil((performance.now() - start) / 2100 * seats.length));
      setRevealed(previous => Math.max(previous, count));
      if (count === seats.length) window.clearInterval(timer);
    }, 40);
    return () => window.clearInterval(timer);
  }, [vote, seats.length]);
  const totals = { yes: 0, no: 0, abstain: 0, waiting: 0 };
  for (const seat of seats.slice(0, revealed)) totals[seat.choice]++;
  const complete = !!vote && revealed === seats.length;
  return <>
    <svg viewBox="0 0 420 211" className="roll-call" role="img" aria-label={complete ? `Hemiciclo. ${vote.yes} a favor, ${vote.no} en contra y ${vote.abstain} ${vote.abstain === 1 ? 'abstención' : 'abstenciones'}.` : 'Hemiciclo del Congreso durante la sesión'}>
      {seats.map(s => <circle key={s.index} cx={s.x} cy={s.y} r={3.5} fill={colors[s.index < revealed ? s.choice : 'waiting']} />)}
      <text x="210" y="181" textAnchor="middle">{revealed} / {seats.length}</text>
    </svg>
    <div className="roll-totals"><span><i style={{ background: colors.yes }} />{totals.yes} sí</span><span><i style={{ background: colors.no }} />{totals.no} no</span><span><i style={{ background: colors.abstain }} />{totals.abstain} abst.</span></div>
    {vote && <div className="session-outcome" aria-live="polite">{complete ? (vote.yes > vote.no ? 'Ley aprobada' : 'Ley rechazada') : 'Votación en curso…'}</div>}
    <footer>{vote && !complete ? <button className="civic-link" onClick={() => setRevealed(seats.length)}>Ver resultado</button>
      : <button className="civic-primary" onClick={onContinue} autoFocus>{!vote ? 'Comenzar la votación' : state.civic.plenary.queue.length ? 'Siguiente votación' : 'Volver al despacho'}</button>}</footer>
  </>;
}

export function PlenarySession({ state, cast, acknowledge }: { state: GameState; cast: (id: string) => void; acknowledge: (id: string) => void }) {
  const { queue, result } = state.civic.plenary;
  const text = result ?? state.civic.bills.find(b => b.id === queue[0]);
  if (!text) return null;
  return <ParliamentaryDialog labelledBy="plenary-title"
    heading={<>Congreso de los Diputados <span>{formatCalendarDateShort(state.currentDate)}</span></>}>
    <div className="session-body"><h2 id="plenary-title">{result ? lawTitle(text) : `La ley «${lawTitle(text)}» está a punto de votarse`}</h2>
      <ChamberCount key={text.id + (result ? '-recuento' : '-aviso')} state={state} vote={result?.result}
        onContinue={() => result ? acknowledge(result.id) : cast(text.id)} />
    </div>
  </ParliamentaryDialog>;
}
