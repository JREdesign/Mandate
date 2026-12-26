import { ArrowDown, ArrowDownUp, ArrowUp, Minus, type LucideIcon } from 'lucide-react';
import { Explain } from './Explain';

const directionIcons = { up: ArrowUp, down: ArrowDown, mixed: ArrowDownUp, steady: Minus };
const directionLabels = { up: 'Ascendente', down: 'Descendente', mixed: 'Contrapuesta', steady: 'Estable' };

export interface LawConsequence {
  id: string;
  title: string;
  detail: string;
  explanation?: string;
  Icon: LucideIcon;
  direction: keyof typeof directionIcons;
  tone: 'favorable' | 'unfavorable' | 'risk' | 'neutral';
}

export function LawConsequences({ items, title = 'Consecuencias si se aprueba' }: { items?: LawConsequence[]; title?: string }) {
  return <section className="law-consequences" aria-label={title}>
    <h3>{title}</h3>
    <ul className="law-consequence-list">
      {items?.length ? items.map(({ id, title, detail, explanation, Icon, direction, tone }) => {
        const Direction = directionIcons[direction];
        return <li className="law-consequence" key={id} data-tone={tone}>
          <div className="law-consequence-title">
            <Icon size={16} aria-hidden="true" />
            {explanation ? <Explain title={title} content={<span className="tooltip-copy">{explanation}</span>}><strong>{title}</strong></Explain>
              : <strong>{title}</strong>}
            <Direction size={14} aria-hidden="true" />
            <span className="sr-only">Tendencia {directionLabels[direction].toLowerCase()}</span>
          </div>
          <p>{detail}</p>
        </li>;
      }) : <li className="law-empty law-consequences-empty">{items ? 'La previsión no señala efectos relevantes.' : 'Todavía no hay una previsión disponible.'}</li>}
    </ul>
  </section>;
}
