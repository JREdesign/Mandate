import { addMonths } from '../calendar';
import { formatSpanishNumber } from '../concepts';
import { programReference } from '../enterprises/programs';
import { featuredCompanies } from '../enterprises/queries';
import { economicPrograms, fundingCeiling, programStatus, scopeObservation } from '../enterprises/selectivePolicy';
import type { MinisterAdvice } from '../finance/treasuryAdvice';
import type { InitiativeObservation } from '../initiativeTypes';
import { formatUsdExact } from '../nationState';
import type { GameState, NewsReference } from '../types';
import { ACTIVITY_BY_ID } from './activities';
import { economicSites } from './economicFacilities';
import { economicServiceLevel } from './economicServices';
import { count, staffingRatio } from './labor';
import { ECONOMY_LAWS } from './portfolioCatalog';

type EconomicAdvice = MinisterAdvice<NewsReference> & { priority: number };

export function economicBriefing(state: GameState) {
  const books = state.enterprises, economy = state.territorialEconomy;
  const advice: EconomicAdvice[] = [];
  if (!books || !economy) return { assessment: 'La cartera todavía no dispone de cuentas empresariales.', advice };
  const regionName = (id: string) => economy.regions[id]?.name ?? 'la región';
  const programs = economicPrograms(state);
  const weak = programs.find(item => item.instrument === 'financiacion-selectiva' && programStatus(state, item) === 'Vigente'
    && addMonths(item.starts, 1) <= books.closedOn && (item.lastPayment ?? 0) < item.monthlyLimit * .22);
  if (weak) advice.push({ id: `programa/${weak.id}`, priority: 76, tone: 'risk', direction: 'down', title: 'Un programa apenas desembolsa fondos',
    finding: `${weak.label}. En el último mes se desembolsaron ${formatUsdExact(weak.lastPayment ?? 0)} de los ${formatUsdExact(weak.monthlyLimit)} previstos como máximo.`,
    consequence: 'El importe reservado solo se convierte en gasto si llega a ejecutarse una inversión o una ayuda a la operación.',
    recommendation: weak.intensity > fundingCeiling(state) ? 'La ley ya no permite este nivel. Puede ajustarlo o liberar los fondos reservados.'
      : 'Revise la dotación y los resultados del programa antes de sostenerlo o ampliarlo.',
    action: { label: 'Revisar el programa', target: programReference(weak.id) } });
  const pressure = programs.find(item => item.instrument === 'recargo-selectivo' && programStatus(state, item) === 'Vigente'
    && item.intensity >= 15 && item.baseline.valueAdded > 0 && addMonths(item.starts, 3) <= books.closedOn
    && scopeObservation(state, item.scope).valueAdded < item.baseline.valueAdded * .96);
  if (pressure) advice.push({ id: `fiscalidad/${pressure.id}`, priority: 72, tone: 'risk', direction: 'down', title: 'Retrocede una actividad sujeta a un recargo',
    finding: `${pressure.label}. El valor añadido de su ámbito ha disminuido desde la aprobación.`,
    consequence: 'Si caen los beneficios, el Tesoro puede recaudar menos aunque el tipo sea más alto.',
    recommendation: 'Compare la evolución de la actividad y revise si conviene mantener el recargo.',
    action: { label: 'Revisar el recargo', target: programReference(pressure.id) } });
  const underMaintained = economicSites(state).find(site => economicServiceLevel(state, 'mantenimiento', site.regionId) < .76);
  if (underMaintained) advice.push({ id: `mantenimiento/${underMaintained.id}`, priority: 65, tone: 'risk', direction: 'down',
    title: 'Una instalación tiene poco apoyo para funcionar',
    finding: `${underMaintained.name}. Los pagos de mantenimiento han reducido su capacidad de apoyo a las inversiones.`,
    consequence: 'La región aprovecha menos una instalación que ya ha pagado.',
    recommendation: 'Revise el mantenimiento en esa región antes de encargar otra obra.',
    action: { label: 'Consultar el mantenimiento regional', target: { kind: 'territorial-service', id: `economia/mantenimiento@${underMaintained.regionId}` } } });
  const distressed = featuredCompanies(state).filter(company => company.status === 'en dificultades' && company.balance.profit < 0)
    .sort((a, b) => a.balance.profit - b.balance.profit)[0];
  if (distressed) advice.push({ id: `empresa/${distressed.id}`, priority: 70, tone: 'problem', direction: 'down', title: `${distressed.name} atraviesa dificultades`,
    finding: `Su último balance registra pérdidas de ${formatUsdExact(-distressed.balance.profit)} en el mes.`,
    consequence: 'Si las pérdidas y la falta de liquidez persisten, la empresa puede perder capacidad o cesar su actividad.',
    recommendation: 'Consulte sus cuentas y su presencia territorial antes de estudiar una intervención.',
    action: { label: 'Consultar las cuentas de la empresa', target: { kind: 'company', id: distressed.id } } });
  const products = (state.exchange?.products ?? []).filter(product => product.goods && product.id.startsWith('act/'));
  const supply = products.filter(product => product.shortage >= .16).sort((a, b) => b.shortage - a.shortage)[0];
  if (supply) advice.push({ id: `abastecimiento/${supply.id}`, priority: 70 + supply.shortage * 15, tone: 'risk', direction: 'down',
    title: `Falta oferta de ${ACTIVITY_BY_ID[supply.id.slice(4)].name.toLocaleLowerCase('es')}`,
    finding: `El último balance registra una escasez del ${formatSpanishNumber(supply.shortage * 100, 1)} %.`,
    consequence: 'Las actividades que dependen de este producto pueden tener más dificultades para producir.',
    recommendation: 'Revise la producción disponible y los suministros ya contratados antes de comprometer fondos.',
    action: { label: 'Ver producción y suministro', target: { kind: 'nation-subject', id: `economia:produccion-comercio:${supply.id}` } } });

  const candidates = products.filter(product => product.dependence > .28 && product.shortage < .12).sort((a, b) =>
    (b.goods!.imported - b.goods!.unsold) - (a.goods!.imported - a.goods!.unsold));
  for (const product of candidates) {
    const activityId = product.id.slice(4), activity = ACTIVITY_BY_ID[activityId];
    const region = Object.values(economy.regions).filter(candidate => {
      const row = candidate.activities[activityId], cell = books.cells[candidate.id]?.[activityId];
      return row && staffingRatio(row) >= .86 && (row.supplyFactor ?? 1) >= .85 && row.demand > row.capacity * .82
        && cell && cell.balance.profit > 0 && !programs.some(item => item.instrument === 'financiacion-selectiva'
          && ['Previsto', 'Vigente'].includes(programStatus(state, item)) && item.scope.sector === activity.sector
          && (!item.scope.regionId || item.scope.regionId === candidate.id) && (!item.scope.activityId || item.scope.activityId === activityId));
    }).sort((a, b) => b.activities[activityId].growth - a.activities[activityId].growth)[0];
    if (!region) continue;
    advice.push({ id: `oportunidad/${region.id}/${activityId}`, priority: 61, tone: 'opportunity', direction: 'up', title: `Hay margen para invertir en ${regionName(region.id)}`,
      finding: `${activity.name} tiene beneficios en la región. El país importa una parte de lo que necesita de esta actividad.`,
      consequence: 'Una ampliación podría cubrir parte de esas compras si encuentra personal, insumos y clientes.',
      recommendation: fundingCeiling(state) ? 'Compare una financiación regional con la evolución actual antes de comprometer fondos.'
        : 'El marco vigente impide financiar este programa. Puede revisar la ley de ayudas públicas.',
      action: fundingCeiling(state) ? { label: 'Preparar financiación regional', target: { kind: 'ministry-tab', id: `economia/politica-economica/${region.id}/${activityId}` } }
        : { label: 'Consultar la ley de ayudas', target: { kind: 'law', id: ECONOMY_LAWS.aid } } });
    break;
  }
  const labor = Object.values(economy.regions).map(region => ({ id: region.id,
    vacancies: Object.values(region.activities).reduce((sum, row) => sum + Math.max(0, row.jobs[2] - count(row.staff[2])), 0), active: region.active[2],
  })).sort((a, b) => b.vacancies / Math.max(1, b.active) - a.vacancies / Math.max(1, a.active))[0];
  if (labor?.vacancies > 800 && labor.vacancies / labor.active > .12) advice.push({ id: `empleo/${labor.id}`, priority: 69,
    tone: 'risk', direction: 'down', title: `Escasez de personal cualificado en ${regionName(labor.id)}`,
    finding: `Quedan ${formatSpanishNumber(labor.vacancies, 0)} puestos de alta cualificación sin cubrir en la región.`,
    consequence: 'Parte de las empresas puede tener problemas para ampliar la producción aunque haya financiación.',
    recommendation: 'Revise la disponibilidad de trabajadores antes de preparar nuevas inversiones.',
    action: { label: 'Consultar el empleo regional', target: { kind: 'region-employment', id: labor.id } } });
  advice.sort((a, b) => b.priority - a.priority);
  const assessment = advice[0]?.finding ?? (economy.history.monthly.length
    ? 'El último balance no muestra una urgencia que justifique cambiar la política económica. Conviene seguir los resultados de las actividades antes de comprometer más recursos.'
    : 'Tenemos las cuentas de apertura. Los próximos balances mostrarán qué actividades necesitan apoyo y cuáles pueden crecer por sus propios medios.');
  return { assessment, advice };
}

export function economicInitiatives(state: GameState): InitiativeObservation[] {
  return economicBriefing(state).advice.map(item => ({
    situationId: `economia/${item.id}`, objective: { kind: 'economic-advice', id: item.id },
    title: item.title, summary: `${item.finding} ${item.recommendation}`, kind: item.tone === 'opportunity' ? 'oportunidad' : 'advertencia',
    priority: item.priority, persistence: 2, references: [item.action.target], facts: [], action: { kind: 'reference', reference: item.action.target },
  }));
}
