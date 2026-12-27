import { Brain, HeartPulse, Stethoscope } from 'lucide-react';
import { playerCharacter } from '../game/characters';
import type { GameState, PoliticalContact } from '../game/types';
import { MEDICAL_ACTIVITIES } from '../game/wellbeing/activities';
import type { MedicalActivity, PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { canUsePersonalTime, emergencyCareAvailable, type PersonalWellbeing } from '../game/wellbeing/model';
import { wellbeingOutlook } from '../game/wellbeing/pressure';
import { Explain } from './Explain';
import './personalWellbeing.css';

const tenths = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const daily = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3, signDisplay: 'exceptZero' });
export const personalPoints = (value: number) => tenths.format(value);
export const personalPercent = (value: number) => `${value > 0 && value < .05 ? '<0,1' : value < 100 && value >= 99.95 ? '99,9' : personalPoints(value)} %`;

const READINGS = {
  health: { name: 'Salud', icon: HeartPulse },
  stress: { name: 'Estrés', icon: Brain },
} as const;
type Reading = keyof typeof READINGS;

function dailyOutlook(change: number) {
  const amount = Math.abs(change);
  return amount < .0005 ? 'Con las condiciones actuales, apenas variaría de un día para otro.'
    : `Si se mantienen las condiciones actuales, puede ${change > 0 ? 'subir' : 'bajar'} ${amount.toLocaleString('es-ES', { maximumFractionDigits: 3 })} puntos al día.`;
}

function WellbeingReading({ reading, profile, outlook, hud }: { reading: Reading; profile: PersonalWellbeing;
  outlook: ReturnType<typeof wellbeingOutlook>; hud?: boolean }) {
  const { name, icon: Icon } = READINGS[reading];
  const value = profile[reading];
  const items = reading === 'health' ? [
    ['Recuperación natural', outlook.naturalRecovery], ['Envejecimiento', -outlook.ageing],
    ['Desgaste por estrés', -outlook.strain], ['Condiciones de vida', outlook.comfort],
  ] as const : [
    ['Caída del respaldo público', outlook.publicSupport], ['Situación económica', outlook.economy],
    ['Inestabilidad y movilizaciones', outlook.conflict], ['Procedimientos judiciales propios', outlook.proceedings],
    ['Condiciones de vida', outlook.housingPressure],
  ] as const;
  const help = reading === 'health' ? <>
    <span className="tooltip-copy">Tu estado físico. La edad y el estrés prolongado pueden deteriorarlo. El descanso y la atención médica pueden ayudar a recuperarte. Si la salud llega a cero, el personaje fallece.</span>
    <span className="tooltip-copy">{dailyOutlook(outlook.healthChange)}</span>
  </> : <>
    <span className="tooltip-copy">La presión del cargo se acumula con el tiempo. Los contratiempos pueden agravarla, y el descanso y la atención médica pueden aliviarla. Al llegar al 100 % puede producirse una crisis grave.</span>
    <span className="tooltip-copy">{dailyOutlook(outlook.stressChange)}</span>
  </>;
  return <Explain title={name} content={<>{help}{items.some(([, amount]) => amount !== 0) && <span className="modifier-rows">
    <span className="tooltip-subtitle">{reading === 'health' ? 'Cambios estimados en puntos al día' : 'Factores que influyen en la presión, en puntos'}</span>
    {items.filter(([, amount]) => amount !== 0).map(([label, amount]) => <span className="modifier-row" key={label}>
      <span>{label}</span><b>{daily.format(amount)}</b>
    </span>)}
  </span>}</>}>
    {hud ? <span className="wellbeing-meter" data-reading={reading}>
      <Icon size={12} aria-hidden="true" /><span>{name}</span>
      <strong data-testid={`player-${reading}-value`}>{personalPercent(value)}</strong>
      <span className="wellbeing-track" role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <span style={{ inlineSize: `${value}%` }} />
      </span>
    </span> : <span className="wellbeing-value" data-reading={reading}><Icon size={14} aria-hidden="true" />{personalPercent(value)}</span>}
  </Explain>;
}

export function WellbeingReadings({ state, hud }: { state: GameState; hud?: boolean }) {
  const player = playerCharacter(state);
  if (!player?.wellbeing) return null;
  const outlook = wellbeingOutlook(state, player, player.wellbeing);
  const readings = (['health', 'stress'] as const).map(reading => {
    const value = <WellbeingReading profile={player.wellbeing!} reading={reading} outlook={outlook} hud={hud} />;
    return hud ? <span key={reading}>{value}</span> : <div key={reading}><dt>{READINGS[reading].name}</dt><dd>{value}</dd></div>;
  });
  return hud ? <span className="wellbeing-hud" aria-label="Bienestar personal">{readings}</span> : readings;
}

export function MedicalAppointments({ state, doctor, onSchedule }: { state: GameState; doctor: PoliticalContact;
  onSchedule: (subject: PersonalActivitySubject) => void }) {
  const emergency = emergencyCareAvailable(state);
  return <section className="personality-specialty" aria-label="Atención del médico personal">
    <h4><Stethoscope size={17} aria-hidden="true" /> Atención médica</h4>
    <div>{(Object.keys(MEDICAL_ACTIVITIES) as MedicalActivity[]).map(kind =>
      <button key={kind} type="button" className="civic-action" disabled={!canUsePersonalTime(state)}
        title={emergency && kind === 'tratamiento' ? 'La crisis reciente permite solicitar tratamiento urgente.' : 'Elige una hora para consultar al médico.'}
        onClick={() => onSchedule({ kind, doctorId: doctor.id })}>{MEDICAL_ACTIVITIES[kind].title}</button>)}</div>
  </section>;
}
