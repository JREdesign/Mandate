import type { CivicIssue } from '../types';

export const ECONOMY_LAWS = {
  regulation: 'regulacion-empresarial', foreign: 'regimen-inversion-extranjera', aid: 'marco-ayudas-productivas',
  relief: 'incentivos-fiscales-empresariales', surcharge: 'marco-recargos-empresariales',
  competition: 'politica-competencia', strategic: 'proteccion-actividad-estrategica', entrepreneurship: 'apoyo-emprendimiento',
  contribution: 'cotizacion-autonomos', entry: 'inicio-actividad-autonoma', protection: 'proteccion-autonomos',
  startup: 'incentivos-inicio-autonomo',
} as const;

export const ECONOMY_AREAS = {
  administracion: { name: 'Administración económica', weight: .14, issue: 'empresas', scope: 'Agiliza la tramitación de ayudas e inversiones.' },
  promocion: { name: 'Promoción empresarial', weight: .12, issue: 'empresas', scope: 'Facilita que los negocios aprovechen oportunidades de inversión en su actividad.' },
  innovacion: { name: 'Innovación y competitividad', weight: .14, issue: 'industria', scope: 'Facilita la modernización cuando hay equipos, personal y financiación para invertir.' },
  inversion: { name: 'Atracción de inversiones', weight: .09, issue: 'empresas', scope: 'Facilita la preparación de proyectos de implantación que ya reúnen las condiciones para invertir.' },
  territorio: { name: 'Desarrollo económico territorial', weight: .10, issue: 'empleo', scope: 'Facilita que las ayudas a la inversión se puedan ejecutar en cada región.' },
  comercial: { name: 'Promoción comercial', weight: .07, issue: 'exteriores', scope: 'Ayuda a colocar producción en mercados que pueden comprarla.' },
  competencia: { name: 'Supervisión económica y competencia', weight: .06, issue: 'empresas', scope: 'Determina la capacidad para supervisar la concentración empresarial.' },
  mantenimiento: { name: 'Mantenimiento de instalaciones económicas', weight: .07, issue: 'industria', scope: 'Sostiene el funcionamiento de los centros y complejos que están en servicio.' },
  autonomos: { name: 'Atención al trabajador autónomo', weight: .07, issue: 'empleo', scope: 'Facilita el inicio de la actividad por cuenta propia cuando hay clientes y financiación.' },
  autoempleo: { name: 'Fomento del autoempleo', weight: .05, issue: 'empleo', scope: 'Facilita que una mayor parte de los negocios que abren pueda empezar por cuenta propia.' },
  pequenos: { name: 'Modernización de pequeños negocios', weight: .05, issue: 'empresas', scope: 'Facilita la reinversión de pequeños negocios cuando disponen de liquidez.' },
  continuidad: { name: 'Continuidad del autoempleo', weight: .04, issue: 'empleo', scope: 'Reduce el riesgo de cierre anticipado entre negocios por cuenta propia que pueden mantener su actividad.' },
} as const satisfies Record<string, { name: string; weight: number; issue: CivicIssue; scope: string }>;
export type EconomyArea = keyof typeof ECONOMY_AREAS;
export const economyAreas = Object.keys(ECONOMY_AREAS) as EconomyArea[];

/** Costs in millions of reference USD. Work is measured in person-months. */
export const ECONOMY_INVENTORIES = {
  'parques-tecnologicos': { name: 'Parques tecnológicos', cost: 44, work: 1050, maintenance: .024, area: 'innovacion' },
  'parques-empresariales': { name: 'Parques empresariales e industriales', cost: 31, work: 800, maintenance: .023, area: 'territorio' },
  'centros-emprendimiento': { name: 'Centros de emprendimiento e innovación', cost: 13, work: 300, maintenance: .031, area: 'autoempleo' },
  'centros-promocion-comercial': { name: 'Centros de promoción comercial', cost: 11, work: 260, maintenance: .030, area: 'comercial' },
  'oficinas-desarrollo-empresarial': { name: 'Oficinas de desarrollo empresarial', cost: 6, work: 135, maintenance: .033, area: 'promocion' },
  'oficinas-atraccion-inversiones': { name: 'Oficinas de atracción de inversiones', cost: 7, work: 150, maintenance: .031, area: 'inversion' },
  'centros-digitalizacion': { name: 'Centros de digitalización empresarial', cost: 10, work: 230, maintenance: .032, area: 'pequenos' },
  'viveros-empresas': { name: 'Viveros de empresas', cost: 9, work: 205, maintenance: .032, area: 'continuidad' },
  'centros-apoyo-autonomos': { name: 'Centros de apoyo al trabajador autónomo', cost: 5, work: 115, maintenance: .035, area: 'autonomos' },
} as const satisfies Record<string, { name: string; cost: number; work: number; maintenance: number; area: EconomyArea }>;
export type EconomyInventoryId = keyof typeof ECONOMY_INVENTORIES;
export const economyInventories = Object.keys(ECONOMY_INVENTORIES) as EconomyInventoryId[];

export const ECONOMY_SITES = {
  agricultura: { name: 'Complejo de desarrollo agropecuario', cost: 135, work: 5100, maintenance: .028 },
  industria: { name: 'Complejo de desarrollo industrial', cost: 210, work: 6850, maintenance: .028 },
  tecnologia: { name: 'HUB de altas tecnologías', cost: 185, work: 5700, maintenance: .032 },
  servicios: { name: 'Complejo de desarrollo comercial y de servicios', cost: 120, work: 4100, maintenance: .027 },
  energia: { name: 'Polo de desarrollo energético', cost: 160, work: 4500, maintenance: .028 },
  construccion: { name: 'Complejo de desarrollo constructivo', cost: 105, work: 3500, maintenance: .026 },
} as const;
