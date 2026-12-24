import { useMemo } from 'react';
import {
  Briefcase,
  ChevronRight,
  Church,
  Coins,
  Cpu,
  Drama,
  Factory,
  FlaskConical,
  Globe2,
  GraduationCap,
  HeartHandshake,
  House,
  Leaf,
  Newspaper,
  Scale,
  Shield,
  Stethoscope,
  Swords,
  TrainFront,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
  Wheat,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  formatIndexScore,
  semanticToneClassName,
  topConcernIssues,
  type IssueIconKey,
} from '../game/publicOpinion';
import type { CivicIssue, GameState } from '../game/types';
import './publicOpinion.css';

const ISSUE_ICONS: Record<IssueIconKey, LucideIcon> = {
  housing: House,
  work: Briefcase,
  health: Stethoscope,
  economy: Wallet,
  tax: Coins,
  pension: HeartHandshake,
  security: Shield,
  education: GraduationCap,
  energy: Zap,
  environment: Leaf,
  transport: TrainFront,
  justice: Scale,
  rights: Users,
  media: Newspaper,
  culture: Drama,
  science: FlaskConical,
  defense: Swords,
  diplomacy: Globe2,
  religion: Church,
  sport: Trophy,
  agriculture: Wheat,
  digital: Cpu,
  family: Users,
  industry: Factory,
  social: TrendingUp,
};

export function renderIssueIcon(key: IssueIconKey, size = 14, className = 'po-issue-icon') {
  const Icon = ISSUE_ICONS[key] ?? TrendingUp;
  return <Icon size={size} className={className} aria-hidden="true" />;
}

interface CompactPublicOpinionSummaryProps {
  state: GameState;
  limit: number;
  columns?: 1 | 2;
  standaloneSection?: boolean;
  title?: string;
  actionLabel?: string;
  onOpenPublicOpinion?: (issueId?: CivicIssue) => void;
}

/**
 * Shared compact summary of top citizen concerns embedded inside Estado de la nación
 * (Visión general & Sociedad). Always reuses the same semantic colors (red concern,
 * green satisfaction), independent 0–100 bars, and direct navigation to the standalone
 * Opinión pública window.
 */
export function CompactPublicOpinionSummary({
  state,
  limit,
  columns = 1,
  standaloneSection = false,
  title = 'Principales inquietudes ciudadanas',
  actionLabel = 'Consultar opinión pública completa',
  onOpenPublicOpinion,
}: CompactPublicOpinionSummaryProps) {
  const items = useMemo(() => topConcernIssues(state, limit), [state, limit]);

  return (
    <div
      className={`po-compact-block${standaloneSection ? ' po-compact-standalone' : ''}`}
      data-testid={standaloneSection ? 'nation-society-opinion-summary' : 'nation-overview-opinion-summary'}
    >
      <div className="po-compact-head">
        <span className="po-compact-title">{title}</span>
        <span className="po-compact-cols">
          <span className="semantic-unfavorable">Preocupación</span>
          <span className="semantic-favorable">Satisfacción</span>
        </span>
      </div>

      <ul className={`po-compact-list${columns === 2 ? ' po-compact-grid-2' : ''}`}>
        {items.map(row => (
          <li key={row.id}>
            <button
              type="button"
              className="po-compact-row"
              aria-label={`Abrir ${row.name} en Opinión pública: preocupación ${formatIndexScore(row.concern, 1)}, satisfacción ${formatIndexScore(row.satisfaction, 1)}`}
              onClick={() => onOpenPublicOpinion?.(row.id)}
            >
              <div className="po-compact-row-top">
                <span className="po-compact-name">
                  {renderIssueIcon(row.iconKey, 13)}
                  <span className="po-issue-name-text">{row.name}</span>
                </span>
                <span className="po-issue-val semantic-unfavorable" title={`Preocupación: ${formatIndexScore(row.concern, 1)} / 100 · ${row.trendLabel}`}>
                  {formatIndexScore(row.concern, 1)}
                  <span className={`po-trend-arrow ${semanticToneClassName(row.trendTone)}`} aria-label={row.trendLabel}>
                    {row.trendSymbol}
                  </span>
                </span>
                <span className="po-issue-val semantic-favorable" title={`Satisfacción: ${formatIndexScore(row.satisfaction, 1)} / 100`}>
                  {formatIndexScore(row.satisfaction, 1)}
                </span>
              </div>
              <div className="po-bars-dual" aria-hidden="true">
                <span className="po-bar-track">
                  <span className="po-bar-fill-concern" style={{ width: `${row.concern}%` }} />
                </span>
                <span className="po-bar-track">
                  <span className="po-bar-fill-satisfaction" style={{ width: `${row.satisfaction}%` }} />
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {onOpenPublicOpinion && (
        <div className="po-compact-footer">
          <span className="po-scale-note" style={{ margin: 0 }}>
            Índices independientes de 0 a 100
          </span>
          <button
            type="button"
            className="ns-link"
            data-testid={standaloneSection ? 'open-full-opinion-society' : 'open-full-opinion-overview'}
            onClick={() => onOpenPublicOpinion()}
          >
            <span>{actionLabel}</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
