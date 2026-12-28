import type { LawDefinition, MeasureControl } from '../measures';

const variants = (labels: string[], baseline: number, proposal: number): MeasureControl =>
  ({ baseline, proposal, min: 0, max: labels.length - 1, step: 1, effectUnit: 1, unit: '', variants: labels });

function law(id: string, title: string, summary: string, control: MeasureControl): LawDefinition {
  return { id, policyId: id, ministry: 'exteriores', title, summary, issue: 'exteriores', axis: 0, dimension: 'social', control,
    budget: 0, growth: 0, inflation: 0, stability: 0, parliamentaryReservation: true,
    debate: ['Defiende que el servicio exterior cuente con un mandato claro y medios para ejercerlo.', 'Pide revisar los costes y el alcance de las facultades que concede el texto.'] };
}

export const FOREIGN_LAWS = [
  law('plantilla-exterior', 'Plantilla autorizada del servicio exterior', 'Fija el máximo de puestos remunerados, incluidas las plazas de diplomáticos del Servicio Exterior. Las incorporaciones dependen de la financiación y la formación.',
    { baseline: 5_200, proposal: 6_000, min: 1_600, max: 14_000, step: 100, effectUnit: 1_000, unit: 'puestos' }),
  law('enviados-exterior', 'Plazas de diplomáticos del Servicio Exterior', 'Fija cuántos profesionales de la plantilla pueden recibir encargos diplomáticos individuales.',
    { baseline: 5, proposal: 7, min: 1, max: 12, step: 1, effectUnit: 2, unit: 'plazas' }),
  law('formacion-exterior', 'Formación del servicio exterior', 'Determina la duración de la preparación y la cantidad de aspirantes que pueden formarse a la vez con los recursos de la cartera.',
    variants(['Preparación abreviada', 'Curso ordinario', 'Formación intensiva'], 1, 2)),
  law('mandato-acuerdos', 'Facultades para firmar acuerdos', 'Determina si el Gobierno puede firmar nuevas alianzas. Las autorizaciones del país receptor y los compromisos comerciales supranacionales conservan sus propios requisitos.',
    variants(['Mandato limitado a acuerdos ordinarios', 'Mandato para acuerdos y alianzas'], 1, 0)),
];
