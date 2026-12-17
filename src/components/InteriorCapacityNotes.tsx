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
      <ConstructionMetric label="En servicio" explanation="Última plantilla efectiva, tras incorporaciones y bajas naturales.">{quantity(i.officers)}</ConstructionMetric>
      <ConstructionMetric label="Por incorporar" explanation={'Objetivo vigente menos efectivos. Hay ' + quantity(i.training.reduce((n, row) => n + row.people, 0)) + ' personas en formación.'}>{quantity(Math.max(0, target - i.officers))}</ConstructionMetric>
      <ConstructionMetric label="Nómina anual de referencia" explanation="Nómina policial en el plan de Interior, anualizada con los salarios y efectivos actuales.">{money(plan.requirements[POLICE_PAY] * 12)}</ConstructionMetric>
      <ConstructionMetric label="Cambio de nómina a plena dotación" explanation="Diferencia entre objetivos al coste salarial de referencia. Se materializa conforme se cubran plazas o se produzcan bajas.">
        {raw > target ? '+' : ''}{money((raw - target) * plan.officerPay * 12)}
      </ConstructionMetric>
      <ConstructionMetric label="Formación mensual" explanation={'Potencial en el último cierre con candidatos cualificados, equipos, financiación y gestión. Los cursos duran ' + profile.trainingMonths + ' meses.'}>{quantity(forward)} plazas</ConstructionMetric>
      <ConstructionMetric label="Ritmo observado" explanation="Incorporaciones menos las bajas del último cierre. La evolución puede variar con los recursos y con el objetivo.">
        {i.monthly.length ? quantity(i.staffing.entry - i.staffing.exit) + ' agentes / mes' : 'Pendiente del primer cierre'}
      </ConstructionMetric>
    </dl>;
  }
  const target = currentValue(state.civic, 'camaras-publicas');
  const raw = proposed ?? target;
  return <dl className="construction-objective-totals interior-capacity">
    <ConstructionMetric label="Instaladas" explanation="Inventario de apertura más instalaciones abonadas y entregadas.">{quantity(i.cameras)}</ConstructionMetric>
    <ConstructionMetric label="Pendientes de instalar" explanation="Diferencia entre inventario y objetivo vigente. Las cámaras pagadas todavía pueden requerir su puesta en servicio.">{quantity(Math.max(0, target - i.cameras))}</ConstructionMetric>
    <ConstructionMetric label="Inversión pendiente estimada" explanation="Unidades adicionales respecto a las instaladas, al coste unitario actual. Comprende las que aún estén pendientes de pago.">{money(Math.max(0, raw - i.cameras) * plan.cameraPrice)}</ConstructionMetric>
    <ConstructionMetric label="Conservación anual" explanation="Mantenimiento previsto en Hacienda para las cámaras instaladas a los precios actuales.">{money(plan.requirements[CAMERA_UPKEEP] * 12)}</ConstructionMetric>
    <ConstructionMetric label="Ritmo de instalación" explanation="Máximo mensual condicionado por presupuesto, equipos, tecnología y gestión.">{quantity(plan.installCapacity)} / mes</ConstructionMetric>
    <ConstructionMetric label="Disponibilidad operativa" explanation="Índice respecto de apertura. Pondera el mantenimiento abonado, el procesamiento técnico y el marco de privacidad.">{quantity(Math.round(i.cameraReady * 1000) / 10)} %</ConstructionMetric>
  </dl>;
}
