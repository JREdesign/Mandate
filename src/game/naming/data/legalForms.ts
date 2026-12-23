// Solo los países y las formas comprobados en docs/personalidades.md#seccion-generacion-de-identidades.
const corporations: Record<string, readonly string[]> = {
  '724': ['S.A.', 'S.L.'], '276': ['GmbH', 'AG'], '250': ['SA', 'SAS', 'SARL'],
  '826': ['Ltd', 'PLC'], '840': ['Inc.', 'LLC'], '620': ['S.A.', 'Lda.'],
};

export function legalForms(originId: string, cooperative = false, activityId?: string): readonly string[] {
  if (cooperative) return originId === '724' ? ['S. Coop.'] : [];
  if (originId === '724' && (activityId === 'banca' || activityId === 'seguros')) return ['S.A.'];
  return corporations[originId] ?? [];
}

const endings = [...new Set([...Object.values(corporations).flat(), ...legalForms('724', true)])];
const endingPattern = endings.map(form => form.replace(/[. ]/g, '').split('').join('[. ]*')).join('|');
export const legalEnding = new RegExp('(?:,?\\s+)(?:' + endingPattern + ')\\.?$', 'iu');
