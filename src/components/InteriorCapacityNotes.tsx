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
      <ConstructionMetric label="Agentes en servicio" explanation="Número de agentes que están en servicio, teniendo en cuenta las últimas incorporaciones y bajas.">{quantity(i.officers)}</ConstructionMetric>
      <ConstructionMetric label="Plazas por cubrir" explanation={'Número de agentes que faltan para alcanzar el objetivo fijado por ley. Actualmente hay ' + quantity(i.training.reduce((n, row) => n + row.people, 0)) + ' aspirantes en formación.'}>{quantity(Math.max(0, target - i.officers))}</ConstructionMetric>
      <ConstructionMetric label="Nómina anual estimada" explanation="Lo que costaría pagar durante un año a todos los agentes en servicio con los sueldos actuales.">{money(plan.requirements[POLICE_PAY] * 12)}</ConstructionMetric>
      <ConstructionMetric label="Cambio del coste salarial al alcanzar el objetivo" explanation="Cuánto cambiaría el gasto salarial de un año si se alcanzara el objetivo propuesto. El cambio será gradual, a medida que se incorporen o causen baja los agentes.">
        {raw > target ? '+' : ''}{money((raw - target) * plan.officerPay * 12)}
      </ConstructionMetric>
      <ConstructionMetric label="Capacidad de formación" explanation={'Número de aspirantes que pueden comenzar su formación cada mes, según los candidatos cualificados, el equipamiento, los fondos y la gestión. La academia dura ' + profile.trainingMonths + ' meses.'}>{quantity(forward)} plazas/mes</ConstructionMetric>
      <ConstructionMetric label="Variación mensual observada" explanation="Cambio en el número de agentes del último mes completo: incorporaciones menos bajas. El ritmo puede variar con el presupuesto y el objetivo legal.">
        {i.monthly.length ? quantity(i.staffing.entry - i.staffing.exit) + ' agentes/mes' : 'Disponible tras el primer mes'}
      </ConstructionMetric>
    </dl>;
  }
  const target = currentValue(state.civic, 'camaras-publicas');
  const raw = proposed ?? target;
  return <dl className="construction-objective-totals interior-capacity">
    <ConstructionMetric label="Cámaras instaladas" explanation="Número de cámaras que hay instaladas, incluidas las nuevas que ya se han pagado y colocado.">{quantity(i.cameras)}</ConstructionMetric>
    <ConstructionMetric label="Pendientes de instalar" explanation="Número de cámaras que aún faltan para alcanzar el objetivo fijado por ley.">{quantity(Math.max(0, target - i.cameras))}</ConstructionMetric>
    <ConstructionMetric label="Inversión pendiente estimada" explanation="Cuánto se estima que costará instalar las cámaras que faltan para alcanzar el objetivo propuesto, incluidas las pendientes de pago.">{money(Math.max(0, raw - i.cameras) * plan.cameraPrice)}</ConstructionMetric>
    <ConstructionMetric label="Mantenimiento anual" explanation="Coste anual de conservación de las cámaras instaladas a precios actuales.">{money(plan.requirements[CAMERA_UPKEEP] * 12)}</ConstructionMetric>
    <ConstructionMetric label="Ritmo de instalación" explanation="Número máximo de cámaras que pueden instalarse en un mes según el presupuesto, el equipamiento, la tecnología y la capacidad de gestión.">{quantity(plan.installCapacity)} / mes</ConstructionMetric>
    <ConstructionMetric label="Funcionamiento de las cámaras" explanation="Porcentaje de la capacidad habitual de las cámaras que realmente puede utilizarse. Depende del mantenimiento que se pague, los medios de Ciberseguridad y las garantías constitucionales de privacidad.">{quantity(Math.round(i.cameraReady * 1000) / 10)} %</ConstructionMetric>
  </dl>;
}
