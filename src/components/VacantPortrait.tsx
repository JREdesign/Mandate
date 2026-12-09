import { Plus, UserRound } from 'lucide-react';

export function VacantPortrait({ className, label, onSelect }: {
  className: string;
  label: string;
  onSelect: () => void;
}) {
  return <button type="button" className={'vacant-portrait ' + className} aria-label={label} onClick={onSelect}>
    <UserRound className="vacant-portrait-person" size={26} aria-hidden="true" />
    <span className="vacant-portrait-plus"><Plus size={12} strokeWidth={2.5} aria-hidden="true" /></span>
  </button>;
}
