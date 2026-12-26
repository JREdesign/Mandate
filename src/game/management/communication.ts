import { hasExecutiveOffice } from '../constitution/rules';
import { nationalNews, newsOutlet } from '../news';
import type { CivicIssue, GameState, NewsReference } from '../types';
import { MANAGEMENT_AREAS, MANAGEMENT_PROFILES, type ManagementArea } from './catalog';
import { canAnnounceManagement, nextManagementMilestone, type ManagementMilestone, type ManagementSituation } from './model';

const priority: Record<ManagementMilestone, number> = { watch: 1, favorable: 2, persistent: 3, recovery: 4, severe: 5 };
const managementReading: Record<ManagementArea, NewsReference> = {
  finance: { kind: 'treasury-section', id: 'accounts' },
  employment: { kind: 'nation-subject', id: 'empleo' },
  prices: { kind: 'nation-subject', id: 'economia' },
  activity: { kind: 'nation-subject', id: 'economia' },
  transport: { kind: 'ministry-tab', id: 'transporte/resumen' },
  interior: { kind: 'nation-subject', id: 'seguridad' },
  justice: { kind: 'nation-subject', id: 'seguridad:justicia' },
};

function managementReferences(id: ManagementArea): NewsReference[] {
  const profile = MANAGEMENT_PROFILES[id];
  return [{ kind: 'ministry', id: profile.ministry }, ...(Object.keys(profile.issues) as CivicIssue[]).map(issue => ({ kind: 'issue' as const, id: issue }))];
}

function headline(situation: ManagementSituation, stage: ManagementMilestone) {
  if (stage === 'favorable') return situation.favorableLabel ?? 'Mejora sostenida';
  if (stage === 'recovery') return 'Cede la presión de los últimos meses';
  return situation.adverseLabel ?? 'Aumenta la presión económica';
}

export function communicateManagement(state: GameState) {
  const management = state.civic.management;
  if (!management || !canAnnounceManagement(management, state.currentDate)) return { state };
  const chosen = MANAGEMENT_AREAS.flatMap(id => {
    const situation = management.areas[id];
    const stage = situation && nextManagementMilestone(situation);
    if (!situation || !stage || stage === 'watch' && !hasExecutiveOffice(state)) return [];
    if (id === 'finance' && stage !== 'watch' && state.finance?.lastNotice === state.currentDate) return [];
    return [{ id, situation, stage }];
  }).sort((a, b) => priority[b.stage] - priority[a.stage]
    || Math.abs(b.situation.level) - Math.abs(a.situation.level))[0];
  if (!chosen) return { state };
  const { id, stage, situation } = chosen;
  const date = state.currentDate;
  const updated = { ...management, lastNoticeOn: date, areas: {
    ...management.areas, [id]: { ...situation, notice: { stage, date } },
  } };
  const next = { ...state, civic: { ...state.civic, management: updated } };
  if (stage === 'watch') return { state: next };
  const idNews = `news-gestion-${id}-${date}`;
  const body = stage === 'recovery'
    ? `La presión sobre ${MANAGEMENT_PROFILES[id].subject} ha disminuido tras varios cierres.`
    : stage === 'severe' ? 'El problema se ha agravado o se mantiene en niveles graves.'
      : stage === 'persistent' ? 'La presión de los últimos cierres empieza a pesar en la valoración de la gestión.'
        : 'Los resultados favorables se han mantenido durante varios cierres.';
  return { state: next, news: nationalNews(state, {
    id: idNews, category: 'economia', headline: headline(situation, stage), summary: `${body} ${situation.observation!.detail}`,
    sourceOrganizationId: newsOutlet(state.civic, idNews, group => Math.max(0,
      ...Object.keys(MANAGEMENT_PROFILES[id].issues).map(issue => Math.abs(group.interests[issue as CivicIssue] ?? 0)))),
    references: managementReferences(id),
    editorial: {
      headline: stage === 'recovery' ? `Cede la presión sobre ${MANAGEMENT_PROFILES[id].subject}` : headline(situation, stage),
      lead: stage === 'recovery' ? `Han mejorado los resultados de ${MANAGEMENT_PROFILES[id].subject} después de varios meses difíciles.`
        : stage === 'favorable' ? 'Los últimos balances confirman que la mejora se mantiene.'
          : stage === 'severe' ? 'El último balance confirma un deterioro sostenido o niveles de dificultad elevados.'
            : 'Los datos de varios meses muestran que la presión se mantiene.',
      paragraphs: [situation.observation!.detail.replace(/^Corte laboral a /u, 'Datos de empleo a ')
        .replace(/^Cierre a /u, 'Datos disponibles a ').replace('Precios del modelo ', 'Variación de precios del ')
        .replace('Variación del PIB real de los últimos tres meses', 'Variación anualizada del PIB real en los últimos tres meses')
        .replace(/anualizada\.$/u, '.').replaceAll(' pp', ' puntos porcentuales')],
      context: [managementReading[id]],
      protagonistId: null,
    },
  }) };
}

export function managementMinisterNote(state: GameState) {
  const management = state.civic.management;
  if (!management || management.lastNoticeOn !== state.currentDate || !hasExecutiveOffice(state)) return;
  for (const id of MANAGEMENT_AREAS) {
    const situation = management.areas[id];
    if (!situation?.observation || situation.notice?.date !== state.currentDate || situation.notice.stage !== 'watch') continue;
    return {
      topic: `gestion-${id}`, ministry: MANAGEMENT_PROFILES[id].ministry, title: headline(situation, 'watch'),
      body: `${situation.observation.detail}\n${MANAGEMENT_PROFILES[id].advice}`,
      references: [managementReading[id], ...managementReferences(id)],
    };
  }
}
