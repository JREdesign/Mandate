import type { CivicIssue } from './types';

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
  group('trabajo', 'Unión del Trabajo', 'sindicato', -49, -30, 1.1, 82, 'Central sindical de trabajadores de industria y servicios.', { empleo: -1, pensiones: -.8, fiscalidad: -.5, vivienda: -.4 }),
  group('sindicato-libre', 'Confederación Sindical Libre', 'sindicato', -24, -12, .8, 75, 'Sindicato reformista con implantación en grandes empresas.', { empleo: -.8, pensiones: -.6, sanidad: -.4 }),
  group('funcionarios', 'Federación de Empleados Públicos', 'sindicato', -25, -8, .48, 68, 'Defiende los salarios y el empleo de las administraciones.', { empleo: -.8, fiscalidad: -.4, sanidad: -.6, educacion: -.6 }),
  group('docentes', 'Unión de Docentes', 'sindicato', -45, -56, .26, 64, 'Representa al profesorado y reclama más recursos educativos.', { educacion: -1, empleo: -.6, religion: -.6 }),
  group('sanitarios', 'Coordinadora de Profesionales Sanitarios', 'sindicato', -20, -25, .22, 66, 'Personal sanitario que negocia financiación y condiciones laborales.', { sanidad: -1, empleo: -.6 }),
  group('transporte', 'Unión de Transportistas', 'sindicato', 3, 15, .18, 60, 'Organiza a conductores y personal del transporte.', { empleo: -.7, energia: .6, fiscalidad: .5 }),
  group('empresas', 'Círculo Empresarial', 'patronal', 48, 15, .3, 88, 'Asociación de grandes empresas con capacidad de presión económica.', { fiscalidad: 1, empleo: 1, energia: .65, vivienda: .5, pensiones: .4 }),
  group('pymes', 'Confederación de Pymes', 'patronal', 28, 7, 1.4, 77, 'Empresas pequeñas que priorizan costes, crédito y demanda interna.', { fiscalidad: .8, empleo: .7, energia: -.3 }),
  group('autonomos', 'Federación de Autónomos', 'patronal', 14, 4, .65, 69, 'Trabajadores por cuenta propia y pequeños comercios.', { fiscalidad: .8, empleo: .4, pensiones: -.4 }),
  group('agricultores', 'Unión del Campo', 'asociacion', 21, 25, .32, 66, 'Agricultores y ganaderos pendientes de costes y ayudas agrarias.', { energia: .5, fiscalidad: .4, empleo: .2, vivienda: -.2 }),
  group('inquilinos', 'Plataforma de Inquilinos', 'asociacion', -34, -37, .8, 74, 'Moviliza a hogares afectados por el precio del alquiler.', { vivienda: -1, empleo: -.4, energia: -.35 }),
  group('propietarios', 'Asociación de Pequeños Propietarios', 'asociacion', 21, 11, .6, 67, 'Propietarios que alquilan una o varias viviendas.', { vivienda: 1, fiscalidad: .6, energia: -.45 }),
  group('verde', 'Alianza por el Clima', 'asociacion', -26, -55, .4, 73, 'Campañas sobre emisiones, biodiversidad y transición energética.', { energia: -1, vivienda: -.3, defensa: -.4 }),
  group('consumidores', 'Federación de Consumidores', 'asociacion', -8, -10, .75, 76, 'Vigila precios, derechos del consumidor y servicios esenciales.', { fiscalidad: -.5, energia: -.7, vivienda: -.7, sanidad: -.5 }),
  group('pensionistas', 'Federación de Pensionistas', 'asociacion', 4, 16, 1.3, 78, 'Defiende las pensiones públicas y la asistencia a mayores.', { pensiones: -1, sanidad: -.8, vivienda: -.4, fiscalidad: -.3 }),
  group('escuela', 'Foro por la Escuela Laica', 'asociacion', -38, -80, .2, 57, 'Plataforma por una educación pública aconfesional.', { educacion: -1, religion: -1, fiscalidad: -.3 }),
  group('estudiantes', 'Coordinadora de Estudiantes', 'asociacion', -51, -67, .45, 64, 'Reclama becas, acceso universitario y vivienda estudiantil.', { educacion: -1, vivienda: -.8, libertades: -1 }),
  group('familias', 'Foro de Familias', 'asociacion', 26, 58, .36, 63, 'Organizaciones de padres y madres con orientación tradicional.', { educacion: .8, religion: .6, libertades: .7, pensiones: -.3 }),
  group('igualdad', 'Red por la Igualdad', 'asociacion', -48, -78, .24, 65, 'Asociaciones feministas y de igualdad de derechos.', { libertades: -1, empleo: -.5, sanidad: -.5 }),
  group('derechos', 'Liga de Derechos Civiles', 'asociacion', -15, -82, .21, 66, 'Defiende garantías judiciales y libertades individuales.', { libertades: -1, seguridad: -.8, medios: -1, religion: -.5 }),
  group('migrantes', 'Mesa de Comunidades Migrantes', 'asociacion', -24, -42, .5, 54, 'Representación plural de comunidades de origen extranjero.', { libertades: -.8, empleo: -.6, vivienda: -.7, religion: -.3 }),
  group('veteranos', 'Hermandad de Veteranos', 'asociacion', 48, 65, .12, 52, 'Antiguos miembros de las fuerzas armadas y sus familias.', { defensa: 1, seguridad: .6, pensiones: -.6 }),
  group('cultura', 'Unión de Creadores', 'asociacion', -36, -55, .16, 69, 'Profesionales de las artes, el cine, la música y la literatura.', { cultura: -1, medios: -1, libertades: -.8 }),
  group('ciencia', 'Consejo de Investigadores', 'asociacion', -17, -46, .09, 58, 'Defiende la investigación y la autonomía científica.', { educacion: -1, sanidad: -.5, energia: -.6 }),
  group('deporte', 'Federación de Deporte de Base', 'asociacion', -4, -7, .7, 58, 'Clubes y federaciones de deporte amateur.', { cultura: -.8, educacion: -.4 }),
  group('publica', 'Radiotelevisión Nacional', 'medio', -6, -12, 8.5, 88, 'Servicio público audiovisual de alcance estatal.', { medios: -.8, cultura: -.5 }),
  group('diario-progreso', 'El Progreso', 'medio', -43, -62, 2.4, 77, 'Diario de orientación progresista y editorial social.', { medios: -1, libertades: -.9, empleo: -.5 }),
  group('diario-nacional', 'Diario Nacional', 'medio', 46, 55, 2.1, 78, 'Diario conservador con influencia en el debate nacional.', { medios: -.7, seguridad: .7, religion: .4, fiscalidad: .6 }),
  group('economico', 'Mercado y Empresa', 'medio', 62, 12, .7, 67, 'Prensa económica centrada en empresas, inversión y fiscalidad.', { fiscalidad: 1, empleo: .8, medios: -.7 }),
  group('radio-civica', 'Radio Cívica', 'medio', -18, -24, 3.2, 74, 'Cadena de radio de información y debate político.', { medios: -1, libertades: -.8, vivienda: -.4 }),
  group('canal-actual', 'Canal Actual', 'medio', 18, 22, 4.8, 81, 'Televisión privada con gran audiencia generalista.', { medios: -.9, seguridad: .3, fiscalidad: .5 }),
  group('digital', 'La Plaza Digital', 'medio', -12, -51, 1.6, 62, 'Medio digital con especial atención a transparencia y derechos.', { medios: -1, libertades: -1, seguridad: -.5 }),
  group('confesiones', 'Consejo Interconfesional', 'religion', 32, 67, .25, 52, 'Mesa de diálogo entre comunidades religiosas.', { educacion: 1, vivienda: -.6, pensiones: -.5, religion: .7 }),
  group('catolica', 'Consejo Católico', 'religion', 30, 79, 14, 86, 'Representación de las comunidades de tradición católica.', { religion: 1, educacion: 1, libertades: .8, vivienda: -.5, pensiones: -.5 }, 'Católica'),
  group('evangelica', 'Federación Evangélica', 'religion', 23, 69, .9, 47, 'Comunidades protestantes y evangélicas.', { religion: .8, educacion: .6, libertades: .4 }, 'Evangélica'),
  group('islamica', 'Consejo de Comunidades Islámicas', 'religion', 10, 62, 1.6, 53, 'Federación de comunidades musulmanas.', { religion: .8, educacion: .5, vivienda: -.6, libertades: -.2 }, 'Musulmana'),
  group('judia', 'Federación de Comunidades Judías', 'religion', 15, 30, .06, 38, 'Representación de congregaciones judías.', { religion: .7, seguridad: .4, libertades: -.4 }, 'Judía'),
  group('budista', 'Unión Budista', 'religion', -14, -25, .09, 32, 'Comunidades budistas con programas de cooperación.', { religion: .5, defensa: -.6, energia: -.6 }, 'Budista'),
  group('humanistas', 'Unión Humanista', 'asociacion', -29, -92, .14, 45, 'Defiende el pensamiento secular y la libertad de conciencia.', { religion: -1, educacion: -.8, libertades: -1 }, 'Sin confesión'),
  group('luz-alba', 'Comunidad Luz del Alba', 'secta', -6, 38, .018, 23, 'Movimiento espiritual ficticio de liderazgo personalista.', { religion: 1, libertades: -.3 }, 'Luz del Alba'),
  group('sendero', 'Círculo del Sendero Interior', 'secta', 17, 22, .012, 18, 'Comunidad espiritual ficticia con organización propia.', { religion: .8, educacion: .3 }, 'Sendero Interior'),
];

export const GROUP_BY_ID: Record<string, SocialGroup> = Object.fromEntries(SOCIAL_GROUPS.map(g => [g.id, g]));
