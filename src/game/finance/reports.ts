import { addMonths } from '../calendar';
import { planExchange, settleExchange } from '../exchange/trade';
import type { GameState } from '../types';
import { consolidate, total } from './ledger';
import { commitments, ministryPlans } from './spending';
import { householdAccounts } from './taxes';
import type { Finance } from './types';

export const fiscalRatio = (f: Finance) => {
  const count = Math.min(12,f.monthly.length);
  if (!count) return;
  let balance = 0;
  for (let i=1;i<=count;i++) balance+=f.monthly.at(-i)!.balance;
  return balance*100/f.current.nominal;
};

export function vatProjectionBasis(s: GameState) {
  if (!s.territorialEconomy || !s.exchange) return;
  const opening = !s.exchange.tourism && !s.exchange.products.some(product => product.goods);
  let market = s;
  if (opening) {
    if (!s.exchange.basket) return;
    // Estimate the opening month using the current capacity. The settlement stays in the projection.
    const snapshot = { ...s, currentDate: addMonths(s.currentDate.slice(0, 7) + '-01', 1) };
    market = settleExchange(snapshot, planExchange(snapshot));
  }
  const { households, travel } = householdAccounts(market);
  return { consumption: households + travel, opening };
}

export function reports(s: GameState) {
  const f=s.finance!;
  const year=s.currentDate.slice(0,4);
  const closed=f.monthly.filter(p=>p.date.startsWith(year));
  const recent=consolidate(f.monthly.slice(-12));
  const ytd=consolidate([...closed,{...f.current,commitments:commitments(s)}])!;
  const plans=ministryPlans(s);
  const ordinary=Object.values(plans).reduce((a,p)=>a+p.monthly,0);
  const expectedIncome=recent ? ytd.income + (recent.income/recent.months)*(12-ytd.months) : undefined;
  const expectedExpense=ytd.expense + ordinary*(12-ytd.months);
  return { latest:f.monthly.at(-1), ytd, previous:f.annual.at(-1), recent, expectedIncome, expectedExpense,
    remaining:total(ytd.commitments), plans };
}
