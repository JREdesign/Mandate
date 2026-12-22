import React, { useId, useMemo } from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { playerCharacter } from '../game/characters';
import { GameState, LeaderProfile, Nation, PoliticalContact } from '../game/types';
import { popularityExplanation } from '../game/opinions';
import { partyRecognized } from '../game/constitution/rules';
import { institutionalOfficeTitle } from '../game/constitution/transitions';
import { signedPoints } from '../game/policies';
import { Explain, ModifierRows } from './Explain';
import { NationFlag } from './NationFlag';
import { AffiliationLogo } from './AffiliationLogo';
import { WellbeingReadings } from './PersonalWellbeing';

interface LeaderBadgeCardProps {
  leader: LeaderProfile;
  nation: Nation;
  state?: GameState;
  mapLegend?: React.ReactNode;
  onOpenNews?: (id: string) => void;
  onOpenProfile?: (personId: string) => void;
}

function getPopularityTone(popularity: number): {
  textClass: string;
  barClass: string;
} {
  if (popularity >= 60) {
    return {
      textClass: 'text-[#73c99c]',
      barClass: 'bg-[#4ea87c]',
    };
  }
  if (popularity >= 42) {
    return {
      textClass: 'text-[#e3bc70]',
      barClass: 'bg-mandate-accent',
    };
  }
  return {
    textClass: 'text-[#e88b8b]',
    barClass: 'bg-[#c75656]',
  };
}

type PortraitPerson = Pick<LeaderProfile, 'name' | 'gender' | 'hairColor' | 'tieColor'> &
  Partial<Pick<PoliticalContact, 'complexion' | 'glasses' | 'hairStyle'>>;

const SKIN_PALETTES = [
  ['#ebc3a2', '#d9aa84', '#b88768'], ['#edcfb3', '#dfb99a', '#bf927b'],
  ['#d5a77e', '#b8835d', '#976648'], ['#ac795c', '#926247', '#704936'],
];

export const CharacterPortrait: React.FC<{ person: PortraitPerson }> = ({ person: leader }) => {
  const id = useId();
  const skin = SKIN_PALETTES[leader.complexion ?? 0];
  return (
  <svg
    viewBox="0 0 88 96"
    role="img"
    aria-label={`Retrato de ${leader.name}`}
    className="h-full w-full block"
  >
    <defs>
      <linearGradient id={id + 'bg'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1b2d42" />
        <stop offset="100%" stopColor="#0e1a28" />
      </linearGradient>
      <linearGradient id={id + 'suit'} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1c2a3a" />
        <stop offset="100%" stopColor="#101a26" />
      </linearGradient>
      <linearGradient id={id + 'skin'} x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor={skin[0]} />
        <stop offset="65%" stopColor={skin[1]} />
        <stop offset="100%" stopColor={skin[2]} />
      </linearGradient>
    </defs>

    {/* Studio backdrop */}
    <rect width="88" height="96" fill={`url(#${id}bg)`} />
    <circle cx="44" cy="38" r="34" fill="#27405c" opacity="0.26" />

    {/* Back hair silhouette for female leaders */}
    {leader.gender === 'f' && (
      <path
        d="M22 36 C20 52, 21 64, 27 72 L61 72 C67 64, 68 52, 66 36 C65 20, 56 14, 44 14 C32 14, 23 20, 22 36 Z"
        fill={leader.hairColor}
      />
    )}

    {/* Tailored suit shoulders */}
    <path
      d="M6 96 C9 76, 22 68, 35 66 L53 66 C66 68, 79 76, 82 96 Z"
      fill={`url(#${id}suit)`}
    />
    {/* Jacket lapels */}
    <path d="M35 66 L44 86 L32 82 L29 70 Z" fill="#25364a" />
    <path d="M53 66 L44 86 L56 82 L59 70 Z" fill="#25364a" />
    {/* Crisp white shirt / blouse collar */}
    <polygon points="37,65 44,83 51,65" fill="#e9eef3" />
    {/* Party-tinted diplomatic tie or scarf */}
    {leader.gender === 'm' ? (
      <polygon
        points="42,68 46,68 45,73 47,85 44,89 41,85 43,73"
        fill={leader.tieColor}
      />
    ) : (
      <path
        d="M36 67 Q44 77 52 67 L49 78 Q44 83 39 78 Z"
        fill={leader.tieColor}
        opacity="0.92"
      />
    )}

    {/* Neck */}
    <path d="M37 55 L51 55 L51 67 C47 70, 41 70, 37 67 Z" fill={skin[1]} />
    <ellipse cx="44" cy="59" rx="7" ry="3.5" fill={skin[2]} opacity="0.45" />

    {/* Ears */}
    <ellipse cx="26.5" cy="41.5" rx="2.8" ry="5" fill={skin[1]} />
    <ellipse cx="61.5" cy="41.5" rx="2.8" ry="5" fill={skin[2]} />

    {/* Head */}
    <path
      d="M27 36 C27 21, 61 21, 61 36 C61 48, 55 59, 44 60 C33 59, 27 48, 27 36 Z"
      fill={`url(#${id}skin)`}
    />

    {/* Hair */}
    {leader.gender === 'm' ? (
      <>
        <path
          d="M26 37 C25 22, 34 15, 45 15 C56 15, 63 22, 62 37 C60 30, 56 26, 49 25 C40 24, 31 27, 26 37 Z"
          fill={leader.hairColor}
        />
        <path
          d="M26.5 34 C27 31, 28.5 29, 30 28.5"
          stroke="#858c96"
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M61.5 34 C61 31, 59.5 29, 58 28.5"
          stroke="#858c96"
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
      </>
    ) : (
      <path
        d="M25 38 C25 20, 34 14, 44 14 C55 14, 63 20, 63 38 C60 28, 53 23, 45 23 C36 23, 29 28, 25 38 Z"
        fill={leader.hairColor}
      />
    )}

    {leader.hairStyle === 1 && <path d="M26 35 Q23 15 40 14 Q55 9 61 25 Q48 20 40 26 Q31 32 26 35Z" fill={leader.hairColor} />}
    {leader.hairStyle === 2 && <path d="M25 34 Q20 24 26 20 Q24 14 32 15 Q34 9 42 12 Q47 7 53 12 Q61 10 62 18 Q68 23 62 32 Q55 20 44 24 Q35 23 25 34Z" fill={leader.hairColor} />}

    {/* Eyebrows */}
    <path d="M32.5 36.2 Q36.5 34.4 40.5 35.8" stroke="#2c292b" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    <path d="M47.5 35.8 Q51.5 34.4 55.5 36.2" stroke="#2c292b" strokeWidth="1.5" strokeLinecap="round" fill="none" />

    {/* Eyes */}
    <ellipse cx="36.5" cy="39.8" rx="2.1" ry="1.35" fill="#f7f7f7" />
    <circle cx="36.6" cy="39.8" r="1.15" fill="#232c35" />
    <circle cx="37.0" cy="39.4" r="0.35" fill="#ffffff" />

    <ellipse cx="51.5" cy="39.8" rx="2.1" ry="1.35" fill="#f7f7f7" />
    <circle cx="51.4" cy="39.8" r="1.15" fill="#232c35" />
    <circle cx="51.8" cy="39.4" r="0.35" fill="#ffffff" />

    {leader.glasses && <g fill="none" stroke="#324252" strokeWidth="1.45">
      <rect x="30" y="36.3" width="12" height="7.4" rx="2.5" />
      <rect x="46" y="36.3" width="12" height="7.4" rx="2.5" />
      <path d="M42 39 Q44 37 46 39 M26.5 37.8 L30 38.6 M58 38.6 L61.5 37.8" />
    </g>}
    {/* Nose bridge & tip */}
    <path d="M44 38 L43.2 46.2 Q44 47.4 45.6 46.4" stroke="#b3825f" strokeWidth="1.2" strokeLinecap="round" fill="none" />

    {/* Composed slight diplomatic smile */}
    <path d="M38.8 51.6 Q44 53.6 49.2 51.6" stroke="#996452" strokeWidth="1.35" strokeLinecap="round" fill="none" />

    {/* Subtle party-colored lapel pin */}
    <circle cx="54.2" cy="75.5" r="1.6" fill={leader.tieColor} />
  </svg>
  );
};

export const LeaderBadgeCard: React.FC<LeaderBadgeCardProps> = ({
  leader,
  nation,
  state,
  mapLegend,
  onOpenNews,
  onOpenProfile,
}) => {
  const player = state && playerCharacter(state);
  const person = player ?? leader;
  const title = (state && player && institutionalOfficeTitle(state, player)) ?? leader.title;
  const popularity = Math.max(0, Math.min(100, leader.popularity));
  const rating = popularity.toLocaleString('es-ES', { maximumFractionDigits: 1 });
  const tone = getPopularityTone(popularity);
  const approval = useMemo(() => state && popularityExplanation(state), [state?.civic, state?.politics, state?.constitution, state?.currentDate]);
  const approvalDetails = approval && <>
    <span className="tooltip-copy">Popularidad actual {rating} % · objetivo del cálculo diario {approval.value.toLocaleString('es-ES')} %</span>
    <span className="tooltip-subtitle">Aportaciones al objetivo, en puntos porcentuales</span>
    <ModifierRows modifiers={approval.modifiers} />
  </>;
  const recent = state?.civic.recentRepercussions.slice(0, 4) ?? [];
  const party = state?.politics.parties.find(item => item.id === leader.partyId);

  return (
    <div className="relative w-full max-w-[18rem]">
      <div className="absolute inset-x-0 bottom-full mb-2 grid gap-2">
        {mapLegend}
        {recent.length > 0 && <section data-map-ui="true" data-testid="recent-popularity" aria-label="Repercusiones recientes"
          className="pointer-events-auto border-t border-mandate-accent/65 bg-mandate-canvas/95 px-2.5 py-2 shadow-lg">
          <h2 className="mb-1 text-[10px] font-semibold text-mandate-light">Repercusiones recientes</h2>
          <ul className="divide-y divide-mandate-border/60">
            {recent.map(item => {
              const Icon = item.delta > 0 ? ArrowUp : item.delta < 0 ? ArrowDown : Minus;
              const color = item.delta > 0 ? 'text-[#73c99c]' : item.delta < 0 ? 'text-[#e88b8b]' : 'text-mandate-muted';
              const newsId = item.newsId;
              const className = 'grid min-w-0 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1.5 py-1 text-left text-[10px]';
              const content = <>
                <Icon size={13} className={color} aria-hidden="true" />
                <span className="truncate text-mandate-text" title={item.title}>{item.title}</span>
                <span className={`font-mono-num ${color}`} title={item.limited ? 'Cambio efectivo hasta el límite del indicador' : 'Cambio aplicado al publicarse la repercusión'}>
                  {signedPoints(item.delta)} pp
                </span>
                <time dateTime={`${item.date}T${item.time}`} className="col-start-2 text-[9px] text-mandate-muted">
                  {formatCalendarDateShort(item.date)} · {item.time}
                </time>
              </>;
              return <li key={item.id}>{newsId && onOpenNews && state?.newsFeed.some(event => event.id === newsId)
                ? <button type="button" className={`map-control ${className}`} onClick={() => onOpenNews(newsId)}>{content}</button>
                : <div className={className}>{content}</div>}</li>;
            })}
          </ul>
        </section>}
      </div>
    <div className="group pointer-events-auto flex w-full items-center gap-3 text-left" data-map-ui="true">
    <button
      type="button"
      data-map-ui="true"
      data-testid="leader-badge-card"
      onClick={player && onOpenProfile ? () => onOpenProfile(player.id) : undefined}
      onPointerDown={(e) => e.stopPropagation()}
      aria-haspopup="dialog"
      title="Consultar ficha de personalidad"
      aria-label={`Abrir ficha de ${person.name}, ${title} · ${nation.name} (${leader.partyAcronym}). Popularidad ${rating}%`}
      className="leader-portrait relative h-[104px] w-[84px] shrink-0 cursor-pointer overflow-hidden border border-[#315473] bg-mandate-panel shadow-[0_0_22px_rgba(29,91,137,0.28)]"
    >
        {state && approval ? <Explain title={`${person.name} · ${title}`} content={<>
          <span className="tooltip-copy">Carisma {state.civic.president.charisma}/100</span>
          {approvalDetails}
        </>} focusable={false}>
          <CharacterPortrait person={person} />
        </Explain> : <CharacterPortrait person={person} />}
        <span className="portrait-affiliations"><AffiliationLogo {...party} name={leader.party} color={leader.partyColor} initials={leader.partyAcronym}
          prohibited={!!state && !!party && !partyRecognized(state.constitution, party.id)} /></span>
        <span className="absolute bottom-0.5 right-0.5 flex">
          <NationFlag nation={nation} size="xs" />
        </span>
    </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: leader.partyColor }}
            aria-hidden="true"
          />
          <span className="truncate text-sm font-semibold text-mandate-text transition-colors group-hover:text-mandate-light">
            {person.name}
          </span>
        </div>
        <div className="truncate text-[10px] text-mandate-muted">
          {leader.partyAcronym} · {title}
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="text-xs text-mandate-muted">Popularidad</span>
          <span data-testid="leader-popularity-value" className={`font-mono-num text-sm font-semibold ${tone.textClass}`}>
            {approval ? <Explain title="Popularidad presidencial" content={approvalDetails}>{rating}%</Explain> : `${rating}%`}
          </span>
        </div>

        <div
          className="mt-0.5 h-0.5 w-full overflow-hidden bg-mandate-border"
          aria-hidden="true"
        >
          <div
            className={`h-full transition-all ${tone.barClass}`}
            style={{ width: `${popularity}%` }}
          />
        </div>
        {state && <WellbeingReadings state={state} hud />}
      </div>
    </div>
    </div>
  );
};
