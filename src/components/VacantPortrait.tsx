import { Plus, UserRound } from 'lucide-react';

export function VacantPortrait({ className, label, onSelect }: {
  className: string;
  label: string;
  onSelect?: () => void;
}) {
  return <button type="button" className={'vacant-portrait ' + className} aria-label={onSelect ? label : 'Cargo vacante'} disabled={!onSelect} onClick={onSelect}>
    <UserRound className="vacant-portrait-person" size={26} aria-hidden="true" />
    {onSelect && <span className="vacant-portrait-plus"><Plus size={12} strokeWidth={2.5} aria-hidden="true" /></span>}
  </button>;
}
