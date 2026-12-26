import type { FactorBreakdown } from '../game/concepts';
import type { NewsReference } from '../game/types';

export function FactorBreakdownCard({
  breakdown,
  variant = 'diagnosis',
  showWhereToAct = true,
  onReference,
}: {
  breakdown: FactorBreakdown;
  variant?: 'diagnosis' | 'budget';
  showWhereToAct?: boolean;
  onReference?: (reference: NewsReference) => void;
}) {
  const segments = breakdown.segments;
  return (
    <div className={`factor-breakdown factor-breakdown--${variant}`} aria-label={breakdown.question}>
      <div className="factor-breakdown-head">
        <strong>{breakdown.question}</strong>
        <p>{breakdown.summary}</p>
        {breakdown.referenceNote && <p className="factor-breakdown-ref">{breakdown.referenceNote}</p>}
      </div>

      {segments && segments.length > 0 && (
        <div className="factor-breakdown-visual">
          <div
            className="factor-breakdown-bar"
            role="img"
            aria-label={segments.map(seg => `${seg.label}: ${seg.share} %`).join(', ')}
          >
            {segments.map(seg => (
              <span
                key={seg.id}
                className="factor-breakdown-seg"
                style={{ width: `${seg.share}%`, backgroundColor: seg.color }}
                title={`${seg.label}: ${seg.share} % de influencia en este cálculo`}
              />
            ))}
          </div>
          <ul className="factor-breakdown-legend">
            {segments.map(seg => (
              <li key={seg.id}>
                <span className="factor-breakdown-swatch" style={{ backgroundColor: seg.color }} aria-hidden="true" />
                {seg.reference && onReference ? (
                  <button
                    type="button"
                    className="factor-breakdown-link"
                    onClick={() => onReference(seg.reference!)}
                  >
                    <strong>{seg.share} %</strong> {seg.label}
                  </button>
                ) : (
                  <span>
                    <strong>{seg.share} %</strong> {seg.label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {breakdown.disclaimer && (
        <small className="factor-breakdown-disclaimer">{breakdown.disclaimer}</small>
      )}

      {showWhereToAct && breakdown.whereToAct.length > 0 && (
        <div className="factor-breakdown-actions">
          <span className="factor-breakdown-actions-title">Dónde actuar</span>
          <ul>
            {breakdown.whereToAct.map(item => (
              <li key={item.label}>
                {onReference ? (
                  <button
                    type="button"
                    className="factor-breakdown-action-btn"
                    onClick={() => onReference(item.reference)}
                  >
                    {item.label}
                  </button>
                ) : (
                  <strong>{item.label}</strong>
                )}
                <span>{item.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
