import { useMemo } from 'react';
import type { Nation } from '../game/types';
import { NationFlag } from './NationFlag';
import { SearchChoice, type SearchOption } from './SearchChoice';

const NO_EXTRA_OPTIONS: readonly SearchOption[] = [];

export function CountryChoice({ countries, value, onChange, label = 'País de destino', extra = NO_EXTRA_OPTIONS }: {
  countries: readonly Nation[]; value: string; onChange: (id: string) => void; label?: string; extra?: readonly SearchOption[];
}) {
  const options = useMemo(() => [...extra, ...countries.map(nation => ({
    id: nation.id, label: nation.name, group: extra.some(option => option.group) ? 'Países' : undefined,
    icon: <NationFlag nation={nation} size="xs" showInfo={false} />,
  }))], [countries, extra]);
  return <SearchChoice label={label} options={options} value={value} onChange={onChange}
    placeholder="Buscar por nombre" empty="No hay destinos que coincidan con ese nombre." />;
}
