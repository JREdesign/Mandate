import React, { useMemo, useState } from 'react';
import { ChevronRight, Landmark, Lock, RotateCcw, Search, Trash2, Users } from 'lucide-react';
import {
  Nation,
  PlayerPoliticalRole,
  PoliticalSystemState,
  ScenarioDefinition,
} from '../game/types';
import { formatCalendarDateShort } from '../game/calendar';
import {
  CONGRESS_TOTAL_SEATS,
  getPlayableStartParties,
} from '../game/politics';
import { LOCKED_PLAYABLE_NATION_ID } from '../game/worldData';
import { NationFlag } from './NationFlag';

interface TitleOverlayProps {
  scenarios: ScenarioDefinition[];
  selectedScenarioId: string;
  selectedNationId: string;
  selectedRole: PlayerPoliticalRole;
  selectedPartyId: string;
  politicsPreview: PoliticalSystemState;
  nations: Record<string, Nation>;
  hasSavedCampaign: boolean;
  savedCampaignLabel?: string;
  onSelectScenario: (id: string) => void;
  onSelectNation: (id: string) => void;
  onSelectRole: (role: PlayerPoliticalRole) => void;
  onSelectParty: (partyId: string) => void;
  onStartGame: () => void;
  onContinueSaved: () => void;
  onDeleteSaved: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  scenarios,
  selectedScenarioId,
  selectedNationId,
  selectedRole,
  selectedPartyId,
  politicsPreview,
  nations,
  hasSavedCampaign,
  savedCampaignLabel,
  onSelectScenario,
  onSelectNation,
  onSelectRole,
  onSelectParty,
  onStartGame,
  onContinueSaved,
  onDeleteSaved,
}) => {
  const [search, setSearch] = useState('');
  const [showOtherCountries, setShowOtherCountries] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const currentScenario = scenarios.find((s) => s.id === selectedScenarioId) ?? scenarios[0];
  const selectedNation = nations[selectedNationId] ?? nations['724'];
  const playableParties = useMemo(() => getPlayableStartParties(), []);
  const selectedParty =
    politicsPreview.parties.find((p) => p.id === selectedPartyId) ??
    politicsPreview.parties[0];

  const filteredNations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all = Object.values(nations).sort((a, b) => b.gdp - a.gdp);
    if (!q) {
      return currentScenario.featuredNationIds
        .map((id) => nations[id])
        .filter((n): n is Nation => Boolean(n));
    }
    return all
      .filter(
        (n) =>
          n.name.toLowerCase().includes(q) ||
          n.region.toLowerCase().includes(q) ||
          n.bloc.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [nations, search, currentScenario]);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-center px-[clamp(2rem,4vw,4.5rem)] py-5">
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[min(860px,80vw)] bg-linear-to-r from-mandate-canvas via-mandate-canvas/97 via-[54%] to-transparent" />

      <h1 className="relative mb-3 flex w-[25rem] shrink-0 justify-center">
        <img
          src="/mandate-logo-transparent.svg"
          alt="Mandate · Power is earned"
          width={340}
          height={128}
          className="h-[clamp(6.5rem,15.5vh,9rem)] w-auto"
        />
      </h1>

      <aside aria-label="Configurar campaña" className="pointer-events-auto relative flex min-h-0 w-[25rem] flex-col">
        <div className="atlas-scroll min-h-0 space-y-2.5 overflow-y-auto px-1 pb-1">
          <section aria-label="Seleccionar escenario">
            <h2 className="text-[11px] font-semibold tracking-[0.13em] text-mandate-accent uppercase">Escenario inicial</h2>
            <div className="mt-1 grid">
              {scenarios.map((sc) => {
                const active = sc.id === selectedScenarioId;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectScenario(sc.id)}
                    className={`w-full border-l-2 px-2.5 py-1.5 text-left transition-colors ${
                      active
                        ? 'border-mandate-accent text-mandate-light'
                        : 'border-transparent text-mandate-muted hover:bg-mandate-raised/60 hover:text-mandate-text'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{sc.name}</span>
                      <span className="font-mono-num text-[11px] text-mandate-muted shrink-0">
                        {formatCalendarDateShort(sc.startDate)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section aria-label="Nación jugable" className="border-t border-mandate-border/60 pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[11px] font-semibold tracking-[0.13em] text-mandate-accent uppercase">Nación jugable</h2>
              <button
                type="button"
                aria-expanded={showOtherCountries}
                onClick={() => setShowOtherCountries((v) => !v)}
                className="text-[11px] text-mandate-muted transition-colors hover:text-mandate-light"
              >
                {showOtherCountries ? 'Ocultar catálogo' : `Ver ${Object.keys(nations).length} países`}
              </button>
            </div>

            {selectedNation && (
              <div className="mt-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <NationFlag nation={selectedNation} size="md" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-mandate-text">
                      {selectedNation.name}
                    </div>
                    <div className="text-[10px] text-[#93a9bf] truncate">
                      {selectedNation.capital} · Congreso ({CONGRESS_TOTAL_SEATS} escaños, sin Senado)
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-[11px] text-[#e8dfcf] shrink-0">
                  ${selectedNation.gdp}B
                </span>
              </div>
            )}

            {showOtherCountries && (
              <div className="mt-2 space-y-1.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#768ca3]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Consultar otros países (bloqueados por ahora)..."
                    aria-label="Buscar nación"
                    className="w-full rounded border border-[#223548] bg-mandate-panel py-1.5 pr-3 pl-8 text-xs text-[#ece6da] placeholder-[#6e8398] focus:border-mandate-accent focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-x-3">
                  {filteredNations.map((nation) => {
                    const isPlayable = nation.id === LOCKED_PLAYABLE_NATION_ID;
                    return (
                      <button
                        key={nation.id}
                        type="button"
                        disabled={!isPlayable}
                        onClick={() => {
                          if (isPlayable) onSelectNation(nation.id);
                        }}
                        className={`flex items-center justify-between gap-1.5 border-b border-mandate-border/50 py-1.5 text-left text-[11px] ${
                          isPlayable
                            ? 'text-mandate-light hover:bg-mandate-raised/60'
                            : 'cursor-not-allowed text-mandate-muted/70'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <NationFlag nation={nation} size="xs" />
                          <span className="truncate">{nation.name}</span>
                        </span>
                        {!isPlayable && <Lock className="h-3 w-3 shrink-0 text-[#55697d]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <section aria-label="Elegir posición política inicial" className="border-t border-mandate-border/60 pt-2.5">
            <h2 className="text-[11px] font-semibold tracking-[0.13em] text-mandate-accent uppercase">Posición política inicial</h2>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="role-gobierno-btn"
                aria-pressed={selectedRole === 'gobierno'}
                onClick={() => onSelectRole('gobierno')}
                className={`border-l-2 py-1 pl-2.5 text-left transition-colors ${
                  selectedRole === 'gobierno'
                    ? 'border-mandate-accent text-mandate-light'
                    : 'border-transparent text-mandate-muted hover:bg-mandate-raised/60'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Landmark className="h-3.5 w-3.5 text-mandate-accent" aria-hidden="true" />
                  <span>Partido en el poder</span>
                </div>
                <p className="mt-0.5 text-[10px] text-mandate-muted leading-snug">
                  Gobiernas con el Ejecutivo actual
                </p>
              </button>

              <button
                type="button"
                data-testid="role-oposicion-btn"
                disabled
                title="Modo independiente para jugar con el resto de partidos de la oposición (próximamente)"
                className="cursor-not-allowed py-1 text-left text-mandate-muted/70"
              >
                <div className="flex items-center justify-between gap-1.5 text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#566b80]" aria-hidden="true" />
                    <span>Oposición</span>
                  </span>
                  <Lock className="h-3 w-3 shrink-0 text-[#566b80]" aria-hidden="true" />
                </div>
                <p className="mt-0.5 text-[10px] leading-snug">
                  Próximamente
                </p>
              </button>
            </div>
          </section>

          <section aria-label="Partido en el poder" className="border-t border-mandate-border/60 pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[11px] font-semibold tracking-[0.13em] text-mandate-accent uppercase">Partido en el poder</h2>
              <span className="font-mono-num text-[11px] text-mandate-muted">
                {selectedParty ? `${selectedParty.seats} / ${CONGRESS_TOTAL_SEATS} esc.` : ''}
              </span>
            </div>

            <div className="mt-1.5 grid grid-cols-2 gap-x-3">
              {playableParties.map((party) => {
                const isSelectable = selectedRole === 'gobierno' ? party.isIncumbent : !party.isIncumbent;
                const isSelected = isSelectable && party.id === selectedPartyId;
                return (
                  <button
                    key={party.id}
                    type="button"
                    data-testid={`select-party-${party.id}`}
                    disabled={!isSelectable}
                    aria-pressed={isSelected}
                    title={
                      isSelectable
                        ? `${party.name} (partido actualmente en el poder)`
                        : `${party.name} — disponible al jugar en modo Oposición`
                    }
                    onClick={() => {
                      if (isSelectable) onSelectParty(party.id);
                    }}
                    className={`border-l-2 py-1.5 pl-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-mandate-accent text-mandate-light'
                        : isSelectable
                        ? 'border-transparent text-mandate-muted hover:bg-mandate-raised/60 hover:text-white'
                        : 'cursor-not-allowed border-transparent text-mandate-muted/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                          style={{
                            backgroundColor: party.color,
                            opacity: isSelectable ? 1 : 0.45,
                          }}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-bold tracking-wide truncate">{party.acronym}</span>
                      </div>
                      {!isSelectable && <Lock className="h-3 w-3 shrink-0 text-[#718397]" aria-hidden="true" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedParty && (
              <div className="mt-2 flex items-end justify-between gap-3 border-t border-mandate-border/60 pt-2 text-[11px]">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-mandate-text">{selectedParty.name}</div>
                  <div className="truncate text-mandate-muted" title={selectedParty.ideology}>
                    {selectedParty.leaderName} · {selectedParty.ideology}
                  </div>
                </div>
                <span className="shrink-0 text-mandate-muted">
                  Voto inicial <strong className="font-mono-num text-mandate-text">{selectedParty.pollingShare.toFixed(1)}%</strong>
                </span>
              </div>
            )}
          </section>
        </div>

        <div className="mt-3 shrink-0 space-y-1 px-1">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStartGame();
            }}
            className="flex w-full items-center justify-between gap-2 rounded-sm bg-mandate-accent px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap text-mandate-canvas transition-colors hover:bg-mandate-light"
          >
            <span>
              Iniciar con {selectedParty?.acronym ?? 'PSOE'} ({selectedNation.name})
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>

          {hasSavedCampaign && !confirmingDelete && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onContinueSaved();
                }}
                className="flex min-w-0 flex-1 items-center gap-2 py-2 text-xs font-medium whitespace-nowrap text-mandate-text transition-colors hover:text-mandate-light"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {savedCampaignLabel ? `Continuar (${savedCampaignLabel})` : 'Continuar Partida'}
                </span>
              </button>
              <button
                type="button"
                aria-label="Borrar partida en curso"
                title="Borrar partida en curso"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setConfirmingDelete(true);
                }}
                className="flex shrink-0 items-center gap-1.5 py-2 text-xs font-medium whitespace-nowrap text-mandate-muted transition-colors hover:text-[#f0b0b4]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Borrar</span>
              </button>
            </div>
          )}

          {hasSavedCampaign && confirmingDelete && (
            <div
              role="group"
              aria-label="Confirmar borrado de partida"
              className="flex items-center justify-between gap-2 border-t border-[#6e2e33] py-2"
            >
              <span className="text-xs text-[#f0c7ca] truncate">¿Borrar partida en curso?</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setConfirmingDelete(false);
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium text-mandate-muted transition-colors hover:text-mandate-text"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setConfirmingDelete(false);
                    onDeleteSaved();
                  }}
                  className="rounded bg-[#a8363c] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#c04249] transition-colors"
                >
                  Confirmar
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      <p className="relative mt-4 w-[25rem] shrink-0 px-1 text-[11px] text-mandate-muted">
        Rueda para hacer zoom · Arrastra el mapa · Intro para iniciar
      </p>
    </div>
  );
};
