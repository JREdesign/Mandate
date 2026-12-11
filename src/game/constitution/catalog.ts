export const CONSTITUTION_TITLES = [
  { id: 'I', name: 'Organización del Estado' },
  { id: 'II', name: 'Instituciones y poderes del Estado' },
  { id: 'III', name: 'Sistema político y electoral' },
  { id: 'IV', name: 'Derechos y libertades fundamentales' },
  { id: 'V', name: 'Orden económico y social' },
  { id: 'VI', name: 'Reforma constitucional' },
] as const;

type TitleId = typeof CONSTITUTION_TITLES[number]['id'];
export type EffectStage = 'jurídico' | 'transición' | 'pendiente';

function article<const Options extends Record<string, string>>(
  number: number, title: TitleId, name: string, stage: EffectStage, explanation: string, options: Options,
) {
  return { number, title, name, stage, explanation, options };
}

export const ARTICLES = {
  'forma-estado': article(1, 'I', 'Forma del Estado', 'transición', 'Define la naturaleza y la denominación de la jefatura del Estado. Una transición conserva las identidades y el historial de la campaña.', {
    monarquia: 'Monarquía', republica: 'República',
  }),
  'designacion-estado': article(2, 'I', 'Designación del jefe del Estado', 'transición', 'Establece quién designa a la jefatura del Estado. La provisión de una nueva jefatura puede requerir una transición provisional.', {
    hereditaria: 'Sucesión hereditaria', popular: 'Elección popular', parlamentaria: 'Elección parlamentaria', institucional: 'Designación por una institución del Estado',
  }),
  'poderes-estado': article(3, 'I', 'Poderes del jefe del Estado', 'jurídico', 'Fija la posición de la jefatura del Estado en el Ejecutivo. El Parlamento y la justicia conservan las competencias estipuladas en sus propios artículos.', {
    ceremonial: 'Poderes representativos y ceremoniales', compartidos: 'Poder ejecutivo compartido', direccion: 'Dirección del poder ejecutivo', plenos: 'Plenos poderes de gobierno',
  }),
  'designacion-gobierno': article(4, 'I', 'Designación del jefe del Gobierno', 'transición', 'Define la vía legal de designación. En el prototipo, el resultado electoral designa al Gobierno cuando corresponde y la nueva legislatura comienza directamente.', {
    parlamento: 'Elección por el Parlamento', popular: 'Elección popular directa', estado: 'Nombramiento por el jefe del Estado', unificada: 'La jefatura del Estado y del Gobierno recaen en la misma persona',
  }),
  'organizacion-territorial': article(5, 'I', 'Organización territorial', 'pendiente', 'Fija el marco de las competencias territoriales. El reparto concreto se desarrollará sobre los territorios de la campaña.', {
    centralizado: 'Estado centralizado', descentralizado: 'Estado descentralizado', federal: 'Estado federal', confederal: 'Estado confederal',
  }),
  'estado-religion': article(6, 'I', 'Relaciones entre el Estado y la religión', 'jurídico', 'Regula la posición institucional de la religión. La libertad individual y el culto tienen su propio artículo.', {
    laico: 'Estado laico', aconfesional: 'Estado aconfesional', confesional: 'Estado confesional', teocratico: 'Estado teocrático',
  }),
  'poder-legislativo': article(7, 'II', 'Poder legislativo', 'jurídico', 'Distribuye la potestad de aprobar legislación ordinaria. La reforma de la Constitución tiene su propio procedimiento.', {
    pleno: 'Parlamento con plena potestad legislativa', compartido: 'Potestad legislativa compartida entre Parlamento y Ejecutivo',
    consultivo: 'Parlamento consultivo', ejecutivo: 'Potestad legislativa exclusiva del Ejecutivo',
  }),
  'control-parlamentario': article(8, 'II', 'Control parlamentario del Gobierno', 'jurídico', 'Regula la confianza, los pactos parlamentarios y la moción de censura. Con control limitado puede negociarse el apoyo, con la censura fuera de las atribuciones del Parlamento.', {
    pleno: 'Control parlamentario pleno', limitado: 'Control parlamentario limitado', independiente: 'Gobierno independiente del control parlamentario',
  }),
  'independencia-judicial': article(9, 'II', 'Independencia judicial', 'pendiente', 'Define la relación jurídica de los jueces con el Ejecutivo. La actuación de los tribunales se desarrollará en Justicia.', {
    independiente: 'Poder judicial independiente', parcial: 'Poder judicial parcialmente dependiente del Ejecutivo', subordinado: 'Poder judicial subordinado al Ejecutivo',
  }),
  'control-constitucional': article(10, 'II', 'Control de constitucionalidad', 'jurídico', 'Determina a quién corresponde la supervisión constitucional. Las actuaciones ordinarias están sujetas a la Constitución vigente.', {
    independiente: 'Órgano constitucional independiente', gobierno: 'Control constitucional dependiente del Gobierno', ausente: 'Ausencia de control constitucional efectivo',
  }),
  'poderes-extraordinarios': article(11, 'II', 'Poderes extraordinarios del Gobierno', 'pendiente', 'Fija el marco de las futuras declaraciones de emergencia y sus controles.', {
    controlados: 'Poderes extraordinarios sujetos a control institucional', amplios: 'Amplios poderes de emergencia', sin_control: 'Poderes extraordinarios sin control institucional',
  }),
  'pluralidad-politica': article(12, 'III', 'Pluralidad política', 'jurídico', 'Determina qué partidos pueden actuar legalmente. Las organizaciones, afiliaciones y mandatos ya existentes conservan su identidad.', {
    libre: 'Multipartidismo libre', restringida: 'Multipartidismo restringido', unico: 'Partido único', prohibida: 'Prohibición de partidos políticos',
  }),
  'regimen-electoral': article(13, 'III', 'Régimen electoral', 'transición', 'Determina la competencia electoral y si pueden convocarse elecciones populares. El sufragio regula por separado el derecho individual al voto.', {
    libre: 'Elecciones libres y competitivas', restringido: 'Elecciones con participación restringida',
    no_competitivo: 'Elecciones no competitivas', sin_elecciones: 'Ausencia de elecciones populares',
  }),
  'sufragio': article(14, 'III', 'Derecho de sufragio', 'jurídico', 'Reconoce el voto ciudadano, permite que una futura ley defina sus restricciones o suprime el sufragio popular.', {
    universal: 'Sufragio universal de los ciudadanos adultos', restringido: 'Sufragio restringido', ausente: 'Ausencia de sufragio popular',
  }),
  'duracion-legislatura': article(15, 'III', 'Duración de la legislatura', 'transición', 'Recalcula la renovación ordinaria a partir del inicio de la legislatura en curso.', {
    dos: 'Dos años', tres: 'Tres años', cuatro: 'Cuatro años', cinco: 'Cinco años', seis: 'Seis años', siete: 'Siete años', diez: 'Diez años', indefinida: 'Legislatura indefinida',
  }),
  'mandato-gobernante': article(16, 'III', 'Duración del mandato del gobernante', 'transición', 'Fija la duración del cargo ejecutivo a partir de su toma de posesión, que puede ser distinta del comienzo de la legislatura.', {
    parlamentario: 'Vinculado a la legislatura y a la confianza parlamentaria', cuatro: 'Mandato de cuatro años', cinco: 'Mandato de cinco años',
    seis: 'Mandato de seis años', siete: 'Mandato de siete años', diez: 'Mandato de diez años', indefinido: 'Mandato indefinido', vitalicio: 'Mandato vitalicio',
  }),
  'limite-mandatos': article(17, 'III', 'Límite de mandatos', 'jurídico', 'Condiciona una nueva toma de posesión según los mandatos ya ejercidos. Puede quedar sin aplicación según la naturaleza del cargo.', {
    uno: 'Un mandato', dos: 'Dos mandatos', tres: 'Tres mandatos', sin_limite: 'Sin límite de mandatos',
  }),
  'expresion': article(18, 'IV', 'Libertad de expresión', 'jurídico', 'Define el marco de las críticas y declaraciones políticas públicas. Los problemas y preferencias siguen formando parte de la simulación.', {
    garantizada: 'Libertad de expresión garantizada', restringida: 'Libertad de expresión restringida', controlada: 'Expresión política sometida al control del Estado',
  }),
  'prensa': article(19, 'IV', 'Libertad de prensa', 'jurídico', 'Define el marco jurídico de los medios. En el prototipo, los acontecimientos públicos siguen llegando a la crónica en todas las variantes.', {
    garantizada: 'Libertad de prensa garantizada', restringida: 'Prensa sometida a restricciones estatales', estatal: 'Medios de comunicación bajo control estatal',
  }),
  'reunion': article(20, 'IV', 'Derecho de reunión y manifestación', 'jurídico', 'Fija la legalidad de las manifestaciones. Las restricciones afectan a las protestas públicas del prototipo y el descontento conserva sus propias causas.', {
    garantizado: 'Derecho de reunión y manifestación garantizado', autorizada: 'Manifestaciones sujetas a autorización gubernamental', prohibida: 'Prohibición de manifestaciones públicas',
  }),
  'asociacion': article(21, 'IV', 'Libertad de asociación', 'jurídico', 'Fija el marco de actuación e independencia de las asociaciones y las patronales.', {
    garantizada: 'Libertad de asociación garantizada', autorizada: 'Asociaciones sujetas a autorización estatal',
    controlada: 'Asociaciones sometidas al control del Estado', prohibida: 'Prohibición de asociaciones independientes',
  }),
  'sindical': article(22, 'IV', 'Libertad sindical y derecho de huelga', 'jurídico', 'Regula el reconocimiento sindical y el derecho de huelga. Los sindicatos futuros compartirán este marco.', {
    garantizada: 'Libertad sindical y derecho de huelga garantizados', restringida: 'Libertad sindical con huelgas restringidas',
    estatal: 'Sindicatos sometidos al control estatal', prohibida: 'Prohibición de sindicatos independientes y huelgas',
  }),
  'religion': article(23, 'IV', 'Libertad religiosa', 'jurídico', 'Regula la práctica pública y las organizaciones de culto. Las creencias individuales tienen su propia evolución.', {
    garantizada: 'Libertad religiosa garantizada', restringida: 'Libertad religiosa restringida', estatal: 'Cultos sometidos al control estatal', prohibida: 'Prohibición de la práctica religiosa',
  }),
  'circulacion': article(24, 'IV', 'Libertad de circulación', 'jurídico', 'Delimita la movilidad de los ciudadanos. Los flujos agregados ajustan su volumen según la disposición vigente.', {
    garantizada: 'Libertad de circulación garantizada', exterior: 'Circulación internacional restringida', autorizada: 'Circulación interior y exterior sometida a autorización estatal',
  }),
  'igualdad': article(25, 'IV', 'Igualdad ante la ley', 'pendiente', 'Fija el marco de igualdad jurídica. Las excepciones concretas requieren legislación que identifique a quién y a qué se aplican.', {
    universal: 'Igualdad jurídica universal', excepciones: 'Igualdad jurídica con excepciones institucionales', diferenciada: 'Diferenciación jurídica entre colectivos',
  }),
  'garantias-judiciales': article(26, 'IV', 'Garantías judiciales', 'pendiente', 'Establece las garantías jurídicas frente a la actuación de las autoridades. Su tramitación corresponde a los futuros sistemas de Justicia e Interior.', {
    plenas: 'Garantías judiciales plenas', limitadas: 'Garantías judiciales limitadas', suspendidas: 'Garantías judiciales suspendidas',
  }),
  'privacidad': article(27, 'IV', 'Derecho a la privacidad', 'pendiente', 'Delimita las futuras actuaciones de seguridad, inteligencia e investigación sobre la vida privada y las comunicaciones.', {
    protegida: 'Privacidad y comunicaciones protegidas', limitada: 'Privacidad limitada por razones de seguridad', vigilancia: 'Amplias facultades estatales de vigilancia',
  }),
  'pena-muerte': article(28, 'IV', 'Pena de muerte', 'pendiente', 'Establece si la legislación penal puede contemplar la pena capital. Los delitos y procedimientos requieren su propia legislación.', {
    abolida: 'Abolida', excepcional: 'Permitida excepcionalmente', permitida: 'Permitida',
  }),
  'modelo-economico': article(29, 'V', 'Modelo económico', 'jurídico', 'Determina el marco de desarrollo productivo y la predisposición a invertir. La propiedad, la productividad y el crecimiento efectivos dependen de las decisiones, la financiación y la capacidad del tejido existente.', {
    libre: 'Economía libre', mixta: 'Economía mixta', dirigida: 'Economía dirigida',
    socialista_mercado: 'Economía socialista de mercado', planificada: 'Economía planificada',
  }),
  'propiedad-privada': article(30, 'V', 'Derecho a la propiedad privada', 'jurídico', 'Delimita la participación privada en actividades y las transmisiones de participaciones. La titularidad persiste hasta una actuación que la modifique.', {
    garantizada: 'Propiedad privada garantizada', subordinada: 'Propiedad privada subordinada a los intereses del Estado',
    limitada: 'Propiedad privada limitada a determinadas actividades', colectiva: 'Propiedad de los medios de producción exclusivamente pública o colectiva',
  }),
  'libertad-empresa': article(31, 'V', 'Libertad de empresa', 'jurídico', 'Determina en qué condiciones puede abrirse nueva actividad privada o financiar una ampliación. La actividad efectiva depende de las condiciones productivas.', {
    garantizada: 'Libertad de empresa garantizada', autorizada: 'Libertad de empresa sujeta a autorización estatal',
    limitada: 'Iniciativa privada limitada a actividades autorizadas', prohibida: 'Prohibición de la iniciativa empresarial privada',
  }),
  'sectores-estrategicos': article(32, 'V', 'Titularidad de sectores estratégicos', 'jurídico', 'Determina la participación privada en las actividades estratégicas identificadas en el escenario. El Gobierno puede impulsar proyectos públicos en todos los modelos.', {
    abierta: 'Libre participación pública y privada', mixta: 'Titularidad mixta y posibilidad de reserva pública', estatal: 'Sectores estratégicos reservados al Estado',
  }),
  'derechos-sociales': article(33, 'V', 'Derechos sociales', 'pendiente', 'Fija las responsabilidades de protección social y prestación de servicios. Los sistemas sectoriales deberán concretar sus programas y financiación.', {
    limitada: 'Protección social limitada', garantizada: 'Garantía de servicios públicos y protección social', universal: 'Garantía universal y amplia de derechos sociales',
  }),
  'reforma': article(34, 'VI', 'Procedimiento de reforma constitucional', 'jurídico', 'Establece el procedimiento de aprobación de todas las reformas. Los cambios de este artículo se aprueban conforme a la disposición que ya está en vigor.', {
    ejecutiva: 'Reforma por decisión del Ejecutivo', absoluta: 'Reforma por mayoría absoluta parlamentaria', dos_tercios: 'Reforma por mayoría de dos tercios parlamentaria',
  }),
};

export type ArticleId = keyof typeof ARTICLES;
export type Provisions = { [Id in ArticleId]: keyof typeof ARTICLES[Id]['options'] & string };
export const ARTICLE_IDS = Object.keys(ARTICLES) as ArticleId[];

export const ECONOMIC_MODEL_TEXT: Record<Provisions['modelo-economico'], string> = {
  libre: 'La iniciativa privada y el mercado fundamentan la actividad económica.',
  mixta: 'Coexisten la iniciativa empresarial privada y la intervención económica pública.',
  dirigida: 'El Estado define prioridades productivas y dirige la inversión estratégica.',
  socialista_mercado: 'La propiedad pública y colectiva fundamenta el modelo, con espacio para empresas privadas y mecanismos de mercado.',
  planificada: 'El Estado asume la planificación general de producción, inversión y asignación de recursos.',
};

export function isArticle(id: string): id is ArticleId {
  return Object.hasOwn(ARTICLES, id);
}

export function isAlternative(id: ArticleId, alternative: string) {
  return Object.hasOwn(ARTICLES[id].options, alternative);
}

export function alternativeLabel(id: ArticleId, alternative: string) {
  return (ARTICLES[id].options as Record<string, string>)[alternative] ?? 'Disposición desconocida';
}

export function articleLabel(id: ArticleId) {
  return `Art. ${ARTICLES[id].number} · ${ARTICLES[id].name}`;
}
