import { useState } from 'react';
import {
  Activity,
  Anchor,
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleX,
  Clock,
  Coins,
  Factory,
  FileText,
  FlaskConical,
  Globe,
  Hammer,
  HardHat,
  History,
  Landmark,
  Mail,
  MinusCircle,
  Package,
  PauseCircle,
  Plane,
  Route,
  Scale,
  ScrollText,
  Search,
  Shield,
  TrainFront,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { canRequestAppointmentWith } from '../game/appointments';
import { INTERIOR_FACTOR_BREAKDOWNS, presentEconomicText, type FactorBreakdown } from '../game/concepts';
import {
  buildInitiativeTimeline,
  classifyInitiativeFacts,
  extractRevisionComparisons,
  formatMagnitude,
  initiativeStatusLabel,
  initiativeToneLabel,
  isHighPriorityInitiative,
  resolveInitiativePerson,
  resolveInitiativeResolution,
  resolveInstitutionMeta,
  resolvePreliminaryEstimate,
  type GaugeMetric,
  type InitiativeInstitutionIcon,
  type ProtagonistMetric,
  type RevisionTrendSeries,
  type TimelineStepTone,
} from '../game/initiativeEditorial';
import { activeInitiative } from '../game/initiatives';
import { initiativeReading } from '../game/initiativeReferences';
import type { Initiative, InitiativeActor, InitiativeStatus } from '../game/initiativeTypes';
import { referenceActionKind, referenceActionLabel, referenceUnavailableReason } from '../game/navigation';
import { newsReferenceLabel } from '../game/news';
import { referenceTagTone } from '../game/privateInboxLayout';
import type { TransportGeography } from '../game/transportGeography';
import type { GameState, NewsReference } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { EntityLinkedText } from './EntityLinkedText';
import { FactorBreakdownCard } from './FactorBreakdownCard';

export interface InitiativeActions {
  onInitiativeAction(entry: Initiative): void;
  onConsiderInitiative(id: string): void;
  onRejectInitiative(id: string): void;
}

const exactNumber = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

function InstitutionIcon({ kind, title }: { kind: InitiativeInstitutionIcon; title: string }) {
  const lower = title.toLocaleLowerCase('es-ES');
  if (kind === 'transport') {
    if (lower.includes('puerto')) return <Anchor size={21} aria-hidden="true" />;
    if (lower.includes('aeropuerto')) return <Plane size={21} aria-hidden="true" />;
    if (lower.includes('alta velocidad') || lower.includes('ferrovi')) return <TrainFront size={21} aria-hidden="true" />;
    return <Route size={21} aria-hidden="true" />;
  }
  switch (kind) {
    case 'industry': return <Factory size={21} aria-hidden="true" />;
    case 'finance': return <Landmark size={21} aria-hidden="true" />;
    case 'interior': return <Shield size={21} aria-hidden="true" />;
    case 'justice': return <Scale size={21} aria-hidden="true" />;
    case 'economy': return <Briefcase size={21} aria-hidden="true" />;
    case 'foreign': return <Globe size={21} aria-hidden="true" />;
    case 'science': return <FlaskConical size={21} aria-hidden="true" />;
    case 'labor': return <HardHat size={21} aria-hidden="true" />;
    case 'enterprise': return <Building2 size={21} aria-hidden="true" />;
    case 'union': return <Users size={21} aria-hidden="true" />;
    case 'constitution': return <ScrollText size={21} aria-hidden="true" />;
    default: return <Landmark size={21} aria-hidden="true" />;
  }
}

function StatusIcon({ status }: { status: InitiativeStatus }) {
  switch (status) {
    case 'pendiente': return <Clock size={12} aria-hidden="true" />;
    case 'en consideración': return <Search size={12} aria-hidden="true" />;
    case 'en ejecución': return <Hammer size={12} aria-hidden="true" />;
    case 'resuelta': return <CheckCircle2 size={12} aria-hidden="true" />;
    case 'rechazada': return <CircleX size={12} aria-hidden="true" />;
    case 'retirada': return <MinusCircle size={12} aria-hidden="true" />;
    case 'caducada': return <Clock size={12} aria-hidden="true" />;
  }
}

function TimelineIcon({ tone }: { tone: TimelineStepTone }) {
  switch (tone) {
    case 'received': return <Mail size={15} aria-hidden="true" />;
    case 'review': return <Search size={15} aria-hidden="true" />;
    case 'execution': return <Hammer size={15} aria-hidden="true" />;
    case 'resolved': return <Check size={16} aria-hidden="true" />;
    case 'rejected': return <X size={16} aria-hidden="true" />;
    case 'withdrawn': return <MinusCircle size={15} aria-hidden="true" />;
    case 'expired': return <Clock size={15} aria-hidden="true" />;
  }
}

function ProtagonistIcon({ kind }: { kind: ProtagonistMetric['iconKind'] }) {
  switch (kind) {
    case 'cargo': return <Package size={23} aria-hidden="true" />;
    case 'passengers': return <Users size={23} aria-hidden="true" />;
    case 'money': return <Coins size={23} aria-hidden="true" />;
    case 'users': return <Users size={23} aria-hidden="true" />;
    case 'energy': return <Zap size={23} aria-hidden="true" />;
    default: return <Activity size={23} aria-hidden="true" />;
  }
}

function AuthorIdentityRow({
  state,
  actor,
  date,
  roleTag,
  compact = false,
  onOpenProfile,
}: {
  state: GameState;
  actor: InitiativeActor;
  date: string;
  roleTag?: string;
  compact?: boolean;
  onOpenProfile?: (id: string) => void;
}) {
  const person = resolveInitiativePerson(state, actor);
  return (
    <div className={'initiative-author' + (compact ? ' is-compact' : '')}>
      {person && onOpenProfile ? (
        <PersonalityPortraitButton
          className="initiative-author-portrait"
          person={person}
          state={state}
          onOpen={onOpenProfile}
        />
      ) : (
        <div className="initiative-author-institutional-badge" aria-hidden="true">
          <Building2 size={compact ? 16 : 20} />
        </div>
      )}
      <div className="initiative-author-identity">
        {person && onOpenProfile ? (
          <button
            type="button"
            className="initiative-author-name"
            onClick={() => onOpenProfile(person.id)}
          >
            {person.name}
          </button>
        ) : (
          <strong className="initiative-author-static-name">{actor.name}</strong>
        )}
        <small>
          {actor.post}
          {roleTag ? ` · ${roleTag}` : ''}
        </small>
      </div>
      <time dateTime={date}>{formatCalendarDateShort(date)}</time>
    </div>
  );
}

function SemicircularGauge({ gauge, description }: { gauge: GaugeMetric; description?: string }) {
  const strokeColor =
    gauge.tone === 'alert' ? '#d58a70'
      : gauge.tone === 'warm' ? '#dfbc65'
        : gauge.tone === 'calm' ? '#8fa478'
          : '#83a8c2';
  const shortAxisLabel = gauge.label.length > 22 ? gauge.label.slice(0, 21) + '…' : gauge.label;
  const maxTick = gauge.unit === '/100' ? '100' : '100%';
  const minTick = gauge.unit === '/100' ? '0' : '0%';

  return (
    <div className="initiative-gauge" title={description ?? gauge.exactText}>
      <svg
        viewBox="0 0 160 114"
        role="img"
        aria-label={gauge.exactText}
      >
        <path
          d="M19 92 A61 61 0 0 1 141 92"
          fill="none"
          stroke="#46565e"
          strokeWidth="15"
          pathLength={100}
        />
        <path
          d="M19 92 A61 61 0 0 1 141 92"
          fill="none"
          stroke={strokeColor}
          strokeWidth="15"
          pathLength={100}
          strokeDasharray={`${gauge.arcPercent} 100`}
        />
        <text
          x="80"
          y="78"
          textAnchor="middle"
          fontSize={gauge.displayValue.length > 5 ? '22' : '29'}
          fontWeight="700"
          fill="#f3efe6"
        >
          {gauge.displayValue}
        </text>
        <text
          x="80"
          y="95"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="600"
          fill="#c9d2d3"
          letterSpacing="0.04em"
        >
          {shortAxisLabel.toLocaleUpperCase('es-ES')}
        </text>
        <text x="12" y="111" fontSize="9" fill="#9fb0b5">{minTick}</text>
        <text x="148" y="111" textAnchor="end" fontSize="9" fill="#9fb0b5">{maxTick}</text>
      </svg>
      {gauge.caption && (
        <span className={`initiative-gauge-caption is-${gauge.tone}`}>{gauge.caption}</span>
      )}
    </div>
  );
}

function RevisionTrendChart({ series }: { series: RevisionTrendSeries }) {
  const width = 260;
  const height = 56;
  const padX = 14;
  const padY = 12;
  const span = Math.max(series.max - series.min, 1e-6);
  const flat = series.max === series.min;
  const coords = series.points.map((pt, index) => {
    const x = series.points.length === 1
      ? width / 2
      : padX + (index / (series.points.length - 1)) * (width - padX * 2);
    const y = flat ? height / 2 : height - padY - ((pt.value - series.min) / span) * (height - padY * 2);
    return { ...pt, x, y };
  });
  const polyline = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');

  return (
    <div className="initiative-trend-card">
      <div className="initiative-trend-head">
        <strong>{series.label}</strong>
        {series.deltaLabel && <span className="initiative-trend-delta">{series.deltaLabel}</span>}
      </div>
      <svg
        className="initiative-trend-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Evolución de ${series.label}: ${series.points.map(p => `${p.shortDate} ${p.formatted}`).join(', ')}`}
      >
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#d1cbbf" strokeWidth="1" />
        <polyline fill="none" stroke="#486c7c" strokeWidth="2.2" points={polyline} />
        {coords.map(pt => (
          <circle key={pt.date} cx={pt.x} cy={pt.y} r="3.6" fill="#26353d" stroke="#f3efe6" strokeWidth="1.5">
            <title>{`${pt.shortDate}: ${pt.formatted}`}</title>
          </circle>
        ))}
      </svg>
      <div className="initiative-trend-endpoints">
        <span>{series.points[0].shortDate}: <strong>{series.points[0].formatted}</strong></span>
        <span>{series.points[series.points.length - 1].shortDate}: <strong>{series.points[series.points.length - 1].formatted}</strong></span>
      </div>
    </div>
  );
}

export function InitiativeDetails({
  state,
  entry,
  full = false,
  geography,
  onReference,
  onOpenProfile,
  onRequestMeeting,
  onInitiativeAction,
  onConsiderInitiative,
  onRejectInitiative,
}: InitiativeActions & {
  state: GameState;
  entry: Initiative;
  full?: boolean;
  geography?: TransportGeography;
  onReference(reference: NewsReference): void;
  onOpenProfile?: (id: string) => void;
  onRequestMeeting?: (id: string) => void;
}) {
  const [expandTimeline, setExpandTimeline] = useState(false);

  const active = activeInitiative(entry);
  const latest = entry.current ?? entry;
  const reading = initiativeReading(latest, latest.actor);
  const { action } = reading;
  const recommendation = active && !entry.unavailable;
  const showOriginal = full && Boolean(entry.current || entry.unavailable || !active);
  const highPriority = recommendation && isHighPriorityInitiative(latest.priority);

  const activeActor = recommendation ? latest.actor : entry.actor;
  const authorDate = recommendation ? latest.date : entry.date;
  const authorChanged = recommendation && entry.current && entry.current.actor.personId !== entry.actor.personId;

  const institution = resolveInstitutionMeta(state, activeActor, entry.objective, latest.kind);
  const classified = recommendation ? classifyInitiativeFacts(latest.facts, entry.objective) : undefined;
  const interiorBreakdown: FactorBreakdown | undefined =
    recommendation && entry.objective.kind === 'interior' && Object.hasOwn(INTERIOR_FACTOR_BREAKDOWNS, entry.objective.topicId)
      ? INTERIOR_FACTOR_BREAKDOWNS[entry.objective.topicId as keyof typeof INTERIOR_FACTOR_BREAKDOWNS]
      : undefined;
  const estimate = recommendation ? resolvePreliminaryEstimate(state, latest, geography) : undefined;
  const resolution = resolveInitiativeResolution(entry);
  const timeline = full ? buildInitiativeTimeline(entry) : undefined;
  const revisionTrends = entry.changes?.length ? extractRevisionComparisons(entry) : [];

  const actionLabel = action.kind === 'reference'
    ? referenceActionLabel(state, action.reference)
    : action.kind === 'power-balance'
      ? 'Abrir balance eléctrico'
      : action.kind === 'site-planning'
        ? 'Planificar emplazamiento'
        : 'Evaluar actuación';
  const actionUnavailableNote = action.kind === 'reference'
    ? referenceUnavailableReason(state, action.reference)
    : undefined;
  const actionExists = action.kind !== 'reference' || !!newsReferenceLabel(state, action.reference);
  const actionIsConsultation = action.kind === 'power-balance' || action.kind === 'reference'
    && (referenceActionKind(action.reference) === 'informative' || !!actionUnavailableNote);
  const wantsMeeting = entry.objective.kind === 'company'
    || entry.objective.kind === 'sector-business' && entry.objective.signal === 'employment'
    || entry.objective.kind === 'finance' && entry.objective.id === 'pago';
  const meetingActor = wantsMeeting ? resolveInitiativePerson(state, latest.actor) : undefined;
  const canMeet = !!onRequestMeeting && wantsMeeting && canRequestAppointmentWith(state, meetingActor);

  const uniqueReferences = [...new Map(
    [...reading.references, ...(!recommendation && action.kind === 'reference' ? [action.reference] : [])]
      .map(ref => [ref.kind + ':' + ref.id, ref]),
  ).values()].filter(ref => !!newsReferenceLabel(state, ref) &&
    (!recommendation || action.kind !== 'reference' || ref.kind !== action.reference.kind || ref.id !== action.reference.id));
  const factHelp = (label: string, value?: string) => {
    const fact = latest.facts.find(item => item.label === label);
    return [value, fact?.explanation ?? `Dato observado en la evaluación del ${formatCalendarDateShort(latest.date)}.`].filter(Boolean).join(' · ');
  };

  const visibleTimelineSteps = timeline && timeline.steps.length > 5 && !expandTimeline
    ? [timeline.steps[0], ...timeline.steps.slice(-3)]
    : timeline?.steps ?? [];
  const collapsedTimelineCount = timeline && timeline.steps.length > 5 && !expandTimeline
    ? timeline.steps.length - visibleTimelineSteps.length
    : 0;

  const statusToneClass = entry.status === 'en consideración'
    ? 'considering'
    : entry.status === 'en ejecución'
      ? 'executing'
      : entry.status === 'resuelta'
        ? 'resolved'
        : entry.status === 'rechazada'
          ? 'rejected'
          : entry.status === 'retirada'
            ? 'withdrawn'
            : entry.status === 'caducada'
              ? 'expired'
              : 'pending';

  const hasTwoDiagnosisColumns = Boolean(
    classified?.gauge && (classified.protagonist || classified.secondaryGauge || classified.level),
  );

  return (
    <article
      className={'initiative-editorial' + (full ? '' : ' is-embedded')}
      aria-label="Seguimiento de la iniciativa"
    >
      {full ? (
        <>
          <header className="initiative-institution">
            <div className={`institution-icon institution-icon--${institution.accent}`}>
              <InstitutionIcon kind={institution.icon} title={latest.title} />
            </div>
            <div className="institution-label">
              <small>{institution.eyebrow}</small>
              <strong>{institution.subtitle}</strong>
            </div>
            {highPriority && <span className="initiative-priority">Prioridad alta</span>}
          </header>

          <h2 className="initiative-title">{recommendation ? latest.title : entry.title}</h2>

          <AuthorIdentityRow
            state={state}
            actor={activeActor}
            date={authorDate}
            roleTag={authorChanged ? 'Responsable de la revisión vigente' : undefined}
            onOpenProfile={onOpenProfile}
          />

          {active && (
            <div className="initiative-meta-strip">
              <span className={`initiative-state initiative-state--${statusToneClass}`}>
                <StatusIcon status={entry.status} />
                {initiativeStatusLabel(entry.status)}
              </span>
              {entry.unavailable && (
                <span className="initiative-state initiative-state--suspended">
                  <PauseCircle size={12} aria-hidden="true" />
                  En suspenso
                </span>
              )}
              <span className="initiative-review-date">
                Revisión del {formatCalendarDateShort(entry.lastReviewed)}
              </span>
            </div>
          )}
        </>
      ) : (
        <div className="initiative-embedded-head">
          <span className={`initiative-state initiative-state--${statusToneClass}`}>
            <StatusIcon status={entry.status} />
            {initiativeStatusLabel(entry.status)}
          </span>
          {highPriority && <span className="initiative-priority">Prioridad alta</span>}
          <span className="initiative-review-date">
            Revisión del {formatCalendarDateShort(entry.lastReviewed)}
          </span>
        </div>
      )}

      {resolution && (
        <section className={`initiative-resolution resolution-${resolution.variant}`}>
          <div className="resolution-heading">
            <div className="resolution-icon" aria-hidden="true">
              {resolution.variant === 'rejected' && <CircleX size={36} />}
              {resolution.variant === 'resolved' && <CheckCircle2 size={36} />}
              {resolution.variant === 'withdrawn' && <MinusCircle size={36} />}
              {resolution.variant === 'expired' && <Clock size={36} />}
            </div>
            <div className="resolution-copy">
              <small>{resolution.eyebrow}</small>
              <h3>{resolution.heading}</h3>
              <time dateTime={resolution.date}>{resolution.formattedDate}</time>
            </div>
          </div>
          {resolution.reason && <p>{resolution.reason}</p>}
        </section>
      )}

      {active && entry.unavailable && (
        <section className="initiative-suspended">
          <PauseCircle size={18} aria-hidden="true" />
          <div>
            <strong>Recomendación en suspenso</strong>
            <p>En seguimiento sin nueva propuesta del responsable. La recomendación anterior queda en suspenso hasta la próxima revisión mensual.</p>
          </div>
        </section>
      )}

      {recommendation && classified && (
        <section className="initiative-diagnosis">
          <header className="diagnosis-heading">
            <span>{classified.diagnosisTitle}</span>
            <Activity size={15} aria-hidden="true" />
          </header>

          {(classified.gauge || classified.protagonist || classified.level) && (
            <div className={'diagnosis-grid' + (hasTwoDiagnosisColumns ? '' : ' is-single')}>
              {classified.gauge && <SemicircularGauge gauge={classified.gauge} description={factHelp(classified.gauge.label, classified.gauge.exactText)} />}

              {classified.protagonist && (
                <div className="demand-indicator" title={factHelp(classified.protagonist.label, classified.protagonist.formatted.exact)}>
                  <div className={'metric-icon' + (classified.protagonist.emphasis === 'warning' ? ' is-warning' : '')}>
                    <ProtagonistIcon kind={classified.protagonist.iconKind} />
                  </div>
                  <strong className="metric-large">{classified.protagonist.formatted.main}</strong>
                  {classified.protagonist.formatted.unitLabel && (
                    <span className="metric-unit">{classified.protagonist.formatted.unitLabel}</span>
                  )}
                  <strong className={classified.protagonist.emphasis === 'warning' ? 'metric-warning' : 'metric-caption'}>
                    {classified.protagonist.label}
                  </strong>
                  {classified.protagonist.formatted.exact && (
                    <small>{classified.protagonist.formatted.exact}</small>
                  )}
                </div>
              )}

              {!classified.protagonist && classified.secondaryGauge && (
                <div className="diagnosis-secondary-meter" title={factHelp(classified.secondaryGauge.label, classified.secondaryGauge.exactText)}>
                  <span className="secondary-meter-label">{classified.secondaryGauge.label}</span>
                  <strong className="metric-large">{classified.secondaryGauge.displayValue}</strong>
                  <div className="secondary-meter-track" aria-hidden="true">
                    <span
                      className={`secondary-meter-fill is-${classified.secondaryGauge.tone}`}
                      style={{ width: `${classified.secondaryGauge.arcPercent}%` }}
                    />
                  </div>
                  {classified.secondaryGauge.caption && (
                    <small>{classified.secondaryGauge.caption}</small>
                  )}
                </div>
              )}

              {!classified.protagonist && !classified.secondaryGauge && classified.level && (
                <div className="diagnosis-level-block" title={factHelp(classified.level.label, classified.level.displayValue)}>
                  <span className="secondary-meter-label">{classified.level.label}</span>
                  <strong className="metric-large">{classified.level.displayValue}</strong>
                  <div className="level-segments" aria-label={`${classified.level.value} de ${classified.level.max}`}>
                    {Array.from({ length: classified.level.max }, (_, idx) => (
                      <span key={idx} className={idx < classified.level!.value ? 'is-filled' : ''} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {classified.comparison && (
            <div className="diagnosis-comparison">
              <span className="comparison-title">{classified.comparison.title}</span>
              <div className="comparison-row" title={factHelp(classified.comparison.first.label, classified.comparison.first.exact)}>
                <div className="comparison-labels">
                  <span>{classified.comparison.first.label}</span>
                  <strong>{classified.comparison.first.main}</strong>
                </div>
                <div className="comparison-track" aria-hidden="true">
                  <span className="comparison-bar is-primary" style={{ width: `${classified.comparison.first.share}%` }} />
                </div>
              </div>
              <div className="comparison-row" title={factHelp(classified.comparison.second.label, classified.comparison.second.exact)}>
                <div className="comparison-labels">
                  <span>{classified.comparison.second.label}</span>
                  <strong>{classified.comparison.second.main}</strong>
                </div>
                <div className="comparison-track" aria-hidden="true">
                  <span className="comparison-bar is-secondary" style={{ width: `${classified.comparison.second.share}%` }} />
                </div>
              </div>
            </div>
          )}

          {classified.extraFacts.length > 0 && (
            <dl className="diagnosis-extras">
              {classified.extraFacts.map(item => (
                <div key={item.label} title={factHelp(item.label, item.exact)}>
                  <dt>{item.label}</dt>
                  <dd>{item.display}</dd>
                </div>
              ))}
            </dl>
          )}

          {interiorBreakdown && (
            <FactorBreakdownCard
              breakdown={interiorBreakdown}
              variant="diagnosis"
              showWhereToAct
              onReference={onReference}
            />
          )}
        </section>
      )}

      {recommendation && estimate && (estimate.costMUsd || estimate.months) && (
        <section className="initiative-estimates">
          <h3 className="section-eyebrow">{estimate.eyebrow}</h3>
          <div className="estimate-grid">
            {estimate.costMUsd && (
              <div className="estimate-tile estimate-cost" title={estimate.costMUsd.exact}>
                <div className="metric-icon">
                  <Coins size={22} aria-hidden="true" />
                </div>
                <strong className="metric-large">{estimate.costMUsd.main}</strong>
                <span>{estimate.costMUsd.unitLine}</span>
                <small>{estimate.costMUsd.caption}</small>
              </div>
            )}
            {estimate.months && (
              <div className="estimate-tile estimate-time" title={estimate.months.exact}>
                <div className="metric-icon">
                  <CalendarClock size={22} aria-hidden="true" />
                </div>
                <strong className="metric-large">{estimate.months.main}</strong>
                <span>{estimate.months.unitLine}</span>
                <small>{estimate.months.caption}</small>
              </div>
            )}
          </div>
          {estimate.workNote && <p className="estimate-note">{estimate.workNote}</p>}
        </section>
      )}

      {recommendation && (full || latest.summary !== entry.summary) && (
        <section className="initiative-recommendation">
          <h3 className="section-eyebrow">
            {entry.current ? 'EVALUACIÓN VIGENTE' : 'MENSAJE DEL RESPONSABLE'}
          </h3>
          <p>
            <EntityLinkedText
              state={state}
              value={presentEconomicText(latest.summary)}
              references={latest.references}
              onReference={onReference}
            />
          </p>
        </section>
      )}

      {(full || !!reading.note || action.kind === 'reference') && uniqueReferences.length > 0 && (
        <nav className="initiative-references" aria-label="Referencias relacionadas">
          {uniqueReferences.map(ref => (
            <button
              type="button"
              key={ref.kind + ':' + ref.id}
              className={`private-inbox-ref-tag private-inbox-ref-tag--${referenceTagTone(ref)}`}
              title={referenceUnavailableReason(state, ref)}
              onClick={() => onReference(ref)}
            >
              {newsReferenceLabel(state, ref)}
            </button>
          ))}
        </nav>
      )}

      {active && (
        <footer className="initiative-actions">
          {recommendation && actionExists && (
            <button
              type="button"
              className={actionIsConsultation ? 'initiative-neutral-btn' : 'initiative-primary'}
              onClick={() => onInitiativeAction({ ...entry, action })}
            >
              {actionLabel}
            </button>
          )}
          {recommendation && canMeet && meetingActor && (
            <button type="button" className="initiative-primary" onClick={() => onRequestMeeting?.(meetingActor.id)}>
              Pedir una cita
            </button>
          )}
          {recommendation && entry.objective.kind === 'power' && action.kind !== 'power-balance' && (
            <button
              type="button"
              className="initiative-neutral-btn"
              onClick={() => onInitiativeAction({ ...entry, action: { kind: 'power-balance' } })}
            >
              Balance eléctrico
            </button>
          )}
          {recommendation && entry.status === 'pendiente' && <button type="button" className="initiative-neutral-btn"
            onClick={() => onConsiderInitiative(entry.id)}>Marcar en consideración</button>}
          <button
            type="button"
            className="initiative-secondary"
            onClick={() => onRejectInitiative(entry.id)}
          >
            Rechazar iniciativa
          </button>
        </footer>
      )}
      {active && recommendation && actionUnavailableNote && (
        <p className="estimate-note">{actionUnavailableNote}</p>
      )}
      {recommendation && reading.note && <p className="estimate-note">{reading.note}</p>}

      {full && timeline && timeline.steps.length > 1 && (
        <section className="initiative-history">
          <header className="history-heading">
            <h3>Trayectoria de la iniciativa</h3>
            {timeline.rangeLabel && <small>{timeline.rangeLabel}</small>}
          </header>

          <ol className="initiative-timeline">
            {visibleTimelineSteps.map((step, index) => (
              <li key={step.key} className="timeline-entry">
                {index === 1 && collapsedTimelineCount > 0 && (
                  <button
                    type="button"
                    className="timeline-expand-btn"
                    onClick={() => setExpandTimeline(true)}
                  >
                    Mostrar {collapsedTimelineCount} {collapsedTimelineCount === 1 ? 'hito intermedio' : 'hitos intermedios'}
                  </button>
                )}
                <div className="timeline-entry-row">
                  <span className={`timeline-icon timeline-${step.tone}`}>
                    <TimelineIcon tone={step.tone} />
                  </span>
                  <div className="timeline-entry-body">
                    <time dateTime={step.date}>{step.dateTag}</time>
                    <strong>{step.label}</strong>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          {timeline.steps.length > 5 && expandTimeline && (
            <button
              type="button"
              className="timeline-collapse-btn"
              onClick={() => setExpandTimeline(false)}
            >
              Contraer trayectoria
            </button>
          )}
        </section>
      )}

      {showOriginal && (
        <details className="initiative-disclosure">
          <summary>
            <span className="disclosure-icon" aria-hidden="true"><FileText size={15} /></span>
            <span className="disclosure-title">
              <strong>Propuesta original</strong>
              <small>{formatCalendarDateShort(entry.date)} · {entry.actor.name}</small>
            </span>
            <ChevronDown size={16} className="disclosure-chevron" aria-hidden="true" />
          </summary>
          <div className="disclosure-body">
            <AuthorIdentityRow
              state={state}
              actor={entry.actor}
              date={entry.date}
              compact
              onOpenProfile={onOpenProfile}
            />
            <div className="disclosure-original-meta">
              <span>Prioridad inicial: <strong>{exactNumber.format(entry.priority)}</strong></span>
              <span>Tono: <strong>{initiativeToneLabel(entry.tone)}</strong></span>
            </div>
            <h4 className="disclosure-original-title">{entry.title}</h4>
            <p className="disclosure-original-summary">
              <EntityLinkedText
                state={state}
                value={presentEconomicText(entry.summary)}
                references={entry.references}
                onReference={onReference}
              />
            </p>
            {entry.facts.length > 0 && (
              <dl className="disclosure-facts-grid">
                {entry.facts.map(fact => {
                  const fmt = formatMagnitude(fact.value, fact.unit);
                  return (
                    <div key={fact.label} title={fmt.exact}>
                      <dt>{fact.label}</dt>
                      <dd>{fmt.unitLabel ? `${fmt.main} ${fmt.unitLabel}` : fmt.main}</dd>
                    </div>
                  );
                })}
              </dl>
            )}
          </div>
        </details>
      )}

      {!!entry.changes?.length && (
        <details className="initiative-disclosure">
          <summary>
            <span className="disclosure-icon" aria-hidden="true">
              {revisionTrends.length ? <TrendingUp size={15} /> : <History size={15} />}
            </span>
            <span className="disclosure-title">
              <strong>Evolución de la evaluación</strong>
              <small>
                {entry.changes.length} {entry.changes.length === 1 ? 'revisión registrada' : 'revisiones registradas'}
              </small>
            </span>
            <ChevronDown size={16} className="disclosure-chevron" aria-hidden="true" />
          </summary>
          <div className="disclosure-body">
            {revisionTrends.length > 0 && (
              <div className="initiative-trend-list">
                {revisionTrends.slice(0, 2).map(series => (
                  <RevisionTrendChart key={`${series.label}::${series.unit}`} series={series} />
                ))}
              </div>
            )}
            <ol className="revision-cards">
              {entry.changes.slice().reverse().map((change, idx) => {
                const changePerson = resolveInitiativePerson(state, change.actor);
                return (
                  <li key={`${change.date}-${idx}`} className="revision-card">
                    <div className="revision-card-head">
                      <time dateTime={change.date}>{formatCalendarDateShort(change.date)}</time>
                      {changePerson && onOpenProfile ? (
                        <button
                          type="button"
                          className="revision-actor-link"
                          onClick={() => onOpenProfile(changePerson.id)}
                        >
                          {changePerson.name}
                        </button>
                      ) : (
                        <span className="revision-actor-static">{change.actor.name}</span>
                      )}
                    </div>
                    <strong>{change.title}</strong>
                    <p>{change.summary}</p>
                    {change.facts.length > 0 && (
                      <div className="revision-facts-chips">
                        {change.facts.map(fact => {
                          const fmt = formatMagnitude(fact.value, fact.unit);
                          return (
                            <span key={fact.label} title={fmt.exact}>
                              {fact.label}: <strong>{fmt.unitLabel ? `${fmt.main} ${fmt.unitLabel}` : fmt.main}</strong>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </details>
      )}
    </article>
  );
}
