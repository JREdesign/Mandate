import { daysBetween } from '../calendar';
import { nationalNews } from '../news';
import { clamp, signedPoints } from '../policies';
import { scheduleRepercussion } from '../repercussions';
import type { CivicIssue, GameState, NewsReference } from '../types';
import { latestEconomy, unemploymentRate } from './accounts';
import { ACTIVITY_BY_ID } from './activities';
import { count, employment } from './labor';
import { realValueAdded } from './production';
import type { EconomyFigures } from './types';

interface Observation {
  topic: string;
  weight: number;
  headline: string;
  summary: string;
  issue: CivicIssue;
  regionId?: string;
  reaction?: number;
}

const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const rate = (value: number) => decimal.format(value) + ' %';

function regionalObservations(regionId: string, name: string, previous: EconomyFigures, current: EconomyFigures): Observation[] {
  const observations: Observation[] = [];
  const delta = unemploymentRate(current) - unemploymentRate(previous);
  if (Math.abs(delta) >= 1.15 && count(current.active) >= 10_000) {
    observations.push({
      topic: 'paro', regionId, weight: Math.abs(delta) + .1,
      headline: delta > 0 ? 'Aumenta el paro en ' + name : 'Baja el paro en ' + name,
      summary: 'El desempleo pasó del ' + rate(unemploymentRate(previous)) + ' al ' + rate(unemploymentRate(current)) + ' en el último corte mensual.',
      issue: 'empleo',
    });
  }
  const scarcity = current.vacancies[2] >= Math.max(100, current.active[2] * .012)
    && current.active[2] - current.employed[2] < current.vacancies[2];
  if (scarcity && previous.vacancies[2] >= Math.max(100, previous.active[2] * .012)) {
    observations.push({
      topic: 'escasez', regionId, weight: 1.4 + current.vacancies[2] / Math.max(1, current.active[2]) * 8,
      headline: current.vacancies[2]>previous.vacancies[2] ? 'Suben a '+decimal.format(current.vacancies[2])+' las vacantes de alta cualificación en '+name
        : name+' sigue buscando personal para '+decimal.format(current.vacancies[2])+' puestos cualificados',
      summary: 'El último corte registra ' + decimal.format(current.vacancies[2]) + ' puestos de cualificación alta sin cubrir. La escasez limita la capacidad en uso.',
      issue: 'educacion', reaction: -.8,
    });
  }
  return observations;
}

export function reportEconomy(before: GameState, state: GameState) {
  const economy = state.territorialEconomy;
  const previousEconomy = before.territorialEconomy;
  if (!economy || !previousEconomy) return undefined;
  const current = latestEconomy(economy);
  const previous = latestEconomy(previousEconomy);
  if (current.date === previous.date) return undefined;
  const quarter = economy.history.monthly.at(-4);
  const observations: Observation[] = [];
  const nationalDelta = unemploymentRate(current.national) - unemploymentRate(previous.national);
  if (Math.abs(nationalDelta) >= .65) observations.push({
    topic: 'paro', weight: 1.25 + Math.abs(nationalDelta),
    headline: nationalDelta > 0 ? 'Sube el desempleo nacional' : 'Desciende el desempleo nacional',
    summary: 'La tasa nacional se sitúa en ' + rate(unemploymentRate(current.national)) + ', con una variación mensual de '
      + signedPoints(nationalDelta) + ' puntos porcentuales.',
    issue: 'empleo',
  });

  for (const [regionId, figures] of Object.entries(current.regions)) {
    const region = economy.regions[regionId];
    observations.push(...regionalObservations(regionId, region.name, previous.regions[regionId], figures));
    const comparison = quarter?.regions[regionId];
    if (comparison) {
      const industrialBase = comparison.sectors.industria.realValueAdded;
      const industrialDelta = figures.sectors.industria.realValueAdded - industrialBase;
      const outputDelta = (figures.realGdp / Math.max(.001, comparison.realGdp) - 1) * 100;
      if (industrialBase && industrialDelta >= Math.max(.22, industrialBase * .035)) observations.push({
        topic: 'industria', weight: 1.6 + Math.min(1, industrialDelta / industrialBase * 10), regionId,
        headline: 'Aumenta la actividad industrial en ' + region.name,
        summary: 'El valor añadido real de la industria convencional creció un ' + rate(industrialDelta / industrialBase * 100) + ' en tres meses simulados.',
        issue: 'industria', reaction: .9,
      });
      if (outputDelta <= -3 && comparison.realGdp - figures.realGdp > .20) observations.push({
        topic: 'actividad', weight: 1.4 + Math.min(2, -outputDelta / 3), regionId,
        headline: 'Retrocede la actividad económica en ' + region.name,
        summary: 'El PIB real descendió un ' + rate(-outputDelta) + ' en tres meses simulados.',
        issue: 'empresas', reaction: -1,
      });
      const higherSkill = figures.active[2] / Math.max(1, count(figures.active));
      const priorSkill = comparison.active[2] / Math.max(1, count(comparison.active));
      if (Math.abs(higherSkill - priorSkill) >= .0075) observations.push({
        topic: 'cualificacion', weight: 1.3, regionId,
        headline: 'Cambia la composición laboral en ' + region.name,
        summary: 'La cualificación alta representa el ' + rate(higherSkill * 100) + ' de la población activa. Hace tres meses representaba el ' + rate(priorSkill * 100) + '.',
        issue: 'educacion', reaction: higherSkill > priorSkill ? .65 : -.65,
      });
    }
    const debut = Object.entries(region.activities).find(([id, activity]) => ACTIVITY_BY_ID[id].sector === 'tecnologia'
      && !previousEconomy.regions[regionId].activities[id] && realValueAdded(activity) >= .028 && count(employment(activity)) >= 60);
    if (debut) {
      const [id, activity] = debut;
      observations.push({
        topic: 'tecnologia', weight: 2.2, regionId, headline: ACTIVITY_BY_ID[id].name + ' se incorpora a la actividad de ' + region.name,
        summary: 'El primer corte con esta actividad registra ' + decimal.format(count(employment(activity))) + ' personas ocupadas.',
        issue: 'investigacion', reaction: 1.2,
      });
    }
  }

  const prefix = (item: Observation) => 'news-economia-' + item.topic + '-' + (item.regionId ?? 'nacional') + '-';
  const recent = state.newsFeed.filter(item => item.id.startsWith('news-economia-') && daysBetween(item.date, current.date) < 90);
  const lead = observations.sort((a, b) => b.weight - a.weight)
    .find(item => !recent.some(news => news.id.startsWith(prefix(item))));
  if (!lead) return undefined;
  const references: NewsReference[] = [{ kind: 'issue', id: lead.issue }];
  if (lead.regionId) references.push({ kind: 'region', id: lead.regionId });
  const news = nationalNews(state, {
    id: prefix(lead) + current.date, category: 'economia', headline: lead.headline, summary: lead.summary, references,
  });
  const next = lead.reaction === undefined ? state : scheduleRepercussion(state, {
    id: news.id + '-reaccion', title: lead.headline, kind: 'economia', relatedNewsId: news.id, references,
    changes: [{ issue: lead.issue, attention: clamp(lead.weight, 0, 3), satisfaction: lead.reaction }],
  });
  return { state: next, news };
}
