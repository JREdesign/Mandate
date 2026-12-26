import { addMonths } from '../calendar';
import { advanceCapacity } from '../capacityGoals';
import { constitutionalLawConflict } from '../constitution/ordinaryLaw';
import { latestEconomy } from '../economy/accounts';
import { allocatePeople } from '../economy/labor';
import { interiorControl } from '../interior/inventory';
import { interiorRegions } from '../interior/security';
import { addNews, nationalNews } from '../news';
import { formatSpanishDateLong, formatSpanishInteger, formatSpanishNumber } from '../concepts';
import { clamp, currentValue, round2, sum } from '../policies';
import { recordMonth, retainAnnual, yearAtClose } from '../statisticalHistory';
import { advanceLocalDelivery, type LocalDelivery } from '../territory/budget';
import { deploymentWeight, territorialNeeds } from '../territory/needs';
import { deployRoster } from '../territory/roster';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { JUDGE_PAY, JUSTICE_OPERATION, JUSTICE_UPKEEP, PRISON_CUSTODY, judgeIntake, judgeTarget, type JusticeBudgetPlan } from './budget';
import { justiceInventory } from './inventory';
import { justiceProfile, type JusticeArea } from './profile';
import type { JusticeCut, JusticeFigures, JusticeState } from './types';
import { custodyMovement } from './cases/queries';

const flows = ['civil', 'penal', 'resolved', 'capacity', 'admissions', 'releases'] as const;
const stocks = ['pending', 'pendingPenal', 'judges', 'prisoners', 'life', 'places', 'effectivePlaces'] as const;
const indicators = ['days', 'efficacy', 'trust', 'rehabilitation', 'stay'] as const;
const regimes = ['independencia-judicial', 'asistencia-juridica', 'regimen-indultos', 'severidad-penal', 'cadena-perpetua', 'edad-penal',
  'libertad-condicional', 'reinsercion-penal', 'matrimonio', 'divorcio', 'adopcion', 'regimen-cultos', 'regulacion-cultos'];

export const justiceCut = (state: Pick<GameState, 'justice'>) => state.justice?.monthly.at(-1) ?? state.justice?.opening;
export const prisonOccupancy = (row: Pick<JusticeFigures, 'places' | 'prisoners'>) => row.places ? row.prisoners / row.places * 100 : undefined;
export const justiceService = (state: Pick<GameState, 'justice'>, id: JusticeArea) => state.justice?.delivered[id] ?? 1;

function combine(rows: JusticeFigures[]): JusticeFigures {
  const resolved = sum(rows.map(row => row.resolved));
  const prisoners = sum(rows.map(row => row.prisoners));
  const aggregate = {} as JusticeFigures;
  for (const key of [...flows, ...stocks]) aggregate[key] = sum(rows.map(row => row[key]));
  for (const key of indicators) {
    const prisonMetric = key === 'stay' || key === 'rehabilitation';
    const weight = prisonMetric ? prisoners : resolved;
    aggregate[key] = round2(sum(rows.map(row => row[key] * (prisonMetric ? row.prisoners : row.resolved))) / Math.max(1, weight));
  }
  return aggregate;
}

function annualCut(rows: JusticeCut[], latest: JusticeCut): JusticeCut {
  const result = { ...latest, months: rows.length };
  for (const key of flows) result[key] = sum(rows.map(row => row[key]));
  for (const key of indicators) result[key] = round2(sum(rows.map(row => row[key])) / rows.length);
  return result;
}

export function startJustice(state: GameState): GameState {
  const profile = justiceProfile(state.playerNationId);
  const economy = state.territorialEconomy;
  if (!profile || !economy || state.justice?.nationId === state.playerNationId) return state;
  const inventory = justiceInventory(state);
  const date = economy.history.monthly.length ? state.currentDate : economy.history.initial.date;
  const entries = Object.entries(economy.history.initial.regions);
  const weight = entries.map(([, row]) => row.population);
  const pending = allocatePeople(profile.pending, weight);
  const judges = allocatePeople(profile.judges, weight);
  const civil = allocatePeople(profile.monthlyCivil, weight);
  const penal = allocatePeople(profile.monthlyCases - profile.monthlyCivil, weight);
  const regions: JusticeState['regions'] = Object.fromEntries(entries.map(([id], index) => {
    const { places, prisoners } = inventory[id];
    const resolved = civil[index] + penal[index];
    return [id, { pending: pending[index], pendingPenal: Math.round(pending[index] * profile.initialPenalShare),
      civil: civil[index], penal: penal[index], resolved, capacity: resolved, days: Math.round(30 * pending[index] / Math.max(1, resolved)),
      efficacy: round2(100 * clamp(.92 - .0003 * Math.max(0, 30 * pending[index] / Math.max(1, resolved) - 150), 0, 1)),
      trust: profile.trust, judges: judges[index], prisoners, life: 0, admissions: 0, releases: 0,
      places, effectivePlaces: places, rehabilitation: 57, stay: profile.stayMonths }];
  }));
  const justice: JusticeState = { nationId: state.playerNationId, levels: {}, delivered: {}, regions,
    opening: { ...combine(Object.values(regions)), date, months: 1 }, monthly: [], annual: [],
    regimes: Object.fromEntries(regimes.map(id => [id, currentValue(state.civic, id)])),
    training: Array.from({ length: profile.trainingMonths }, (_, index) => ({
      graduatesOn: addMonths(date.slice(0, 7) + '-01', index + 1), people: Math.round(profile.judges * profile.turnover),
    })), staffing: { entry: 0, exit: 0, capacity: 0 } };
  return { ...state, justice };
}

function effectiveRegimes(state: GameState, prior: JusticeState) {
  return Object.fromEntries(regimes.map(id => {
    const value = currentValue(state.civic, id);
    const legal = constitutionalLawConflict(state, { lawId: id, amended: false, value });
    const target = legal ? legalFallback[id] ?? 1 : value;
    const before = prior.regimes[id] ?? target;
    return [id, round2(Math.abs(target - before) < .02 ? target : before + (target - before) * .23)];
  }));
}

const legalFallback: Record<string, number> = { 'independencia-judicial': 1, matrimonio: 2, adopcion: 2, 'cadena-perpetua': 1 };

function processCourts({ state, prior, volume, police, facilities, judges, service, regulation, guarantees, independence, baselineRate }:
  { state: GameState; prior: JusticeFigures; volume: number; police?: ReturnType<typeof interiorRegions>[string]; facilities: number;
    judges: number; service: (id: JusticeArea) => number; regulation: Record<string, number>; guarantees: number;
    independence: number; baselineRate: number }) {
  const recorded = police ? sum(Object.values(police.crimes).map(row => row.recorded)) : 0;
  const solved = police ? sum(Object.values(police.crimes).map(row => row.solved)) : 0;
  const estimated = police ? sum(Object.values(police.crimes).map(row => row.estimated)) : 0;
  const confidence = police ? .94 + .06 * clamp(police.trust / 64, .5, 1.5) : 1;
  const reported = Math.min(recorded, estimated);
  const penal = Math.round(((.74 * solved + .21 * Math.max(0, reported - solved)) * confidence)
    * clamp(.82 + .18 * service('fiscalia'), .65, 1.12) * (1 - .009 * (regulation['edad-penal'] - 14)));
  const access = clamp(.88 + .10 * service('asistencia') + .02 * regulation['asistencia-juridica'], .82, 1.13);
  const civil = Math.round(volume * access * (1 + .004 * (2 - regulation.matrimonio) + .005 * (1 - regulation.divorcio)
    + .003 * (2 - regulation.adopcion)));
  const infrastructure = .85 + .15 * clamp(facilities / Math.max(1, judges * .69), 0, 1.8);
  const operation = clamp(.55 * service('tribunales') + .20 * service('administracion') + .14 * service('fiscalia')
    + .11 * service('registro'), .28, 1.32);
  const organization = 1 + .018 * (regulation['independencia-judicial'] - 1);
  const capacity = Math.round(judges * baselineRate * infrastructure * operation * organization * (1 + .05 * (1 - guarantees)));
  const available = prior.pending + civil + penal;
  const availablePenal = prior.pendingPenal + penal;
  const resolved = Math.min(capacity, available);
  const penalResolved = Math.min(availablePenal, Math.round(resolved * availablePenal / Math.max(1, available)));
  const pending = available - resolved;
  const days = Math.min(36500, Math.round(30 * pending / Math.max(1, resolved)));
  const effectiveness = clamp(.54 * Math.min(1, resolved / Math.max(1, civil + penal)) + .17 * guarantees
    + .10 * independence + .11 * Math.min(1.15, .6 * service('asistencia') + .4 * service('victimas')) - .0003 * Math.max(0, days - 150), 0, 1);
  const efficacy = round2(100 * effectiveness);
  const weightedSeverity = police ? (police.crimes.violentos.solved + police.crimes.sexuales.solved) / Math.max(1, solved) : .08;
  const eligibility = clamp(.019 + .046 * weightedSeverity + .0021 * (regulation['severidad-penal'] - 2), .008, .041);
  const admissions = Math.min(penalResolved, Math.round(penalResolved * eligibility));
  const trustTarget = 59 + .27 * (efficacy - 88) + 10 * (guarantees - 1) + 11 * (independence - 1)
    + 3.2 * (service('victimas') - 1) - .025 * Math.max(0, days - 200)
    + (state.constitution.provisions['control-constitucional'] === 'independiente' ? 2 : 0)
    + .45 * (service('religion') - 1) * (regulation['regulacion-cultos'] > .5 ? 1 : 0)
    + .25 * (regulation['regimen-cultos'] - 1);
  return { civil, penal, pending, pendingPenal: availablePenal - penalResolved, resolved, capacity, days, efficacy,
    admissions, trustTarget, judges };
}

export function closeJustice(state: GameState, plan: JusticeBudgetPlan, paidLines: Record<string, number>, geography?: TransportGeography,
  announce = true, local: LocalDelivery = {}): GameState {
  const prior = state.justice;
  const profile = justiceProfile(state.playerNationId);
  const { currentDate: date, territorialEconomy } = state;
  if (!prior || !profile || !territorialEconomy || !date.endsWith('-01') || (prior.monthly.at(-1)?.date ?? '') >= date) return state;
  const paid = (name: string) => paidLines['justicia/' + name] ?? 0;
  const funded = (name: string) => plan.requirements[name as keyof typeof plan.requirements] > 0
    ? clamp(paid(name) / plan.requirements[name as keyof typeof plan.requirements], 0, 1) : 1;
  const ratios = Object.fromEntries(plan.lines.map(line => [line.id, round2(paid(line.item) / Math.max(1e-8, line.base))]));
  const delivered = Object.fromEntries(plan.lines.map(line => {
    const before = justiceService(state, line.id);
    return [line.id, round2(before + .19 * (clamp(ratios[line.id], 0, 1.48) - before))];
  }));
  const service = (id: JusticeArea) => delivered[id] ?? 1;
  const localDelivery = advanceLocalDelivery(prior.localDelivery, {
    'justicia/tribunales': local['justicia/tribunales'], 'justicia/prisiones': local['justicia/prisiones'],
  });
  const serviceIn = (regionId: string, id: JusticeArea) => {
    const difference = id === 'tribunales' || id === 'prisiones' ? localDelivery?.[`justicia/${id}`]?.[regionId] ?? 0 : 0;
    return clamp(service(id) + difference, 0, 1.48);
  };
  const intake = judgeIntake(state, service('tribunales'), funded(JUDGE_PAY));
  const trained = advanceCapacity(date, justiceCut(state)!.judges, judgeTarget(state), prior.training,
    { monthlyIntake: intake, deployable: intake, trainingMonths: profile.trainingMonths, turnover: profile.turnover });
  const inventory = justiceInventory(state);
  const regulation = effectiveRegimes(state, prior);
  const lifeWithoutReviewAllowed = currentValue(state.civic, 'cadena-perpetua') === 2
    && !constitutionalLawConflict(state, { lawId: 'cadena-perpetua', value: 2, amended: false });
  const { provisions } = state.constitution;
  const guarantees = { plenas: 1, limitadas: .73, suspendidas: .30 }[provisions['garantias-judiciales']];
  const independence = { independiente: 1, parcial: .66, subordinado: .32 }[provisions['independencia-judicial']];
  const readiness = .5 * funded(JUSTICE_UPKEEP) + .5 * funded(JUSTICE_OPERATION);
  const economy = latestEconomy(territorialEconomy);
  const initial = territorialEconomy.history.initial;
  const productivity = (economy.national.realGdp / Math.max(1, initial.national.realGdp))
    / (economy.national.population / Math.max(1, initial.national.population));
  const baselineRate = profile.monthlyCases / profile.judges * clamp(1 + .30 * (productivity - 1), .82, 1.6);
  const localPolice = interiorRegions(state);
  const entries = Object.entries(economy.regions).filter(([id]) => inventory[id] && prior.regions[id] && interiorControl(state, id, geography));
  const allocated = deployRoster(territorialNeeds(state, 'justicia/tribunales', geography).map(row => ({
    regionId: row.regionId, present: prior.regions[row.regionId].judges, weight: deploymentWeight(state, 'justicia/tribunales', row),
  })), justiceCut(state)!.judges, trained.exits, trained.entries);
  const custody = funded(PRISON_CUSTODY);
  const work = entries.map(([id, row]) => {
    const economicLoad = .68 * row.population / Math.max(1, initial.national.population)
      + .32 * row.realGdp / Math.max(1, initial.national.realGdp);
    const courts = processCourts({ state, prior: prior.regions[id], volume: profile.monthlyCivil * economicLoad, police: localPolice[id],
      facilities: inventory[id].juzgados * (.8 + .2 * readiness), judges: allocated[id] ?? 0,
      service: area => serviceIn(id, area), regulation, guarantees, independence, baselineRate });
    const places = inventory[id].places;
    const effectivePlaces = Math.floor(places * clamp(Math.sqrt(serviceIn(id, 'prisiones')) * (.66 + .18 * readiness + .16 * custody), .25, 1));
    return { id, courts, places, effectivePlaces };
  });
  const retained = work.map(({ courts }) => Math.round(courts.admissions * .72));
  const shared = allocatePeople(sum(work.map(({ courts }) => courts.admissions)) - sum(retained),
    work.map(({ id, places, effectivePlaces }) => Math.max(0, effectivePlaces - prior.regions[id].prisoners) + .1 * places));
  const named = custodyMovement(state.judicialCases ?? [], justiceCut(state)!.date, date);
  const regions = Object.fromEntries(Object.entries(prior.regions).map(([id, figures]) => [id, { ...figures, judges: 0 }]));
  const counts = work.map(({ id, courts, places, effectivePlaces }, index) => {
    const { trustTarget, ...court } = courts;
    const before = prior.regions[id];
    const pressure = clamp(before.prisoners / Math.max(1, effectivePlaces) - .91, 0, 2);
    const rehabilitation = round2(clamp(57 + 20 * (service('reinsercion') - 1) + 9 * (regulation['reinsercion-penal'] - 1)
      + 7 * (guarantees - 1) - 21 * pressure, 5, 90));
    const stay = round2(profile.stayMonths * clamp(1 + .14 * (regulation['severidad-penal'] - 2) - .11 * (regulation['libertad-condicional'] - 1)
      - .025 * (regulation['regimen-indultos'] - 1) - .0009 * (rehabilitation - 57), .50, 1.65));
    const distinct = named[id];
    // Named cases occupy existing flows first. Reconcile only the excess and retain the actual named occupants.
    const admissions = Math.max(retained[index] + shared[index], distinct?.entries ?? 0,
      (distinct?.present ?? 0) + (distinct?.exits ?? 0) - before.prisoners);
    const sentenced = Math.min(admissions, Math.round(admissions * .0045 * Math.max(0, regulation['cadena-perpetua'] - .5)));
    const withoutReview = before.lifeWithoutReview ?? 0;
    const reviewable = Math.max(0, before.life - withoutReview);
    const reviewed = Math.min(reviewable, Math.round(reviewable * .0035 * (.6 + .4 * regulation['libertad-condicional'])));
    const ordinaryReleases = Math.min(before.prisoners - before.life, Math.round((before.prisoners - before.life) / stay)) + reviewed;
    const releases = Math.min(before.prisoners + admissions - (distinct?.present ?? 0), Math.max(ordinaryReleases, distinct?.exits ?? 0));
    const prisoners = before.prisoners + admissions - releases;
    const life = Math.min(prisoners, Math.max(before.life + sentenced - reviewed, distinct?.indefinite ?? 0));
    const lifeWithoutReview = Math.min(life, withoutReview + (lifeWithoutReviewAllowed ? sentenced : 0));
    const trust = round2(before.trust + .09 * (clamp(trustTarget - 9 * pressure, 5, 95) - before.trust));
    const row = { ...court, places, effectivePlaces, admissions, releases, life, lifeWithoutReview, stay, rehabilitation, trust,
      prisoners: before.prisoners + admissions - releases };
    regions[id] = row;
    return row;
  });
  const cut = { ...combine(counts), judges: trained.active, date, months: 1 };
  const monthly = recordMonth(prior.monthly, cut);
  const annual = date.endsWith('-01-01') ? retainAnnual([...prior.annual, annualCut(monthly.slice(-12), cut)], date, yearAtClose) : prior.annual;
  const { localDelivery: previousLocal, ...ordinary } = prior;
  const next = { ...state, justice: { ...ordinary, regions, delivered, ...(localDelivery && { localDelivery }), regimes: regulation, monthly, annual, training: trained.pending,
    staffing: { entry: trained.entries, exit: trained.exits, capacity: intake }, paidLevels: Object.fromEntries(plan.lines.map(line => [line.id, line.level])), paidAreas: ratios } };
  return announce ? reportJustice(next) : next;
}

function reportJustice(state: GameState): GameState {
  const justice = state.justice!;
  const cut = justiceCut(state)!;
  const previous = justice.monthly.at(-4);
  if (!previous || justice.lastNotice && addMonths(justice.lastNotice, 4) > cut.date) return state;
  const occupancy = prisonOccupancy(cut) ?? 0;
  const oldOccupancy = prisonOccupancy(previous) ?? 0;
  const crossing = occupancy >= 100 && (oldOccupancy < 100 || occupancy - oldOccupancy >= 8);
  const change = (cut.pending - previous.pending) / Math.max(1, previous.pending);
  if (!crossing && Math.abs(change) < .075 && Math.abs(cut.trust - previous.trust) < 4) return state;
  const headline = crossing ? 'Aumenta la presión sobre las plazas penitenciarias' : change >= .075 ? 'Los tribunales acumulan más asuntos pendientes'
    : change <= -.075 ? 'Los tribunales reducen el volumen de asuntos pendientes' : 'Cambia la confianza ciudadana en la Justicia';
  return addNews({ ...state, justice: { ...justice, lastNotice: cut.date } }, [nationalNews(state, {
    id: 'balance-justicia-' + cut.date, category: 'seguridad', headline,
    summary: crossing ? `La ocupación nacional alcanza el ${Math.round(occupancy)} % de las plazas físicas.`
      : `El cierre registra ${cut.pending.toLocaleString('es-ES')} asuntos pendientes y ${cut.trust.toLocaleString('es-ES')} puntos de confianza.`,
    references: [{ kind: 'ministry', id: 'justicia' }, { kind: 'issue', id: 'justicia' }],
    editorial: {
      headline: crossing ? 'Las prisiones alcanzan o superan su capacidad física' : Math.abs(change) >= .075 ? headline
        : `${cut.trust > previous.trust ? 'Sube' : 'Baja'} la confianza ciudadana en la Justicia`,
      lead: crossing ? `A ${formatSpanishDateLong(cut.date)}, la ocupación es del ${formatSpanishNumber(occupancy)} % sobre las plazas disponibles. En el balance de tres meses antes era del ${formatSpanishNumber(oldOccupancy)} %.`
        : Math.abs(change) >= .075
          ? `A ${formatSpanishDateLong(cut.date)} quedaban ${formatSpanishInteger(cut.pending)} asuntos pendientes, un ${formatSpanishNumber(Math.abs(change) * 100)} % ${change > 0 ? 'más' : 'menos'} que tres meses antes.`
          : `La valoración ciudadana pasa de ${formatSpanishNumber(previous.trust)} a ${formatSpanishNumber(cut.trust)} puntos sobre 100 en tres meses.`,
      context: [{ kind: 'nation-subject', id: 'seguridad:justicia' }],
    },
  })]);
}

export function judgeEmploymentOffset(state: GameState, regionId: string) {
  const initial = state.territorialEconomy?.history.initial;
  const profile = justiceProfile(state.playerNationId);
  const actual = state.justice?.regions[regionId]?.judges;
  if (!initial || !profile || actual === undefined) return 0;
  const regions = Object.keys(initial.regions);
  const baseline = allocatePeople(profile.judges, regions.map(id => initial.regions[id].population));
  return actual - (baseline[regions.indexOf(regionId)] ?? 0);
}
