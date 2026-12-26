import { addMonths } from '../calendar';
import { advanceCapacity } from '../capacityGoals';
import { formatSpanishInteger } from '../concepts';
import { latestEconomy } from '../economy/accounts';
import { addNews, nationalNews } from '../news';
import { clamp, sum } from '../policies';
import { recordMonth, retainAnnual, yearAtClose } from '../statisticalHistory';
import { advanceLocalDelivery, type LocalDelivery } from '../territory/budget';
import { deploymentWeight, territorialNeeds } from '../territory/needs';
import { deployRoster } from '../territory/roster';
import type { TransportGeography } from '../transportGeography';
import type { CivicIssue, GameState, NewsReference } from '../types';
import { CAMERA_ACQUISITION, CAMERA_UPKEEP, INTERIOR_OPERATION, INTERIOR_UPKEEP, POLICE_PAY, officerTarget, trainingCapacity, type InteriorBudgetPlan } from './budget';
import { asylumAdminCapacity, interiorRegulations, nextRegulation, openingMigration, settleMigration } from './migration';
import { combineSecurity, effectiveService, estimatedRate, interiorRegions, observeSecurity, recordedRate, referencePoliceDeployment, substanceOutcomes } from './security';
import { interiorProfile } from './profile';
import type { InteriorCut, InteriorState, MigrationCut } from './types';

export function startInterior(state: GameState): GameState {
  const profile = interiorProfile(state.playerNationId);
  const economy = state.territorialEconomy;
  if (!profile || !economy || state.interior?.nationId === state.playerNationId) return state;
  const date = economy.history.monthly.length ? state.currentDate : economy.history.initial.date;
  const people = latestEconomy(economy).national.population;
  const population = economy.history.initial.national.population;
  const regulations = Object.fromEntries(interiorRegulations.map(id => [id, profile.openingLaws[id] ?? 0]));
  const preceding: InteriorState = {
    nationId: state.playerNationId, levels: {}, delivered: {}, officers: profile.officers,
    training: Array.from({ length: profile.trainingMonths }, (_, month) =>
      ({ graduatesOn: addMonths(date.slice(0, 7) + '-01', month + 1), people: Math.round(profile.officers * .00155) })),
    staffing: { entry: 0, exit: 0, capacity: 0 },
    cameras: profile.cameras, cameraCredit: 0, cameraInvoices: [], cameraReady: 1, regulations,
    regions: {}, substances: {}, monthly: [], annual: [],
    opening: { date, months: 1, security: combineSecurity([]), migration: openingMigration(state.playerNationId, people), problemUse: 0 },
  };
  const regions = observeSecurity(state, preceding, true);
  const substances = substanceOutcomes(state, preceding, population);
  const opening = { ...preceding.opening, security: combineSecurity(Object.values(regions)),
    problemUse: sum(Object.values(substances).map(row => row.problem)) };
  return { ...state, interior: { ...preceding, opening } };
}

export const interiorCut = (state: Pick<GameState, 'interior'>) => state.interior?.monthly.at(-1) ?? state.interior?.opening;
const financeKey = (item: string) => 'interior/' + item;

function installCameras(prior: InteriorState, plan: InteriorBudgetPlan, paid: number) {
  let credit = prior.cameraCredit;
  let remaining = paid;
  const invoices = [...prior.cameraInvoices, ...(plan.purchase ? [{ amount: plan.requirements[CAMERA_ACQUISITION], units: plan.purchase }] : [])];
  const cameraInvoices = invoices.flatMap(invoice => {
    const settled = Math.min(invoice.amount, remaining);
    remaining -= settled;
    const units = settled === invoice.amount ? invoice.units : invoice.units * settled / invoice.amount;
    credit += units;
    return settled >= invoice.amount - 1e-9 ? [] : [{ amount: invoice.amount - settled, units: invoice.units - units }];
  });
  const installed = Math.min(Math.floor(credit + 1e-8), plan.installCapacity);
  return { cameras: prior.cameras + installed, cameraCredit: Math.max(0, credit - installed), cameraInvoices };
}

const migrationFlows = ['entries', 'exits', 'irregularEntries', 'asylumApplications', 'asylumGranted', 'regularized', 'naturalized'] as const;
function annualCut(rows: InteriorCut[], latest: InteriorCut): InteriorCut {
  const migration = { ...latest.migration };
  for (const id of migrationFlows) migration[id] = sum(rows.map(row => row.migration[id]));
  return { date: latest.date, months: rows.length, migration, security: combineSecurity(rows.map(row => row.security), true),
    problemUse: sum(rows.map(row => row.problemUse)) / rows.length };
}

export function closeInterior(state: GameState, plan: InteriorBudgetPlan, paidLines: Record<string, number>,
  oldCameraArrears: number, geography?: TransportGeography, local: LocalDelivery = {}): GameState {
  const { currentDate: date, territorialEconomy } = state;
  const prior = state.interior;
  const profile = interiorProfile(state.playerNationId);
  if (!prior || !profile || !territorialEconomy || !date.endsWith('-01') || (prior.monthly.at(-1)?.date ?? '') >= date) return state;
  const figures = latestEconomy(territorialEconomy).national;
  const paid = (item: string) => paidLines[financeKey(item)] ?? 0;
  const delivered = Object.fromEntries(plan.lines.map(line => {
    const previous = effectiveService(prior, line.id);
    const target = clamp(paid(line.item) / Math.max(1e-7, line.base), 0, 1.48);
    return [line.id, previous + (target - previous) * .19];
  }));
  const regulation = nextRegulation(state, prior, plan.delivery);
  const funding = clamp(paid(POLICE_PAY) / Math.max(1e-6, plan.requirements[POLICE_PAY]), 0, 1);
  const equipment = Math.min(.60 * delivered.publica + .40 * delivered.investigacion, plan.delivery * 1.30) * funding;
  const intake = trainingCapacity(state, equipment);
  const trained = advanceCapacity(date, prior.officers, officerTarget(state), prior.training,
    { monthlyIntake: intake, deployable: intake, trainingMonths: profile.trainingMonths, turnover: .00155 });
  const afterArrears = (state.finance?.pending ?? []).filter(row => row.ministry === 'interior' && row.item === CAMERA_ACQUISITION)
    .reduce((sum, row) => sum + row.amount, 0);
  const cameraPaid = Math.max(0, plan.requirements[CAMERA_ACQUISITION] + oldCameraArrears - afterArrears);
  const camera = installCameras(prior, plan, cameraPaid);
  const cameraTarget = plan.requirements[CAMERA_UPKEEP] ? paid(CAMERA_UPKEEP) / plan.requirements[CAMERA_UPKEEP] : 0;
  const privacy = state.constitution.provisions.privacidad;
  const lawfulStock = privacy === 'protegida' ? Math.min(1, 90_000 / Math.max(1, camera.cameras)) : 1;
  const readiness = clamp(lawfulStock * (privacy === 'protegida' ? .92 : 1.04) * cameraTarget * Math.min(1.13, delivered.ciberseguridad), 0, 1.18);
  const fixedFacilityCost = plan.requirements[INTERIOR_UPKEEP] + plan.requirements[INTERIOR_OPERATION];
  const facilityReadiness = fixedFacilityCost > 0 ? clamp((paid(INTERIOR_UPKEEP) + paid(INTERIOR_OPERATION)) / fixedFacilityCost, 0, 1) : 1;
  const localDelivery = advanceLocalDelivery(prior.localDelivery, {
    'interior/publica': local['interior/publica'], 'interior/bomberos': local['interior/bomberos'], 'interior/112': local['interior/112'],
  });
  const previousRegions = interiorRegions(state);
  const roster = deployRoster(territorialNeeds(state, 'interior/publica', geography).map(row => ({
    regionId: row.regionId, present: previousRegions[row.regionId]?.officers ?? 0, weight: deploymentWeight(state, 'interior/publica', row),
  })), prior.officers, trained.exits, trained.entries);
  const { localDelivery: previousLocal, ...ordinary } = prior;
  const stocks: InteriorState = { ...ordinary, ...camera, cameraReady: prior.cameraReady + (readiness - prior.cameraReady) * .19,
    facilityReadiness, ...(localDelivery && { localDelivery }),
    officers: trained.active, training: trained.pending,
    staffing: { entry: trained.entries, exit: trained.exits, capacity: intake }, delivered, regulations: regulation };
  const migration = settleMigration(state, (prior.monthly.at(-1) ?? prior.opening).migration, figures.flows, figures.population,
    regulation, asylumAdminCapacity({ delivered }), delivered.fronteras);
  const substances = substanceOutcomes(state, stocks, figures.population);
  const regions = observeSecurity(state, { ...stocks, substances }, false, geography, roster);
  const cut = { date, months: 1, security: combineSecurity(Object.values(regions)), migration,
    problemUse: sum(Object.values(substances).map(row => row.problem)),
    levels: Object.fromEntries(plan.lines.map(line => [line.id, line.level])),
    paidAreas: Object.fromEntries(plan.lines.map(line => [line.id, paid(line.item) / Math.max(1e-8, line.base)])),
  };
  const monthly = recordMonth(prior.monthly, cut);
  const annual = date.endsWith('-01-01') ? retainAnnual([...prior.annual, annualCut(monthly.slice(-12), cut)], date, yearAtClose) : prior.annual;
  return reportSecurityTrend({ ...state, interior: { ...stocks, substances, regions, monthly, annual } });
}

function reportSecurityTrend(state: GameState): GameState {
  const i = state.interior!;
  if (i.monthly.length < 4 || i.lastSecurityNotice && addMonths(i.lastSecurityNotice, 3) > state.currentDate) return state;
  const current = i.monthly.at(-1)!;
  const before = i.monthly.at(-4)!;
  const shift = (recordedRate(current.security) - recordedRate(before.security)) / Math.max(1, recordedRate(before.security));
  const trust = current.security.trust - before.security.trust;
  const backlog = current.migration.asylumPending / Math.max(1, current.migration.asylumApplications);
  const issue: CivicIssue | undefined = Math.abs(shift) >= .055 ? 'seguridad' : Math.abs(trust) >= 4 ? 'libertades' : backlog > 17 ? 'integracion' : undefined;
  if (!issue) return state;
  const next = { ...state, interior: { ...i, lastSecurityNotice: state.currentDate } };
  const recordedNow = Math.round(recordedRate(current.security));
  const recordedBefore = Math.round(recordedRate(before.security));
  const estimatedNow = Math.round(estimatedRate(current.security));
  const estimatedBefore = Math.round(estimatedRate(before.security));
  const pct = Math.abs(Math.round(100 * shift));
  const pending = current.migration.asylumPending;
  const roundedPending = Math.floor(pending / 1_000) * 1_000;
  const headline = issue === 'seguridad'
    ? (shift > 0 ? `Los delitos registrados aumentan un ${pct} % en tres meses` : `Los delitos registrados descienden un ${pct} % en tres meses`)
    : issue === 'libertades'
      ? (trust > 0 ? 'Mejora la confianza ciudadana en la policía' : 'Cae la confianza ciudadana en la policía')
      : pending >= 10_000
        ? `Más de ${formatSpanishInteger(roundedPending)} solicitudes de asilo continúan pendientes de respuesta`
        : 'Las solicitudes de asilo pendientes superan el ritmo de tramitación';
  const summary = issue === 'seguridad'
    ? `Las estadísticas policiales ${shift > 0 ? 'suben' : 'bajan'} de ${formatSpanishInteger(recordedBefore)} a ${formatSpanishInteger(recordedNow)} delitos registrados por cada 100.000 habitantes al año en los últimos tres meses. La delincuencia total estimada —incluidos los hechos no denunciados— pasa de ${formatSpanishInteger(estimatedBefore)} a ${formatSpanishInteger(estimatedNow)}, una diferencia en la que influyen las denuncias, la confianza ciudadana y la presencia policial.`
    : issue === 'libertades'
      ? `La confianza ciudadana en las fuerzas de seguridad ${trust > 0 ? 'sube' : 'cae'} ${Math.abs(Math.round(trust))} puntos en tres meses, de ${Math.round(before.security.trust)} a ${Math.round(current.security.trust)} sobre 100, reflejando la respuesta social al servicio policial, la supervisión interna y la intensidad de los controles.`
      : `El número de solicitudes de asilo sin resolver asciende ya a ${formatSpanishInteger(pending)}, un volumen equivalente a unos ${Math.round(backlog)} meses de nuevas peticiones al ritmo actual (${formatSpanishInteger(current.migration.asylumApplications)} al mes). La carga acumulada supera la capacidad habitual de tramitación del Ministerio del Interior.`;
  const references: NewsReference[] = issue === 'seguridad'
    ? [{ kind: 'nation-subject', id: 'seguridad' }, { kind: 'ministry-budget', id: 'interior/publica' }, { kind: 'ministry-budget', id: 'interior/investigacion' }, { kind: 'ministry', id: 'interior' }, { kind: 'issue', id: issue }]
    : issue === 'libertades'
      ? [{ kind: 'ministry-budget', id: 'interior/asuntos-internos' }, { kind: 'nation-subject', id: 'seguridad' }, { kind: 'ministry', id: 'interior' }, { kind: 'issue', id: issue }]
      : [{ kind: 'ministry-budget', id: 'interior/migratoria' }, { kind: 'law', id: 'asilo' }, { kind: 'nation-subject', id: 'poblacion:inmigracion' }, { kind: 'ministry', id: 'interior' }, { kind: 'issue', id: issue }];
  const editorial = issue === 'seguridad' ? {
    headline: `${shift > 0 ? 'Sube' : 'Baja'} la tasa de delitos registrados por la policía`,
    lead: `En tres meses, la tasa anualizada pasa de ${formatSpanishInteger(recordedBefore)} a ${formatSpanishInteger(recordedNow)} delitos por cada 100.000 habitantes.`,
    paragraphs: [`La estimación total, que incorpora los delitos sin registrar, pasa de ${formatSpanishInteger(estimatedBefore)} a ${formatSpanishInteger(estimatedNow)} por cada 100.000 habitantes al año.`],
  } : issue === 'libertades' ? {
    lead: `La confianza en las fuerzas de seguridad pasa de ${Math.round(before.security.trust)} a ${Math.round(current.security.trust)} puntos sobre 100 en tres meses.`,
  } : {
    headline: `Interior tiene ${formatSpanishInteger(pending)} solicitudes de asilo pendientes`,
    lead: `El balance migratorio registra ${formatSpanishInteger(current.migration.asylumApplications)} nuevas peticiones en el último mes. Siguen pendientes solicitudes acumuladas de meses anteriores.`,
    facts: [{ label: 'Solicitudes sin resolución', value: formatSpanishInteger(pending),
      source: 'Expedientes pendientes de resolución en el registro de asilo en la fecha del balance.' }],
  };
  return addNews(next, [nationalNews(next, { id: 'interior-balance-' + state.currentDate, category: 'seguridad', headline, summary, references, editorial })]);
}

/** Split existing administration for the working roster, then let the ordinary labour matcher fill posts. */
export function policeEmploymentOffset(s: GameState, regionId: string) {
  const officers = s.interior?.regions[regionId]?.officers;
  return officers === undefined ? 0 : officers - (referencePoliceDeployment(s)[regionId] ?? 0);
}

export function securityEconomicSignal(state: GameState, regionId: string) {
  const local = state.interior?.regions[regionId];
  const profile = interiorProfile(state.playerNationId);
  if (!local || !profile) return { cost: 0, confidence: 0 };
  const opening = sum(Object.values(profile.recorded)) * (profile.regionalRate[regionId] ?? 1);
  const registration = sum(Object.values(profile.recorded).map((count, i) => count / Object.values(profile.registration)[i])) * opening / sum(Object.values(profile.recorded));
  return { cost: clamp((estimatedRate(local) / Math.max(1, registration) - 1) * .65, -.2, .28),
    confidence: clamp((local.safety - profile.openingSafety) / 100, -.15, .12) };
}

export function migrationReceipts(state: GameState, householdReceipts: number) {
  const migration: MigrationCut | undefined = state.interior?.monthly.at(-1)?.migration;
  const profile = interiorProfile(state.playerNationId);
  if (!profile) return { reclassified: 0, licensing: 0 };
  const base = migration ? migration.entries - migration.irregularEntries + migration.regularized + migration.naturalized : 0;
  return {
    reclassified: Math.min(householdReceipts, Math.max(0, base) * profile.feeUSD / 1e9),
    licensing: sum(Object.values(state.interior?.substances ?? {}).map(row => row.legalSales)) * profile.drugLicenseShare,
  };
}
