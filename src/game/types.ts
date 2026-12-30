import type { CivicIssue } from './issues';
import type { TerritorialEconomy } from './economy/types';
import type { PersonalityCategory } from './personalities';

export type { CivicIssue } from './issues';

export type ContinentId = 'africa' | 'america-del-norte' | 'america-del-sur' | 'antartida' | 'asia' | 'europa' | 'oceania';

export type GeopoliticalRegion =
  | 'Europa Occidental'
  | 'Europa Oriental'
  | 'América del Norte'
  | 'América Latina'
  | 'Oriente Medio'
  | 'África del Norte'
  | 'África Subsahariana'
  | 'Asia Oriental'
  | 'Asia Meridional'
  | 'Sudeste Asiático'
  | 'Asia Central'
  | 'Oceanía';

export type DiplomaticBloc =
  | 'OTAN / UE'
  | 'OTAN'
  | 'BRICS+'
  | 'ASEAN'
  | 'CELAC'
  | 'Unión Africana'
  | 'Liga Árabe'
  | 'No Alineados';

export interface Nation {
  /** ISO-3166-1 numeric 3-digit string matching map region data (e.g. "724" for Spain) */
  id: string;
  name: string;
  territoryName: string;
  capital: string;
  /** Reference continent for the country or territory in the geographic catalog. */
  continentId: ContinentId | null;
  region: GeopoliticalRegion;
  bloc: DiplomaticBloc;
  ideology: string;
  /** Nation ID that currently controls this territory (defaults to own id) */
  controllerId: string;
  /** Map fill color in political view */
  color: string;
  /** Annual GDP in billions USD */
  gdp: number;
  /** Annualized GDP growth % */
  gdpGrowth: number;
  /** Population in millions */
  population: number;
  /** Liquid state reserves in billions USD */
  treasury: number;
  /** Public debt as % of GDP */
  debtRatio: number;
  /** Annual inflation % */
  inflation: number;
  /** 0 - 100 */
  stability: number;
  /** 0 - 100 */
  military: number;
  /** 0 - 100 */
  technology: number;
  /** 0 - 100 */
  prestige: number;
  traits: string[];
}

export interface CustomNationFlag {
  svg: string;
  title: string;
  historicalContext: string;
  symbolismSummary?: string;
  adoptedDate: string;
}

export interface MapRegionMeta {
  /** Stable unique region ID (e.g. "ES-CE", "ES-ML", "ES-ANDALUCIA") */
  id: string;
  /** Spanish display name of the region / province / state / autonomous city */
  name: string;
  /** Original parent country ISO-3 numeric ID (e.g. "724" for Spain) */
  nationId: string;
  /** Parent region of a province. First-level divisions have no parent region. */
  parentRegionId?: string;
  /** Geographic center longitude */
  lon: number;
  /** Geographic center latitude */
  lat: number;
  /** Angular bounding-box span in degrees */
  span: number;
  /** Approximate area in square km */
  areaKm2: number;
  /** The source geometry has collapsed to a point at the atlas resolution. */
  mapPoint?: boolean;
}

export interface MapCity {
  id: string;
  name: string;
  /** Region in the atlas containing this city's location. */
  regionId: string;
  /** Province containing this city when that level exists. */
  provinceId?: string;
  provincialCapital?: boolean;
  referencePopulation?: number;
  /** Nation or territory whose capital or administrative seat this city represents. */
  capitalOfNationId?: string;
  lon: number;
  lat: number;
  /** Size of the local marker when known. */
  size?: 'grande' | 'mediana' | 'pequeña';
}

export type TimeAdvanceStep = 'day' | 'week' | 'month';

export type SimulationSpeed = 0 | 1 | 2 | 3;

export type WorldEventScope = 'nacional' | 'mundial';

export type WorldEventCategory =
  | 'politica'
  | 'economia'
  | 'diplomacia'
  | 'sociedad'
  | 'seguridad';

export interface SimulatedNewsEvent {
  id: string;
  /** Real Gregorian calendar date YYYY-MM-DD */
  date: string;
  /** 24h clock timestamp HH:MM */
  time: string;
  scope: WorldEventScope;
  category: WorldEventCategory;
  headline: string;
  summary: string;
  /** Primary nation ISO-3 numeric ID (e.g. "724" for Spain) */
  nationId: string;
  nationName: string;
  /** Concise parameter impact labels (e.g. "Estabilidad +1", "Inflación -0.2%") */
  impacts: string[];
  sourceOrganizationId?: string;
  /** Datos públicos fijados al publicar. No intervienen en la selección de sucesos ni en sus efectos. */
  editorial?: NewsEditorialDetail;
  editorialTone?: 'favorable' | 'critica' | 'informativa';
  /** Coverage of an allocation with its own publication frequency. */
  budgetAnnouncement?: true;
  references?: NewsReference[];
  issueChanges?: IssueChange[];
  popularityChange?: number;
  popularityLimited?: boolean;
  revelation?: { date: string; period?: ReportedPeriod };
  relatedNewsId?: string;
  certainty?: 'rumor';
  historical?: boolean;
  priority?: 'alta';
  organizationReactions?: OrganizationReaction[];
  reaction?: { date: string; time: string; issueChanges: IssueChange[]; popularityChange: number; organizationReactions?: OrganizationReaction[] };
}

export interface NewsEditorialDetail {
  /** Titular de lectura cuando el original sirve también de clave de generación o se usa en otro canal. */
  headline?: string;
  lead?: string;
  paragraphs?: string[];
  facts?: { label: string; value: string; source: string }[];
  /** Referencias precisas de lectura. Las originales siguen sirviendo a los demás consumidores. */
  context?: NewsReference[];
  /** null identifica una noticia institucional, colectiva o sin protagonista personal. */
  protagonistId?: string | null;
}

export interface ReportedPeriod {
  from: string;
  to?: string;
  approximate?: true;
}

export type NewsReference =
  | { kind: 'person' | 'organization' | 'party' | 'ministry' | 'nation' | 'law' | 'region' | 'facility' | 'deposit' | 'resource' | 'city' | 'transport' | 'project' | 'constitutional-article' | 'constitutional-reform' | 'company' | 'economic-activity'; id: string }
  | { kind: 'ministry-budget' | 'ministry-tab' | 'nation-subject'; id: string }
  | { kind: 'territorial-service'; id: string }
  | { kind: 'judicial-case'; id: string }
  | { kind: 'legislative-file' | 'commitment' | 'agenda-event' | 'treasury-section' | 'region-employment' | 'interior-incident'; id: string }
  | { kind: 'treasury-creditor' | 'treasury-spending' | 'trade-agreement' | 'news-article'; id: string }
  | { kind: 'treasury-creditor' | 'treasury-spending' | 'news-article'; id: string }
  | { kind: 'commitments'; id: 'presidencia' }
  | { kind: 'issue'; id: CivicIssue };

export interface IssueChange {
  issue: CivicIssue;
  attention: number;
  satisfaction: number;
}

export interface OrganizationReaction {
  organizationId: string;
  value: number;
  reason: string;
}

export type RepercussionKind = 'declaracion' | 'entrevista' | 'reunion' | 'escandalo' | 'ley' | 'presupuesto' | 'economia' | 'obra' | 'reforma';

export interface PendingRepercussion {
  id: string;
  title: string;
  date: string;
  minute: number;
  budgetChange?: { scope: string; baseline: number; closesOn: string };
  policyId?: string;
  changes?: IssueChange[];
  publicity?: { id: string; value: number; days: number };
  relationships?: { personId: string; owner?: import('./relationships').RelationshipOwner; value: number; days: number; detail?: string; reference?: NewsReference }[];
  organizationReactions?: { id: string; days: number; entries: OrganizationReaction[] };
  ideologyInfluence?: { axis: 'economic' | 'social'; value: number; days: number };
  scandal?: { label: string; severity: number };
  references?: NewsReference[];
  relatedNewsId?: string;
  coverage?: { headline: string; summary: string; category: WorldEventCategory; always?: boolean; certainty?: 'rumor'; editorial?: NewsEditorialDetail };
}

export interface PopularityRepercussion {
  id: string;
  title: string;
  date: string;
  time: string;
  delta: number;
  newsId?: string;
  limited?: boolean;
}

export type ScheduledEventKind =
  | 'reunion'
  | 'votacion_ley'
  | 'votacion_constitucional'
  | 'cumbre'
  | 'elecciones'
  | 'evento';

export type MeetingSlot = 'manana' | 'tarde';
export type MeetingVisibility = 'publica' | 'discreta';
export interface AppointmentTarget { portfolioId?: string; postId?: string }
export interface ExtraordinaryMeeting { incidentId: string; topicId: string }

export interface ScheduledEvent {
  id: string;
  /** Real Gregorian calendar date YYYY-MM-DD */
  date: string;
  title: string;
  kind: ScheduledEventKind;
  /** Optional notes, participants, or legislative summary */
  notes?: string;
  /** When true, multi-day simulation (week/month) pauses upon reaching this exact day */
  pauseOnReach: boolean;
  status: 'proposed' | 'pending' | 'active' | 'completed' | 'cancelled';
  /** Extensible hook for future systems (lawId, characterId, nationId, etc.) */
  linkedEntityId?: string;
  meeting?: { personId: string; slot: MeetingSlot; visibility: MeetingVisibility; replacesId?: string; target?: AppointmentTarget; custodyCaseId?: string;
    owner?: import('./relationships').RelationshipOwner; availableOn?: string; extraordinary?: ExtraordinaryMeeting;
    foreignOffer?: import('./diplomacy/agreements').InternationalTerms;
    diplomaticPartner?: string;
    tradeIntent?: import('./exchange/types').TradeIntent;
    duration?: import('./meetingSession').MeetingDuration; session?: import('./meetingSession').MeetingSession };
  personalActivity?: import('./wellbeing/activityTypes').PersonalActivity;
  judicialCaseId?: string;
  agendaNoteId?: string;
  critical?: import('./interruptions').CriticalContext;
  recordedConduct?: { personId: string; regionId: string; category: import('./justice/cases/types').JudicialCategory };
  closedOn?: string;
}

export interface AgendaNote {
  id: string;
  /** Monday ISO date (YYYY-MM-DD) of the week this note belongs to */
  weekStart: string;
  text: string;
  done: boolean;
  /** Optional ISO date (YYYY-MM-DD) for an automatic reminder in the shared agenda */
  reminderDate?: string;
  /** Linked ScheduledEvent ID in state.agenda while an alert is active */
  reminderEventId?: string;
  createdOn: string;
}

export interface PrivateMessage {
  id: string;
  initiativeId?: string;
  senderPost?: string;
  topic: string;
  senderId: string;
  date: string;
  title: string;
  body: string;
  publicNews?: string[];
  briefing?: {
    period?: string;
    facts?: import('./initiativeTypes').InitiativeFact[];
    /** Comparación histórica que utiliza Gabinete para espaciar informes repetidos. */
    comparison?: { issue: string; otherLines: string };
  };
  references?: NewsReference[];
  read?: boolean;
  deleted?: boolean;
  priority?: 'importante';
  approval?: number;
  polling?: number;
  invitation?: { date: string; slot: MeetingSlot; visibility: MeetingVisibility; appointmentId?: string; extraordinary?: ExtraordinaryMeeting;
    duration?: import('./meetingSession').MeetingDuration; proposalId?: string };
}

export type PlayerPoliticalRole = 'gobierno' | 'oposicion';

export type PartyScope = 'nacional' | 'autonomico';

export interface PoliticalParty {
  id: string;
  acronym: string;
  name: string;
  color: string;
  ideology: string;
  logoUrl?: string;
  /** -100 (izquierda) to +100 (derecha) */
  axis: number;
  /** -100 (centralista) to +100 (autonomista / soberanista) */
  territorialAxis: number;
  scope: PartyScope;
  /** Constituency IDs where regional parties run (omitted for nationwide parties) */
  regions?: string[];
  leaderName: string;
  leaderGender: 'm' | 'f';
  leaderHairColor: string;
  leaderTieColor: string;
  /** True only for the actual incumbent governing party at scenario start */
  isIncumbent: boolean;
  /** Major national party displayed on campaign setup (incumbent in Government mode; others in Opposition mode) */
  playableAtStart: boolean;
  /** Current national voting intention % (0 - 100) */
  pollingShare: number;
  /** Current seats in the Congreso de los Diputados (sum = 350) */
  seats: number;
  /** Starting bilateral affinity. Consult the common relationship calculation for the current value. */
  relationWithPlayer: number;
  relationshipModifiers?: OpinionModifier[];
}

export interface ConstituencyDefinition {
  id: string;
  name: string;
  seats: number;
  /** Share of Spanish national electorate (sums to 1.0) */
  electorateWeight: number;
  /** Regional strength multipliers per party ID */
  partyMultipliers: Record<string, number>;
}

export interface ConstituencyElectionResult {
  constituencyId: string;
  constituencyName: string;
  totalSeats: number;
  voteShareByParty: Record<string, number>;
  seatsByParty: Record<string, number>;
}

export interface ElectionRecord {
  id: string;
  /** Real Gregorian Sunday YYYY-MM-DD */
  date: string;
  legislatureNumber: number;
  turnoutPct: number;
  calledEarly: boolean;
  voteShareByParty: Record<string, number>;
  seatsByParty: Record<string, number>;
  seatDeltaByParty: Record<string, number>;
  constituencyResults: ConstituencyElectionResult[];
  winningPartyId: string;
}

export interface PoliticalSystemState {
  /** The share contribution currently carried into the polls by public opinion. */
  opinionSwing?: { partyId: string; value: number };
  chamberName: string;
  totalSeats: number;
  absoluteMajority: number;
  electoralThresholdPct: number;
  mandateYears: number | null;
  legislatureNumber: number;
  legislatureStartDate: string;
  /** Ordinary election date when the Constitution provides for one. */
  nextScheduledElectionDate: string | null;
  /** Active election day when early elections are called or campaign is underway */
  calledElectionDate: string | null;
  playerRole: PlayerPoliticalRole;
  playerPartyId: string;
  rulingPartyId: string;
  /** Party IDs supporting the Government (always includes rulingPartyId first) */
  coalitionPartyIds: string[];
  brokenPactIds: string[];
  censure: { sponsorId: string; date: string } | null;
  lastCensureDate?: string;
  /** True right after an election until the player confirms the new legislature's government */
  parties: PoliticalParty[];
  lastElection: ElectionRecord;
  electionHistory: ElectionRecord[];
}

export interface LeaderProfile {
  name: string;
  title: string;
  party: string;
  partyId: string;
  partyAcronym: string;
  partyColor: string;
  gender: 'm' | 'f';
  hairColor: string;
  tieColor: string;
  /** Approval rating 0 - 100 */
  popularity: number;
}

export type GamePhase = 'title' | 'playing';

export type ContactTrait = 'pragmatismo' | 'conviccion' | 'orgullo' | 'dialogo';
export type MeetingAction =
  | 'escuchar' | 'cafe' | 'adular' | 'pedir' | 'negociar' | 'chantajear'
  | 'sobornar' | 'condecorar' | 'entrevista' | 'calmar' | 'familia' | 'investigar' | 'nombrar' | 'afiliar'
  | Exclude<import('./conversationCatalog').ConversationAction, 'explicar'>
  | import('./finance/negotiation').FinanceMeetingAction;

export interface OpinionModifier {
  id: string;
  label: string;
  value: number;
  detail?: string;
  expiresOn?: string;
  fadesFrom?: string;
  /** Direct relationship contributions are distinct from the aggregate of ordinary public reactions. */
  relationship?: true;
  relationshipPlayerId?: string;
  /** Structural reference row (e.g. starting scale baseline of 50) shown in neutral tone without +/- sign. */
  baseline?: true;
  reference?: NewsReference;
}

export interface MeetingEntry {
  date: string;
  action: MeetingAction;
  reply: string;
  success: boolean;
  billId?: string;
  meetingId?: string;
  socialChange?: number;
}

export interface ContactPost {
  postId: string;
  kind: PoliticalContact['kind'];
  affiliationId: string;
  role: string;
  portfolioId?: string;
}

export interface ElectorateIdeology {
  economic: number[];
  social: number[];
  history: { date: string; economic: number; social: number }[];
}
export interface ForeignOffice {
  nationId: string;
  headOfState?: string;
  headOfGovernment?: string;
}

export type PolicyImpact = Record<'inflation' | 'gdpGrowth' | 'stability' | 'technology', number>;

export interface PoliticalContact {
  residenceId?: string;
  id: string;
  kind: 'social' | 'parlamentario' | 'familia' | 'ministro' | 'director' | 'asesor' | 'reserva' | 'personalidad';
  /** A post has successive holders; the person's id follows them between jobs. */
  postId: string | null;
  familyRole?: string;
  nameParts?: Omit<import('./naming/types').PersonalName, 'name'>;
  deceased?: true;
  /** Points to the current custody interval in judicialCases. */
  custodyCaseId?: string;
  formerMinister?: true;
  publicReserveSince?: string;
  formerAdvisor?: boolean;
  partyId?: string;
  organizationIds?: string[];
  nationId?: string;
  profession?: string;
  previousPost?: ContactPost;
  retiredOn?: string;
  lastPartyInvite?: string;
  lastFamilyMeetingOn?: string;
  dismissal?: { date: string; reply: string };
  foreignOffice?: { asOf: string; offices: ForeignOffice[] };
  publicProfile?: { categories: PersonalityCategory[]; interests: CivicIssue[] };
  /** Entity tied to the current post. Membership is stored separately. */
  affiliationId: string;
  name: string;
  gender: 'm' | 'f';
  hairColor: string;
  tieColor: string;
  complexion: number;
  glasses: boolean;
  hairStyle: number;
  axis: number;
  /** -100 progressive/secular to +100 conservative/confessional. */
  socialAxis: number;
  age: number;
  faith: string;
  trait: ContactTrait;
  influence: number;
  charisma: number;
  competence: number;
  integrity: number;
  ambition: number;
  wellbeing?: import('./wellbeing/model').PersonalWellbeing;
  role: string;
  portfolioId?: string;
  /** Personal starting affinity. Current opinion is calculated from its modifiers. */
  trust: number;
  modifiers: OpinionModifier[];
  interactions: MeetingEntry[];
  lastMeeting?: { date: string; reply: string; meetingId?: string; action?: MeetingAction | 'explicar' | 'explicacion' };
}

export interface BillText {
  taxAction?: 'crear' | 'modificar' | 'suprimir';
  lawId: string;
  amended: boolean;
  /** Amount or variant index. Omitted in saves created before adjustable measures. */
  value?: number;
  provisions?: Record<string, number>;
  previousProvisions?: Record<string, number>;
}

export interface PendingBill extends BillText {
  id: string;
  introduced: string;
  voteDate: string;
  pledges: string[];
  originalValue?: number;
}

export interface Division {
  yes: number;
  no: number;
  abstain: number;
}

export type VotingGroup = Pick<PoliticalParty, 'id' | 'name' | 'acronym' | 'axis' | 'color' | 'seats'>;

export interface VoteResult extends Division {
  byParty: Record<string, Division>;
  groups?: Record<string, Omit<VotingGroup, 'id' | 'seats'>>;
}

export interface BillRecord extends BillText {
  id: string;
  date: string;
  status: 'aprobada' | 'rechazada' | 'retirada';
  previousValue?: number;
  result?: VoteResult;
  popularityChange?: number;
  authority?: 'ejecutiva';
}

export interface CivicState {
  professionalAssessments?: Record<string, Record<string, string>>;
  version: 5;
  seed: number;
  nationId?: string;
  nextPersonNumber: number;
  corruption: { base: number; incidents: OpinionModifier[]; realByPerson?: Record<string, number> };
  plenary: { queue: string[]; result: BillRecord | import('./constitution/model').ReformRecord | null };
  president: {
    axis: number;
    socialAxis: number;
    charisma: number;
    modifiers: OpinionModifier[];
  };
  contacts: PoliticalContact[];
  attention: Record<CivicIssue, number>;
  satisfaction: Record<CivicIssue, number>;
  attentionTrend: Record<CivicIssue, number>;
  opinionWeek: { attention: Record<CivicIssue, number>; satisfaction: Record<CivicIssue, number> };
  pendingRepercussions: PendingRepercussion[];
  recentRepercussions: PopularityRepercussion[];
  messages: PrivateMessage[];
  nextAppointmentNumber: number;
  vacantPosts: Record<string, ContactPost>;
  policyExecution: Record<string, { ministryId: string; remaining: PolicyImpact; progress: number }>;
  ideology: ElectorateIdeology;
  /** Signed influence for future education, culture and media measures. Units are ideology points. */
  ideologyModifiers: (OpinionModifier & { axis: 'economic' | 'social' })[];
  performance: Pick<Nation, 'inflation' | 'gdpGrowth' | 'stability' | 'debtRatio'> & {
    unemployment?: number; supplyDifficulty?: number; energyDependencyShift?: number; environmentalShift?: number;
  };
  management?: import('./management/model').ManagementState;
  interlocution?: import('./interlocution').InterlocutionState;
  institutionalRelationships?: Record<string, OpinionModifier[]>;
  cabinet: Record<string, string>;
  organizations: Record<string, {
    mobilization: 'calma' | 'protesta' | 'huelga';
    until?: string;
    lastActionDate?: string;
    modifiers?: OpinionModifier[];
  }>;
  sectorUnions?: Record<string, import('./organizations').SectorUnion>;
  dossiers: Record<string, {
    dueDate: string;
    status: 'pendiente' | 'completo';
    finding?: string;
    leverage: number;
  }>;
  billNumber: number;
  bills: PendingBill[];
  enacted: Record<string, BillText>;
  history: BillRecord[];
}

export interface GameState {
  finance?: import('./finance/types').Finance;
  personalFinances?: import('./personalFinances').PersonalFinances;
  confidentialFacts?: Record<string, import('./confidentialFacts').ConfidentialFact>;
  transport?: import('./transport/services').TransportState;
  interior?: import('./interior/types').InteriorState;
  justice?: import('./justice/types').JusticeState;
  exterior?: import('./diplomacy/types').ForeignService;
  judicialCases?: import('./justice/cases/types').JudicialCase[];
  judicialMemory?: import('./justice/cases/types').JudicialPublicRecord[];
  judicialReviewOn?: string;
  campaignEnd?: import('./campaignEnd').CampaignEnd;
  territorialManagement?: import('./territory/orders').TerritorialManagement;
  exchange?: import('./exchange/types').Exchange;
  phase: GamePhase;
  /** Preserves the random sequence of campaigns saved under older starts. */
  scenarioId: string;
  /** Current real Gregorian calendar date YYYY-MM-DD */
  currentDate: string;
  /** Real-time simulation clock minutes elapsed in current day (0 - 1439) */
  minutesOfDay: number;
  /** Number of simulated days elapsed (Day 1 = scenario start date) */
  dayCount: number;
  playerNationId: string;
  leader: LeaderProfile;
  politics: PoliticalSystemState;
  constitution: import('./constitution/model').ConstitutionState;
  civic: CivicState;
  nations: Record<string, Nation>;
  territorialEconomy?: TerritorialEconomy;
  /** Sovereignty overrides keyed by the smallest territorial unit. Legacy parent keys are inherited. */
  regionControllers: Record<string, string>;
  construction?: import('./construction').ConstructionState;
  enterprises?: import('./enterprises/types').EnterpriseState;
  initiatives?: import('./initiativeTypes').InitiativeState;
  /** National agenda of scheduled meetings, law votes, elections, summits, and dates */
  agenda: ScheduledEvent[];
  meetingTimeUntil?: number;
  /** Weekly personal notes and optional linked reminders in the presidential pocket agenda */
  agendaNotes?: AgendaNote[];
  /** Events reached on the latest time advance awaiting player review */
  dueEventsToday: ScheduledEvent[];
  /** True when a week/month advance paused early because a blocking agenda date arrived */
  stoppedEarlyForEvent: boolean;
  /** Chronological feed of simulated national and world events (newest first) */
  newsFeed: SimulatedNewsEvent[];
  /** Unread dispatches since player last opened the Noticias panel */
  unreadNewsCount: number;
}
