import { useId, type ReactNode } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CircleAlert, Lightbulb, MessageCircle, TriangleAlert } from 'lucide-react';
import { formatCalendarDateLong } from '../game/calendar';
import type { MinisterAdvice } from '../game/finance/treasuryAdvice';
import type { GameState, PoliticalContact } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { TreasuryDialog } from './TreasuryDialog';

const adviceLabel = { problem: 'Problema', risk: 'Riesgo', opportunity: 'Oportunidad' } as const;

function AdviceIcon({ item }: { item: Pick<MinisterAdvice<unknown>, 'direction' | 'tone'> }) {
  const Icon = (item.direction === 'down' && ArrowDownRight) || (item.direction === 'up' && ArrowUpRight)
    || (item.tone === 'opportunity' ? Lightbulb : item.tone === 'risk' ? TriangleAlert : CircleAlert);
  return <Icon size={22} aria-hidden="true" />;
}

export type MinisterAdviceLead = {
  title: string;
  finding: string;
  consequence?: string;
  action?: { label: string; open: () => void };
};

export function leadingMinisterAdvice<Target>(item: MinisterAdvice<Target> | undefined, follow: (target: Target) => void): MinisterAdviceLead | undefined {
  if (!item) return;
  return {
    title: item.title,
    finding: item.finding,
    consequence: item.consequence,
    action: { label: item.action.label, open: () => follow(item.action.target) },
  };
}

export function MinisterAdviceSummary({ lead, assessment, onOpen }: {
  lead?: MinisterAdviceLead; assessment?: ReactNode; onOpen: () => void;
}) {
  const titleId = useId();
  const description = lead && (lead.finding === assessment ? lead.consequence : lead.finding);

  return <section className="minister-advice-summary" aria-labelledby={titleId}>
    <header className="treasury-section-head">
      <h3 id={titleId}><MessageCircle size={18} aria-hidden="true" /> Consejo del ministro</h3>
      <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={onOpen}>Consultar Consejo rápido</button>
    </header>
    {lead ? <article>
      <h4>{lead.title}</h4>
      {description && <p className="treasury-quiet">{description}</p>}
      {lead.action && <button type="button" className="treasury-link" onClick={lead.action.open}>
        {lead.action.label} <ArrowRight size={14} aria-hidden="true" />
      </button>}
    </article> : <p className="treasury-quiet">Por ahora, el ministerio no tiene ninguna recomendación destacada.</p>}
  </section>;
}

export function MinisterAdviceWindow<Target>({ state, title, minister, office, assessment, advice, returnLabel, onAction, onClose, onProfile, suspended }: {
  state: GameState; title: string; minister?: PoliticalContact; office: string; assessment: ReactNode; advice: MinisterAdvice<Target>[];
  returnLabel: string; onAction: (target: Target) => void; onClose: () => void; onProfile: (id: string) => void;
  suspended?: boolean;
}) {
  return <TreasuryDialog title={title} icon={MessageCircle} closeLabel="Cerrar consejo" onClose={onClose} suspended={suspended} footer={<>
    <button type="button" className="treasury-action" onClick={onClose}>{returnLabel}</button>
    <time dateTime={state.currentDate}>{formatCalendarDateLong(state.currentDate)}</time>
  </>}>
      <section className="minister-advice-identity">
        {minister && <PersonalityPortraitButton className="portfolio-portrait minister-advice-portrait" person={minister} state={state} onOpen={onProfile} />}
        <div>
          {minister && <><h3>{minister.name}</h3><span>{office}</span></>}
          <p>{assessment}</p>
        </div>
      </section>
      {advice.length ? <ul className="minister-advice-list">
        {advice.map(item => <li key={item.id} data-tone={item.tone}>
          <AdviceIcon item={item} />
          <article>
            <h3>{item.title}<span>{adviceLabel[item.tone]}</span></h3>
            <p className="minister-advice-finding">{item.finding}</p>
            <p>{item.consequence}</p>
            <p>{item.recommendation}</p>
            <button type="button" className="treasury-link" onClick={() => onAction(item.action.target)}>
              {item.action.label} <ArrowRight size={14} aria-hidden="true" />
            </button>
          </article>
        </li>)}
      </ul> : <p className="treasury-quiet">Por ahora, el ministerio no tiene ninguna medida que someter a su consideración.</p>}
  </TreasuryDialog>;
}
