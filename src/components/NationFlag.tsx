import { useMemo, useState, type ReactNode } from 'react';
import { Flag } from 'lucide-react';
import type { CustomNationFlag, MapRegionMeta, Nation } from '../game/types';
import { buildGenericRegionalFlagSvg, getNationalFlagUrl, getRegionFlagUrl, resolveNationFlag, svgToDataUrl } from '../game/flags';
import { scenarioGovernmentForm } from '../game/worldData';
import { Explain } from './Explain';

export type FlagSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface NationFlagProps {
  nation: Pick<Nation, 'id' | 'name' | 'color'> & Partial<Pick<Nation, 'capital' | 'ideology' | 'population' | 'region' | 'bloc'>>;
  customFlag?: CustomNationFlag | null;
  overrideSvg?: string | null;
  size?: FlagSize;
  className?: string;
  showInfo?: boolean;
  focusable?: boolean;
}

const SIZE_CLASSES: Record<FlagSize, string> = {
  xs: 'h-3.5 aspect-[3/2]',
  sm: 'h-4 aspect-[3/2]',
  md: 'h-5 aspect-[3/2]',
  lg: 'h-8 aspect-[3/2]',
  xl: 'h-36 w-48 max-w-full',
};

function FlagPicture({ sources, label, size, className = '', custom, fallback }: {
  sources: (string | null)[];
  label: string;
  size: FlagSize;
  className?: string;
  custom?: boolean;
  fallback?: ReactNode;
}) {
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const src = sources.find(url => url && !unavailable.includes(url));
  const fit = size === 'xl' || (custom && src === sources[0]) || src?.endsWith('/np.svg')
    ? 'object-contain' : 'object-cover';
  return <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden align-middle ${SIZE_CLASSES[size]} ${className}`}>
    {src ? <img key={src} src={src} alt={label} loading="lazy" decoding="async" draggable={false} referrerPolicy="no-referrer"
      onError={() => setUnavailable(failed => [...failed, src])} className={`h-full w-full ${fit}`} />
      : fallback}
  </span>;
}

export function NationFlag({ nation, customFlag, overrideSvg, size = 'sm', className = '', showInfo = true, focusable = false }: NationFlagProps) {
  const { id, color, region, bloc } = nation;
  const { src, custom } = useMemo(() => resolveNationFlag(id, customFlag, overrideSvg), [id, customFlag, overrideSvg]);
  const generic = useMemo(() => svgToDataUrl(buildGenericRegionalFlagSvg({ id, color, region, bloc })), [id, color, region, bloc]);
  const national = getNationalFlagUrl(id);
  const flag = <FlagPicture key={id} size={size} className={className} custom={custom}
    label={custom && customFlag?.title ? customFlag.title + ' · ' + nation.name : 'Bandera de ' + nation.name}
    sources={custom ? [src, national, generic] : [src, generic]} />;
  const framework = scenarioGovernmentForm(nation);
  const hasInfo = showInfo && (nation.capital || region || bloc || framework);
  return hasInfo ? <Explain title={nation.name} compact focusable={focusable} content={<>
    {nation.capital && <span className="tooltip-copy">Capital · {nation.capital}</span>}
    {framework && <span className="tooltip-copy">{framework}</span>}
    {(region || bloc) && <span className="tooltip-copy">{[region, bloc].filter(Boolean).join(' · ')}</span>}
    {nation.population !== undefined && <span className="tooltip-copy">Población · {nation.population.toLocaleString('es-ES')} M</span>}
  </>}>{flag}</Explain> : flag;
}

export function RegionFlag({ region, size = 'sm' }: {
  region: Pick<MapRegionMeta, 'id' | 'name' | 'nationId' | 'parentRegionId'>;
  size?: FlagSize;
}) {
  const src = getRegionFlagUrl(region);
  const missing = 'Sin bandera en la colección para ' + region.name;
  return <FlagPicture key={region.id} size={size} label={'Distintivo de ' + region.name} sources={[src]}
    fallback={<span role="img" aria-label={missing} title={missing} className="grid size-full place-items-center text-mandate-muted">
      <Flag className="h-[68%] w-[68%]" aria-hidden="true" />
    </span>} />;
}
