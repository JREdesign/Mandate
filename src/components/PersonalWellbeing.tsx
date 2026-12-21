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

function WellbeingReading({ reading, profile, outlook, hud }: { reading: Reading; profile: PersonalWellbeing;
  outlook: ReturnType<typeof wellbeingOutlook>; hud?: boolean }) {
  const { name, icon: Icon } = READINGS[reading];
  const value = profile[reading];
  const items = reading === 'health' ? [
    ['Recuperación natural', outlook.naturalRecovery], ['Envejecimiento', -outlook.ageing],
    ['Desgaste por estrés', -outlook.strain], ['Condiciones de vida', outlook.comfort],
  ] as const : [
    ['Impopularidad', outlook.publicSupport], ['Situación económica', outlook.economy],
    ['Inestabilidad y movilizaciones', outlook.conflict], ['Procedimientos judiciales propios', outlook.proceedings],
    ['Condiciones de vida', outlook.housingPressure],
  ] as const;
  const help = reading === 'health' ? <>
    <span className="tooltip-copy">Estado físico. La edad y el estrés prolongado pueden reducirlo. El tratamiento y el descanso pueden favorecer la recuperación. Al 0 % el personaje fallece.</span>
    <span className="tooltip-copy">Con las condiciones actuales, el cambio diario estimado es de {daily.format(outlook.healthChange)} puntos.</span>
  </> : <>
    <span className="tooltip-copy">Desgaste acumulado. Las derrotas y crisis aumentan la presión. Los éxitos, el descanso y la atención médica pueden aliviarla. Al 100 % puede producirse una crisis fatal.</span>
    <span className="tooltip-copy">La presión actual equivale a {personalPoints(outlook.stressTarget)} puntos de referencia, con base 25. Mueve el estrés en {daily.format(outlook.stressChange)} puntos al día en las condiciones actuales.</span>
  </>;
  return <Explain title={name} content={<>{help}{items.some(([, amount]) => amount !== 0) && <span className="modifier-rows">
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

export function PlayerTraits({ person }: { person: PoliticalContact }) {
  const profile = person.wellbeing;
  if (!profile) return null;
  const traits = [
    ['Integridad', person.integrity, `Resistencia personal a la corrupción. Valor al inicio: ${personalPoints(profile.openingIntegrity)}. Los intentos de coacción o soborno registrados tienen mayor coste de estrés con integridad alta. Tras un periodo de conducta íntegra puedes recuperar el nivel inicial.`],
    ['Ambición', person.ambition, 'Rasgo del personaje. Amplifica la satisfacción por adquisiciones y éxitos políticos, y aumenta el estrés de las derrotas.'],
    ['Codicia', profile.greed, 'Rasgo inicial del personaje. Aumenta la satisfacción material de las adquisiciones.'],
  ] as const;
  return <>{traits.map(([label, value, description]) => <div key={label}><dt>{label}</dt>
    <dd><Explain title={label} content={<span className="tooltip-copy">{description}</span>}>{personalPoints(value)}/100</Explain></dd>
  </div>)}</>;
}

export function MedicalAppointments({ state, doctor, onSchedule }: { state: GameState; doctor: PoliticalContact;
  onSchedule: (subject: PersonalActivitySubject) => void }) {
  const emergency = emergencyCareAvailable(state);
  return <section className="appointment-form medical-appointments" aria-label="Atención del médico personal">
    <h3><Stethoscope size={16} aria-hidden="true" /> Médico personal</h3>
    <p>{emergency ? 'Puedes agendar atención urgente tras la crisis reciente.' : 'Reserva tiempo en la agenda para recibir atención privada.'}</p>
    <div className="agenda-options">{(Object.keys(MEDICAL_ACTIVITIES) as MedicalActivity[]).map(kind =>
      <button key={kind} type="button" className="civic-action" disabled={!canUsePersonalTime(state)}
        onClick={() => onSchedule({ kind, doctorId: doctor.id })}>{MEDICAL_ACTIVITIES[kind].title}</button>)}</div>
  </section>;
}
