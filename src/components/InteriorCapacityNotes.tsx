import { ministryPlans } from '../game/finance/spending';
import { CAMERA_UPKEEP, POLICE_PAY, officerTarget, trainingCapacity } from '../game/interior/budget';
import { interiorProfile } from '../game/interior/profile';
import { currentValue } from '../game/policies';
import type { GameState } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';

export function InteriorCapacityNotes({ state, lawId, proposed }: { state: GameState; lawId: string; proposed?: number }) {
  const i = state.interior;
  const profile = interiorProfile(state.playerNationId);
  if (!i || !profile || !['plantilla-policia', 'camaras-publicas'].includes(lawId)) return null;
  const plan = ministryPlans(state).interior.interior;
  if (!plan) return null;
  if (lawId === 'plantilla-policia') {
    const target = officerTarget(state);
    const raw = proposed === undefined ? target : officerTarget(state, proposed);
    const forward = i.staffing.capacity || trainingCapacity(state, i.delivered.publica ?? 1);
    return <dl className="construction-objective-totals interior-capacity">
      <ConstructionMetric label="Agentes en servicio" explanation="Plantilla activa actual, tras incorporaciones de academia y bajas naturales.">{quantity(i.officers)}</ConstructionMetric>
      <ConstructionMetric label="Plazas por cubrir" explanation={'Diferencia hasta el objetivo legal vigente. Actualmente hay ' + quantity(i.training.reduce((n, row) => n + row.people, 0)) + ' aspirantes en formación.'}>{quantity(Math.max(0, target - i.officers))}</ConstructionMetric>
      <ConstructionMetric label="Nómina anual estimada" explanation="Coste salarial anual de los agentes actualmente en servicio a los salarios vigentes.">{money(plan.requirements[POLICE_PAY] * 12)}</ConstructionMetric>
      <ConstructionMetric label="Variación salarial a plantilla completa" explanation="Diferencia de coste anual cuando se alcance el objetivo propuesto. Se aplica gradualmente conforme entran nuevos agentes o se producen bajas.">
        {raw > target ? '+' : ''}{money((raw - target) * plan.officerPay * 12)}
      </ConstructionMetric>
      <ConstructionMetric label="Capacidad de formación" explanation={'Plazas mensuales disponibles según candidatos cualificados, equipamiento, financiación y gestión. La academia dura ' + profile.trainingMonths + ' meses.'}>{quantity(forward)} plazas/mes</ConstructionMetric>
      <ConstructionMetric label="Variación mensual observada" explanation="Nuevos agentes incorporados menos bajas del último mes completo. Puede cambiar con el presupuesto y el objetivo.">
        {i.monthly.length ? quantity(i.staffing.entry - i.staffing.exit) + ' agentes/mes' : 'Disponible tras el primer mes'}
      </ConstructionMetric>
    </dl>;
  }
  const target = currentValue(state.civic, 'camaras-publicas');
  const raw = proposed ?? target;
  return <dl className="construction-objective-totals interior-capacity">
    <ConstructionMetric label="Cámaras instaladas" explanation="Cámaras iniciales más nuevas unidades pagadas e instaladas.">{quantity(i.cameras)}</ConstructionMetric>
    <ConstructionMetric label="Pendientes de instalar" explanation="Diferencia entre las cámaras instaladas y el objetivo legal vigente.">{quantity(Math.max(0, target - i.cameras))}</ConstructionMetric>
    <ConstructionMetric label="Inversión pendiente estimada" explanation="Coste estimado de las unidades restantes hasta el objetivo propuesto, incluidas las pendientes de pago.">{money(Math.max(0, raw - i.cameras) * plan.cameraPrice)}</ConstructionMetric>
    <ConstructionMetric label="Mantenimiento anual" explanation="Coste anual de conservación de las cámaras instaladas a precios actuales.">{money(plan.requirements[CAMERA_UPKEEP] * 12)}</ConstructionMetric>
    <ConstructionMetric label="Ritmo de instalación" explanation="Máximo mensual de nuevas cámaras según presupuesto, equipamiento, tecnología y gestión.">{quantity(plan.installCapacity)} / mes</ConstructionMetric>
    <ConstructionMetric label="Operatividad técnica" explanation="Aprovechamiento real de las cámaras respecto a su funcionamiento habitual: depende del mantenimiento pagado, Ciberseguridad y las garantías constitucionales de privacidad.">{quantity(Math.round(i.cameraReady * 1000) / 10)} %</ConstructionMetric>
  </dl>;
}
