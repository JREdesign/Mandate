export const JUSTICE_AREAS = [
  ['tribunales', 'Tribunales y juzgados', 24, 'Medios para que los tribunales puedan resolver asuntos y mantener sus salas en funcionamiento.'],
  ['fiscalia', 'Fiscalía', 11, 'Recursos para que la Fiscalía tramite los asuntos penales que remite Interior.'],
  ['anticorrupcion', 'Lucha contra la corrupción', 4, 'Medios especializados para examinar indicios de corrupción y garantizar la tramitación de esos asuntos.'],
  ['administracion', 'Administración de Justicia', 16, 'Organización de expedientes y medios de apoyo a quienes trabajan en la Justicia.'],
  ['asistencia', 'Asistencia jurídica gratuita', 8, 'Medios para facilitar el acceso de la población a los procedimientos judiciales y a la defensa.'],
  ['registro', 'Registro Civil', 5, 'Medios para inscribir y tramitar los asuntos del estado civil de las personas.'],
  ['prisiones', 'Instituciones penitenciarias', 22, 'Recursos para que los centros penitenciarios puedan alojar a personas en condiciones adecuadas.'],
  ['reinsercion', 'Reinserción penitenciaria', 5, 'Programas de reinserción y seguimiento de las salidas.'],
  ['victimas', 'Atención a víctimas', 4, 'Medios para ayudar a las víctimas y facilitar su acceso a la Justicia.'],
  ['religion', 'Asuntos religiosos', 1, 'Recursos para el registro y la supervisión de las entidades religiosas conforme a la ley.'],
] as const;

export type JusticeArea = typeof JUSTICE_AREAS[number][0];
export type JusticeLevels = Partial<Record<JusticeArea, number>>;
export const JUSTICE_BY_AREA = Object.fromEntries(JUSTICE_AREAS.map(row => [row[0], row])) as Record<JusticeArea, typeof JUSTICE_AREAS[number]>;

export const JUSTICE_FACILITIES = {
  juzgados: { name: 'Juzgados y tribunales', unit: 'unidades', cost: 8.5, work: 142, maintenance: .024, operation: .021 },
  prisiones: { name: 'Centros penitenciarios', unit: 'centros', cost: 290, work: 3200, maintenance: .021, operation: .083 },
} as const;
export type JusticeFacilityId = keyof typeof JUSTICE_FACILITIES;
export const justiceFacilityIds: JusticeFacilityId[] = ['juzgados', 'prisiones'];

export const JUSTICE_POSTS = {
  'presidencia-organo-judicial': 'Presidencia del máximo órgano judicial',
  'fiscalia-general': 'Fiscalía General',
  'representacion-justicia': 'Representación de profesionales de Justicia',
} as const;
export type JusticePost = keyof typeof JUSTICE_POSTS;
export const isJusticePost = (id: string | null | undefined): id is JusticePost => !!id && Object.hasOwn(JUSTICE_POSTS, id);

const spain = {
  judges: 5650, judgePayUSD: 6500, trainingMonths: 9, trainingMonthly: 64, turnover: .0021,
  pending: 3_900_000, monthlyCases: 635_000, monthlyCivil: 542_000, initialPenalShare: .15,
  prisoners: 59_226, places: 68_500, buildings: { juzgados: 3900, prisiones: 82 }, placesPerPrison: 760,
  trust: 61, stayMonths: 32,
  prisonWeights: {
    'ES-ANDALUCIA': 13128, 'ES-ARAGON': 1641, 'ES-PRINCIPADO_DE_ASTU': 1074, 'ES-ISLAS_BALEARES': 1531,
    'ES-ISLAS_CANARIAS': 3720, 'ES-CANTABRIA': 372, 'ES-CASTILLA_Y_LEON': 4459, 'ES-CASTILLA_LA_MANCHA': 1691,
    'ES-CATALUNA': 8592, 'ES-COMUNIDAD_VALENCIA': 6608, 'ES-EXTREMADURA': 978, 'ES-GALICIA': 3187,
    'ES-COMUNIDAD_DE_MADRI': 7612, 'ES-REGION_DE_MURCIA': 1707, 'ES-NAVARRA': 414, 'ES-PAIS_VASCO': 1687,
    'ES-LA_RIOJA': 393, 'ES-CE': 264, 'ES-ML': 168,
  } as Record<string, number>,
};

const profiles: Partial<Record<string, typeof spain>> = { '724': spain };
export const justiceProfile = (nationId: string) => profiles[nationId];
