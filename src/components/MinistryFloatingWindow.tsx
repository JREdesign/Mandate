import React, { useId, useMemo } from 'react';
import { CalendarDays, X } from 'lucide-react';
import type { AppointmentTarget, GameState, NewsReference } from '../game/types';
import { getStateSection, STATE_TITLE, type StateSectionId } from '../game/ministries';
import { getGovernmentMajorityStatus } from '../game/politics';
import { formatCalendarDateShort } from '../game/calendar';
import { NationFlag } from './NationFlag';
import { renderGameSectionIcon } from './MinistryDock';
import { PoliticsWorkspace } from './PoliticsWorkspace';
import { CivicWorkspace } from './CivicWorkspace';
import { useDraggableWindow } from './useDraggableWindow';
import { ConstitutionWorkspace } from './ConstitutionWorkspace';
import type { ReformDraft } from '../game/constitution/model';
import type { ArticleId } from '../game/constitution/catalog';
import { currentGovernment } from '../game/constitution/rules';

interface StateFloatingWindowProps {
  sectionId: StateSectionId;
  focusPartyId?: string;
  state: GameState;
  onWithdraw: (billId: string) => void;
  onMeet: (contactId: string) => void;
  onAdvanceToVote: (billId: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
  onToggleCoalitionPartner: (partyId: string) => void;
  onCallSnapElections: () => void;
  onSubmitReform: (draft: ReformDraft) => boolean;
  onInterimState: (id: string) => void;
  onInterimGovernment: (id: string) => void;
  onOpenConstitution: (id?: ArticleId) => void;
  onReference: (reference: NewsReference) => void;
  onOpenCalendar: () => void;
  onClose: () => void;
}

export const StateFloatingWindow: React.FC<StateFloatingWindowProps> = ({
  sectionId,
  focusPartyId,
  state,
  onWithdraw,
  onMeet,
  onAdvanceToVote,
  onPickCandidate,
  onToggleCoalitionPartner,
  onCallSnapElections,
  onSubmitReform,
  onInterimState,
  onInterimGovernment,
  onOpenConstitution,
  onReference,
  onOpenCalendar,
  onClose,
}) => {
  const { politics } = state;
  const holder = currentGovernment(state);
  const player = state.nations[state.playerNationId];
  const section = getStateSection(sectionId);
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const headingId = useId();
  const civicView = sectionId === 'legislacion' || sectionId === 'presidencia' ? sectionId : null;
  const metrics = useMemo(() => {
    const majority = getGovernmentMajorityStatus(politics);
    const nextDate = politics.calledElectionDate ?? politics.nextScheduledElectionDate;
    return [
      { label: 'Legislatura', value: `${politics.legislatureNumber}ª (Unicameral)` },
      { label: 'Partido en poder', value: holder ? politics.parties.find(party => party.id === politics.rulingPartyId)?.acronym ?? 'Sin afiliación' : 'Jefatura vacante' },
      { label: 'Bloque Gobierno', value: `${majority.coalitionSeats} / ${politics.totalSeats}` },
      { label: 'Próximas elecciones', value: nextDate ? formatCalendarDateShort(nextDate) : 'Sin convocatoria' },
    ];
  }, [politics, holder]);

  return (
    <div
      data-map-ui="true"
      className="ministry-window-layer pointer-events-none fixed inset-x-0 top-[var(--hud-bar-height)] z-30 flex items-center justify-center px-3 py-3 sm:px-6"
    >
      <section
        ref={windowRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={headingId}
        data-testid="ministry-floating-window"
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="pointer-events-auto flex h-[640px] max-h-full w-full max-w-[1000px] flex-col overflow-hidden border-t border-mandate-accent/70 bg-mandate-panel shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
      >
        {/* Top Window Header Bar */}
        <header {...dragHandle} className="flex items-center justify-between gap-4 border-b border-mandate-border/70 px-5 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="shrink-0 text-mandate-light">
              {renderGameSectionIcon({ menu: 'estado', id: sectionId }, 'size-5')}
            </span>
            <div className="min-w-0">
              <h2 id={headingId} className="font-display truncate text-base font-semibold tracking-wide text-mandate-text">
                {section.label}
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] text-[#95acc2]">
                <span className="truncate">{STATE_TITLE}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{player.name}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden items-center gap-2.5 text-xs text-mandate-muted sm:flex">
              <NationFlag nation={player} size="xs" />
              <span className="font-mono-num text-[#f0e8d8]">
                PIB {Math.round(player.gdp).toLocaleString('es-ES')} mil M USD
              </span>
              <span className="text-[#3b5670]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-num">
                Estab. {player.stability}%
              </span>
            </div>

            <button
              type="button"
              data-testid="close-ministry-window"
              aria-label="Cerrar sección de Estado"
              onClick={onClose}
              className="map-control grid h-8 w-8 place-items-center"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Two-Column Body (Geopolitical Simulator Centered Window Layout) */}
        <div className="flex min-h-0 flex-1">
          {/* Left Column: Ministerial Summary, Live Indicators & Calendar Booking */}
          {!civicView && sectionId !== 'constitucion' && <aside className="atlas-scroll hidden w-[285px] shrink-0 flex-col justify-between gap-4 overflow-y-auto border-r border-mandate-border/60 p-4 md:flex">
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-mandate-accent">{STATE_TITLE}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#b2c4d6]">
                  Jefatura del Gobierno, composición parlamentaria, partidos políticos y agenda oficial.
                </p>
              </div>

              {/* Real Nation Baseline Metrics */}
              <div className="border-t border-mandate-hover/80 pt-3">
                <h4 className="text-[11px] font-semibold text-[#94acc2]">
                  Indicadores de {player.name}
                </h4>
                <dl className="mt-2 space-y-2">
                  {metrics.map((m) => (
                    <div
                      key={m.label}
                      className="flex items-baseline justify-between gap-2 text-xs"
                    >
                      <dt className="text-mandate-muted truncate">{m.label}</dt>
                      <dd className="font-mono-num font-semibold text-mandate-text shrink-0">
                        {m.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

          </aside>}

          <div
            key={sectionId}
            className="atlas-scroll min-w-0 flex-1 overflow-y-auto p-5"
          >
            {civicView ? (
              <CivicWorkspace
                focusId={focusPartyId}
                view={civicView}
                state={state}
                onWithdraw={onWithdraw}
                onMeet={onMeet}
                onPickCandidate={onPickCandidate}
                onAdvance={onAdvanceToVote}
                onReference={onReference}
              />
            ) : (sectionId === 'gobierno' ||
              sectionId === 'parlamento' ||
              sectionId === 'partidos' ||
              sectionId === 'elecciones') ? (
              <PoliticsWorkspace
                subFunctionId={sectionId}
                focusPartyId={focusPartyId}
                state={state}
                onToggleCoalitionPartner={onToggleCoalitionPartner}
                onCallSnapElections={onCallSnapElections}
                onOpenConstitution={onOpenConstitution}
                onMeet={onMeet}
                onAdvance={onAdvanceToVote}
                onWithdraw={onWithdraw}
              />
            ) : sectionId === 'constitucion' ? (
              <ConstitutionWorkspace state={state} focusId={focusPartyId} onSubmit={onSubmitReform} onMeet={onMeet}
                onAdvance={onAdvanceToVote} onWithdraw={onWithdraw} onInterimState={onInterimState} onInterimGovernment={onInterimGovernment} />
            ) : (
              <button type="button" className="civic-link" onClick={onOpenCalendar}><CalendarDays size={16} /> Abrir agenda semanal</button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

