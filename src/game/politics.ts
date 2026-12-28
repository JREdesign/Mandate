import { addDays, addMonths, getWeekdayIndex } from './calendar';
import { ideologyMean } from './ideology';
import { hashSeed } from './random';
import { partyPoliticalAlignment } from './relationships';
export { hashSeed } from './random';
import {
  ConstituencyDefinition,
  ConstituencyElectionResult,
  ElectionRecord,
  ElectorateIdeology,
  LeaderProfile,
  Nation,
  PlayerPoliticalRole,
  PoliticalParty,
  PoliticalSystemState,
  ScheduledEvent,
} from './types';

export const CONGRESS_TOTAL_SEATS = 350;
export const ABSOLUTE_MAJORITY_SEATS = 176;
export const ELECTORAL_THRESHOLD_PCT = 3;
export const LEGISLATURE_YEARS = 4;
/** Art. 42 LOREG: General elections are held 54 days after the dissolution decree */
export const SNAP_ELECTION_MIN_DAYS = 54;
/** Actual incumbent party holding the Presidency of the Government in Spain */
export const INCUMBENT_RULING_PARTY_ID = 'psoe';
export const DEFAULT_RULING_PARTY_ID = INCUMBENT_RULING_PARTY_ID;

export interface PartyTemplate {
  id: string;
  acronym: string;
  name: string;
  color: string;
  ideology: string;
  axis: number;
  territorialAxis: number;
  scope: 'nacional' | 'autonomico';
  regions?: string[];
  leaderName: string;
  leaderGender: 'm' | 'f';
  leaderHairColor: string;
  leaderTieColor: string;
  /** True only for the incumbent party currently in power */
  isIncumbent: boolean;
  /** Major national party shown in setup (incumbent in Government mode; others in Opposition mode) */
  playableAtStart: boolean;
  basePollingShare: number;
}

/**
 * 12 Spanish political parties spanning national and regional representation
 * in the Congreso de los Diputados (unicameral, Senado omitted).
 */
export const SPANISH_PARTIES_CATALOG: PartyTemplate[] = [
  {
    id: 'psoe',
    acronym: 'PSOE',
    name: 'Partido Socialista Obrero Español',
    color: '#d9363e',
    ideology: 'Socialdemocracia · Centro-izquierda',
    axis: -32,
    territorialAxis: 12,
    scope: 'nacional',
    leaderName: 'Alejandro Serrano',
    leaderGender: 'm',
    leaderHairColor: '#2d2b2e',
    leaderTieColor: '#9e252d',
    isIncumbent: true,
    playableAtStart: true,
    basePollingShare: 31.2,
  },
  {
    id: 'pp',
    acronym: 'PP',
    name: 'Partido Popular',
    color: '#2b74c7',
    ideology: 'Conservadurismo liberal · Centro-derecha',
    axis: 36,
    territorialAxis: -28,
    scope: 'nacional',
    leaderName: 'Carlos Mendoza',
    leaderGender: 'm',
    leaderHairColor: '#5c6066',
    leaderTieColor: '#1d4f8a',
    isIncumbent: false,
    playableAtStart: true,
    basePollingShare: 32.8,
  },
  {
    id: 'vox',
    acronym: 'VOX',
    name: 'Vox',
    color: '#5aa63c',
    ideology: 'Conservadurismo nacional · Derecha',
    axis: 76,
    territorialAxis: -82,
    scope: 'nacional',
    leaderName: 'Rodrigo Valdés',
    leaderGender: 'm',
    leaderHairColor: '#262426',
    leaderTieColor: '#3d702a',
    isIncumbent: false,
    playableAtStart: true,
    basePollingShare: 12.4,
  },
  {
    id: 'sumar',
    acronym: 'SUMAR',
    name: 'Movimiento Sumar',
    color: '#d93876',
    ideology: 'Progresismo ecosocial · Izquierda',
    axis: -58,
    territorialAxis: 34,
    scope: 'nacional',
    leaderName: 'Elena Morales',
    leaderGender: 'f',
    leaderHairColor: '#8d6c45',
    leaderTieColor: '#a62657',
    isIncumbent: false,
    playableAtStart: true,
    basePollingShare: 9.8,
  },
  {
    id: 'podemos',
    acronym: 'PODEMOS',
    name: 'Podemos',
    color: '#7c4ab8',
    ideology: 'Izquierda transformadora',
    axis: -74,
    territorialAxis: 42,
    scope: 'nacional',
    leaderName: 'Lucía Navarro',
    leaderGender: 'f',
    leaderHairColor: '#2e2422',
    leaderTieColor: '#5c338f',
    isIncumbent: false,
    playableAtStart: false,
    basePollingShare: 3.1,
  },
  {
    id: 'erc',
    acronym: 'ERC',
    name: 'Esquerra Republicana de Catalunya',
    color: '#e0a938',
    ideology: 'Soberanismo progresista catalán',
    axis: -48,
    territorialAxis: 84,
    scope: 'autonomico',
    regions: ['cataluna'],
    leaderName: 'Oriol Puig',
    leaderGender: 'm',
    leaderHairColor: '#3a3430',
    leaderTieColor: '#b58420',
    isIncumbent: false,
    playableAtStart: false,
    basePollingShare: 1.9,
  },
  {
    id: 'junts',
    acronym: 'JUNTS',
    name: 'Junts per Catalunya',
    color: '#2bb3a3',
    ideology: 'Independentismo liberal catalán',
    axis: 22,
    territorialAxis: 92,
    scope: 'autonomico',
    regions: ['cataluna'],
    leaderName: 'Jordi Casals',
    leaderGender: 'm',
    leaderHairColor: '#484542',
    leaderTieColor: '#1f877b',
    isIncumbent: false,
    playableAtStart: false,
    basePollingShare: 1.8,
  },
  {
    id: 'bildu',
    acronym: 'EH BILDU',
    name: 'Euskal Herria Bildu',
    color: '#88bf36',
    ideology: 'Izquierda soberanista vasca',
    axis: -70,
    territorialAxis: 88,
    scope: 'autonomico',
    regions: ['pais-vasco', 'navarra'],
    leaderName: 'Nerea Etxebarria',
    leaderGender: 'f',
    leaderHairColor: '#3e2d25',
    leaderTieColor: '#618c22',
    isIncumbent: false,
    playableAtStart: false,
    basePollingShare: 1.4,
  },
  {
    id: 'pnv',
    acronym: 'EAJ-PNV',
    name: 'Partido Nacionalista Vasco',
    color: '#268a4c',
    ideology: 'Nacionalismo vasco · Centro-derecha',
    axis: 16,
    territorialAxis: 68,
    scope: 'autonomico',
    regions: ['pais-vasco', 'navarra'],
    leaderName: 'Iñaki Aguirre',
    leaderGender: 'm',
    leaderHairColor: '#5e6266',
    leaderTieColor: '#1b6337',
    isIncumbent: false,
    playableAtStart: false,
    basePollingShare: 1.2,
  },
  {
    id: 'bng',
    acronym: 'BNG',
    name: 'Bloque Nacionalista Galego',
    color: '#5fa8d3',
    ideology: 'Nacionalismo gallego de izquierdas',
    axis: -52,
    territorialAxis: 64,
    scope: 'autonomico',
    regions: ['galicia'],
    leaderName: 'Brais Seoane',
    leaderGender: 'm',
    leaderHairColor: '#3b332d',
    leaderTieColor: '#3c7ca3',
    isIncumbent: false,
    playableAtStart: false,
    basePollingShare: 0.9,
  },
  {
    id: 'cc',
    acronym: 'CC',
    name: 'Coalición Canaria',
    color: '#d4b537',
    ideology: 'Nacionalismo canario · Centro',
    axis: 8,
    territorialAxis: 48,
    scope: 'autonomico',
    regions: ['canarias'],
    leaderName: 'Tania Santana',
    leaderGender: 'f',
    leaderHairColor: '#453127',
    leaderTieColor: '#a68b22',
    isIncumbent: false,
    playableAtStart: false,
    basePollingShare: 0.5,
  },
  {
    id: 'upn',
    acronym: 'UPN',
    name: 'Unión del Pueblo Navarro',
    color: '#345ea8',
    ideology: 'Foralismo navarro · Centro-derecha',
    axis: 32,
    territorialAxis: 14,
    scope: 'autonomico',
    regions: ['navarra'],
    leaderName: 'Javier Sanz',
    leaderGender: 'm',
    leaderHairColor: '#4a4d52',
    leaderTieColor: '#23427a',
    isIncumbent: false,
    playableAtStart: false,
    basePollingShare: 0.4,
  },
];

/**
 * 19 Autonomous Community & City constituencies summing to EXACTLY 350 seats
 * (faithful simplified aggregation of Spain's 52 provinces into 17 CCAA + Ceuta + Melilla).
 */
export const SPANISH_CONSTITUENCIES: ConstituencyDefinition[] = [
  {
    id: 'andalucia',
    name: 'Andalucía',
    seats: 61,
    electorateWeight: 0.178,
    partyMultipliers: { psoe: 1.07, pp: 1.06, vox: 1.18, sumar: 0.96, podemos: 0.95 },
  },
  {
    id: 'cataluna',
    name: 'Cataluña',
    seats: 48,
    electorateWeight: 0.155,
    partyMultipliers: {
      psoe: 1.14,
      pp: 0.44,
      vox: 0.62,
      sumar: 1.24,
      podemos: 0.85,
      erc: 7.4,
      junts: 6.9,
    },
  },
  {
    id: 'madrid',
    name: 'Comunidad de Madrid',
    seats: 37,
    electorateWeight: 0.145,
    partyMultipliers: { psoe: 0.92, pp: 1.24, vox: 1.12, sumar: 1.28, podemos: 1.1 },
  },
  {
    id: 'valencia',
    name: 'Comunidad Valenciana',
    seats: 33,
    electorateWeight: 0.106,
    partyMultipliers: { psoe: 1.02, pp: 1.08, vox: 1.22, sumar: 1.22, podemos: 0.92 },
  },
  {
    id: 'castilla-leon',
    name: 'Castilla y León',
    seats: 31,
    electorateWeight: 0.055,
    partyMultipliers: { psoe: 1.02, pp: 1.26, vox: 1.12, sumar: 0.68, podemos: 0.75 },
  },
  {
    id: 'galicia',
    name: 'Galicia',
    seats: 23,
    electorateWeight: 0.062,
    partyMultipliers: { psoe: 0.95, pp: 1.32, vox: 0.42, sumar: 0.94, podemos: 0.7, bng: 10.6 },
  },
  {
    id: 'castilla-mancha',
    name: 'Castilla-La Mancha',
    seats: 21,
    electorateWeight: 0.044,
    partyMultipliers: { psoe: 1.1, pp: 1.18, vox: 1.36, sumar: 0.68, podemos: 0.72 },
  },
  {
    id: 'pais-vasco',
    name: 'País Vasco',
    seats: 18,
    electorateWeight: 0.048,
    partyMultipliers: {
      psoe: 0.82,
      pp: 0.36,
      vox: 0.22,
      sumar: 0.96,
      podemos: 0.9,
      pnv: 20.5,
      bildu: 17.8,
    },
  },
  {
    id: 'canarias',
    name: 'Canarias',
    seats: 15,
    electorateWeight: 0.046,
    partyMultipliers: { psoe: 1.08, pp: 0.94, vox: 0.66, sumar: 0.96, podemos: 0.95, cc: 23.0 },
  },
  {
    id: 'aragon',
    name: 'Aragón',
    seats: 13,
    electorateWeight: 0.028,
    partyMultipliers: { psoe: 1.04, pp: 1.14, vox: 1.16, sumar: 1.06, podemos: 0.95 },
  },
  {
    id: 'murcia',
    name: 'Región de Murcia',
    seats: 10,
    electorateWeight: 0.03,
    partyMultipliers: { psoe: 0.84, pp: 1.24, vox: 1.68, sumar: 0.84, podemos: 0.78 },
  },
  {
    id: 'extremadura',
    name: 'Extremadura',
    seats: 9,
    electorateWeight: 0.024,
    partyMultipliers: { psoe: 1.22, pp: 1.12, vox: 1.1, sumar: 0.66, podemos: 0.72 },
  },
  {
    id: 'baleares',
    name: 'Islas Baleares',
    seats: 8,
    electorateWeight: 0.023,
    partyMultipliers: { psoe: 0.98, pp: 1.12, vox: 1.18, sumar: 1.32, podemos: 0.9 },
  },
  {
    id: 'asturias',
    name: 'Principado de Asturias',
    seats: 7,
    electorateWeight: 0.024,
    partyMultipliers: { psoe: 1.16, pp: 1.08, vox: 1.02, sumar: 1.26, podemos: 0.96 },
  },
  {
    id: 'navarra',
    name: 'Comunidad Foral de Navarra',
    seats: 5,
    electorateWeight: 0.014,
    partyMultipliers: {
      psoe: 0.88,
      pp: 0.56,
      vox: 0.45,
      sumar: 1.08,
      podemos: 0.88,
      upn: 36.0,
      bildu: 12.2,
      pnv: 6.0,
    },
  },
  {
    id: 'cantabria',
    name: 'Cantabria',
    seats: 5,
    electorateWeight: 0.013,
    partyMultipliers: { psoe: 1.06, pp: 1.26, vox: 1.12, sumar: 0.78, podemos: 0.72 },
  },
  {
    id: 'rioja',
    name: 'La Rioja',
    seats: 4,
    electorateWeight: 0.007,
    partyMultipliers: { psoe: 1.12, pp: 1.34, vox: 0.82, sumar: 0.64, podemos: 0.72 },
  },
  {
    id: 'ceuta',
    name: 'Ceuta',
    seats: 1,
    electorateWeight: 0.0016,
    partyMultipliers: { psoe: 1.06, pp: 1.2, vox: 1.72, sumar: 0.4, podemos: 0.4 },
  },
  {
    id: 'melilla',
    name: 'Melilla',
    seats: 1,
    electorateWeight: 0.0014,
    partyMultipliers: { psoe: 0.88, pp: 1.48, vox: 1.35, sumar: 0.45, podemos: 0.4 },
  },
];

export function getPlayableStartParties(): PartyTemplate[] {
  return SPANISH_PARTIES_CATALOG.filter((p) => p.playableAtStart);
}

export function getPartyTemplateById(partyId: string): PartyTemplate {
  return (
    SPANISH_PARTIES_CATALOG.find((p) => p.id === partyId) ??
    SPANISH_PARTIES_CATALOG[0]
  );
}

/**
 * Exact Spanish LOREG D'Hondt apportionment for a single constituency.
 * Excludes parties below thresholdPct (3% in Spanish General Elections).
 */
export function allocateSeatsDHondt(
  votesByParty: Record<string, number>,
  seats: number,
  thresholdPct = ELECTORAL_THRESHOLD_PCT
): Record<string, number> {
  const result: Record<string, number> = {};
  const entries = Object.entries(votesByParty).filter(([, v]) => v > 0);
  const totalVotes = entries.reduce((sum, [, v]) => sum + v, 0);

  if (seats <= 0 || totalVotes <= 0) {
    return result;
  }

  let eligible = entries.filter(([, v]) => (v / totalVotes) * 100 >= thresholdPct);
  if (eligible.length === 0) {
    // Safety fallback if every party fell under threshold
    eligible = [...entries].sort((a, b) => b[1] - a[1]).slice(0, 1);
  }

  for (const [partyId] of eligible) {
    result[partyId] = 0;
  }

  for (let i = 0; i < seats; i++) {
    let bestPartyId = eligible[0][0];
    let bestQuotient = -1;
    let bestRawVotes = -1;

    for (const [partyId, votes] of eligible) {
      const allocated = result[partyId] ?? 0;
      const quotient = votes / (allocated + 1);
      if (
        quotient > bestQuotient + 1e-12 ||
        (Math.abs(quotient - bestQuotient) <= 1e-12 &&
          (votes > bestRawVotes || (votes === bestRawVotes && partyId < bestPartyId)))
      ) {
        bestQuotient = quotient;
        bestRawVotes = votes;
        bestPartyId = partyId;
      }
    }

    result[bestPartyId] = (result[bestPartyId] ?? 0) + 1;
  }

  return result;
}

/** Returns the exact date if it is already Sunday, otherwise the next Sunday */
export function findNextSundayOnOrAfter(isoDate: string): string {
  const dow = getWeekdayIndex(isoDate); // 0 = Domingo
  if (dow === 0) return isoDate;
  return addDays(isoDate, 7 - dow);
}

/** End of the current legislature, projected onto the first available Sunday. */
export function computeScheduledElectionDate(legislatureStartDate: string, years = LEGISLATURE_YEARS): string {
  return findNextSundayOnOrAfter(addMonths(legislatureStartDate, years * 12));
}

/** Art. 42 LOREG: Snap election held on the first Sunday at least 54 days after decree */
export function computeSnapElectionDate(currentDate: string): string {
  return findNextSundayOnOrAfter(addDays(currentDate, SNAP_ELECTION_MIN_DAYS));
}

function normalizeShares(shares: Record<string, number>): Record<string, number> {
  const total = Object.values(shares).reduce((acc, v) => acc + Math.max(0, v), 0);
  if (total <= 0) return shares;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(shares)) {
    out[k] = Number(((Math.max(0, v) / total) * 100).toFixed(2));
  }
  return out;
}

export function normalizePartyShares(parties: PoliticalParty[]): PoliticalParty[] {
  const shares = normalizeShares(Object.fromEntries(parties.map(p => [p.id, Math.max(0.1, p.pollingShare)])));
  return parties.map(p => ({ ...p, pollingShare: shares[p.id] }));
}

/** Transfer the opinion contribution to or from the other parties proportionally. */
export function withOpinionSwing(parties: PoliticalParty[], swing: NonNullable<PoliticalSystemState['opinionSwing']>, direction: 1 | -1 = 1) {
  if (!swing.value) return parties;
  const party = parties.find(row => row.id === swing.partyId);
  if (!party) return parties;
  const remaining = parties.reduce((sum, row) => sum + (row === party ? 0 : row.pollingShare), 0);
  if (remaining <= 0) return parties;
  const delta = Math.max(.1 - party.pollingShare, Math.min(remaining - .1, swing.value * direction));
  return parties.map(row => ({ ...row, pollingShare: row === party ? row.pollingShare + delta : row.pollingShare * (1 - delta / remaining) }));
}

/**
 * Simulates a full Spanish General Election across all 19 constituencies
 * using the 3% threshold and D’Hondt. Seats stay vacant where there are no candidates.
 */
export function simulateSpanishElection(
  parties: PoliticalParty[],
  date: string,
  legislatureNumber: number,
  prevSeatsByParty: Record<string, number> = {},
  calledEarly = false,
  jitterStrength = 0
): ElectionRecord | null {
  if (!parties.length) return null;
  const nationalWeightedVotes: Record<string, number> = {};
  const totalSeatsByParty: Record<string, number> = {};
  for (const p of parties) {
    nationalWeightedVotes[p.id] = 0;
    totalSeatsByParty[p.id] = 0;
  }

  const constituencyResults: ConstituencyElectionResult[] = [];

  for (const constituency of SPANISH_CONSTITUENCIES) {
    const rawVotes: Record<string, number> = {};
    for (const party of parties) {
      if (party.scope === 'autonomico' && !party.regions?.includes(constituency.id)) {
        continue;
      }
      const regionalMult = constituency.partyMultipliers[party.id] ?? 1;
      const jitter =
        jitterStrength > 0
          ? 1 + (((hashSeed(`${date}-${constituency.id}-${party.id}`) % 200) - 100) / 100) * jitterStrength
          : 1;
      const voteMass = Math.max(0.05, party.pollingShare * regionalMult * jitter);
      rawVotes[party.id] = voteMass;
    }

    const totalConstVotes = Object.values(rawVotes).reduce((a, b) => a + b, 0);
    const voteShareByParty: Record<string, number> = {};
    for (const [partyId, mass] of Object.entries(rawVotes)) {
      const pct = totalConstVotes > 0 ? (mass / totalConstVotes) * 100 : 0;
      voteShareByParty[partyId] = Number(pct.toFixed(1));
      nationalWeightedVotes[partyId] =
        (nationalWeightedVotes[partyId] ?? 0) + (mass / Math.max(1e-6, totalConstVotes)) * constituency.electorateWeight;
    }

    const allocated = allocateSeatsDHondt(rawVotes, constituency.seats, ELECTORAL_THRESHOLD_PCT);
    for (const [partyId, seatCount] of Object.entries(allocated)) {
      totalSeatsByParty[partyId] = (totalSeatsByParty[partyId] ?? 0) + seatCount;
    }

    constituencyResults.push({
      constituencyId: constituency.id,
      constituencyName: constituency.name,
      totalSeats: constituency.seats,
      voteShareByParty,
      seatsByParty: allocated,
    });
  }

  const totalNationalWeight = Object.values(nationalWeightedVotes).reduce((a, b) => a + b, 0);
  const voteShareByParty: Record<string, number> = {};
  const seatDeltaByParty = Object.fromEntries(Object.entries(prevSeatsByParty).map(([id, seats]) => [id, -seats]));
  for (const p of parties) {
    const pct = totalNationalWeight > 0 ? ((nationalWeightedVotes[p.id] ?? 0) / totalNationalWeight) * 100 : 0;
    voteShareByParty[p.id] = Number(pct.toFixed(1));
    seatDeltaByParty[p.id] = (totalSeatsByParty[p.id] ?? 0) - (prevSeatsByParty[p.id] ?? 0);
  }

  const winner =
    [...parties].sort(
      (a, b) =>
        (totalSeatsByParty[b.id] ?? 0) - (totalSeatsByParty[a.id] ?? 0) ||
        (voteShareByParty[b.id] ?? 0) - (voteShareByParty[a.id] ?? 0)
    )[0];
  if (!totalSeatsByParty[winner.id]) return null;

  const turnoutSeed = hashSeed(`turnout-${date}-${legislatureNumber}`);
  const turnoutPct = Number((66.4 + (turnoutSeed % 78) / 10).toFixed(1));

  return {
    id: `elec-${date}-${legislatureNumber}`,
    date,
    legislatureNumber,
    turnoutPct,
    calledEarly,
    voteShareByParty,
    seatsByParty: totalSeatsByParty,
    seatDeltaByParty,
    constituencyResults,
    winningPartyId: winner.id,
  };
}

/** Computes initial bilateral political affinity between two Spanish parties */
export function computePartyAffinity(a: Pick<PoliticalParty, 'id' | 'axis' | 'territorialAxis'>, b: Pick<PoliticalParty, 'id' | 'axis' | 'territorialAxis'>): number {
  if (a.id === b.id) return 100;
  const ideolDiff = Math.abs(a.axis - b.axis); // 0..200
  const terrDiff = Math.abs(a.territorialAxis - b.territorialAxis); // 0..200
  const raw = 96 - ideolDiff * 0.56 - terrDiff * 0.24;
  return Math.max(8, Math.min(92, Math.round(raw)));
}

export interface PactCompatibility {
  allowed: boolean;
  supportType: 'coalicion' | 'investidura';
  reason: string;
}

/**
 * Determines whether a party will agree to a Government Coalition or Investiture Pact
 * with the ruling party in Spain's Congress of Deputies.
 */
export function canFormPact(
  rulingParty: PoliticalParty,
  candidate: PoliticalParty,
  date?: string,
): PactCompatibility {
  if (candidate.id === rulingParty.id) {
    return { allowed: true, supportType: 'coalicion', reason: 'Partido del Presidente' };
  }
  if (candidate.seats <= 0) {
    return { allowed: false, supportType: 'investidura', reason: 'Sin representación en el Congreso' };
  }

  const ideolGap = Math.abs(rulingParty.axis - candidate.axis);
  const terrGap = Math.abs(rulingParty.territorialAxis - candidate.territorialAxis);

  // Hard ideological vetoes (realistic Spanish parliamentary lines: PP <-> PSOE are rival blocs)
  if (ideolGap >= 64) {
    return {
      allowed: false,
      supportType: 'investidura',
      reason: 'Distancia ideológica incompatible',
    };
  }
  if (candidate.scope === 'autonomico' && terrGap > 125) {
    return {
      allowed: false,
      supportType: 'investidura',
      reason: 'Choque en el modelo territorial',
    };
  }
  if (partyPoliticalAlignment(candidate, date).value < 36) {
    return {
      allowed: false,
      supportType: 'investidura',
      reason: 'Relación política insuficiente (< 36)',
    };
  }

  if (ideolGap <= 34 && candidate.scope === 'nacional') {
    return {
      allowed: true,
      supportType: 'coalicion',
      reason: 'Compatible para coalición de gobierno',
    };
  }

  return {
    allowed: true,
    supportType: 'investidura',
    reason: 'Compatible para acuerdo de investidura',
  };
}

/** Builds a realistic default coalition / investiture bloc around the chosen ruling party */
function buildDefaultCoalitionIds(
  parties: PoliticalParty[],
  rulingPartyId: string
): string[] {
  const ruling = parties.find((p) => p.id === rulingPartyId);
  if (!ruling) return [rulingPartyId];

  const coalition = [rulingPartyId];
  let totalSeats = ruling.seats;

  if (totalSeats >= ABSOLUTE_MAJORITY_SEATS) {
    return coalition;
  }

  const candidates = parties
    .filter((p) => p.id !== rulingPartyId && p.seats > 0)
    .filter((p) => canFormPact(ruling, p).allowed)
    .sort((a, b) => partyPoliticalAlignment(b).value - partyPoliticalAlignment(a).value || b.seats - a.seats);

  for (const partner of candidates) {
    coalition.push(partner.id);
    totalSeats += partner.seats;
    if (totalSeats >= ABSOLUTE_MAJORITY_SEATS) {
      break;
    }
  }

  return coalition;
}

/** Adjusts baseline polling when starting as PP, VOX, or SUMAR so the chosen party credibly holds power */
function getInitialPollingOverrides(selectedPartyId: string): Record<string, number> {
  switch (selectedPartyId) {
    case 'pp':
      return { pp: 36.4, psoe: 27.6, vox: 13.4, sumar: 8.6, podemos: 2.8 };
    case 'vox':
      return { vox: 29.8, pp: 23.6, psoe: 24.4, sumar: 8.4, podemos: 2.8 };
    case 'sumar':
      return { sumar: 26.8, psoe: 23.4, pp: 26.2, vox: 10.6, podemos: 3.4 };
    case 'psoe':
    default:
      return { psoe: 32.8, pp: 31.4, vox: 11.8, sumar: 10.6, podemos: 3.0 };
  }
}

export function buildLeaderFromParty(
  party: PoliticalParty,
  role: PlayerPoliticalRole = 'gobierno'
): LeaderProfile {
  const basePopularity = Math.round(38 + party.pollingShare * 0.48);

  return {
    name: party.leaderName,
    title: role === 'gobierno' ? 'Presidente del Gobierno' : 'Líder de la Oposición',
    party: party.name,
    partyId: party.id,
    partyAcronym: party.acronym,
    partyColor: party.color,
    gender: party.leaderGender,
    hairColor: party.leaderHairColor,
    tieColor: party.leaderTieColor,
    popularity: Math.max(18, Math.min(88, basePopularity)),
  };
}

/**
 * Initializes Spain's full political, parliamentary (350-seat unicameral Congreso),
 * and electoral state for the chosen starting ruling party.
 */
export function createInitialPoliticalState(
  startDate: string,
  selectedPartyId = INCUMBENT_RULING_PARTY_ID,
  role: PlayerPoliticalRole = 'gobierno'
): PoliticalSystemState {
  // Opposition mode is reserved for a separate future game mode; currently only Government mode is playable
  const safeRole: PlayerPoliticalRole = role === 'oposicion' ? 'gobierno' : role;
  // In Government mode, ONLY the real incumbent party holding power in Spain (PSOE) can be selected
  const effectivePartyId =
    safeRole === 'gobierno' ? INCUMBENT_RULING_PARTY_ID : selectedPartyId;
  const chosenTemplate =
    SPANISH_PARTIES_CATALOG.find((p) => p.id === effectivePartyId) ??
    SPANISH_PARTIES_CATALOG[0];

  const overrides = getInitialPollingOverrides(chosenTemplate.id);
  const rawShares: Record<string, number> = {};
  for (const tpl of SPANISH_PARTIES_CATALOG) {
    rawShares[tpl.id] = overrides[tpl.id] ?? tpl.basePollingShare;
  }
  const normalized = normalizeShares(rawShares);

  const initialParties: PoliticalParty[] = SPANISH_PARTIES_CATALOG.map((tpl) => ({
    id: tpl.id,
    acronym: tpl.acronym,
    name: tpl.name,
    color: tpl.color,
    ideology: tpl.ideology,
    axis: tpl.axis,
    territorialAxis: tpl.territorialAxis,
    scope: tpl.scope,
    regions: tpl.regions,
    leaderName: tpl.leaderName,
    leaderGender: tpl.leaderGender,
    leaderHairColor: tpl.leaderHairColor,
    leaderTieColor: tpl.leaderTieColor,
    isIncumbent: tpl.isIncumbent,
    playableAtStart: tpl.playableAtStart,
    pollingShare: normalized[tpl.id] ?? tpl.basePollingShare,
    seats: 0,
    relationWithPlayer: computePartyAffinity(chosenTemplate, tpl),
  }));

  // Simulate the founding legislature election prior to scenario start
  const initialElectionDate = findNextSundayOnOrAfter(addDays(startDate, -42));
  const initialElection = simulateSpanishElection(
    initialParties,
    initialElectionDate,
    16,
    {},
    false,
    0
  )!;

  const partiesWithSeats = initialParties.map((p) => ({
    ...p,
    seats: initialElection.seatsByParty[p.id] ?? 0,
  }));

  const coalitionPartyIds = buildDefaultCoalitionIds(partiesWithSeats, chosenTemplate.id);
  const nextScheduledElectionDate = computeScheduledElectionDate(startDate);

  return {
    chamberName: 'Congreso de los Diputados',
    totalSeats: CONGRESS_TOTAL_SEATS,
    absoluteMajority: ABSOLUTE_MAJORITY_SEATS,
    electoralThresholdPct: ELECTORAL_THRESHOLD_PCT,
    mandateYears: LEGISLATURE_YEARS,
    legislatureNumber: 16,
    legislatureStartDate: startDate,
    nextScheduledElectionDate,
    calledElectionDate: null,
    playerRole: safeRole,
    playerPartyId: chosenTemplate.id,
    rulingPartyId: chosenTemplate.id,
    coalitionPartyIds,
    brokenPactIds: [],
    censure: null,
    parties: partiesWithSeats,
    lastElection: initialElection,
    electionHistory: [initialElection],
  };
}

export interface MajoritySummary {
  rulingSeats: number;
  coalitionSeats: number;
  oppositionSeats: number;
  status: 'mayoria_absoluta' | 'mayoria_simple' | 'minoria';
  label: string;
}

export function getGovernmentMajorityStatus(
  politics: PoliticalSystemState
): MajoritySummary {
  const coalitionSet = new Set(politics.coalitionPartyIds);
  const rulingParty = politics.parties.find((p) => p.id === politics.rulingPartyId);
  const rulingSeats = rulingParty && coalitionSet.has(rulingParty.id) ? rulingParty.seats : 0;

  let coalitionSeats = 0;
  for (const p of politics.parties) {
    if (coalitionSet.has(p.id)) {
      coalitionSeats += p.seats;
    }
  }
  const oppositionSeats = Math.max(0, politics.parties.reduce((sum, party) => sum + party.seats, 0) - coalitionSeats);

  if (rulingSeats >= politics.absoluteMajority) {
    return {
      rulingSeats,
      coalitionSeats,
      oppositionSeats,
      status: 'mayoria_absoluta',
      label: 'Mayoría absoluta en solitario',
    };
  }
  if (coalitionSeats >= politics.absoluteMajority) {
    return {
      rulingSeats,
      coalitionSeats,
      oppositionSeats,
      status: 'mayoria_absoluta',
      label: 'Mayoría absoluta con pactos',
    };
  }
  if (coalitionSeats >= 150) {
    return {
      rulingSeats,
      coalitionSeats,
      oppositionSeats,
      status: 'mayoria_simple',
      label: 'Gobierno en minoría (mayoría simple)',
    };
  }
  return {
    rulingSeats,
    coalitionSeats,
    oppositionSeats,
    status: 'minoria',
    label: 'Minoría parlamentaria frágil',
  };
}

export function toggleCoalitionPartner(
  politics: PoliticalSystemState,
  partyId: string,
  date?: string,
): PoliticalSystemState {
  if (partyId === politics.rulingPartyId) return politics;

  const isMember = politics.coalitionPartyIds.includes(partyId);
  if (isMember) {
    return {
      ...politics,
      coalitionPartyIds: politics.coalitionPartyIds.filter((id) => id !== partyId),
      brokenPactIds: [...new Set([...politics.brokenPactIds, partyId])],
      parties: politics.parties.map(p => p.id === partyId ? { ...p, relationWithPlayer: Math.max(0, p.relationWithPlayer - 20) } : p),
    };
  }

  const ruling = politics.parties.find((p) => p.id === politics.rulingPartyId);
  const candidate = politics.parties.find((p) => p.id === partyId);
  if (!ruling || !candidate || politics.brokenPactIds.includes(partyId)) return politics;

  const check = canFormPact(ruling, candidate, date);
  if (!check.allowed) return politics;

  return {
    ...politics,
    coalitionPartyIds: [...politics.coalitionPartyIds, partyId],
  };
}

/** Live D'Hondt seat projection from current polling shares */
export function projectCurrentPolls(
  politics: PoliticalSystemState,
  referenceDate: string,
  eligiblePartyIds?: readonly string[],
): ElectionRecord | null {
  const currentSeats: Record<string, number> = {};
  for (const p of politics.parties) {
    currentSeats[p.id] = p.seats;
  }
  return simulateSpanishElection(
    eligiblePartyIds ? politics.parties.filter(p => eligiblePartyIds.includes(p.id)) : politics.parties,
    referenceDate,
    politics.legislatureNumber,
    currentSeats,
    false,
    0
  );
}

/**
 * Calls snap general elections (Art. 115 CE / Art. 42 LOREG: +54 days, snapped to Sunday)
 * and records the election in the calendar.
 */
export function callSnapElections(
  politics: PoliticalSystemState,
  currentDate: string
): { politics: PoliticalSystemState; event: ScheduledEvent } {
  const electionDate = computeSnapElectionDate(currentDate);
  const event: ScheduledEvent = {
    id: `elec-evt-${electionDate}`,
    date: electionDate,
    title: 'Elecciones Generales al Congreso de los Diputados',
    kind: 'elecciones',
    notes: 'Jornada electoral en las 19 circunscripciones (Ley D’Hondt · 350 escaños).',
    pauseOnReach: false,
    status: 'pending',
    linkedEntityId: 'elecciones-generales',
  };

  return {
    politics: {
      ...politics,
      calledElectionDate: electionDate,
    },
    event,
  };
}

/**
 * Resolves a General Election on election day, updates Congress seats,
 * records history and schedules the next renewal.
 */
export function resolveGeneralElection(
  politics: PoliticalSystemState,
  electionDate: string,
  calledEarly: boolean,
  eligiblePartyIds?: readonly string[],
): PoliticalSystemState {
  const prevSeats: Record<string, number> = {};
  for (const p of politics.parties) {
    prevSeats[p.id] = p.seats;
  }

  const nextLegislature = politics.legislatureNumber + 1;
  const record = simulateSpanishElection(
    eligiblePartyIds ? politics.parties.filter(p => eligiblePartyIds.includes(p.id)) : politics.parties,
    electionDate,
    nextLegislature,
    prevSeats,
    calledEarly,
    0.04
  );
  if (!record) return politics;

  const updatedParties = politics.parties.map((p) => ({
    ...p,
    seats: record.seatsByParty[p.id] ?? 0,
  }));

  return {
    ...politics,
    legislatureNumber: nextLegislature,
    legislatureStartDate: electionDate,
    nextScheduledElectionDate: politics.mandateYears === null ? null : computeScheduledElectionDate(electionDate, politics.mandateYears),
    calledElectionDate: null,
    brokenPactIds: [],
    censure: null,
    lastCensureDate: undefined,
    parties: updatedParties,
    lastElection: record,
    electionHistory: [record, ...politics.electionHistory].slice(0, 8),
  };
}

/**
 * Evolves party voting intentions smoothly across elapsed days
 * based on economic/stability performance and subtle political momentum.
 */
export function evolvePollingOverDays(
  politics: PoliticalSystemState,
  nation: Nation,
  daysAdvanced: number,
  newDate: string,
  ideology?: ElectorateIdeology,
): PoliticalSystemState {
  if (daysAdvanced <= 0) return politics;

  // Monthly scale factor
  const scale = Math.min(1.5, daysAdvanced / 30);

  // Economic & stability performance signal (-1 to +1)
  const stabilitySignal = (nation.stability - 68) / 45;
  const inflationSignal = (3.2 - nation.inflation) / 6;
  const growthSignal = (nation.gdpGrowth - 1.8) / 5;
  const govPerformance = Math.max(-1, Math.min(1, stabilitySignal * 0.45 + inflationSignal * 0.35 + growthSignal * 0.2));

  const rawShares: Record<string, number> = {};
  const economic = ideology ? ideologyMean(ideology.economic) : 0;
  const social = ideology ? ideologyMean(ideology.social) : 0;
  const baseline = ideology?.history[0];
  const baseParties = politics.opinionSwing ? withOpinionSwing(politics.parties, politics.opinionSwing, -1) : politics.parties;
  for (const p of baseParties) {
    const partyJitter = (((hashSeed(`poll-${newDate}-${p.id}`) % 200) - 100) / 100) * 0.38;
    const isGov = p.id === politics.rulingPartyId;
    const isPartner = !isGov && politics.coalitionPartyIds.includes(p.id);
    const delta = isGov
      ? (govPerformance * 0.75 + partyJitter) * scale
      : isPartner
      ? (govPerformance * 0.3 + partyJitter * 0.7) * scale
      : (-govPerformance * 0.25 + partyJitter * 0.8) * scale;

    const preference = baseline ? ((economic - baseline.economic) * p.axis
      + (social - baseline.social) * p.axis * 1.15) / 2200 : 0;
    const minFloor = p.scope === 'nacional' ? 1.5 : 0.2;
    rawShares[p.id] = Math.max(minFloor, p.pollingShare + delta + preference * scale);
  }

  const normalized = normalizeShares(rawShares);
  const updatedParties = baseParties.map((p) => ({
    ...p,
    pollingShare: normalized[p.id] ?? p.pollingShare,
  }));

  const swing = politics.opinionSwing;
  return { ...politics, parties: swing ? withOpinionSwing(updatedParties, swing) : updatedParties };
}

export interface HemicycleSeatPoint {
  index: number;
  x: number;
  y: number;
  partyId: string;
  acronym: string;
  color: string;
}

/**
 * Computes exact SVG coordinates for all 350 seats in the Congreso de los Diputados
 * across 7 concentric semicircular rows, sorted strictly left-to-right by ideological axis.
 */
export function computeHemicycleLayout(
  parties: readonly Pick<PoliticalParty, 'id' | 'seats' | 'axis' | 'acronym' | 'color'>[],
  totalSeats = CONGRESS_TOTAL_SEATS
): HemicycleSeatPoint[] {
  // 7 rows summing to 350 seats (innermost -> outermost)
  const rowCounts = [32, 39, 45, 51, 56, 61, 66];
  const rowRadii = [78, 94, 110, 126, 142, 158, 174];
  const cx = 210;
  const cy = 200;

  // Generate raw seat slots with angle theta from PI (far left) -> 0 (far right)
  const slots: Array<{ x: number; y: number; angle: number; radius: number }> = [];
  for (let r = 0; r < rowCounts.length; r++) {
    const count = rowCounts[r];
    const radius = rowRadii[r];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      // Slight margin at 0.03*PI so outer dots never touch horizontal baseline
      const angle = Math.PI * (0.985 - t * 0.97);
      const x = cx + Math.cos(angle) * radius;
      const y = cy - Math.sin(angle) * radius;
      slots.push({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), angle, radius });
    }
  }

  // Sort slots left-to-right (descending angle: PI -> 0), then inner-to-outer
  slots.sort((a, b) => b.angle - a.angle || a.radius - b.radius);

  // Order parties strictly left-to-right by ideological axis
  const orderedParties = [...parties]
    .filter((p) => p.seats > 0)
    .sort((a, b) => a.axis - b.axis || b.seats - a.seats);

  const seatOwners: Array<{ partyId: string; acronym: string; color: string }> = [];
  for (const p of orderedParties) {
    for (let i = 0; i < p.seats; i++) {
      seatOwners.push({ partyId: p.id, acronym: p.acronym, color: p.color });
    }
  }

  const limit = Math.min(totalSeats, slots.length, seatOwners.length);
  const points: HemicycleSeatPoint[] = [];
  for (let i = 0; i < limit; i++) {
    points.push({
      index: i,
      x: slots[i].x,
      y: slots[i].y,
      partyId: seatOwners[i].partyId,
      acronym: seatOwners[i].acronym,
      color: seatOwners[i].color,
    });
  }

  return points;
}
