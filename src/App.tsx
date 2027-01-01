import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  GameState,
  AppointmentTarget,
  MapCity,
  MapRegionMeta,
  MeetingVisibility,
  NewsReference,
  ScheduledEvent,
  SimulationSpeed,
  TimeAdvanceStep,
} from './game/types';
import {
  LoadedWorldAtlas,
  computeIdealZoomForRegion,
  getRegionControllerId,
  loadWorldRegionsAtlas,
  REGION_DETAIL_ZOOM,
  resolveMapTerritory,
} from './game/regions';
import {
  canCancelAgendaEvent,
  daysBetween,
  formatCalendarDateShort,
} from './game/calendar';
import {
  clearAgendaNoteReminder,
  createAgendaNote,
  deleteAgendaNote,
  moveAgendaNoteToNextWeek,
  postponeAgendaNoteReminder,
  toggleAgendaNoteDone,
  updateAgendaNote,
} from './game/agendaNotes';
import { acknowledgeVote, castPlenaryVote, holdMeeting, plenaryOpen, proposeBill, proposeConstitutionalReform, withdrawParliamentaryMatter } from './game/legislation';
import { confirmFinanceMeeting } from './game/meetings';
import { commitmentDestination, type CommitmentDestination } from './game/commitmentActions';
import { CommitmentNavigation, CommitmentPayment } from './components/commitmentNavigation';
import { payNegotiatedCommitment } from './game/commitments';
import { LegislativeDrafts, type LegislativeDraftCache } from './components/legislativeDrafts';
import { parliamentaryMatters } from './game/parliament';
import type { ReformDraft } from './game/constitution/model';
import { appointInterimStateHolder, confirmInterimGovernment } from './game/constitution/transitions';
import { changeGovernmentPact, dissolveParliament } from './game/governance';
import { acceptCounterOffer, acceptMessageInvitation, activeAppointment, appointmentAvailableOn, beginAppointment, cancelAppointment, canRequestAppointmentWith, counterOfferUnavailable, finishAppointment, firstMeetingSlot, nextAppointment, requestAppointment } from './game/appointments';
import type { TradeIntent } from './game/exchange/types';
import { foreignExecutive } from './game/foreignLeaders';
import { meetingDuration, meetingTurns } from './game/meetingSession';
import { archivedJudicialCase } from './game/justice/cases/memory';
import { knownJudicialCase } from './game/justice/cases/queries';
import { acknowledgeCriticalNotice, isCriticalNotice, pendingCriticalNotice } from './game/interruptions';
import { CampaignEndDialog, CriticalPauseNotice, JudicialCaseWindow, type JudicialNavigation } from './components/JudicialCases';
import { appointmentPostTitle, dismissContact } from './game/personnel';
import { enactBusinessIntervention } from './game/enterprises/interventions';
import { featuredCompanies } from './game/enterprises/queries';
import { buyProperty, personalPropertyMarkers, sellProperty } from './game/estate/market';
import type { PersonalProperty } from './game/estate/types';
import { schedulePersonalActivity, stopPersonalActivity } from './game/wellbeing/activities';
import type { PersonalActivitySubject } from './game/wellbeing/activityTypes';
import { CONSTRUCTION_CATALOG, constructionProposalMinistry, type ConstructionProject, type SiteKind } from './game/construction';
import { controlsServiceRegion } from './game/territory/orders';
import type { OpenTerritorial, TerritorialFocus } from './components/TerritorialDecision';
import type { BusinessNavigation } from './components/EnterprisePanels';
import { activityReferenceParts } from './game/economy/activities';
import { deletePrivateMessage, inboxMessages, readPrivateMessage } from './game/privateMessages';
import { DEFAULT_INBOX_TAB, INBOX_DEFAULT_SPLIT_PCT } from './game/privateInboxLayout';
import { PactWarning, PlenarySession } from './components/ParliamentDialogs';
import { COMPANY_INTERVENTIONS_FOCUS, newsReferenceDestination, type GameWindowTarget, type MinistryNavigationFocus } from './game/navigation';
import {
  advanceFastForwardTick,
  advanceRealTimeMinutes,
  computeFastForwardTarget,
  formatClockTime,
} from './game/simulation';
import { createInitialGameState, LOCKED_PLAYABLE_NATION_ID } from './game/worldData';
import { clearCampaign, loadCampaign, saveCampaign, type CampaignSaveResult } from './utils/storage';
import { soundEngine } from './utils/sound';
import { MapFocusTarget, WorldMap, WorldMapHandle } from './components/WorldMap';
import { TitleOverlay } from './components/TitleOverlay';
import { TopHudBar } from './components/TopHudBar';
import type { AgendaDraft, AgendaSlot, NewScheduledEventInput } from './components/CalendarAgendaPanel';
import { PrivateInbox, PrivateMessageNotice, type InboxSessionLayout } from './components/PrivateInbox';
import { MinistryDock, type DockMenuId } from './components/MinistryDock';
import { LeaderBadgeCard } from './components/LeaderBadgeCard';
import { CountryDetails, RegionDetails } from './components/RegionDetails';
import type { PhysicalNavigation } from './components/ResourcePanels';
import type { ConstructionControls, ConstructionFocus } from './components/ConstructionPanel';
import { isCorridor, type TransportAsset, type TransportPoint } from './game/transportInfrastructure';
import { effectiveNetwork } from './game/transport/services';
import { createTransportGeography, routeOptions } from './game/transportGeography';
import type { RouteEditor } from './components/routeEditing';
import { hideTerminalInitiative, updateInitiative } from './game/initiatives';
import type { Initiative } from './game/initiativeTypes';
import { DEFAULT_MAP_LAYERS, physicalMapLocation } from './game/resources/mapLayers';
import { thematicTerritorialService } from './game/mapLayers';
import { thematicDefinitionById, thematicView, type ThematicLayerId } from './game/thematicLayers';
import { MapThemeLegend } from './components/PhysicalMapLayers';
import { resolveResourceProfile } from './game/resources/model';
import type { PhysicalTarget } from './game/resources/types';
import type { InfrastructureNavigation } from './components/PublicWorksPanel';

const StateFloatingWindow = lazy(async () => ({
  default: (await import('./components/MinistryFloatingWindow')).StateFloatingWindow,
}));
const MinistryPortfolioWindow = lazy(async () => ({
  default: (await import('./components/MinistryPortfolioWindow')).MinistryPortfolioWindow,
}));
const LawDossier = lazy(async () => ({ default: (await import('./components/LawDossier')).LawDossier }));
const LawHistoryWindow = lazy(async () => ({ default: (await import('./components/LawHistoryWindow')).LawHistoryWindow }));
const ReferenceWindow = lazy(async () => ({
  default: (await import('./components/ReferenceWindow')).ReferenceWindow,
}));
const NationStateWindow = lazy(async () => ({
  default: (await import('./components/NationStateWindow')).NationStateWindow,
}));
const EconomicActivityWindow = lazy(async () => ({
  default: (await import('./components/EconomicActivityWindow')).EconomicActivityWindow,
}));
const DevelopmentExplanation = lazy(async () => ({
  default: (await import('./components/DevelopmentExplanation')).DevelopmentExplanation,
}));
const PublicOpinionWindow = lazy(async () => ({
  default: (await import('./components/PublicOpinionWindow')).PublicOpinionWindow,
}));
const PoliticalAudience = lazy(async () => ({
  default: (await import('./components/PoliticalAudience')).PoliticalAudience,
}));
const PersonalityProfile = lazy(async () => ({
  default: (await import('./components/PersonalityProfile')).PersonalityProfile,
}));
const CalendarAgendaPanel = lazy(async () => ({
  default: (await import('./components/CalendarAgendaPanel')).CalendarAgendaPanel,
}));
const NewsChroniclePanel = lazy(async () => ({
  default: (await import('./components/NewsChroniclePanel')).NewsChroniclePanel,
}));
const TerritorialDecision = lazy(async () => ({
  default: (await import('./components/TerritorialDecision')).TerritorialDecision,
}));
const PhysicalDetailWindow = lazy(async () => ({
  default: (await import('./components/PhysicalDetailWindow')).PhysicalDetailWindow,
}));
const TransportDetailWindow = lazy(async () => ({
  default: (await import('./components/TransportDetailWindow')).TransportDetailWindow,
}));
const PropertyDetail = lazy(async () => ({
  default: (await import('./components/PropertyDetail')).PropertyDetail,
}));
declare const __MANDATE_INTERNAL_TOOLS__: boolean;
const DebugControl = __MANDATE_INTERNAL_TOOLS__
  ? lazy(() => import('./debug/DebugControl'))
  : null;

function getAutostartFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

interface ActiveFastForward {
  targetDate: string;
  step: TimeAdvanceStep;
}

type RegionSection = 'physical' | 'infrastructure' | 'empleo' | 'servicios';
type ConsultationSource = {
  target: GameWindowTarget | null;
  focus?: string;
  region?: RegionSection;
  ministry?: MinistryNavigationFocus & { sequence: number };
  construction?: ConstructionFocus & { sequence: number };
  physical?: PhysicalTarget;
  transport?: string;
  personalityId?: string;
  meetingId?: string;
  control?: HTMLElement;
};

function isKnowledgeWindow(target: GameWindowTarget | null) {
  return target?.menu === 'indicadores' || target?.menu === 'sociedad' || target?.menu === 'territorio' || target?.menu === 'internacional';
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
  const [saveResult, setSaveResult] = useState<CampaignSaveResult>('saved');
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState(initialAutostart ? 'playing' : 'title'));

  const [atlas, setAtlas] = useState<LoadedWorldAtlas | null>(null);
  const transportGeography = useMemo(() => atlas ? createTransportGeography(atlas) : undefined, [atlas]);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [selectedPhysical, setSelectedPhysical] = useState<PhysicalTarget>();
  const [selectedTransportId, setSelectedTransportId] = useState<string>();
  const [initialRegionSection, setInitialRegionSection] = useState<RegionSection>();
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const focusSequence = useRef(0);
  const [mapZoom, setMapZoom] = useState(1.18);
  const [mapLayers, setMapLayers] = useState(DEFAULT_MAP_LAYERS);
  const [thematicId, setThematicId] = useState<ThematicLayerId>();
  const thematic = useMemo(() => atlas && thematicId && gameState.phase === 'playing' ? thematicView(gameState, atlas, thematicId) : undefined,
    [atlas, thematicId, gameState.phase, gameState.currentDate, gameState.playerNationId, gameState.regionControllers, gameState.nations, gameState.interior, gameState.justice, gameState.exchange]);
  const showRegionBorders = mapLayers.borders;
  const resourceState = gameState.territorialEconomy?.resources;
  const resourceProfile = resourceState && resolveResourceProfile(resourceState);
  const transportAssets = useMemo(() => effectiveNetwork(gameState), [gameState.construction?.transport, gameState.transport?.condition]);
  const selectedTransport = transportAssets.find(asset => asset.id === selectedTransportId);
  const [constructionPoint, setConstructionPoint] = useState<Parameters<ConstructionControls['selectPoint']>[0]>();
  const [constructionDraft, setConstructionDraft] = useState<TransportPoint[]>([]);
  const [routeEditor, setRouteEditor] = useState<RouteEditor>();
  const constructionOnMap = !!(constructionPoint || routeEditor);
  const selectConstructionPoint = useCallback<ConstructionControls['selectPoint']>(callback => {
    setConstructionPoint(() => callback);
  }, []);
  const routeMode = routeEditor?.kind;
  const mapRouteOptions = useMemo(() => routeMode && transportGeography ? routeOptions(gameState, transportGeography, routeMode) : undefined,
    [transportGeography, routeMode, gameState.playerNationId, gameState.regionControllers, gameState.construction?.transport, resourceState]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [agendaFromProfile, setAgendaFromProfile] = useState(false);
  const [agendaProfileReview, setAgendaProfileReview] = useState(false);
  const profileAgendaControl = useRef<HTMLElement>(undefined);
  const [agendaFocusDate, setAgendaFocusDate] = useState<string>();
  const [agendaFocusEvent, setAgendaFocusEvent] = useState<string>();
  const [agendaDraft, setAgendaDraft] = useState<AgendaDraft>();
  const [personalDraft, setPersonalDraft] = useState<PersonalActivitySubject>();
  const [newsOpen, setNewsOpen] = useState(false);
  const [newsArticleId, setNewsArticleId] = useState<string>();
  const [newsPausedForContext, setNewsPausedForContext] = useState(false);
  const [profileId, setProfileId] = useState<string>();
  const [meetingPersonId, setMeetingPersonId] = useState<string>();
  const [meetingReviewId, setMeetingReviewId] = useState<string>();
  const [propertyId, setPropertyId] = useState<string>();
  const propertyMarkers = useMemo(() => personalPropertyMarkers(gameState),
    [gameState.personalFinances?.properties, gameState.constitution.playerPersonId]);
  const [personSelection, setPersonSelection] = useState<{ preferredSlot?: AgendaSlot; target?: AppointmentTarget; visibility?: MeetingVisibility }>();
  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxPausedForContext, setInboxPausedForContext] = useState(false);
  const [messageId, setMessageId] = useState<string>();
  const [inboxSessionLayout, setInboxSessionLayout] = useState<InboxSessionLayout>({
    tab: DEFAULT_INBOX_TAB,
    splitPct: INBOX_DEFAULT_SPLIT_PCT,
  });
  const handleInboxLayoutChange = useCallback((patch: Partial<InboxSessionLayout>) => {
    setInboxSessionLayout(prev => ({ ...prev, ...patch }));
  }, []);
  const [breakPartyId, setBreakPartyId] = useState<string | null>(null);
  const breakParty = gameState.politics.parties.find(p => p.id === breakPartyId && gameState.politics.coalitionPartyIds.includes(p.id));
  const profile = profileId && gameState.civic.contacts.find(person => person.id === profileId);
  const meetingReview = meetingReviewId && gameState.agenda.find(event => event.id === meetingReviewId && event.status === 'completed');
  const audienceId = (meetingReview && meetingReview.meeting?.personId) || meetingPersonId;
  const meetingPerson = audienceId && gameState.civic.contacts.find(person => person.id === audienceId);
  const meetingAppointment = meetingReview || meetingPerson && activeAppointment(gameState, meetingPerson.id);
  const selectionTarget = personSelection?.target;
  const selectionPostId = selectionTarget?.postId ?? (selectionTarget?.portfolioId && `ministro-${selectionTarget.portfolioId}`);
  const selectionPost = selectionPostId && appointmentPostTitle(gameState, selectionPostId);

  // Geopolitical Simulator-style continuous real-time clock & animated D/S/M fast-forward state
  const [simSpeed, setSimSpeed] = useState<SimulationSpeed>(() => (initialAutostart ? 1 : 0));
  const [fastForward, setFastForward] = useState<ActiveFastForward | null>(null);

  const [activeMenu, setActiveMenu] = useState<DockMenuId | null>(null);
  const [openWindow, setOpenWindow] = useState<GameWindowTarget | null>(null);
  const [windowFocusId, setWindowFocusId] = useState<string>();
  const [consultationSources, setConsultationSources] = useState<ConsultationSource[]>([]);
  const profileSuspended = !!profileId && (calendarOpen && agendaFromProfile && !agendaProfileReview
    || consultationSources.some(source => source.personalityId === profileId));
  const consultationControl = useRef<HTMLElement>(undefined);
  const [ministryFocus, setMinistryFocus] = useState<MinistryNavigationFocus & { sequence: number }>();
  const [commitmentTarget, setCommitmentTarget] = useState<CommitmentDestination>();
  const legislativeDrafts = useState<LegislativeDraftCache>({});
  const [, clearLegislativeDrafts] = legislativeDrafts;
  const openCommitmentTarget = useCallback((target: CommitmentDestination) => {
    soundEngine.playSelect();
    setCommitmentTarget(target);
  }, []);
  const [constructionFocus, setConstructionFocus] = useState<ConstructionFocus & { sequence: number }>();
  const closeConsultation = useCallback(() => {
    const source = consultationSources.at(-1);
    setOpenWindow(source?.target ?? null);
    setMinistryFocus(source?.ministry);
    if (!source) return;
    consultationControl.current = source.control;
    setConsultationSources(consultationSources.slice(0, -1));
    setWindowFocusId(source.focus);
    setInitialRegionSection(source.region);
    setConstructionFocus(source.construction);
    setSelectedPhysical(source.physical);
    setSelectedTransportId(source.transport);
  }, [consultationSources]);
  useLayoutEffect(() => {
    const control = consultationControl.current;
    consultationControl.current = undefined;
    if (control?.isConnected) control.focus({ preventScroll: true });
  }, [openWindow, consultationSources.length, calendarOpen]);
  const newsReturn = useRef<{
    window: GameWindowTarget | null;
    focus: typeof windowFocusId;
    ministry: typeof ministryFocus;
    construction: typeof constructionFocus;
    region: typeof initialRegionSection;
    profile: typeof profileId;
    dossier: typeof commitmentTarget;
    control?: HTMLElement;
  }>(undefined);
  const [territorialFocus, setTerritorialFocus] = useState<TerritorialFocus>();
  const [judicialFocus, setJudicialFocus] = useState<string>();
  const openTerritorial: OpenTerritorial = focus => {
    soundEngine.playSelect();
    setTerritorialFocus(focus);
  };
  const portfolioSequence = useRef(0);
  const closeCalendar = useCallback(() => {
    if (profileAgendaControl.current) consultationControl.current = profileAgendaControl.current;
    profileAgendaControl.current = undefined;
    setAgendaFromProfile(false);
    setAgendaProfileReview(false);
    setCalendarOpen(false);
    setAgendaFocusDate(undefined);
    setAgendaFocusEvent(undefined);
    setAgendaDraft(undefined);
    setPersonalDraft(undefined);
  }, []);

  const toggleCalendar = useCallback(() => {
    if (calendarOpen) {
      closeCalendar();
      return;
    }
    setActiveMenu(null);
    setOpenWindow(null);
    setNewsOpen(false);
    setInboxOpen(false);
    setAgendaFocusDate(undefined);
    setAgendaFocusEvent(undefined);
    setAgendaDraft(undefined);
    setPersonalDraft(undefined);
    setCalendarOpen(true);
  }, [calendarOpen, closeCalendar]);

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
  const mapServiceRegionId = selectedTerritory?.parentRegionId ?? selectedTerritory?.id;
  const mapService = thematicTerritorialService(thematicId);
  const mapSelection = selectedTerritory && !selectedCityId
    ? resolveMapTerritory(selectedTerritory, mapZoom, gameState.regionControllers, gameState.nations) : undefined;
  const selectedCountry = mapSelection?.kind === 'nation' ? gameState.nations[mapSelection.id] : undefined;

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
  const persistSignature = `${gameState.phase}|${gameState.currentDate}|${gameState.dayCount}|${gameState.agenda.length}|${gameState.agendaNotes?.length ?? 0}|${gameState.politics.legislatureNumber}|${gameState.politics.coalitionPartyIds.join(',')}|${gameState.politics.calledElectionDate ?? ''}`;
  const latestGameStateRef = useRef(gameState);
  latestGameStateRef.current = gameState;

  useEffect(() => {
    if (latestGameStateRef.current.phase === 'playing') {
      const campaign = latestGameStateRef.current;
      const result = saveCampaign(campaign);
      setSaveResult(result);
      if (result === 'saved') setSavedCampaign(campaign);
    }
  }, [persistSignature, gameState.leader, gameState.politics, gameState.civic, gameState.constitution, gameState.agenda, gameState.agendaNotes, gameState.dueEventsToday, gameState.territorialEconomy, gameState.territorialManagement, gameState.interior, gameState.justice, gameState.transport, gameState.construction, gameState.initiatives, gameState.enterprises, gameState.exchange, gameState.exterior, gameState.finance, gameState.personalFinances, gameState.judicialCases, gameState.campaignEnd]);

  // Continuous Real-Time Clock & Animated Fast-Forward Loop
  const inPlenary = plenaryOpen(gameState);
  const criticalNotice = pendingCriticalNotice(gameState);
  const dueMeeting = nextAppointment(gameState);
  const hudEvents = dueMeeting && !gameState.dueEventsToday.some(event => event.id === dueMeeting.id)
    ? [...gameState.dueEventsToday, dueMeeting] : gameState.dueEventsToday;
  const simPausedByModal =
    gameState.phase !== 'playing' || !!profile && !profileSuspended || !!meetingAppointment || !!personSelection || (calendarOpen && !!(agendaDraft || personalDraft)) || !!breakParty || !!territorialFocus
    || inPlenary || !!gameState.campaignEnd || !!criticalNotice || !!judicialFocus;

  useEffect(() => {
    if (gameState.campaignEnd || criticalNotice) {
      setFastForward(null);
      setSimSpeed(0);
    }
  }, [gameState.campaignEnd, criticalNotice]);

  useEffect(() => {
    if (gameState.phase !== 'playing' || gameState.meetingTimeUntil === undefined || inPlenary || criticalNotice
      || judicialFocus || nextAppointment(gameState) || gameState.stoppedEarlyForEvent && gameState.dueEventsToday.some(event => event.pauseOnReach)) return;
    setGameState(current => advanceRealTimeMinutes(current, 0, transportGeography).nextState);
  }, [gameState, inPlenary, criticalNotice, judicialFocus, transportGeography]);

  useEffect(() => {
    if (simPausedByModal) return;

    // Mode A: Animated D / S / M fast-forward simulation (never instant teleport)
    if (fastForward) {
      const intervalMs = fastForward.step === 'day' ? 70 : 100;
      const timer = window.setInterval(() => {
        const current = latestGameStateRef.current;
        if (current.phase !== 'playing') {
          setFastForward(null);
          return;
        }
        const tick = advanceFastForwardTick(current, fastForward.targetDate, fastForward.step, transportGeography);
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
      if (current.phase !== 'playing') return;
      const res = advanceRealTimeMinutes(current, cfg.deltaMinutes, transportGeography);
      latestGameStateRef.current = res.nextState;
      setGameState(res.nextState);
      if (res.shouldPause) {
        soundEngine.playAlert();
        setSimSpeed(0);
      }
    }, cfg.intervalMs);

    return () => window.clearInterval(timer);
  }, [simPausedByModal, fastForward, simSpeed, transportGeography]);

  const handleStartGame = useCallback(() => {
    soundEngine.playTurnResolved();
    setGameState(createInitialGameState('playing'));
    setSelectedRegionId(null);
    setSelectedCityId(null);
    setSelectedPhysical(undefined);
    setSelectedTransportId(undefined);
    setFocusTarget(null);
    closeCalendar();
    setNewsOpen(false);
    setFastForward(null);
    setSimSpeed(1);
    setActiveMenu(null);
    setOpenWindow(null);
    setConsultationSources([]);
  }, [closeCalendar]);

  const handleContinueSaved = useCallback(() => {
    if (!savedCampaign) return;
    soundEngine.playSelect();
    setGameState({ ...savedCampaign, phase: 'playing' });
    setSelectedRegionId(null);
    setSelectedCityId(null);
    setSelectedPhysical(undefined);
    setSelectedTransportId(undefined);
    setFocusTarget(null);
    closeCalendar();
    setNewsOpen(false);
    setFastForward(null);
    setSimSpeed(plenaryOpen(savedCampaign) || pendingCriticalNotice(savedCampaign) || savedCampaign.stoppedEarlyForEvent
      || !!nextAppointment(savedCampaign) || savedCampaign.campaignEnd ? 0 : 1);
    setActiveMenu(null);
    setOpenWindow(null);
    setConsultationSources([]);
  }, [savedCampaign, closeCalendar]);

  const handleDeleteSaved = useCallback(() => {
    soundEngine.playSelect();
    clearCampaign();
    setSavedCampaign(null);
  }, []);

  const handleBackToTitle = useCallback(() => {
    soundEngine.playSelect();
    setFastForward(null);
    setSimSpeed(0);
    setGameState(createInitialGameState());
    setInboxOpen(false);
    setInboxPausedForContext(false);
    setJudicialFocus(undefined);
    setPersonSelection(undefined);
    setProfileId(undefined);
    setMeetingPersonId(undefined);
    setMeetingReviewId(undefined);
    setPropertyId(undefined);
    setSelectedRegionId(null);
    setSelectedCityId(null);
    setSelectedPhysical(undefined);
    setSelectedTransportId(undefined);
    setFocusTarget(null);
    closeCalendar();
    setNewsOpen(false);
    setActiveMenu(null);
    setOpenWindow(null);
    setConsultationSources([]);
    setCommitmentTarget(undefined);
    clearLegislativeDrafts({});
  }, [closeCalendar, clearLegislativeDrafts]);

  const handleSetSimSpeed = useCallback((speed: SimulationSpeed) => {
    soundEngine.playSelect();
    setFastForward(null);
    setSimSpeed(speed);
  }, []);

  const handleStartFastForward = useCallback((step: TimeAdvanceStep) => {
    soundEngine.playSelect();
    const targetDate = computeFastForwardTarget(latestGameStateRef.current.currentDate, step);
    setFastForward({ targetDate, step });
  }, []);

  const handleCancelFastForward = useCallback(() => {
    soundEngine.playSelect();
    setFastForward(null);
    setSimSpeed(0);
  }, []);

  const handleOpenNews = useCallback((articleId?: string, fromPanel = false) => {
    soundEngine.playSelect();
    const keepContext = fromPanel || !!(openWindow || inboxOpen || profileId || commitmentTarget);
    newsReturn.current = keepContext ? {
      window: openWindow, focus: windowFocusId, ministry: ministryFocus, construction: constructionFocus,
      region: initialRegionSection, profile: profileId, dossier: commitmentTarget,
      control: document.activeElement instanceof HTMLElement ? document.activeElement : undefined,
    } : undefined;
    setNewsArticleId(articleId);
    setNewsOpen(true);
    setNewsPausedForContext(false);
    if (keepContext && inboxOpen) setInboxPausedForContext(true);
    else {
      setInboxOpen(false);
      setInboxPausedForContext(false);
    }
    closeCalendar();
    setActiveMenu(null);
    if (!keepContext) setOpenWindow(null);
    setProfileId(undefined);
    setCommitmentTarget(undefined);
    setSelectedPhysical(undefined);
    setSelectedTransportId(undefined);
    setGameState(prev => prev.unreadNewsCount > 0 ? { ...prev, unreadNewsCount: 0 } : prev);
  }, [closeCalendar, openWindow, windowFocusId, ministryFocus, constructionFocus, initialRegionSection, profileId, inboxOpen, commitmentTarget]);

  const handleCloseNews = useCallback(() => {
    setNewsOpen(false);
    setNewsPausedForContext(false);
    const source = newsReturn.current;
    newsReturn.current = undefined;
    if (source) {
      setOpenWindow(source.window);
      setWindowFocusId(source.focus);
      setMinistryFocus(source.ministry);
      setConstructionFocus(source.construction);
      setInitialRegionSection(source.region);
      setProfileId(source.profile);
      setCommitmentTarget(source.dossier);
      if (source.control) window.requestAnimationFrame(() => {
        if (source.control?.isConnected) source.control.focus({ preventScroll: true });
      });
    }
    setInboxPausedForContext(false);
  }, []);

  const handleToggleNews = useCallback(() => {
    if (newsPausedForContext) return;
    if (newsOpen) {
      soundEngine.playSelect();
      handleCloseNews();
    } else {
      handleOpenNews();
    }
  }, [newsOpen, newsPausedForContext, handleOpenNews, handleCloseNews]);

  const handleSelectMenu = useCallback((menu: DockMenuId | null) => {
    soundEngine.playSelect();
    setActiveMenu(menu);
    if (menu && menu !== 'capas') {
      setOpenWindow(null);
      setConsultationSources([]);
      setSelectedPhysical(undefined);
      setSelectedTransportId(undefined);
      setNewsPausedForContext(false);
    }
  }, []);

  const handleSelectWindow = useCallback((
    target: GameWindowTarget,
    focusId?: string,
    preserveNews = false,
    preserveInbox = false,
    nextMinistryFocus?: MinistryNavigationFocus,
  ) => {
    soundEngine.playSelect();
    setActiveMenu(null);
    const agenda = target.menu === 'estado' && target.id === 'agenda';
    setOpenWindow(agenda ? null : target);
    setWindowFocusId(focusId);
    setMinistryFocus(nextMinistryFocus ? { ...nextMinistryFocus, sequence: ++portfolioSequence.current } : undefined);
    setCommitmentTarget(undefined);
    setConstructionFocus(undefined);
    setInitialRegionSection(undefined);
    setSelectedPhysical(undefined);
    setSelectedTransportId(undefined);
    setCalendarOpen(agenda);
    setAgendaDraft(undefined);
    setAgendaFocusEvent(undefined);
    if (!preserveNews) {
      setNewsOpen(false);
      setNewsPausedForContext(false);
    }
    if (!preserveInbox) {
      setInboxOpen(false);
      setInboxPausedForContext(false);
    }
  }, []);

  function rememberConsultation(toKnowledgeWindow = false, personalityId?: string, meetingId?: string) {
    const fromMinistry = toKnowledgeWindow && openWindow?.menu === 'ministerios';
    const fromMap = !openWindow && (consultationSources.length > 0 || !!selectedPhysical || !!selectedTransportId);
    if (!isKnowledgeWindow(openWindow) && !fromMinistry && !fromMap && !personalityId && !meetingId) return;
    const control = document.activeElement;
    setConsultationSources(sources => [...sources, {
      target: openWindow, focus: windowFocusId, region: initialRegionSection,
      ministry: ministryFocus, construction: constructionFocus, physical: selectedPhysical, transport: selectedTransportId,
      personalityId, meetingId,
      control: control instanceof HTMLElement && control !== document.body ? control : undefined,
    }]);
  }

  const openConsultationDestination = (target: GameWindowTarget, focus?: string, section?: RegionSection) => {
    rememberConsultation(isKnowledgeWindow(target));
    handleSelectWindow(target, focus, newsPausedForContext, inboxPausedForContext);
    setInitialRegionSection(section);
  };

  const openProductionTrade = (product?: string, partner?: string, meetingId?: string, direction?: TradeIntent['direction']) => {
    rememberConsultation(true, undefined, meetingId);
    const focus = product ? `economia:produccion-comercio:${product}${direction ? `:${partner ?? ''}:${direction}` : partner ? `:${partner}` : ''}`
      : 'economia:produccion-comercio';
    handleSelectWindow({ menu: 'indicadores', id: 'estado-nacion' }, focus, newsPausedForContext, inboxPausedForContext);
  };

  const handleProposeBill = (lawId: string, value?: number, repeal?: boolean, provisions?: Record<string, number>) => {
    soundEngine.playOrderAdd();
    setGameState(prev => proposeBill(prev, lawId, value, repeal, provisions));
  };

  const handleWithdrawBill = (billId: string) => {
    soundEngine.playSelect();
    setGameState(prev => withdrawParliamentaryMatter(prev, billId));
  };

  const handleOpenConstitution = (id?: string) => handleSelectWindow({ menu: 'estado', id: 'constitucion' }, id, newsPausedForContext, inboxPausedForContext);

  const handleProposeReform = (draft: ReformDraft) => {
    const current = latestGameStateRef.current;
    const next = proposeConstitutionalReform(current, draft);
    if (next === current) return false;
    soundEngine.playOrderAdd();
    latestGameStateRef.current = next;
    setGameState(next);
    return true;
  };

  const handleMeet = (id: string) => {
    soundEngine.playSelect();
    if (calendarOpen && agendaFromProfile && id === profileId) {
      setAgendaProfileReview(true);
      return;
    }
    setAgendaFromProfile(false);
    setAgendaProfileReview(false);
    setProfileId(id);
  };
  const handlePickCandidate = (target: AppointmentTarget) => setPersonSelection({ target });

  function preserveProfileForAgenda(keepMeeting = false) {
    const control = document.activeElement;
    setAgendaFromProfile(!!profileId);
    if (!agendaProfileReview) profileAgendaControl.current = profileId && control instanceof HTMLElement ? control : undefined;
    setAgendaProfileReview(false);
    if (!profileId && !keepMeeting) setMeetingPersonId(undefined);
  }

  const openAppointmentAgenda = (
    personId: string,
    existing?: ScheduledEvent,
    target?: AppointmentTarget,
    slot?: AgendaSlot,
    visibility?: MeetingVisibility,
    options?: { preserveInbox?: boolean; diplomaticPartner?: string; tradeIntent?: TradeIntent },
  ) => {
    const person = gameState.civic.contacts.find(item => item.id === personId);
    if (!canRequestAppointmentWith(gameState, person)) return;
    const appointment = existing?.meeting;
    if (appointment?.extraordinary) return;
    const availableOn = appointmentAvailableOn(gameState, person);
    const preferred = slot ?? (existing && appointment ? { date: existing.date, slot: appointment.slot } : undefined);
    const duration = person.custodyCaseId ? 30 : meetingDuration(appointment);
    const preserveInbox = options?.preserveInbox ?? inboxPausedForContext;
    setAgendaFocusDate(undefined);
    setAgendaFocusEvent(undefined);
    setPersonalDraft(undefined);
    setAgendaDraft({
      personId,
      target: target ?? appointment?.target,
      diplomaticPartner: appointment?.diplomaticPartner ?? options?.diplomaticPartner,
      tradeIntent: appointment?.tradeIntent ?? options?.tradeIntent,
      replacesId: existing?.id,
      visibility: person.custodyCaseId ? 'discreta' : appointment?.visibility ?? visibility ?? 'publica',
      duration,
      preferredSlot: (preferred?.date ?? gameState.currentDate) < availableOn ? firstMeetingSlot(gameState, availableOn, existing?.id, person, duration) : preferred,
    });
    setPersonSelection(undefined);
    preserveProfileForAgenda(!!options?.tradeIntent && !!meetingPersonId);
    setNewsOpen(false);
    setNewsPausedForContext(false);
    setInboxOpen(preserveInbox);
    setInboxPausedForContext(preserveInbox);
    setActiveMenu(null);
    setCalendarOpen(true);
  };

  const openPersonalAgenda = (subject: PersonalActivitySubject) => {
    setAgendaDraft(undefined);
    setPersonalDraft(subject);
    preserveProfileForAgenda(!!meetingPersonId);
    if (!profileId) setPropertyId(undefined);
    setPersonSelection(undefined);
    setNewsOpen(false);
    setNewsPausedForContext(false);
    setInboxOpen(false);
    setInboxPausedForContext(false);
    setActiveMenu(null);
    setCalendarOpen(true);
  };

  const handleAgendaMeeting = (event: ScheduledEvent, mode?: 'begin' | 'move' | 'review') => {
    if (!event.meeting) return;
    const personId = event.meeting.personId;
    if (mode === 'review' && event.status === 'completed' && event.meeting.session) {
      setMeetingReviewId(event.id);
      return;
    }
    if (mode === 'move') {
      openAppointmentAgenda(personId, event);
      return;
    }
    if (mode === 'begin') {
      const current = latestGameStateRef.current;
      const next = event.status === 'active' ? current : beginAppointment(current, event.id);
      if (activeAppointment(next, personId)?.id === event.id) {
        soundEngine.playSelect();
        latestGameStateRef.current = next;
        if (next !== current) setGameState(next);
        setProfileId(undefined);
        setMeetingReviewId(undefined);
        setMeetingPersonId(personId);
        return;
      }
    }
    handleMeet(personId);
  };

  const handleOpenMessage = (id: string) => {
    setMessageId(id);
    setGameState(prev => readPrivateMessage(prev, id));
  };

  const handleDeleteMessage = (id: string) => {
    setMessageId(selected => selected === id ? undefined : selected);
    setGameState(prev => deletePrivateMessage(prev, id));
  };

  const openConstruction = (
    ministry: ConstructionProject['ministry'],
    focus: ConstructionFocus,
    preserveNews = false,
    preserveInbox = false,
  ) => {
    handleSelectWindow({ menu: 'ministerios', id: ministry }, undefined, preserveNews, preserveInbox);
    setConstructionFocus({ ...focus, sequence: ++portfolioSequence.current });
  };

  const handleOpenTransport = useCallback((id: string, preserveNews = false) => {
    soundEngine.playSelect();
    setSelectedPhysical(undefined);
    setSelectedCityId(null);
    setSelectedTransportId(id);
    if (!preserveNews) {
      setNewsOpen(false);
      setNewsPausedForContext(false);
    }
  }, []);

  const handleOpenProject = (id: string) => {
    const project = gameState.construction?.projects.find(item => item.id === id);
    if (!project) return;
    rememberConsultation();
    openConstruction(project.ministry, { tab: 'construccion', projectId: id }, newsPausedForContext, inboxPausedForContext);
  };

  const followConsultationReference = (reference: NewsReference) => {
    const destination = newsReferenceDestination(gameState, reference);
    if (destination && ('construction' in destination || ('window' in destination && destination.window.menu !== 'estado'))) {
      rememberConsultation('window' in destination && (isKnowledgeWindow(destination.window) || destination.window.menu === 'ministerios'));
    }
    handleNewsReference(reference);
  };

  const openJudicialCase = useCallback((id: string) => {
    const state = latestGameStateRef.current;
    if (!knownJudicialCase(state, id) && !archivedJudicialCase(state, id)) return;
    soundEngine.playSelect();
    setJudicialFocus(id);
  }, []);

  const acknowledgeCritical = (id: string) => setGameState(previous => acknowledgeCriticalNotice(previous, id));

  const judicialNavigation: JudicialNavigation = {
    open: openJudicialCase,
    person: id => { setJudicialFocus(undefined); handleMeet(id); },
    schedule: id => { setJudicialFocus(undefined); openAppointmentAgenda(id); },
    update: setGameState,
    geography: transportGeography,
  };

  const handleNewsReference = (reference: NewsReference, preserveNews = newsPausedForContext, preserveInbox = inboxPausedForContext) => {
    const destination = newsReferenceDestination(gameState, reference);
    if (!destination) return;
    if ('articleId' in destination) {
      handleOpenNews(destination.articleId, true);
      return;
    }
    if (preserveInbox) setInboxPausedForContext(true);
    else {
      setInboxOpen(false);
      setInboxPausedForContext(false);
    }
    if (preserveNews) {
      setNewsPausedForContext(true);
    }
    if ('contactId' in destination) {
      if (!preserveNews) setNewsOpen(false);
      handleMeet(destination.contactId);
    } else if ('physical' in destination) {
      if (!preserveNews) setNewsOpen(false);
      handleOpenPhysical(destination.physical);
    } else if ('transportId' in destination) {
      handleOpenTransport(destination.transportId, preserveNews);
    } else if ('territorial' in destination) {
      if (!preserveNews) setNewsOpen(false);
      openTerritorial(destination.territorial);
    } else if ('judicialCaseId' in destination) {
      if (!preserveNews) setNewsOpen(false);
      openJudicialCase(destination.judicialCaseId);
    } else if ('legislativeFile' in destination) {
      if (!preserveNews) setNewsOpen(false);
      setCommitmentTarget(destination.legislativeFile);
    } else if ('agendaEvent' in destination) {
      handleSelectWindow({ menu: 'estado', id: 'agenda' }, undefined, preserveNews, preserveInbox);
      setAgendaFocusDate(destination.agendaEvent.date);
      setAgendaFocusEvent(destination.agendaEvent.id);
    } else if ('construction' in destination) {
      const { ministry, id } = destination.construction;
      openConstruction(ministry, { tab: 'construccion', projectId: id }, preserveNews, preserveInbox);
    } else {
      handleSelectWindow(destination.window, destination.focusId, preserveNews, preserveInbox, destination.ministryFocus);
      setInitialRegionSection(destination.regionSection);
    }
  };

  const sourceWindowBehindNews = newsOpen && !!openWindow && openWindow === newsReturn.current?.window;
  const retainedMinistry = newsOpen && !sourceWindowBehindNews && newsReturn.current?.window?.menu === 'ministerios'
    ? newsReturn.current : undefined;
  const hasContextualOverlayFromNews = Boolean(
    openWindow && !sourceWindowBehindNews ||
    consultationSources.length && !openWindow ||
    profileId ||
    selectedPhysical ||
    selectedTransportId ||
    territorialFocus ||
    judicialFocus ||
    meetingPersonId ||
    personSelection ||
    propertyId ||
    commitmentTarget ||
    calendarOpen,
  );

  // Restore the source before paint, so Escape always has a visible consultation to close.
  useLayoutEffect(() => {
    if (newsPausedForContext && !hasContextualOverlayFromNews) {
      setNewsPausedForContext(false);
    }
    if (inboxPausedForContext && !newsOpen && !hasContextualOverlayFromNews) {
      setInboxPausedForContext(false);
    }
  }, [newsPausedForContext, inboxPausedForContext, hasContextualOverlayFromNews, newsOpen]);

  const handleInitiativeAction = (entry: Initiative) => {
    const { action } = entry;
    const keepInbox = inboxOpen;
    if (keepInbox) setInboxPausedForContext(true);
    switch (action.kind) {
      case 'reference': handleNewsReference(action.reference, false, keepInbox); break;
      case 'power-balance': openConstruction('industria', { tab: 'physical' }, false, keepInbox); break;
      case 'site-planning': openConstruction('industria', { tab: 'construccion', planning: action }, false, keepInbox); break;
      case 'evaluate': {
        const { proposal } = action;
        const ministry = constructionProposalMinistry(proposal);
        openConstruction(ministry, { tab: 'action' in proposal ? 'operaciones' : 'construccion', proposal }, false, keepInbox);
        break;
      }
    }
  };

  const handleAdvanceToVote = (billId: string) => {
    const bill = parliamentaryMatters(latestGameStateRef.current).find(b => b.id === billId);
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

  const handleScheduleEvent = useCallback((input: NewScheduledEventInput) => {
    if (input.kind === 'reunion') return;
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
      if (removed?.personalActivity) return stopPersonalActivity(prev, eventId);
      if (removed?.meeting) return cancelAppointment(prev, eventId);
      if (!removed || !canCancelAgendaEvent(removed)) return prev;
      if (removed.agendaNoteId) return clearAgendaNoteReminder(prev, removed.agendaNoteId);
      if (removed.linkedEntityId && (removed.kind === 'votacion_ley' || removed.kind === 'votacion_constitucional')) {
        return withdrawParliamentaryMatter(prev, removed.linkedEntityId);
      }
      return {
        ...prev,
        agenda: prev.agenda.filter((ev) => ev.id !== eventId),
        dueEventsToday: prev.dueEventsToday.filter((ev) => ev.id !== eventId),
      };
    });
  }, []);

  const handleCreateAgendaNote = useCallback((input: { weekStart: string; text: string; reminderDate?: string }) => {
    soundEngine.playOrderAdd();
    setGameState(prev => {
      const next = createAgendaNote(prev, input);
      latestGameStateRef.current = next;
      return next;
    });
  }, []);

  const handleUpdateAgendaNote = useCallback((noteId: string, patch: { text?: string; reminderDate?: string | null }) => {
    soundEngine.playSelect();
    setGameState(prev => {
      const next = updateAgendaNote(prev, noteId, patch);
      latestGameStateRef.current = next;
      return next;
    });
  }, []);

  const handleToggleAgendaNoteDone = useCallback((noteId: string, forceDone?: boolean) => {
    soundEngine.playSelect();
    setGameState(prev => {
      const next = toggleAgendaNoteDone(prev, noteId, forceDone);
      latestGameStateRef.current = next;
      return next;
    });
  }, []);

  const handleDeleteAgendaNote = useCallback((noteId: string) => {
    soundEngine.playSelect();
    setGameState(prev => {
      const next = deleteAgendaNote(prev, noteId);
      latestGameStateRef.current = next;
      return next;
    });
  }, []);

  const handleMoveAgendaNoteNextWeek = useCallback((noteId: string) => {
    soundEngine.playSelect();
    setGameState(prev => {
      const next = moveAgendaNoteToNextWeek(prev, noteId);
      latestGameStateRef.current = next;
      return next;
    });
  }, []);

  const handlePostponeAgendaNote = useCallback((noteId: string, nextDate: string) => {
    soundEngine.playSelect();
    setGameState(prev => {
      const next = postponeAgendaNoteReminder(prev, noteId, nextDate);
      latestGameStateRef.current = next;
      return next;
    });
  }, []);

  const handleDismissDueEvents = useCallback(() => {
    setGameState(prev => ({ ...prev, dueEventsToday: prev.dueEventsToday.filter(event => event.meeting || isCriticalNotice(event)),
      stoppedEarlyForEvent: !!nextAppointment(prev) || !!pendingCriticalNotice(prev) }));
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

      if (isTyping && e.key !== 'Escape') return;
      if ((e.key === ' ' || e.key === 'Enter') && target?.closest('button, summary, a')) return;

      if (gameState.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStartGame();
        return;
      }

      if (gameState.phase === 'playing') {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (routeEditor) {
            routeEditor.onCancel();
          } else if (constructionPoint) {
            setConstructionPoint(undefined);
          } else if (personSelection) {
            setPersonSelection(undefined);
          } else if (commitmentTarget) {
            setCommitmentTarget(undefined);
          } else if (profileId && !profileSuspended) {
            setProfileId(undefined);
          } else if (inboxOpen && !inboxPausedForContext) {
            setInboxOpen(false);
            setInboxPausedForContext(false);
          } else if (calendarOpen) {
            closeCalendar();
          } else if (activeMenu === 'capas') {
            setActiveMenu(null);
          } else if (judicialFocus) {
            setJudicialFocus(undefined);
          } else if (territorialFocus) {
            setTerritorialFocus(undefined);
          } else if (selectedTransportId) {
            setSelectedTransportId(undefined);
          } else if (selectedPhysical) {
            setSelectedPhysical(undefined);
          } else if (newsOpen && !newsPausedForContext) {
            handleCloseNews();
          } else if (openWindow) {
            closeConsultation();
          } else if (activeMenu) {
            setActiveMenu(null);
          } else if (selectedCityId) {
            setSelectedCityId(null);
            setSelectedRegionId(null);
          } else if (selectedRegionId) {
            setSelectedRegionId(null);
          } else if (consultationSources.length) {
            closeConsultation();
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
          toggleCalendar();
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
    closeConsultation,
    consultationSources.length,
    calendarOpen,
    newsOpen,
    newsPausedForContext,
    profileId,
    profileSuspended,
    judicialFocus,
    territorialFocus,
    inboxOpen,
    inboxPausedForContext,
    personSelection,
    commitmentTarget,
    routeEditor,
    constructionPoint,
    closeCalendar,
    toggleCalendar,
    selectedCityId,
    selectedPhysical,
    selectedTransportId,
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
    handleCloseNews,
  ]);

  const handleSelectStartOption = () => {
    soundEngine.playSelect();
    setGameState(createInitialGameState());
  };

  const handleSelectRegionOnMap = useCallback(
    (region: MapRegionMeta | null, zoom: number) => {
      if (gameState.phase === 'title') {
        return;
      }
      setSelectedCityId(null);
      setSelectedPhysical(undefined);
      setSelectedTransportId(undefined);
      setSelectedRegionId(previous => {
        if (!region) return null;
        const anchor = previous ? atlas?.regionsById[previous] : undefined;
        if (!anchor) return region.id;
        const old = resolveMapTerritory(anchor, zoom, gameState.regionControllers, gameState.nations);
        const clicked = resolveMapTerritory(region, zoom, gameState.regionControllers, gameState.nations);
        return old.kind === clicked.kind && old.id === clicked.id ? null : region.id;
      });
    },
    [atlas, gameState.phase, gameState.regionControllers, gameState.nations]
  );

  const handleSelectCityOnMap = useCallback((city: MapCity | null) => {
    setSelectedPhysical(undefined);
    setSelectedTransportId(undefined);
    setSelectedCityId(city?.id ?? null);
    setSelectedRegionId(city?.regionId ?? null);
    if (city) {
      soundEngine.playSelect();
    }
  }, []);

  const handleShowRegion = (region: MapRegionMeta) => {
    mapRef.current?.jumpToRegion(region);
    setSelectedCityId(null);
    setSelectedPhysical(undefined);
    setSelectedTransportId(undefined);
    setSelectedRegionId(region.id);
    setOpenWindow(null);
  };

  const handleShowCity = (city: MapCity) => {
    mapRef.current?.jumpToCity(city);
    setOpenWindow(null);
  };

  const showConsultationLayer = (id: ThematicLayerId, region?: MapRegionMeta) => {
    const definition = thematicDefinitionById(id);
    if (!atlas || !definition || (definition.available && !definition.available(gameState))) return;
    rememberConsultation();
    setThematicId(id);
    setActiveMenu(null);
    setOpenWindow(null);
    if (region) {
      handleShowRegion(region);
    } else if (definition.scope === 'regional') {
      const capital = atlas.cities.find(city => city.capitalOfNationId === gameState.playerNationId);
      if (capital) setFocusTarget({ lon: capital.lon, lat: capital.lat, zoom: REGION_DETAIL_ZOOM, seq: ++focusSequence.current });
      setSelectedCityId(null);
      setSelectedRegionId(null);
    }
  };

  const handleOpenCountry = (id: string) => handleSelectWindow({ menu: 'internacional', id: 'paises' }, id);
  const handleOpenRegionEconomy = (id: string, section?: RegionSection) =>
    openConsultationDestination({ menu: 'territorio', id: 'regiones' }, id, section);
  const handleOpenRegionResources = (id: string) => handleOpenRegionEconomy(id, 'physical');
  const handleOpenRegionInfrastructure = (id: string) => handleOpenRegionEconomy(id, 'infrastructure');
  const handleOpenPhysical = useCallback((target: PhysicalTarget) => {
    setSelectedTransportId(undefined);
    setSelectedPhysical(target);
    soundEngine.playSelect();
  }, []);
  const handleOpenProperty = useCallback((id: string) => {
    soundEngine.playSelect();
    setPropertyId(id);
  }, []);
  const handleLocateProperty = (property: PersonalProperty) => {
    if (profileId) rememberConsultation(false, profileId);
    else setPropertyId(undefined);
    setMapLayers(previous => previous.properties ? previous : { ...previous, properties: true });
    setOpenWindow(null);
    setActiveMenu(null);
    setSelectedCityId(null);
    setSelectedRegionId(null);
    setSelectedPhysical(undefined);
    setSelectedTransportId(undefined);
    setFocusTarget({ lon: property.location.lon, lat: property.location.lat, zoom: Math.max(19, mapZoom), seq: ++focusSequence.current });
  };
  const transactProperty = (kind: 'buy' | 'sell', id: string, lastQuote: number) => {
    const current = latestGameStateRef.current;
    const ownerId = current.constitution.playerPersonId;
    const result = kind === 'buy' ? buyProperty(current, ownerId, id) : sellProperty(current, ownerId, id, lastQuote);
    if (!result.ok) return 'reason' in result ? result.reason : 'No se pudo efectuar la operación.';
    latestGameStateRef.current = result.state;
    setGameState(result.state);
    soundEngine.playOrderAdd();
  };
  const infrastructureNavigation: InfrastructureNavigation = {
    geography: transportGeography, openTransport: handleOpenTransport, openProject: handleOpenProject, openNews: id => handleOpenNews(id, true),
  };
  const handleLocateTransport = (asset: TransportAsset) => {
    const origin = asset.points[0];
    if (!origin) return;
    const bounds = asset.points.reduce((box, { lon, lat }) => ({
      west: Math.min(box.west, lon), east: Math.max(box.east, lon),
      south: Math.min(box.south, lat), north: Math.max(box.north, lat),
    }), { west: origin.lon, east: origin.lon, south: origin.lat, north: origin.lat });
    const span = Math.max(bounds.east - bounds.west, bounds.north - bounds.south);
    const layer = asset.kind === 'puerto-petrolero' ? 'puerto' : asset.kind;
    if (openWindow) rememberConsultation();
    setMapLayers(previous => previous[layer] ? previous : { ...previous, [layer]: true });
    setOpenWindow(null);
    setSelectedCityId(null);
    setSelectedRegionId(null);
    setFocusTarget({ lon: (bounds.west + bounds.east) / 2, lat: (bounds.south + bounds.north) / 2,
      zoom: isCorridor(asset.kind) ? Math.max(3.8, computeIdealZoomForRegion(span)) : Math.max(18, mapZoom), seq: ++focusSequence.current });
  };
  const physicalNavigation: PhysicalNavigation = {
    open: handleOpenPhysical,
    locate: target => {
      if (!resourceProfile) return;
      const marker = physicalMapLocation(resourceProfile, target);
      if (!marker) return;
      const { location, layer } = marker;
      if (openWindow) rememberConsultation();
      setMapLayers(previous => previous[layer] ? previous : { ...previous, [layer]: true });
      setOpenWindow(null);
      setSelectedCityId(null);
      setSelectedRegionId(null);
      setFocusTarget({ lon: location.lon, lat: location.lat, zoom: Math.max(15, mapZoom), seq: ++focusSequence.current });
      handleOpenPhysical(target);
    },
    region: handleOpenRegionResources,
    resource: id => openConsultationDestination({ menu: 'territorio', id: 'recursos-naturales' }, id),
  };
  const businessNavigation: BusinessNavigation = {
    reference: followConsultationReference,
    openCompanyInterventions: () => openConsultationDestination({ menu: 'sociedad', id: 'empresas' }, COMPANY_INTERVENTIONS_FOCUS),
    openProductionTrade: (product, partner, direction) => openProductionTrade(product, partner, undefined, direction),
    negotiateTrade: (partner, tradeIntent) => {
      const leader = foreignExecutive(gameState.civic, partner)?.person;
      if (!canRequestAppointmentWith(gameState, leader)) return;
      const existing = gameState.agenda.find(event => event.meeting?.personId === leader.id
        && (event.status === 'active' || event.status === 'pending' || event.status === 'proposed' && !counterOfferUnavailable(gameState, event)));
      if (existing) handleMeet(leader.id);
      else openAppointmentAgenda(leader.id, undefined, undefined, undefined, undefined, { diplomaticPartner: partner, tradeIntent });
    },
    openNews: id => handleOpenNews(id, true),
    meet: handleMeet,
    candidate: handlePickCandidate,
    update: change => {
      const current = latestGameStateRef.current;
      const next = change(current);
      if (next === current) return;
      latestGameStateRef.current = next;
      setGameState(next);
    },
    intervene: (request, ministry) => {
      const current = latestGameStateRef.current;
      const next = enactBusinessIntervention(current, request, ministry);
      if (next === current) return false;
      latestGameStateRef.current = next;
      setGameState(next);
      soundEngine.playOrderAdd();
      return true;
    },
    locate: company => {
      if (openWindow) rememberConsultation();
      setMapLayers(previous => previous.companies ? previous : { ...previous, companies: true });
      setOpenWindow(null);
      setSelectedCityId(null);
      setSelectedRegionId(null);
      setFocusTarget({ lon: company.headquarters.lon, lat: company.headquarters.lat, zoom: Math.max(mapZoom, 18), seq: ++focusSequence.current });
    },
    works: (assetId, activityId, regionId, companyId) => {
      rememberConsultation();
      if (assetId) { openConstruction('industria', { tab: 'operaciones', assetId, companyId }, newsPausedForContext, inboxPausedForContext); return; }
      const technology = ({ eolica: 'eolica', solar: 'fotovoltaica', 'termica-gas': 'ciclo', hidroelectrica: 'hidraulica' } as Record<string, SiteKind>)[activityId ?? ''];
      openConstruction('industria', { tab: technology ? 'construccion' : 'operaciones', companyId,
        planning: technology && regionId ? { technology, regionId, capacity: CONSTRUCTION_CATALOG[technology].sizes[0] } : undefined }, newsPausedForContext, inboxPausedForContext);
    },
  };

  const legislativeActions = { state: gameState, onPropose: handleProposeBill, onArticle: handleOpenConstitution,
    onWithdraw: handleWithdrawBill, onMeet: handleMeet, onAdvance: handleAdvanceToVote };
  const ministryActions = { ...legislativeActions, onFinanceAction: setGameState, judicialNavigation, physicalNavigation, businessNavigation,
    onPickCandidate: handlePickCandidate, onScheduleMeeting: (id: string, diplomaticPartner?: string) =>
      openAppointmentAgenda(id, undefined, undefined, undefined, undefined, { diplomaticPartner }), onOpenRegionEconomy: handleOpenRegionEconomy,
    constructionControls: { update: setGameState, selectPoint: selectConstructionPoint, selectingPoint: !!constructionPoint, showDraft: setConstructionDraft,
      editRoute: setRouteEditor, geography: transportGeography, openTransport: handleOpenTransport, openTerritorial } };
  const closeCommitmentTarget = () => setCommitmentTarget(undefined);
  const exactBill = commitmentTarget?.kind === 'bill' ? commitmentDestination(gameState, commitmentTarget) : undefined;
  const ministryWindows = [
    ...(retainedMinistry?.window?.menu === 'ministerios' ? [{
      window: retainedMinistry.window, focus: retainedMinistry.focus, ministry: retainedMinistry.ministry,
      construction: retainedMinistry.construction, hidden: true,
    }] : []),
    ...consultationSources.flatMap(({ target, focus, ministry, construction }) => target?.menu === 'ministerios'
      ? [{ window: target, focus, ministry, construction, hidden: true }] : []),
    ...(openWindow?.menu === 'ministerios' ? [{
      window: openWindow, focus: windowFocusId, ministry: ministryFocus, construction: constructionFocus,
      hidden: sourceWindowBehindNews || constructionOnMap,
    }] : []),
  ];
  const ministerialRoutes = new Map(ministryWindows.map(route => [
    [route.window.id, route.focus, route.ministry?.sequence, route.construction?.sequence].join('/'), route,
  ]));
  const retainedKnowledge = newsOpen && newsReturn.current && isKnowledgeWindow(newsReturn.current.window)
    ? [{ target: newsReturn.current.window, focus: newsReturn.current.focus, region: newsReturn.current.region }]
    : [];
  // Keep the initiating views mounted so their tabs, filters and reading positions survive a contextual visit.
  const referenceWindows = new Map([
    ...consultationSources.map(source => ({ ...source, hidden: true })),
    ...retainedKnowledge.map(source => ({ ...source, hidden: true })),
    { target: openWindow, focus: windowFocusId, region: initialRegionSection, hidden: sourceWindowBehindNews },
  ].flatMap(source => {
    const target = source.target;
    if (!target || target.menu === 'estado' || target.menu === 'ministerios') return [];
    return [[[target.menu, target.id, source.focus, source.region].join('/'), { ...source, target }]] as const;
  }));
  const showMapReturn = consultationSources.length > 0 && !openWindow && (!profileId || profileSuspended) && !calendarOpen
    && !selectedPhysical && !selectedTransport && !territorialFocus && !constructionOnMap && (!newsOpen || newsPausedForContext);

  return (
    <LegislativeDrafts.Provider value={legislativeDrafts}>
    <CommitmentNavigation.Provider value={openCommitmentTarget}>
    <CommitmentPayment.Provider value={id => setGameState(state => payNegotiatedCommitment(state, id))}>
    <div className="relative h-screen w-screen overflow-hidden bg-mandate-canvas text-mandate-text">
      <main className="relative h-full w-full overflow-hidden">
        <WorldMap
          ref={mapRef}
          atlas={atlas}
          nations={gameState.nations}
          regionControllers={gameState.regionControllers ?? {}}
          playerNationId={gameState.playerNationId}
          selectedNationId={gameState.phase === 'title' ? gameState.playerNationId : selectedCountry?.id ?? null}
          selectedRegionId={gameState.phase === 'title' ? null : selectedRegionId}
          selectedCityId={selectedCityId}
          focusTarget={focusTarget}
          showRegionBorders={showRegionBorders}
          layers={mapLayers}
          theme={thematic}
          selectedPhysical={selectedPhysical}
          selectedTransportId={selectedTransportId}
          resourceProfile={resourceProfile}
          companies={featuredCompanies(gameState)}
          onSelectCompany={id => handleNewsReference({ kind: 'company', id })}
          personalProperties={propertyMarkers}
          onSelectPersonalProperty={handleOpenProperty}
          construction={gameState.construction}
          constructionDraft={constructionDraft}
          routeEditing={routeEditor && transportGeography && mapRouteOptions
            ? { editor: routeEditor, state: gameState, options: mapRouteOptions, geography: transportGeography } : undefined}
          isTitleMode={gameState.phase === 'title'}
          onZoomChange={setMapZoom}
          onSelectRegion={handleSelectRegionOnMap}
          onSelectCity={handleSelectCityOnMap}
          onSelectPhysical={handleOpenPhysical}
          onSelectInfrastructure={({ kind, id }) => kind === 'transport' ? handleOpenTransport(id) : handleOpenProject(id)}
          onConstructionPoint={constructionPoint && ((region, [lon, lat], coastal) => {
            setConstructionPoint(undefined);
            if (!region || region.nationId !== gameState.playerNationId
              || getRegionControllerId(region, gameState.regionControllers, gameState.nations) !== gameState.playerNationId) {
              constructionPoint(null);
              return;
            }
            constructionPoint({ regionId: region.parentRegionId ?? region.id,
              location: { lon, lat, coastal, provinceId: region.parentRegionId ? region.id : undefined } });
          })}
        />

        {gameState.phase === 'playing' && atlas && selectedTerritory && !selectedCityId && !selectedPhysical && !selectedTransport &&
          !openWindow && !calendarOpen && !newsOpen && !inPlenary && (
            (selectedCountry ? <CountryDetails
              country={selectedCountry}
              onOpenCountry={handleOpenCountry}
              onClose={() => setSelectedRegionId(null)}
            /> : <RegionDetails
              region={selectedTerritory}
              atlas={atlas}
              state={gameState}
              onOpenCountry={handleOpenCountry}
              onOpenRegion={handleOpenRegionEconomy}
              onOpenPhysical={handleOpenPhysical}
              infrastructureNavigation={infrastructureNavigation}
              onTerritorial={mapServiceRegionId && controlsServiceRegion(gameState, mapServiceRegionId, transportGeography)
                ? () => openTerritorial({ regionId: mapServiceRegionId, service: mapService }) : undefined}
              onClose={() => setSelectedRegionId(null)}
            />)
        )}

        {gameState.phase === 'playing' && saveResult !== 'saved' && (
          <p role="status" className="fixed inset-x-3 top-[calc(var(--hud-bar-height)+0.4rem)] z-40 mx-auto w-fit max-w-[calc(100%-1.5rem)] rounded border border-amber-400/70 bg-mandate-panel px-3 py-2 text-sm text-amber-100 shadow-lg">
            {saveResult === 'quota' ? 'El almacenamiento del navegador está lleno. La partida sigue en memoria.'
              : saveResult === 'unavailable' ? 'No se puede acceder al almacenamiento del navegador.'
                : 'No se ha podido escribir el guardado de campaña.'}
            {savedCampaign && ` Última copia guardada · ${formatCalendarDateShort(savedCampaign.currentDate)}.`}
          </p>
        )}

        {/* Unified Full-Width Top Bar: Nation + Stats + Map Controls + Real-Time Clock/Speed/Steps + News */}
        {gameState.phase === 'playing' && player && (
          <TopHudBar
            extraControl={DebugControl && <Suspense fallback={null}><DebugControl stateRef={latestGameStateRef}
              update={setGameState} stopClock={handleCancelFastForward} openCase={openJudicialCase} geography={transportGeography} /></Suspense>}
            finance={gameState.finance}
            economyBalanceDate={gameState.territorialEconomy?.history.monthly.at(-1)?.date}
            onFinance={() => handleSelectWindow({ menu: 'ministerios', id: 'hacienda' })}
            onOpenCountry={() => handleOpenCountry(player.id)}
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
            hideNewsTicker={inPlenary || Boolean(criticalNotice || gameState.campaignEnd)}
            dueEventsToday={inPlenary || criticalNotice || gameState.campaignEnd ? [] : hudEvents}
            meetingState={gameState}
            stoppedEarlyForEvent={gameState.stoppedEarlyForEvent}
            onBackToTitle={handleBackToTitle}
            onToggleRegionBorders={() => setMapLayers(previous => ({ ...previous, borders: !previous.borders }))}
            onZoomIn={() => mapRef.current?.zoomIn()}
            onZoomOut={() => mapRef.current?.zoomOut()}
            onResetCamera={() => mapRef.current?.resetCamera()}
            onJumpToRegion={handleShowRegion}
            onJumpToCity={handleShowCity}
            onToggleCalendar={toggleCalendar}
            onToggleNews={handleToggleNews}
            onOpenNews={handleOpenNews}
            onSetSimSpeed={handleSetSimSpeed}
            onStartFastForward={handleStartFastForward}
            onCancelFastForward={handleCancelFastForward}
            onDismissDueEvents={handleDismissDueEvents}
            onBeginAppointment={id => {
              const event = gameState.agenda.find(item => item.id === id);
              if (event) handleAgendaMeeting(event, 'begin');
            }}
            onOpenCalendarToToday={() => {
              setActiveMenu(null);
              setOpenWindow(null);
              setNewsOpen(false);
              setAgendaFocusDate(undefined);
              setAgendaDraft(undefined);
              setPersonalDraft(undefined);
              setCalendarOpen(true);
              handleDismissDueEvents();
            }}
            onOpenAgendaNote={date => {
              setActiveMenu(null);
              setOpenWindow(null);
              setNewsOpen(false);
              setAgendaDraft(undefined);
              setPersonalDraft(undefined);
              setAgendaFocusDate(date);
              setCalendarOpen(true);
            }}
            onCompleteAgendaNote={noteId => handleToggleAgendaNoteDone(noteId, true)}
            onPostponeAgendaNote={handlePostponeAgendaNote}
          />
        )}

        {gameState.phase === 'playing' && !inPlenary && <PrivateMessageNotice state={gameState} onOpen={() => {
          const visible = inboxOpen && !inboxPausedForContext;
          if (visible) {
            setInboxOpen(false);
            setInboxPausedForContext(false);
            return;
          }
          setInboxOpen(true);
          setInboxPausedForContext(false);
          const messages = inboxMessages(gameState);
          const newest = messages.find(message => !message.read && message.priority === 'importante')
            ?? messages.find(message => !message.read)
            ?? (messageId && messages.find(message => message.id === messageId))
            ?? messages[0];
          if (newest) handleOpenMessage(newest.id);
        }} />}

        {gameState.phase === 'playing' && inboxOpen && !inPlenary && <PrivateInbox
          state={gameState}
          selectedId={messageId}
          hidden={inboxPausedForContext}
          geography={transportGeography}
          sessionLayout={inboxSessionLayout}
          onSessionLayoutChange={handleInboxLayoutChange}
          onClose={() => { setInboxOpen(false); setInboxPausedForContext(false); }}
          onSelect={handleOpenMessage}
          onDelete={handleDeleteMessage}
          onHideInitiative={id => setGameState(previous => hideTerminalInitiative(previous, id))}
          onOpenProfile={id => {
            if (inboxOpen) setInboxPausedForContext(true);
            handleMeet(id);
          }}
          onReference={reference => handleNewsReference(reference, false, true)}
          onInitiativeAction={handleInitiativeAction}
          onConsiderInitiative={id => setGameState(previous => updateInitiative(previous, id, 'en consideración'))}
          onRejectInitiative={id => setGameState(previous => updateInitiative(previous, id, 'rechazada'))}
          onRequestMeeting={id => openAppointmentAgenda(id, undefined, undefined, undefined, undefined, { preserveInbox: true })}
          onAccept={id => setGameState(prev => acceptMessageInvitation(prev, id))}
          onDeclineAlternative={handleRemoveEvent}
        />}

        <Suspense fallback={<span role="status" className="sr-only">Abriendo panel…</span>}>
        {gameState.phase === 'playing' && calendarOpen && (
          <CalendarAgendaPanel
            state={gameState}
            draft={agendaDraft}
            personalDraft={personalDraft}
            focusDate={agendaFocusDate}
            focusEventId={agendaFocusEvent}
            onSchedulePersonal={(subject, slot, duration) => {
              const result = schedulePersonalActivity(latestGameStateRef.current, subject, slot.date, slot.slot, duration);
              if (!result.event) return result.reason;
              latestGameStateRef.current = result.state;
              setGameState(result.state);
              soundEngine.playOrderAdd();
            }}
            onFinishPersonalDraft={() => setPersonalDraft(undefined)}
            onPick={(preferredSlot, target, visibility) => setPersonSelection({ preferredSlot, target, visibility })}
            onRequest={(personId, request, replacesId) => {
              const response = requestAppointment(latestGameStateRef.current, personId, request, replacesId);
              latestGameStateRef.current = response.state;
              setGameState(response.state);
              return response;
            }}
            onAcceptProposal={id => {
              const current = latestGameStateRef.current;
              const next = acceptCounterOffer(current, id);
              if (next === current) return false;
              latestGameStateRef.current = next;
              setGameState(next);
              return true;
            }}
            onFinishDraft={() => setAgendaDraft(undefined)}
            onMeeting={handleAgendaMeeting}
            onProfile={handleMeet}
            onScheduleEvent={handleScheduleEvent}
            onRemoveEvent={handleRemoveEvent}
            onCreateNote={handleCreateAgendaNote}
            onUpdateNote={handleUpdateAgendaNote}
            onToggleNoteDone={noteId => handleToggleAgendaNoteDone(noteId)}
            onDeleteNote={handleDeleteAgendaNote}
            onMoveNoteNextWeek={handleMoveAgendaNoteNextWeek}
            onOpenLegislation={() => handleSelectWindow({ menu: 'estado', id: 'legislacion' })}
            onOpenConstitution={handleOpenConstitution}
            onOpenJudicialCase={openJudicialCase}
            onClose={closeCalendar}
          />
        )}

        {gameState.phase === 'playing' && newsOpen && (
          <NewsChroniclePanel
            state={gameState}
            articleId={newsArticleId}
            hidden={newsPausedForContext}
            onSelectArticle={setNewsArticleId}
            onReference={reference => handleNewsReference(reference, true)}
            onClose={handleCloseNews}
          />
        )}
        </Suspense>

        <Suspense fallback={<span role="status" className="sr-only">Abriendo sección…</span>}>
          {gameState.phase === 'playing' && Array.from(ministerialRoutes, ([instance, { window: target, hidden, ministry, construction, focus }]) => {
            const contextual = ministry?.ministryId === target.id ? ministry : undefined;
            return <div key={instance} hidden={hidden} className={hidden ? undefined : 'contents'}><MinistryPortfolioWindow
              ministryId={target.id}
              {...ministryActions}
              focusTab={contextual?.tab}
              treasurySection={contextual?.treasurySection}
              treasuryCreditor={contextual?.treasuryCreditor}
              treasurySpending={contextual?.treasurySpending}
              focusEmergency={contextual?.emergency}
              focusBudgetArea={contextual?.budgetArea}
              focusForeignCountry={contextual?.foreignCountry}
              focusForeignAction={contextual?.foreignAction}
              prepareForeignAgreement={contextual?.prepareForeignAgreement}
              economicProgram={contextual?.economicProgram}
              economicActivity={contextual?.economicActivity}
              economicRegion={contextual?.economicRegion}
              onThematic={showConsultationLayer}
              focusLawId={contextual?.lawId ?? focus}
              constructionFocus={construction}
              suspended={hidden}
              onClose={closeConsultation}
            /></div>;
          })}
          <div hidden={sourceWindowBehindNews} className={sourceWindowBehindNews ? undefined : 'contents'}>
          {gameState.phase === 'playing' && openWindow?.menu === 'estado' && player && (
            <StateFloatingWindow
              key={windowFocusId ?? 'estado'}
              sectionId={openWindow.id}
              focusPartyId={windowFocusId}
              state={gameState}
              onWithdraw={handleWithdrawBill}
              onMeet={handleMeet}
              onPickCandidate={handlePickCandidate}
              onAdvanceToVote={handleAdvanceToVote}
              onToggleCoalitionPartner={handleToggleCoalitionPartner}
              onCallSnapElections={handleCallSnapElections}
              onSubmitReform={handleProposeReform}
              onInterimState={id => setGameState(previous => appointInterimStateHolder(previous, id))}
              onInterimGovernment={id => setGameState(previous => confirmInterimGovernment(previous, id))}
              onOpenConstitution={handleOpenConstitution}
              onReference={handleNewsReference}
              onOpenCalendar={() => {
                setNewsOpen(false);
                setCalendarOpen(true);
              }}
              onClose={closeConsultation}
            />
          )}
          </div>
          {gameState.phase === 'playing' && Array.from(referenceWindows, ([key, { target, focus, region, hidden }]) => {
            const [subject, reading, itemId] = target.menu === 'indicadores' ? focus?.split(':') ?? [] : [];
            const activity = subject === 'economia' && reading === 'actividad' && itemId ? activityReferenceParts(itemId) : undefined;
            const development = subject === 'economia' && reading === 'factores-desarrollo';
            return <div key={key} hidden={hidden} className={hidden ? undefined : 'contents'}>
            {activity ? <EconomicActivityWindow state={gameState} navigation={businessNavigation} activityId={activity.activityId}
              regionalFocus={activity.regionId} suspended={hidden} onClose={closeConsultation} />
            : development ? <DevelopmentExplanation state={gameState} regionId={itemId} suspended={hidden} onClose={closeConsultation} />
            : target.menu === 'indicadores' ? (
            <NationStateWindow
              state={gameState}
              focusId={focus}
              suspended={hidden}
              onOpenRegion={handleOpenRegionEconomy}
              onOpenCompanyDirectory={() => openConsultationDestination({ menu: 'sociedad', id: 'empresas' })}
              onReference={followConsultationReference}
              onOpenPublicWorks={() => openConsultationDestination({ menu: 'territorio', id: 'obras-publicas' })}
              onOpenPublicOpinion={issueId => openConsultationDestination({ menu: 'sociedad', id: 'opinion-publica' }, issueId)}
              onOpenThematicLayer={showConsultationLayer}
              businessNavigation={businessNavigation}
              onClose={closeConsultation}
            />
          ) : target.menu === 'sociedad' && target.id === 'opinion-publica' ? (
            <PublicOpinionWindow
              state={gameState}
              focusId={focus}
              onMeet={handleMeet}
              onReference={followConsultationReference}
              onOpenOrganization={(sectionId, organizationId) =>
                openConsultationDestination({ menu: 'sociedad', id: sectionId }, organizationId)
              }
              onClose={closeConsultation}
            />
          ) : (
            <ReferenceWindow
              target={target}
              focusId={focus}
              state={gameState}
              atlas={atlas}
              onMeet={handleMeet}
              onSchedule={id => openAppointmentAgenda(id)}
              onShowRegion={item => { rememberConsultation(); handleShowRegion(item); }}
              onShowCity={city => { rememberConsultation(); handleShowCity(city); }}
              onOpenThematicLayer={showConsultationLayer}
              physicalNavigation={physicalNavigation}
              infrastructureNavigation={infrastructureNavigation}
              businessNavigation={businessNavigation}
              initialRegionSection={region}
              onTerritorial={id => {
                if (controlsServiceRegion(gameState, id, transportGeography)) openTerritorial({ regionId: id });
              }}
              onClose={closeConsultation}
            />
          )}</div>;
          })}
          {gameState.phase === 'playing' && territorialFocus && <TerritorialDecision focus={territorialFocus} state={gameState}
            geography={transportGeography} update={setGameState} close={() => setTerritorialFocus(undefined)} />}
          {gameState.phase === 'playing' && selectedPhysical && gameState.territorialEconomy?.resources &&
            <PhysicalDetailWindow key={selectedPhysical.kind + selectedPhysical.id} target={selectedPhysical} atlas={atlas}
              territorial={gameState.territorialEconomy} navigation={physicalNavigation} onClose={() => setSelectedPhysical(undefined)} />}
          {gameState.phase === 'playing' && selectedTransport &&
            <TransportDetailWindow key={selectedTransport.id} asset={selectedTransport} network={transportAssets} state={gameState}
              atlas={atlas} geography={transportGeography} onClose={() => setSelectedTransportId(undefined)} onRegion={handleOpenRegionInfrastructure}
              onLocate={() => handleLocateTransport(selectedTransport)}
              onOperations={() => {
                rememberConsultation();
                openConstruction('transporte', { tab: 'operaciones', assetId: selectedTransport.id }, newsPausedForContext, inboxPausedForContext);
              }}
              onProject={handleOpenProject} />}
        </Suspense>
        {gameState.phase === 'playing' && showMapReturn && <button type="button" className="map-control absolute left-5 top-[calc(var(--hud-panel-top)+7rem)] z-20 flex items-center gap-2 px-3 py-2 text-sm"
          data-map-ui="true" onClick={closeConsultation}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver a la consulta
        </button>}
        <div id="construction-route-toolbar" className={routeEditor ? 'fixed inset-x-3 top-[calc(var(--hud-bar-height)+1rem)] z-30 mx-auto w-fit max-w-[calc(100%-1.5rem)]' : 'hidden'} />
        {constructionPoint && <div className="fixed inset-x-0 top-[calc(var(--hud-bar-height)+1rem)] z-30 mx-auto w-fit rounded border border-mandate-accent bg-mandate-panel px-3 py-2 text-sm shadow-lg"
          data-map-ui="true" role="region" aria-label="Selección de emplazamiento">
          <span role="status">Selecciona un punto en el mapa.</span>
          <button type="button" className="map-control ml-3 px-2 py-1" onClick={() => setConstructionPoint(undefined)}>Cancelar selección</button>
        </div>}

        {gameState.phase === 'playing' && personSelection && <Suspense fallback={null}>
          <ReferenceWindow
            target={{ menu: 'sociedad', id: 'personalidades' }}
            state={gameState}
            atlas={atlas}
            selection={{ label: selectionPost ? `Seleccionar candidato · ${selectionPost}` : 'Elegir interlocutor', target: selectionTarget }}
            onMeet={personId => {
              const existing = gameState.agenda.find(event => event.status === 'pending' && event.meeting?.personId === personId);
              openAppointmentAgenda(personId, existing, personSelection.target, personSelection.preferredSlot, personSelection.visibility);
            }}
            onProfile={handleMeet}
            onShowRegion={handleShowRegion}
            onShowCity={handleShowCity}
            onClose={() => setPersonSelection(undefined)}
          />
        </Suspense>}

        {gameState.phase === 'playing' && meetingPerson && meetingAppointment && <Suspense fallback={null}>
          <PoliticalAudience key={meetingAppointment.id} state={gameState} contact={meetingPerson} appointment={meetingAppointment}
          update={setGameState} onProfile={handleMeet} profileOpen={!!profileId}
          suspended={profileSuspended || calendarOpen && !!personalDraft || consultationSources.some(source => source.meetingId === meetingAppointment.id)}
          onProduct={(product, partner, direction) => openProductionTrade(product, partner, meetingAppointment.id, direction)}
          onPersonalActivity={openPersonalAgenda}
          onAction={(action, subject) => {
            const count = meetingTurns(meetingAppointment).length;
            setGameState(prev => {
              const active = activeAppointment(prev, meetingPerson.id);
              return active?.id === meetingAppointment.id && meetingTurns(active).length === count
                ? holdMeeting(prev, meetingPerson.id, action, subject) : prev;
            });
            soundEngine.playSelect();
          }}
          onFinanceConfirm={confirmation => {
            const result = confirmFinanceMeeting(latestGameStateRef.current, meetingPerson.id, confirmation);
            if (result.error) return result.error;
            latestGameStateRef.current = result.state;
            setGameState(result.state);
            soundEngine.playOrderAdd();
          }}
          onClose={() => {
            if (meetingReviewId) setMeetingReviewId(undefined);
            else setMeetingPersonId(undefined);
          }}
          onFinish={() => {
            const current = latestGameStateRef.current;
            const finished = finishAppointment(current, meetingAppointment.id);
            if (finished === current) return;
            const result = advanceRealTimeMinutes(finished, 0, transportGeography);
            latestGameStateRef.current = result.nextState;
            setGameState(result.nextState);
            setFastForward(null);
            setSimSpeed(0);
            setMeetingReviewId(meetingAppointment.id);
            setMeetingPersonId(undefined);
          }} /></Suspense>}
        {gameState.phase === 'playing' && profile && <Suspense fallback={null}><PersonalityProfile key={profile.id}
          state={gameState} person={profile} update={setGameState} meetingVisible={meetingPersonId === profile.id} suspended={profileSuspended}
          onClose={() => {
            if (agendaProfileReview) setAgendaProfileReview(false);
            else setProfileId(undefined);
          }}
          onReference={reference => {
            const destination = newsReferenceDestination(gameState, reference);
            if (destination && 'window' in destination) rememberConsultation(false, profile.id);
            handleNewsReference(reference);
          }}
          onProperty={handleOpenProperty} onPersonalActivity={openPersonalAgenda}
          onSchedule={appointment => openAppointmentAgenda(profile.id, appointment)}
          onMeeting={event => handleAgendaMeeting(event, 'begin')}
          onAccept={id => setGameState(prev => acceptCounterOffer(prev, id))}
          onCancelMeeting={handleRemoveEvent} onDismiss={() => setGameState(prev => dismissContact(prev, profile.id))} /></Suspense>}
        {gameState.phase === 'playing' && commitmentTarget && <Suspense fallback={null}>
          {commitmentTarget.kind === 'allocation' && <MinistryPortfolioWindow {...ministryActions}
            key={`${commitmentTarget.ministryId}/${commitmentTarget.area}`} ministryId={commitmentTarget.ministryId}
            budgetFocus={commitmentTarget} modal onClose={closeCommitmentTarget}
            onMeet={id => { closeCommitmentTarget(); handleMeet(id); }}
            onScheduleMeeting={id => { closeCommitmentTarget(); openAppointmentAgenda(id); }}
            onPickCandidate={target => { closeCommitmentTarget(); handlePickCandidate(target); }}
          />}
          {exactBill?.kind === 'bill' && (exactBill.archived
            ? <LawHistoryWindow state={gameState} lawId={exactBill.lawId} billId={exactBill.billId} onClose={closeCommitmentTarget} />
            : <LawDossier {...legislativeActions} lawId={exactBill.lawId} onClose={closeCommitmentTarget} />)}
        </Suspense>}
        {gameState.phase === 'playing' && propertyId && <Suspense fallback={null}>
          <PropertyDetail key={propertyId} id={propertyId} state={gameState} suspended={profileSuspended} onClose={() => setPropertyId(undefined)}
            onLocate={handleLocateProperty} onSchedule={openPersonalAgenda} transact={transactProperty} />
        </Suspense>}

        {gameState.phase === 'playing' && breakParty && <PactWarning state={gameState} party={breakParty}
          onCancel={() => setBreakPartyId(null)} onConfirm={() => {
            setGameState(prev => prev.politics.coalitionPartyIds.includes(breakParty.id) ? changeGovernmentPact(prev, breakParty.id) : prev);
            setBreakPartyId(null);
          }} />}
        {gameState.phase === 'playing' && inPlenary && !criticalNotice && !judicialFocus && !gameState.campaignEnd && <PlenarySession state={gameState}
          cast={id => setGameState(prev => castPlenaryVote(prev, id))}
          acknowledge={id => setGameState(prev => acknowledgeVote(prev, id))} />}

        {gameState.phase === 'playing' && (
          <div className="game-bottom-bar pointer-events-none fixed inset-x-0 bottom-0 z-20 grid items-end gap-x-6 gap-y-2 bg-linear-to-t from-mandate-canvas via-mandate-canvas/95 to-transparent px-3 pt-5 pb-3.5 sm:px-5">
            {player && <LeaderBadgeCard
              leader={gameState.leader}
              nation={player}
              state={gameState}
              mapLegend={thematic && !constructionPoint && !routeEditor && <MapThemeLegend theme={thematic} nation={player.name} />}
              onOpenNews={handleOpenNews}
              onOpenProfile={handleMeet}
            />}
            <MinistryDock
              state={gameState}
              activeMenu={activeMenu}
              openWindow={openWindow}
              onSelectMenu={handleSelectMenu}
              onSelectWindow={handleSelectWindow}
              mapLayers={mapLayers}
              thematic={thematicId}
              onThematic={setThematicId}
              hasPhysicalLayers={!!resourceProfile}
              onChangeMapLayers={setMapLayers}
            />
          </div>
        )}
      </main>

      {gameState.phase === 'playing' && criticalNotice && !judicialFocus && <CriticalPauseNotice key={criticalNotice.id} event={criticalNotice}
        acknowledge={() => acknowledgeCritical(criticalNotice.id)} open={criticalNotice.judicialCaseId || criticalNotice.critical?.reference ? () => {
          acknowledgeCritical(criticalNotice.id);
          if (criticalNotice.judicialCaseId) openJudicialCase(criticalNotice.judicialCaseId);
          else if (criticalNotice.critical?.reference) handleNewsReference(criticalNotice.critical.reference);
        } : undefined} />}
      {gameState.phase === 'playing' && gameState.campaignEnd && !criticalNotice && <CampaignEndDialog state={gameState} onTitle={handleBackToTitle}
        onCase={openJudicialCase} suspended={!!judicialFocus || !!profile} />}
      {gameState.phase === 'playing' && judicialFocus && <JudicialCaseWindow key={judicialFocus} state={gameState} id={judicialFocus}
        close={() => setJudicialFocus(undefined)} navigation={judicialNavigation} />}

      {/* Title Screen Overlay over Live World Map */}
      {gameState.phase === 'title' && (
        <TitleOverlay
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
          onSelectNation={handleSelectStartOption}
          onSelectRole={handleSelectStartOption}
          onSelectParty={handleSelectStartOption}
          onStartGame={handleStartGame}
          onContinueSaved={handleContinueSaved}
          onDeleteSaved={handleDeleteSaved}
        />
      )}
    </div>
    </CommitmentPayment.Provider>
    </CommitmentNavigation.Provider>
    </LegislativeDrafts.Provider>
  );
}
