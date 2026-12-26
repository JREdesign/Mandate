import { latestEconomy, unemploymentRate } from '../economy/accounts';
import { addMonths } from '../calendar';
import type { SituationObservation } from '../management/persistence';
import { allocatePeople, count, employment } from '../economy/labor';
import type { EconomyFigures } from '../economy/types';
import { clamp, currentProvisions, sum } from '../policies';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { interiorControl, interiorInventory, openingInteriorInventory } from './inventory';
import { INTERIOR_AREAS, INTERIOR_BY_AREA, crimeCategories, interiorProfile, SUBSTANCES, substanceIds, type CrimeCategory, type InteriorArea } from './profile';
import type { CrimeCounts, InteriorCut, InteriorState, SecurityMetrics, SubstanceOutcome } from './types';

type SecurityState = Pick<GameState, 'interior' | 'justice' | 'territorialEconomy' | 'playerNationId' | 'nations' | 'regionControllers'
  | 'construction' | 'constitution' | 'finance' | 'currentDate'>;
const openingRegions = new WeakMap<InteriorCut, Record<string, SecurityMetrics>>();
const spanishInt = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 0,
  useGrouping: 'always' as unknown as boolean,
});

/** Single source of truth for crime investigation clearance weights in observeSecurity. */
export const CRIME_CLEARANCE_WEIGHTS = [
  { area: 'investigacion' as const, weight: 0.54, share: 54 },
  { area: 'financiera' as const, weight: 0.30, share: 30 },
  { area: 'ciberseguridad' as const, weight: 0.16, share: 16 },
] as const satisfies readonly { area: InteriorArea; weight: number; share: number }[];

/** Single source of truth for emergency service weights in observeSecurity. */
export const EMERGENCY_SERVICE_WEIGHTS = [
  { area: 'bomberos' as const, weight: 0.55, share: 55 },
  { area: 'proteccion' as const, weight: 0.25, share: 25 },
  { area: '112' as const, weight: 0.20, share: 20 },
] as const satisfies readonly { area: InteriorArea; weight: number; share: number }[];

/** Single source of truth for emergency infrastructure weights in observeSecurity. */
export const EMERGENCY_FACILITY_WEIGHTS = [
  { key: 'parques' as const, label: 'Estaciones de bomberos', weight: 0.53, share: 53 },
  { key: 'centrales' as const, label: 'Centrales de emergencias', weight: 0.47, share: 47 },
] as const;

export function interiorRegions(state: SecurityState) {
  const interior = state.interior;
  if (!interior) return {};
  if (interior.monthly.length || Object.keys(interior.regions).length) return interior.regions;
  const cached = openingRegions.get(interior.opening);
  if (cached) return cached;
  const regions = observeSecurity(state, interior, true);
  openingRegions.set(interior.opening, regions);
  return regions;
}

const influence = (staff: number) => Math.log1p(Math.max(0, staff)) / Math.LN2;
const ease = (previous: number, next: number, speed: number) => previous + (next - previous) * speed;
const categories = <T>(fn: (id: CrimeCategory) => T) => Object.fromEntries(crimeCategories.map(id => [id, fn(id)])) as Record<CrimeCategory, T>;
const crimeTotal = (cut: SecurityMetrics, key: keyof CrimeCounts) => sum(crimeCategories.map(id => cut.crimes[id][key]));
export const recordedRate = (security: SecurityMetrics, months = 1) =>
  security.population ? crimeTotal(security, 'recorded') * 1_200_000 / (months * security.population) : 0;
export const estimatedRate = (security: SecurityMetrics, months = 1) =>
  security.population ? crimeTotal(security, 'estimated') * 1_200_000 / (months * security.population) : 0;
export const solvedShare = (security: SecurityMetrics) => crimeTotal(security, 'recorded')
  ? crimeTotal(security, 'solved') / crimeTotal(security, 'recorded') * 100 : 0;

export function interiorObservation(state: GameState, closedOn?: string): SituationObservation | undefined {
  const interior = state.interior;
  const rows = interior?.monthly.slice(-3) ?? [];
  if (!interior || rows.length < 3 || (closedOn && rows[2].date !== closedOn) || rows[0].date !== addMonths(rows[2].date, -2)) return;
  const opening = interior.opening.security;
  const average = (select: (row: InteriorCut) => number) => sum(rows.map(select)) / 3;
  const incidence = average(row => estimatedRate(row.security)) / Math.max(1, estimatedRate(opening));
  const records = average(row => recordedRate(row.security));
  const trust = average(row => row.security.trust);
  const safety = average(row => row.security.safety);
  const coverage = average(row => row.security.coverage);
  const emergency = average(row => row.security.emergency);
  const adverse = clamp(Math.max((incidence - 1.02) * 2.8, (opening.trust - trust - 2) / 17,
    (opening.safety - safety - 2) / 17, (opening.coverage - coverage - 9) / 38, (opening.emergency - emergency - 6) / 28), 0, 1);
  const favorable = clamp((1 - incidence) * 3.2 + (trust - opening.trust) / 75 + (safety - opening.safety) / 82, 0, .8) * (1 - adverse);
  return { severity: adverse, adverse, favorable, adverseLabel: 'Deterioro sostenido de la seguridad y la confianza',
    favorableLabel: 'Mejora sostenida de la seguridad ciudadana',
    detail: 'Media de los últimos tres meses: ' + spanishInt.format(Math.round(records)) + ' delitos registrados por 100.000 hab. al año, '
      + Math.round(safety) + '/100 de seguridad percibida y ' + Math.round(trust) + '/100 de confianza policial.' };
}

export function combineSecurity(rows: readonly SecurityMetrics[], temporal = false): SecurityMetrics {
  const people = rows.reduce((total, row) => total + row.population, 0);
  const exposure = (key: 'coverage' | 'trust' | 'safety' | 'emergency' | 'investigation' | 'pressure') => people
    ? rows.reduce((total, row) => total + row[key] * row.population, 0) / people : 0;
  const stock = (key: 'officers' | 'cameras' | 'population') => temporal ? rows.at(-1)?.[key] ?? 0 : sum(rows.map(row => row[key]));
  const drivers = (id: 'patrol' | 'camera') => rows.reduce((total, row) => total + (row.coverageDrivers?.[id] ?? 0) * row.population, 0) / Math.max(1, people);
  return { population: stock('population'), officers: stock('officers'), cameras: stock('cameras'),
    crimes: categories(id => ({ estimated: sum(rows.map(row => row.crimes[id].estimated)),
      recorded: sum(rows.map(row => row.crimes[id].recorded)), solved: sum(rows.map(row => row.crimes[id].solved)) })),
    coverage: exposure('coverage'), trust: exposure('trust'), investigation: exposure('investigation'),
    safety: exposure('safety'), emergency: exposure('emergency'), pressure: exposure('pressure'),
    coverageDrivers: { patrol: drivers('patrol'), camera: drivers('camera') } };
}

export function effectiveService(interior: Pick<InteriorState, 'delivered'>, id: InteriorArea) {
  return interior.delivered[id] ?? 1;
}

const spread = (profile: NonNullable<ReturnType<typeof interiorProfile>>, id: string, f: EconomyFigures) =>
  Math.sqrt((profile.regionalRate[id] ?? 1) * Math.max(.4, f.development / 80));

export function referencePoliceDeployment(state: SecurityState) {
  const profile = interiorProfile(state.playerNationId);
  const initial = state.territorialEconomy?.history.initial;
  if (!initial || !profile) return {};
  const regions = Object.entries(initial.regions);
  const roster = allocatePeople(profile.officers, regions.map(([id, f]) => f.population * (.55 + .45 * spread(profile, id, f))));
  return Object.fromEntries(regions.map(([id], index) => [id, roster[index]]));
}

// Each police mission receives a share of the same workforce. Funding can affect
// the usable capacity of a share without assigning an officer to a second post.
export function serviceStaff(interior: InteriorState) {
  const police = INTERIOR_AREAS.slice(0, 15);
  const amounts = allocatePeople(interior.officers, police.map(([id, , weight]) => weight * clamp(effectiveService(interior, id), .25, 1.4)));
  return Object.fromEntries(police.map(([id], index) => [id, amounts[index]])) as Partial<Record<InteriorArea, number>>;
}

export function presidentialProtection(s: GameState) {
  if (!s.interior) return;
  const profile = interiorProfile(s.playerNationId);
  const staff = serviceStaff(s.interior).presidencia ?? 0;
  const share = INTERIOR_BY_AREA.presidencia[2] / INTERIOR_AREAS.slice(0, 15).reduce((total, row) => total + row[2], 0);
  return { staff, value: clamp(80 * Math.min(influence(staff / Math.max(1, (profile?.officers ?? 0) * share)),
    effectiveService(s.interior, 'presidencia')), 0, 100) };
}

export function substanceOutcomes(state: GameState, prior: InteriorState, population: number): Record<string, SubstanceOutcome> {
  const regime = currentProvisions(state.civic, 'estupefacientes');
  const policyConflict = state.constitution.provisions['libertad-empresa'] === 'prohibida';
  const control = influence(effectiveService(prior, 'estupefacientes'));
  const prevention = Math.min(1.3, state.finance?.capacity.sanidad ?? 1);
  const prices = state.territorialEconomy?.priceIndex ?? 1;
  return Object.fromEntries(substanceIds.map(id => {
    const p = SUBSTANCES[id];
    const rule = regime[id] === 2 && policyConflict ? 1 : regime[id];
    const adultExposure = population * .64;
    const share = clamp(p.prevalence * ([.94, 1, 1.025 + p.risk * .10][rule] ?? 1)
      * (1 - .12 * (prevention - 1)) * (1 - .045 * (control - 1)), 0, .36);
    const before = prior.substances[id];
    const consumption = ease(before?.consumption ?? adultExposure * p.prevalence, adultExposure * share, .15);
    const problemTarget = consumption * p.risk * (1.14 - .14 * prevention) * (rule === 2 ? .92 + p.risk * .21 : 1);
    const legalShare = rule === 2 ? clamp((.38 + effectiveService(prior, 'antivicio') * .37) * p.illicitShare, .18, .86) : 0;
    const illegal = ease(before?.illegal ?? consumption, consumption * (1 - legalShare), .25);
    const enforcement = illegal * control * (rule === 0 ? 1.15 : .89);
    return [id, { consumption, problem: ease(before?.problem ?? problemTarget, problemTarget, .18),
      illegal, legalSales: rule === 2 ? Math.max(0, consumption - illegal) * p.retail * prices / 1e9 : 0, enforcement }];
  }));
}

export function regulationExposure(laws: Record<string, number>, inspection: number, cooperation: number) {
  const framework = [0.18, 0.53, 0.76, 0.88];
  const stage = clamp(laws.prostitucion ?? 3, 0, 3);
  const visibility = ease(framework[Math.floor(stage)], framework[Math.ceil(stage)], stage % 1);
  const voluntaryVisible = clamp(visibility * (.8 + .2 * inspection), 0, 1);
  const exploitationRisk = clamp(1.16 - .31 * voluntaryVisible - .15 * (inspection - 1) - .08 * (cooperation - 1), .52, 1.48);
  const gamblingHarm = clamp(1.15 - .15 * laws['juegos-azar'] + .10 * Math.max(0, laws['juegos-azar'] - 1) / Math.max(.45, inspection), .72, 1.32);
  const digitalAccess = clamp(1 - .075 * laws['acceso-internet'], .68, 1);
  return { voluntaryVisible, exploitationRisk, gamblingHarm, digitalAccess };
}

export function observeSecurity(state: SecurityState, prior: InteriorState, opening = false, geography?: TransportGeography,
  roster?: Record<string, number>) {
  const economy = state.territorialEconomy;
  const profile = interiorProfile(state.playerNationId);
  if (!economy || !profile) return {};
  const initial = economy.history.initial;
  const stats = opening ? initial : latestEconomy(economy);
  const figures = Object.entries(stats.regions).filter(([id]) => opening || interiorControl(state, id, geography));
  const inherited = openingInteriorInventory(state);
  const stock = opening ? inherited : interiorInventory(state);
  const service = (id: InteriorArea) => opening ? 1 : effectiveService(prior, id);
  const law = (id: string) => prior.regulations[id] ?? profile.openingLaws[id] ?? 0;
  const assigned = roster ?? referencePoliceDeployment(state);
  const cameraUnits = allocatePeople(prior.cameras, figures.map(([id, f]) => f.population * spread(profile, id, f) ** 2));
  const mission = serviceStaff(prior);
  const policeWeight = INTERIOR_AREAS.slice(0, 15).reduce((total, row) => total + row[2], 0);
  const serviceStrength = (id: InteriorArea) => influence(service(id) * (mission[id] ?? 0)
    / Math.max(1, prior.officers * INTERIOR_BY_AREA[id][2] / policeWeight));
  const supervision = serviceStrength('asuntos-internos');
  const inspection = serviceStrength('antivicio');
  const drugPressure = sum(Object.values(prior.substances).map(row => row.enforcement));
  const hazard = prior.emergency && !prior.emergency.endedOn && prior.emergency.endsOn > state.currentDate;
  return Object.fromEntries(figures.map(([id, f], i) => {
    const before = opening ? undefined : prior.regions[id];
    const start = initial.regions[id] ?? f;
    const officers = assigned[id] ?? 0, cameras = cameraUnits[i];
    const staffRatio = officers / Math.max(1, f.population * profile.officers / initial.national.population);
    const buildings = (key: keyof typeof profile.infrastructure) => {
      const reference = inherited[id]?.[key] ?? 0;
      const added = Math.max(0, (stock[id]?.[key] ?? 0) - reference);
      return (1 + reference + added * (prior.facilityReadiness ?? 1)) / (1 + reference);
    };
    const publicPosts = economy.regions[id]?.activities['administracion-publica'];
    const publicAdministration = opening ? clamp(f.sectors.servicios.employed / Math.max(1, f.population * .38), .5, 1.18)
      : publicPosts ? count(employment(publicPosts)) / Math.max(1, f.population * .061) : 0;
    const facility = influence(buildings('comisarias'));
    const localService = (area: 'publica' | 'bomberos' | '112') => clamp(service(area) + (prior.localDelivery?.[`interior/${area}`]?.[id] ?? 0), 0, 1.48);
    const policeEquipment = influence(localService('publica') * (mission.publica ?? 0)
      / Math.max(1, prior.officers * INTERIOR_BY_AREA.publica[2] / policeWeight));
    const patrol = Math.min(influence(staffRatio) * 1.12, (.6 * policeEquipment + .4 * serviceStrength('local')) * (1 + .25 * (facility - 1)));
    const cameraUse = influence(cameras / Math.max(1, f.population * profile.cameras / initial.national.population)
      * prior.cameraReady * Math.min(1, .6 + .4 * serviceStrength('ciberseguridad')));
    const [wInv, wFin, wCyb] = CRIME_CLEARANCE_WEIGHTS;
    const clearance = influence(staffRatio) * (wInv.weight * serviceStrength('investigacion') + wFin.weight * serviceStrength('financiera') + wCyb.weight * serviceStrength('ciberseguridad'));
    const institutional = serviceStrength('institucional');
    const guarantees = state.constitution.provisions['garantias-judiciales'];
    const pressure = clamp(.31 * (law('controles-identidad') - 1) + .13 * (law('seguridad-ciudadana') - 1)
      + .13 * law('vigilancia') + .08 * Math.max(0, cameraUse - 1) + .09 * Math.max(0, law('manifestaciones') - 1)
      + .06 * law('acceso-internet') + (guarantees === 'plenas' ? 0 : .10 * institutional)
      - .22 * (supervision - 1), 0, .95);
    const [wFire, wProt, w112] = EMERGENCY_SERVICE_WEIGHTS;
    const [wParks, wCenters] = EMERGENCY_FACILITY_WEIGHTS;
    const response = clamp(73 * Math.min(influence(publicAdministration) * (wFire.weight * localService('bomberos') + wProt.weight * service('proteccion') + w112.weight * localService('112')),
      wParks.weight * influence(buildings('parques')) + wCenters.weight * influence(buildings('centrales'))) + (hazard ? 6 : 0), 0, 100);
    const emergency = opening ? response : ease(before?.emergency ?? response, response, .23);
    const burden = clamp((unemploymentRate(f) - unemploymentRate(start)) / 55
      + (start.development - f.development) / 170, -.23, .42);
    const demographics = (f.workingAge / Math.max(1, f.population) - start.workingAge / Math.max(1, start.population)) * .45;
    const prevention = ((state.finance?.capacity.educacion ?? 1) - 1) * .11 + ((state.finance?.capacity['asuntos-sociales'] ?? 1) - 1) * .08;
    const exclusion = clamp(burden + demographics - prevention, -.25, .48);
    const justice = opening ? undefined : state.justice?.regions[id];
    const reinsertion = clamp(((justice?.rehabilitation ?? 57) - 57) / 650, -.05, .05);
    const cooperation = clamp(((justice?.trust ?? 61) - 61) * .14, -5, 5);
    const regulation = regulationExposure(prior.regulations, inspection, (before?.trust ?? profile.openingTrust) / profile.openingTrust);
    const categoryPressure: Record<CrimeCategory, number> = {
      violentos: 1 + .75 * exclusion - .17 * (patrol - 1) - .055 * (law('armas-civiles') - 1) - .052 * (serviceStrength('carretera') - 1),
      patrimonio: 1 + exclusion - .20 * (patrol - 1) - .08 * (cameraUse - 1),
      sexuales: 1 + .30 * exclusion + (regulation.exploitationRisk - .8872) * .27
        - .10 * (serviceStrength('violencia-sexual') - 1) - .055 * (serviceStrength('menores') - 1),
      economicos: 1 + .40 * exclusion + (regulation.gamblingHarm - 1) * .23 - .15 * (serviceStrength('financiera') - 1) - .065 * (inspection - 1),
      digitales: 1 + .33 * exclusion - .14 * (serviceStrength('ciberseguridad') - 1) - .32 * (1 - regulation.digitalAccess),
      drogas: 1 + .34 * exclusion + (opening ? 0 : clamp(drugPressure / Math.max(1, stats.national.population * .087) - 1, -.65, .65) * .42),
    };
    const trust = opening ? profile.openingTrust : ease(before?.trust ?? profile.openingTrust,
      clamp(profile.openingTrust + 9 * (patrol - 1) + 10 * (supervision - 1) - 34 * pressure
        + 7 * (serviceStrength('menores') - 1) + 4 * (institutional - 1) * (guarantees === 'plenas' ? 1 : -.6) + cooperation, 13, 94), .13);
    const crimes = categories(key => {
      const base = profile.recorded[key] * (profile.regionalRate[id] ?? 1) * f.population / 1_200_000;
      const recidivism = key === 'violentos' || key === 'patrimonio' || key === 'drogas' ? reinsertion : 0;
      const expected = base / profile.registration[key] * (opening ? 1 : clamp(categoryPressure[key] - recidivism, .56, 1.65));
      const estimated = Math.max(0, Math.round(ease(before ? before.crimes[key].estimated * f.population / Math.max(1, before.population) : expected, expected, .27)));
      const report = clamp(profile.registration[key] * (opening ? 1 : 1 + .37 * (patrol - 1) + .29 * (cameraUse - 1)
        + (trust - profile.openingTrust) * .006 + (key === 'sexuales' ? .26 * (serviceStrength('violencia-sexual') - 1) : 0)), .09, .96);
      const recorded = Math.round(estimated * report);
      const specialized = key === 'digitales' ? serviceStrength('ciberseguridad') : key === 'drogas' ? serviceStrength('estupefacientes') : clearance;
      const solved = Math.round(recorded * clamp(.373 + .15 * (clearance - 1) + .14 * (specialized - 1)
        + (trust - profile.openingTrust) * .002, .06, .83));
      return { estimated, recorded, solved };
    });
    const openingIncidence = sum(crimeCategories.map(key => profile.recorded[key] / profile.registration[key])) * (profile.regionalRate[id] ?? 1)
      * f.population / 1_200_000;
    const fear = sum(Object.values(crimes).map(row => row.estimated)) / Math.max(1, openingIncidence);
    const safety = opening ? clamp(profile.openingSafety - 12 * ((profile.regionalRate[id] ?? 1) - 1), 0, 100)
      : ease(before?.safety ?? profile.openingSafety, clamp(profile.openingSafety - 31 * (fear - 1) + (trust - profile.openingTrust) * .42
        - 13 * pressure - 2 * (prior.incident?.regionId === id && prior.incident.endsOn > state.currentDate ? prior.incident.severity : 0), 10, 95), .17);
    const coverageDrivers = { patrol: 76 * .76 * patrol, camera: 76 * .24 * cameraUse };
    const metrics: SecurityMetrics = { crimes, population: f.population, officers, cameras, trust, safety, emergency, pressure, coverageDrivers,
      coverage: clamp(coverageDrivers.patrol + coverageDrivers.camera, 0, 100), investigation: clamp(clearance * 70, 0, 100) };
    return [id, metrics];
  }));
}
