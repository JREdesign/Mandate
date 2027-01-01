import { recordMonth, retainAnnual, retainMonthly, yearAtClose, yearOfDate } from '../statisticalHistory';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { count, employment, staffingRatio } from '../economy/labor';
import { realValueAdded } from '../economy/production';
import type { ActivityState } from '../economy/types';
import { clamp } from '../policies';
import type { BusinessBalance, BusinessFigures, BusinessFiscal, BusinessHistory, BusinessRecord } from './types';

export const openingBalance = (assets = 0, cash = 0, debt = 0): BusinessBalance =>
  ({ assets, cash, debt, revenue: 0, profit: 0, investment: 0 });
export const openingFiscal = (): BusinessFiscal =>
  ({ tax: 0, relief: 0, dividends: 0, loanPrincipal: 0, interest: 0, sales: 0, spending: 0 });
export const emptyHistory = (): BusinessHistory => ({ monthly: [], annual: [] });
export const emptyFigures = (balance = openingBalance()): BusinessFigures => ({ ...balance, valueAdded: 0, annualSales: 0,
  employment: 0, capacity: 0, productivity: 0, availableInputs: 0, staffing: 0, facilities: 0 });

export function activityFigures(row: ActivityState | undefined, id: string, prices: number, share = 1): BusinessFigures {
  const figures = emptyFigures();
  if (!row || share <= 0) return figures;
  const valueAdded = realValueAdded(row) * share;
  return { ...figures, valueAdded, annualSales: valueAdded / ACTIVITY_BY_ID[id].valueAddedShare * prices * (1-(row.unsoldShare??0)),
    unsold:valueAdded / ACTIVITY_BY_ID[id].valueAddedShare * prices * (row.unsoldShare??0),
    employment: Math.floor(count(employment(row)) * share), capacity: row.capacity * share,
    inputPremium: row.inputPremium, productivity: row.productivity, availableInputs: row.supplyFactor ?? 1, staffing: staffingRatio(row) };
}

export function addFigures(total: BusinessFigures, detail: BusinessFigures) {
  const capacity = total.capacity + detail.capacity;
  if(detail.unsold) total.unsold=(total.unsold??0)+detail.unsold;
  if (capacity > 0) total.inputPremium = ((total.inputPremium ?? 0)*total.capacity + (detail.inputPremium ?? 0)*detail.capacity)/capacity;
  for (const key of ['productivity', 'availableInputs', 'staffing'] as const) {
    if (capacity > 0) total[key] = (total[key] * total.capacity + detail[key] * detail.capacity) / capacity;
  }
  for (const key of ['assets', 'cash', 'debt', 'revenue', 'profit', 'investment', 'valueAdded', 'annualSales', 'employment', 'capacity', 'facilities'] as const) total[key] += detail[key];
  return total;
}

export function seedBalance(figures: BusinessFigures, prices: number) {
  const assets = Math.max(figures.valueAdded, figures.capacity) * prices * 1.28;
  return openingBalance(assets, figures.annualSales * .075, assets * .24);
}

export function companyValue(balance: BusinessBalance, annualSales: number) {
  const normalizedProfit = clamp(balance.profit * 12, -annualSales * .08, annualSales * .15);
  return Math.max(0, balance.assets + balance.cash - balance.debt + normalizedProfit * 3);
}

export function creditAvailable(balance: BusinessBalance, operatingCash:number, stability:number) {
  const security=balance.assets*clamp(stability/100,.18,.9);
  const servicing=Math.max(0,operatingCash+balance.profit)*12;
  const ceiling=Math.min(balance.assets*.75,security*.46+servicing*2);
  return Math.max(0,ceiling-balance.debt);
}

/** Close the income statement. Transfers, financing and capital expenditure are booked separately. */
export function earn(balance: BusinessBalance, figures: BusinessFigures, prices: number, wages: number, taxRate: number,
  reliefRate: number, commercialDebt = balance.debt, direction: { payroll: number; service: number } = { payroll: 1, service: 1 }, stability=70) {
  const revenue = figures.annualSales / 12;
  const valueAdded = figures.valueAdded * prices / 12;
  const payroll = figures.employment * .000000041 * wages * direction.payroll;
  // Calibrated sector income after intermediates. Labour cost measures the burden relative to the branch's margins.
  const compensation = valueAdded * .55 + Math.min(payroll, valueAdded * .5) * .32;
  const overhead = (valueAdded * (.22 + (figures.inputPremium ?? 0)) + balance.assets * .0032) * direction.service;
  const unpaidSales=(figures.unsold??0)/12;
  const operatingCash = valueAdded - unpaidSales - compensation - overhead - commercialDebt * .003;
  const depreciation = balance.assets * .002;
  const taxable = Math.max(0, operatingCash - depreciation);
  const relief = taxable * clamp(reliefRate, 0, taxRate);
  const tax = taxable * clamp(taxRate - reliefRate, 0, .85);
  const netCash = balance.cash + operatingCash - tax;
  const drawn=Math.min(Math.max(0,-netCash),creditAvailable(balance,operatingCash,stability));
  const uncovered=Math.max(0,-netCash-drawn);
  const repayment=Math.min(Math.max(0,netCash)*.1,Math.max(0,commercialDebt)*.008,Math.max(0,operatingCash)*.18);
  return { balance: { assets: Math.max(0,balance.assets-depreciation-uncovered), cash: Math.max(0,netCash+drawn-repayment),
    debt: balance.debt + drawn - repayment, revenue, profit: operatingCash - depreciation - tax, investment: 0,
    ...(uncovered>0 && { uncovered }), ...(relief > 0 && { retainedTax: relief }) }, tax, relief, taxable };
}

export function recordBusiness(history: BusinessHistory, record: BusinessRecord, opening = false): BusinessHistory {
  if (opening) return { monthly: [record], annual: [] };
  const monthly = recordMonth(history.monthly, record);
  const fiscal = { ...record.fiscal };
  const previous = history.year;
  if (previous) for (const key of Object.keys(fiscal) as (keyof BusinessFiscal)[]) fiscal[key] += previous.fiscal[key];
  const year = { ...record, fiscal, months: (previous?.months ?? 0) + 1,
    births: (previous?.births ?? 0) + record.births, closures: (previous?.closures ?? 0) + record.closures,
    revenue: (previous?.revenue ?? 0) + record.revenue, profit: (previous?.profit ?? 0) + record.profit,
    investment: (previous?.investment ?? 0) + record.investment };
  if (!record.date.endsWith('-01-01')) return { monthly, annual: history.annual, year };
  return { monthly, annual: retainAnnual([...history.annual, year], record.date, yearAtClose) };
}

/** A ceased company stops publishing statistics but retains its final recorded position. */
export function retainInactiveBusinessHistory(history: BusinessHistory, date: string): BusinessHistory {
  const monthly = retainMonthly(history.monthly, date);
  const annual = retainAnnual(history.annual, date, yearAtClose);
  if (monthly === history.monthly && annual === history.annual &&
      (!history.year || yearOfDate(history.year.date) === yearOfDate(date))) return history;
  const lastStatement = history.lastStatement ?? (!monthly.length ? history.monthly.at(-1) : undefined);
  const year = history.year && yearOfDate(history.year.date) === yearOfDate(date) ? history.year : undefined;
  return { monthly, annual, ...(lastStatement && { lastStatement }), ...(year && { year }) };
}
