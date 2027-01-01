import type { CivicIssue } from './types';
import type { MinistryId } from './ministries';
import { ECONOMY_LAWS as ECO } from './economy/portfolioCatalog';

export interface MeasureControl {
  min: number;
  max: number;
  step: number;
  unit: string;
  baseline: number;
  proposal: number;
  /** Effects below apply per this many units above the scenario baseline. */
  effectUnit: number;
  variants?: string[];
  minimumActive?: number;
  zeroEquivalent?: number;
}

export interface LawProvision {
  id: string;
  label: string;
  options: readonly string[];
  baseline: number;
  weight: number;
}

export interface LawDefinition {
  id: string;
  policyId: string;
  ministry: MinistryId;
  issue: CivicIssue;
  relatedIssues?: readonly CivicIssue[];
  budgetAdjustment?: true;
  parliamentaryReservation?: true;
  administrative?: true;
  title: string;
  summary: string;
  debate: [string, string];
  /** Direction of a positive change. Negative values mean economically left or socially progressive. */
  axis: number;
  dimension: 'economica' | 'social';
  budget: number;
  /** A change to public receipts rather than to the ministry's expenditure. */
  affectsRevenue?: true;
  growth: number;
  inflation: number;
  stability: number;
  technology?: number;
  control?: MeasureControl;
  provisions?: readonly LawProvision[];
  groupEffects?: Record<string, number>;
  legacy?: boolean;
}

type MeasureInput = Omit<LawDefinition, 'policyId' | 'debate' | 'dimension'> & { dimension?: LawDefinition['dimension'] };
const measure = (m: MeasureInput): LawDefinition => ({
  policyId: m.id, dimension: 'economica', debate: ['Defiende los efectos de la medida.', 'Cuestiona sus consecuencias.'], ...m,
});
const amount = (baseline: number, proposal: number, min: number, max: number, step: number, unit: string, effectUnit: number): MeasureControl =>
  ({ baseline, proposal, min, max, step, unit, effectUnit });
const variants = (labels: string[], baseline: number, proposal: number): MeasureControl =>
  ({ min: 0, max: labels.length - 1, step: 1, unit: '', baseline, proposal, effectUnit: 1, variants: labels });

const economic = (id: string, title: string, summary: string, options: string[], baseline: number, axis: number,
  issue: CivicIssue = 'empresas') => measure({ id, title, summary, ministry: 'economia', issue, axis,
  parliamentaryReservation: true, budget: 0, growth: 0, inflation: 0, stability: 0,
  control: variants(options, baseline, baseline === options.length - 1 ? baseline - 1 : baseline + 1) });

/** Scenario values and coefficients are game balance, expressed in billions USD per month / points. */
export const MEASURES: LawDefinition[] = [
  measure({ id: 'iva', ministry: 'hacienda', issue: 'fiscalidad', relatedIssues: ['poder-adquisitivo'], affectsRevenue: true, title: 'IVA general', summary: 'Tipo general del impuesto sobre el consumo. Recauda con rapidez y encarece la cesta de la compra.',
    axis: 45, budget: .48, growth: -.06, inflation: .16, stability: -.25, control: amount(21, 22, 0, 35, .5, '%', 1),
    groupEffects: { consumidores: -1, trabajo: -.7, pymes: -.5, empresas: -.3 } }),
  measure({ id: 'irpf', ministry: 'hacienda', issue: 'fiscalidad', relatedIssues: ['poder-adquisitivo'], affectsRevenue: true, title: 'IRPF · tramo superior', summary: 'Tipo marginal aplicado a las rentas más altas. Aumentarlo redistribuye recursos y reduce la renta disponible en ese tramo.',
    axis: -65, budget: .16, growth: -.025, inflation: -.015, stability: .1, control: amount(45, 47, 0, 70, 1, '%', 1) }),
  measure({ id: 'sociedades', ministry: 'hacienda', issue: 'fiscalidad', relatedIssues: ['empresas'], affectsRevenue: true, title: 'Impuesto de sociedades', summary: 'Tipo general sobre los beneficios empresariales.',
    axis: -58, budget: .23, growth: -.05, inflation: -.01, stability: .04, control: amount(25, 24, 0, 50, 1, '%', 1) }),
  measure({ id: 'incentivos-fiscales-empresariales', ministry: 'hacienda', issue: 'fiscalidad', relatedIssues: ['empresas'], affectsRevenue: true,
    title: 'Marco de exenciones empresariales', summary: 'Fija cuánto puede reducir el Gobierno el impuesto sobre los beneficios de sectores y actividades. Si el límite alcanza el tipo general, se puede conceder una exoneración completa.',
    axis: 38, budget: 0, growth: 0, inflation: 0, stability: 0, control: amount(0, 5, 0, 50, 1, 'pp', 1) }),
  measure({ id: ECO.surcharge, ministry: 'hacienda', issue: 'fiscalidad', relatedIssues: ['empresas'], affectsRevenue: true,
    title: 'Marco de recargos empresariales', summary: 'Fija la subida máxima del impuesto sobre los beneficios que se puede aplicar a un sector o actividad. El tipo resultante tiene un límite del 85 %.',
    axis: -35, budget: 0, growth: 0, inflation: 0, stability: 0, control: amount(0, 10, 0, 60, 1, 'pp', 1) }),
  economic(ECO.regulation, 'Regulación empresarial', 'Modifica los costes de cumplimiento de las empresas y las condiciones para abrir y ampliar negocios.',
    ['Muy liberalizada', 'Simplificada', 'Ordinaria', 'Regulada', 'Muy restrictiva'], 2, -40),
  economic(ECO.foreign, 'Inversión extranjera', 'Fija las condiciones para nuevos proyectos de implantación y ampliaciones con capital extranjero. Las inversiones ya en servicio conservan sus activos.',
    ['Abierta', 'Favorable', 'Supervisada', 'Restringida', 'Prohibida'], 2, -35),
  economic(ECO.aid, 'Ayudas públicas a la inversión', 'Fija el nivel máximo que el Gobierno puede aprobar y pagar en los programas selectivos.',
    ['Prohibidas', 'Limitadas', 'Selectivas', 'Amplias', 'Intensivas'], 2, -40),
  economic(ECO.competition, 'Política de competencia', 'Determina cuánto puede concentrar una empresa dentro de cada mercado. La supervisión depende de los servicios financiados.',
    ['Intervención mínima', 'Básica', 'Ordinaria', 'Estricta', 'Muy estricta'], 2, -38),
  economic(ECO.strategic, 'Protección de actividades estratégicas', 'Condiciona nuevas inversiones en las actividades estratégicas, dentro del régimen de propiedad que permite la Constitución.',
    ['Libre mercado', 'Supervisión', 'Protección selectiva', 'Control reforzado', 'Reserva pública'], 1, -48),
  economic(ECO.entrepreneurship, 'Apoyo al emprendimiento', 'Facilita que los negocios nuevos se consoliden cuando tienen clientes, liquidez y personal.',
    ['Inexistente', 'Limitado', 'Moderado', 'Amplio', 'Prioritario'], 2, -24),
  measure({ id: ECO.contribution, ministry: 'hacienda', issue: 'empleo', relatedIssues: ['empresas'], affectsRevenue: true,
    title: 'Cotización de autónomos', summary: 'Fija la aportación sobre la base de cotización del trabajo por cuenta propia. Sustituye la aportación asalariada sobre esa parte de la base.',
    axis: -40, budget: 0, growth: 0, inflation: 0, stability: 0, control: amount(36.5, 32, 12, 55, .5, '%', 1) }),
  economic(ECO.entry, 'Inicio de actividad por cuenta propia', 'Modifica la proporción de nuevos negocios que puede empezar por cuenta propia. La apertura sigue dependiendo de la actividad y los fondos disponibles.',
    ['Requisitos mínimos', 'Simplificados', 'Ordinarios', 'Exigentes', 'Muy exigentes'], 2, -32, 'empleo'),
  economic(ECO.protection, 'Protección económica del trabajo autónomo', 'Sostiene la continuidad de pequeños negocios ante dificultades transitorias, según el apoyo de los servicios financiados y la liquidez del negocio.',
    ['Mínima', 'Básica', 'Ordinaria', 'Ampliada', 'Elevada'], 2, -35, 'empleo'),
  economic(ECO.startup, 'Incentivos al inicio de actividad', 'Facilita la puesta en marcha por cuenta propia cuando hay asistencia financiada y una oportunidad de negocio viable.',
    ['Inexistentes', 'Limitados', 'Moderados', 'Amplios', 'Intensivos'], 2, -29, 'empleo'),
  measure({ id: 'patrimonio', ministry: 'hacienda', issue: 'fiscalidad', relatedIssues: ['poder-adquisitivo'], affectsRevenue: true, title: 'Impuesto sobre grandes patrimonios', summary: 'Gravamen anual sobre grandes fortunas.',
    axis: -80, budget: .18, growth: -.03, inflation: -.01, stability: .1, control: amount(1, 1.5, 0, 5, .25, '%', .5) }),
  measure({ id: 'cotizacion-patronal', ministry: 'hacienda', issue: 'empleo', relatedIssues: ['empresas', 'social'], affectsRevenue: true, title: 'Cotización empresarial', summary: 'Contribución de las empresas a la financiación de la protección social.',
    axis: -46, budget: .35, growth: -.06, inflation: .025, stability: .1, control: amount(30, 29, 0, 50, .5, '%', 1) }),
  measure({ id: 'cotizacion-trabajador', ministry: 'hacienda', issue: 'empleo', relatedIssues: ['poder-adquisitivo'], affectsRevenue: true,
    title: 'Cotización del trabajador', summary: 'Aportación descontada del salario del trabajador.',
    axis: -30, budget: 0, growth: 0, inflation: 0, stability: 0, control: amount(6.5, 7, 0, 20, .5, '%', 1), groupEffects: { trabajo: -.9 } }),
  measure({ id: 'carburantes', ministry: 'hacienda', issue: 'energia', relatedIssues: ['poder-adquisitivo'], affectsRevenue: true,
    title: 'Impuesto sobre carburantes', summary: 'Gravamen por tonelada de combustible de uso final.',
    axis: -20, budget: 0, growth: 0, inflation: 0, stability: 0, control: amount(300, 320, 0, 800, 10, '€ / tonelada', 50), groupEffects: { transporte: -1, verde: .7 } }),
  ...['tabaco', 'alcohol'].map(id => measure({ id, ministry: 'hacienda', issue: 'fiscalidad', relatedIssues: ['sanidad'], affectsRevenue: true,
    title: 'Impuesto sobre el ' + id, summary: 'Tributo especial sobre las compras estimadas de ' + id + '.',
    axis: -15, budget: 0, growth: 0, inflation: 0, stability: 0, control: amount(0, 15, 0, 60, 1, '%', 10), groupEffects: { consumidores: -.5 } })),
  measure({ id: 'salario-publico', ministry: 'hacienda', issue: 'empleo', relatedIssues: ['sector-publico', 'poder-adquisitivo'], title: 'Salario del empleo público', summary: 'Índice salarial de los funcionarios respecto al inicio del escenario.',
    axis: -32, budget: -.16, growth: .015, inflation: .02, stability: .12, control: amount(100, 103, 70, 150, 1, 'índice', 1), groupEffects: { funcionarios: 1, pymes: -.4, empresas: -.5 } }),
  measure({ id: 'smi', ministry: 'trabajo', issue: 'empleo', relatedIssues: ['poder-adquisitivo'], title: 'Salario mínimo', summary: 'Retribución mínima mensual. Aumenta los ingresos de quienes menos ganan y los costes de las empresas que los contratan.',
    axis: -62, budget: -.08, growth: -.035, inflation: .045, stability: .3, control: amount(1200, 1250, 500, 2500, 25, '€ / mes', 100) }),
  measure({ id: 'jornada', ministry: 'trabajo', issue: 'empleo', relatedIssues: ['poder-adquisitivo'], title: 'Jornada laboral máxima', summary: 'Límite semanal de la jornada ordinaria de trabajo.',
    axis: 60, budget: .015, growth: .035, inflation: -.015, stability: -.25, control: amount(40, 37.5, 25, 48, .5, 'h / semana', 1) }),
  measure({ id: 'derecho-huelga', ministry: 'trabajo', issue: 'libertades', relatedIssues: ['empleo'], title: 'Derecho de huelga', summary: 'Garantías legales de la negociación colectiva y la interrupción de la actividad laboral.',
    axis: -70, dimension: 'social', budget: -.04, growth: -.035, inflation: 0, stability: .3,
    control: variants(['Restricciones amplias', 'Servicios mínimos', 'Garantía reforzada'], 1, 2), groupEffects: { trabajo: 1, funcionarios: 1, transporte: 1, empresas: -1, pymes: -.7 } }),
  measure({ id: 'jubilacion', ministry: 'asuntos-sociales', issue: 'pensiones', relatedIssues: ['personas-ancianas', 'empleo'], title: 'Edad de jubilación', summary: 'Edad ordinaria de acceso a la pensión. Retrasarla reduce el gasto y prolonga la vida laboral.',
    axis: 62, budget: .36, growth: .035, inflation: -.01, stability: -.5, control: amount(67, 66, 55, 75, .5, 'años', 1) }),
  measure({ id: 'pension-minima', ministry: 'asuntos-sociales', issue: 'pensiones', relatedIssues: ['personas-ancianas', 'poder-adquisitivo'], title: 'Pensión mínima', summary: 'Importe mensual garantizado por el sistema público.',
    axis: -58, budget: -.22, growth: .025, inflation: .03, stability: .4, control: amount(900, 950, 400, 1800, 25, '€ / mes', 100) }),
  measure({ id: 'prestacion-paro', ministry: 'trabajo', issue: 'empleo', relatedIssues: ['social', 'poder-adquisitivo'], title: 'Prestación por desempleo', summary: 'Porcentaje del salario anterior cubierto durante el periodo inicial de desempleo.',
    axis: -50, budget: -.13, growth: .015, inflation: .015, stability: .25, control: amount(70, 75, 20, 100, 5, '% del salario', 5) }),
  measure({ id: 'ayuda-familiar', ministry: 'asuntos-sociales', issue: 'pensiones', relatedIssues: ['familia', 'infancia'], title: 'Prestación por hijo', summary: 'Ayuda mensual a las familias con hijos a cargo.',
    axis: -30, budget: -.14, growth: .02, inflation: .015, stability: .3, control: amount(100, 150, 0, 500, 25, '€ / mes', 50), groupEffects: { familias: 1, catolica: .7, igualdad: .5 } }),
  measure({ id: 'financiacion-sanitaria', ministry: 'sanidad', issue: 'sanidad', relatedIssues: ['sector-publico'], budgetAdjustment: true, title: 'Financiación sanitaria pública', summary: 'Recursos públicos para asistencia, prevención y contratación de personal.',
    axis: -48, budget: -.73, growth: .025, inflation: .01, stability: .5, control: amount(6, 6.5, 2, 12, .25, '% del PIB', .5) }),
  measure({ id: 'cobertura-sanitaria', ministry: 'sanidad', issue: 'sanidad', relatedIssues: ['poder-adquisitivo'], title: 'Cobertura de medicamentos', summary: 'Parte del precio de los medicamentos cubierta por la sanidad pública.',
    axis: -42, budget: -.09, growth: .01, inflation: -.03, stability: .15, control: amount(60, 70, 0, 100, 5, '%', 10) }),
  measure({ id: 'ayuda-alquiler', ministry: 'vivienda', issue: 'vivienda', relatedIssues: ['jovenes', 'poder-adquisitivo'], budgetAdjustment: true, title: 'Ayuda al alquiler', summary: 'Ayuda mensual a hogares arrendatarios con ingresos bajos.',
    axis: -46, budget: -.15, growth: .01, inflation: .025, stability: .3, control: amount(150, 200, 0, 700, 25, '€ / mes', 50), groupEffects: { propietarios: .35, inquilinos: 1 } }),
  measure({ id: 'regulacion-alquiler', ministry: 'vivienda', issue: 'vivienda', relatedIssues: ['jovenes'], title: 'Regulación del alquiler', summary: 'Grado de intervención sobre las rentas y las condiciones de los contratos.',
    axis: -64, budget: -.03, growth: -.035, inflation: -.12, stability: .3,
    control: variants(['Precios libres', 'Límite anual de actualización', 'Tope en zonas tensionadas'], 1, 2) }),
  measure({ id: 'impuesto-carbono', ministry: 'medio-ambiente', issue: 'energia', relatedIssues: ['medioambiente', 'fiscalidad'], affectsRevenue: true, title: 'Impuesto al carbono', summary: 'Coste fiscal por tonelada de emisiones para incentivar fuentes con menos carbono.',
    axis: -50, budget: .12, growth: -.03, inflation: .035, stability: -.04, control: amount(30, 40, 0, 150, 5, '€ / tonelada', 10), groupEffects: { verde: 1, agricultores: -.7, transporte: -1, empresas: -.7 } }),
  measure({ id: 'mix-energetico', ministry: 'medio-ambiente', issue: 'energia', relatedIssues: ['independencia-energetica', 'medioambiente'], title: 'Prioridad energética', summary: 'Orientación de subvenciones y autorizaciones en el sistema energético.',
    axis: -46, budget: -.18, growth: .015, inflation: -.04, stability: .1,
    control: variants(['Combustibles fósiles', 'Gas y nuclear', 'Mix diversificado', 'Prioridad renovable'], 2, 3) }),
  measure({ id: 'ayuda-industrial', ministry: 'industria', issue: 'empleo', relatedIssues: ['industria', 'empresas'], budgetAdjustment: true, title: 'Ayudas a la industria', summary: 'Crédito presupuestario para modernización industrial y empleo.',
    axis: -22, budget: -.1, growth: .035, inflation: .01, stability: .1, control: amount(200, 250, 0, 1000, 25, 'M€ / mes', 100), groupEffects: { empresas: 1, trabajo: .8, pymes: .4 } }),
  measure({ id: 'ayuda-agraria', ministry: 'agricultura', issue: 'empleo', relatedIssues: ['agricultura'], budgetAdjustment: true, title: 'Subvenciones agrarias', summary: 'Apoyo presupuestario a agricultores y ganaderos.',
    axis: -18, budget: -.05, growth: .015, inflation: -.025, stability: .12, control: amount(150, 200, 0, 700, 25, 'M€ / mes', 50), groupEffects: { agricultores: 1, consumidores: .4, verde: -.3 } }),
  measure({ id: 'presupuesto-defensa', ministry: 'defensa', issue: 'defensa', relatedIssues: ['sector-publico'], budgetAdjustment: true, title: 'Presupuesto de defensa', summary: 'Financiación del personal y la preparación militar.',
    axis: 50, budget: -.73, growth: .015, inflation: .01, stability: .08, control: amount(2, 2.5, .5, 6, .25, '% del PIB', .5) }),
  measure({ id: 'servicio-militar', ministry: 'defensa', issue: 'defensa', relatedIssues: ['servicio-nacional'], title: 'Servicio militar', summary: 'Régimen de incorporación a las fuerzas armadas.',
    axis: 68, dimension: 'social', budget: -.14, growth: -.03, inflation: 0, stability: -.25,
    control: variants(['Ejército profesional', 'Servicio voluntario incentivado', 'Servicio obligatorio'], 0, 1), groupEffects: { veteranos: 1, estudiantes: -1, derechos: -.8 } }),
  measure({ id: 'plantilla-policia', ministry: 'interior', issue: 'seguridad', relatedIssues: ['sector-publico'], title: 'Objetivo de efectivos policiales',
    summary: 'Fija la dotación nacional en relación con la apertura. Las incorporaciones requieren disponibilidad laboral, formación y financiación.',
    axis: 23, budget: 0, growth: 0, inflation: 0, stability: 0, administrative: true, control: amount(100, 105, 50, 160, 1, '% de referencia', 5) }),
  measure({ id: 'vigilancia', ministry: 'interior', issue: 'libertades', relatedIssues: ['privacidad', 'seguridad'], title: 'Poderes de vigilancia', summary: 'Control judicial y límites a la vigilancia de las comunicaciones.',
    axis: 74, dimension: 'social', budget: 0, growth: 0, inflation: 0, stability: 0,
    control: variants(['Autorización judicial individual', 'Autorización administrativa', 'Vigilancia generalizada'], 0, 1),
    groupEffects: { derechos: -1, digital: -1, 'diario-progreso': -.8, veteranos: .6 } }),
  measure({ id: 'independencia-judicial', ministry: 'justicia', issue: 'libertades', relatedIssues: ['justicia'], title: 'Organización y nombramiento judicial', summary: 'Determina la vía de nombramiento dentro de la independencia establecida en la Constitución.',
    axis: -42, dimension: 'social', budget: 0, growth: 0, inflation: 0, stability: 0,
    control: variants(['Nombramiento del Ejecutivo', 'Control parlamentario', 'Órgano independiente'], 1, 2), groupEffects: { derechos: 1, digital: 1, empresas: .5 } }),
  measure({ id: 'becas', ministry: 'educacion', issue: 'educacion', relatedIssues: ['jovenes'], title: 'Beca de estudios', summary: 'Cuantía anual de referencia de las becas para estudiantes de bajos ingresos.',
    axis: -54, budget: -.06, growth: .015, inflation: 0, stability: .2, control: amount(2000, 2500, 0, 8000, 250, '€ / año', 500) }),
  measure({ id: 'tasas-universidad', ministry: 'educacion', issue: 'educacion', relatedIssues: ['jovenes'], affectsRevenue: true, title: 'Tasas universitarias', summary: 'Coste anual de referencia de la matrícula en la universidad pública.',
    axis: 52, budget: .035, growth: -.005, inflation: .005, stability: -.15, control: amount(1200, 1000, 0, 5000, 100, '€ / año', 200) }),
  measure({ id: 'religion-escuela', ministry: 'educacion', issue: 'religion', relatedIssues: ['educacion', 'laicismo'], title: 'Religión en la escuela', summary: 'Presencia de enseñanza confesional en los centros sostenidos con fondos públicos.',
    axis: 68, dimension: 'social', budget: -.02, growth: 0, inflation: 0, stability: 0,
    control: variants(['Ética común', 'Religión voluntaria', 'Enseñanza confesional obligatoria'], 1, 0) }),
  measure({ id: 'investigacion', ministry: 'ciencia', issue: 'educacion', relatedIssues: ['investigacion'], budgetAdjustment: true, title: 'Investigación pública', summary: 'Financiación de universidades, laboratorios y programas científicos.',
    axis: -30, budget: -.36, growth: .04, inflation: 0, stability: .08, technology: .4, control: amount(1, 1.25, .1, 4, .05, '% del PIB', .25), groupEffects: { ciencia: 1, empresas: .5, estudiantes: .6 } }),
  measure({ id: 'cultura-publica', ministry: 'cultura', issue: 'cultura', relatedIssues: ['cine', 'teatro'], budgetAdjustment: true, title: 'Ayudas a la cultura', summary: 'Subvenciones a creación artística, museos y patrimonio.',
    axis: -32, budget: -.05, growth: .015, inflation: 0, stability: .1, control: amount(100, 150, 0, 600, 25, 'M€ / mes', 50) }),
  measure({ id: 'libertad-prensa', ministry: 'cultura', issue: 'medios', relatedIssues: ['libertades'], title: 'Libertad de prensa', summary: 'Garantías de publicación y grado de control de los medios.',
    axis: -70, dimension: 'social', budget: -.01, growth: .01, inflation: 0, stability: .2,
    control: variants(['Censura previa', 'Licencias discrecionales', 'Garantías de independencia'], 2, 1), groupEffects: { publica: 1, 'diario-nacional': 1, economico: 1, digital: 1, 'diario-progreso': 1 } }),
  measure({ id: 'deporte-base', ministry: 'cultura', issue: 'cultura', relatedIssues: ['deporte'], budgetAdjustment: true, title: 'Financiación del deporte de base', summary: 'Apoyo a clubes, federaciones y actividad deportiva amateur.',
    axis: -18, budget: -.025, growth: .005, inflation: 0, stability: .08, control: amount(50, 75, 0, 300, 25, 'M€ / mes', 25), groupEffects: { deporte: 1, familias: .5 } }),
  measure({ id: 'regimen-cultos', ministry: 'justicia', issue: 'religion', relatedIssues: ['laicismo'], title: 'Relación entre Estado y confesiones', summary: 'Reconocimiento, financiación y libertad de culto de las comunidades religiosas.',
    axis: 70, dimension: 'social', budget: -.08, growth: 0, inflation: 0, stability: -.05,
    control: variants(['Separación y libertad de culto', 'Cooperación con confesiones', 'Religión oficial'], 1, 0) }),
  measure({ id: 'matrimonio', ministry: 'justicia', issue: 'libertades', relatedIssues: ['derechos-lgtb', 'adopcion-homoparental', 'familia'], title: 'Matrimonio civil', summary: 'Define el acceso y las formas de reconocimiento del matrimonio civil.',
    axis: -72, dimension: 'social', budget: -.01, growth: 0, inflation: 0, stability: .1,
    control: variants(['Matrimonio heterosexual', 'Uniones civiles', 'Matrimonio igualitario'], 2, 1) }),
  measure({ id: 'regulacion-cultos', ministry: 'justicia', issue: 'religion', relatedIssues: ['lucha-sectas'], title: 'Supervisión de organizaciones religiosas', summary: 'Requisitos de registro y control económico de las comunidades y movimientos espirituales.',
    axis: -25, dimension: 'social', budget: -.01, growth: 0, inflation: 0, stability: .08,
    control: variants(['Registro voluntario', 'Transparencia de cuentas', 'Inspección administrativa reforzada'], 1, 2),
    groupEffects: { 'luz-alba': -1, sendero: -1, derechos: -.4, humanistas: .4 } }),
  measure({ id: 'ayuda-desarrollo', ministry: 'exteriores', issue: 'libertades', relatedIssues: ['humanitario', 'exteriores'], title: 'Cooperación al desarrollo', summary: 'Ayuda exterior para programas humanitarios y de desarrollo.',
    axis: -35, budget: -.14, growth: 0, inflation: 0, stability: .02, control: amount(.3, .4, 0, 1, .05, '% del PIB', .1), groupEffects: { migrantes: 1, derechos: .6, catolica: .5 } }),
  measure({ id: 'arancel', ministry: 'economia', issue: 'fiscalidad', relatedIssues: ['empresas', 'exteriores'], affectsRevenue: true, title: 'Arancel de referencia', summary: 'Gravamen de escenario a las importaciones. Su recaudación se acompaña de costes para empresas y consumidores.',
    axis: 30, budget: .08, growth: -.03, inflation: .04, stability: -.02, control: amount(3, 5, 0, 30, 1, '%', 1), groupEffects: { consumidores: -1, empresas: -.5, pymes: -.4 } }),
  measure({ id: 'fondo-climatico', ministry: 'medio-ambiente', issue: 'energia', relatedIssues: ['medioambiente', 'union-europea'], budgetAdjustment: true, title: 'Fondo climático regional', summary: 'Aportación anual a programas conjuntos de transición energética del bloque regional.',
    axis: -45, budget: -.025, growth: .01, inflation: 0, stability: .04, technology: .06,
    control: amount(600, 900, 0, 3600, 100, 'M$ / año', 300), groupEffects: { verde: 1, ciencia: .6, empresas: -.2 } }),
  measure({ id: 'fondo-humanitario', ministry: 'exteriores', issue: 'libertades', relatedIssues: ['humanitario', 'exteriores'], budgetAdjustment: true, title: 'Contribución al fondo humanitario', summary: 'Crédito voluntario anual para los programas humanitarios de Naciones Unidas.',
    axis: -32, budget: -.01, growth: 0, inflation: 0, stability: .03,
    control: amount(240, 360, 0, 1800, 60, 'M$ / año', 120), groupEffects: { migrantes: 1, derechos: .9, confesiones: .6 } }),
];
