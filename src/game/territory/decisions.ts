import { closeFinance } from '../finance/model';
import { ministryPlans, territorialBudgetLines } from '../finance/spending';
import { addNews, nationalNews } from '../news';
import { sum } from '../policies';
import { scheduleRepercussion } from '../repercussions';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { territorialBudget } from './budget';
import { territorialNeeds } from './needs';
import { changeTerritorialPriority, changeTerritorialReinforcement, durations, intensities, isTerritorialService, nextTerritorialClose,
  priorities, priorityFor, sameTerritorialTarget, territorialDecisionAvailable, territorialKey, territorialServices,
  type ReinforcementDraft, type TerritorialPriority, type TerritorialTarget } from './orders';
import { territorialMeasure, territorialReferences } from './outcomes';

export function setTerritorialPriority(state: GameState, target: TerritorialTarget, priority: TerritorialPriority, geography?: TransportGeography) {
  if (!isTerritorialService(target.service) || !Object.hasOwn(priorities, priority)
    || !territorialDecisionAvailable(state, target.regionId, geography)
    || !territorialNeeds(state, target.service, geography).some(row => row.regionId === target.regionId)) return state;
  return changeTerritorialPriority(state, target, priority);
}

export function removeTerritorialReinforcement(state: GameState, target: TerritorialTarget, geography?: TransportGeography) {
  return territorialDecisionAvailable(state, target.regionId, geography) ? changeTerritorialReinforcement(state, target) : state;
}

export function quoteReinforcement(state: GameState, draft: ReinforcementDraft, geography?: TransportGeography) {
  if (!state.territorialEconomy || !state.finance || !isTerritorialService(draft.service)
    || !Object.hasOwn(intensities, draft.intensity) || !durations.includes(draft.months)
    || draft.mode !== 'adicional' && draft.mode !== 'redistribucion') return;
  const date = nextTerritorialClose(state.currentDate);
  const authorised = changeTerritorialReinforcement(state, draft, draft);
  const scenario = { ...authorised, currentDate: date };
  const line = territorialBudgetLines(ministryPlans(scenario, undefined, date))[draft.service];
  if (!line) return;
  const rows = territorialBudget(scenario, draft.service, line, date, geography);
  const beneficiary = rows.find(row => row.regionId === draft.regionId);
  if (!beneficiary?.order) return;
  const redistributed = Math.max(0, beneficiary.redistributed);
  const claimed = sum(rows.map(row => Math.max(0, row.redistributed)));
  const fraction = claimed > 0 ? redistributed / claimed : 0;
  const donors = fraction > 0 ? rows.filter(row => row.redistributed < 0)
    .map(row => ({ ...row, redistributed: row.redistributed * fraction })).sort((a, b) => a.redistributed - b.redistributed) : [];
  const baseline = closeFinance({ ...changeTerritorialReinforcement(state, draft), currentDate: date }, geography);
  const forecast = closeFinance(scenario, geography);
  const reference = territorialKey(draft) + '/' + date;
  const payments = (forecast.finance?.entries ?? []).filter(entry => entry.date === date && entry.ref === reference && entry.kind === 'gasto');
  const paid = draft.mode === 'adicional' ? sum(payments.map(entry => entry.amount))
    : sum(payments.map(entry => entry.amount)) * redistributed / Math.max(1e-8, beneficiary.ordinary + redistributed);
  const before = territorialMeasure(baseline, draft), after = territorialMeasure(forecast, draft);
  return { date, beneficiary, donors, redistributed, paid, before, after,
    canAssign: territorialDecisionAvailable(state, draft.regionId, geography) && paid > 1e-8,
    priority: priorityFor(state, draft),
    alreadyActive: state.territorialManagement?.reinforcements.find(order => sameTerritorialTarget(order, draft)),
  };
}

export function authorizeReinforcement(state: GameState, draft: ReinforcementDraft, geography?: TransportGeography): GameState {
  const quote = quoteReinforcement(state, draft, geography);
  if (!quote?.canAssign) return state;
  const next = changeTerritorialReinforcement(state, draft, draft);
  const { ministry, issue, name } = territorialServices[draft.service];
  if (quote.paid < .003 || state.newsFeed.some(event => event.id.startsWith(`refuerzo-${ministry}-`) && event.date.slice(0, 7) === state.currentDate.slice(0, 7))) return next;
  const region = state.territorialEconomy?.regions[draft.regionId]?.name ?? draft.regionId;
  const references = territorialReferences(draft);
  const title = region + ' recibe una autorización de refuerzo · ' + name;
  const id = `refuerzo-${ministry}-${state.currentDate}`;
  const summary = draft.mode === 'adicional'
    ? 'El Gobierno autoriza compras adicionales. Hacienda comprobará la caja y los recursos que el servicio puede ejecutar en cada cierre.'
    : 'La actuación concentra parte de la asignación ordinaria en esta región. Las demás regiones aportantes dispondrán de menos recursos de esta partida.';
  return scheduleRepercussion(addNews(next, [nationalNews(state, {
    id, headline: title, summary, category: 'economia', references,
    editorial: {
      headline: `El Gobierno autoriza un refuerzo de ${name.toLocaleLowerCase('es')} en ${region}`,
      lead: draft.mode === 'adicional' ? 'El plan prevé compras adicionales. Los pagos dependerán de la caja y de los recursos que el servicio pueda utilizar.'
        : 'El plan redistribuye una parte de la asignación ordinaria de otras regiones a este servicio.',
    },
  })]), {
    id, title, references, relatedNewsId: id, kind: 'presupuesto', changes: [{ issue, attention: .55, satisfaction: 0 }],
  });
}
