import { useState } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import { fiscalMonthLabel, isInheritedFinance } from '../game/finance/history';
import { treasuryMilestones, type treasuryOverview } from '../game/finance/treasury';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import { TreasuryAccountDetails, TreasuryForecast } from './TreasuryAccounts';
import { distributionRows, TreasuryDistribution } from './TreasuryDistribution';
import { fiscalScope, type FiscalScope } from './treasuryFigures';
import { revenueSeries, spendingSeries, TreasuryTimeChart } from './TreasuryTrend';

const sections = [['accounts', 'Cuentas y previsión'], ['income', 'Ingresos y recaudación'],
  ['expense', 'Desglose de gastos'], ['history', 'Historial']] as const;
export type TreasuryReportSection = (typeof sections)[number][0];

const ranges = [['latest', 'Último mes'], ['ytd', 'Este año'], ['previous', 'Último año cerrado'], ['recent', 'Últimos doce meses']] as const;
type Range = (typeof ranges)[number][0];

function TreasuryHistory({ state, onLaw, onNews }: { state: GameState; onLaw: (id: string) => void; onNews?: (id: string) => void }) {
  const rows = treasuryMilestones(state);
  return rows.length ? <ul className="treasury-history">
    {rows.map(({ id, lawId, title, status, date, summary }) => <li key={id}>
      {lawId ? <button type="button" className="treasury-link" aria-haspopup="dialog" onClick={() => onLaw(lawId)}>{title}</button>
        : status === 'Crónica' && onNews
          ? <Explain title={title} focusable={false} content={<span className="tooltip-copy">{summary}</span>}>
            <button type="button" className="treasury-link" onClick={() => onNews(id)}>{title}</button>
          </Explain>
          : <Explain title={title} content={<span className="tooltip-copy">{summary}</span>}><strong>{title}</strong></Explain>}
      <small>{status} · {formatCalendarDateShort(date)}</small>
    </li>)}
  </ul> : <p className="treasury-quiet">Todavía no constan acontecimientos destacados en Hacienda.</p>;
}

export function TreasuryReport({ id, state, overview, section, spendingFocus, onSection, onLaw, onNews }: {
  id: string; state: GameState; overview: ReturnType<typeof treasuryOverview>; section: TreasuryReportSection;
  spendingFocus?: string;
  onSection: (section: TreasuryReportSection) => void; onLaw: (id: string) => void; onNews?: (id: string) => void;
}) {
  const { currentDate } = state;
  const { report, history } = overview;
  const previous = history.annual.at(-1);
  const [rangeKey, setRangeKey] = useState<string>(() => previous && !report.ytd.months && !spendingFocus ? 'previous' : 'ytd');
  const [pointDate, setPointDate] = useState<string>();
  const named = { latest: history.monthly.at(-1), ytd: report.ytd, previous, recent: report.recent ?? previous };
  const archives = history.annual.slice(0, -1).reverse();
  const archive = archives.find(period => period.date === rangeKey);
  const range = Object.hasOwn(named, rangeKey) ? rangeKey as Range : 'ytd';
  const rangePeriod = archive ?? named[range];
  const annual = !!archive || range === 'previous' || range === 'recent' && !report.recent;
  const monthRecords = annual || range === 'ytd'
    ? history.monthly.filter(period => period.date.slice(0, 4) === rangePeriod?.date.slice(0, 4))
    : range === 'recent' ? state.finance!.monthly.slice(-12) : history.monthly.slice(-12);
  const point = monthRecords.find(period => period.date === pointDate);
  const period = point ?? rangePeriod;
  const scope: FiscalScope = point || range === 'latest' && !archive ? 'month' : annual ? 'year' : range === 'ytd' ? 'current' : 'closed';
  const cut = period && fiscalScope(period, scope, currentDate);
  const selectedDate = point?.date ?? (scope === 'month' ? period?.date : undefined);
  const scale = monthRecords.flatMap(month => [month.income, month.expense, month.taxes]);

  const control = <select aria-label="Periodo de Hacienda" className="treasury-report-period" value={point ? `month/${point.date}` : archive?.date ?? range}
    onChange={event => {
      const { value } = event.target;
      if (value.startsWith('month/')) setPointDate(value.slice(6));
      else {
        setPointDate(undefined);
        setRangeKey(value);
      }
    }}>
    {ranges.map(([key, label]) => <option key={key} value={key}>
      {label}{key === 'previous' && previous ? ` · ${previous.date.slice(0, 4)}` : ''}
    </option>)}
    {monthRecords.length > 0 && <optgroup label="Meses disponibles">
      {monthRecords.slice().reverse().map(month => <option key={month.date} value={`month/${month.date}`}>
        {fiscalMonthLabel(month.date)}{isInheritedFinance(month) ? ' · Heredado' : ''}
      </option>)}
    </optgroup>}
    {archives.length > 0 && <optgroup label="Años anteriores">
      {archives.map(year => <option key={year.date} value={year.date}>{year.date.slice(0, 4)}{isInheritedFinance(year) ? ' · Heredado' : ''}</option>)}
    </optgroup>}
  </select>;

  return <section id={id} className="treasury-reports" tabIndex={-1} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Informe financiero completo</h3>
    <div className="treasury-report-tabs" role="group" aria-label="Consultas del informe">
      {sections.map(([key, label]) => <button key={key} type="button" aria-pressed={section === key} aria-controls={`${id}-body`}
        onClick={() => onSection(key)}>{label}</button>)}
    </div>
    <div className="treasury-report-body" id={`${id}-body`}>
      {section === 'accounts' && <>
        <TreasuryForecast forecast={report.forecast} />
        <TreasuryAccountDetails period={period} scope={scope} today={currentDate} control={control} />
      </>}
      {(section === 'income' || section === 'expense') && <>
        <div className="treasury-report-toolbar">{control}
          {cut && <p className="treasury-caption">{cut.label}{cut.inherited && ' · Referencia heredada'}</p>}
        </div>
        {period && cut ? <TreasuryDistribution key={`${section}-ring-${spendingFocus ?? ''}`} title={section === 'income' ? 'Fuentes de ingresos' : 'Gasto por ministerio'}
          rows={distributionRows(section === 'income' ? period.sources : period.ministries, section)} scope={cut}
          total={section === 'income' ? period.income : period.expense} kind={section} interactive
          initialSelection={section === 'expense' ? spendingFocus : undefined} />
          : <p className="treasury-quiet">Todavía no hay cuentas cerradas para este periodo.</p>}
        <TreasuryTimeChart key={`${section}-trend`} title={section === 'income' ? 'Ingresos por mes' : 'Gastos por mes'} records={monthRecords}
          series={section === 'income' ? revenueSeries : spendingSeries} scale={scale} selectedDate={selectedDate} onSelect={setPointDate} />
      </>}
      {section === 'history' && <TreasuryHistory state={state} onLaw={onLaw} onNews={onNews} />}
    </div>
  </section>;
}
