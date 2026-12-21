import { Coins, Scale } from 'lucide-react';
import { remunerationResponse, sustainedRemuneration } from '../game/finance/remunerationOpinion';
import { signedPoints } from '../game/policies';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import { monthlyUSD, signedPercentage, signedUSD, wholeUSD } from './personalMoney';

const payRatio = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

export function PresidentialPayDetails({ state, current, proposed }: { state: GameState; current: number; proposed?: number }) {
  const delta = proposed === undefined ? undefined : proposed - current;
  const outlook = proposed === undefined ? undefined : remunerationResponse(state, proposed);
  const sustained = sustainedRemuneration(state);
  return <div className="salary-details">
    <dl className="salary-figures">
      <div><dt>Variación</dt><dd><Explain title="Cambio respecto al sueldo vigente" content={<span className="tooltip-copy">
        Diferencia entre el importe anual propuesto y el vigente. La variación relativa divide esa diferencia por el sueldo vigente si es mayor que cero.
      </span>}>{delta === undefined ? '—' : <>{signedUSD(delta)}<small>{outlook?.relative === undefined ? 'Sueldo vigente de 0 USD' : signedPercentage(outlook.relative)}</small></>}</Explain></dd></div>
      <div><dt>Equivalente mensual</dt><dd><Explain title="Referencia mensual" content={<span className="tooltip-copy">
        Sueldo anual propuesto dividido entre doce. El abono real depende de los días de ejercicio, el sueldo vigente en esos días y la caja de Hacienda.
      </span>}>{proposed !== undefined ? monthlyUSD(proposed) : '—'}</Explain></dd></div>
      <div><dt><Coins size={14} aria-hidden="true" /> Gasto público anual</dt><dd data-vote={delta === undefined || delta === 0 ? 'mixed' : delta < 0 ? 'yes' : 'no'}>
        <Explain title="Cambio anual previsto de gasto" content={<span className="tooltip-copy">
          Diferencia de gasto con doce meses completos de ejercicio al nuevo sueldo. El coste efectivo pasa por Hacienda y puede dejar atrasos.
        </span>}>{delta === undefined ? '—' : signedUSD(delta)}</Explain></dd></div>
    </dl>
    {outlook && delta !== undefined && delta !== 0 && <p className="salary-reaction"><Scale size={14} aria-hidden="true" />
      <Explain title="Reacción puntual a la propuesta" content={<span className="tooltip-copy">
        Disposición parlamentaria {signedPoints(outlook.vote)} puntos y satisfacción de Fiscalidad {signedPoints(outlook.satisfaction)} puntos al aprobarse.
        Se comparan la variación absoluta y relativa, el sueldo propuesto y la situación económica. El menor sueldo vigente en 24 meses fue {wholeUSD(outlook.floor)}.
        {sustained && proposed !== undefined && ` La propuesta equivale a ${payRatio.format(proposed / sustained.mean)} salarios medios brutos anuales.`}
      </span>}>{outlook.satisfaction < 0 ? 'La subida podría generar rechazo.' : outlook.satisfaction > 0
        ? 'La reducción podría recibir una valoración favorable.' : delta < 0 && proposed! >= outlook.floor
          ? 'El recorte no baja del mínimo reciente.' : 'La variación tiene escasa repercusión estimada.'}</Explain>
    </p>}
    {sustained && <p className="salary-sustained"><Explain title="Efecto sostenido del sueldo vigente" content={<span className="tooltip-copy">
      {sustained.detail} Modificador actual sobre el objetivo: {signedPoints(sustained.value)} puntos.
    </span>}>Sueldo vigente respecto al salario medio · {payRatio.format(sustained.ratio)} veces</Explain></p>}
  </div>;
}

