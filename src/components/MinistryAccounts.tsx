import type { ComponentProps, ReactNode } from 'react';
import { TreasuryDistribution } from './TreasuryDistribution';
import './transportPortfolio.css';

type AccountChart = Omit<ComponentProps<typeof TreasuryDistribution>, 'kind' | 'interactive'>;

export function MinistryAccounts({ title, period, actions, expense, income, children }: {
  title: string; period: string; actions?: ReactNode; expense: AccountChart; income: AccountChart; children?: ReactNode;
}) {
  return <section className="transport-section">
    <header className="treasury-section-head"><h3>{title}</h3>{actions}</header>
    <p className="transport-caption">{period}</p>
    {children}
    <div className="ministry-account-charts">
      <TreasuryDistribution {...expense} kind="expense" interactive />
      <TreasuryDistribution {...income} kind="income" interactive />
    </div>
  </section>;
}
