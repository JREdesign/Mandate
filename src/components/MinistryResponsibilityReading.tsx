import { ministryResponsibility } from '../game/ministryResponsibilities';
import { knownPersonalityStats } from '../game/personality';
import type { GameState } from '../game/types';
import { Explain } from './Explain';

export function MinistryResponsibilityReading({ state, postId }: { state: GameState; postId: string }) {
  const reading = ministryResponsibility(state, postId);
  if (!reading) return null;
  const stats = reading.person && knownPersonalityStats(state, reading.person);
  const available = reading.status === 'en-servicio';
  return <span className="ministry-responsibility">
    <span>{reading.description}</span>
    {!available && reading.factor !== undefined && <span>El equipo mantiene el servicio con una capacidad reducida.</span>}
    {reading.scope && reading.factor !== undefined && (available && stats?.competence != null || !available) &&
      <Explain title={reading.scope} content="Compara la contribución de esta dirección con una coordinación de referencia. Se aplica únicamente a su ámbito de trabajo.">
        Coordinación al {Math.round(reading.factor * 100)} % de la referencia
      </Explain>}
  </span>;
}
