import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Coins,
  LayoutGrid,
  MessageCircle,
  Shield,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { formatCalendarDateLong } from '../game/calendar';
import type { MinistryId } from '../game/ministries';
import {
  availableNationSubjects,
  parseNationStateFocus,
  type NationStateSubjectId,
  type NationSubjectIcon,
} from '../game/nationState';
import type { ThematicLayerId } from '../game/thematicLayers';
import type { CivicIssue, GameState, NewsReference } from '../game/types';
import type { BusinessNavigation } from './EnterprisePanels';
import { NationFlag } from './NationFlag';
import { useDraggableWindow } from './useDraggableWindow';
import {
  NationEconomySubject,
  NationFinanceSubject,
  NationOverviewSubject,
} from './NationEconomyFinanceViews';
import {
  NationEmploymentSubject,
  NationPopulationSubject,
  NationSecurityJusticeSubject,
  NationSocietySubject,
} from './NationPeopleSocietyViews';
import './nationState.css';

const SUBJECT_ICONS: Record<NationSubjectIcon, LucideIcon> = {
  overview: LayoutGrid,
  economy: TrendingUp,
  finance: Coins,
  employment: Briefcase,
  population: Users,
  society: MessageCircle,
  security: Shield,
};

interface NationStateWindowProps {
  state: GameState;
  focusId?: string;
  onClose: () => void;
  onMeet: (contactId: string) => void;
  onOpenRegion?: (regionId: string) => void;
  onOpenMinistry?: (ministryId: MinistryId) => void;
  onReference?: (reference: NewsReference) => void;
  onOpenPublicWorks?: () => void;
  onOpenPublicOpinion?: (issueId?: CivicIssue) => void;
  onOpenThematicLayer?: (layerId: ThematicLayerId) => void;
  businessNavigation?: BusinessNavigation;
}

export function NationStateWindow({
  state,
  focusId,
  onClose,
  onMeet,
  onOpenRegion,
  onOpenMinistry,
  onReference,
  onOpenPublicWorks,
  onOpenPublicOpinion,
  onOpenThematicLayer,
  businessNavigation,
}: NationStateWindowProps) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const contentRef = useRef<HTMLDivElement>(null);

  const subjects = useMemo(() => availableNationSubjects(state), [state]);
  const subjectIdsKey = subjects.map(s => s.id).join(',');
  const parsedFocus = useMemo(() => parseNationStateFocus(focusId), [focusId]);

  const [activeSubject, setActiveSubject] = useState<NationStateSubjectId>(() => {
    return subjects.some(s => s.id === parsedFocus.subject) ? parsedFocus.subject : 'general';
  });
  const [subViewHint, setSubViewHint] = useState<string | undefined>(parsedFocus.subView);
  const lastFocusIdRef = useRef<string | undefined>(focusId);

  useEffect(() => {
    if (lastFocusIdRef.current === focusId) return;
    lastFocusIdRef.current = focusId;
    const nextSubject = subjects.some(s => s.id === parsedFocus.subject) ? parsedFocus.subject : 'general';
    setActiveSubject(nextSubject);
    setSubViewHint(parsedFocus.subView);
  }, [focusId, parsedFocus.subject, parsedFocus.subView, subjectIdsKey]);

  useEffect(() => {
    if (!subjects.some(s => s.id === activeSubject)) {
      setActiveSubject('general');
    }
  }, [activeSubject, subjectIdsKey]);

  useEffect(() => {
    if (!subViewHint || !contentRef.current) return;
    const container = contentRef.current;
    const frame = window.requestAnimationFrame(() => {
      const target = container.querySelector<HTMLElement>(`[data-nation-subfocus="${subViewHint}"]`);
      target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeSubject, subViewHint]);

  const handleSelectSubject = (subject: NationStateSubjectId, subView?: string) => {
    setActiveSubject(subject);
    setSubViewHint(subView);
    if (contentRef.current && !subView) contentRef.current.scrollTop = 0;
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const nation = state.nations[state.playerNationId];
  const currentSubjectMeta = subjects.find(s => s.id === activeSubject) ?? subjects[0];

  return (
    <section
      ref={windowRef}
      role="dialog"
      aria-label="Estado de la nación"
      data-map-ui="true"
      data-testid="nation-state-window"
      onPointerDown={event => event.stopPropagation()}
      onWheel={event => event.stopPropagation()}
      className="ns-window"
    >
      <header className="ns-header" {...dragHandle}>
        {nation && <NationFlag nation={nation} size="lg" />}
        <div className="ns-title-group">
          <h1>Estado de la nación</h1>
          <div className="ns-subtitle">
            {nation?.name ?? state.playerNationId} · {formatCalendarDateLong(state.currentDate)}
          </div>
        </div>
        <button
          type="button"
          className="ns-close"
          aria-label="Cerrar Estado de la nación"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <nav className="ns-tabs" role="tablist" aria-label="Materias de Estado de la nación">
        {subjects.map(subject => {
          const Icon = SUBJECT_ICONS[subject.icon];
          const selected = activeSubject === subject.id;
          return (
            <button
              key={subject.id}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={`nation-tab-${subject.id}`}
              className="ns-tab"
              onClick={() => handleSelectSubject(subject.id)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{subject.tabLabel}</span>
            </button>
          );
        })}
      </nav>

      <div ref={contentRef} className="ns-content atlas-scroll" role="tabpanel">
        {activeSubject === 'general' && (
          <NationOverviewSubject
            state={state}
            onSelectSubject={handleSelectSubject}
            onOpenRegion={onOpenRegion}
            onOpenMinistry={onOpenMinistry}
            onOpenPublicWorks={onOpenPublicWorks}
            onOpenPublicOpinion={onOpenPublicOpinion}
            businessNavigation={businessNavigation}
          />
        )}
        {activeSubject === 'economia' && (
          <NationEconomySubject
            key={subViewHint ?? 'resumen'}
            state={state}
            initialSubView={subViewHint}
            onSelectSubject={handleSelectSubject}
            onOpenRegion={onOpenRegion}
            onOpenMinistry={onOpenMinistry}
            onOpenPublicWorks={onOpenPublicWorks}
            businessNavigation={businessNavigation}
          />
        )}
        {activeSubject === 'finanzas' && (
          <NationFinanceSubject
            state={state}
            onSelectSubject={handleSelectSubject}
            onOpenRegion={onOpenRegion}
            onOpenMinistry={onOpenMinistry}
            onOpenPublicWorks={onOpenPublicWorks}
            businessNavigation={businessNavigation}
          />
        )}
        {activeSubject === 'empleo' && (
          <NationEmploymentSubject
            state={state}
            onMeet={onMeet}
            onOpenRegion={onOpenRegion}
            onOpenMinistry={onOpenMinistry}
            onOpenThematicLayer={onOpenThematicLayer}
          />
        )}
        {activeSubject === 'poblacion' && (
          <NationPopulationSubject
            state={state}
            subFocus={subViewHint}
            onMeet={onMeet}
            onOpenRegion={onOpenRegion}
            onOpenMinistry={onOpenMinistry}
            onReference={onReference}
            onOpenThematicLayer={onOpenThematicLayer}
          />
        )}
        {activeSubject === 'sociedad' && (
          <NationSocietySubject
            state={state}
            focusItemId={parsedFocus.subject === 'sociedad' ? parsedFocus.itemId : undefined}
            onMeet={onMeet}
            onOpenRegion={onOpenRegion}
            onOpenMinistry={onOpenMinistry}
            onOpenPublicOpinion={onOpenPublicOpinion}
            onOpenThematicLayer={onOpenThematicLayer}
          />
        )}
        {activeSubject === 'seguridad' && (
          <NationSecurityJusticeSubject
            state={state}
            onMeet={onMeet}
            onOpenRegion={onOpenRegion}
            onOpenMinistry={onOpenMinistry}
            onReference={onReference}
            onOpenThematicLayer={onOpenThematicLayer}
          />
        )}
      </div>

      <footer className="ns-footer">
        <span>{currentSubjectMeta.label} · {currentSubjectMeta.summary}</span>
        <span>MANDATE</span>
      </footer>
    </section>
  );
}
