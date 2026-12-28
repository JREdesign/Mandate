import { MIN_LEVEL, MAX_LEVEL, OPENING_LEVEL, levelFactor } from '../budgetLevels';
import { addMonths } from '../calendar';
import { characterFactory } from '../characters';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { routeProfile, union } from '../exchange/profiles';
import { ministryManagement } from '../policyExecution';
import { clamp, currentValue } from '../policies';
import { startPersonalFinances } from '../personalFinances';
import { closeProfessionalAssignment } from '../professionalService';
import type { GameState, PoliticalContact } from '../types';
import { ATLANTIC_TREATY_MEMBERS } from './scenario';
import { bilateralRelation } from './relations';
import type { ForeignArea, ForeignDirective, ForeignMissionKind, ForeignMissionTarget, ForeignPost, ForeignService } from './types';

export const foreignDirectives: Record<ForeignDirective, { label: string; detail: string }> = {
  equilibrada: { label: 'Mantener una red equilibrada', detail: 'Reparte el trabajo exterior entre aliados, destinos con representación y socios económicos.' },
  vecindad: { label: 'Centrarse en los países vecinos', detail: 'Destina más capacidad a los países con conexiones próximas y a los socios de la región.' },
  comercio: { label: 'Cuidar a los socios comerciales', detail: 'Dedica más atención a los países con los que las empresas ya compran o venden.' },
  suministros: { label: 'Asegurar suministros de fuera', detail: 'Da más peso a los proveedores con entregas en sectores de los que depende la economía.' },
  distension: { label: 'Recuperar relaciones deterioradas', detail: 'Concentra esfuerzos en relaciones por debajo de la neutralidad donde todavía hay receptividad.' },
  presencia: { label: 'Extender la presencia exterior', detail: 'Dedica más trabajo a países relevantes donde aún hay poca representación.' },
};

export const foreignMissions: Record<ForeignMissionKind, { label: string; detail: string }> = {
  acercamiento: { label: 'Mejorar las relaciones', detail: 'El enviado mantiene contactos de trabajo y trata los puntos de cooperación de los dos gobiernos.' },
  distension: { label: 'Reducir tensiones', detail: 'Busca resolver diferencias allí donde la relación esté deteriorada y todavía exista margen de diálogo.' },
  exportacion: { label: 'Promover exportaciones', detail: 'Mejora el acceso de las empresas nacionales al mercado de destino cuando hay demanda y una ruta viable.' },
  suministro: { label: 'Facilitar los suministros', detail: 'Ayuda a utilizar las rutas existentes de proveedores estratégicos sujetos a sus recursos y restricciones.' },
  inversion: { label: 'Atraer inversiones', detail: 'Mejora las condiciones para que el motor de inversión identifique proyectos viables con empresas de ese país.' },
  preparacion: { label: 'Preparar reuniones y acuerdos', detail: 'Mejora la receptividad de la contraparte cuando se solicita una cita o se presenta una oferta.' },
  seguimiento: { label: 'Supervisar acuerdos', detail: 'Ayuda a mantener el diálogo cuando hay dificultades y a preparar una renegociación fundada.' },
  presion: { label: 'Ejercer presión diplomática', detail: 'Pide explicaciones ante una restricción o un incumplimiento y puede deteriorar temporalmente la relación.' },
};

export const foreignAreas: Record<ForeignArea, { item: string; description: string }> = {
  servicio: { item: 'Servicio exterior', description: 'Sostiene el trabajo ordinario, la coordinación y la disponibilidad operativa del personal.' },
  representacion: { item: 'Embajadas y consulados', description: 'Financia el funcionamiento y mantenimiento de las instalaciones que ya existen.' },
  formacion: { item: 'Contratación y formación diplomática', description: 'Sostiene las nuevas promociones y la formación antes de su incorporación efectiva.' },
  misiones: { item: 'Misiones y promoción exterior', description: 'Cubre los recursos de los encargos especiales, incluida la promoción comercial y de inversiones.' },
};

// Representation in the opening scenario, grouped by the routes that the campaign actually uses.
const OPENING_EMBASSIES = new Set([...ATLANTIC_TREATY_MEMBERS, ...union, ...(`012 024 032 036 050 068 076 152 156 170 188 192 214 218 222 231 320 340 356 360 368 376 392 400 404 410 414 422 434 458 484 504 508 516 558 566 586 591 600 604 608 634 643 682 686 702 710 756 764 788 804 818 784 858 860 704`).split(' ')]);
const OPENING_CONSULATES = new Set('032 036 076 124 156 170 192 250 276 356 380 392 484 504 528 604 620 756 792 826 840 860'.split(' '));

function makeEnvoys(state: GameState, count: number, start: number, active: boolean) {
  const create = characterFactory(state.civic.seed, new Set(state.civic.contacts.map(row => row.name)), state.playerNationId);
  return Array.from({ length: count }, (_, index): PoliticalContact => {
    const id = `enviado-exterior-${state.playerNationId}-${start + index}`;
    const person = create(id, 'personalidad', 'exteriores', active ? 'Enviado especial' : 'Diplomático del servicio exterior', 0, 0, '#7799bd');
    return { ...person, role: active ? person.gender === 'f' ? 'Enviada especial' : 'Enviado especial'
      : person.gender === 'f' ? 'Diplomática del servicio exterior' : 'Diplomático del servicio exterior',
      profession: person.gender === 'f' ? 'Diplomática' : 'Diplomático', nationId: state.playerNationId,
      publicProfile: { categories: person.publicProfile?.categories ?? [], interests: ['exteriores', 'empresas'] } };
  });
}

export function startForeignService(state: GameState): GameState {
  if (state.exterior || !state.finance || state.playerNationId !== '724') return state;
  const initial = makeEnvoys(state, 3, 1, true);
  const candidates = makeEnvoys({ ...state, civic: { ...state.civic, contacts: [...state.civic.contacts, ...initial] } }, 3, 4, false);
  const funding = state.finance.funding.exteriores ?? 100;
  const level = Math.round(clamp(OPENING_LEVEL + (funding - 100) / 2, MIN_LEVEL, MAX_LEVEL));
  const posts = Object.fromEntries([...OPENING_EMBASSIES].filter(id => id !== state.playerNationId && state.nations[id]?.population > 0).map(id => {
    const consulates = OPENING_CONSULATES.has(id) ? ['250', '504', '840'].includes(id) ? 3 : 1 : 0;
    return [id, { embassy: 1, consulates, consularCapacity: consulates, condition: 1 }];
  }));
  const exterior: ForeignService = { nationId: state.playerNationId, directive: 'equilibrada', posts,
    levels: { servicio: level, representacion: level, formacion: level, misiones: level }, workforce: { trained: 4_100, training: [], departures: 0 },
    envoys: initial.map(row => row.id), candidates: candidates.map(row => row.id), candidateSequence: 7, lastIntake: state.currentDate,
    missions: [], nextMission: 1, paid: { payroll: 1, service: 1, maintenance: 1, missions: 1, training: 1 }, outreach: {} };
  return { ...state, exterior, civic: { ...state.civic, contacts: [...state.civic.contacts, ...initial, ...candidates] } };
}

export const authorizedForeignStaff = (state: GameState) => currentValue(state.civic, 'plantilla-exterior');
export const authorizedEnvoys = (state: GameState) => currentValue(state.civic, 'enviados-exterior');
export const foreignMinisterEfficiency = (state: GameState) => ministryManagement(state.civic, 'exteriores').effectiveness / 100;

export function operationalPosts(state: GameState, id: string) {
  const office = state.exterior;
  const post = office?.posts[id];
  if (!office || !post || post.recall === 'retirada') return 0;
  const staffing = Math.min(1, office.workforce.trained / (1_500 + Object.values(office.posts).reduce((sum, row) =>
    sum + row.embassy * 19 + row.consularCapacity * 13, 0)));
  const capacity = 1 - Math.exp(-(.82 * post.embassy + .24 * post.consularCapacity));
  return capacity * staffing * (.4 + .6 * office.paid.maintenance) * post.condition * (post.recall === 'consultas' ? .4 : 1);
}

export function deliverForeignWork(state: GameState, country: string, facility: 'embajada' | 'consulado', units: number, newSites: number) {
  const office = state.exterior;
  if (!office) return state;
  const post: ForeignPost = office.posts[country] ?? { embassy: 0, consulates: 0, consularCapacity: 0, condition: 1 };
  const completed = facility === 'embajada' ? { ...post, embassy: post.embassy + units }
    : { ...post, consulates: post.consulates + newSites, consularCapacity: post.consularCapacity + units };
  return { ...state, exterior: { ...office, posts: { ...office.posts, [country]: completed } } };
}

export function setForeignDirective(state: GameState, directive: ForeignDirective) {
  const office = state.exterior;
  return office && Object.hasOwn(foreignDirectives, directive) && canTakeDirectExecutiveDecision(state) && office.directive !== directive
    ? { ...state, exterior: { ...office, directive } } : state;
}

export function setForeignFunding(state: GameState, area: ForeignArea, level: number) {
  const office = state.exterior;
  if (!office || !Object.hasOwn(foreignAreas, area) || !canTakeDirectExecutiveDecision(state) || !Number.isInteger(level)
    || level < MIN_LEVEL || level > MAX_LEVEL || level === office.levels[area]) return state;
  return { ...state, exterior: { ...office, levels: { ...office.levels, [area]: level } } };
}

export function activeForeignEnvoys(state: GameState) {
  const envoys = new Set(state.exterior?.envoys);
  return state.civic.contacts.filter(person => envoys.has(person.id) && !person.retiredOn && !person.deceased);
}

export function foreignRecruitmentProblem(state: GameState) {
  const office = state.exterior;
  if (!office || !canTakeDirectExecutiveDecision(state)) return 'La incorporación requiere autoridad ejecutiva.';
  const active = activeForeignEnvoys(state).length;
  if (active >= authorizedEnvoys(state)) return 'Todas las plazas autorizadas de enviado especial están ocupadas.';
  if (active >= office.workforce.trained) return 'El servicio exterior necesita más personal cualificado.';
  if (office.paid.payroll < .85 || levelFactor(office.levels.servicio) < .72)
    return 'Hace falta aumentar la financiación del servicio exterior y atender los pagos de nómina antes de incorporar a otro enviado.';
}

export function recruitForeignEnvoy(state: GameState, id: string) {
  const office = state.exterior;
  if (!office?.candidates.includes(id) || foreignRecruitmentProblem(state)
    || !state.civic.contacts.some(row => row.id === id && !row.deceased && !row.retiredOn && !row.custodyCaseId)) return state;
  return { ...state, exterior: { ...office, candidates: office.candidates.filter(personId => personId !== id), envoys: [...office.envoys, id] },
    civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === id ? { ...person,
      role: person.gender === 'f' ? 'Enviada especial' : 'Enviado especial' } : person) } };
}

export function releaseForeignEnvoy(state: GameState, id: string) {
  const office = state.exterior;
  if (!office?.envoys.includes(id) || !canTakeDirectExecutiveDecision(state)) return state;
  return { ...state, exterior: { ...office, envoys: office.envoys.filter(personId => personId !== id), candidates: [...office.candidates, id],
    missions: office.missions.map(mission => mission.personId === id ? closeProfessionalAssignment(mission, state.currentDate, 'interrumpida') : mission) },
    civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === id ? { ...person, role: 'Profesional del servicio exterior' } : person) } };
}

export function updateEnvoyCandidates(state: GameState): GameState {
  const office = state.exterior;
  if (!office) return state;
  const candidates = office.candidates.filter(id => state.civic.contacts.some(person => person.id === id && !person.retiredOn && !person.deceased));
  if (candidates.length >= 2 || activeForeignEnvoys(state).length >= authorizedEnvoys(state)
    || addMonths(office.lastIntake, 12) > state.currentDate) return state;
  const group = makeEnvoys(state, 3 - candidates.length, office.candidateSequence, false);
  return startPersonalFinances({ ...state, exterior: { ...office, candidateSequence: office.candidateSequence + group.length, lastIntake: state.currentDate,
    candidates: [...candidates, ...group.map(row => row.id)] }, civic: { ...state.civic, contacts: [...state.civic.contacts, ...group] } });
}

export function missionCountries(state: GameState, target: ForeignMissionTarget) {
  const candidates = 'country' in target ? [target.country] : 'neighbors' in target ? routeProfile(state.playerNationId).nearby.split(' ')
    : Object.values(state.nations).filter(nation => nation.continentId === target.continent).map(nation => nation.id);
  return candidates.filter(id => bilateralRelation(state, id) !== undefined);
}

export function assignForeignMission(state: GameState, personId: string, kind: ForeignMissionKind, target: ForeignMissionTarget, months: number) {
  const office = state.exterior;
  if (!office || !canTakeDirectExecutiveDecision(state) || !Object.hasOwn(foreignMissions, kind) || ![3, 6, 12].includes(months)
    || !activeForeignEnvoys(state).some(row => row.id === personId && !row.custodyCaseId) || !missionCountries(state, target).length) return state;
  const current = office.missions.find(mission => !mission.closed && mission.personId === personId);
  if (current?.kind === kind && current.months === months && JSON.stringify(current.target) === JSON.stringify(target)) return state;
  const missions = office.missions.map(mission => mission === current ? closeProfessionalAssignment(mission, state.currentDate, 'interrumpida') : mission);
  return { ...state, exterior: { ...office, nextMission: office.nextMission + 1, missions: [...missions, {
    id: `mision-exterior-${office.nextMission}`, personId, kind, target, assignedOn: state.currentDate, months, progress: 0, impact: 0, effortMonths: 0,
  }] } };
}

export function cancelForeignMission(state: GameState, id: string) {
  if (!state.exterior || !canTakeDirectExecutiveDecision(state) || !state.exterior.missions.some(row => row.id === id && !row.closed)) return state;
  return { ...state, exterior: { ...state.exterior, missions: state.exterior.missions.map(mission => mission.id === id
    ? closeProfessionalAssignment(mission, state.currentDate, 'cancelada') : mission) } };
}

export function outreachStrength(state: GameState, nation: string, kind: ForeignMissionKind) {
  const effect = state.exterior?.outreach[nation]?.[kind];
  return effect && state.currentDate < effect.until ? effect.strength : 0;
}
