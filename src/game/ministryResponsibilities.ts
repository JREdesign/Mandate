import { directorPostId } from './ministrySections';
import type { GameState } from './types';

type Responsibility = { description: string; scope?: string };

export const foreignDirectorPosts = {
  diplomacy: directorPostId('exteriores', 'diplomacia'),
  cooperation: directorPostId('exteriores', 'cooperacion'),
  organizations: directorPostId('exteriores', 'organismos'),
  consulates: directorPostId('exteriores', 'consulados'),
};

const responsibilities: Readonly<Record<string, Responsibility>> = {
  [foreignDirectorPosts.diplomacy]: {
    description: 'Coordina el trabajo ordinario con otros gobiernos. La competencia de su titular influye en el trabajo que el servicio exterior puede sostener cada mes.',
    scope: 'Actividad diplomática ordinaria',
  },
  [foreignDirectorPosts.cooperation]: {
    description: 'Coordina el seguimiento institucional de los acuerdos de cooperación que ya están en vigor. Su titular influye en la atención que reciben esos socios.',
    scope: 'Atención ordinaria a socios con acuerdos de cooperación',
  },
  [foreignDirectorPosts.consulates]: {
    description: 'Organiza la red consular. La competencia de su titular influye en cuánto aporta la capacidad consular instalada a la representación exterior.',
    scope: 'Funcionamiento de los consulados',
  },
  [foreignDirectorPosts.organizations]: {
    description: 'Representa al ministerio en los asuntos de carácter multilateral. La gestión de organismos internacionales está pendiente de desarrollo.',
  },
};

/** Sector engines apply the factor only to the process they own. */
export function ministryResponsibility(state: GameState, postId: string | null | undefined) {
  const definition = postId && Object.hasOwn(responsibilities, postId) ? responsibilities[postId] : undefined;
  if (!definition) return;
  const person = state.civic.contacts.find(row => row.postId === postId && !row.deceased && !row.retiredOn);
  const status = !person ? 'vacante' : person.custodyCaseId ? 'no-disponible' : 'en-servicio';
  const factor = !definition.scope ? undefined
    : !person || status !== 'en-servicio' ? .94
      : person.id === state.civic.cabinet.exteriores ? 1 : 1 + (person.competence - 60) * .003;
  return { ...definition, person, status, factor };
}
