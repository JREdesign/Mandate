import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GameState,
  MapCity,
  MapRegionMeta,
  PlayerPoliticalRole,
  ScheduledEvent,
  SimulatedNewsEvent,
  SimulationSpeed,
  TimeAdvanceStep,
} from './game/types';
import {
  LoadedWorldAtlas,
  loadWorldRegionsAtlas,
} from './game/regions';
import {
  canCancelAgendaEvent,
  daysBetween,
  formatCalendarDateShort,
} from './game/calendar';
import { acknowledgeVote, castPlenaryVote, holdMeeting, plenaryOpen, proposeBill, withdrawBill } from './game/legislation';
import { changeGovernmentPact, dissolveParliament } from './game/governance';
import { PactWarning, PlenarySession } from './components/ParliamentDialogs';
import {
  INCUMBENT_RULING_PARTY_ID,
} from './game/politics';
import type { GameMenuId, GameWindowTarget } from './game/navigation';
import {
  advanceFastForwardTick,
  advanceRealTimeMinutes,
  computeFastForwardTarget,
  formatClockTime,
} from './game/simulation';
import {
  createInitialGameState,
  LOCKED_PLAYABLE_NATION_ID,
  SCENARIOS,
} from './game/worldData';
import { clearCampaign, loadCampaign, saveCampaign } from './utils/storage';
import { soundEngine } from './utils/sound';
import { MapFocusTarget, WorldMap, WorldMapHandle } from './components/WorldMap';
import { TitleOverlay } from './components/TitleOverlay';
import { TopHudBar } from './components/TopHudBar';
import type { NewScheduledEventInput } from './components/CalendarAgendaPanel';
import { MinistryDock } from './components/MinistryDock';
import { LeaderBadgeCard } from './components/LeaderBadgeCard';
import { RegionDetails } from './components/RegionDetails';

const StateFloatingWindow = lazy(async () => ({
  default: (await import('./components/MinistryFloatingWindow')).StateFloatingWindow,
}));
const MinistryPortfolioWindow = lazy(async () => ({
  default: (await import('./components/MinistryPortfolioWindow')).MinistryPortfolioWindow,
}));
const ReferenceWindow = lazy(async () => ({
  default: (await import('./components/ReferenceWindow')).ReferenceWindow,
}));
const PoliticalAudience = lazy(async () => ({
  default: (await import('./components/PoliticalAudience')).PoliticalAudience,
}));
const CalendarAgendaPanel = lazy(async () => ({
  default: (await import('./components/CalendarAgendaPanel')).CalendarAgendaPanel,
}));
const NewsChroniclePanel = lazy(async () => ({
  default: (await import('./components/NewsChroniclePanel')).NewsChroniclePanel,
}));

function getAutostartFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

interface ActiveFastForward {
  targetDate: string;
  step: TimeAdvanceStep;
}

const SPEED_CONFIG: Record<Exclude<SimulationSpeed, 0>, { intervalMs: number; deltaMinutes: number }> = {
  1: { intervalMs: 250, deltaMinutes: 15 },  // ~24s per in-game day (visibly ticks 08:00 -> 08:15 -> 08:30)
  2: { intervalMs: 200, deltaMinutes: 60 },  // ~4.8s per in-game day
  3: { intervalMs: 150, deltaMinutes: 240 }, // ~0.9s per in-game day
};

export default function App() {
  const mapRef = useRef<WorldMapHandle>(null);
  const initialAutostart = useMemo(() => getAutostartFromUrl(), []);

  const [savedCampaign, setSavedCampaign] = useState<GameState | null>(() => loadCampaign());
  const [gameState, setGameState] = useState<GameState>(() => {
    if (initialAutostart) {
      return createInitialGameState('multipolar-2026', LOCKED_PLAYABLE_NATION_ID, 'playing');
    }
    return createInitialGameState('multipolar-2026', LOCKED_PLAYABLE_NATION_ID, 'title');
  });

  const [atlas, setAtlas] = useState<LoadedWorldAtlas | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const [mapZoom, setMapZoom] = useState(1.18);
  const [showRegionBorders, setShowRegionBorders] = useState(true);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [audienceId, setAudienceId] = useState<string | null>(null);
  const [breakPartyId, setBreakPartyId] = useState<string | null>(null);
  const breakParty = gameState.politics.parties.find(p => p.id === breakPartyId && gameState.politics.coalitionPartyIds.includes(p.id));
  const audience = audienceId ? gameState.civic.contacts.find(c => c.id === audienceId) : null;

  // Geopolitical Simulator-style continuous real-time clock & animated D/S/M fast-forward state
  const [simSpeed, setSimSpeed] = useState<SimulationSpeed>(() => (initialAutostart ? 1 : 0));
  const [fastForward, setFastForward] = useState<ActiveFastForward | null>(null);
  const [latestBreakingEvent, setLatestBreakingEvent] = useState<SimulatedNewsEvent | null>(null);

  const [activeMenu, setActiveMenu] = useState<GameMenuId | null>(null);
  const [openWindow, setOpenWindow] = useState<GameWindowTarget | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadWorldRegionsAtlas()
      .then((loaded) => {
        if (!cancelled) setAtlas(loaded);
      })
      .catch((err) => {
        console.error('Error loading regional atlas:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const player = gameState.nations[LOCKED_PLAYABLE_NATION_ID] ?? gameState.nations[gameState.playerNationId];
  const selectedTerritory = selectedRegionId ? atlas?.regionsById[selectedRegionId] : undefined;

  const pendingAgendaCount = useMemo(
    () =>
      gameState.agenda.filter(
        (ev) => ev.status === 'pending' && daysBetween(gameState.currentDate, ev.date) >= 0
      ).length,
    [gameState.agenda, gameState.currentDate]
  );

  // Mirror game state to body dataset for state-machine hygiene and testing
  useEffect(() => {
    document.body.dataset.state = gameState.phase;
    document.body.dataset.date = gameState.currentDate;
    document.body.dataset.clock = formatClockTime(gameState.minutesOfDay);
    document.body.dataset.speed = fastForward ? `ff-${fastForward.step}` : String(simSpeed);
  }, [gameState.phase, gameState.currentDate, gameState.minutesOfDay, simSpeed, fastForward]);

  // Persist active campaign cleanly on meaningful day/agenda/political changes (never on intraday minute ticks)
  const persistSignature = `${gameState.phase}|${gameState.currentDate}|${gameState.dayCount}|${gameState.agenda.length}|${gameState.politics.legislatureNumber}|${gameState.politics.coalitionPartyIds.join(',')}|${gameState.politics.calledElectionDate ?? ''}|${gameState.politics.pendingInvestiture}`;
  const latestGameStateRef = useRef(gameState);
  latestGameStateRef.current = gameState;

  useEffect(() => {
    if (latestGameStateRef.current.phase === 'playing') {
      saveCampaign(latestGameStateRef.current);
      setSavedCampaign(latestGameStateRef.current);
    }
  }, [persistSignature, gameState.civic]);

  // Surface newest simulated news event cleanly as a live breaking-news strip
  const prevTopNewsIdRef = useRef<string | null>(gameState.newsFeed[0]?.id ?? null);
  useEffect(() => {
    const newest = gameState.newsFeed[0];
    if (
      gameState.phase === 'playing' &&
      newest &&
      newest.id !== prevTopNewsIdRef.current &&
      !newest.id.startsWith('news-init-')
    ) {
      setLatestBreakingEvent(newest);
    }
    prevTopNewsIdRef.current = newest?.id ?? null;
  }, [gameState.phase, gameState.newsFeed]);

  // Auto-open Government investiture view & pause clock when a General Election completes
  const prevPendingInvestitureRef = useRef(gameState.politics.pendingInvestiture);
  useEffect(() => {
    const isNowPending = gameState.politics.pendingInvestiture;
    if (
      gameState.phase === 'playing' &&
      isNowPending &&
      !prevPendingInvestitureRef.current
    ) {
      setFastForward(null);
      setSimSpeed(0);
      setCalendarOpen(false);
      setNewsOpen(false);
      setActiveMenu(null);
      setOpenWindow({ menu: 'estado', id: 'gobierno' });
    }
    prevPendingInvestitureRef.current = isNowPending;
  }, [gameState.phase, gameState.politics.pendingInvestiture]);

  // Continuous Real-Time Clock & Animated Fast-Forward Loop
  const inPlenary = plenaryOpen(gameState);
  const simPausedByModal =
    gameState.phase !== 'playing' || gameState.politics.pendingInvestiture || !!audience || !!breakParty || inPlenary;

  useEffect(() => {
    if (simPausedByModal) return;

    // Mode A: Animated D / S / M fast-forward simulation (never instant teleport)
    if (fastForward) {
      const intervalMs = fastForward.step === 'day' ? 70 : 100;
      const timer = window.setInterval(() => {
        const current = latestGameStateRef.current;
        if (current.phase !== 'playing' || current.politics.pendingInvestiture) {
          setFastForward(null);
          return;
        }
        const tick = advanceFastForwardTick(current, fastForward.targetDate, fastForward.step);
        latestGameStateRef.current = tick.nextState;
        setGameState(tick.nextState);

        if (tick.shouldPause) {
          soundEngine.playAlert();
          setFastForward(null);
          setSimSpeed(0);
        } else if (tick.reachedTarget) {
          soundEngine.playTurnResolved();
          setFastForward(null);
        }
      }, intervalMs);

      return () => window.clearInterval(timer);
    }

    // Mode B: Continuous real-time progression (1x / 2x / 3x)
    if (simSpeed === 0) return;

    const cfg = SPEED_CONFIG[simSpeed];
    const timer = window.setInterval(() => {
      const current = latestGameStateRef.current;
      if (current.phase !== 'playing' || current.politics.pendingInvestiture) return;
      const res = advanceRealTimeMinutes(current, cfg.deltaMinutes);
      latestGameStateRef.current = res.nextState;
      setGameState(res.nextState);
      if (res.shouldPause) {
        soundEngine.playAlert();
        setSimSpeed(0);
      }
    }, cfg.intervalMs);

    return () => window.clearInterval(timer);
  }, [simPausedByModal, fastForward, simSpeed]);

  const handleStartGame = useCallback(() => {
    soundEngine.playTurnResolved();
    setGameState((prev) =>
      createInitialGameState(
        prev.scenarioId,
        LOCKED_PLAYABLE_NATION_ID,
        'playing',
        INCUMBENT_RULING_PARTY_ID,
        'gobierno'
      )
    );
    setSelectedRegionId(null);
    setSelectedCityId(null);
    setFocusTarget(null);
    setCalendarOpen(false);
    setNewsOpen(false);
    setLatestBreakingEvent(null);
    setFastForward(null);
    setSimSpeed(1);
    setActiveMenu(null);
    setOpenWindow(null);
  }, []);

  const handleContinueSaved = useCallback(() => {
    if (!savedCampaign) return;
    soundEngine.playSelect();
    setGameState({ ...savedCampaign, phase: 'playing' });
    setSelectedRegionId(null);
    setSelectedCityId(null);
    setFocusTarget(null);
    setCalendarOpen(false);
    setNewsOpen(false);
    setLatestBreakingEvent(null);
    setFastForward(null);
    setSimSpeed(plenaryOpen(savedCampaign) || savedCampaign.politics.pendingInvestiture ? 0 : 1);
    setActiveMenu(null);
    setOpenWindow(null);
  }, [savedCampaign]);

  const handleDeleteSaved = useCallback(() => {
    soundEngine.playSelect();
    clearCampaign();
    setSavedCampaign(null);
  }, []);

  const handleBackToTitle = useCallback(() => {
    soundEngine.playSelect();
    setFastForward(null);
    setSimSpeed(0);
    setGameState((prev) => ({ ...prev, phase: 'title' }));
    setSelectedRegionId(null);
    setSelectedCityId(null);
    setFocusTarget(null);
    setCalendarOpen(false);
    setNewsOpen(false);
    setActiveMenu(null);
    setOpenWindow(null);
  }, []);

  const handleSetSimSpeed = useCallback((speed: SimulationSpeed) => {
    soundEngine.playSelect();
    setFastForward(null);
    setSimSpeed(speed);
  }, []);

  const handleStartFastForward = useCallback((step: TimeAdvanceStep) => {
    if (latestGameStateRef.current.politics.pendingInvestiture) return;
    soundEngine.playSelect();
    const targetDate = computeFastForwardTarget(latestGameStateRef.current.currentDate, step);
    setFastForward({ targetDate, step });
  }, []);

  const handleCancelFastForward = useCallback(() => {
    soundEngine.playSelect();
    setFastForward(null);
    setSimSpeed(0);
  }, []);

  const handleToggleNews = useCallback(() => {
    soundEngine.playSelect();
    setNewsOpen((wasOpen) => {
      const willOpen = !wasOpen;
      if (willOpen) {
        setCalendarOpen(false);
        setActiveMenu(null);
        setOpenWindow(null);
        setLatestBreakingEvent(null);
        setGameState((prev) =>
          prev.unreadNewsCount > 0 ? { ...prev, unreadNewsCount: 0 } : prev
        );
      }
      return willOpen;
    });
  }, []);

  const handleSelectMenu = useCallback((menu: GameMenuId | null) => {
    soundEngine.playSelect();
    setActiveMenu(menu);
    setOpenWindow(null);
  }, []);

  const handleSelectWindow = useCallback((target: GameWindowTarget) => {
    soundEngine.playSelect();
    setActiveMenu(null);
    setOpenWindow(target);
    setCalendarOpen(false);
    setNewsOpen(false);
  }, []);

  const handleProposeBill = (lawId: string, value?: number) => {
    soundEngine.playOrderAdd();
    setGameState(prev => proposeBill(prev, lawId, value));
  };

  const handleWithdrawBill = (billId: string) => {
    soundEngine.playSelect();
    setGameState(prev => withdrawBill(prev, billId));
  };

  const handleMeet = (id: string) => {
    soundEngine.playSelect();
    setAudienceId(id);
  };

  const handleAdvanceToVote = (billId: string) => {
    const bill = latestGameStateRef.current.civic.bills.find(b => b.id === billId);
    if (!bill) return;
    soundEngine.playSelect();
    setFastForward({ targetDate: bill.voteDate, step: 'week' });
  };

  const handleToggleCoalitionPartner = useCallback((partyId: string) => {
    soundEngine.playSelect();
    if (latestGameStateRef.current.politics.coalitionPartyIds.includes(partyId)) {
      setBreakPartyId(partyId);
      return;
    }
    setGameState(prev => changeGovernmentPact(prev, partyId));
  }, []);

  const handleCallSnapElections = useCallback(() => {
    soundEngine.playAlert();
    setGameState(prev => dissolveParliament(prev));
  }, []);

  const handleConfirmInvestiture = useCallback(() => {
    soundEngine.playTurnResolved();
    setGameState((prev) => ({
      ...prev,
      politics: {
        ...prev.politics,
        pendingInvestiture: false,
      },
    }));
    setSimSpeed(1);
  }, []);

  const handleScheduleEvent = useCallback((input: NewScheduledEventInput) => {
    soundEngine.playOrderAdd();
    const newEvent: ScheduledEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: input.date,
      title: input.title,
      kind: input.kind,
      notes: input.notes,
      pauseOnReach: input.pauseOnReach,
      status: 'pending',
    };
    setGameState((prev) => ({
      ...prev,
      agenda: [...prev.agenda, newEvent].sort((a, b) => a.date.localeCompare(b.date)),
    }));
  }, []);

  const handleRemoveEvent = useCallback((eventId: string) => {
    soundEngine.playSelect();
    setGameState((prev) => {
      const removed = prev.agenda.find((ev) => ev.id === eventId);
      if (!removed || !canCancelAgendaEvent(removed)) return prev;
      if (removed?.kind === 'votacion_ley' && prev.civic.bills.some(b => b.id === removed.linkedEntityId)) {
        return withdrawBill(prev, removed.linkedEntityId);
      }
      const clearCalledElection =
        removed?.kind === 'elecciones' && removed.date === prev.politics.calledElectionDate;
      return {
        ...prev,
        politics: clearCalledElection
          ? { ...prev.politics, calledElectionDate: null }
          : prev.politics,
        agenda: prev.agenda.filter((ev) => ev.id !== eventId),
        dueEventsToday: prev.dueEventsToday.filter((ev) => ev.id !== eventId),
      };
    });
  }, []);

  const handleDismissDueEvents = useCallback(() => {
    setGameState((prev) => ({
      ...prev,
      dueEventsToday: [],
      stoppedEarlyForEvent: false,
    }));
  }, []);

  // Keyboard shortcuts: Enter/Space on Title; Space pause/resume, 1/2/3 speeds, D/S/M fast-forward, C calendar, N news, Escape dismiss
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping) return;
      if ((e.key === ' ' || e.key === 'Enter') && target?.closest('button, summary, a')) return;

      if (gameState.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStartGame();
        return;
      }

      if (gameState.phase === 'playing') {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (openWindow) {
            setOpenWindow(null);
          } else if (activeMenu) {
            setActiveMenu(null);
          } else if (calendarOpen) {
            setCalendarOpen(false);
          } else if (newsOpen) {
            setNewsOpen(false);
          } else if (selectedCityId) {
            setSelectedCityId(null);
            setSelectedRegionId(null);
          } else if (selectedRegionId) {
            setSelectedRegionId(null);
          } else {
            handleBackToTitle();
          }
          return;
        }
        if (e.key === ' ') {
          e.preventDefault();
          if (fastForward) {
            handleCancelFastForward();
          } else {
            handleSetSimSpeed(simSpeed === 0 ? 1 : 0);
          }
        } else if (e.key === '1') {
          e.preventDefault();
          handleSetSimSpeed(1);
        } else if (e.key === '2') {
          e.preventDefault();
          handleSetSimSpeed(2);
        } else if (e.key === '3') {
          e.preventDefault();
          handleSetSimSpeed(3);
        } else if (e.key.toLowerCase() === 'd') {
          e.preventDefault();
          handleStartFastForward('day');
        } else if (e.key.toLowerCase() === 's') {
          e.preventDefault();
          handleStartFastForward('week');
        } else if (e.key.toLowerCase() === 'm') {
          e.preventDefault();
          handleStartFastForward('month');
        } else if (e.key.toLowerCase() === 'c') {
          e.preventDefault();
          setActiveMenu(null);
          setOpenWindow(null);
          setNewsOpen(false);
          setCalendarOpen((open) => !open);
        } else if (e.key.toLowerCase() === 'n') {
          e.preventDefault();
          handleToggleNews();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState.phase,
    openWindow,
    calendarOpen,
    newsOpen,
    selectedCityId,
    selectedRegionId,
    activeMenu,
    fastForward,
    simSpeed,
    handleStartGame,
    handleBackToTitle,
    handleSetSimSpeed,
    handleStartFastForward,
    handleCancelFastForward,
    handleToggleNews,
  ]);

  const handleSelectScenario = (scenarioId: string) => {
    soundEngine.playSelect();
    setGameState((prev) =>
      createInitialGameState(
        scenarioId,
        LOCKED_PLAYABLE_NATION_ID,
        'title',
        INCUMBENT_RULING_PARTY_ID,
        'gobierno'
      )
    );
  };

  const handleSelectParty = (partyId: string) => {
    if (partyId !== INCUMBENT_RULING_PARTY_ID) return;
    soundEngine.playSelect();
    setGameState((prev) =>
      createInitialGameState(
        prev.scenarioId,
        LOCKED_PLAYABLE_NATION_ID,
        'title',
        INCUMBENT_RULING_PARTY_ID,
        'gobierno'
      )
    );
  };

  const handleSelectRole = (role: PlayerPoliticalRole) => {
    if (role !== 'gobierno') return;
    soundEngine.playSelect();
    setGameState((prev) =>
      createInitialGameState(
        prev.scenarioId,
        LOCKED_PLAYABLE_NATION_ID,
        'title',
        INCUMBENT_RULING_PARTY_ID,
        role
      )
    );
  };

  const handleSelectRegionOnMap = useCallback(
    (region: MapRegionMeta | null) => {
      if (gameState.phase === 'title') {
        return;
      }
      setSelectedCityId(null);
      setSelectedRegionId(prev => prev === region?.id ? null : region?.id ?? null);
    },
    [gameState.phase]
  );

  const handleSelectCityOnMap = useCallback((city: MapCity | null) => {
    setSelectedCityId(city?.id ?? null);
    setSelectedRegionId(city?.regionId ?? null);
    if (city) {
      soundEngine.playSelect();
    }
  }, []);

  const handleShowRegion = (region: MapRegionMeta) => {
    mapRef.current?.jumpToRegion(region);
    setSelectedRegionId(region.id);
    setOpenWindow(null);
  };

  const handleShowCity = (city: MapCity) => {
    mapRef.current?.jumpToCity(city);
    setOpenWindow(null);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-mandate-canvas text-mandate-text">
      <main className="relative h-full w-full overflow-hidden">
        <WorldMap
          ref={mapRef}
          atlas={atlas}
          nations={gameState.nations}
          regionControllers={gameState.regionControllers ?? {}}
          playerNationId={gameState.playerNationId}
          selectedNationId={gameState.phase === 'title' ? gameState.playerNationId : null}
          selectedRegionId={gameState.phase === 'title' ? null : selectedRegionId}
          selectedCityId={selectedCityId}
          focusTarget={focusTarget}
          showRegionBorders={showRegionBorders}
          isTitleMode={gameState.phase === 'title'}
          onZoomChange={setMapZoom}
          onSelectRegion={handleSelectRegionOnMap}
          onSelectCity={handleSelectCityOnMap}
        />

        {gameState.phase === 'playing' && atlas && selectedTerritory && !selectedCityId &&
          !openWindow && !calendarOpen && !newsOpen && !inPlenary && (
            <RegionDetails
              region={selectedTerritory}
              atlas={atlas}
              state={gameState}
              onClose={() => setSelectedRegionId(null)}
            />
        )}

        {/* Unified Full-Width Top Bar: Nation + Stats + Map Controls + Real-Time Clock/Speed/Steps + News */}
        {gameState.phase === 'playing' && player && (
          <TopHudBar
            player={player}
            atlas={atlas}
            nations={gameState.nations}
            regionControllers={gameState.regionControllers ?? {}}
            zoom={mapZoom}
            showRegionBorders={showRegionBorders}
            currentDate={gameState.currentDate}
            minutesOfDay={gameState.minutesOfDay}
            dayCount={gameState.dayCount}
            simSpeed={simSpeed}
            activeFastForwardStep={fastForward?.step ?? null}
            pendingAgendaCount={pendingAgendaCount}
            calendarOpen={calendarOpen}
            newsOpen={newsOpen}
            unreadNewsCount={gameState.unreadNewsCount}
            newsFeed={gameState.newsFeed}
            latestBreakingEvent={inPlenary ? null : latestBreakingEvent}
            dueEventsToday={inPlenary ? [] : gameState.dueEventsToday}
            stoppedEarlyForEvent={gameState.stoppedEarlyForEvent}
            onBackToTitle={handleBackToTitle}
            onToggleRegionBorders={() => setShowRegionBorders((v) => !v)}
            onZoomIn={() => mapRef.current?.zoomIn()}
            onZoomOut={() => mapRef.current?.zoomOut()}
            onResetCamera={() => mapRef.current?.resetCamera()}
            onJumpToRegion={handleShowRegion}
            onJumpToCity={handleShowCity}
            onToggleCalendar={() => {
              setActiveMenu(null);
              setOpenWindow(null);
              setNewsOpen(false);
              setCalendarOpen((v) => !v);
            }}
            onToggleNews={handleToggleNews}
            onSetSimSpeed={handleSetSimSpeed}
            onStartFastForward={handleStartFastForward}
            onCancelFastForward={handleCancelFastForward}
            onDismissBreakingEvent={() => setLatestBreakingEvent(null)}
            onDismissDueEvents={handleDismissDueEvents}
            onOpenCalendarToToday={() => {
              setActiveMenu(null);
              setOpenWindow(null);
              setNewsOpen(false);
              setCalendarOpen(true);
              handleDismissDueEvents();
            }}
          />
        )}

        <Suspense fallback={<span role="status" className="sr-only">Abriendo panel…</span>}>
        {gameState.phase === 'playing' && calendarOpen && (
          <CalendarAgendaPanel
            currentDate={gameState.currentDate}
            agenda={gameState.agenda}
            onScheduleEvent={handleScheduleEvent}
            onRemoveEvent={handleRemoveEvent}
            onOpenLegislation={() => handleSelectWindow({ menu: 'estado', id: 'legislacion' })}
            onClose={() => setCalendarOpen(false)}
          />
        )}

        {gameState.phase === 'playing' && newsOpen && (
          <NewsChroniclePanel
            events={gameState.newsFeed}
            nations={gameState.nations}
            onClose={() => setNewsOpen(false)}
          />
        )}
        </Suspense>

        <Suspense fallback={<span role="status" className="sr-only">Abriendo sección…</span>}>
          {gameState.phase === 'playing' && openWindow?.menu === 'ministerios' && (
            <MinistryPortfolioWindow
              key={openWindow.id}
              ministryId={openWindow.id}
              state={gameState}
              onPropose={handleProposeBill}
              onWithdraw={handleWithdrawBill}
              onMeet={handleMeet}
              onAdvance={handleAdvanceToVote}
              onClose={() => setOpenWindow(null)}
            />
          )}
          {gameState.phase === 'playing' && openWindow?.menu === 'estado' && player && (
            <StateFloatingWindow
              sectionId={openWindow.id}
              state={gameState}
              onWithdraw={handleWithdrawBill}
              onMeet={handleMeet}
              onAdvanceToVote={handleAdvanceToVote}
              onScheduleEvent={handleScheduleEvent}
              onRemoveEvent={handleRemoveEvent}
              onToggleCoalitionPartner={handleToggleCoalitionPartner}
              onCallSnapElections={handleCallSnapElections}
              onConfirmInvestiture={handleConfirmInvestiture}
              onOpenCalendar={() => {
                setNewsOpen(false);
                setCalendarOpen(true);
              }}
              onClose={() => setOpenWindow(null)}
            />
          )}
          {gameState.phase === 'playing' && openWindow && openWindow.menu !== 'estado' && openWindow.menu !== 'ministerios' && (
            <ReferenceWindow
              key={`${openWindow.menu}-${openWindow.id}`}
              target={openWindow}
              state={gameState}
              atlas={atlas}
              onMeet={handleMeet}
              onShowRegion={handleShowRegion}
              onShowCity={handleShowCity}
              onClose={() => setOpenWindow(null)}
            />
          )}
        </Suspense>

        {gameState.phase === 'playing' && audience && <Suspense fallback={null}><PoliticalAudience key={audience.id} state={gameState} contact={audience}
          onAction={(action, subject) => { soundEngine.playSelect(); setGameState(prev => holdMeeting(prev, audience.id, action, subject)); }}
          onClose={() => setAudienceId(null)} /></Suspense>}

        {gameState.phase === 'playing' && breakParty && <PactWarning state={gameState} party={breakParty}
          onCancel={() => setBreakPartyId(null)} onConfirm={() => {
            setGameState(prev => prev.politics.coalitionPartyIds.includes(breakParty.id) ? changeGovernmentPact(prev, breakParty.id) : prev);
            setBreakPartyId(null);
          }} />}
        {gameState.phase === 'playing' && inPlenary && <PlenarySession state={gameState}
          cast={id => setGameState(prev => castPlenaryVote(prev, id))}
          acknowledge={id => setGameState(prev => acknowledgeVote(prev, id))} />}

        {gameState.phase === 'playing' && (
          <div className="game-bottom-bar pointer-events-none fixed inset-x-0 bottom-0 z-20 grid items-end gap-x-6 gap-y-2 bg-linear-to-t from-mandate-canvas via-mandate-canvas/95 to-transparent px-3 pt-5 pb-3.5 sm:px-5">
            {player && <LeaderBadgeCard
              leader={gameState.leader}
              nation={player}
              state={gameState}
              onOpenGovernment={() => handleSelectWindow({ menu: 'estado', id: 'presidencia' })}
            />}
            <MinistryDock
              activeMenu={activeMenu}
              openWindow={openWindow}
              onSelectMenu={handleSelectMenu}
              onSelectWindow={handleSelectWindow}
            />
          </div>
        )}
      </main>

      {/* Title Screen Overlay over Live World Map */}
      {gameState.phase === 'title' && (
        <TitleOverlay
          scenarios={SCENARIOS}
          selectedScenarioId={gameState.scenarioId}
          selectedNationId={gameState.playerNationId}
          selectedRole={gameState.politics.playerRole}
          selectedPartyId={gameState.politics.playerPartyId}
          politicsPreview={gameState.politics}
          nations={gameState.nations}
          hasSavedCampaign={Boolean(savedCampaign)}
          savedCampaignLabel={
            savedCampaign
              ? `${savedCampaign.leader.partyAcronym ?? 'España'} · ${formatCalendarDateShort(savedCampaign.currentDate)}`
              : undefined
          }
          onSelectScenario={handleSelectScenario}
          onSelectNation={(id) => {
            if (id !== LOCKED_PLAYABLE_NATION_ID) return;
            soundEngine.playSelect();
            setGameState((prev) =>
              createInitialGameState(
                prev.scenarioId,
                LOCKED_PLAYABLE_NATION_ID,
                'title',
                INCUMBENT_RULING_PARTY_ID,
                'gobierno'
              )
            );
          }}
          onSelectRole={handleSelectRole}
          onSelectParty={handleSelectParty}
          onStartGame={handleStartGame}
          onContinueSaved={handleContinueSaved}
          onDeleteSaved={handleDeleteSaved}
        />
      )}
    </div>
  );
}
