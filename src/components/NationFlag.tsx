import React, { useMemo, useState } from 'react';
import { CustomNationFlag, DiplomaticBloc, GeopoliticalRegion, Nation } from '../game/types';
import {
  buildGenericRegionalFlagSvg,
  getOfficialFlagUrl,
  svgToDataUrl,
} from '../game/flags';
import { Explain } from './Explain';

export type FlagSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface NationFlagProps {
  nation: Pick<Nation, 'id' | 'name' | 'color'> & Partial<Pick<Nation, 'capital' | 'ideology' | 'population'>> & {
    region?: GeopoliticalRegion;
    bloc?: DiplomaticBloc;
  };
  customFlag?: CustomNationFlag | null;
  /** Override raw SVG markup directly (e.g. for previewing a generated proposal) */
  overrideSvg?: string | null;
  size?: FlagSize;
  className?: string;
  showInfo?: boolean;
  focusable?: boolean;
}

const SIZE_CLASSES: Record<FlagSize, string> = {
  xs: 'h-3.5 w-5 rounded-[2px]',
  sm: 'h-4 w-6 rounded-[2px]',
  md: 'h-5 w-[30px] rounded-[2px]',
  lg: 'h-8 w-12 rounded-[3px]',
  xl: 'h-[112px] w-[168px] rounded-[4px]',
};

/**
 * Lightweight vector SVG flag badge.
 * Priority:
 * 1. overrideSvg (live Gemini proposal preview)
 * 2. customFlag.svg (adopted historical / union / regime flag)
 * 3. Official 4:3 SVG vector flag from /public/flags/{iso2}.svg
 * 4. Deterministic generic regional heraldic SVG fallback
 */
export const NationFlag: React.FC<NationFlagProps> = ({
  nation,
  customFlag,
  overrideSvg,
  size = 'sm',
  className = '',
  showInfo = true,
  focusable = false,
}) => {
  const [failedOfficialUrl, setFailedOfficialUrl] = useState<string | null>(null);

  const officialUrl = getOfficialFlagUrl(nation.id);

  const customDataUrl = useMemo(() => {
    const raw = overrideSvg || customFlag?.svg;
    return raw ? svgToDataUrl(raw) : null;
  }, [overrideSvg, customFlag?.svg]);

  const genericDataUrl = useMemo(() => {
    return svgToDataUrl(buildGenericRegionalFlagSvg(nation));
  }, [nation.id, nation.color, nation.region, nation.bloc]);

  const src =
    customDataUrl ??
    (officialUrl && failedOfficialUrl !== officialUrl ? officialUrl : genericDataUrl);

  const isCustom = Boolean(customDataUrl);
  const hasInfo = showInfo && (nation.capital || nation.region || nation.bloc || nation.ideology);

  const flag = (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border bg-mandate-panel shadow-xs ${
        isCustom ? 'border-mandate-accent/75' : 'border-white/18'
      } ${SIZE_CLASSES[size]} ${className}`}
      title={hasInfo ? undefined : customFlag ? `${customFlag.title} (${nation.name})` : `Bandera de ${nation.name}`}
    >
      <img
        src={src}
        alt={`Bandera de ${nation.name}`}
        loading="lazy"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => {
          if (officialUrl && src === officialUrl) {
            setFailedOfficialUrl(officialUrl);
          }
        }}
        className="h-full w-full object-cover"
      />
      {size === 'xl' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/12"
        />
      )}
    </span>
  );
  return hasInfo ? <Explain title={nation.name} compact focusable={focusable} content={<>
    {nation.capital && <span className="tooltip-copy">Capital · {nation.capital}</span>}
    {nation.ideology && <span className="tooltip-copy">{nation.ideology}</span>}
    {(nation.region || nation.bloc) && <span className="tooltip-copy">{[nation.region, nation.bloc].filter(Boolean).join(' · ')}</span>}
    {nation.population !== undefined && <span className="tooltip-copy">Población · {nation.population.toLocaleString('es-ES')} M</span>}
  </>}>{flag}</Explain> : flag;
};
