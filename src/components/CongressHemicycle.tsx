import React, { useMemo } from 'react';
import { PoliticalParty } from '../game/types';
import { computeHemicycleLayout } from '../game/politics';
import { requiredReformVotes } from '../game/constitution/model';

interface CongressHemicycleProps {
  parties: PoliticalParty[];
  totalSeats: number;
  chamberName: string;
  coalitionPartyIds: string[];
  highlightedPartyId: string | null;
  onHighlightParty: (partyId: string | null) => void;
}

export const CongressHemicycle: React.FC<CongressHemicycleProps> = ({
  parties,
  totalSeats,
  chamberName,
  coalitionPartyIds,
  highlightedPartyId,
  onHighlightParty,
}) => {
  const seatPoints = useMemo(() => computeHemicycleLayout(parties, totalSeats), [parties, totalSeats]);
  const coalitionSet = useMemo(() => new Set(coalitionPartyIds), [coalitionPartyIds]);

  const representedParties = useMemo(
    () =>
      [...parties]
        .filter((p) => p.seats > 0)
        .sort((a, b) => a.axis - b.axis || b.seats - a.seats),
    [parties]
  );

  const highlightedParty = highlightedPartyId
    ? parties.find((p) => p.id === highlightedPartyId) ?? null
    : null;

  return (
    <div className="space-y-3" data-testid="congress-hemicycle">
      <div className="relative mx-auto w-full max-w-[420px]">
        <svg
          viewBox="0 0 420 218"
          role="img"
          aria-label={`Hemiciclo · ${chamberName} · ${totalSeats} escaños`}
          className="h-auto w-full block select-none"
        >
          {/* Subtle architectural concentric guides */}
          <path
            d="M 30 200 A 180 180 0 0 1 390 200"
            fill="none"
            stroke="#1e354d"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <path
            d="M 136 200 A 74 74 0 0 1 284 200"
            fill="none"
            stroke="#1a2f44"
            strokeWidth="1"
          />

          {/* Center majority reference line */}
          <line
            x1="210"
            y1="14"
            x2="210"
            y2="130"
            stroke="var(--color-mandate-accent)"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Individual seat dots */}
          {seatPoints.map((pt) => {
            const isDimmed = highlightedPartyId !== null && pt.partyId !== highlightedPartyId;
            const isGov = coalitionSet.has(pt.partyId);
            return (
              <circle
                key={pt.index}
                cx={pt.x}
                cy={pt.y}
                r={highlightedPartyId === pt.partyId ? 4.3 : 3.55}
                fill={pt.color}
                fillOpacity={isDimmed ? 0.2 : 0.96}
                stroke={isGov ? '#f5e6c4' : '#081320'}
                strokeOpacity={isDimmed ? 0.12 : isGov ? 0.45 : 0.75}
                strokeWidth={isGov ? 0.7 : 0.55}
                className="cursor-pointer transition-opacity"
                onMouseEnter={() => onHighlightParty(pt.partyId)}
                onMouseLeave={() => onHighlightParty(null)}
                onClick={() =>
                  onHighlightParty(highlightedPartyId === pt.partyId ? null : pt.partyId)
                }
              >
                <title>{pt.acronym}</title>
              </circle>
            );
          })}

          {/* Center Readout Inside Hemicycle Arch */}
          <text
            x="210"
            y="168"
            textAnchor="middle"
            fill="#f5eee0"
            fontSize="24"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {highlightedParty ? highlightedParty.seats : totalSeats}
          </text>
          <text
            x="210"
            y="186"
            textAnchor="middle"
            fill={highlightedParty ? '#e3bc70' : '#94abc2'}
            fontSize="11"
            fontWeight="600"
            fontFamily="DM Sans, sans-serif"
          >
            {highlightedParty ? highlightedParty.acronym : 'Escaños'}
          </text>
          <text
            x="210"
            y="202"
            textAnchor="middle"
            fill="#7d95ad"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {highlightedParty
              ? `${((highlightedParty.seats / Math.max(1, totalSeats)) * 100).toFixed(1)}% de la cámara`
              : totalSeats > 0 ? `Mayoría absoluta: ${requiredReformVotes('absoluta', totalSeats)}` : 'Sin escaños'}
          </text>
        </svg>
      </div>

      {/* Interactive Party Legend (left-to-right spectrum) */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-1">
        {representedParties.map((party) => {
          const isHighlighted = highlightedPartyId === party.id;
          return (
            <button
              key={party.id}
              type="button"
              onMouseEnter={() => onHighlightParty(party.id)}
              onMouseLeave={() => onHighlightParty(null)}
              onClick={() => onHighlightParty(isHighlighted ? null : party.id)}
              className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] transition-colors ${
                isHighlighted
                  ? 'bg-[#172b3f] text-white'
                  : 'text-[#c3d3e3] hover:text-white'
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: party.color }}
                aria-hidden="true"
              />
              <span className="font-medium">{party.acronym}</span>
              <span className="font-mono-num text-[#8fa6bd]">{party.seats}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
