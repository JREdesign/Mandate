import { AlertTriangle } from 'lucide-react';
import { useMemo } from 'react';
import { hasSimpleMajority } from '../game/legislation';
import { computeHemicycleLayout } from '../game/politics';
import type { Division, PoliticalSystemState, VoteResult } from '../game/types';

const choices = [
  { key: 'yes', label: 'A favor' },
  { key: 'no', label: 'En contra' },
  { key: 'abstain', label: 'Abstención' },
] as const;

const tally = (vote: Division) => `${vote.yes} a favor, ${vote.no} en contra y ${vote.abstain} en abstención`;

function partyPosition(vote: Division, seats: number) {
  const choice = choices.find(item => vote[item.key] > seats / 2);
  if (!choice) return { tone: 'mixed', label: 'Dividido' };
  return { tone: choice.key, label: choice.label };
}

interface Props {
  politics: Pick<PoliticalSystemState, 'parties' | 'totalSeats' | 'chamberName'>;
  vote?: VoteResult;
  binding: boolean;
  rejectionRisk?: string;
  representativeFor: (partyId: string) => string | undefined;
  onMeet: (personId: string) => void;
}

export function LawVoteForecast({ politics, vote, binding, rejectionRisk, representativeFor, onMeet }: Props) {
  const { parties, totalSeats, chamberName } = politics;
  const represented = useMemo(() => parties.filter(party => party.seats > 0).sort((a, b) => b.seats - a.seats), [parties]);
  const points = useMemo(() => computeHemicycleLayout(parties, totalSeats), [parties, totalSeats]);
  const assigned = new Map<string, number>();
  const required = vote ? Math.floor((vote.yes + vote.no) / 2) + 1 : undefined;
  const wouldPass = !!vote && hasSimpleMajority(vote);

  return <div className="law-vote" data-preview={vote ? 'active' : 'neutral'}>
    <figure className="law-hemicycle">
      <svg viewBox="28 18 364 186" role="img" aria-label={`Hemiciclo · ${chamberName}. ${vote ? tally(vote) : 'Sin estimación de voto'}.`}>
        <path className="law-hemicycle-rule" d="M30 200a180 180 0 0 1 360 0M138 200a72 72 0 0 1 144 0" fill="none" />
        {points.map(point => {
          const division = vote?.byParty[point.partyId];
          const index = assigned.get(point.partyId) ?? 0;
          assigned.set(point.partyId, index + 1);
          const choice = !division ? 'mixed' : index < division.yes ? 'yes' : index < division.yes + division.no ? 'no' : 'abstain';
          return <circle key={point.index} cx={point.x} cy={point.y} r="3.1" data-vote={choice} />;
        })}
        <text x="210" y="165" className="law-hemicycle-count">{totalSeats}</text>
        <text x="210" y="182" className="law-hemicycle-caption">escaños</text>
      </svg>
      <figcaption>
        <ul className="law-vote-legend" aria-label="Votos estimados">
          {choices.map(({ key, label }) => <li key={key} data-vote={vote ? key : 'mixed'}>
            <i aria-hidden="true" /><strong>{vote?.[key] ?? '—'}</strong> {key === 'abstain' && vote?.[key] !== 1 ? 'abstenciones' : label.toLocaleLowerCase('es')}
          </li>)}
        </ul>
        {binding && <>
          <p className="law-majority" aria-live="polite">
            {vote ? <>
              <strong data-vote={wouldPass ? 'yes' : 'no'}>{wouldPass ? 'Se aprobaría' : 'Se rechazaría'}</strong>
              <span title="Se necesitan más votos a favor que en contra. Las abstenciones quedan fuera del cálculo.">
                Mayoría simple · {required} síes necesarios
              </span>
            </> : <span>Sin estimación de voto</span>}
          </p>
          <p className="law-rejection" title={vote ? rejectionRisk : undefined}>
            {vote && rejectionRisk && <><AlertTriangle size={13} aria-hidden="true" /> Un rechazo podría restar popularidad.</>}
          </p>
        </>}
      </figcaption>
    </figure>

    <div className="law-party-roll">
      <p className="law-party-label">Grupos · postura predominante y escaños</p>
      <ul className="law-party-list">
        {represented.map(party => {
          const division = vote?.byParty[party.id];
          const { tone, label } = division ? partyPosition(division, party.seats) : { tone: 'mixed', label: '—' };
          const spokesperson = representativeFor(party.id);
          const description = `${party.name} · ${party.seats} escaños${division ? ` · ${tally(division)}` : ''}`;
          const content = <>
            <span className="law-party-name"><i style={{ backgroundColor: party.color }} aria-hidden="true" /><span>{party.acronym}</span></span>
            <span className="law-party-position" data-vote={tone}>{label}</span>
            <span className="law-party-seats">{party.seats}</span>
            <span className="sr-only"> · {description}</span>
          </>;
          return <li key={party.id}>
            {spokesperson
              ? <button className="law-party-row" type="button" title={description} onClick={() => onMeet(spokesperson)}>{content}</button>
              : <div className="law-party-row" title={description}>{content}</div>}
          </li>;
        })}
      </ul>
    </div>
  </div>;
}
