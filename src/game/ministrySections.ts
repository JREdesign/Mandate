import { MINISTRIES, type MinistryId } from './ministries';

export interface MinistrySection {
  id: string;
  name: string;
  spendingShare: number;
  laws?: readonly string[];
}

interface MinistryProfile {
  spendingShare: number;
  sections: readonly MinistrySection[];
}

/** Starting allocations for the simulation, as percentages of the parent budget. */
export const MINISTRY_PROFILES: Record<MinistryId, MinistryProfile> = {
  exteriores: { spendingShare: 1, sections: [
    { id: 'diplomacia', name: 'Diplomacia', spendingShare: 32 },
    { id: 'cooperacion', name: 'Cooperación', spendingShare: 30, laws: ['ayuda-desarrollo'] },
    { id: 'organismos', name: 'Organismos internacionales', spendingShare: 23, laws: ['fondo-humanitario'] },
    { id: 'consulados', name: 'Asuntos consulares', spendingShare: 15 },
  ] },
  hacienda: { spendingShare: 6.5, sections: [
    { id: 'tributos', name: 'Tributos', spendingShare: 20, laws: ['iva', 'irpf', 'sociedades', 'incentivos-fiscales-empresariales', 'patrimonio', 'cotizacion-patronal', 'cotizacion-trabajador', 'carburantes', 'tabaco', 'alcohol', 'rentas-altas', 'rebaja-sociedades'] },
    { id: 'presupuestos', name: 'Presupuestos', spendingShare: 35 },
    { id: 'funcion-publica', name: 'Función pública', spendingShare: 30, laws: ['salario-publico'] },
    { id: 'tesoro', name: 'Tesoro', spendingShare: 15 },
  ] },
  interior: { spendingShare: 3.2, sections: [
    { id: 'policia', name: 'Policía', spendingShare: 58, laws: ['plantilla-policia'] },
    { id: 'servicio-secreto', name: 'Seguridad institucional', spendingShare: 14, laws: ['vigilancia'] },
    { id: 'inmigracion', name: 'Inmigración', spendingShare: 18 },
    { id: 'estupefacientes', name: 'Estupefacientes', spendingShare: 10 },
  ] },
  defensa: { spendingShare: 4.5, sections: [
    { id: 'fuerzas-armadas', name: 'Fuerzas Armadas', spendingShare: 50, laws: ['presupuesto-defensa'] },
    { id: 'personal', name: 'Personal militar', spendingShare: 30, laws: ['servicio-militar'] },
    { id: 'equipamiento', name: 'Equipamiento', spendingShare: 20 },
  ] },
  economia: { spendingShare: 2.3, sections: [
    { id: 'comercio', name: 'Comercio exterior', spendingShare: 35, laws: ['arancel'] },
    { id: 'politica-economica', name: 'Política económica', spendingShare: 40 },
    { id: 'mercados', name: 'Mercados', spendingShare: 25 },
  ] },
  justicia: { spendingShare: 1.7, sections: [
    { id: 'tribunales', name: 'Tribunales', spendingShare: 45, laws: ['independencia-judicial'] },
    { id: 'registro-civil', name: 'Registro civil', spendingShare: 15, laws: ['matrimonio'] },
    { id: 'libertad-religiosa', name: 'Libertad religiosa', spendingShare: 5, laws: ['regimen-cultos', 'regulacion-cultos'] },
    { id: 'instituciones-penitenciarias', name: 'Instituciones penitenciarias', spendingShare: 35 },
  ] },
  educacion: { spendingShare: 11.5, sections: [
    { id: 'centros', name: 'Centros educativos', spendingShare: 65, laws: ['religion-escuela', 'escuela-laica', 'conciertos'] },
    { id: 'becas', name: 'Becas', spendingShare: 10, laws: ['becas'] },
    { id: 'universidades', name: 'Universidades', spendingShare: 25, laws: ['tasas-universidad'] },
  ] },
  trabajo: { spendingShare: 9, sections: [
    { id: 'relaciones-laborales', name: 'Relaciones laborales', spendingShare: 25, laws: ['smi', 'jornada', 'derecho-huelga', 'convenios'] },
    { id: 'empleo', name: 'Empleo', spendingShare: 55, laws: ['prestacion-paro', 'cotizaciones'] },
    { id: 'formacion', name: 'Formación profesional', spendingShare: 20 },
  ] },
  'medio-ambiente': { spendingShare: 2.2, sections: [
    { id: 'energia', name: 'Transición energética', spendingShare: 35, laws: ['mix-energetico', 'comunidades-solares', 'licencias-gas'] },
    { id: 'clima', name: 'Clima y emisiones', spendingShare: 20, laws: ['impuesto-carbono', 'fondo-climatico'] },
    { id: 'biodiversidad', name: 'Biodiversidad', spendingShare: 20 },
    { id: 'agua', name: 'Agua', spendingShare: 25 },
  ] },
  sanidad: { spendingShare: 16, sections: [
    { id: 'asistencia', name: 'Asistencia sanitaria', spendingShare: 65, laws: ['financiacion-sanitaria'] },
    { id: 'farmacia', name: 'Farmacia', spendingShare: 25, laws: ['cobertura-sanitaria'] },
    { id: 'salud-publica', name: 'Salud pública', spendingShare: 10 },
  ] },
  agricultura: { spendingShare: 2.2, sections: [
    { id: 'agricultura-y-ganaderia', name: 'Agricultura y ganadería', spendingShare: 60, laws: ['ayuda-agraria'] },
    { id: 'desarrollo-rural', name: 'Desarrollo rural', spendingShare: 25 },
    { id: 'pesca', name: 'Pesca', spendingShare: 15 },
  ] },
  industria: { spendingShare: 2.4, sections: [
    { id: 'manufactura', name: 'Manufactura', spendingShare: 45, laws: ['ayuda-industrial'] },
    { id: 'pymes', name: 'Pymes industriales', spendingShare: 30 },
    { id: 'innovacion', name: 'Innovación industrial', spendingShare: 25 },
  ] },
  ciencia: { spendingShare: 2.4, sections: [
    { id: 'investigacion', name: 'Investigación', spendingShare: 65, laws: ['investigacion'] },
    { id: 'infraestructura', name: 'Infraestructura científica', spendingShare: 35 },
  ] },
  transporte: { spendingShare: 5.2, sections: [
    { id: 'ferrocarril', name: 'Ferrocarril', spendingShare: 35 },
    { id: 'carreteras', name: 'Carreteras', spendingShare: 30 },
    { id: 'aviacion', name: 'Aviación', spendingShare: 10 },
    { id: 'puertos', name: 'Puertos', spendingShare: 12 },
    { id: 'movilidad-urbana', name: 'Movilidad urbana', spendingShare: 13 },
  ] },
  cultura: { spendingShare: 1.3, sections: [
    { id: 'patrimonio', name: 'Patrimonio y artes', spendingShare: 55, laws: ['cultura-publica'] },
    { id: 'medios', name: 'Medios', spendingShare: 15, laws: ['libertad-prensa'] },
    { id: 'deportes', name: 'Deportes', spendingShare: 30, laws: ['deporte-base'] },
  ] },
  'asuntos-sociales': { spendingShare: 26, sections: [
    { id: 'pensiones', name: 'Pensiones', spendingShare: 75, laws: ['jubilacion', 'pension-minima', 'pension-ipc', 'planes-ahorro'] },
    { id: 'familias', name: 'Familias', spendingShare: 10, laws: ['ayuda-familiar'] },
    { id: 'dependencia', name: 'Dependencia', spendingShare: 15 },
  ] },
  vivienda: { spendingShare: 2.6, sections: [
    { id: 'alquiler', name: 'Alquiler', spendingShare: 40, laws: ['ayuda-alquiler', 'regulacion-alquiler', 'alquiler-privado'] },
    { id: 'vivienda-publica', name: 'Vivienda pública', spendingShare: 40, laws: ['alquiler-publico'] },
    { id: 'rehabilitacion', name: 'Rehabilitación', spendingShare: 20 },
  ] },
};

// Previous saves use these exact IDs. Corporate and independent institutional offices have their own registries.
const retiredPosts = new Map<string, string>(MINISTRIES.flatMap(({ id }) => MINISTRY_PROFILES[id].sections.map(section =>
  [`director-${id}-${section.id}`, `Dirección · ${section.name}`] as const)));

export function retiredMinistryPost(postId: string | null | undefined): string | undefined {
  return postId ? retiredPosts.get(postId) : undefined;
}

export function sectionForLaw(ministryId: MinistryId, lawId: string) {
  return MINISTRY_PROFILES[ministryId].sections.find(section => section.laws?.includes(lawId));
}
