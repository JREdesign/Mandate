import { AlertTriangle } from 'lucide-react';
import { useMemo } from 'react';
import { hasSimpleMajority } from '../game/legislation';
import { hemicycleVotes } from '../game/parliament';
import type { Division, PoliticalSystemState, VoteResult } from '../game/types';
import { VotingHemicycle, voteLabels } from './VotingHemicycle';
import { Explain, ModifierRows } from './Explain';
import type { billOutlook } from '../game/legislation';

const choices = (['yes', 'no', 'abstain'] as const).map(key => ({ key, label: voteLabels[key] }));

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
  explanations?: ReturnType<typeof billOutlook>['explanations'];
  representativeFor: (partyId: string) => string | undefined;
  onMeet: (personId: string) => void;
}

export function LawVoteForecast({ politics, vote, binding, rejectionRisk, explanations, representativeFor, onMeet }: Props) {
  const { parties, totalSeats, chamberName } = politics;
  const represented = useMemo(() => parties.filter(party => party.seats > 0).sort((a, b) => b.seats - a.seats), [parties]);
  const seats = useMemo(() => hemicycleVotes(parties, totalSeats, vote), [parties, totalSeats, vote]);
  const required = vote ? Math.floor((vote.yes + vote.no) / 2) + 1 : undefined;
  const wouldPass = !!vote && hasSimpleMajority(vote);

  return <div className="law-vote" data-preview={vote ? 'active' : 'neutral'}>
    <figure className="law-hemicycle">
      <VotingHemicycle seats={seats} count={totalSeats} variant="forecast"
        label={`Hemiciclo · ${chamberName}. ${vote ? tally(vote) : 'Sin estimación de voto'}.`} />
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
                Mayoría simple: {required} votos a favor necesarios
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
      <p className="law-party-label">Posición mayoritaria y escaños de cada grupo</p>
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
          const factors = explanations?.[party.id];
          const row = spokesperson
            ? <button className="law-party-row" type="button" onClick={() => onMeet(spokesperson)}>{content}</button>
            : <div className="law-party-row">{content}</div>;
          return <li key={party.id}><Explain title={party.name} focusable={!spokesperson} content={<>
            <span className="tooltip-copy">{description}</span>{factors && <ModifierRows modifiers={factors} />}
          </>}>{row}</Explain></li>;
        })}
      </ul>
    </div>
  </div>;
}
