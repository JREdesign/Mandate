import type { CSSProperties } from 'react';
import { Ban } from 'lucide-react';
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
  prohibited?: boolean;
}

export function AffiliationLogo({ name, color, initials, logoUrl, kind, description, members, reach, ideology, seats, focusable = false, prohibited = false }: AffiliationLogoProps) {
  const monogram = (initials || name.split(/\s+/).filter(word => word.length > 2).slice(0, 3).map(word => word[0]).join('') || name[0])
    .replace(/[^\p{L}\p{N}]/gu, '').slice(0, 4).toUpperCase();
  const figures = members !== undefined && reach !== undefined
    ? `${members.toLocaleString('es-ES')} M de afiliación o audiencia · Alcance ${reach}/100`
    : seats !== undefined ? `${seats} ${seats === 1 ? 'escaño' : 'escaños'}` : undefined;
  return <Explain title={name} compact focusable={focusable} content={<>
    {prohibited && <span className="tooltip-copy opinion-bad">Partido prohibido por la Constitución vigente. La afiliación y el historial se conservan.</span>}
    {(kind || ideology) && <span className="tooltip-copy">{kind ?? ideology}</span>}
    {description && <span className="tooltip-copy">{description}</span>}
    {figures && <span className="tooltip-copy">{figures}</span>}
  </>}>
    <span className="affiliation-logo" aria-label={prohibited ? `${name} · Partido prohibido` : name} role="img" style={{ '--affiliation-color': color } as CSSProperties}>
      {logoUrl ? <img src={logoUrl} alt="" /> : <span aria-hidden="true">{monogram}</span>}
      {prohibited && <Ban className="affiliation-prohibition" aria-hidden="true" />}
    </span>
  </Explain>;
}
