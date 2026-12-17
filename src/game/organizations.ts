import type { CivicIssue, CivicState } from './types';
import { canActPublicly } from './constitution/rules';
import type { Provisions } from './constitution/catalog';

export type OrganizationCategory = 'sindicato' | 'patronal' | 'asociacion' | 'medio' | 'religion' | 'secta';

export const ORGANIZATION_CATEGORIES: Record<OrganizationCategory, string> = {
  sindicato: 'Sindicatos', patronal: 'Patronales', asociacion: 'Asociaciones y plataformas',
  medio: 'Medios de comunicación', religion: 'Confesiones religiosas', secta: 'Movimientos espirituales y sectas',
};

export interface SocialGroup {
  id: string;
  name: string;
  category: OrganizationCategory;
  kind: string;
  description: string;
  color: string;
  logoUrl?: string;
  axis: number;
  socialAxis: number;
  /** Fictional scenario membership/audience in millions. Audiences may overlap. */
  members: number;
  reach: number;
  faith?: string;
  interests: Partial<Record<CivicIssue, number>>;
}

const C = { sindicato: '#c97473', patronal: '#82a4bb', asociacion: '#b6a477', medio: '#a899c7', religion: '#b99772', secta: '#8ca3ba' };
function group(id: string, name: string, category: OrganizationCategory, axis: number, socialAxis: number,
  members: number, reach: number, description: string, interests: SocialGroup['interests'], faith?: string): SocialGroup {
  return { id, name, category, kind: ORGANIZATION_CATEGORIES[category], axis, socialAxis, members, reach, description, interests, faith, color: C[category] };
}

/** Original scenario organizations. Their agendas, size and reach drive different reactions. */
export const SOCIAL_GROUPS: SocialGroup[] = [
  group('trabajo', 'Unión del Trabajo', 'sindicato', -49, -30, 1.1, 82, 'Central sindical de trabajadores de industria y servicios.', { empleo: -1, pensiones: -.8, fiscalidad: -.5, vivienda: -.4, industria: -.72, 'poder-adquisitivo': -.82 }),
  group('sindicato-libre', 'Confederación Sindical Libre', 'sindicato', -24, -12, .8, 75, 'Sindicato reformista con implantación en grandes empresas.', { empleo: -.8, pensiones: -.6, sanidad: -.4, 'poder-adquisitivo': -.6 }),
  group('funcionarios', 'Federación de Empleados Públicos', 'sindicato', -25, -8, .48, 68, 'Defiende los salarios y el empleo de las administraciones.', { empleo: -.8, fiscalidad: -.4, sanidad: -.6, educacion: -.6, 'sector-publico': -1, integracion: -.35 }),
  group('docentes', 'Unión de Docentes', 'sindicato', -45, -56, .26, 64, 'Representa al profesorado y reclama más recursos educativos.', { educacion: -1, empleo: -.6, religion: -.6, laicismo: -.65, jovenes: -.7 }),
  group('sanitarios', 'Coordinadora de Profesionales Sanitarios', 'sindicato', -20, -25, .22, 66, 'Personal sanitario que negocia financiación y condiciones laborales.', { sanidad: -1, empleo: -.6, cancer: -.55, sida: -.45, tabaco: -.35 }),
  group('transporte', 'Unión de Transportistas', 'sindicato', 3, 15, .18, 60, 'Organiza a conductores y personal del transporte.', { empleo: -.7, energia: .6, fiscalidad: .5, transporte: -1, 'transporte-terrestre': -.85, 'transporte-ferroviario': -.45 }),
  group('empresas', 'Círculo Empresarial', 'patronal', 48, 15, .3, 88, 'Asociación de grandes empresas con capacidad de presión económica.', { fiscalidad: 1, empleo: 1, energia: .65, vivienda: .5, pensiones: .4, empresas: .95, industria: .8, seguridad: .42 }),
  group('pymes', 'Confederación de Pymes', 'patronal', 28, 7, 1.4, 77, 'Empresas pequeñas que priorizan costes, crédito y demanda interna.', { fiscalidad: .8, empleo: .7, energia: -.3, empresas: .9, digital: .45, seguridad: .35 }),
  group('autonomos', 'Federación de Autónomos', 'patronal', 14, 4, .65, 69, 'Trabajadores por cuenta propia y pequeños comercios.', { fiscalidad: .8, empleo: .4, pensiones: -.4, empresas: .7 }),
  group('agricultores', 'Unión del Campo', 'asociacion', 21, 25, .32, 66, 'Agricultores y ganaderos pendientes de costes y ayudas agrarias.', { energia: .5, fiscalidad: .4, empleo: .2, vivienda: -.2, agricultura: -.95, medioambiente: .45 }),
  group('inquilinos', 'Plataforma de Inquilinos', 'asociacion', -34, -37, .8, 74, 'Moviliza a hogares afectados por el precio del alquiler.', { vivienda: -1, empleo: -.4, energia: -.35, jovenes: -.5, 'poder-adquisitivo': -.7 }),
  group('propietarios', 'Asociación de Pequeños Propietarios', 'asociacion', 21, 11, .6, 67, 'Propietarios que alquilan una o varias viviendas.', { vivienda: 1, fiscalidad: .6, energia: -.45 }),
  group('verde', 'Alianza por el Clima', 'asociacion', -26, -55, .4, 73, 'Campañas sobre emisiones, biodiversidad y transición energética.', { energia: -1, vivienda: -.3, defensa: -.4, medioambiente: -1, animales: -.6, 'independencia-energetica': -.7 }),
  group('consumidores', 'Federación de Consumidores', 'asociacion', -8, -10, .75, 76, 'Vigila precios, derechos del consumidor y servicios esenciales.', { fiscalidad: -.5, energia: -.7, vivienda: -.7, sanidad: -.5, 'poder-adquisitivo': -1, transporte: -.55, privacidad: -.55, alcohol: -.35 }),
  group('pensionistas', 'Federación de Pensionistas', 'asociacion', 4, 16, 1.3, 78, 'Defiende las pensiones públicas y la asistencia a mayores.', { pensiones: -1, sanidad: -.8, vivienda: -.4, fiscalidad: -.3, 'personas-ancianas': -1 }),
  group('escuela', 'Foro por la Escuela Laica', 'asociacion', -38, -80, .2, 57, 'Plataforma por una educación pública aconfesional.', { educacion: -1, religion: -1, fiscalidad: -.3, laicismo: -1 }),
  group('estudiantes', 'Coordinadora de Estudiantes', 'asociacion', -51, -67, .45, 64, 'Reclama becas, acceso universitario y vivienda estudiantil.', { educacion: -1, vivienda: -.8, libertades: -1, jovenes: -1, investigacion: -.7 }),
  group('familias', 'Foro de Familias', 'asociacion', 26, 58, .36, 63, 'Organizaciones de padres y madres con orientación tradicional.', { educacion: .8, religion: .6, libertades: .7, pensiones: -.3, familia: .8, infancia: -.8, 'valores-conservadores': .8 }),
  group('igualdad', 'Red por la Igualdad', 'asociacion', -48, -78, .24, 65, 'Asociaciones feministas y de igualdad de derechos.', { libertades: -1, empleo: -.5, sanidad: -.5, 'derechos-mujer': -1, 'derechos-lgtb': -.85, aborto: -.65, 'adopcion-homoparental': -.7, seguridad: .28, infancia: -.66 }),
  group('derechos', 'Liga de Derechos Civiles', 'asociacion', -15, -82, .21, 66, 'Defiende garantías judiciales y libertades individuales.', { libertades: -1, seguridad: -.8, medios: -1, religion: -.5, justicia: -.8, privacidad: -1, 'restriccion-armas': -.55, 'pena-de-muerte': -.8 }),
  group('migrantes', 'Mesa de Comunidades Migrantes', 'asociacion', -24, -42, .5, 54, 'Representación plural de comunidades de origen extranjero.', { libertades: -.8, empleo: -.6, vivienda: -.7, religion: -.3, integracion: -1, 'inmigracion-controlada': -.6, humanitario: -.5 }),
  group('veteranos', 'Hermandad de Veteranos', 'asociacion', 48, 65, .12, 52, 'Antiguos miembros de las fuerzas armadas y sus familias.', { defensa: 1, seguridad: .6, pensiones: -.6, 'servicio-nacional': .75, 'retirada-tropas': -.6 }),
  group('cultura', 'Unión de Creadores', 'asociacion', -36, -55, .16, 69, 'Profesionales de las artes, el cine, la música y la literatura.', { cultura: -1, medios: -1, libertades: -.8, cine: -.8, literatura: -.65, pintura: -.5, teatro: -.6 }),
  group('ciencia', 'Consejo de Investigadores', 'asociacion', -17, -46, .09, 58, 'Defiende la investigación y la autonomía científica.', { educacion: -1, sanidad: -.5, energia: -.6, investigacion: -1, 'fisica-quimica': -.7, genetica: -.65, 'ia-etica': -.65 }),
  group('deporte', 'Federación de Deporte de Base', 'asociacion', -4, -7, .7, 58, 'Clubes y federaciones de deporte amateur.', { cultura: -.8, educacion: -.4, deporte: -.95, futbol: -.55, tenis: -.45 }),
  group('publica', 'Radiotelevisión Nacional', 'medio', -6, -12, 8.5, 88, 'Servicio público audiovisual de alcance estatal.', { medios: -.8, cultura: -.5, 'sector-publico': -.55, cine: -.4 }),
  group('diario-progreso', 'El Progreso', 'medio', -43, -62, 2.4, 77, 'Diario de orientación progresista y editorial social.', { medios: -1, libertades: -.9, empleo: -.5 }),
  group('diario-nacional', 'Diario Nacional', 'medio', 46, 55, 2.1, 78, 'Diario conservador con influencia en el debate nacional.', { medios: -.7, seguridad: .7, religion: .4, fiscalidad: .6, 'valores-conservadores': .8 }),
  group('economico', 'Mercado y Empresa', 'medio', 62, 12, .7, 67, 'Prensa económica centrada en empresas, inversión y fiscalidad.', { fiscalidad: 1, empleo: .8, medios: -.7, empresas: .8, industria: .6 }),
  group('radio-civica', 'Radio Cívica', 'medio', -18, -24, 3.2, 74, 'Cadena de radio de información y debate político.', { medios: -1, libertades: -.8, vivienda: -.4 }),
  group('canal-actual', 'Canal Actual', 'medio', 18, 22, 4.8, 81, 'Televisión privada con gran audiencia generalista.', { medios: -.9, seguridad: .3, fiscalidad: .5 }),
  group('digital', 'La Plaza Digital', 'medio', -12, -51, 1.6, 62, 'Medio digital con especial atención a transparencia y derechos.', { medios: -1, libertades: -1, seguridad: -.5, digital: -.65, privacidad: -.9, 'ia-etica': -.7 }),
  group('confesiones', 'Consejo Interconfesional', 'religion', 32, 67, .25, 52, 'Mesa de diálogo entre comunidades religiosas.', { educacion: 1, vivienda: -.6, pensiones: -.5, religion: .7, humanitario: -.6, laicismo: .7 }),
  group('catolica', 'Consejo Católico', 'religion', 30, 79, 14, 86, 'Representación de las comunidades de tradición católica.', { religion: 1, educacion: 1, libertades: .8, vivienda: -.5, pensiones: -.5, familia: .8, aborto: .8, eutanasia: .75 }, 'Católica'),
  group('evangelica', 'Federación Evangélica', 'religion', 23, 69, .9, 47, 'Comunidades protestantes y evangélicas.', { religion: .8, educacion: .6, libertades: .4 }, 'Evangélica'),
  group('islamica', 'Consejo de Comunidades Islámicas', 'religion', 10, 62, 1.6, 53, 'Federación de comunidades musulmanas.', { religion: .8, educacion: .5, vivienda: -.6, libertades: -.2 }, 'Musulmana'),
  group('judia', 'Federación de Comunidades Judías', 'religion', 15, 30, .06, 38, 'Representación de congregaciones judías.', { religion: .7, seguridad: .4, libertades: -.4 }, 'Judía'),
  group('budista', 'Unión Budista', 'religion', -14, -25, .09, 32, 'Comunidades budistas con programas de cooperación.', { religion: .5, defensa: -.6, energia: -.6 }, 'Budista'),
  group('humanistas', 'Unión Humanista', 'asociacion', -29, -92, .14, 45, 'Defiende el pensamiento secular y la libertad de conciencia.', { religion: -1, educacion: -.8, libertades: -1, laicismo: -1, 'lucha-sectas': -.7 }, 'Sin confesión'),
  group('luz-alba', 'Comunidad Luz del Alba', 'secta', -6, 38, .018, 23, 'Movimiento espiritual ficticio de liderazgo personalista.', { religion: 1, libertades: -.3, 'lucha-sectas': .75 }, 'Luz del Alba'),
  group('sendero', 'Círculo del Sendero Interior', 'secta', 17, 22, .012, 18, 'Comunidad espiritual ficticia con organización propia.', { religion: .8, educacion: .3, 'lucha-sectas': .65 }, 'Sendero Interior'),
];

export const INTERIOR_ORGANIZATIONS = [
  group('fuerzas-seguridad', 'Federación de Fuerzas de Seguridad', 'sindicato', 9, 21, .075, 49,
    'Representa necesidades de personal, formación y equipamiento en seguridad pública.', { seguridad: .96, 'sector-publico': -.62, justicia: -.48 }),
  group('victimas-seguridad', 'Federación de Víctimas y Protección Ciudadana', 'asociacion', -10, -13, .14, 53,
    'Defiende la asistencia a las víctimas, la prevención y una respuesta proporcionada.', { seguridad: .87, justicia: -.68, 'derechos-mujer': -.72, infancia: -.57 }),
  group('bomberos-emergencias', 'Federación de Bomberos y Emergencias', 'sindicato', -18, -6, .033, 45,
    'Agrupa a profesionales de bomberos, protección civil y emergencias.', { seguridad: .67, 'sector-publico': -.75, medioambiente: -.48 }),
];
SOCIAL_GROUPS.push(...INTERIOR_ORGANIZATIONS);

export const GROUP_BY_ID: Record<string, SocialGroup> = Object.fromEntries(SOCIAL_GROUPS.map(g => [g.id, g]));

export interface SectorUnion extends SocialGroup {
  activityId: string;
  createdOn: string;
  category: 'sindicato';
  history: { date: string; label: string }[];
}

export function organizationById(civic: Pick<CivicState, 'sectorUnions'>, id: string): SocialGroup | undefined {
  return civic.sectorUnions?.[id] ?? GROUP_BY_ID[id];
}

export function organizationsFor(civic: Pick<CivicState, 'sectorUnions'> & Partial<Pick<CivicState, 'organizations'>>): SocialGroup[] {
  const active = civic.organizations ? SOCIAL_GROUPS.filter(group => !INTERIOR_ORGANIZATIONS.includes(group) || civic.organizations![group.id]) : SOCIAL_GROUPS;
  return civic.sectorUnions ? [...active, ...Object.values(civic.sectorUnions)] : active;
}

export function organizationsWithVoice(civic: Pick<CivicState, 'sectorUnions'>, provisions?: Provisions): SocialGroup[] {
  return provisions && !canActPublicly(provisions, 'sindicato') ? SOCIAL_GROUPS : organizationsFor(civic);
}
