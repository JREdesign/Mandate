import type { CSSProperties } from 'react';
import { Explain } from './Explain';

interface AffiliationLogoProps {
  name: string;
  color: string;
  initials?: string;
  logoUrl?: string;
  kind?: string;
  description?: string;
  members?: number;
  reach?: number;
  ideology?: string;
  seats?: number;
  focusable?: boolean;
}

export function AffiliationLogo({ name, color, initials, logoUrl, kind, description, members, reach, ideology, seats, focusable = false }: AffiliationLogoProps) {
  const monogram = (initials || name.split(/\s+/).filter(word => word.length > 2).slice(0, 3).map(word => word[0]).join('') || name[0])
    .replace(/[^\p{L}\p{N}]/gu, '').slice(0, 4).toUpperCase();
  const figures = members !== undefined && reach !== undefined
    ? `${members.toLocaleString('es-ES')} M de afiliación o audiencia · Alcance ${reach}/100`
    : seats !== undefined ? `${seats} escaños` : undefined;
  return <Explain title={name} compact focusable={focusable} content={<>
    {(kind || ideology) && <span className="tooltip-copy">{kind ?? ideology}</span>}
    {description && <span className="tooltip-copy">{description}</span>}
    {figures && <span className="tooltip-copy">{figures}</span>}
  </>}>
    <span className="affiliation-logo" aria-label={name} role="img" style={{ '--affiliation-color': color } as CSSProperties}>
      {logoUrl ? <img src={logoUrl} alt="" /> : <span aria-hidden="true">{monogram}</span>}
    </span>
  </Explain>;
}
