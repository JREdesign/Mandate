import { clamp, round1 } from '../policies';
import type { GameState } from '../types';
import { lowestRecentPresidentialPay, presidentialSalaryAnnualUSD } from './presidentialSalary';
import { averageAnnualGrossPayUSD } from './taxes';

type Context = Pick<GameState, 'civic'> & Partial<Pick<GameState, 'currentDate' | 'territorialEconomy'>>;

const DISPROPORTION_START = 5;
const DISPROPORTION_FULL = 10;
const SUSTAINED_LIMIT = 6;

const excess = (ratio: number) => clamp((ratio - DISPROPORTION_START) / (DISPROPORTION_FULL - DISPROPORTION_START), 0, 1);
const usd = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const factor = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

export function sustainedRemuneration(context: Context) {
  const salary = presidentialSalaryAnnualUSD(context);
  const mean = averageAnnualGrossPayUSD(context.territorialEconomy);
  if (!mean || !Number.isSafeInteger(salary) || salary < 0) return;
  const ratio = salary / mean;
  if (!Number.isFinite(ratio)) return;
  const value = -SUSTAINED_LIMIT * excess(ratio) || 0;
  return { salary, mean, ratio, value, detail: `${usd.format(salary)} USD de sueldo presidencial frente a ${usd.format(mean)} USD de salario bruto medio anual (${factor.format(ratio)} veces). Desde 5 a 10 salarios medios, el objetivo de satisfacción de Fiscalidad baja progresivamente hasta 6 puntos.` };
}

export function remunerationResponse(context: Context, proposed: number) {
  const current = presidentialSalaryAnnualUSD(context);
  const mean = averageAnnualGrossPayUSD(context.territorialEconomy);
  const basis = mean ?? Math.max(current, 1);
  const floor = context.currentDate ? lowestRecentPresidentialPay(context.civic, context.currentDate) : current;
  const relative = current ? (proposed - current) / current : undefined;
  if (!Number.isSafeInteger(proposed) || proposed < 0 || proposed === current) return { vote: 0, satisfaction: 0, floor, relative };
  const finalExcess = mean ? excess(proposed / mean) : 0;
  if (proposed < current) {
    const reduction = Math.max(0, Math.min(current, floor) - proposed);
    const intensity = clamp(.7 * reduction / Math.max(floor, basis) + .3 * reduction / (4 * basis), 0, 1) * (1 - .5 * finalExcess);
    return { vote: round1(5 * intensity), satisfaction: round1(3 * intensity), floor, relative };
  }
  const delta = proposed - current;
  const { gdpGrowth, unemployment } = context.civic.performance;
  const services = context.civic.satisfaction['sector-publico'];
  const stress = clamp(Math.max(-gdpGrowth / 5, ((unemployment ?? 10) - 10) / 15, (50 - services) / 30), 0, 1);
  const intensity = clamp((.5 * delta / Math.max(basis, current) + .3 * delta / (4 * basis) + .2 * finalExcess) * (1 + .35 * stress), 0, 1);
  return { vote: -round1(15 * intensity), satisfaction: -round1(10 * intensity), floor, relative };
}
