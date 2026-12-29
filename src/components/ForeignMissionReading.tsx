import { formatCalendarDateLong, formatCalendarDateShort } from '../game/calendar';
import { missionReadingPlan, missionTradeBonus } from '../game/diplomacy/planning';
import { foreignMissions } from '../game/diplomacy/service';
import type { ForeignMission, ForeignMissionKind } from '../game/diplomacy/types';
import { CONTINENTS } from '../game/geography';
import { knownPersonalityStats } from '../game/personality';
import type { GameState, NewsReference } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { NationReference } from './NationReference';

const missionStatus = { completada: 'Completada', interrumpida: 'Interrumpida', cancelada: 'Cancelada' };
const outcomes: Record<ForeignMissionKind, string> = {
  acercamiento: 'Mantuvo contactos con el Gobierno de destino.',
  distension: 'Mantuvo abiertos los contactos sobre las diferencias entre ambos gobiernos.',
  exportacion: 'Reforzó la posición de las empresas nacionales en rutas de exportación que ya se utilizan.',
  suministro: 'Apoyó las rutas de suministro y la preparación de posibles acuerdos.',
  inversion: 'Reforzó la búsqueda de proyectos viables con empresas extranjeras.',
  preparacion: 'Preparó el terreno para solicitar citas y presentar ofertas.',
  seguimiento: 'Reforzó el seguimiento de acuerdos y la preparación de una posible revisión.',
  presion: 'Trasladó la preocupación del Gobierno por la restricción o el incumplimiento.',
};

export function MissionDestination({ state, target, onReference }: {
  state: GameState; target: ForeignMission['target']; onReference?: (reference: NewsReference) => void;
}) {
  if ('neighbors' in target) return 'Países vecinos';
  if ('country' in target) {
    const nation = state.nations[target.country];
    return nation ? <NationReference nation={nation} size="xs" onReference={onReference} /> : 'País de destino';
  }
  return CONTINENTS.find(continent => continent.id === target.continent)?.name ?? 'Países del destino';
}

export function MissionOutlook({ plan, maxMonths }: { plan: ReturnType<typeof missionReadingPlan>; maxMonths: number }) {
  return <div className="foreign-mission-outlook">
    <p>{plan.destinations === 1 ? plan.matched ? 'Hay condiciones para trabajar con este país.' : 'En este país aún no se dan las condiciones para avanzar.'
      : `El trabajo se reparte entre ${plan.destinations} países. Ahora hay condiciones para intervenir en ${plan.matched}.`}</p>
    <p className="civic-muted">El avance depende de la preparación de la persona, el apoyo del ministerio y lo que permita la situación de cada destino.</p>
    {plan.remaining !== undefined && <p><Explain title="Previsión de tiempo restante"
      content="Calcula los meses de trabajo que faltan con el ritmo previsto hoy. La financiación, la competencia profesional y los destinos con margen de actuación pueden cambiar durante la misión.">
      {plan.remaining <= maxMonths ? `Al ritmo actual quedarían unos ${plan.remaining} ${plan.remaining === 1 ? 'mes' : 'meses'}.`
        : `Con los medios actuales, el trabajo duraría más de los ${maxMonths} meses que quedan antes de revisar su cierre.`}
    </Explain></p>}
    {(plan.missions < .85 || plan.payroll < .85 || plan.staff < 1 || plan.concurrent > 3) && <p>
      {plan.missions < .85 && 'La dotación para misiones es limitada. '}
      {plan.payroll < .85 && 'Hay pagos de nómina sin cubrir. '}
      {plan.staff < 1 && 'Falta personal cualificado para apoyar los encargos. '}
      {plan.concurrent > 3 && 'Los encargos simultáneos comparten los medios de apoyo.'}
    </p>}
  </div>;
}

export function MissionReading({ state, mission, compact = false, showPerson = true, onReference }: {
  state: GameState; mission: ForeignMission; compact?: boolean; showPerson?: boolean;
  onReference?: (reference: NewsReference) => void;
}) {
  const { label, detail } = foreignMissions[mission.kind];
  const person = state.civic.contacts.find(row => row.id === mission.personId);
  const current = state.exterior?.missions.filter(row => !row.closed).length ?? 0;
  const plan = !mission.closed && !compact ? missionReadingPlan(state, mission.kind, mission.target, current, mission.months,
    person ? knownPersonalityStats(state, person).competence : null, mission.progress) : undefined;
  const bonus = !mission.closed && 'country' in mission.target ? missionTradeBonus(state, mission.target.country, mission.kind) : undefined;
  const points = `${mission.impact > 0 ? '+' : ''}${quantity(mission.impact, 2)}`;
  return <div className="foreign-mission-reading">
    <strong>{label} · <MissionDestination state={state} target={mission.target} onReference={onReference} /></strong>
    {(mission.closed || showPerson) && <p>{showPerson && person && `${person.name} · `}{mission.closed
      ? `${missionStatus[mission.closed.reason]} el ${formatCalendarDateShort(mission.closed.date)}` : 'En curso'}</p>}
    <div className="foreign-mission-progress">
      <Explain title="Avance del encargo" content={`Se asignó el ${formatCalendarDateLong(mission.assignedOn)} con una previsión inicial de ${mission.months} meses. ${detail}`}>
        <span>{quantity(mission.progress * 100, 0)} % del encargo</span>
      </Explain>
      <Explain title="Resultado acumulado en la relación" content="Suma los puntos que esta misión ha añadido o restado desde que se asignó. Si el encargo incluye varios países, suma los cambios de todos ellos.">
        <strong>{points} puntos de relación</strong>
      </Explain>
    </div>
    {!compact && <>
      <p>Asignada el {formatCalendarDateLong(mission.assignedOn)}. {mission.effortMonths > 0
        ? `Ha pasado por ${mission.effortMonths} ${mission.effortMonths === 1 ? 'revisión mensual' : 'revisiones mensuales'}.`
        : 'Aún no se ha revisado su primer mes.'}</p>
      {(mission.assistedMonths ?? 0) > 0 && <p><Explain title="Meses con actividad acreditada"
        content="Meses en los que el informe de la misión registra trabajo efectivo en al menos uno de sus destinos.">
        Meses con actividad acreditada · {mission.assistedMonths}
      </Explain></p>}
      {mission.lastWork && <p>En el balance del {formatCalendarDateShort(mission.lastWork.date)}, {mission.lastWork.reached
        ? `la misión pudo trabajar en ${mission.lastWork.reached} de los ${mission.lastWork.total} destinos. ${outcomes[mission.kind]}`
        : 'la misión no pudo desarrollar trabajo con las condiciones y los medios de ese mes.'}</p>}
      {!!bonus && <Explain title="Efecto comercial vigente"
        content="Ponderación de las rutas en el cálculo comercial, acumulada entre los encargos del mismo tipo. Las ventas, compras y entregas dependen también de la oferta, la demanda y las restricciones.">
        <span>El trabajo diplomático aumenta un {quantity(bonus * 100, 0)} % la ponderación de las rutas atendidas.</span>
      </Explain>}
      {plan && <MissionOutlook plan={plan} maxMonths={Math.max(1, mission.months * 2 - mission.effortMonths)} />}
    </>}
  </div>;
}
