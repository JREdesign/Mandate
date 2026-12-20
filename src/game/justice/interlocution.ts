import { LAW_BY_ID } from '../civicData';
import { requestedFundingLevel } from '../budgetLevels';
import type { DialogueTopic } from '../interlocution';
import type { GameState } from '../types';
import { JUSTICE_BY_AREA, type JusticeArea, type JusticePost } from './profile';
import { JUSTICE_PENAL, JUSTICE_TRANSPARENCY } from './laws';
import { justiceCut } from './model';
import { justiceLevel } from './budget';
import { justiceConcerns } from './observations';

const responsibility: Record<JusticePost, Partial<Record<JusticeArea, number>>> = {
  'presidencia-organo-judicial': { tribunales: .92, administracion: .86, fiscalia: .58, asistencia: .68, registro: .55, victimas: .62 },
  'fiscalia-general': { fiscalia: .92, anticorrupcion: .91, tribunales: .58, victimas: .85, prisiones: .68, reinsercion: .48 },
  'representacion-justicia': { tribunales: .72, administracion: .9, asistencia: .86, registro: .8, prisiones: .72, reinsercion: .69, victimas: .60 },
};

export function justiceCompetence(post: JusticePost, topic: DialogueTopic) {
  return topic.justiceArea ? responsibility[post][topic.justiceArea] ?? 0 : .46;
}

export function justiceTopics(state: GameState): DialogueTopic[] {
  const cut = justiceCut(state);
  if (!cut) return [];
  return [
    ...justiceConcerns(state).map(({ id, title, summary, priority, area, threshold }): DialogueTopic => ({
      id, title, summary, priority, issue: 'justicia', ministryId: 'justicia', justiceArea: area, references: [{ kind: 'ministry', id: 'justicia' }],
      demand: threshold === undefined ? undefined : { kind: 'allocation', ministryId: 'justicia', area, baseline: justiceLevel(state, area),
        threshold: requestedFundingLevel(justiceLevel(state, area), priority),
        label: 'Mantener la financiación acordada de ' + JUSTICE_BY_AREA[area][1].toLocaleLowerCase('es') + ' hasta un cierre efectivo.' },
    })),
    { id: 'justicia-balance', title: 'Balance de los tribunales', issue: 'justicia', ministryId: 'justicia', justiceArea: 'tribunales', priority: 40,
      summary: `${cut.pending.toLocaleString('es-ES')} asuntos pendientes, ${cut.judges.toLocaleString('es-ES')} jueces y ${cut.days} días estimados de resolución.`,
      references: [{ kind: 'ministry', id: 'justicia' }] },
    { id: 'justicia-prisiones', title: 'Capacidad y reinserción penitenciaria', issue: 'justicia', ministryId: 'justicia', justiceArea: 'prisiones', priority: 38,
      summary: `${cut.prisoners.toLocaleString('es-ES')} personas para ${cut.places.toLocaleString('es-ES')} plazas físicas. La reinserción responde a programas ejecutados y a la capacidad operativa.`,
      references: [{ kind: 'ministry', id: 'justicia' }] },
    ...state.civic.bills.flatMap(bill => {
      const law = LAW_BY_ID[bill.lawId];
      if (law?.ministry !== 'justicia') return [];
      const justiceArea = JUSTICE_PENAL.some(row => row.id === law.id) ? 'fiscalia' : JUSTICE_TRANSPARENCY.some(row => row.id === law.id)
        ? 'anticorrupcion' : law.issue === 'religion' ? 'religion' : 'tribunales';
      return [{ id: 'justicia-medida-' + bill.id, billId: bill.id, title: law.title, summary: law.summary, issue: law.issue,
        ministryId: 'justicia', justiceArea, priority: 59 + state.civic.attention[law.issue] * .26, references: [{ kind: 'law', id: law.id }],
        demand: { kind: 'bill', billId: bill.id, lawId: law.id } } satisfies DialogueTopic];
    }),
  ];
}
