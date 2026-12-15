import { useState, type PointerEvent } from 'react';
import type { hemicycleVotes } from '../game/parliament';
import './votingHemicycle.css';

type Seat = ReturnType<typeof hemicycleVotes>[number];

export const voteLabels = { yes: 'A favor', no: 'En contra', abstain: 'Abstención' } as const;

export function VotingHemicycle({ seats, label, variant, revealed = seats.length, count }: {
  seats: Seat[]; label: string; variant: 'forecast' | 'result'; revealed?: number; count: number;
}) {
  const [hover, setHover] = useState<{ index: number; left: number; top: number; align: 'start' | 'center' | 'end'; above: boolean }>();
  const hovered = hover && hover.index < revealed ? seats[hover.index] : undefined;
  const forecast = variant === 'forecast';

  function showSeat(event: PointerEvent<SVGCircleElement>, seat: Seat) {
    if (event.pointerType === 'touch' || seat.choice === 'mixed') return;
    const chart = event.currentTarget.ownerSVGElement!.parentElement!.getBoundingClientRect();
    const dot = event.currentTarget.getBoundingClientRect();
    const left = dot.left + dot.width / 2 - chart.left;
    const align = left < chart.width / 3 ? 'start' : left > chart.width * 2 / 3 ? 'end' : 'center';
    const above = dot.top + dot.height / 2 - chart.top > chart.height / 2;
    setHover({ index: seat.index, left, top: (above ? dot.top : dot.bottom) - chart.top, align, above });
  }

  return <div className="voting-hemicycle" data-variant={variant} onPointerLeave={() => setHover(undefined)}>
    <svg viewBox={forecast ? '28 18 364 186' : '0 0 420 211'} className={forecast ? undefined : 'roll-call'} role="img" aria-label={label}>
      {forecast && <path className="law-hemicycle-rule" d="M30 200a180 180 0 0 1 360 0M138 200a72 72 0 0 1 144 0" fill="none" />}
      {seats.map(seat => <circle key={seat.index} cx={seat.x} cy={seat.y} r={forecast ? 3.1 : 3.5}
        data-vote={seat.index < revealed ? seat.choice : 'mixed'}
        onPointerEnter={event => showSeat(event, seat)} onPointerLeave={() => setHover(undefined)} />)}
      {forecast ? <>
        <text x="210" y="165" className="law-hemicycle-count">{count}</text>
        <text x="210" y="182" className="law-hemicycle-caption">escaños</text>
      </> : <text x="210" y="181" textAnchor="middle">{revealed} / {count}</text>}
    </svg>
    {hover && hovered && hovered.choice !== 'mixed' && <span className="vote-seat-tooltip" role="tooltip"
      style={{ left: hover.left, top: hover.top }} data-align={hover.align} data-above={hover.above}>
      {hovered.groupName} · {voteLabels[hovered.choice]}
    </span>}
  </div>;
}
