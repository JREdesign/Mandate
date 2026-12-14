import { ArrowDown, ArrowDownUp, ArrowUp, Minus, type LucideIcon } from 'lucide-react';

const directionIcons = { up: ArrowUp, down: ArrowDown, mixed: ArrowDownUp, steady: Minus };
const directionLabels = { up: 'Ascendente', down: 'Descendente', mixed: 'Contrapuesta', steady: 'Estable' };

export interface LawConsequence {
  id: string;
  title: string;
  detail: string;
  Icon: LucideIcon;
  direction: keyof typeof directionIcons;
  tone: 'favorable' | 'unfavorable' | 'risk' | 'neutral';
}

export function LawConsequences({ items }: { items?: LawConsequence[] }) {
  return <section className="law-consequences" aria-label="Consecuencias previstas">
    <h3>Consecuencias si se aprueba</h3>
    <ul className="law-consequence-list">
      {items?.length ? items.map(({ id, title, detail, Icon, direction, tone }) => {
        const Direction = directionIcons[direction];
        return <li className="law-consequence" key={id} data-tone={tone}>
          <div className="law-consequence-title">
            <Icon size={16} aria-hidden="true" />
            <strong>{title}</strong>
            <Direction size={14} aria-hidden="true" />
            <span className="sr-only">Tendencia {directionLabels[direction].toLowerCase()}</span>
          </div>
          <p>{detail}</p>
        </li>;
      }) : <li className="law-empty law-consequences-empty">{items ? 'Sin efectos relevantes en la previsión.' : 'Sin previsión'}</li>}
    </ul>
  </section>;
}
