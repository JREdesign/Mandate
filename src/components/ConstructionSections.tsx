import type { CSSProperties, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import './constructionPresentation.css';
import './transportPortfolio.css';

export function ConstructionSections({ strategic, aggregate, followUp }: {
  strategic?: ReactNode; aggregate?: ReactNode; followUp?: ReactNode;
}) {
  return <>
    {strategic && <section className="transport-section">
      <h3>Infraestructuras estratégicas localizadas</h3>
      {strategic}
    </section>}
    {aggregate && <section className="transport-section">
      <h3>Dotaciones agregadas</h3>
      {aggregate}
    </section>}
    {followUp && <section className="transport-section">
      <h3>Seguimiento de actuaciones y obras</h3>
      {followUp}
    </section>}
  </>;
}

export function StrategicWorkChoices({ choices }: {
  choices: readonly { label: string; Icon: LucideIcon; stock: ReactNode; onOpen: () => void }[];
}) {
  if (!choices.length) return null;
  const rows = Math.ceil(choices.length / 5);
  const columns = Math.ceil(choices.length / rows);
  return <ul className="construction-strategic-choices" style={{ '--strategic-work-columns': columns } as CSSProperties}>
    {choices.map(({ label, Icon, stock, onOpen }) => <li key={label}>
      <button type="button" aria-haspopup="dialog" onClick={onOpen}>
        <Icon size={20} aria-hidden="true" /><span>{label}</span>
      </button>
      <span className="construction-strategic-stock">{stock}</span>
    </li>)}
  </ul>;
}
